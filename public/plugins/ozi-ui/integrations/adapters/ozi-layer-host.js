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

    /** O oziClose() do trait: fecha a camada onde `el` está, ou a do id (pelo caminho normal do motor). */
    function close(el, id) {
        var m = layers();
        if (!m) return false;
        var layer = id ? m.get(id) : (el ? m.of(el) : null);
        return layer ? m.close(layer, 'api') : false;
    }

    Object.defineProperty(window, 'OziLayerHost', { value: { close: close, scan: scan }, enumerable: false, configurable: true });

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
