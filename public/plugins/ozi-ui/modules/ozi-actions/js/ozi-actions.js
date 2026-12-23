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
 * Dependencias: ozi.js (OZI.conf, OZI.lang), modules/ozi-notify (a ação notify) — zero jQuery (contrato de camadas
 *   v2 §2). Modulo interno consumido por ozi-load. Integra com
 *   Bootstrap 5 via API NATIVA (window.bootstrap.Modal/Offcanvas), nunca jQuery.
 * Expoe: OZI.modules.actions, window.OziActions, window.zldActions (compat)
 *
 * Changelog:
 *   - 3.x (2026-12-22, K3 camada 2; ozi-notify.md §8 pontos 2 e 3, #68, autor): ação `notify` universal sobre o
 *     OZI.modules.notify (deps: notify). Campos: message|msg; tipo em level|variant (no payload, também type);
 *     duration|delay (sem eles, os 5 s do app); title, closable, icon, position, html: true; desconhecido → devWarn.
 *     Não espera. **`toast` é apelido com aviso até a 4.0** (a ação, o registerHandler('toast') e o `toast` do
 *     registerThemeAdapter seguem servindo). **Saem os toasts por tema** (UIToast/toastr/Toast do Bootstrap e o
 *     div.ozi-toast): outra biblioteca entra por registerHandler('notify', fn). Os diálogos `alert`/`confirm` passam
 *     aos donos (#68): OZI.behaviors.alert.open() e OZI.behaviors.confirm.ask(), com o modal na página; faltando
 *     algum, o nativo + aviso, como antes.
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
       opt-in do backend. [3.x K3] quem desenha o aviso agora é o OZI.modules.notify, que segue a mesma regra
       (textContent; innerHTML só com html: true). */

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

    // [3.x K3 camada 2] o `toast` por tema saiu (UIToast/toastr/Toast do Bootstrap e o div.ozi-toast): o aviso é a ação
    // universal `notify`, sobre o OZI.modules.notify. Outra biblioteca: registerHandler('notify', fn).
    _themeAdapters['bootstrap5'] = {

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

    /**
     * [3.x K3 camada 2, #68] quem abre o diálogo: o dono (`alert` → OZI.behaviors.alert.open, `confirm` →
     * OZI.behaviors.confirm.ask), com o motor do modal na página. Falta o dono ou o modal: null (cai no nativo + aviso,
     * como antes; a mensagem nunca some calada e o confirm nunca segue sem perguntar).
     */
    function _dialogApi(kind) {
        var O = window.OZI || {};
        var m = O.components && O.components.modal;
        if (!m || typeof m._dialog !== 'function') return null;
        var b = O.behaviors && O.behaviors[kind];
        var fn = b && (kind === 'confirm' ? b.ask : b.open);
        return typeof fn === 'function' ? fn : null;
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

        var fn = _dialogApi(kind);
        if (!fn) {
            // o que falta: o motor (modal) ou o dono (ozi-alert/ozi-confirm); um aviso por caso
            var M = window.OZI && window.OZI.components && window.OZI.components.modal;
            var miss = M && typeof M._dialog === 'function' ? 'ozi-' + kind : 'ozi-modal';
            var key  = miss === 'ozi-modal' ? 'modal' : kind;
            _devWarn('actions:dialog-missing:' + kind + ':' + key, {
                'pt-BR': 'ação ' + kind + ' sem o ' + miss + ' carregado: caiu no ' + kind + '() nativo do navegador. Adicione "' + key + '" ao @oziScripts',
                en:      kind + ' action without ' + miss + ' loaded: fell back to the browser\'s native ' + kind + '(). Add "' + key + '" to @oziScripts',
                es:      'acción ' + kind + ' sin ' + miss + ' cargado: cayó en el ' + kind + '() nativo del navegador. Agregue "' + key + '" a @oziScripts'
            });
            if (kind === 'alert') { window.alert(String(message)); return undefined; }
            return follow(window.confirm(String(message)) === true);
        }
        if (kind === 'alert') return fn(String(message), opts);
        return fn(String(message), opts).then(follow);
    }

    // ── aviso no canto (K3 camada 2, ozi-notify.md §8 pontos 2 e 3; #68) ──────────

    var NOTIFY_KNOWN = ['type', 'payload', 'message', 'msg', 'level', 'variant', 'duration', 'delay',
        'title', 'closable', 'icon', 'position', 'html'];

    function _renamed(oldName, newName) {
        var h = (window.OZI && window.OZI.helpers) || window.OziHelpers;
        if (h && typeof h._renamed === 'function') h._renamed(oldName, newName, 'actions');
    }

    /**
     * `notify` (e o apelido `toast`): os campos do 2.x e os do alert/confirm, para o OZI.modules.notify. Não espera: a
     * próxima ação roda na hora (com `redirect` depois, o aviso some na navegação; para avisar antes de sair, `alert`).
     */
    function _notify(action) {
        var flat = !(action.payload && typeof action.payload === 'object');
        var p = flat ? action : action.payload;
        Object.keys(p).forEach(function (k) {
            if (NOTIFY_KNOWN.indexOf(k) !== -1) return;
            _devWarn('actions:notify-field:' + k, {
                'pt-BR': 'ação notify: campo "' + k + '" desconhecido, ignorado (conhecidos: ' + NOTIFY_KNOWN.slice(2).join(', ') + ')',
                en:      'notify action: unknown field "' + k + '", ignored (known: ' + NOTIFY_KNOWN.slice(2).join(', ') + ')',
                es:      'acción notify: campo "' + k + '" desconocido, ignorado (conocidos: ' + NOTIFY_KNOWN.slice(2).join(', ') + ')'
            });
        });
        var message = p.message != null ? p.message : (p.msg != null ? p.msg : '');
        // o tipo: `level` (o do 2.x) ou `variant` (o do alert/confirm); na forma plana o `type` é o da ação, no payload
        // ele também pode ser o tipo (o 2.x lia `p.level || p.type`)
        var level = p.level != null ? p.level : (p.variant != null ? p.variant : (!flat && p.type != null ? p.type : null));
        var opts = {};
        if (level != null) opts.type = String(level);
        var dur = p.duration != null ? p.duration : p.delay;
        if (dur != null) opts.duration = dur;
        ['title', 'closable', 'icon', 'position'].forEach(function (k) { if (p[k] != null) opts[k] = p[k]; });
        if (p.html === true) opts.html = true;

        var n = window.OZI && window.OZI.modules && window.OZI.modules.notify;
        if (typeof n !== 'function') {
            _devWarn('actions:notify-missing', {
                'pt-BR': 'ação notify sem o ozi-notify carregado: o aviso foi só para o console. Adicione "notify" ao @oziScripts (o "actions" já o traz pelas deps)',
                en:      'notify action without ozi-notify loaded: the notice only went to the console. Add "notify" to @oziScripts ("actions" already brings it through deps)',
                es:      'acción notify sin ozi-notify cargado: el aviso solo fue a la consola. Agregue "notify" a @oziScripts ("actions" ya lo trae por las deps)'
            });
            console.info('[OZI:actions] notify:', opts.type || 'info', String(message));
            return undefined;
        }
        n(String(message), opts);
        return undefined;   // não espera (D2)
    }

    var _universalHandlers = {

        'notify': function (action) {
            return _notify(action);
        },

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
        // [3.x #68] a ação herda o nome do dono (ozi-notify): `toast` é apelido com aviso até a 4.0
        if (type === 'toast') {
            _renamed("{ type: 'toast' }", "{ type: 'notify' }");
            type = 'notify';
        }
        _log('executando:', type, action);

        // 1. handler customizado (dev registrou via registerHandler); o registrado como 'toast' serve o notify
        var custom = _handlers[type] || (type === 'notify' ? _handlers.toast : null);
        if (custom) {
            try { return custom(action, ctx); } catch (e) { _log('erro em handler "' + type + '":', e); }
            return undefined;
        }

        // 2. adapter de tema (idem: um 'toast' registrado por registerThemeAdapter serve o notify)
        var theme   = _theme();
        var adapter = _themeAdapters[theme] || _themeAdapters['default'];
        var byTheme = adapter && (adapter[type] || (type === 'notify' ? adapter.toast : null));
        if (byTheme) {
            try { return byTheme(action, ctx); } catch (e) { _log('erro em adapter "' + theme + '" para "' + type + '":', e); }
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
            var key = String(type).toLowerCase();
            // [3.x #68] o handler 'toast' segue servindo a ação (notify e o apelido toast), com aviso até a 4.0
            if (key === 'toast') _renamed("registerHandler('toast', fn)", "registerHandler('notify', fn)");
            _handlers[key] = fn;
            _log('handler registrado:', type);
        },

        registerThemeAdapter: function (theme, handlers) {
            if (!theme || !handlers || typeof handlers !== 'object') {
                _log('registerThemeAdapter: theme e handlers sao obrigatorios.');
                return;
            }
            if (Object.prototype.hasOwnProperty.call(handlers, 'toast')) {
                _renamed("registerThemeAdapter(tema, { toast })", "registerThemeAdapter(tema, { notify })");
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
