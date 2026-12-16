/**
 * modules/ozi-layer/lang/pt-BR.js
 * Textos do motor das camadas (ozi-modal, ozi-sidebar) para o conteúdo por URL (K1, camada 2).
 * Os demais textos do erro vêm do ozi-load (load.network, load.status, load.timeout…).
 */

(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;

    lang.register('pt-BR', {
        layer: {
            sessionExpired: 'Sua sessão expirou.',
            reloadPage:     'Recarregar a página',
            retry:          'Tentar de novo'
        }
    });
})(window);
