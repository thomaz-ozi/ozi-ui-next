/**
 * ------------------------------------------
 * ozi-confirm
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.0 (2026-12-17) — K2, camada 2: novo (ozi-modal-dialogos.md §7, os 4 pontos decididos com o autor em 17/12).
 * O caso real: o `data-zld-confirm` do Central RH nunca existiu e os botões excluíam sem perguntar.
 *   1. data-ozi-confirm="pergunta" + -title, -variant, -ok, -cancel, -icon; o diálogo é o da camada 1
 *      (desde 22/12, o do OZI.behaviors.confirm.ask(); deps: modal). Atributos lidos na hora do clique.
 *   2. Fora de formulário: ouvinte de click na CAPTURA do document (antes do ozi-load, do wire:click e dos ouvintes
 *      do app); segura, pergunta e, se confirmar, refaz o clique no mesmo elemento, marcado para passar direto.
 *      Com o diálogo daquele elemento aberto, os cliques nele são segurados. Ctrl/Shift + clique também pergunta.
 *   3. Formulário (<form data-ozi-confirm> ou um botão de envio com o atributo): a pergunta vem no SUBMIT, depois do
 *      gate do ozi-validate. A ordem sai sem um plugin chamar o outro: o ouvinte do document só ARMA um ouvinte de
 *      captura no próprio <form>; o gate do validate (captura do document) roda antes de o evento chegar ao form e,
 *      se barrar (stopImmediatePropagation), o ozi-confirm nem é chamado. O clique no botão de envio também é
 *      segurado para os ouvintes de clique dele (wire:click, ozi-load), mas a ação padrão (o envio) segue; se
 *      confirmar, o clique é refeito (ouvintes + envio, com o nome e o valor do botão), senão requestSubmit().
 *   4. Vazio = confirm.default do idioma; sem o modal, o clique passa com aviso de desenvolvimento; eventos
 *      ozi:confirm-confirmed / ozi:confirm-canceled no elemento.
 *
 * 3.0 (2026-12-17) — K2, camada 3 (ozi-modal-dialogos.md §8, autor):
 *   - ponto 4: `data-zld-confirm="msg"` é apelido que funciona, com aviso em dev, até a 4.0 (o atributo que o Central
 *     RH escreveu esperando a pergunta). Os `data-ozi-confirm-*` do mesmo elemento valem; com os dois, vale o novo.
 *   - ponto 3e: `_passing(el)` (o clique/envio refeito pelo ozi-confirm está passando por `el` ou um ancestral) e
 *     `_options(el)`, para a integração Livewire assumir o `wire:confirm` sem perguntar duas vezes.
 *
 * 3.0 (2026-12-22) — K3, camada 2 (ozi-notify.md §8 ponto 3, A2; #68, autor): o ozi-confirm é o dono do "confirm".
 *   OZI.behaviors.confirm.ask(msg, opções) → Promise<boolean> (as opções e o diálogo do K2, sem mudança), no lugar do
 *   OZI.components.modal.confirm(), que saiu sem apelido. O atributo usa o mesmo diálogo.
 *
 * Dependências: ozi.js (OZI.helpers, OZI.lang, OZI.attrs), components/ozi-modal. Expõe: OZI.behaviors.confirm.
 */

(function (window, document) {
    'use strict';

    if (Object.prototype.hasOwnProperty.call(window, 'OziConfirm')) return;

    var ATTRS = {
        root:    'data-ozi-confirm',
        title:   'data-ozi-confirm-title',
        variant: 'data-ozi-confirm-variant',
        ok:      'data-ozi-confirm-ok',
        cancel:  'data-ozi-confirm-cancel',
        icon:    'data-ozi-confirm-icon'
    };
    // 3.x (K2 camada 3, ponto 4): apelido que funciona, com aviso, até a 4.0
    var ZLD = 'data-zld-confirm';
    var ROOT_SEL = '[' + ATTRS.root + '], [' + ZLD + ']';

    // >>> manifest:runtime — fatia de execução de behaviors/ozi-confirm/ozi-confirm.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-confirm",
        "namespace": "confirm",
        "attributes": [
            {"name": "data-ozi-confirm", "type": "string"},
            {"name": "data-ozi-confirm-title", "type": "string"},
            {"name": "data-ozi-confirm-variant", "type": "enum", "default": "primary", "values": ["primary", "danger", "success", "warning", "info"]},
            {"name": "data-ozi-confirm-ok", "type": "string"},
            {"name": "data-ozi-confirm-cancel", "type": "string"},
            {"name": "data-ozi-confirm-icon", "type": "string"}
        ],
        "events": [
            {"name": "ozi:confirm-confirmed", "detail": {"component": "'ozi-confirm'", "name": "string | null", "value": "true", "source": "'user'", "message": "string"}},
            {"name": "ozi:confirm-canceled", "detail": {"component": "'ozi-confirm'", "name": "string | null", "value": "false", "source": "'user'", "message": "string"}}
        ],
        "api": ["ask", "inspect"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    var SET = typeof WeakSet === 'function';
    var _pass    = SET ? new WeakSet() : null;   // o clique/envio refeito pelo próprio ozi-confirm: passa direto
    var _pending = SET ? new WeakSet() : null;   // elemento (ou form) com o diálogo aberto
    var _armed   = SET ? new WeakSet() : null;   // forms com o ouvinte de captura já posto


    // ---------------------------------------------
    // [1] UTILITÁRIOS
    // ---------------------------------------------

    function t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback;
    }

    function devWarn(key, text) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') return h._devWarn(key, text, 'confirm');
        if (window.console) console.warn('[OZI:confirm] ' + text['pt-BR']);
        return true;
    }

    function emit(el, name, detail) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.emit === 'function') return h.emit(el, name, detail, { cancelable: false });
        return el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail }));
    }

    function modalApi() {
        var m = window.OZI && window.OZI.components && window.OZI.components.modal;
        return m && typeof m._dialog === 'function' ? m : null;   // o construtor interno do motor (K3 camada 2)
    }

    /** O diálogo de confirmação (o mesmo do `ask()` público): Promise<boolean>. */
    function dialog(msg, opts) {
        return modalApi()._dialog('confirm', msg, opts, 'OZI.behaviors.confirm.ask');
    }

    /** Tem a pergunta: o atributo novo ou o apelido `data-zld-confirm`. */
    function hasAsk(el) {
        return !!el && el.nodeType === 1 && (el.hasAttribute(ATTRS.root) || el.hasAttribute(ZLD));
    }

    function messageOf(el) {
        var m = el.getAttribute(ATTRS.root);
        if (m === null && el.hasAttribute(ZLD)) {
            m = el.getAttribute(ZLD);
            devWarn('confirm:zld', {
                'pt-BR': 'data-zld-confirm nunca funcionou antes da 3.0; use data-ozi-confirm (o apelido sai na 4.0)',
                en:      'data-zld-confirm never worked before 3.0; use data-ozi-confirm (the alias goes away in 4.0)',
                es:      'data-zld-confirm nunca funcionó antes de 3.0; use data-ozi-confirm (el alias sale en 4.0)'
            });
        }
        return m && String(m).trim() ? String(m) : t('confirm.default', 'Confirmar esta ação?');
    }

    // as opções do confirm() da camada 1, pelos atributos (lidos na hora)
    function optionsOf(el) {
        var o = {}, v;
        if ((v = el.getAttribute(ATTRS.title)))   o.title = v;
        if ((v = el.getAttribute(ATTRS.variant))) o.variant = v;
        if ((v = el.getAttribute(ATTRS.ok)))      o.okText = v;
        if ((v = el.getAttribute(ATTRS.cancel)))  o.cancelText = v;
        if ((v = el.getAttribute(ATTRS.icon)))    o.icon = v;
        return o;
    }

    // o botão que envia um form (o mesmo que o navegador usa como `submitter`)
    function submitterOf(target) {
        var b = target.closest ? target.closest('button, input[type="submit"], input[type="image"]') : null;
        if (!b || !b.form || b.disabled) return null;
        if (b.tagName === 'BUTTON') return (b.getAttribute('type') || 'submit').toLowerCase() === 'submit' ? b : null;
        return b;
    }

    function noModal(el) {
        devWarn('confirm:no-modal', {
            'pt-BR': 'data-ozi-confirm sem o ozi-modal carregado: a ação seguiu SEM perguntar. Carregue o modal (chave "modal" no @oziScripts; o "confirm" já o traz pelas deps).',
            en:      'data-ozi-confirm without ozi-modal loaded: the action went on WITHOUT asking. Load the modal ("modal" key in @oziScripts; "confirm" already brings it through deps).',
            es:      'data-ozi-confirm sin ozi-modal cargado: la acción siguió SIN preguntar. Cargue el modal (clave "modal" en @oziScripts; "confirm" ya lo trae por las deps).'
        });
    }

    /** Abre o diálogo para `src` (quem tem o atributo); `lock` fica segurado enquanto ele está aberto. */
    function askFor(src, lock, then) {
        var msg = messageOf(src);
        if (_pending) _pending.add(lock);
        dialog(msg, optionsOf(src)).then(function (ok) {
            if (_pending) _pending['delete'](lock);
            var detail = { component: 'ozi-confirm', name: src.id || null, value: !!ok, source: 'user', message: msg };
            if (ok) {
                emit(src, 'ozi:confirm-confirmed', detail);
                then();
            } else {
                emit(src, 'ozi:confirm-canceled', detail);
            }
        });
    }

    function hold(e) {
        e.preventDefault();
        e.stopImmediatePropagation();
    }


    // ---------------------------------------------
    // [2] CLIQUE (fora de formulário) — ponto 2
    // ---------------------------------------------

    function onClick(e) {
        var target = e.target;
        if (!target || !target.closest) return;

        // botão de envio de um form com a pergunta (nele ou no form): a pergunta vem no submit (ponto 3).
        // Os ouvintes de clique dele (wire:click, ozi-load) esperam a resposta; o envio padrão segue até o form.
        var sub = submitterOf(target);
        if (sub && (hasAsk(sub) || hasAsk(sub.form))) {
            if (_pass && _pass.has(sub)) return;   // o clique refeito: tudo roda
            if (_pending && _pending.has(sub.form)) { hold(e); return; }
            if (!modalApi()) { noModal(sub); return; }
            e.stopImmediatePropagation();          // sem preventDefault: o envio segue para o validate e o form
            return;
        }

        var el = target.closest(ROOT_SEL);
        if (!el || el.tagName === 'FORM') return;   // no form, só o envio pergunta
        if (_pass && _pass.has(el)) return;
        if (_pending && _pending.has(el)) { hold(e); return; }
        if (!modalApi()) { noModal(el); return; }
        hold(e);
        // refaz onde a pessoa clicou (o botão dentro de um <div data-ozi-confirm> é quem tem o ouvinte)
        var again = target.nodeType === 1 && el.contains(target) ? target : el;
        askFor(el, el, function () {
            if (!el.isConnected) return;
            if (!again.isConnected) again = el;
            if (_pass) _pass.add(el);
            try { again.click(); } finally { if (_pass) _pass['delete'](el); }
        });
    }


    // ---------------------------------------------
    // [3] ENVIO DE FORMULÁRIO — ponto 3 (o validate antes, decidido no próprio form)
    // ---------------------------------------------

    function sourceOf(form, sub) {
        if (hasAsk(sub)) return sub;
        return hasAsk(form) ? form : null;
    }

    // na captura do document: só arma o ouvinte do form (que roda depois do gate do validate)
    function onSubmitArm(e) {
        var form = e.target;
        if (!form || form.tagName !== 'FORM' || !sourceOf(form, e.submitter)) return;
        if (_armed && _armed.has(form)) return;
        if (_armed) _armed.add(form);
        form.addEventListener('submit', onFormSubmit, true);
    }

    function onFormSubmit(e) {
        var form = e.currentTarget, sub = e.submitter || null;
        var src = sourceOf(form, sub);
        if (!src) return;
        if (_pass && _pass.has(form)) return;
        if (_pending && _pending.has(form)) { hold(e); return; }
        if (!modalApi()) { noModal(src); return; }
        hold(e);
        askFor(src, form, function () {
            if (!form.isConnected) return;
            if (_pass) _pass.add(form);
            try {
                // o botão de novo: os ouvintes de clique dele rodam e o envio leva o nome e o valor dele
                if (sub && sub.isConnected && sub.form === form && !sub.disabled) {
                    if (_pass) _pass.add(sub);
                    try { sub.click(); } finally { if (_pass) _pass['delete'](sub); }
                } else if (typeof form.requestSubmit === 'function') {
                    form.requestSubmit();
                } else {
                    form.submit();
                }
            } finally {
                if (_pass) _pass['delete'](form);
            }
        });
    }

    document.addEventListener('click', onClick, true);
    document.addEventListener('submit', onSubmitArm, true);


    // ---------------------------------------------
    // [4] API — OZI.behaviors.confirm
    // ---------------------------------------------

    /** O refeito pelo próprio ozi-confirm está passando por `el` (ou por um ancestral dele, ou pelo form dele). */
    function passing(el) {
        if (!_pass) return false;
        for (var n = el; n && n.nodeType === 1; n = n.parentElement) {
            if (_pass.has(n)) return true;
        }
        return !!(el && el.form && _pass.has(el.form));
    }

    /**
     * [K3 camada 2, #68] a pergunta pela API: Promise<boolean>. O confirm já depende do modal (deps); se mesmo assim ele
     * faltar, a Promise é rejeitada e o console avisa: nunca resolve sozinha (nem `true`, que faria sem perguntar,
     * nem `false`, que esconderia o erro de montagem).
     */
    function askApi(message, opts) {
        if (modalApi()) return dialog(message, opts);
        devWarn('confirm:ask-no-modal', {
            'pt-BR': 'OZI.behaviors.confirm.ask(): o diálogo precisa do ozi-modal (a chave "confirm" já o traz pelas deps); a Promise foi rejeitada',
            en:      'OZI.behaviors.confirm.ask(): the dialog needs ozi-modal (the "confirm" key already brings it through deps); the Promise was rejected',
            es:      'OZI.behaviors.confirm.ask(): el diálogo necesita ozi-modal (la clave "confirm" ya lo trae por las deps); la Promise fue rechazada'
        });
        var err = new Error('ozi-confirm: ask() needs ozi-modal on the page');
        err.code = 'no-modal';
        return Promise.reject(err);
    }

    var api = {
        attrs: ATTRS,
        ask: askApi,
        // internos (integrations/): não são contrato público
        _passing: passing,
        _options: function (el) { return el && el.nodeType === 1 ? optionsOf(el) : {}; },
        inspect: function (el) {
            el = el && el.closest ? el.closest(ROOT_SEL) : null;
            if (!el) return null;
            var isSub = !!submitterOf(el) || el.tagName === 'FORM';
            return { message: messageOf(el), options: optionsOf(el), on: isSub ? 'submit' : 'click', modal: !!modalApi() };
        }
    };

    Object.defineProperty(window, 'OziConfirm', { value: api, enumerable: false, configurable: true });

    function _expose() {
        if (window.OZI && window.OZI.behaviors) window.OZI.behaviors.confirm = api;
    }
    if (window.OZI && window.OZI.behaviors) _expose();
    else document.addEventListener('DOMContentLoaded', _expose);

})(window, document);
