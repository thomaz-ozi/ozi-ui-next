/**
 * themes/default/classmap.js
 * Versão: 1.0.0
 *
 * ClassMap do tema default (classes ozi-* neutras).
 * Aplicado automaticamente quando theme: 'default' no oziConf.
 * Dev pode sobrescrever pontualmente via oziConf({ classMap: {} }).
 */

(function (window) {
    'use strict';

    if (!window.oziConf) {
        console.warn('[OZI] classmap.js: oziConf não encontrado. Carregue o ozi.js antes.');
        return;
    }

    window.oziConf({
        classMap: {
            // — validação —
            invalid:        'ozi-invalid',
            valid:          'ozi-valid',
            formValidated:  'ozi-validated',
            feedback:       'ozi-feedback',

            // — botões —
            buttonPrimary:   'ozi-btn-primary',
            buttonSecondary: 'ozi-btn-secondary',
            buttonDanger:    'ozi-btn-danger',

            // — estado do campo buscando (ozi-autocomplete) —
            loading:  'ozi-loading'
        }
    });

})(window);
