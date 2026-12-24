/* ───────────────────────────────────────────── */

/**
 * components/ozi-time/lang/pt-BR.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('pt-BR', {
        time: {
            hint:               'Hora no formato HH:MM, 24 horas. Use as setas para ajustar.',
            hintList:           'Hora no formato HH:MM, 24 horas. Use as setas para ajustar. Alt+seta para baixo abre a lista.',
            listLabel:          'Horários',
            openList:           'Abrir a lista de horários',
            exclude:            'Horário indisponível ({from}–{to}).',
            placeholder:        'hh:mm',
            placeholderSeconds: 'hh:mm:ss',
            format:             'Informe uma hora válida ({format}).',
            min:                'Informe a partir de {min}.',
            max:                'Informe até {max}.',
            range:              'Use um horário entre {min} e {max}.',
            step:               'Use intervalos de {step} minutos.',
            atMin:              '{value}, mínimo',
            atMax:              '{value}, máximo'
        }
    });
})(window);
