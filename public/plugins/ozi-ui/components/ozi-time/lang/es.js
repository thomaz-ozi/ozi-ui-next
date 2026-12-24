/* ───────────────────────────────────────────── */

/**
 * components/ozi-time/lang/es.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('es', {
        time: {
            hint:               'Hora en formato HH:MM, 24 horas. Use las flechas para ajustar.',
            hintList:           'Hora en formato HH:MM, 24 horas. Use las flechas para ajustar. Alt+flecha abajo abre la lista.',
            listLabel:          'Horarios',
            openList:           'Abrir la lista de horarios',
            exclude:            'Horario no disponible ({from}–{to}).',
            placeholder:        'hh:mm',
            placeholderSeconds: 'hh:mm:ss',
            format:             'Ingrese una hora válida ({format}).',
            min:                'Ingrese a partir de las {min}.',
            max:                'Ingrese hasta las {max}.',
            range:              'Use un horario entre {min} y {max}.',
            step:               'Use intervalos de {step} minutos.',
            atMin:              '{value}, mínimo',
            atMax:              '{value}, máximo'
        }
    });
})(window);
