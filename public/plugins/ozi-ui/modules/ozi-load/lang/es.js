/**
 * modules/ozi-load/lang/es.js
 */

(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;

    lang.register('es', {
        load: {
            error:           'Error al cargar.',
            processError:    'Error al procesar.',
            invalidJson:     'Respuesta JSON inválida.',
            invalidJsonHint: 'Verifique lo que devuelve la ruta.',
            network:         'No se pudo cargar.',
            networkHint:     'Verifique su conexión.',
            status:          'Estado {status}',
            timeout:         'El servidor tardó demasiado en responder.',
            timeoutHint:     'Inténtelo de nuevo en unos instantes.',
            canceled:        'Envío cancelado.'
        }
    });
})(window);