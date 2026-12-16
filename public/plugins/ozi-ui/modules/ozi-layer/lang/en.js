/**
 * modules/ozi-layer/lang/en.js
 * Texts of the layer engine (ozi-modal, ozi-sidebar) for content by URL (K1, layer 2).
 * The other error texts come from ozi-load (load.network, load.status, load.timeout…).
 */

(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;

    lang.register('en', {
        layer: {
            sessionExpired: 'Your session has expired.',
            reloadPage:     'Reload the page',
            retry:          'Try again'
        }
    });
})(window);
