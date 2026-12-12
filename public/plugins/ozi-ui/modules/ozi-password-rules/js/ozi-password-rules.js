/**
 * ------------------------------------------
 * ozi-password-rules
 * ------------------------------------------
 * Ver: 1.1.1 (2.x) · 3.x: a versão é a do pacote
 * 2026-11-27
 *
 * Responsabilidade:
 *   - Motor puro de validacao de regras de senha
 *   - Funcao pura: recebe dados, retorna resultado — sem DOM, sem estado
 *   - Parametrizavel: passMin, passMax, userMin via oziConf (components.auth) ou argumento
 *
 * O que NAO faz:
 *   - Nao manipula DOM — responsabilidade de ozi-auth.js (component)
 *   - Nao le atributos HTML diretamente
 *   - Nao depende de jQuery
 *
 * Dependencias: ozi.js (OZI.conf.pluginConf.auth — opcional)
 * Expoe: OZI.modules.passwordRules, window.oziPasswordRules (compat)
 *
 * Changelog:
 *   - 3.x (#51, camada 4 do porte do ozi-auth, autor 11/12): sem `mail` nos parâmetros (undefined/null), não há
 *     regra de e-mail (`mailValid` true), como o usuário no 1.1.1. Com `mail: ''` (campo vazio), segue barrando.
 *   - 3.x (#51, camada 2 do porte do ozi-auth): `strength` no resultado do run() (AT-f: null sem senha; 'weak'
 *     falta regra ativa da senha; 'medium' todas; 'strong' todas e tamanho ≥ mínimo + 4) e `generate(params)`
 *     (AT-e: `crypto.getRandomValues` sem viés, um de cada tipo, embaralhada, sem os parecidos l/I/O/0/1, tamanho
 *     `length` ou 16 dentro de passMin/passMax, conferida pelo próprio run() com o e-mail; null sem crypto).
 *   - 3.x (#51 AT-c, camada 1 do porte do ozi-auth): o único motor de senha (o ozi-auth não tem mais o dele).
 *     Padrões pelo manifesto do ozi-auth (`data-ozi-auth-pass-min` 12, `-pass-max` 64, `-user-min` 4) e pelo
 *     `oziConf({ components: { auth: { 'pass-min': … } } })`; `pluginConf.auth.passMin/passMax/userCaracter`
 *     avisam e valem. Parâmetro `userMin` (`userCaracter` avisa e vale) e `userMin` no resultado (sai
 *     `userCaracter`). Público: `OZI.modules.passwordRules` (atribuído já no carregamento);
 *     `window.OziPasswordRules` e `window.oziPasswordRules` avisam (B37) e saem na 4.0.
 *   - v1.1.1: [fix] "nao pode conter partes do email" igual ao ozi-auth 4.1.2: o fim do
 *     dominio (com, net, org, br...) nao conta mais (barrava qualquer senha com "com");
 *     o usuario (inteiro e em pedacos por . _ - +) e o nome do dominio seguem barrados.
 *     Antes so cortava por ".", entao "joao_silva" nao barrava "silva".
 *     [fix] sem `user` nos parametros nao ha regra de usuario: o padrao userCaracter = 4 do
 *     pluginConf reprovava (access false) quem chamava so com mail/senha.
 *   - v1.1.0: [feat] params.disabled — array de tokens publicos (lowercase,
 *     uppercase, number, special, no-space, no-email-parts, confirm, user,
 *     length) e/ou chaves internas. Regras desligadas saem do access e do
 *     rulesList(). 'mail' nao e desabilitavel (sempre obrigatorio). Paridade
 *     com o motor embutido de ozi-auth v4.1.0.
 *   - v1.0.1: [FIX-B] Removido hook afterRender vazio ('module:password-rules').
 *     Modulo e funcao pura sem estado — nao ha reinit necessario.
 *     Hook vazio apenas poluia o log OZI.hooks.run() com entradas inuteis.
 *   - v1.0.0: guard singleton adicionado
 *   - v1.0.0: registro no namespace dentro do DOMReady — garante OZI bootado
 *   - v1.0.0: _getDefault lia conf.plugins.auth — caminho errado,
 *     corrigido para conf.pluginConf.auth (alinhado com ozi-conf.js)
 *   - v1.0.0: rulesList exposto na API publica em vez de propriedade de funcao
 *   - v1.0.0: window.OziPasswordRules alias para consistencia com outros modulos
 */

(function (window) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD — singleton
    // ---------------------------------------------

    // [3.x] hasOwnProperty: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziPasswordRules')) return;

    function _helpers() {
        return (window.OZI && window.OZI.helpers && window.OZI.helpers._renamed) ? window.OZI.helpers
             : (window.OziHelpers && window.OziHelpers._renamed ? window.OziHelpers : null);
    }

    function _renamed(oldName, newName) {
        var h = _helpers();
        if (h) h._renamed(oldName, newName, 'password-rules');
    }


    // ---------------------------------------------
    // [1b] DISABLE — tokens publicos -> chaves internas
    // ---------------------------------------------

    // paridade com ozi-auth v4.1.0. 'mail' ausente de proposito: email
    // e sempre obrigatorio.
    var _DISABLE_TOKENS = {
        'lowercase':      'passLowercase',
        'uppercase':      'passUppercase',
        'number':         'passNumber',
        'special':        'passSpecial',
        'no-space':       'passNoSpace',
        'no-email-parts': 'passNoEmailParts',
        'confirm':        'passConfirm',
        'user':           'userValid',
        'length':         'passLength'
    };

    var _ACCESS_KEYS = [
        'userValid', 'mailValid', 'passLength', 'passLowercase', 'passUppercase',
        'passNumber', 'passSpecial', 'passNoSpace', 'passNoEmailParts', 'passConfirm'
    ];

    // [3.x] as regras da própria senha (medidor e gerador; sem e-mail, usuário e confirmação)
    var _PASS_KEYS = [
        'passLength', 'passLowercase', 'passUppercase', 'passNumber',
        'passSpecial', 'passNoSpace', 'passNoEmailParts'
    ];

    // [3.x #51 AT-f] "forte" = todas as regras ativas e o tamanho com esta folga sobre o mínimo (autor, 11/12)
    var _STRONG_EXTRA = 4;

    // aceita array (ou item unico) de tokens publicos e/ou chaves internas
    // -> mapa { chave:true }. 'mail'/'mailValid' sao ignorados (sempre obrigatorio).
    function _normalizeDisabled(list) {
        var out = {};
        if (!list) return out;
        (Array.isArray(list) ? list : [list]).forEach(function (item) {
            var t = String(item == null ? '' : item).trim();
            if (!t) return;
            var low = t.toLowerCase();
            if (low === 'mail' || t === 'mailValid') return; // nunca desabilitavel
            if (Object.prototype.hasOwnProperty.call(_DISABLE_TOKENS, low)) {
                out[_DISABLE_TOKENS[low]] = true;
            } else if (_ACCESS_KEYS.indexOf(t) !== -1) {
                out[t] = true; // ja e chave interna
            }
        });
        return out;
    }


    // ---------------------------------------------
    // [2] DEFAULTS — [3.x] oziConf (components.auth) → nome da 2.x (avisa) → manifesto do ozi-auth
    // ---------------------------------------------

    // nomes da 2.x no pluginConf.auth
    var _OLD_CONF = { 'pass-min': 'passMin', 'pass-max': 'passMax', 'user-min': 'userCaracter' };
    // só quando o módulo roda sem o ozi-auth na página (sem a fatia do manifesto dele)
    var _NO_MANIFEST = { 'pass-min': 12, 'pass-max': 64, 'user-min': 4 };
    var _ATTR = { 'pass-min': 'data-ozi-auth-pass-min', 'pass-max': 'data-ozi-auth-pass-max', 'user-min': 'data-ozi-auth-user-min' };

    function _getDefault(key) {
        var conf = window.OZI && window.OZI.conf;
        var pc   = (conf && conf.pluginConf && conf.pluginConf.auth) || {};
        if (pc[key] !== undefined && pc[key] !== null && pc[key] !== '') return parseInt(pc[key], 10);
        var old = _OLD_CONF[key];
        if (pc[old] !== undefined && pc[old] !== null && pc[old] !== '') {
            _renamed('pluginConf.auth.' + old, "components.auth['" + key + "']");
            return parseInt(pc[old], 10);
        }
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var m = a && typeof a.runtime === 'function' ? a.runtime('auth') : null;
        var list = (m && m.attributes) || [];
        for (var i = 0; i < list.length; i++) {
            if (list[i].name === _ATTR[key] && list[i]['default'] != null) return list[i]['default'];
        }
        return _NO_MANIFEST[key];
    }

    // [3.x] userMin; userCaracter (2.x) avisa e vale
    function _userMinParam(params) {
        if (params.userMin !== undefined) return params.userMin;
        if (params.userCaracter !== undefined) {
            _renamed('passwordRules.run({ userCaracter })', 'passwordRules.run({ userMin })');
            return params.userCaracter;
        }
        return undefined;
    }


    // ---------------------------------------------
    // [3] MOTOR PURO — passwordRules(params)
    // ---------------------------------------------

    function passwordRules(params) {
        params = params || {};

        var user     = String(params.user     || '');
        var mail     = String(params.mail     || '');
        var password = String(params.password || '');
        var confirm  = String(params.confirm  || '');

        var um = _userMinParam(params);
        var userMin = um !== undefined ? window.parseInt(um, 10) : _getDefault('user-min');

        var passMin = params.passMin !== undefined
            ? window.parseInt(params.passMin, 10)
            : _getDefault('pass-min');

        var passMax = params.passMax !== undefined
            ? window.parseInt(params.passMax, 10)
            : _getDefault('pass-max');

        // [1.1.1] sem `user` nos parametros, nao ha regra de usuario (o padrao 4
        // reprovava quem so validava e-mail e senha)
        if (params.user === undefined || params.user === null) userMin = 0;

        var userValid = userMin > 0
            ? user.trim().length >= userMin
            : true;

        var mailValid = mail.trim() === ''
            ? false
            : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.trim());
        // [3.x #51 camada 4, autor 11/12] sem `mail` nos parametros, nao ha regra de e-mail (como o usuario no 1.1.1):
        // a troca de senha sem campo de e-mail nunca liberava. Com o campo, segue obrigatorio e nao desliga.
        if (params.mail === undefined || params.mail === null) mailValid = true;

        var passLength = password.length >= passMin && password.length <= passMax;

        var passLowercase = /[a-z]/.test(password);

        var passUppercase = /[A-Z]/.test(password);

        var passNumber = /[0-9]/.test(password);

        var passSpecial = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password);

        var passNoSpace = password.length > 0 && !/\s/.test(password);

        var passNoEmailParts = true;
        var mailLower = mail.trim().toLowerCase();
        if (mailLower.indexOf('@') > -1 && password.length > 0) {
            // [1.1.1] mesmas partes do ozi-auth: usuario (inteiro e em pedacos), dominio
            // inteiro, 1o pedaco do dominio e os demais com mais de 3 letras
            var at         = mailLower.split('@');
            var localPart  = at[0] || '';
            var domainPart = at[1] || '';
            var domainLabels = domainPart.split(/[.\-]/).filter(function (v, i) {
                return i === 0 || v.length > 3;
            });
            var mailParts = [localPart, domainPart]
                .concat(localPart.split(/[._\-+]/))
                .concat(domainLabels)
                .map(function (v) { return String(v || '').trim(); })
                .filter(function (p) { return p.length >= 3; });

            var passLower = password.toLowerCase();
            passNoEmailParts = mailParts.every(function (part) {
                return passLower.indexOf(part) === -1;
            });
        }

        var passConfirm = confirm.length > 0 && confirm === password;

        var checks = {
            userValid:        userValid,
            mailValid:        mailValid,
            passLength:       passLength,
            passLowercase:    passLowercase,
            passUppercase:    passUppercase,
            passNumber:       passNumber,
            passSpecial:      passSpecial,
            passNoSpace:      passNoSpace,
            passNoEmailParts: passNoEmailParts,
            passConfirm:      passConfirm
        };

        var disabled = _normalizeDisabled(params.disabled);
        var access = _ACCESS_KEYS.every(function (k) {
            return disabled[k] ? true : checks[k];
        });

        // [3.x #51 AT-f] medidor sem dicionário: só regras ativas da senha + folga do tamanho
        var strength = null;
        if (password.length > 0) {
            var allPass = _PASS_KEYS.every(function (k) { return disabled[k] ? true : checks[k]; });
            strength = !allPass ? 'weak' : (password.length >= passMin + _STRONG_EXTRA ? 'strong' : 'medium');
        }

        return {
            userValid:        userValid,
            mailValid:        mailValid,
            passLength:       passLength,
            passLowercase:    passLowercase,
            passUppercase:    passUppercase,
            passNumber:       passNumber,
            passSpecial:      passSpecial,
            passNoSpace:      passNoSpace,
            passNoEmailParts: passNoEmailParts,
            passConfirm:      passConfirm,
            access:           access,
            strength:         strength,
            passMin:          passMin,
            passMax:          passMax,
            userMin:          userMin
        };
    }


    // ---------------------------------------------
    // [4] HELPER — rulesList(params?, result?)
    // ---------------------------------------------

    function rulesList(params, result) {
        params = params || {};
        result = result || {};

        var passMin = params.passMin !== undefined ? params.passMin : _getDefault('pass-min');
        var passMax = params.passMax !== undefined ? params.passMax : _getDefault('pass-max');
        var um      = _userMinParam(params);
        var userMin = um !== undefined ? um : _getDefault('user-min');
        // [1.1.1] mesma regra do run(): sem `user`, a regra de usuario nao entra na lista
        if (params.user === undefined || params.user === null) userMin = 0;

        function label(key, fallback, p) {
            var lang = window.OZI && window.OZI.lang;
            if (lang && typeof lang.t === 'function') {
                var translated = lang.t(key, p);
                if (translated !== key) return translated;
            }
            return fallback;
        }

        var rules = [
            {
                key:   'passLength',
                label: label('auth.passLength', 'Entre ' + passMin + ' e ' + passMax + ' caracteres', { min: passMin, max: passMax }),
                valid: !!result.passLength
            },
            {
                key:   'passUppercase',
                label: label('auth.uppercase', 'Pelo menos uma letra maiuscula'),
                valid: !!result.passUppercase
            },
            {
                key:   'passLowercase',
                label: label('auth.lowercase', 'Pelo menos uma letra minuscula'),
                valid: !!result.passLowercase
            },
            {
                key:   'passNumber',
                label: label('auth.number', 'Pelo menos um numero'),
                valid: !!result.passNumber
            },
            {
                key:   'passSpecial',
                label: label('auth.special', 'Pelo menos um caractere especial (!@#$%...)'),
                valid: !!result.passSpecial
            },
            {
                key:   'passNoSpace',
                label: label('auth.noSpace', 'Sem espacos'),
                valid: !!result.passNoSpace
            },
            {
                key:   'passNoEmailParts',
                label: label('auth.noEmailParts', 'Senha nao pode conter partes do email'),
                valid: !!result.passNoEmailParts
            },
            {
                key:   'passConfirm',
                label: label('auth.confirm', 'Senhas coincidem'),
                valid: !!result.passConfirm
            }
        ];

        if (userMin > 0) {
            rules.unshift({
                key:   'userValid',
                label: label('auth.userMin', 'Usuario: minimo ' + userMin + ' caracteres', { min: userMin }),
                valid: !!result.userValid
            });
        }

        var disabled = _normalizeDisabled(params.disabled);
        return rules.filter(function (r) { return !disabled[r.key]; });
    }


    // ---------------------------------------------
    // [4b] GERADOR — generate(params?)  [3.x #51 AT-e: só o tipo "forte" na 3.0]
    // ---------------------------------------------

    // sem os parecidos (l, I, O, 0, 1): quem lê a senha na tela não confunde. Os especiais estão todos na
    // regra "1 caractere especial" e nenhum é aspas, barra invertida ou crase (colar em .env/terminal).
    var _GEN_SETS = ['abcdefghijkmnopqrstuvwxyz', 'ABCDEFGHJKLMNPQRSTUVWXYZ', '23456789', '!@#$%^&*-_=+?.:;'];
    var _GEN_LENGTH = 16;   // autor, 11/12: o maior entre o mínimo e 16, sem passar do máximo

    // inteiro uniforme em [0, n) por crypto.getRandomValues (nunca Math.random), sem viés de módulo
    function _randInt(n) {
        var buf = new Uint32Array(1);
        var lim = Math.floor(0x100000000 / n) * n;
        do { window.crypto.getRandomValues(buf); } while (buf[0] >= lim);
        return buf[0] % n;
    }

    /**
     * Senha aleatória que cumpre todas as regras da senha (as desligadas também, por folga), no tamanho
     * pedido dentro de passMin/passMax. Mesmos parâmetros do run() (mail, user, passMin, passMax, disabled)
     * + `length`. Sem `crypto.getRandomValues`, ou sem achar uma senha válida, devolve null.
     */
    function generate(params) {
        params = params || {};
        if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') return null;

        var passMin = params.passMin !== undefined ? window.parseInt(params.passMin, 10) : _getDefault('pass-min');
        var passMax = params.passMax !== undefined ? window.parseInt(params.passMax, 10) : _getDefault('pass-max');
        var len = params.length !== undefined && params.length !== null ? window.parseInt(params.length, 10) : _GEN_LENGTH;
        if (isNaN(len)) len = _GEN_LENGTH;
        len = Math.min(Math.max(len, passMin), passMax);
        len = Math.max(len, _GEN_SETS.length);   // um de cada tipo cabe

        var all = _GEN_SETS.join('');
        var disabled = _normalizeDisabled(params.disabled);
        for (var t = 0; t < 100; t++) {
            var chars = _GEN_SETS.map(function (s) { return s.charAt(_randInt(s.length)); });
            while (chars.length < len) chars.push(all.charAt(_randInt(all.length)));
            for (var i = chars.length - 1; i > 0; i--) {   // Fisher-Yates: os 4 obrigatórios não ficam no começo
                var j = _randInt(i + 1), tmp = chars[i];
                chars[i] = chars[j]; chars[j] = tmp;
            }
            var pwd = chars.join('');
            // o motor decide (ex.: um pedaço do e-mail que saiu por acaso): gera de novo
            var r = passwordRules({ mail: params.mail, password: pwd, confirm: pwd, passMin: passMin, passMax: passMax });
            if (_PASS_KEYS.every(function (k) { return r[k] || (disabled[k] && k === 'passLength'); })) return pwd;
        }
        return null;
    }


    // ---------------------------------------------
    // [5] API PUBLICA
    // ---------------------------------------------

    var passwordRulesApi = {
        run:       passwordRules,
        rulesList: rulesList,
        generate:  generate
    };


    // ---------------------------------------------
    // [6] EXPOSICAO
    // ---------------------------------------------

    // [3.x] atribuído já no carregamento (o ozi-auth chama na montagem); o DOMReady repete por segurança
    if (window.OZI && window.OZI.modules) window.OZI.modules.passwordRules = passwordRulesApi;

    // [3.x B37] apelidos com aviso (uma vez, só em desenvolvimento); saem na 4.0
    (function () {
        var h = _helpers();
        function alias(prop, novo, get) {
            if (h && typeof h._aliasProp === 'function') h._aliasProp(window, prop, 'window.' + prop, novo, get, 'password-rules');
            else if (!Object.prototype.hasOwnProperty.call(window, prop)) {
                Object.defineProperty(window, prop, { get: get, enumerable: false, configurable: true });
            }
        }
        alias('OziPasswordRules', 'OZI.modules.passwordRules', function () { return passwordRulesApi; });
        alias('oziPasswordRules', 'OZI.modules.passwordRules.run', function () { return passwordRules; });
    })();

    // DOMReady — namespace OZI
    // [FIX-B] Removido: hook afterRender vazio ('module:password-rules').
    // Este modulo e funcao pura sem estado — nao ha nada a reinicializar
    // apos render dinamico. O hook vazio apenas poluia o log com
    // "[OZI:hooks] run() — N hooks" incluindo entradas sem efeito.
    if (typeof document !== 'undefined') {
        var _ready = function () {
            if (window.OZI && window.OZI.modules) {
                window.OZI.modules.passwordRules = passwordRulesApi;
            }
        };

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', _ready);
        } else {
            _ready();
        }
    }

})(window);