/* ───────────────────────────────────────────── */

/**
 * components/ozi-auth/lang/es.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('es', {
        auth: {
            showPassword:  'Mostrar contraseña',
            hidePassword:  'Ocultar contraseña',
            rulesTitle:    'Reglas de la contraseña',
            passLength:    'Entre {min} y {max} caracteres',
            uppercase:     'Al menos una letra mayúscula',
            lowercase:     'Al menos una letra minúscula',
            number:        'Al menos un número',
            special:       'Al menos un carácter especial (!@#$%...)',
            noSpace:       'Sin espacios',
            noEmailParts:  'La contraseña no puede contener partes del correo',
            confirm:       'Las contraseñas coinciden',
            userMin:       'Usuario: mínimo {min} caracteres',
            mailRequired:  'Email obligatorio',
            remaining:     'faltan',
            exceeded:      'excedido',
            summaryValid:  'Contraseña lista para guardar.',
            summaryInvalid:'Cumple los criterios anteriores para continuar.',
            summaryKept:   'Déjelo en blanco para mantener la contraseña actual.',
            generate:      'Generar contraseña',
            strengthWeak:  'Débil',
            strengthMedium:'Media',
            strengthStrong:'Fuerte',
            capsLock:      'Bloq Mayús activado',
            ruleMet:       'cumplida',
            ruleUnmet:     'no cumplida',
            ruleKept:      'no exigida',
            srMissing:     'Faltan {n} reglas.',
            srMissingOne:  'Falta 1 regla.',
            srAllMet:      'Todas las reglas cumplidas.',
            srKept:        'Contraseña actual mantenida.',
            srWeak:        'Contraseña débil.',
            srMedium:      'Contraseña media.',
            srStrong:      'Contraseña fuerte.'
        }
    });
})(window);