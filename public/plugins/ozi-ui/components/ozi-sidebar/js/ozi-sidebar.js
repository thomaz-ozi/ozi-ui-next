/**
 * ------------------------------------------
 * ozi-sidebar
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-16) — K1, camada 1: novo (offcanvas). Mesmo motor do ozi-modal (modules/ozi-layer). Com fundo por
 * padrão (<dialog>.showModal()); `-no-backdrop` usa a Popover API (top layer, página usável) — K1-k. Conteúdo por
 * `#template` ou URL (camada 2: o motor busca pelo ozi-load). Eventos (K1-d) no padrão do ozi-alert: -open, -close
 * (cancelável), -closed; camada 2: -error (cancelável) no conteúdo por URL que falhou.
 * Camada 3 (o sidebar completo, autor 16/12): o mesmo botão abre e fecha (aria-expanded/aria-controls, pelo motor);
 * sem fundo, o Esc só fecha com o foco dentro do painel (motor); `-width` nas laterais e `-height` (novo) no topo e na
 * base (o que não serve para a posição é ignorado, com aviso em desenvolvimento; número sem unidade vira px); tokens
 * --ozi-sidebar-radius e --ozi-sidebar-shadow (CSS).
 *
 * Dependências: ozi.js, modules/ozi-layer. Expõe: OZI.components.sidebar (open, close, destroy, inspect).
 */

(function (window, document) {
    'use strict';

    if (Object.prototype.hasOwnProperty.call(window, 'OziSidebar')) return;

    // >>> manifest:runtime — fatia de execução de components/ozi-sidebar/ozi-sidebar.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-sidebar",
        "namespace": "sidebar",
        "attributes": [
            {"name": "data-ozi-sidebar", "type": "string"},
            {"name": "data-ozi-sidebar-position", "type": "enum", "default": "end", "values": ["start", "end", "top", "bottom"]},
            {"name": "data-ozi-sidebar-width", "type": "string"},
            {"name": "data-ozi-sidebar-height", "type": "string"},
            {"name": "data-ozi-sidebar-open", "type": "bool", "default": false},
            {"name": "data-ozi-sidebar-title", "type": "string"},
            {"name": "data-ozi-sidebar-icon", "type": "string"},
            {"name": "data-ozi-sidebar-no-backdrop", "type": "flag"},
            {"name": "data-ozi-sidebar-static", "type": "flag"},
            {"name": "data-ozi-sidebar-keep", "type": "flag"},
            {"name": "data-ozi-sidebar-id", "type": "string"},
            {"name": "data-ozi-sidebar-close", "type": "flag"},
            {"name": "data-ozi-sidebar-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:sidebar-open", "detail": {"component": "'ozi-sidebar'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element'", "kept": "boolean"}},
            {"name": "ozi:sidebar-close", "detail": {"component": "'ozi-sidebar'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element'", "kept": "boolean"}},
            {"name": "ozi:sidebar-closed", "detail": {"component": "'ozi-sidebar'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element'", "kept": "boolean"}},
            {"name": "ozi:sidebar-error", "detail": {"component": "'ozi-sidebar'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'url'", "kept": "boolean", "reason": "'http' | 'network' | 'timeout' | 'parse'", "status": "number", "url": "string"}}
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

    var ATTRS = {
        root:       'data-ozi-sidebar',
        position:   'data-ozi-sidebar-position',
        width:      'data-ozi-sidebar-width',
        height:     'data-ozi-sidebar-height',
        title:      'data-ozi-sidebar-title',
        icon:       'data-ozi-sidebar-icon',
        noBackdrop: 'data-ozi-sidebar-no-backdrop',
        stat:       'data-ozi-sidebar-static',
        keep:       'data-ozi-sidebar-keep',
        open:       'data-ozi-sidebar-open',   // no <template> (B13)
        id:         'data-ozi-sidebar-id',
        close:      'data-ozi-sidebar-close'
    };

    var POSITIONS = { start: 1, end: 1, top: 1, bottom: 1 };

    // de onde o painel entra (o motor anima o painel; `start`/`end` seguem a direção do texto)
    function framesOf(pos) {
        var rtl = document.documentElement.dir === 'rtl';
        var from = {
            start:  'translateX(' + (rtl ? '' : '-') + '100%)',
            end:    'translateX(' + (rtl ? '-' : '') + '100%)',
            top:    'translateY(-100%)',
            bottom: 'translateY(100%)'
        }[pos];
        return [{ transform: from }, { transform: 'none' }];
    }

    // número sem unidade vira px (o Central RH escrevia 680px; quem escreve 680 não fica sem nada)
    function sizeOf(v) {
        var s = String(v).trim();
        return /^\d+(\.\d+)?$/.test(s) ? s + 'px' : s;
    }

    function devWarn(key, text) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') h._devWarn(key, text, 'sidebar');
    }

    function filled(v) { return v !== undefined && v !== null && String(v).trim() !== ''; }

    function _emit(el, name, detail, cancelable) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.emit === 'function') return h.emit(el, name, detail, { cancelable: !!cancelable });
        return el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: detail }));
    }

    var spec = {
        ns: 'sidebar',
        partAttr: function (part) { return 'data-ozi-sidebar-class-' + part; },   // class:parte (B13)
        toggle: true,   // camada 3: o mesmo botão abre e fecha, com aria-expanded
        options: function (o) {
            var pos = POSITIONS[o.position] ? o.position : 'end';
            var noBackdrop = !!(o['no-backdrop'] || o.noBackdrop);
            var classes = ['ozi-sidebar--' + pos];
            if (noBackdrop) classes.push('ozi-sidebar--no-backdrop');
            var style = {};
            // -width nas laterais, -height no topo e na base (autor, 16/12); o outro é ignorado, com aviso
            var lateral = pos === 'start' || pos === 'end';
            var size = lateral ? o.width : o.height, outro = lateral ? 'height' : 'width', usa = lateral ? 'width' : 'height';
            if (filled(o[outro])) {
                devWarn('sidebar:' + outro + ':' + pos, {
                    'pt-BR': 'ozi-sidebar: -' + outro + ' não vale em position="' + pos + '" (ignorado); use -' + usa,
                    en: 'ozi-sidebar: -' + outro + ' does not apply to position="' + pos + '" (ignored); use -' + usa,
                    es: 'ozi-sidebar: -' + outro + ' no vale en position="' + pos + '" (ignorado); use -' + usa
                });
            }
            if (filled(size)) style['--ozi-sidebar-size'] = sizeOf(size);
            return { backdrop: !noBackdrop, classes: classes, style: style, frames: framesOf(pos) };
        },
        emit: function (kind, el, detail) {
            if (kind === 'open')         return _emit(el, 'ozi:sidebar-open', detail, false);
            if (kind === 'close') return _emit(el, 'ozi:sidebar-close', detail, true);   // cancelável
            if (kind === 'error') return _emit(el, 'ozi:sidebar-error', detail, true);   // cancelável (camada 2)
            return _emit(el, 'ozi:sidebar-closed', detail, false);
        }
    };

    function start() {
        var layer = window.OZI && window.OZI.modules && window.OZI.modules.layer;
        if (!layer || typeof layer.shell !== 'function') {
            if (window.console) console.warn('[OZI:sidebar] falta o modules/ozi-layer (deps do manifesto)');
            return;
        }
        var api = layer.shell(spec);
        api.attrs = ATTRS;
        Object.defineProperty(window, 'OziSidebar', { value: api, enumerable: false, configurable: true });
        window.OZI.components.sidebar = api;
    }

    if (window.OZI && window.OZI.modules && window.OZI.modules.layer) start();
    else document.addEventListener('DOMContentLoaded', start);

})(window, document);
