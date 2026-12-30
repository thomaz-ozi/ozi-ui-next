/**
 ------------------------------------------
 ozi-lang
 ------------------------------------------
 Ver: 1.0.2
 2026-11-22

 *
 * Responsabilidade:
 *   - Gerenciar dicionarios de traducao por idioma
 *   - Resolver chaves via OZI.lang.t() com fallback automatico
 *   - Suportar interpolacao de parametros nas strings
 *   - Merge profundo ao registrar novos dicionarios (plugins)
 *   - Expor window.OziLang como contrato interno para ozi.js
 *
 * NAO faz:
 *   - Nao carrega arquivos de idioma (responsabilidade do ozi-assets.js, ex-ozi-loader.js)
 *   - Nao detecta o idioma da pagina: quem decide e o ozi-conf.js [5b] (3.x, B45)
 *   - Nao traduz HTML diretamente — so retorna strings
 *
 * Dependencias: ozi-conf.js (lang, fallbackLang, log)
 * Consumido por: ozi.js (window.OziLang)
 * Usado por: todos os plugins via OZI.lang.t()
 *
 * Changelog v1.0.2:
 *   - Dicionario base `es` (copy + common), como o pt-BR e o en. Sem ele, o init() de uma pagina
 *     em espanhol chamava use('es') antes de qualquer dicionario es existir e deixava o aviso
 *     `use("es"): dicionario nao registrado` no console de toda pagina (e `common.*` caia no
 *     ingles ate o shared/lang/es.js chegar).
 *
 * Changelog v1.0.1:
 *   - Corrigido: _normalizeLocale movida para antes da API window.OziLang.
 *     Estava declarada apos o objeto que a usa — ordem confusa apesar de
 *     hoisting resolver. Reorganizado para manter padrao do restante do arquivo.
 *   - Mantido: merge profundo, lookup, fallback, interpolacao — sem bugs logicos.
 */

(function (window) {
    'use strict';

    // guard — singleton
    if (window.OziLang) return;

    // ---------------------------------------------
    // [1] ESTADO INTERNO
    // ---------------------------------------------

    var _current  = 'pt-BR';   // idioma ativo
    var _base     = null;      // [B45] 'en-GB' ativo: 'en', que completa o que o dicionario do app nao tem
    var _fallback = 'en';      // idioma de fallback
    var _dicts    = {};        // { 'pt-BR': { common: {...} }, 'en': {...} }


    // ---------------------------------------------
    // [2] DICIONARIO BASE — pt-BR, en e es (es desde a 1.0.2)
    // Strings globais compartilhadas por 3+ plugins.
    // Strings de plugin ficam em plugin/lang/pt-BR.js.
    // ---------------------------------------------

    var _baseDicts = {

        'pt-BR': {
            copy: {
                success: 'Copiado!',
                error:   'Erro ao copiar!'
            },
            common: {
                loading:  'Carregando...',
                saving:   'Salvando...',
                save:     'Salvar',
                cancel:   'Cancelar',
                confirm:  'Confirmar',
                close:    'Fechar',
                ok:       'OK',
                clear:    'Limpar',
                search:   'Pesquisar',
                empty:    'Nenhum resultado',
                error:    'Erro',
                success:  'Concluido',
                required: 'Campo obrigatorio',
                email:    'Informe um e-mail valido.',
                invalid:  'Valor invalido.',
                url:      'Informe um endereco valido.',
                number:   'Informe um numero.',
                minlength: 'Minimo de {min} caracteres.',
                maxlength: 'Maximo de {max} caracteres.',
                min:      'Valor minimo: {min}.',
                max:      'Valor maximo: {max}.',
                pattern:  'Formato invalido.',
                match:    'Os valores nao conferem.',
                format:   'Use o formato {format}.',
                range:    'Use um valor entre {min} e {max}.',
                step:     'Use multiplos de {step}.',
                exclude:  'Valor indisponivel ({from}–{to}).',
                after:    'Use um valor depois de {start}.',
                checkMin: 'Marque ao menos {min}.',
                checkMax: 'Marque no maximo {max}.',
                yes:      'Sim',
                no:       'Nao',
                add:      'Adicionar',
                remove:   'Remover',
                edit:     'Editar',
                back:     'Voltar'
            }
        },

        'en': {
            copy: {
                success: 'Copied!',
                error:   'Copy failed!'
            },
            common: {
                loading:  'Loading...',
                saving:   'Saving...',
                save:     'Save',
                cancel:   'Cancel',
                confirm:  'Confirm',
                close:    'Close',
                ok:       'OK',
                clear:    'Clear',
                search:   'Search',
                empty:    'No results',
                error:    'Error',
                success:  'Done',
                required: 'Required field',
                email:    'Enter a valid email address.',
                invalid:  'Invalid value.',
                url:      'Enter a valid address.',
                number:   'Enter a number.',
                minlength: 'At least {min} characters.',
                maxlength: 'At most {max} characters.',
                min:      'The minimum value is {min}.',
                max:      'The maximum value is {max}.',
                pattern:  'Invalid format.',
                match:    'The values do not match.',
                format:   'Use the {format} format.',
                range:    'Use a value between {min} and {max}.',
                step:     'Use multiples of {step}.',
                exclude:  'Unavailable value ({from}–{to}).',
                after:    'Use a value after {start}.',
                checkMin: 'Check at least {min}.',
                checkMax: 'Check at most {max}.',
                yes:      'Yes',
                no:       'No',
                add:      'Add',
                remove:   'Remove',
                edit:     'Edit',
                back:     'Back'
            }
        },

        'es': {
            copy: {
                success: '¡Copiado!',
                error:   '¡Error al copiar!'
            },
            common: {
                loading:  'Cargando...',
                saving:   'Guardando...',
                save:     'Guardar',
                cancel:   'Cancelar',
                confirm:  'Confirmar',
                close:    'Cerrar',
                ok:       'OK',
                clear:    'Limpiar',
                search:   'Buscar',
                empty:    'Sin resultados',
                error:    'Error',
                success:  'Completado',
                required: 'Campo obligatorio',
                email:    'Introduce un correo electrónico válido.',
                invalid:  'Valor no válido.',
                url:      'Introduce una dirección válida.',
                number:   'Introduce un número.',
                minlength: 'Mínimo {min} caracteres.',
                maxlength: 'Máximo {max} caracteres.',
                min:      'El valor mínimo es {min}.',
                max:      'El valor máximo es {max}.',
                pattern:  'Formato no válido.',
                match:    'Los valores no coinciden.',
                format:   'Use el formato {format}.',
                range:    'Use un valor entre {min} y {max}.',
                step:     'Use múltiplos de {step}.',
                exclude:  'Valor no disponible ({from}–{to}).',
                after:    'Use un valor posterior a {start}.',
                checkMin: 'Marque al menos {min}.',
                checkMax: 'Marque como máximo {max}.',
                yes:      'Sí',
                no:       'No',
                add:      'Agregar',
                remove:   'Eliminar',
                edit:     'Editar',
                back:     'Volver'
            }
        }
    };


    // ---------------------------------------------
    // [3] LOG INTERNO
    // ---------------------------------------------

    function _log(level, msg) {
        var conf   = window.OZI && window.OZI.conf;
        var active = conf && conf.core && conf.core.log;
        if (!active && level === 'info') return;
        var args = Array.prototype.slice.call(arguments, 1);
        args.unshift('[OZI:lang]');
        if (level === 'warn')  console.warn.apply(console, args);
        if (level === 'error') console.error.apply(console, args);
        if (level === 'info')  console.log.apply(console, args);
    }


    // ---------------------------------------------
    // [4] NORMALIZACAO DE LOCALE
    // Movida para antes da API — era declarada apos window.OziLang
    // mas usada dentro de use(). Reorganizado para clareza.
    //
    // 'pt-br' -> 'pt-BR' | 'pt_BR' -> 'pt-BR' | 'EN' -> 'en'
    // ---------------------------------------------

    function _normalizeLocale(locale) {
        if (!locale) return 'en';

        var parts = locale.replace('_', '-').split('-');

        if (parts.length === 1) {
            return parts[0].toLowerCase();
        }

        return parts[0].toLowerCase() + '-' + parts[1].toUpperCase();
    }


    /** [B45] outro dicionario registrado do mesmo idioma ('pt' -> 'pt-BR', 'en-GB' -> 'en'), ou null. */
    function _sameLanguage(locale) {
        var base = locale.split('-')[0];
        if (locale !== base && _dicts[base]) return base;
        return Object.keys(_dicts).filter(function (l) { return l !== locale && l.split('-')[0] === base; })[0] || null;
    }


    // ---------------------------------------------
    // [5] MERGE PROFUNDO DE DICIONARIOS
    // Merge recursivo — nunca sobrescreve chaves existentes
    // com objetos inteiros. Plugins adicionam ao dict existente.
    // ---------------------------------------------

    function _deepMergeDict(target, source) {
        if (!source || typeof source !== 'object') return target;

        Object.keys(source).forEach(function (key) {
            var srcVal = source[key];
            var tgtVal = target[key];

            if (srcVal && typeof srcVal === 'object' && !Array.isArray(srcVal)) {
                target[key] = _deepMergeDict(
                    tgtVal && typeof tgtVal === 'object' ? tgtVal : {},
                    srcVal
                );
            } else {
                target[key] = srcVal;
            }
        });

        return target;
    }


    // ---------------------------------------------
    // [6] RESOLUCAO DE CHAVE
    // Busca por caminho pontilhado: 'common.loading'
    // Tenta idioma ativo -> fallback -> retorna a chave
    // ---------------------------------------------

    function _resolve(key, locale) {
        var dict = _dicts[locale];
        if (!dict) return undefined;

        return key.split('.').reduce(function (obj, part) {
            return obj && obj[part] !== undefined ? obj[part] : undefined;
        }, dict);
    }

    function _lookup(key) {
        // 1. idioma ativo
        var value = _resolve(key, _current);
        if (value !== undefined) return value;

        // 1b. [B45] o mesmo idioma sem a regiao
        if (_base) {
            value = _resolve(key, _base);
            if (value !== undefined) return value;
        }

        // 2. fallback
        if (_fallback && _fallback !== _current) {
            value = _resolve(key, _fallback);
            if (value !== undefined) {
                _log('info', 't("' + key + '"): usando fallback "' + _fallback + '"');
                return value;
            }
        }

        // 3. retorna a propria chave como ultimo recurso
        _log('warn', 't("' + key + '"): chave nao encontrada em "' + _current + '" nem "' + _fallback + '"');
        return key;
    }


    // ---------------------------------------------
    // [7] INTERPOLACAO DE PARAMETROS
    // Substitui {{param}} ou {param} por valores do objeto.
    //
    // OZI.lang.t('auth.minChars', { min: 12 })
    // -> 'Minimo de 12 caracteres'
    // ---------------------------------------------

    function _interpolate(str, params) {
        if (!params || typeof params !== 'object') return str;
        if (typeof str !== 'string') return str;

        return str.replace(/\{\{?\s*(\w+)\s*\}?\}/g, function (match, key) {
            return params[key] !== undefined ? params[key] : match;
        });
    }


    // ---------------------------------------------
    // [8] API INTERNA — window.OziLang
    // Contrato entre ozi-en.js e ozi.js.
    // Apos boot, exposto em OZI.lang.
    // ---------------------------------------------

    window.OziLang = {

        // -----------------------------------------
        // init(lang, fallbackLang)
        // Chamado pelo ozi.js no bootstrap.
        // Carrega dicionarios base e aplica idioma.
        // -----------------------------------------
        init: function (lang, fallbackLang) {
            _fallback = fallbackLang || 'en';

            // registra dicionarios base
            Object.keys(_baseDicts).forEach(function (locale) {
                window.OziLang.register(locale, _baseDicts[locale]);
            });

            // [B45] 'pt' -> 'pt-BR', como no use()
            _fallback = _normalizeLocale(_fallback);
            if (!_dicts[_fallback]) _fallback = _sameLanguage(_fallback) || _fallback;

            // aplica idioma configurado
            window.OziLang.use(lang || 'pt-BR');

            _log('info', 'inicializado — idioma: ' + _current + ', fallback: ' + _fallback);
        },

        // -----------------------------------------
        // register(locale, dict)
        // Registra ou estende um dicionario.
        // Chamado pelos plugins ao carregar:
        //   OZI.lang.register('pt-BR', { select: { searchPlaceholder: 'Pesquisar...' } })
        //
        // @param {string} locale — ex: 'pt-BR', 'en', 'es'
        // @param {object} dict   — objeto de traducao (merge profundo)
        // -----------------------------------------
        register: function (locale, dict) {
            if (!locale || !dict) return;

            if (!_dicts[locale]) {
                _dicts[locale] = {};
            }

            _deepMergeDict(_dicts[locale], dict);
            _log('info', 'register("' + locale + '"): ' + Object.keys(dict).join(', '));
        },

        // -----------------------------------------
        // use(locale)
        // Define o idioma ativo.
        // Nao carrega arquivos — so muda o ponteiro.
        //
        // @param {string} locale
        // -----------------------------------------
        use: function (locale) {
            if (!locale) return;

            var normalized = _normalizeLocale(locale);
            var same       = _sameLanguage(normalized);

            // so o idioma, sem dicionario com esse nome: vale o registrado ('pt' -> 'pt-BR')
            if (same && !_dicts[normalized] && normalized.indexOf('-') < 0) { normalized = same; same = null; }
            _base = normalized.indexOf('-') > -1 ? same : null;

            if (!_dicts[normalized] && !_base) {
                _log('warn', 'use("' + locale + '"): dicionario nao registrado. Registre antes de usar.');
            }

            _current = normalized;
            _log('info', 'idioma ativo: ' + _current);
        },

        // -----------------------------------------
        // t(key, params?)
        // Traduz uma chave. Ponto central de i18n.
        //
        // @param {string} key    — caminho pontilhado: 'common.loading'
        // @param {object} params — interpolacao: { min: 12 }
        // @returns {string}
        //
        // @example
        // OZI.lang.t('common.loading')             // 'Carregando...'
        // OZI.lang.t('select.searchPlaceholder')   // 'Pesquisar...'
        // OZI.lang.t('auth.minChars', { min: 12 }) // 'Minimo de 12 caracteres'
        // -----------------------------------------
        t: function (key, params) {
            if (!key) return '';
            var value = _lookup(key);
            return _interpolate(value, params);
        },

        // -----------------------------------------
        // getDict(locale?)
        // Retorna o dicionario completo de um idioma.
        // Sem locale retorna o idioma ativo.
        // Util para debug.
        // -----------------------------------------
        getDict: function (locale) {
            return _dicts[locale || _current] || {};
        },

        // -----------------------------------------
        // available()
        // Lista de idiomas com dicionario registrado.
        // -----------------------------------------
        available: function () {
            return Object.keys(_dicts);
        },

        get current()  { return _current;  },
        get fallback() { return _fallback; }
    };

})(window);