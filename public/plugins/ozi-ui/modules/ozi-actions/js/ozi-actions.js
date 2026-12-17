/**
 * ------------------------------------------
 * ozi-actions
 * ------------------------------------------
 * Ver: 2.0.2
 * 2026-12-01
 *
 * Responsabilidade:
 *   - Executar acoes declarativas retornadas pelo backend Laravel
 *   - Adapter pattern por tema: bootstrap5, tailwind, default
 *   - Permitir registro de handlers customizados via registerHandler()
 *   - Permitir registro de adapters de tema via registerThemeAdapter()
 *
 * O que NAO faz:
 *   - Nao conhece Bootstrap, Tailwind ou qualquer UI framework diretamente
 *   - Nao faz requisicoes HTTP — usa OZI.modules.loadData para zld-load
 *
 * Dependencias: ozi.js (OZI.conf, OZI.lang) — zero jQuery (contrato de camadas
 *   v2 §2). Modulo interno consumido por ozi-loaddata (ja migrado). Integra com
 *   Bootstrap 5 via API NATIVA (window.bootstrap.Modal/Offcanvas/Toast), nunca jQuery.
 * Expoe: OZI.modules.actions, window.OziActions, window.zldActions (compat)
 *
 * Changelog:
 *   - 3.x (2026-12-17, K2 camada 3; ozi-modal-dialogos.md §8 pontos 1 e 2, autor): ações `alert` e `confirm`, pelo
 *     OZI.components.modal.alert()/confirm(). Campos da API (message|msg, title, variant, icon, okText, cancelText,
 *     size; `variant: "error"` → danger); só texto (`html: true` avisa e é ignorado); `confirm` com `then: [ações]` e
 *     `else: [ações]`, no mesmo contexto. **As ações seguintes esperam o diálogo fechar** (`run()` devolve uma Promise;
 *     sem diálogo na lista, tudo roda síncrono como antes). Sem o modal: `window.alert`/`window.confirm` + aviso dev.
 *   - 3.x (2026-12-10, porte do ozi-select, camada 3; autor): `set-value`/`set-options` num plugin portado agem
 *     direto pelo controle de formulário do core (`el.value = valor`, `setOptions`), sem o evento ozi:set-* e sem
 *     depender do adapter Livewire (na 2.x, página sem Livewire não fazia nada). A chave é procurada primeiro no
 *     catch-group e no form de quem enviou, depois na página. Plugin não portado: o evento antigo, até o porte.
 *   - v2.0.2: [FIX] Tema bootstrap5 sem toastr: `level: 'error'` virava a classe `text-bg-error`, que
 *       não existe no Bootstrap (o vermelho é `danger`), e o toast de erro saía sem cor. Agora
 *       `error` → `text-bg-danger`. Achado no brainstorm do K3 (01/12), pacote 2.13.3.
 *   - v2.0.1: [SEGURANCA] auditoria 2026-11-19 (aceite-loaddata-ataques.html):
 *       (1) mensagem de toast ia para innerHTML nos adapters default e bootstrap5 —
 *       "Cliente <nome> salvo" com nome malicioso executava. Agora texto; HTML so com
 *       `html: true` no payload. toastr (que renderiza HTML) recebe a mensagem escapada.
 *       UIToast (tema do host) recebe como antes. (2) `redirect` aceitava `javascript:`
 *       (inclusive disfarcado com TAB); agora so http(s)/relativo, pelo parser de URL.
 *       `eval` continua existindo por desenho: executa codigo do SEU servidor — nunca
 *       devolva action `eval` montada com dado de usuario.
 *   - v2.0.0: [V2-F2] Zero jQuery. Adapters de tema (bootstrap5/default/tailwind)
 *       reescritos em DOM nativo (createElement/querySelector/classList/style).
 *       Toast BS5 via document.body.appendChild; toast default troca $.fadeOut por
 *       transicao de opacidade. **Removido o fallback `$.fn.modal('show'|'hide')`**
 *       (plugin jQuery estilo BS4 — morto no BS5): modal/offcanvas usam SOMENTE a
 *       API nativa `window.bootstrap.*`. Boot $(fn) -> readyState/DOMContentLoaded.
 *       Nucleo (registry, run, handlers universais, set-value/set-options via
 *       CustomEvent) ja era vanilla.
 *   - v1.0.1: guard singleton; registro no $(function); _extend ES5;
 *       hook module:actions.
 */

(function (window, document) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD — singleton
    // ---------------------------------------------

    if (window.OziActions) return;


    // ---------------------------------------------
    // [2] REGISTRY DE HANDLERS E ADAPTERS
    // handlers: { type -> fn(action, ctx) }
    // themeAdapters: { theme -> { type -> fn } }
    // ---------------------------------------------

    var _handlers      = {};
    var _themeAdapters = {};


    // ---------------------------------------------
    // [3] HELPERS INTERNOS
    // ---------------------------------------------

    function _conf(key, fallback) {
        var conf = window.OZI && window.OZI.conf;
        return (conf && conf[key] !== undefined) ? conf[key] : fallback;
    }

    function _theme() {
        return _conf('theme', 'default');
    }

    function _log(msg) {
        var conf = window.OZI && window.OZI.conf;
        if (!(conf && conf.core && conf.core.log)) return;
        var args = Array.prototype.slice.call(arguments);
        args.unshift('[OZI:actions]');
        console.log.apply(console, args);
    }

    // merge simples ES5 — substitui Object.assign
    function _extend(target, source) {
        if (!source || typeof source !== 'object') return target;
        Object.keys(source).forEach(function (key) {
            target[key] = source[key];
        });
        return target;
    }

    // clone raso ES5 — substitui Object.assign({}, source)
    function _clone(source) {
        return _extend({}, source);
    }

    // resolve id (com ou sem '#') para Element
    function _byId(id) {
        if (!id) return null;
        return document.querySelector(id.charAt(0) === '#' ? id : '#' + id);
    }

    function _all(selector) {
        return Array.prototype.slice.call(document.querySelectorAll(selector));
    }

    /* [2.0.1, SEGURANCA] mensagem do servidor costuma levar dado de usuario
       ("Cliente <nome> salvo"): vira TEXTO. HTML so com `html: true` no payload,
       opt-in do backend. Antes ia direto para innerHTML (auditoria 2026-11-19). */
    var _escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    function _escape(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return _escMap[c]; }); }
    function _setMessage(el, p, message) {
        if (p && p.html === true) el.innerHTML = String(message);
        else el.textContent = String(message);
    }

    /* [2.0.1, SEGURANCA] destino de redirect: so http(s) ou relativo, decidido pelo parser
       de URL do navegador (`java<TAB>script:` passa numa regex e executa no location). */
    function _isSafeNavUrl(url) {
        var clean = String(url == null ? '' : url).replace(/[\t\n\r]/g, '').replace(/^[\u0000- ]+|[\u0000- ]+$/g, '');
        if (!clean) return false;
        try {
            var proto = new URL(clean, window.location.href).protocol;
            return proto === 'http:' || proto === 'https:';
        } catch (e) { return false; }
    }


    // ---------------------------------------------
    // [4] ADAPTERS DE TEMA — BUILT-IN
    //
    // Handler recebe (action, ctx):
    //   action: { type, payload, ... }
    //   ctx:    { trigger, result }
    // ---------------------------------------------

    // ── bootstrap5 (API NATIVA — sem jQuery) ──────

    _themeAdapters['bootstrap5'] = {

        'toast': function (action) {
            var p       = action.payload || action;
            var message = p.message || p.msg || '';
            var level   = p.level || p.type || 'info';
            var delay   = p.delay || 4000;

            // UIToast (tema Up-Bond)
            if (typeof window.UIToast === 'function') {
                window.UIToast({ message: message, type: level, delay: delay });
                return;
            }
            // toastr (renderiza HTML: escapa, a nao ser com html:true)
            if (window.toastr && typeof window.toastr[level] === 'function') {
                window.toastr[level](p.html === true ? message : _escape(message));
                return;
            }
            // bootstrap 5 toast nativo
            if (window.bootstrap && window.bootstrap.Toast) {
                // [2.0.2] o Bootstrap chama o vermelho de `danger`: `text-bg-error` não existe e o
                // toast de erro saía sem cor. Só a classe muda; o toastr acima segue com `error`.
                var bsLevel = level === 'error' ? 'danger' : level;
                var toast = document.createElement('div');
                toast.className = 'toast align-items-center text-bg-' + bsLevel +
                    ' border-0 position-fixed bottom-0 end-0 m-3';
                toast.setAttribute('role', 'alert');
                toast.innerHTML =
                    '<div class="d-flex">' +
                    '<div class="toast-body"></div>' +
                    '<button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>' +
                    '</div>';
                _setMessage(toast.querySelector('.toast-body'), p, message);
                document.body.appendChild(toast);
                var t = new window.bootstrap.Toast(toast, { delay: delay });
                t.show();
                toast.addEventListener('hidden.bs.toast', function () {
                    if (toast.parentNode) toast.parentNode.removeChild(toast);
                });
                return;
            }
            // fallback: console
            console.info('[OZI:actions] toast:', level, message);
        },

        'modal-open': function (action) {
            var p  = action.payload || action;
            var el = _byId(p.id || p.target || p.selector || '');
            if (!el) return;
            if (window.bootstrap && window.bootstrap.Modal) {
                window.bootstrap.Modal.getOrCreateInstance(el).show();
            }
        },

        'modal-close': function (action) {
            if (!(window.bootstrap && window.bootstrap.Modal)) return;
            var p  = action.payload || action;
            var id = p.id || p.target || p.selector || '';
            if (id) {
                var el = _byId(id);
                if (el) { var inst = window.bootstrap.Modal.getInstance(el); if (inst) inst.hide(); }
            } else {
                // fecha todos os modais abertos
                _all('.modal.show').forEach(function (m) {
                    var inst = window.bootstrap.Modal.getInstance(m);
                    if (inst) inst.hide();
                });
            }
        },

        'offcanvas-open': function (action) {
            var p  = action.payload || action;
            var el = _byId(p.id || p.target || p.selector || '');
            if (!el) return;
            if (window.bootstrap && window.bootstrap.Offcanvas) {
                window.bootstrap.Offcanvas.getOrCreateInstance(el).show();
            }
        },

        'offcanvas-close': function (action) {
            if (!(window.bootstrap && window.bootstrap.Offcanvas)) return;
            var p    = action.payload || action;
            var id   = p.id || p.target || p.selector || '';
            var list = id ? [_byId(id)] : _all('.offcanvas.show');
            list.forEach(function (el) {
                if (!el) return;
                var inst = window.bootstrap.Offcanvas.getInstance(el);
                if (inst) inst.hide();
            });
        }
    };

    // ── default (sem framework UI) ─────────────────

    _themeAdapters['default'] = {

        'toast': function (action) {
            var p       = action.payload || action;
            var message = p.message || p.msg || '';
            var level   = p.level || 'info';
            var toast   = document.createElement('div');
            toast.className = 'ozi-toast ozi-toast-' + level;
            _setMessage(toast, p, message);
            document.body.appendChild(toast);
            setTimeout(function () {
                toast.style.transition = 'opacity 300ms';
                toast.style.opacity    = '0';
                setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 300);
            }, 3500);
        },

        'modal-open': function (action) {
            var p  = action.payload || action;
            var el = _byId(p.id || p.target || p.selector || '');
            if (el) el.style.display = 'block';
        },

        'modal-close': function (action) {
            var p  = action.payload || action;
            var id = p.id || p.target || p.selector || '';
            if (id) {
                var el = _byId(id);
                if (el) el.style.display = 'none';
            } else {
                _all('.ozi-modal').forEach(function (m) { m.style.display = 'none'; });
            }
        },

        'offcanvas-open': function (action) {
            var p  = action.payload || action;
            var el = _byId(p.id || p.target || p.selector || '');
            if (el) el.classList.add('ozi-open');
        },

        'offcanvas-close': function (action) {
            var p  = action.payload || action;
            var id = p.id || p.target || p.selector || '';
            if (id) {
                var el = _byId(id);
                if (el) el.classList.remove('ozi-open');
            } else {
                _all('.ozi-offcanvas').forEach(function (el) { el.classList.remove('ozi-open'); });
            }
        }
    };

    // tailwind — mesmo default por enquanto
    // dev pode sobrescrever via registerThemeAdapter()
    _themeAdapters['tailwind'] = _clone(_themeAdapters['default']);


    // ---------------------------------------------
    // [5] HANDLERS UNIVERSAIS
    // Independentes de tema — sempre iguais.
    // ---------------------------------------------

    /**
     * [3.x] Raiz de um plugin portado (controle de formulário do core) pela chave: `[data-ozi-{plugin}="chave"]`,
     * primeiro no grupo do catch-group e no form do botão que enviou (ctx do ozi-load), depois na página.
     * Plugin sem controle (ainda não portado) → null (vale o evento antigo).
     */
    function _controlByKey(plugin, key, ctx) {
        var ns = String(plugin || '').trim().replace(/^ozi-/, '');
        if (!ns || !/^[a-z]+$/.test(ns)) return null;
        var k = String(key);
        k = (window.CSS && typeof window.CSS.escape === 'function') ? window.CSS.escape(k) : k.replace(/["\\]/g, '\\$&');
        var sel = '[data-ozi-' + ns + '="' + k + '"]';
        var ld = ctx && ctx.loadData, scopes = [];
        if (ld && ld.catchGroupId) scopes.push(document.getElementById(ld.catchGroupId));
        if (ld && ld.id) { var b = document.getElementById(ld.id); if (b) scopes.push(b.form || (b.closest && b.closest('form'))); }
        scopes.push(document);
        for (var i = 0; i < scopes.length; i++) {
            var s = scopes[i];
            if (!s || !s.querySelector) continue;
            var el = null;
            try { el = s.querySelector(sel); } catch (e) { el = null; }
            if (el && el.__oziControl === ns) return el;
        }
        return null;
    }

    // ── diálogos prontos (K2 camada 3, ozi-modal-dialogos.md §8 ponto 2) ──────────

    var DIALOG_OPTIONS = ['title', 'variant', 'icon', 'okText', 'cancelText', 'size'];
    var DIALOG_KNOWN   = DIALOG_OPTIONS.concat(['type', 'payload', 'message', 'msg', 'html', 'then', 'else']);

    function _devWarn(key, text) {
        var h = (window.OZI && window.OZI.helpers) || window.OziHelpers;
        if (h && typeof h._devWarn === 'function') return h._devWarn(key, text, 'actions');
        return false;
    }

    function _modalApi() {
        var m = window.OZI && window.OZI.components && window.OZI.components.modal;
        return m && typeof m.confirm === 'function' && typeof m.alert === 'function' ? m : null;
    }

    /** As ações de um ramo do confirm (`then`/`else`): lista de ações ou nada. */
    function _branch(p, key) {
        var list = p[key];
        if (list == null) return null;
        if (Array.isArray(list)) return list;
        _devWarn('actions:dialog-branch:' + key, {
            'pt-BR': 'ação confirm: "' + key + '" precisa ser uma lista de ações; ignorado',
            en:      'confirm action: "' + key + '" must be a list of actions; ignored',
            es:      'acción confirm: "' + key + '" debe ser una lista de acciones; ignorado'
        });
        return null;
    }

    /**
     * `alert`/`confirm`: abre o diálogo da camada 1 e devolve a Promise que o `run()` espera antes das próximas ações.
     * No confirm, só a escolha de verdade (`true`) roda o `then`; qualquer outra coisa roda o `else`.
     */
    function _dialog(kind, action, ctx) {
        var p = (action.payload && typeof action.payload === 'object') ? action.payload : action;
        var message = p.message != null ? p.message : (p.msg != null ? p.msg : '');
        var opts = {};
        DIALOG_OPTIONS.forEach(function (k) { if (p[k] != null) opts[k] = p[k]; });
        if (opts.variant === 'error') opts.variant = 'danger';
        Object.keys(p).forEach(function (k) {
            if (DIALOG_KNOWN.indexOf(k) !== -1) return;
            _devWarn('actions:dialog-field:' + k, {
                'pt-BR': 'ação ' + kind + ': campo "' + k + '" desconhecido, ignorado (conhecidos: message, ' + DIALOG_OPTIONS.join(', ') + (kind === 'confirm' ? ', then, else' : '') + ')',
                en:      kind + ' action: unknown field "' + k + '", ignored (known: message, ' + DIALOG_OPTIONS.join(', ') + (kind === 'confirm' ? ', then, else' : '') + ')',
                es:      'acción ' + kind + ': campo "' + k + '" desconocido, ignorado (conocidos: message, ' + DIALOG_OPTIONS.join(', ') + (kind === 'confirm' ? ', then, else' : '') + ')'
            });
        });
        if (p.html === true) {
            _devWarn('actions:dialog-html', {
                'pt-BR': 'ação ' + kind + ': html: true não vale no diálogo; a mensagem sai como texto',
                en:      kind + ' action: html: true does not apply to the dialog; the message is shown as text',
                es:      'acción ' + kind + ': html: true no vale en el diálogo; el mensaje sale como texto'
            });
        }
        var then = kind === 'confirm' ? _branch(p, 'then') : null;
        var other = kind === 'confirm' ? _branch(p, 'else') : null;
        var follow = function (ok) {
            var list = ok === true ? then : other;
            return list && list.length ? _runList(list, ctx, 0) : undefined;
        };

        var m = _modalApi();
        if (!m) {
            _devWarn('actions:dialog-no-modal', {
                'pt-BR': 'ação ' + kind + ' sem o ozi-modal carregado: caiu no ' + kind + '() nativo do navegador. Adicione "modal" ao @oziScripts',
                en:      kind + ' action without ozi-modal loaded: fell back to the browser\'s native ' + kind + '(). Add "modal" to @oziScripts',
                es:      'acción ' + kind + ' sin ozi-modal cargado: cayó en el ' + kind + '() nativo del navegador. Agregue "modal" a @oziScripts'
            });
            if (kind === 'alert') { window.alert(String(message)); return undefined; }
            return follow(window.confirm(String(message)) === true);
        }
        if (kind === 'alert') return m.alert(String(message), opts);
        return m.confirm(String(message), opts).then(follow);
    }

    var _universalHandlers = {

        'alert': function (action, ctx) {
            return _dialog('alert', action, ctx);
        },

        'confirm': function (action, ctx) {
            return _dialog('confirm', action, ctx);
        },

        'redirect': function (action) {
            var p      = action.payload || action;
            var url    = p.url || p.href || '';
            if (!url) return;
            if (!_isSafeNavUrl(url)) {
                console.warn('[OZI:actions] redirect recusado: so http(s) ou caminho relativo —', String(url).slice(0, 80));
                return;
            }
            var target = p.target || '_self';
            if (target === '_blank') {
                window.open(url, '_blank');
            } else {
                window.location.href = url;
            }
        },

        'reload': function (action) {
            var p     = action.payload || action;
            var delay = p.delay || 0;
            setTimeout(function () { window.location.reload(); }, delay);
        },

        // [3.x L16] a ação segue o nome do plugin: 'load'. 'zld-load' é apelido com aviso (sai na 4.0)
        'load': function (action, ctx) {
            var p = action.payload || action;
            if (!p) return;
            var load = window.OZI && window.OZI.modules && window.OZI.modules.load;
            if (load && typeof load.send === 'function') {
                load.send(p, undefined, ctx && ctx.trigger);
            } else {
                _log('load: OZI.modules.load indisponivel (carregue o ozi-load)');
            }
        },

        'zld-load': function (action, ctx) {
            var h = (window.OZI && window.OZI.helpers) || window.OziHelpers;
            if (h && typeof h._renamed === 'function') h._renamed("{ type: 'zld-load' }", "{ type: 'load' }", 'actions');
            return _universalHandlers.load(action, ctx);
        },

        'eval': function (action) {
            var p    = action.payload || action;
            var code = p.code || p.script || (typeof p === 'string' ? p : '');
            if (!code) return;
            try {
                (new Function(code))();
            } catch (e) {
                _log('eval erro:', e);
            }
        },

        // [3.x, porte do ozi-select (autor 10/12)] num plugin portado (controle de formulário do core), as ações
        // agem direto: `el.value = valor` / `setOptions`, sem evento DOM e sem depender do Livewire (na 2.x só o
        // adapter Livewire atendia o ozi:set-*). A chave é procurada primeiro onde o envio nasceu (grupo do
        // catch-group, form do botão), depois na página. Plugin ainda não portado: o evento antigo, até o porte.
        'set-value': function (action, ctx) {
            var p   = action.payload || action;
            var key = p.key || '';
            var val = p.value;
            if (!key) return;
            var el = _controlByKey(p.plugin, key, ctx);
            if (el) { el.value = val; return; }
            document.dispatchEvent(new CustomEvent('ozi:set-value', {
                bubbles: true,
                detail:  { plugin: p.plugin || '', key: key, value: val }
            }));
        },

        'set-options': function (action, ctx) {
            var p       = action.payload || action;
            var key     = p.key || '';
            var options = p.options || [];
            if (!key) return;
            var el  = _controlByKey(p.plugin, key, ctx);
            var api = el && window.OZI && window.OZI.integrations && window.OZI.integrations.pluginApi(el.__oziControl);
            if (api && typeof api.setOptions === 'function') { api.setOptions(el, options); return; }
            document.dispatchEvent(new CustomEvent('ozi:set-options', {
                bubbles: true,
                detail:  { plugin: p.plugin || '', key: key, options: options }
            }));
        }
    };


    // ---------------------------------------------
    // [6] EXECUCAO DE UMA ACAO
    // Prioridade: handler customizado -> tema -> universal -> warn
    // Devolve o que o handler devolveu: uma Promise (o diálogo) faz o _runList esperar.
    // ---------------------------------------------

    function _runOne(action, ctx) {
        if (!action || !action.type) return undefined;

        var type = String(action.type).toLowerCase();
        _log('executando:', type, action);

        // 1. handler customizado (dev registrou via registerHandler)
        if (_handlers[type]) {
            try { return _handlers[type](action, ctx); } catch (e) { _log('erro em handler "' + type + '":', e); }
            return undefined;
        }

        // 2. adapter de tema
        var theme   = _theme();
        var adapter = _themeAdapters[theme] || _themeAdapters['default'];
        if (adapter && adapter[type]) {
            try { return adapter[type](action, ctx); } catch (e) { _log('erro em adapter "' + theme + '" para "' + type + '":', e); }
            return undefined;
        }

        // 3. handler universal
        if (_universalHandlers[type]) {
            try { return _universalHandlers[type](action, ctx); } catch (e) { _log('erro em handler universal "' + type + '":', e); }
            return undefined;
        }

        _log('warn: tipo de action nao reconhecido:', type);
        console.warn('[OZI:actions] action nao mapeada:', type, action);
        return undefined;
    }

    /**
     * [3.x K2] Roda a lista a partir de `i`, em ordem. Até o primeiro handler que devolve uma Promise (um diálogo),
     * tudo é síncrono, como antes; dali em diante, as próximas esperam a Promise assentar (cumprida ou não).
     */
    function _runList(list, ctx, i) {
        for (; i < list.length; i++) {
            var r = _runOne(list[i], ctx);
            if (r && typeof r.then === 'function') {
                var next = i + 1;
                return Promise.resolve(r).then(null, function (e) { _log('acao com erro:', e); })
                    .then(function () { return _runList(list, ctx, next); });
            }
        }
        return Promise.resolve();
    }


    // ---------------------------------------------
    // [7] API PUBLICA — OZI.modules.actions
    // ---------------------------------------------

    var actions = {

        // [3.x K2] devolve uma Promise que assenta quando a lista termina (com diálogo, depois de ele fechar)
        run: function (actionsArr, ctx) {
            if (!Array.isArray(actionsArr) || !actionsArr.length) return Promise.resolve();
            return _runList(actionsArr, ctx || {}, 0);
        },

        registerHandler: function (type, fn) {
            if (!type || typeof fn !== 'function') {
                _log('registerHandler: type e fn sao obrigatorios.');
                return;
            }
            _handlers[String(type).toLowerCase()] = fn;
            _log('handler registrado:', type);
        },

        registerThemeAdapter: function (theme, handlers) {
            if (!theme || !handlers || typeof handlers !== 'object') {
                _log('registerThemeAdapter: theme e handlers sao obrigatorios.');
                return;
            }
            _themeAdapters[theme] = _extend(_themeAdapters[theme] || {}, handlers);
            _log('theme adapter registrado:', theme);
        },

        getHandlers: function () {
            return {
                custom:    Object.keys(_handlers),
                themes:    Object.keys(_themeAdapters),
                universal: Object.keys(_universalHandlers)
            };
        }
    };


    // ---------------------------------------------
    // [8] EXPOSICAO
    // ---------------------------------------------

    // alias objeto — imediato (sem depender do OZI)
    window.OziActions = actions;

    function _boot() {
        // namespace OZI
        if (window.OZI && window.OZI.modules) {
            window.OZI.modules.actions = actions;
        }

        // compat v0.x — zldActions (B2: sai com a rampa)
        window.zldActions = function (actionsArr, ctx) {
            if (window.OZI && window.OZI.conf && window.OZI.conf.core && window.OZI.conf.core.log) {
                console.warn('[OZI] zldActions depreciado. Use OZI.modules.actions.run().');
            }
            actions.run(actionsArr, ctx);
        };

        // hook OZI — sem acao necessaria, registro para consistencia
        if (window.OZI && window.OZI.hooks) {
            window.OZI.hooks.afterRender.register('module:actions', function () {
                // sem reinit necessario — handlers sao globais
            });
        }

        _log('ozi-actions v2.0.0 pronto. tema:', _theme());
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
