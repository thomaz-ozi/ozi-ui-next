
/* ───────────────────────────────────────────── */

/**
 * components/ozi-auth/lang/pt-BR.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('pt-BR', {
        auth: {
            showPassword:  'Mostrar senha',
            hidePassword:  'Ocultar senha',
            rulesTitle:    'Regras da senha',
            passLength:    'Entre {min} e {max} caracteres',
            uppercase:     'Pelo menos uma letra maiúscula',
            lowercase:     'Pelo menos uma letra minúscula',
            number:        'Pelo menos um número',
            special:       'Pelo menos um caractere especial (!@#$%...)',
            noSpace:       'Sem espaços',
            noEmailParts:  'Senha não pode conter partes do email',
            confirm:       'Senhas coincidem',
            userMin:       'Usuário: mínimo {min} caracteres',
            mailRequired:  'Preencher email obrigatório',
            remaining:     'faltam',
            exceeded:      'excedido',
            summaryValid:  'Senha pronta para salvar.',
            summaryInvalid:'Preencha os critérios acima para continuar.',
            summaryKept:   'Deixe em branco para manter a senha atual.',
            generate:      'Gerar senha',
            strengthWeak:  'Fraca',
            strengthMedium:'Média',
            strengthStrong:'Forte',
            capsLock:      'Caps Lock ativado',
            ruleMet:       'cumprida',
            ruleUnmet:     'não cumprida',
            ruleKept:      'não exigida',
            srMissing:     'Faltam {n} regras.',
            srMissingOne:  'Falta 1 regra.',
            srAllMet:      'Todas as regras cumpridas.',
            srKept:        'Senha atual mantida.',
            srWeak:        'Senha fraca.',
            srMedium:      'Senha média.',
            srStrong:      'Senha forte.'
        }
    });
})(window);
