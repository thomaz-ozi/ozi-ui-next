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
 *   - B37: `window.OziSuggest` vira apelido com aviso (sai na 4.0).
 *
 * 3.x (2026-12-10) — camada 2: paginação e cache (#48 S6 e S16; escolhas do autor):
 *   - S6: campo `page` em todo pedido (`config.pageParam` troca o nome); a resposta pode ser `{ options, hasMore }`,
 *     o `->paginate()`/`->simplePaginate()` do Laravel (`data` + `next_page_url`) ou o API Resource (`links.next`);
 *     array puro = sem paginação. `more()` pede a página seguinte do último termo e devolve só a página nova; a
 *     repetição recebe a mesma promessa; busca nova no meio vence (more resolve null).
 *   - S16: cache por termo e página (memória, por buscador, 50 termos mais recentes): termo guardado sai na hora,
 *     sem debounce nem pedido; erro não entra; `clear()` esvazia; `config.cache: false` desliga.
 *
 * 3.x (2026-12-10) — para o porte do ozi-select, camada 2 (autor: o `-load-item-name` passa a funcionar):
 *   - `config.fields` (objeto ou função lida a cada busca): campos extras enviados com o termo (cascata remota). Os
 *     valores entram na chave do cache (estado trocado = outra busca), e o `more()` usa os da busca que ele continua.
 *     O termo e a página nunca são trocados por um extra com o mesmo nome.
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

    // S16: termos guardados por buscador (os mais recentes ficam; o mais antigo sai)
    var CACHE_MAX_TERMS = 50;

    /**
     * Lê uma resposta de busca: lista + "tem mais" (S6, autor 10/12).
     *   - array puro: sem paginação;
     *   - `{ options, hasMore }` (o formato do ozi-ui); `itemName` e `items` continuam;
     *   - `->paginate()` / `->simplePaginate()` do Laravel: lista em `data`, tem mais se houver `next_page_url`;
     *   - o mesmo paginado dentro de um API Resource (`JsonResource::collection`): tem mais se houver `links.next`.
     * `hasMore` booleano na resposta sempre vence.
     */
    function _parseResponse(data, itemName) {
        if (!data) return { list: [], hasMore: false };
        if (Array.isArray(data)) return { list: data, hasMore: false };
        if (typeof data !== 'object') return { list: [], hasMore: false };
        var list = [];
        if (itemName && Array.isArray(data[itemName])) list = data[itemName];
        else if (Array.isArray(data.options)) list = data.options;
        else if (Array.isArray(data.items))   list = data.items;
        else if (Array.isArray(data.data))    list = data.data;
        var more;
        if (typeof data.hasMore === 'boolean') more = data.hasMore;
        else if (data.next_page_url) more = true;
        else if (data.links && !Array.isArray(data.links) && data.links.next) more = true;
        else more = false;
        return { list: list, hasMore: more };
    }

    /**
     * createRemoteSearcher(config)
     * @param {object}  config
     * @param {string}  config.url         — endpoint
     * @param {string}  [config.method]    — 'POST' | 'GET' (padrão POST)
     * @param {string}  [config.param]     — nome do campo do termo (padrão 'search')
     * @param {string}  [config.pageParam] — nome do campo da página (padrão 'page'; vai em todo pedido, S6)
     * @param {string}  [config.itemName]  — chave do array no JSON da resposta
     * @param {number}  [config.min]       — mínimo de caracteres (padrão 1)
     * @param {number}  [config.delay]     — debounce em ms (padrão 300)
     * @param {object}  [config.aliasMap]  — aliasMap para a resposta
     * @param {boolean} [config.cache]     — cache por termo (padrão true; false desliga, S16)
     * @param {Element} [config.trigger]   — elemento do componente: os ozi:load-* saem dele
     * @param {object|function} [config.fields] — campos extras enviados com o termo (objeto, ou função lida a
     *                                        cada busca: a cascata remota, #48 camada 2 do select). Os valores
     *                                        entram na chave do cache; a página seguinte usa os da sua busca.
     * @param {boolean} [config.log]
     * @returns {{ fetch, more, clear, abort, setLoading, onLoadingChange, isLoading }}
     *   fetch(termo) → Promise<{ options, hasMore, page } | null>  (null = descartada: outra busca a substituiu)
     *   more()       → Promise<{ options, hasMore, page } | null>  (só a página nova; null = descartada)
     */
    function createRemoteSearcher(config) {
        config = config || {};

        var _url       = config.url       || '';
        var _method    = String(config.method || 'POST').toUpperCase() === 'GET' ? 'GET' : 'POST';
        var _param     = config.param     || 'search';
        var _pageParam = config.pageParam || 'page';
        var _itemName  = config.itemName  || '';
        var _min       = parseInt(config.min   == null ? '1'   : config.min,   10);
        var _delay     = parseInt(config.delay == null ? '300' : config.delay, 10);
        var _aliasMap  = config.aliasMap  || {};
        var _cacheOn   = config.cache !== false;
        var _trigger   = config.trigger && config.trigger.nodeType === 1 ? config.trigger : null;
        var _doLog     = config.log || false;
        var _fieldsCfg = config.fields || null;
        if (isNaN(_min))   _min = 1;

        /** Campos extras desta busca (cópia rasa, só valores simples). */
        function _extra() {
            var src = typeof _fieldsCfg === 'function' ? _fieldsCfg() : _fieldsCfg;
            var out = {};
            if (src && typeof src === 'object') Object.keys(src).forEach(function (k) {
                var v = src[k];
                if (v == null) return;
                out[k] = Array.isArray(v) ? v.map(String) : String(v);
            });
            return out;
        }

        /** Chave do cache: o termo e os campos extras (estado trocado = outra busca). */
        function _key(query, extra) { return JSON.stringify([query, extra]); }
        if (isNaN(_delay)) _delay = 300;

        var _controller  = null;
        var _seq         = 0;
        var _timer       = null;
        var _pending     = null;   // resolve da promessa em debounce (substituída = null)
        var _isLoading   = false;
        var _onLoadingCb = null;
        var _last        = null;   // { query, page, hasMore } do último termo que respondeu (base do more())
        var _moreP       = null;   // more() em andamento (a repetição recebe a mesma promessa)
        var _cache       = typeof Map !== 'undefined' ? new Map() : null;   // termo → { página: resultado }

        function _setLoading(state) {
            _isLoading = !!state;
            if (typeof _onLoadingCb === 'function') {
                try { _onLoadingCb(_isLoading); } catch (e) {}
            }
        }

        // cancela tudo o que está no ar (busca, página seguinte e debounce); as promessas resolvem null
        function _abort() {
            _seq++;
            if (_controller) {
                try { _controller.abort(); } catch (e) {}
                _controller = null;
            }
            if (_timer) { clearTimeout(_timer); _timer = null; }
            if (_pending) { var p = _pending; _pending = null; p(null); }
            _moreP = null;
        }

        // resultado devolvido ao componente: cópia, para ninguém mexer no que está guardado
        function _out(res) {
            var o = { options: res.options.slice(), hasMore: res.hasMore, page: res.page };
            if (res.error) o.error = res.error;
            return o;
        }

        function _cacheGet(query, page) {
            if (!_cacheOn || !_cache || !_cache.has(query)) return null;
            var pages = _cache.get(query);
            _cache.delete(query); _cache.set(query, pages);   // usado agora: vai para o fim (mais recente)
            return pages[page] || null;
        }

        function _cachePut(query, page, res) {
            if (!_cacheOn || !_cache) return;
            var pages = _cache.get(query) || {};
            pages[page] = { options: res.options.slice(), hasMore: res.hasMore, page: page };
            _cache.delete(query); _cache.set(query, pages);
            while (_cache.size > CACHE_MAX_TERMS) _cache.delete(_cache.keys().next().value);
        }

        // um pedido (termo + página) pelo ozi-load → { options, hasMore, page } | { …, error } | null
        function _doFetch(query, page, extra) {
            var load = _load();
            if (!load) return Promise.resolve({ options: [], hasMore: false, page: page, error: 'load' });

            var seq = ++_seq;
            _controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            _setLoading(true);

            // os extras primeiro: o termo e a página nunca são trocados por eles
            var fields = {};
            Object.keys(extra || {}).forEach(function (k) { fields[k] = extra[k]; });
            fields[_param] = query;
            fields[_pageParam] = page;

            if (_doLog) console.log('[OZI:suggest] busca seq=' + seq, _url, query, 'página', page);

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
                if (!r || !r.ok) return { options: [], hasMore: false, page: page, error: r ? (r.reason || r.status || true) : true };
                var data = r.data;
                if (typeof data === 'string') { try { data = JSON.parse(data); } catch (e) { data = null; } }
                var parsed = _parseResponse(data, _itemName);
                var opts = Object.keys(_aliasMap).length ? normalizeOptions(parsed.list, _aliasMap) : parsed.list;
                if (_doLog) console.log('[OZI:suggest] resultado seq=' + seq + ':', opts.length, 'opções; tem mais:', parsed.hasMore);
                return { options: opts, hasMore: parsed.hasMore, page: page };
            }, function () {
                if (seq !== _seq) return null;
                _controller = null;
                _setLoading(false);
                return { options: [], hasMore: false, page: page, error: true };
            });
        }

        return {
            /**
             * Busca a 1ª página com debounce; respeita o mínimo. Termo guardado sai na hora, sem pedido (S16).
             * → Promise<{ options, hasMore, page } | null>
             */
            fetch: function (query) {
                query = String(query == null ? '' : query).trim();
                _abort();
                _last = null;
                if (query.length < _min) {
                    _setLoading(false);
                    return Promise.resolve({ options: [], hasMore: false, page: 1 });
                }
                var extra = _extra(), key = _key(query, extra);
                var hit = _cacheGet(key, 1);
                if (hit) {
                    _setLoading(false);
                    _last = { query: query, extra: extra, key: key, page: 1, hasMore: hit.hasMore };
                    if (_doLog) console.log('[OZI:suggest] cache:', query, 'página 1');
                    return Promise.resolve(_out(hit));
                }
                return new Promise(function (resolve) {
                    _pending = resolve;
                    _timer = setTimeout(function () {
                        _timer = null;
                        if (_pending !== resolve) return;
                        _pending = null;
                        _doFetch(query, 1, extra).then(function (res) {
                            if (res && !res.error) {
                                _cachePut(key, 1, res);
                                _last = { query: query, extra: extra, key: key, page: 1, hasMore: res.hasMore };
                            }
                            resolve(res ? _out(res) : null);
                        });
                    }, _delay);
                });
            },

            /**
             * Próxima página do último termo que respondeu, sem debounce (S6). Devolve só a página nova.
             * Sem termo anterior ou sem mais páginas: { options: [], hasMore: false } na hora, sem pedido.
             * Repetida antes da resposta: a mesma promessa. Busca nova no meio: resolve null (o fetch vence).
             * Falha: a página não avança e `hasMore` fica true (a próxima rolagem tenta de novo).
             */
            more: function () {
                if (_moreP) return _moreP;
                if (_timer || _pending || _controller) return Promise.resolve(null);   // busca nova a caminho
                if (!_last || !_last.hasMore) {
                    return Promise.resolve({ options: [], hasMore: false, page: _last ? _last.page : 0 });
                }
                var base = _last, next = base.page + 1;
                var hit = _cacheGet(base.key, next);
                if (hit) {
                    base.page = next; base.hasMore = hit.hasMore;
                    if (_doLog) console.log('[OZI:suggest] cache:', base.query, 'página', next);
                    return Promise.resolve(_out(hit));
                }
                var p = _doFetch(base.query, next, base.extra).then(function (res) {
                    if (_moreP === p) _moreP = null;
                    if (!res || _last !== base) return null;   // descartada: outro termo assumiu
                    if (res.error) return { options: [], hasMore: true, page: base.page, error: res.error };
                    _cachePut(base.key, next, res);
                    base.page = next; base.hasMore = res.hasMore;
                    return _out(res);
                });
                _moreP = p;
                return p;
            },

            /** Esvazia o cache deste buscador (setOptions/reload e cascata do componente, #48 S16). */
            clear: function () { if (_cache) _cache.clear(); },

            /** Cancela a busca e a página em andamento e o debounce (as promessas pendentes resolvem null). */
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
