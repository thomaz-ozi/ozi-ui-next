/* ───────────────────────────────────────────── */

/**
 * components/ozi-auth/lang/en.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('en', {
        auth: {
            showPassword:  'Show password',
            hidePassword:  'Hide password',
            rulesTitle:    'Password rules',
            passLength:    'Between {min} and {max} characters',
            uppercase:     'At least one uppercase letter',
            lowercase:     'At least one lowercase letter',
            number:        'At least one number',
            special:       'At least one special character (!@#$%...)',
            noSpace:       'No spaces',
            noEmailParts:  'Password cannot contain parts of the email',
            confirm:       'Passwords match',
            userMin:       'Username: minimum {min} characters',
            mailRequired:  'Email is required',
            remaining:     'remaining',
            exceeded:      'exceeded',
            summaryValid:  'Password ready to save.',
            summaryInvalid:'Meet the criteria above to continue.',
            summaryKept:   'Leave it blank to keep the current password.',
            generate:      'Generate password',
            strengthWeak:  'Weak',
            strengthMedium:'Medium',
            strengthStrong:'Strong',
            capsLock:      'Caps Lock is on',
            ruleMet:       'met',
            ruleUnmet:     'not met',
            ruleKept:      'not required',
            srMissing:     '{n} rules missing.',
            srMissingOne:  '1 rule missing.',
            srAllMet:      'All rules met.',
            srKept:        'Current password kept.',
            srWeak:        'Weak password.',
            srMedium:      'Medium password.',
            srStrong:      'Strong password.'
        }
    });
})(window);