/*
 * Satélite de mentira (fixture da porta dos satélites). Forma do CDN/standalone: o build de um satélite de
 * verdade gera este arquivo do ozi-satellite.json (uma fonte). Base = a pasta deste arquivo.
 */
(function (window, document) {
    'use strict';
    var me   = document.currentScript;
    var base = me && me.src ? String(me.src).replace(/[^\/]*(?:[?#].*)?$/, '') : '';
    (window.__oziSatellites = window.__oziSatellites || []).push({
        package: 'ozi-ui/sonda',
        core:    '3.0',
        base:    base,
        plugins: {
            sonda: {
                deps: ['load'],
                js: 'js/ozi-sonda.js',
                css: 'css/ozi-sonda.css',
                lang: 'lang/{lang}.js',
                icons: 'svg/',
                manifest: 'ozi-sonda.manifest.json'
            }
        }
    });
})(window, document);
