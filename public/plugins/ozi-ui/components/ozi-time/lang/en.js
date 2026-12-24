/* ───────────────────────────────────────────── */

/**
 * components/ozi-time/lang/en.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('en', {
        time: {
            hint:               'Time in HH:MM format, 24 hours. Use the arrows to adjust.',
            hintList:           'Time in HH:MM format, 24 hours. Use the arrows to adjust. Alt+Down arrow opens the list.',
            listLabel:          'Times',
            openList:           'Open the list of times',
            exclude:            'Time unavailable ({from}–{to}).',
            placeholder:        'hh:mm',
            placeholderSeconds: 'hh:mm:ss',
            format:             'Enter a valid time ({format}).',
            min:                'Enter {min} or later.',
            max:                'Enter {max} or earlier.',
            range:              'Use a time between {min} and {max}.',
            step:               'Use {step}-minute intervals.',
            atMin:              '{value}, minimum',
            atMax:              '{value}, maximum'
        }
    });
})(window);
