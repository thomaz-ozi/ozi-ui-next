/**
 * ------------------------------------------
 * ozi-layer-host
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote.
 *
 * O lado JS do hospedeiro Livewire `<livewire:ozi-layer-host />` (K1 camada 5, decidido com o autor, 17/12,
 * ozi-modal.md §11). Mora em integrations/: o motor (modules/ozi-layer) e os componentes (ozi-modal, ozi-sidebar)
 * não sabem o que é Livewire; daqui só se usa a porta genérica `open({ adopt })`.
 *
 *   - O hospedeiro desenha no servidor cada camada pedida (`[data-ozi-layer-item]`, com a casca inteira e o componente
 *     Livewire dentro do corpo, `wire:ignore.self` no elemento). Depois de cada atualização (OZI.hooks.afterRender),
 *     a camada nova é assumida pelo motor: `OZI.components.<tipo>.open({ adopt: el, id, …opções })`. Nada sai do lugar.
 *   - Fechou (o `ozi:<tipo>-closed` da camada): o hospedeiro é avisado (`closed(id)`) e tira a entrada (ou a guarda,
 *     com keep). O estado fica no próprio elemento (`data-ozi-layer-state`: open, closed, kept).
 *   - Reabrir uma guardada: o hospedeiro manda `ozi-layer-show` e a camada volta pelo id.
 *   - `OziLayerHost.close(el, id?)`: o `oziClose()` do trait (fecha a camada onde o componente está, ou a do id).
 *   - Avisos em desenvolvimento: pedido sem o hospedeiro na página; pedido recusado (assinatura inválida).
 *
 * K2 camada 3 (ozi-modal-dialogos.md §8 ponto 3, autor, 17/12): os diálogos prontos vindos do Livewire.
 *   - `OziLayerHost.dialog($wire, pedido)`: o `oziAlert()`/`oziConfirm()` do trait. Abre o
 *     OZI.components.modal.alert()/confirm() e, confirmado, chama o método do `then` no MESMO componente (o `else`
 *     no cancelar). Não precisa do hospedeiro na página. Sem o modal: o nativo + aviso.
 *   - `wire:confirm` assumido: a função interna do Livewire (`el.__livewire_confirm(acao, senao)`) passa a abrir o
 *     diálogo do OZI. Cuidado de segurança (autor): a ação só roda com o OK escolhido (`true`) ou quando o próprio
 *     ozi-confirm acabou de perguntar (o clique refeito, `_passing`: uma pergunta só); clique repetido com o diálogo
 *     aberto não roda; `wire:confirm.prompt` segue nativo; sem o modal, ou se o Livewire mudar a interna, fica a
 *     função dele (o `confirm()` nativo): nunca sem perguntar.
 */
(function (window, document) {
    'use strict';

    var HOST = '[data-ozi-layer-host]', ITEM = '[data-ozi-layer-item]', STATE = 'data-ozi-layer-state';

    function components(type) {
        var c = window.OZI && window.OZI.components;
        return c && (type === 'modal' || type === 'sidebar') ? c[type] : null;
    }

    function layers() { return window.OZI && window.OZI.modules && window.OZI.modules.layer; }

    function devWarn(key, text) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') return h._devWarn(key, text, 'layer-host');
        return false;
    }

    /** O $wire do hospedeiro em volta do elemento. */
    function wireOf(el) {
        var host = el && el.closest ? el.closest(HOST) : null;
        var id = host && host.getAttribute('wire:id');
        var lw = window.Livewire;
        if (!id || !lw || typeof lw.find !== 'function') return null;
        return lw.find(id) || null;
    }

    function call(wire, method) {
        var args = Array.prototype.slice.call(arguments, 2);
        var fn = typeof wire.$call === 'function' ? wire.$call : wire.call;
        if (typeof fn === 'function') return fn.apply(wire, [method].concat(args));
    }

    /** As camadas novas que o hospedeiro desenhou: o motor assume cada uma. */
    function scan() {
        Array.prototype.forEach.call(document.querySelectorAll(HOST + ' ' + ITEM), function (el) {
            if (el.hasAttribute(STATE)) return;
            var o = null;
            try { o = JSON.parse(el.getAttribute('data-ozi-layer-item') || ''); } catch (e) { o = null; }
            var api = o && components(o.type);
            if (!api) return;
            el.setAttribute(STATE, 'open');
            var opts = {}, src = o.options || {};
            Object.keys(src).forEach(function (k) { opts[k] = src[k]; });
            opts.adopt = el;
            opts.id = el.id;
            api.open(opts);
        });
    }

    ['modal', 'sidebar'].forEach(function (type) {
        document.addEventListener('ozi:' + type + '-closed', function (e) {
            var el = e.target;
            if (!el || !el.matches || !el.matches(ITEM) || !el.closest(HOST)) return;
            var kept = !!(e.detail && e.detail.kept);
            el.setAttribute(STATE, kept ? 'kept' : 'closed');
            var wire = wireOf(el);
            if (wire) call(wire, 'closed', el.id);
        });
    });

    // o hospedeiro reabre uma guardada (keep) pelo id
    window.addEventListener('ozi-layer-show', function (e) {
        var d = e.detail || {}, api = components(d.type), el = d.id ? document.getElementById(d.id) : null;
        if (!api || !el || el.getAttribute(STATE) !== 'kept') return;
        el.setAttribute(STATE, 'open');
        api.open({ id: d.id });
    });

    // pedido de abrir numa página sem o hospedeiro (só aviso: quem abre é o hospedeiro)
    window.addEventListener('ozi-layer-open', function () {
        if (document.querySelector(HOST)) return;
        devWarn('layer-host:missing', {
            'pt-BR': 'ozi-layer-open sem o hospedeiro na página: ponha <livewire:ozi-layer-host /> uma vez no layout',
            en: 'ozi-layer-open without the host on the page: put <livewire:ozi-layer-host /> once in the layout',
            es: 'ozi-layer-open sin el anfitrión en la página: ponga <livewire:ozi-layer-host /> una vez en el layout'
        });
    });

    // o hospedeiro recusou um pedido (assinatura inválida); ele só avisa com APP_DEBUG
    window.addEventListener('ozi-layer-refused', function (e) {
        var c = (e.detail && e.detail.name) || '?';
        devWarn('layer-host:refused:' + c, {
            'pt-BR': 'ozi-layer-host recusou abrir "' + c + '": pedido sem assinatura válida (use oziModal()/oziSidebar() ou OziLayer::modal()/sidebar())',
            en: 'ozi-layer-host refused to open "' + c + '": request without a valid signature (use oziModal()/oziSidebar() or OziLayer::modal()/sidebar())',
            es: 'ozi-layer-host rechazó abrir "' + c + '": pedido sin firma válida (use oziModal()/oziSidebar() u OziLayer::modal()/sidebar())'
        });
    });

    // ── diálogos prontos (K2 camada 3) ──────────────────────────────────────────

    function modalApi() {
        var m = window.OZI && window.OZI.components && window.OZI.components.modal;
        return m && typeof m.confirm === 'function' && typeof m.alert === 'function' ? m : null;
    }

    function confirmBehavior() {
        var c = window.OZI && window.OZI.behaviors && window.OZI.behaviors.confirm;
        return c && typeof c._passing === 'function' ? c : null;
    }

    function t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback;
    }

    function noModal(what) {
        devWarn('layer-host:dialog-no-modal:' + what, {
            'pt-BR': what + ' sem o ozi-modal carregado: caiu no diálogo nativo do navegador. Adicione "modal" ao @oziScripts',
            en: what + ' without ozi-modal loaded: fell back to the browser\'s native dialog. Add "modal" to @oziScripts',
            es: what + ' sin ozi-modal cargado: cayó en el diálogo nativo del navegador. Agregue "modal" a @oziScripts'
        });
    }

    /**
     * O oziAlert()/oziConfirm() do trait. `req` = { kind: 'alert'|'confirm', message, options, then, params, else,
     * elseParams }. Só a escolha `true` chama o `then`.
     */
    function dialog(wire, req) {
        req = req || {};
        var kind = req.kind === 'confirm' ? 'confirm' : 'alert';
        var msg = String(req.message == null ? '' : req.message);
        var follow = function (ok) {
            if (kind !== 'confirm' || !wire) return;
            var method = ok === true ? req.then : req['else'];
            var params = ok === true ? req.params : req.elseParams;
            if (method) call.apply(null, [wire, method].concat(Array.isArray(params) ? params : []));
        };
        var m = modalApi();
        if (!m) {
            noModal(kind === 'confirm' ? 'oziConfirm()' : 'oziAlert()');
            if (kind === 'alert') { window.alert(msg); return Promise.resolve(); }
            follow(window.confirm(msg) === true);
            return Promise.resolve();
        }
        if (kind === 'alert') return m.alert(msg, req.options || {});
        return m.confirm(msg, req.options || {}).then(follow);
    }

    /** O `wire:confirm…` do elemento: { message, prompt } ou null. */
    function wireConfirmOf(el) {
        var attrs = el.attributes;
        for (var i = 0; i < attrs.length; i++) {
            var n = attrs[i].name;
            if (n !== 'wire:confirm' && n.indexOf('wire:confirm.') !== 0) continue;
            var mods = n.split('.').slice(1);
            return { message: String(attrs[i].value).split('\\n').join('\n'), prompt: mods.indexOf('prompt') !== -1 };
        }
        return null;
    }

    var _asking = typeof WeakSet === 'function' ? new WeakSet() : null;   // elemento com o diálogo do wire:confirm aberto

    /** Troca a função interna do Livewire num elemento (uma vez por função: o Livewire põe outra a cada init). */
    function adoptWireConfirm(el) {
        var orig = el.__livewire_confirm;
        if (typeof orig !== 'function' || orig.__oziWrapped) return;
        var wrapped = function (action, instead) {
            var wc = wireConfirmOf(el);
            if (!wc || wc.prompt) return orig.call(this, action, instead);
            var cb = confirmBehavior();
            if (cb && cb._passing(el) === true) return action();   // o ozi-confirm acabou de perguntar
            var m = modalApi();
            if (!m) { noModal('wire:confirm'); return orig.call(this, action, instead); }
            if (_asking && _asking.has(el)) { instead(); return undefined; }   // clique repetido com o diálogo aberto
            if (_asking) _asking.add(el);
            var msg = wc.message.trim() ? wc.message : t('confirm.default', 'Confirmar esta ação?');
            var opts = cb && typeof cb._options === 'function' ? cb._options(el) : {};
            m.confirm(msg, opts).then(function (ok) {
                if (_asking) _asking['delete'](el);
                if (ok === true) action(); else instead();
            }, function () {
                if (_asking) _asking['delete'](el);
                instead();
            });
            return undefined;
        };
        wrapped.__oziWrapped = true;
        el.__livewire_confirm = wrapped;
    }

    // Na captura do document, antes do ouvinte do Livewire no elemento: troca a função de quem está no caminho do
    // evento. Evento fora desta lista (ou ouvinte .window/.document) fica com o confirm() nativo do Livewire.
    var WIRE_EVENTS = ['click', 'dblclick', 'contextmenu', 'mousedown', 'mouseup', 'pointerdown', 'pointerup',
        'submit', 'keydown', 'keyup', 'keypress', 'change', 'input', 'focusin', 'focusout', 'focus', 'blur'];
    function onWireEvent(e) {
        for (var n = e.target; n && n.nodeType === 1; n = n.parentElement) {
            if (typeof n.__livewire_confirm === 'function') adoptWireConfirm(n);
        }
    }
    WIRE_EVENTS.forEach(function (type) { document.addEventListener(type, onWireEvent, true); });

    /** O oziClose() do trait: fecha a camada onde `el` está, ou a do id (pelo caminho normal do motor). */
    function close(el, id) {
        var m = layers();
        if (!m) return false;
        var layer = id ? m.get(id) : (el ? m.of(el) : null);
        return layer ? m.close(layer, 'api') : false;
    }

    Object.defineProperty(window, 'OziLayerHost', { value: { close: close, scan: scan, dialog: dialog }, enumerable: false, configurable: true });

    function boot() {
        var hooks = window.OZI && window.OZI.hooks;
        if (hooks && hooks.afterRender && typeof hooks.afterRender.register === 'function') {
            hooks.afterRender.register('layer-host', scan);
        }
        scan();
    }
    if (window.OZI && typeof window.OZI.ready === 'function') window.OZI.ready(boot);
    else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();

})(window, document);
