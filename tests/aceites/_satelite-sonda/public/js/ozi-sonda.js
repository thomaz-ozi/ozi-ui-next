/*
 * ozi-sonda — plugin de mentira de um satélite (fixture da porta dos satélites). Prova, no aceite:
 *   - a ordem: o `deps: ['load']` do descritor fez o ozi-load vir antes (window.__sondaLoadAntes);
 *   - o manifesto: a fatia entra no registro do OZI-W001 (atributos de autor e o interno -mounted);
 *   - o idioma (sonda.ready), o CSS (cor da raiz) e o ícone pela entrada `icons` (OZI.helpers.icon).
 */
(function (window, document) {
    'use strict';
    if (window.OZI && window.OZI.components && window.OZI.components.sonda) return;

    window.__sondaLoadAntes = !!(window.OZI && window.OZI.modules && window.OZI.modules.load);

    // >>> manifest:runtime — fatia de execução de ozi-sonda.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-sonda",
        "namespace": "sonda",
        "attributes": [
            {"name": "data-ozi-sonda", "type": "string"},
            {"name": "data-ozi-sonda-label", "type": "string"}
        ],
        "events": [],
        "api": [],
        "slots": [],
        "value": null,
        "internal": ["data-ozi-sonda-mounted"]
    };
    // <<< manifest:runtime

    var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
    if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);

    function t(key, fb) {
        var lang = window.OZI && window.OZI.lang;
        var v = lang && typeof lang.t === 'function' ? lang.t(key) : null;
        return v && v !== key ? v : fb;
    }

    function mount(el) {
        if (el.hasAttribute('data-ozi-sonda-mounted')) return;
        el.setAttribute('data-ozi-sonda-mounted', '');
        el.classList.add('ozi-sonda');
        var txt = document.createElement('span');
        txt.className = 'ozi-sonda-text';
        txt.textContent = t('sonda.ready', '?') + ' ' + (el.getAttribute('data-ozi-sonda-label') || el.getAttribute('data-ozi-sonda'));
        var ico = document.createElement('span');
        ico.className = 'ozi-sonda-icon';
        el.appendChild(ico);
        el.appendChild(txt);
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.icon === 'function') h.icon(ico, 'ping', { plugin: 'sonda' });
    }

    var api = {
        init: function (root) {
            var scope = root && root.querySelectorAll ? root : document;
            Array.prototype.forEach.call(scope.querySelectorAll('[data-ozi-sonda]'), mount);
            return api;
        },
        inspect: function (el) {
            return { mounted: el.hasAttribute('data-ozi-sonda-mounted'), state: { key: el.getAttribute('data-ozi-sonda') } };
        }
    };

    var OZI = window.OZI;
    if (OZI) {
        OZI.components = OZI.components || {};
        OZI.components.sonda = api;
        if (OZI.hooks && OZI.hooks.afterRender && typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:sonda', function (root) { api.init(root); });
        }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { api.init(); });
    else api.init();
})(window, document);
