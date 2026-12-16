/**
 * modules/ozi-layer/lang/es.js
 * Textos del motor de las capas (ozi-modal, ozi-sidebar) para el contenido por URL (K1, capa 2).
 * Los demás textos del error vienen de ozi-load (load.network, load.status, load.timeout…).
 */

(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;

    lang.register('es', {
        layer: {
            sessionExpired: 'Su sesión expiró.',
            reloadPage:     'Recargar la página',
            retry:          'Intentar de nuevo'
        }
    });
})(window);
