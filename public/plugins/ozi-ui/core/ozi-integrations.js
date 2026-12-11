/**
 * ozi-integrations.js
 * Versão: 1.0.2
 * 2026-11-30
 *
 * Responsabilidade:
 *   - Manter registry de plugins e adapters de framework
 *   - Casar automaticamente plugin ↔ adapter quando ambos estiverem presentes
 *   - Expor helpers compartilhados para adapters reutilizarem
 *   - Disparar rescan automático via OZI.hooks.afterRender
 *
 * NÃO faz:
 *   - Não conhece Livewire, Alpine ou qualquer framework diretamente
 *   - Não inicializa plugins (responsabilidade do ozi-hooks)
 *   - Não contém lógica de binding bidirecional (responsabilidade dos adapters)
 *
 * Dependências: ozi-conf.js, ozi-hooks.js
 * Consumido por: ozi-core.js (window.OziIntegrations)
 *
 * Changelog:
 *   - 3.x (2026-12-11, porte do ozi-autocomplete, camada 3): raiz que já é campo (<input>) volta ao `value` nativo
 *     quando o plugin não está montado (a API devolve undefined), em vez de ler null.
 *   - 3.x (2026-12-10, porte do ozi-select, camada 3; #29 B5, #41 B34b; autor: aqui, não no integrations-core):
 *     `control(raiz, ns)` liga o controle de formulário genérico pelo manifesto ("value" não nulo + API
 *     value()/setOptions()): `el.value` get/set e `input`/`change` com `detail` na raiz; valor gravado antes
 *     de montar vira o inicial; anti-laço por igualdade + source 'api'. `adapter.control(el, ns)` avisa os
 *     adapters (também os que chegam depois). `controls()` e `pluginApi(ns)` para os adapters e o ozi-actions.
 *   - v1.0.2: [FIX] guarda de singleton (`if (window.OziIntegrations) return`). No `wire:navigate`
 *     o Livewire reexecuta os scripts do <body>, e este arquivo criava um registro NOVO e vazio:
 *     depois da 1ª navegação o adapter `livewire` sumia de `OZI.integrations` (os adapters têm
 *     guarda e não se registram de novo) e os plugins só voltavam se o arquivo deles rodasse
 *     depois. `ozi:set-value`/`ozi:set-options` (que procuram o plugin no registro) e o
 *     OZI.inspect falhavam na tela de destino. A ligação dos elementos sobrevivia só porque o
 *     gancho `integration:rescan` antigo ainda apontava para o registro velho. Medido no -tw.
 *   - v1.0.1: [FIX-C] Removido Object.defineProperty(window, 'OziFrameworks') deste arquivo.
 *     O ozi.js ja define OziFrameworks com guard (if !getOwnPropertyDescriptor).
 *     A definicao aqui era sem guard — sobrescrevia silenciosamente a do ozi.js
 *     se ozi-integrations carregasse depois. O alias deprecado continua funcionando
 *     via ozi.js.
 */

(function (window, document) {
    'use strict';

    // GUARD singleton (1.0.2): no wire:navigate este arquivo roda de novo; um registro novo
    // perderia os adapters e plugins já registrados (eles têm guarda e não se registram de novo)
    if (window.OziIntegrations) return;

    // ─────────────────────────────────────────────
    // [1] REGISTRIES
    // ─────────────────────────────────────────────

    var _pluginRegistry  = {};
    var _adapterRegistry = {};


    // ─────────────────────────────────────────────
    // [1b] CONTROLE DE FORMULÁRIO (3.x, #29 B5 + #41 B34b) — genérico, pelo manifesto
    //
    // A raiz de um plugin com valor (manifesto com "value" não nulo e API pública value()/setOptions())
    // se comporta como um campo: `el.value` (get/set) e `input`/`change` na própria raiz, com o valor no
    // `detail`. É o contrato do DOM: serve o `wire:model` do Livewire (o `x-model` do Alpine), o Alpine e o
    // JS puro, sem ficha por plugin. O plugin chama `control(raiz, ns)` ao montar. Anti-laço: o setter só
    // aplica valor diferente, e a mudança que vem dele (source 'api') não vira `input`.
    // Os adapters de framework recebem cada controle em `adapter.control(el, ns)` (lista de opções, ações).
    // ─────────────────────────────────────────────

    var _controls = [];   // { el, ns }

    function _attrsApi() { return window.OziAttrs || (window.OZI && window.OZI.attrs) || null; }

    /** API pública do plugin (OZI.components|modules|behaviors[ns]). */
    function _pluginApi(ns) {
        var O = window.OZI || {};
        return (O.components && O.components[ns]) || (O.modules && O.modules[ns]) || (O.behaviors && O.behaviors[ns]) || null;
    }

    function _same(a, b) {
        var norm = function (v) {
            if (v === undefined || v === '') v = null;
            if (Array.isArray(v)) return JSON.stringify(v.map(function (x) { return x == null ? null : String(x); }));
            return JSON.stringify(v == null ? null : String(v));
        };
        return norm(a) === norm(b);
    }

    function _bindControl(el, ns) {
        if (!el || el.nodeType !== 1 || el.__oziControl) return false;
        var a  = _attrsApi();
        var rt = a && typeof a.runtime === 'function' ? a.runtime(ns) : null;
        if (!rt || rt.value === null || rt.value === undefined) return false;
        var api = _pluginApi(ns);
        if (!api || typeof api.value !== 'function') return false;
        el.__oziControl = ns;

        // o Alpine/Livewire pode ter gravado `value` antes do plugin montar: vira o valor inicial
        var own = Object.prototype.hasOwnProperty.call(el, 'value');
        var pending = own ? el.value : undefined;
        if (own) delete el.value;

        // [3.x, camada 3 do autocomplete] raiz que já é campo (<input>): o `value` nativo do protótipo fica para
        // quando o plugin não está montado (destroy sem init de novo): a API responde undefined e o campo volta a
        // ser um campo comum, em vez de ler null para sempre
        var nat = null;
        for (var p = Object.getPrototypeOf(el); p && !nat; p = Object.getPrototypeOf(p)) {
            nat = Object.getOwnPropertyDescriptor(p, 'value') || null;
        }
        if (nat && (typeof nat.get !== 'function' || typeof nat.set !== 'function')) nat = null;

        Object.defineProperty(el, 'value', {
            configurable: true,
            enumerable:   false,
            get: function () {
                var v = api.value(el);
                if (v === undefined && nat) return nat.get.call(el);
                return v === undefined ? null : v;
            },
            set: function (v) {
                var cur = api.value(el);
                if (cur === undefined && nat) { nat.set.call(el, v); return; }
                // '' (o Alpine escreve '' para null/undefined) vira o vazio do tipo certo
                if (v === '' || v === undefined) v = Array.isArray(cur) ? [] : null;
                if (_same(cur, v)) return;
                api.value(el, v);   // o plugin emite ozi:change com source 'api': não volta como input
            }
        });
        if (pending !== undefined && pending !== '') el.value = pending;

        // mudança do usuário → input + change na própria raiz (o wire:model usa .self e lê o detail)
        el.addEventListener('ozi:change', function (e) {
            if (e.target !== el || !e.detail || e.detail.source === 'api') return;
            var val = e.detail.value === undefined ? null : e.detail.value;
            el.dispatchEvent(new CustomEvent('input',  { bubbles: true, detail: val }));
            el.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: val }));
        });

        _controls.push({ el: el, ns: ns });
        Object.keys(_adapterRegistry).forEach(function (name) {
            var ad = _adapterRegistry[name];
            if (ad && typeof ad.control === 'function') {
                _safeCall(function () { ad.control(el, ns); }, 'adapter "' + name + '" no controle "' + ns + '"');
            }
        });
        return true;
    }

    /** Controles ligados que ainda estão na página (os que saíram são descartados). */
    function _liveControls() {
        _controls = _controls.filter(function (c) { return document.documentElement.contains(c.el); });
        return _controls.slice();
    }


    // ─────────────────────────────────────────────
    // [2] REGISTRO DE PLUGIN
    // ─────────────────────────────────────────────

    function _registerPlugin(plugin) {
        if (!plugin || !plugin.name) {
            _log('warn', 'registerPlugin: plugin inválido (sem name).');
            return;
        }
        if (_pluginRegistry[plugin.name]) {
            _log('warn', 'registerPlugin: "' + plugin.name + '" já registrado.');
            return;
        }

        _pluginRegistry[plugin.name] = plugin;
        _log('info', 'plugin registrado: "' + plugin.name + '"');

        Object.keys(_adapterRegistry).forEach(function (adapterName) {
            var adapter = _adapterRegistry[adapterName];
            if (adapter && typeof adapter.scan === 'function') {
                _safeCall(function () {
                    adapter.scan(plugin, document);
                }, 'adapter "' + adapterName + '" ao registrar plugin "' + plugin.name + '"');
            }
        });
    }


    // ─────────────────────────────────────────────
    // [3] REGISTRO DE ADAPTER
    // ─────────────────────────────────────────────

    function _registerAdapter(adapter) {
        if (!adapter || !adapter.name) {
            _log('warn', 'registerAdapter: adapter inválido (sem name).');
            return;
        }
        if (_adapterRegistry[adapter.name]) {
            _log('warn', 'registerAdapter: "' + adapter.name + '" já registrado.');
            return;
        }

        _adapterRegistry[adapter.name] = adapter;
        _log('info', 'adapter registrado: "' + adapter.name + '"');

        // [3.x] controles de formulário já ligados antes do adapter chegar
        if (typeof adapter.control === 'function') {
            _liveControls().forEach(function (c) {
                _safeCall(function () { adapter.control(c.el, c.ns); }, 'adapter "' + adapter.name + '" no controle "' + c.ns + '"');
            });
        }

        if (typeof adapter.scan === 'function') {
            Object.keys(_pluginRegistry).forEach(function (pluginName) {
                _safeCall(function () {
                    adapter.scan(_pluginRegistry[pluginName], document);
                }, 'adapter "' + adapter.name + '" ao escanear "' + pluginName + '"');
            });
        }
    }


    // ─────────────────────────────────────────────
    // [4] RESCAN
    // ─────────────────────────────────────────────

    function _rescan(scope) {
        scope = scope || document;

        Object.keys(_adapterRegistry).forEach(function (adapterName) {
            var adapter = _adapterRegistry[adapterName];
            if (!adapter || typeof adapter.scan !== 'function') return;

            Object.keys(_pluginRegistry).forEach(function (pluginName) {
                _safeCall(function () {
                    adapter.scan(_pluginRegistry[pluginName], scope);
                }, 'rescan — adapter "' + adapterName + '" / plugin "' + pluginName + '"');
            });
        });
    }


    // ─────────────────────────────────────────────
    // [5] HELPERS COMPARTILHADOS
    // ─────────────────────────────────────────────

    var _helpers = {

        isBlank: function (value) {
            if (value === null || value === undefined) return true;
            if (typeof value === 'string') return value.trim() === '';
            if (Array.isArray(value)) return value.length === 0;
            if (typeof value === 'object') return Object.keys(value).length === 0;
            return false;
        },

        parseJsonSafe: function (value, fallback) {
            if (fallback === undefined) fallback = null;
            if (value === null || value === undefined) return fallback;
            if (typeof value === 'object') return value;
            try {
                return JSON.parse(value);
            } catch (e) {
                return fallback;
            }
        },

        stableStringify: function (value) {
            if (value === null || value === undefined) return String(value);
            if (typeof value !== 'object') return String(value);
            try {
                return JSON.stringify(value, Object.keys(value).sort());
            } catch (e) {
                return String(value);
            }
        },

        escapeAttrValue: function (str) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        },

        ensureSingleScript: function (id, src) {
            if (document.getElementById(id)) return;
            var script  = document.createElement('script');
            script.id   = id;
            script.src  = src;
            script.async = true;
            document.head.appendChild(script);
        },

        parseIntegrationEntry: function (entry) {
            if (!entry || typeof entry !== 'string') return null;
            var parts   = entry.split(':');
            return {
                name:    parts[0].trim(),
                version: parts[1] ? parts[1].trim() : 'auto'
            };
        }
    };


    // ─────────────────────────────────────────────
    // [6] EXECUCAO SEGURA
    // ─────────────────────────────────────────────

    function _safeCall(fn, context) {
        try {
            fn();
        } catch (e) {
            _log('warn', 'erro em ' + (context || 'integrations') + ':', e);
        }
    }


    // ─────────────────────────────────────────────
    // [7] LOG INTERNO
    // ─────────────────────────────────────────────

    function _log(level, msg) {
        var conf   = window.OZI && window.OZI.conf;
        var active = conf && conf.core && conf.core.log;
        if (!active && level === 'info') return;
        var args = Array.prototype.slice.call(arguments, 1);
        args.unshift('[OZI:integrations]');
        if (level === 'warn')  console.warn.apply(console, args);
        if (level === 'error') console.error.apply(console, args);
        if (level === 'info')  console.log.apply(console, args);
    }


    // ─────────────────────────────────────────────
    // [8] API — window.OziIntegrations
    // ─────────────────────────────────────────────

    window.OziIntegrations = {

        _boot: function (integrationsList) {
            if (window.OZI && window.OZI.hooks) {
                window.OZI.hooks.afterRender.register(
                    'integration:rescan',
                    function (root) {
                        _rescan(root);
                    }
                );
            }

            if (Array.isArray(integrationsList) && integrationsList.length) {
                integrationsList.forEach(function (entry) {
                    var parsed = _helpers.parseIntegrationEntry(entry);
                    if (parsed) {
                        _log('info', 'integração declarada: "' + parsed.name + '" v' + parsed.version);
                    }
                });
            }

            _log('info', 'integrations prontos.');
        },

        registerPlugin:  _registerPlugin,
        registerAdapter: _registerAdapter,
        rescan:          _rescan,

        // [3.x] controle de formulário genérico (#29, #41 B34b)
        control:     _bindControl,
        controls:    _liveControls,
        pluginApi:   _pluginApi,

        getPlugin:   function (name) { return _pluginRegistry[name]  || null; },
        getAdapter:  function (name) { return _adapterRegistry[name] || null; },
        getPlugins:  function () { return Object.keys(_pluginRegistry).slice(); },
        getAdapters: function () { return Object.keys(_adapterRegistry).slice(); },

        helpers: _helpers
    };

    // [FIX-C] Object.defineProperty(window, 'OziFrameworks') REMOVIDO deste arquivo.
    // O alias deprecado window.OziFrameworks e definido pelo ozi.js com guard
    // (if !Object.getOwnPropertyDescriptor). A definicao aqui era sem guard e
    // sobrescrevia silenciosamente a do ozi.js quando ozi-integrations carregava
    // depois (via loadPlugins). O alias continua funcionando via ozi.js.

})(window, document);