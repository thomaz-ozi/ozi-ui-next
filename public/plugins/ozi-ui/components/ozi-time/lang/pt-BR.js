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
            atMax:              '{value}, máximo',
            // camada 3: duração e intervalo
            formatDuration:    'Informe uma duração válida ({format}).',
            formatSign:        'Informe uma duração sem sinal de menos.',
            minDuration:       'Informe no mínimo {min}.',
            maxDuration:       'Informe no máximo {max}.',
            after:             'Informe um horário depois de {start}.',
            hintDuration:      'Duração no formato HH:MM. Use as setas para ajustar.',
            hintSigned:        'Comece com menos para valor negativo.',
            hintOpen:          'Alt+seta para baixo abre a lista.',
            listLabelDuration: 'Durações',
            openListDuration:  'Abrir a lista de durações'
        }
    });
})(window);
