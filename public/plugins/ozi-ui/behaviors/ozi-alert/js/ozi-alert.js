/**
 * ------------------------------------------
 * ozi-alert
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.0 (2026-12-16) — K4, novo (decidido com o autor em 16/12: "seguir os passos do Bootstrap e ter
 * um ganho no TW"). Os 8 passos do alert do Bootstrap 5.3, pelo atributo:
 *   1. data-ozi-alert="danger" — as 8 cores do BS; sem valor = info (o "empty" do manifesto).
 *   2-4. partes .ozi-alert-link, .ozi-alert-title, .ozi-alert-icon: escritas pelo dev; o CSS mira o
 *        atributo, então o alert aparece pronto antes deste JS.
 *   5. data-ozi-alert-dismissible cria o botão .ozi-alert-close (rótulo common.close); botão próprio
 *      com data-ozi-alert-close. Some com opacidade (--ozi-alert-transition; prefers-reduced-motion =
 *      na hora) e sai do DOM. Foco automático: se estava dentro, vai ao próximo focável depois do alert
 *      (sem próximo, o anterior) — a doc do BS manda o dev fazer isso à mão.
 *   6. OZI.behaviors.alert.close(el); ozi:alert-close (cancelável) e ozi:alert-closed depois da
 *      animação, um instante ANTES de sair do DOM (o closed.bs.alert do BS sai com o elemento já
 *      fora, e não chega ao document).
 *   7. visual só por tokens --ozi-alert-* (CSS e temas).
 *   8. role="alert" em danger/warning, role="status" no resto (o do dev vale); aria-hidden no ícone
 *      sem aria-label.
 *   Extras (avisos da sessão, "não mostrar de novo", fechado depois do morph) e o <x-ozi-alert> (B13)
 *   ficam para depois.
 *
 * 3.0 (2026-12-22) — K3, camada 2 (ozi-notify.md §8 ponto 3, A2; #68, autor): o ozi-alert é o dono do "alert",
 *   caixa fixa (o atributo) ou diálogo pela API: OZI.behaviors.alert.open(msg, opções) → Promise<void>, com o diálogo
 *   do K2 (a mesma cara, autor 22/12) feito pelo motor do ozi-modal. A chave `modal` é pedida, não dependência fixa:
 *   sem ela, Promise rejeitada + aviso. Substitui o OZI.components.modal.alert(), que saiu sem apelido.
 *
 * Dependências: ozi.js (OZI.hooks, OZI.helpers, OZI.lang, OZI.attrs) — zero jQuery. O open() usa o ozi-modal (pedido).
 * Expõe: OZI.behaviors.alert. Sem valor de formulário.
 */

(function (window, document) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD - Singleton
    // ---------------------------------------------

    if (Object.prototype.hasOwnProperty.call(window, 'OziAlert')) return;


    // ---------------------------------------------
    // [2] SELETORES, ATRIBUTOS E MANIFESTO
    // ---------------------------------------------

    var ATTRS = {
        root:        'data-ozi-alert',
        dismissible: 'data-ozi-alert-dismissible',
        close:       'data-ozi-alert-close'
    };

    var SELECTORS = {
        root:  '[data-ozi-alert]',
        close: '[data-ozi-alert-close]',
        icon:  '.ozi-alert-icon'
    };

    var CLOSE_CLASS = 'ozi-alert-close';

    // cores que interrompem o leitor de tela (role="alert"); as outras são role="status"
    var ASSERTIVE = { danger: true, warning: true };

    // ícone "close" do MDI (pictogrammers.com/library/mdi), o mesmo desenho do .btn-close do BS
    var CLOSE_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">' +
        '<path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg>';

    // >>> manifest:runtime — fatia de execução de behaviors/ozi-alert/ozi-alert.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-alert",
        "namespace": "alert",
        "attributes": [
            {"name": "data-ozi-alert", "type": "enum", "empty": "info", "values": ["primary", "secondary", "success", "danger", "warning", "info", "light", "dark"]},
            {"name": "data-ozi-alert-dismissible", "type": "flag"},
            {"name": "data-ozi-alert-close", "type": "flag"},
            {"name": "data-ozi-alert-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:alert-close", "detail": {"component": "'ozi-alert'", "name": "string | null", "value": "null", "source": "'user' | 'api'", "variant": "string"}},
            {"name": "ozi:alert-closed", "detail": {"component": "'ozi-alert'", "name": "string | null", "value": "null", "source": "'user' | 'api'", "variant": "string"}}
        ],
        "api": ["close", "open", "inspect"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    // registra a fatia no core: config resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    function rootAttr() {
        for (var i = 0; i < MANIFEST.attributes.length; i++) {
            if (MANIFEST.attributes[i].name === ATTRS.root) return MANIFEST.attributes[i];
        }
        return { values: [], empty: 'info' };
    }


    // ---------------------------------------------
    // [3] UTILITÁRIOS
    // ---------------------------------------------

    function str(value) {
        return String(value == null ? '' : value).trim();
    }

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback;
    }

    /** A cor do alert: pela configuração resolvida do core (inválida avisa lá e vira info). */
    function variantOf(el) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(el, MANIFEST.namespace) : null;
        if (c && c.alert) return c.alert;
        // sem o core (carga avulsa): o próprio atributo, com o "empty" do manifesto
        var meta = rootAttr();
        var v = str(el.getAttribute(ATTRS.root));
        return (meta.values || []).indexOf(v) > -1 ? v : meta.empty;
    }

    /** Duração do fechar: o token --ozi-alert-transition (ms ou s); 0 com movimento reduzido. */
    function durationOf(el) {
        if (reducedMotion()) return 0;
        var raw = str(window.getComputedStyle(el).getPropertyValue('--ozi-alert-transition'));
        var m = /^(\d*\.?\d+)\s*(ms|s)?$/.exec(raw);
        if (!m) return 150;
        var n = parseFloat(m[1]);
        return m[2] === 's' ? n * 1000 : n;
    }

    function rootOf(el) {
        if (!el || el.nodeType !== 1) return null;
        return el.closest ? el.closest(SELECTORS.root) : null;
    }


    // ---------------------------------------------
    // [4] MONTAGEM — role, ícone e botão de fechar
    // Idempotente: roda no boot e a cada afterRender (Livewire, ozi-load).
    // ---------------------------------------------

    function mount(el) {
        var variant = variantOf(el);

        // [passo 8] role pela cor; o role escrito pelo dev vale
        if (!el.hasAttribute('role')) el.setAttribute('role', ASSERTIVE[variant] ? 'alert' : 'status');

        // [passo 8] ícone decorativo não é lido
        Array.prototype.forEach.call(el.querySelectorAll(SELECTORS.icon), function (icon) {
            if (rootOf(icon) !== el) return;
            if (icon.hasAttribute('aria-label') || icon.hasAttribute('aria-labelledby')) return;
            if (!icon.hasAttribute('aria-hidden')) icon.setAttribute('aria-hidden', 'true');
        });

        // [passo 5] botão criado só se não houver um (do dev ou de uma montagem anterior)
        if (el.hasAttribute(ATTRS.dismissible) && !ownClose(el)) {
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = CLOSE_CLASS;
            btn.setAttribute(ATTRS.close, '');
            btn.setAttribute('aria-label', t('common.close', 'Fechar'));
            btn.innerHTML = CLOSE_SVG;
            el.appendChild(_part(btn, el, 'close'));
        }
    }

    // [3.x B13] class:parte: classes do app numa parte (data-ozi-alert-class-{parte})
    function _part(node, owner, part) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        return h && h._partClass ? h._partClass(node, owner, 'data-ozi-alert-class-' + part) : node;
    }

    function ownClose(el) {
        var all = el.querySelectorAll(SELECTORS.close);
        for (var i = 0; i < all.length; i++) {
            if (rootOf(all[i]) === el) return all[i];
        }
        return null;
    }

    function mountAll(root) {
        var scope = root || document;
        if (scope.nodeType === 1 && scope.matches && scope.matches(SELECTORS.root)) mount(scope);
        Array.prototype.forEach.call(scope.querySelectorAll(SELECTORS.root), mount);
    }


    // ---------------------------------------------
    // [5] FOCO — o próximo focável depois do alert (sem próximo, o anterior)
    // ---------------------------------------------

    var FOCUSABLE = 'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), ' +
        'select:not([disabled]), textarea:not([disabled]), summary, iframe, [contenteditable=""], ' +
        '[contenteditable="true"], [tabindex]';

    function focusable(node) {
        if (node.hasAttribute('tabindex') && parseInt(node.getAttribute('tabindex'), 10) < 0) return false;
        if (node.closest('[inert]')) return false;
        return !!(node.offsetWidth || node.offsetHeight || node.getClientRects().length);
    }

    function focusTarget(el) {
        var all = document.querySelectorAll(FOCUSABLE);
        var before = null;
        for (var i = 0; i < all.length; i++) {
            var node = all[i];
            if (el.contains(node) || !focusable(node)) continue;
            // eslint-disable-next-line no-bitwise
            if (el.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING) return node;
            before = node;
        }
        return before;
    }


    // ---------------------------------------------
    // [6] FECHAR
    // ---------------------------------------------

    function detailOf(el, source) {
        return {
            component: 'ozi-alert',
            name:      el.id || null,
            value:     null,
            source:    source === 'user' ? 'user' : 'api',
            variant:   variantOf(el)
        };
    }

    function emit(el, name, detail, cancelable) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.emit === 'function') return h.emit(el, name, detail, { cancelable: !!cancelable });
        return el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: detail }));
    }

    var _closing = typeof WeakSet === 'function' ? new WeakSet() : null;

    function close(target, source) {
        var el = rootOf(target);
        if (!el || !el.isConnected) return false;
        if (_closing && _closing.has(el)) return true;

        // [passo 6] antes de tudo: cancelável (o dev pode esconder por conta própria)
        if (!emit(el, 'ozi:alert-close', detailOf(el, source), true)) return false;
        if (_closing) _closing.add(el);

        var ms = durationOf(el);
        var finish = function () {
            if (!el.isConnected) return;
            var hadFocus = el.contains(document.activeElement);
            // [passo 6] depois da animação e um instante antes de sair do DOM: chega ao document
            emit(el, 'ozi:alert-closed', detailOf(el, source), false);
            if (!el.isConnected) return;   // um ouvinte já tirou o alert
            var next = hadFocus ? focusTarget(el) : null;
            el.remove();
            // [passo 5] foco automático (ganho sobre o BS)
            if (next && typeof next.focus === 'function') next.focus();
        };

        if (ms > 0 && typeof el.animate === 'function') {
            var anim = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'linear', fill: 'forwards' });
            anim.onfinish = finish;
            anim.oncancel = finish;
        } else {
            finish();
        }
        return true;
    }


    // ---------------------------------------------
    // [7] BIND — delegação no document
    // ---------------------------------------------

    document.addEventListener('click', function (e) {
        var btn = e.target && e.target.closest ? e.target.closest(SELECTORS.close) : null;
        if (!btn) return;
        var el = rootOf(btn);
        if (!el) return;
        e.preventDefault();   // não segue link nem envia formulário
        close(el, 'user');
    });


    // ---------------------------------------------
    // [8] API PÚBLICA — OZI.behaviors.alert
    // ---------------------------------------------

    /**
     * [K3 camada 2, #68] o alert como diálogo, sobre o motor do ozi-modal. A chave `modal` é pedida (A2), não é dependência
     * fixa: sem ela, a Promise é REJEITADA e o console avisa (autor, 19/12): o código depois do `await` não roda, e
     * nada redireciona sem ter mostrado a mensagem.
     */
    function open(message, opts) {
        var m = window.OZI && window.OZI.components && window.OZI.components.modal;
        if (m && typeof m._dialog === 'function') return m._dialog('alert', message, opts, 'OZI.behaviors.alert.open');
        var h = window.OZI && window.OZI.helpers;
        var text = {
            'pt-BR': 'OZI.behaviors.alert.open(): o diálogo precisa do ozi-modal. Inclua a chave "modal" (@oziScripts ou oziConf); a Promise foi rejeitada',
            en:      'OZI.behaviors.alert.open(): the dialog needs ozi-modal. Include the "modal" key (@oziScripts or oziConf); the Promise was rejected',
            es:      'OZI.behaviors.alert.open(): el diálogo necesita ozi-modal. Incluya la clave "modal" (@oziScripts u oziConf); la Promise fue rechazada'
        };
        if (h && typeof h._devWarn === 'function') h._devWarn('alert:no-modal', text, 'alert');
        else if (window.console) console.warn('[OZI:alert] ' + text['pt-BR']);
        var err = new Error('ozi-alert: open() needs the "modal" key (ozi-modal) on the page');
        err.code = 'no-modal';
        return Promise.reject(err);
    }

    var alertBehavior = {
        close: function (el) { return close(el, 'api'); },
        open: open,
        /* gancho do OZI.inspect (core/ozi-inspect.js): só leitura */
        inspect: function (el) {
            if (!el || !el.hasAttribute || !el.hasAttribute(ATTRS.root)) return { mounted: false };
            var variant = variantOf(el);
            var raw = str(el.getAttribute(ATTRS.root));
            var btn = ownClose(el);
            var out = { mounted: el.hasAttribute('role'), state: {
                variant: variant, role: el.getAttribute('role'),
                dismissible: el.hasAttribute(ATTRS.dismissible), closeButton: !!btn
            } };
            var problems = [];
            if (raw && (rootAttr().values || []).indexOf(raw) === -1) {
                problems.push({ code: 'invalid-variant', message: ATTRS.root + '="' + raw + '" → ' + variant });
            }
            if (btn && !btn.getAttribute('aria-label') && !str(btn.textContent)) {
                problems.push({ code: 'close-without-label', message: ATTRS.close + ' sem aria-label nem texto' });
            }
            if (problems.length) out.problems = problems;
            return out;
        }
    };

    // interno (guarda de singleton, B37); o contrato público é OZI.behaviors.alert
    Object.defineProperty(window, 'OziAlert', { value: alertBehavior, enumerable: false, configurable: true });


    // ---------------------------------------------
    // [9] AUTO-INIT E HOOKS
    // ---------------------------------------------

    function _expose() {
        if (window.OZI && window.OZI.behaviors) {
            window.OZI.behaviors.alert = alertBehavior;
        }

        if (window.OZI && window.OZI.hooks && window.OZI.hooks.afterRender) {
            window.OZI.hooks.afterRender.register('behavior:alert', function (root) {
                mountAll(root);
            });
        } else {
            mountAll(document);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _expose);
    } else {
        _expose();
    }

})(window, document);
