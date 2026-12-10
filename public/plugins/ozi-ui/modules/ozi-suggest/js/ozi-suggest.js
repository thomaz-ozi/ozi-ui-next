/**
 * ------------------------------------------
 * ozi-suggest
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-10) — porte, camada 1: estrutura e transporte (#48 S17, #40 B37, #41):
 *   - manifesto formato 2 embutido (só `api`: o suggest não tem atributo nem evento próprio).
 *   - S17: o buscador remoto passa pelo OZI.modules.load.send() (um `fetch` só na biblioteca): CSRF só na mesma
 *     origem, timeout, X-OZI-Load, `actions` da resposta e os eventos ozi:load-* saindo do `config.trigger`.
 *     Sem a barra global (`progress: false`, autor). Saiu o fetch/CSRF próprio.
 *   - `fetch(termo)` devolve { options, hasMore, page } (autor); `null` = descartada (outra busca a substituiu).
 *     A paginação e o cache entram na camada 2.
 *   - B37: `window.OziSuggest` vira apelido com aviso (sai na 4.0).
 *
 * Responsabilidade:
 *   - Lógica de busca local e remota compartilhada pelo ozi-select e pelo ozi-autocomplete
 *   - Normalizar opções via aliasMap (value=id, label=nome)
 *   - Carregar opções de <script type="application/json">
 *   - Buscador remoto com debounce, cancelamento e descarte de resposta fora de ordem
 *   - Filtrar opções por termo (sem acento) em vários campos
 *
 * O que NÃO faz:
 *   - Não renderiza UI (é do select e do autocomplete)
 *   - Não faz requisição própria: o transporte é o ozi-load
 *
 * Dependências: ozi-load (OZI.modules.load), OZI.helpers. Expõe: OZI.modules.suggest.
 *
 * Changelog (linha 2.x):
 *   - v2.0.1: [SEGURANCA] RemoteSearcher: o header X-CSRF-TOKEN ia para QUALQUER `url`. Agora só para a mesma
 *       origem da página.
 *   - v2.0.0: [V2-F2] Zero jQuery.
 *   - v1.0.1: guard singleton; registro no $(function); merge ES5; isLoading() ES5; hook module:suggest.
 */

(function (window, document) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD — singleton
    // ---------------------------------------------

    // [3.x] hasOwnProperty, não window.OziSuggest: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziSuggest')) return;

    // >>> manifest:runtime — fatia de execução de modules/ozi-suggest/ozi-suggest.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-suggest",
        "namespace": "suggest",
        "attributes": [],
        "events": [],
        "api": ["loadFromScriptTag", "parseAliasMap", "normalizeOptions", "normalize", "filterByQuery", "createRemoteSearcher"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    // registra a fatia no core: OZI.manifest e o OZI.inspect
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (MANIFEST && a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();


    // ---------------------------------------------
    // [2] HELPERS INTERNOS
    // ---------------------------------------------

    function _helpers() {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        return h && typeof h._devWarn === 'function' ? h : null;
    }

    function _normalize(str) {
        var h = window.OZI && window.OZI.helpers;
        if (h && h.normalize) return h.normalize(str);
        if (!str) return '';
        return String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    function _log(msg) {
        var conf = window.OZI && window.OZI.conf;
        if (!(conf && conf.core && conf.core.log)) return;
        var args = Array.prototype.slice.call(arguments);
        args.unshift('[OZI:suggest]');
        console.log.apply(console, args);
    }

    function _extend(target, source) {
        if (!source || typeof source !== 'object') return target;
        Object.keys(source).forEach(function (key) { target[key] = source[key]; });
        return target;
    }


    // ---------------------------------------------
    // [3] CARREGAMENTO DE OPÇÕES VIA SCRIPT TAG
    // <script type="application/json" data-X-options="key">[...]</script>
    // ---------------------------------------------

    function loadFromScriptTag(key, attrName) {
        if (!key || !attrName) return [];
        var esc = (window.CSS && typeof window.CSS.escape === 'function') ? window.CSS.escape(String(key)) : String(key).replace(/["\\]/g, '\\$&');
        var script = document.querySelector('script[type="application/json"][' + attrName + '="' + esc + '"]');
        if (!script) return [];
        try {
            var raw = String(script.textContent || '').trim();
            if (!raw) return [];
            var parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : (parsed.options || []);
        } catch (e) {
            _log('loadFromScriptTag: JSON inválido para "' + key + '":', e.message);
            return [];
        }
    }


    // ---------------------------------------------
    // [4] ALIAS MAP — "value=id, label=nome" → { value: 'id', label: 'nome' }
    // ---------------------------------------------

    function parseAliasMap(rawString) {
        if (!rawString || typeof rawString !== 'string') return {};
        var map = {};
        rawString.split(',').forEach(function (pair) {
            var parts = pair.trim().split('=');
            if (parts.length === 2) {
                var canonical = parts[0].trim().toLowerCase();
                var original  = parts[1].trim();
                if (canonical && original) map[canonical] = original;
            }
        });
        return map;
    }

    /** Aplica o aliasMap: copia o campo original para o nome canônico (os originais ficam). */
    function normalizeOptions(options, aliasMap) {
        if (!Array.isArray(options) || !options.length) return [];
        if (!aliasMap || !Object.keys(aliasMap).length) return options;
        return options.map(function (item) {
            if (!item || typeof item !== 'object') return item;
            var normalized = _extend({}, item);
            Object.keys(aliasMap).forEach(function (canonical) {
                var original = aliasMap[canonical];
                if (item[original] !== undefined && item[canonical] === undefined) normalized[canonical] = item[original];
            });
            return normalized;
        });
    }


    // ---------------------------------------------
    // [5] FILTRO LOCAL
    // ---------------------------------------------

    function normalize(str) { return _normalize(str); }

    function filterByQuery(options, query, fields) {
        if (!Array.isArray(options)) return [];
        if (!query || query.trim() === '') return options;
        fields = fields || ['label', 'value', 'group'];
        var q = _normalize(query);
        return options.filter(function (item) {
            if (!item || typeof item !== 'object') return false;
            return fields.some(function (field) {
                var val = item[field];
                if (val === null || val === undefined) return false;
                return _normalize(String(val)).indexOf(q) > -1;
            });
        });
    }


    // ---------------------------------------------
    // [6] BUSCA REMOTA — createRemoteSearcher
    // Transporte pelo ozi-load (#48 S17): um `fetch` só na biblioteca.
    // ---------------------------------------------

    var _noLoadWarned = false;
    function _load() {
        var l = window.OZI && window.OZI.modules && window.OZI.modules.load;
        if (l && typeof l.send === 'function') return l;
        if (!_noLoadWarned) {
            _noLoadWarned = true;
            console.warn('[OZI:suggest] OZI.modules.load indisponível: a busca remota não roda (o suggest depende do load).');
        }
        return null;
    }

    /**
     * createRemoteSearcher(config)
     * @param {object}  config
     * @param {string}  config.url        — endpoint
     * @param {string}  [config.method]   — 'POST' | 'GET' (padrão POST)
     * @param {string}  [config.param]    — nome do campo do termo (padrão 'search')
     * @param {string}  [config.itemName] — chave do array no JSON da resposta
     * @param {number}  [config.min]      — mínimo de caracteres (padrão 1)
     * @param {number}  [config.delay]    — debounce em ms (padrão 300)
     * @param {object}  [config.aliasMap] — aliasMap para a resposta
     * @param {Element} [config.trigger]  — elemento do componente: os ozi:load-* saem dele
     * @param {boolean} [config.log]
     * @returns {{ fetch, abort, setLoading, onLoadingChange, isLoading }}
     *   fetch(termo) → Promise<{ options, hasMore, page } | null>  (null = descartada: outra busca a substituiu)
     */
    function createRemoteSearcher(config) {
        config = config || {};

        var _url      = config.url      || '';
        var _method   = String(config.method || 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST';
        var _param    = config.param    || 'search';
        var _itemName = config.itemName || '';
        var _min      = parseInt(config.min   == null ? '1'   : config.min,   10);
        var _delay    = parseInt(config.delay == null ? '300' : config.delay, 10);
        var _aliasMap = config.aliasMap || {};
        var _trigger  = config.trigger && config.trigger.nodeType === 1 ? config.trigger : null;
        var _doLog    = config.log || false;
        if (isNaN(_min))   _min = 1;
        if (isNaN(_delay)) _delay = 300;

        var _controller  = null;
        var _seq         = 0;
        var _timer       = null;
        var _pending     = null;   // resolve da promessa em debounce (substituída = null)
        var _isLoading   = false;
        var _onLoadingCb = null;

        function _setLoading(state) {
            _isLoading = !!state;
            if (typeof _onLoadingCb === 'function') {
                try { _onLoadingCb(_isLoading); } catch (e) {}
            }
        }

        function _abort() {
            if (_controller) {
                try { _controller.abort(); } catch (e) {}
                _controller = null;
            }
            if (_timer) { clearTimeout(_timer); _timer = null; }
            if (_pending) { var p = _pending; _pending = null; p(null); }
        }

        function _parseResponse(data) {
            if (!data) return [];
            if (Array.isArray(data)) return data;
            if (_itemName && Array.isArray(data[_itemName])) return data[_itemName];
            if (Array.isArray(data.options)) return data.options;
            if (Array.isArray(data.items))   return data.items;
            return [];
        }

        function _doFetch(query) {
            var load = _load();
            if (!load) return Promise.resolve({ options: [], hasMore: false, page: 1 });

            var seq = ++_seq;
            _controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            _setLoading(true);

            var fields = {};
            fields[_param] = query;

            if (_doLog) console.log('[OZI:suggest] busca seq=' + seq, _url, query);

            return load.send({
                url:        _url,
                modeMethod: _method,
                expectJson: true,
                fields:     fields,
                progress:   false,
                signal:     _controller ? _controller.signal : null
            }, null, _trigger).then(function (r) {
                if (seq !== _seq || (r && r.canceled)) return null;   // substituída ou cancelada
                _controller = null;
                _setLoading(false);
                if (!r || !r.ok) return { options: [], hasMore: false, page: 1, error: r ? (r.reason || r.status || true) : true };
                var data = r.data;
                if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { data = null; } }
                var raw  = _parseResponse(data);
                var opts = Object.keys(_aliasMap).length ? normalizeOptions(raw, _aliasMap) : raw;
                if (_doLog) console.log('[OZI:suggest] resultado seq=' + seq + ':', opts.length, 'opções');
                return { options: opts, hasMore: false, page: 1 };
            }, function () {
                if (seq !== _seq) return null;
                _setLoading(false);
                return { options: [], hasMore: false, page: 1, error: true };
            });
        }

        return {
            /** Busca com debounce; respeita o mínimo. → Promise<{ options, hasMore, page } | null> */
            fetch: function (query) {
                query = String(query == null ? '' : query).trim();
                _abort();
                if (query.length < _min) {
                    _setLoading(false);
                    return Promise.resolve({ options: [], hasMore: false, page: 1 });
                }
                return new Promise(function (resolve) {
                    _pending = resolve;
                    _timer = setTimeout(function () {
                        _timer = null;
                        if (_pending !== resolve) return;
                        _pending = null;
                        _doFetch(query).then(resolve);
                    }, _delay);
                });
            },
            /** Cancela a busca em andamento e o debounce (a promessa pendente resolve null). */
            abort: function () { _abort(); _setLoading(false); },
            setLoading: _setLoading,
            onLoadingChange: function (callback) { _onLoadingCb = callback; },
            isLoading: function () { return _isLoading; }
        };
    }


    // ---------------------------------------------
    // [7] API PÚBLICA — OZI.modules.suggest
    // ---------------------------------------------

    var suggest = {
        loadFromScriptTag:    loadFromScriptTag,
        parseAliasMap:        parseAliasMap,
        normalizeOptions:     normalizeOptions,
        normalize:            normalize,
        filterByQuery:        filterByQuery,
        createRemoteSearcher: createRemoteSearcher
    };


    // ---------------------------------------------
    // [8] EXPOSIÇÃO
    // ---------------------------------------------

    if (window.OZI && window.OZI.modules) window.OZI.modules.suggest = suggest;

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0
    (function () {
        var h = _helpers();
        var get = function () { return suggest; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziSuggest', 'window.OziSuggest', 'OZI.modules.suggest', get, 'suggest');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziSuggest')) {
            Object.defineProperty(window, 'OziSuggest', { get: get, enumerable: false, configurable: true });
        }
    })();

    function _boot() {
        if (window.OZI && window.OZI.modules) window.OZI.modules.suggest = suggest;
        _log('ozi-suggest pronto.');
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
