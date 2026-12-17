/**
 * behaviors/ozi-confirm/lang/en.js
 * Texto do ozi-confirm (K2, camada 2): a pergunta de um data-ozi-confirm vazio.
 * Os botões usam o common.confirm / common.cancel do core.
 */

(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;

    lang.register('en', {
        confirm: {
            default: 'Confirm this action?'
        }
    });
})(window);
