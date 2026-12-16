/**
 * ------------------------------------------
 * ozi-modal
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-16) — K1, camada 1: novo. Casca fina sobre o motor modules/ozi-layer (<dialog>.showModal(), pilha,
 * Esc, foco, destruir por padrão / `keep` oculta). Conteúdo por `#template` ou URL (camada 2: o motor busca pelo ozi-load). Vocabulário
 * (K1-c) provisório; eventos (K1-d) no padrão do ozi-alert: -open, -close (cancelável), -closed (autor, 16/12);
 * camada 2: -error (cancelável) no conteúdo por URL que falhou.
 *
 * Dependências: ozi.js, modules/ozi-layer. Expõe: OZI.components.modal (open, close, destroy, inspect).
 */

(function (window, document) {
    'use strict';

    if (Object.prototype.hasOwnProperty.call(window, 'OziModal')) return;

    // >>> manifest:runtime — fatia de execução de components/ozi-modal/ozi-modal.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-modal",
        "namespace": "modal",
        "attributes": [
            {"name": "data-ozi-modal", "type": "string"},
            {"name": "data-ozi-modal-title", "type": "string"},
            {"name": "data-ozi-modal-icon", "type": "string"},
            {"name": "data-ozi-modal-size", "type": "enum", "default": "md", "values": ["sm", "md", "lg", "xl", "fullscreen"]},
            {"name": "data-ozi-modal-scroll", "type": "flag"},
            {"name": "data-ozi-modal-static", "type": "flag"},
            {"name": "data-ozi-modal-keep", "type": "flag"},
            {"name": "data-ozi-modal-id", "type": "string"},
            {"name": "data-ozi-modal-close", "type": "flag"}
        ],
        "events": [
            {"name": "ozi:modal-open", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element'", "kept": "boolean"}},
            {"name": "ozi:modal-close", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element'", "kept": "boolean"}},
            {"name": "ozi:modal-closed", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element'", "kept": "boolean"}},
            {"name": "ozi:modal-error", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'url'", "kept": "boolean", "reason": "'http' | 'network' | 'timeout' | 'parse'", "status": "number", "url": "string"}}
        ],
        "api": ["open", "close", "destroy", "inspect"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    // os atributos que a casca do motor lê pelo OZI.attrs.config (lista aqui para o inspect e para a conferência do manifesto)
    var ATTRS = {
        root:   'data-ozi-modal',
        title:  'data-ozi-modal-title',
        icon:   'data-ozi-modal-icon',
        size:   'data-ozi-modal-size',
        scroll: 'data-ozi-modal-scroll',
        stat:   'data-ozi-modal-static',
        keep:   'data-ozi-modal-keep',
        id:     'data-ozi-modal-id',
        close:  'data-ozi-modal-close'
    };

    var SIZES = { sm: 1, md: 1, lg: 1, xl: 1, fullscreen: 1 };

    function _emit(el, name, detail, cancelable) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.emit === 'function') return h.emit(el, name, detail, { cancelable: !!cancelable });
        return el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: detail }));
    }

    var spec = {
        ns: 'modal',
        options: function (o) {
            var size = SIZES[o.size] ? o.size : 'md';
            var classes = ['ozi-modal--' + size];
            if (o.scroll) classes.push('ozi-modal--scroll');
            return { backdrop: true, classes: classes };
        },
        emit: function (kind, el, detail) {
            if (kind === 'open')         return _emit(el, 'ozi:modal-open', detail, false);
            if (kind === 'close') return _emit(el, 'ozi:modal-close', detail, true);   // cancelável
            if (kind === 'error') return _emit(el, 'ozi:modal-error', detail, true);   // cancelável (camada 2)
            return _emit(el, 'ozi:modal-closed', detail, false);
        }
    };

    function start() {
        var layer = window.OZI && window.OZI.modules && window.OZI.modules.layer;
        if (!layer || typeof layer.shell !== 'function') {
            if (window.console) console.warn('[OZI:modal] falta o modules/ozi-layer (deps do manifesto)');
            return;
        }
        var api = layer.shell(spec);
        api.attrs = ATTRS;
        Object.defineProperty(window, 'OziModal', { value: api, enumerable: false, configurable: true });
        window.OZI.components.modal = api;
    }

    if (window.OZI && window.OZI.modules && window.OZI.modules.layer) start();
    else document.addEventListener('DOMContentLoaded', start);

})(window, document);
