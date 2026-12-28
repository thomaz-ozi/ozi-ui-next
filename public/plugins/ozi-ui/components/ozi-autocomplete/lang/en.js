
/* ───────────────────────────────────────────── */

/**
 * components/ozi-autocomplete/lang/en.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('en', {
        autocomplete: {
            searching:         'Searching...',
            empty:             'No results found',
            uniqueMessage:     'This item is already selected.',
            notInList:         'Choose an item from the list.',
            loadingMore:       'Loading more...'
        }
    });
})(window);