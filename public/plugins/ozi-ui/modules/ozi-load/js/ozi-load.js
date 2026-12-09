/**
 * ------------------------------------------
 * ozi-load (ex-ozi-loaddata)
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-08) — porte, camada 1: nome e vocabulário (#35, #45 L1/L7/L13–L20):
 *   - plugin ozi-load: pasta modules/ozi-load/, OZI.modules.load (send, inspect, …), chave 'load'
 *     ('loaddata' é apelido com aviso no oziConf/@oziScripts). Logs [OZI:load].
 *   - atributos data-ozi-load-* (data-zld-* e data-ld-* continuam, com aviso; os antigos mantêm a
 *     leitura da 2.x, "true" liga; os novos ligam pela presença, B25). data-zld-reload-script e
 *     data-zld-checkbox saíram (L7). Estado escrito: data-ozi-load-busy/-valid/-disabled/-show-errors.
 *   - opções da chamada JS sem "zld": url, destinyId, mode, modeMethod, json, files… (os nomes zld* e ld* avisam).
 *   - configuração: oziConf({ modules: { load: { … } } }) com as chaves sem "zld" (as antigas avisam).
 *   - classes .ozi-load-alert*, .ozi-load-progress*, .ozi-load-busy (L17/L18); dicionário load.*.
 *   - cabeçalho só X-OZI-Load: true (L19); campo ozi_json[i] (L20; legacyNames: true manda zldJson[i]).
 *   - collector pelo deps do manifesto (L13): saiu a injeção que procurava o próprio <script>.
 *   - manifesto formato 2 embutido (fatia abaixo); padrões dos atributos pela config do core.
 *   Camada 2 (próxima sessão): eventos ozi:load-*, sempre Promise, GET com query string, timeout…
 *
 * Responsabilidade:
 *   - Orquestra fetch, UI, progress bar, busy state, actions
 *   - Coleta e valida campos via OziCollector (ozi-loaddata-collector.js)
 *   - Renderiza HTML ou processa JSON no destino
 *   - Bind automatico de [data-zld-url] (click + change nativo)
 *   - Validacao interativa campo a campo
 *
 * O que NAO faz:
 *   - Nao valida diretamente — delega para OziCollector -> OZI.modules.validate
 *   - Nao conhece adapters de componentes OZI
 *
 * Dependencias:
 *   - ozi-load-collector.js (deps do manifesto: o @oziScripts / OZI.assets carrega antes)
 *   - ozi-validate.js (OZI.modules.validate — carregado pelo ozi-conf antes deste)
 *   - zero jQuery (contrato de camadas v2)
 *
 * Expoe: OZI.modules.load. Apelidos com aviso (3.x, saem na 4.0): window.oziLoadData,
 *        window.oziLoaddata, window.__zldConf, window.zldConf e os window.zld* auxiliares.
 *
 * Changelog (linha 2.x, como ozi-loaddata):
 *   - v5.1.0: `oziLoadData.inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): ocupado,
 *       aria-disabled, coletor pronto. O loaddata se expõe só no window; o inspect procura aqui.
 *   - v5.0.3: 3 correcoes achadas pelo manifesto (ozi-loaddata.manifest.json, pacote 2.11.4):
 *       - [I18N] os alertas de erro eram fixos em portugues ("Erro ao carregar.", "Nao foi
 *         possivel carregar."...) e as chaves de lang/ (loadData.sending/error/success) nunca
 *         eram lidas. Agora saem do dicionario (OZI.lang) com fallback pt-BR (regra R11).
 *         Saem `loadData.sending` e `loadData.success`: nenhuma tela as mostrava.
 *       - [FIX] data-zld-destiny-append e data-zld-destiny-before (na doc desde a v0) nao eram
 *         lidos do HTML, so da chamada por JS: no HTML a resposta sempre substituia o destino e
 *         um envio novo cancelava o anterior ("carregar mais" perdia dados).
 *       - [FIX] data-zld-log com valor fora de JSON (`yes`, `on`) lancava SyntaxError no
 *         JSON.parse e o clique nao enviava nada. Agora usa zldParseBool, como o resto.
 *   - v5.0.2: [SEGURANCA] auditoria de 2026-11-19 (aceite-loaddata-ataques.html):
 *       - token CSRF (header X-CSRF-TOKEN e _token no corpo) so para a MESMA ORIGEM;
 *         antes ia para qualquer zldUrl, inclusive de outro dominio ou `//host`.
 *       - alerta de erro escapa titulo/meta: o json.message do servidor (que repete o
 *         que o usuario digitou) executava como HTML.
 *       - pagina de erro no iframe #logErrorLaravelOzi: `sandbox` + srcdoc em vez de
 *         innerHTML no body de um iframe de mesma origem (onde <img onerror> rodava).
 *       Sem mudanca: o HTML de SUCESSO continua entrando no destino como HTML — e o
 *       contrato do plugin; escapar dado de usuario nesse HTML e papel do Blade ({{ }}).
 *   - v5.0.1: 6 correcoes (analise de 2026-11-18), sem mudar a API:
 *       - [SEGURANCA] _token (CSRF) nao vai mais para a URL: modo 'window' e modo 'page'
 *         com GET removem o _token do envio (vinha do meta e de um @csrf no grupo).
 *       - zldFormClear so limpa quando a resposta e ok (antes limpava no .finally e o
 *         usuario perdia o que digitou quando a rede caia ou o servidor dava 422).
 *       - Resposta antiga nao sobrescreve a nova: no modo de substituicao do destino
 *         (sem append/before), um envio novo ao mesmo destino aborta o anterior
 *         (AbortController). Resultado abortado: dataResponse.aborted = true.
 *       - Chamada por JS sem clickedEl nao cria mais um <span> orfao no <body>.
 *       - Validacao barrando o envio devolve o botao ao estado coerente
 *         (aria-disabled e data-zld-busy acompanham a classe), via _releaseButton.
 *       - Arquivos no modo 'page' (POST) vao num <input type=file> real com
 *         enctype multipart; onde nao cabem (GET, 'window'), console.warn em vez
 *         de sumirem em silencio. O <form> temporario e removido apos o submit.
 *   - v5.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Motor 100% nativo: querySelector/querySelectorAll/classList/insertAdjacentHTML
 *         no lugar de jQuery; AJAX ja era via fetch (sem mudanca).
 *       - zldGetProgressBar/zldApplyTriggerState/renderToDestiny/handleHttpErrorHtml/
 *         limpeza pos-envio (zldFormClear) reescritos sem $().
 *       - Delegacao de clique/change/interativa nativa via addEventListener + closest()
 *         (blur trocado por focusout — blur nao faz bubble, delegacao precisa de bubble).
 *       - zldSafeById passa a retornar Element nativo (era jQuery) — nenhum consumidor
 *         externo encontrado (grep no plugin inteiro); alinha com o alias de mesmo nome
 *         que o ozi-helpers v1.1.0 ja expõe (eliminava a divergência entre os dois).
 *       - Nao emite CustomEvent proprio (nunca emitiu — apenas orquestra render/hooks);
 *         nenhuma mudanca de contrato de eventos aqui.
 *       - API publica inalterada: window.oziLoadData, window.__zldConf, window.zldConf
 *         (getter), aliases zld* e oziLoaddata (compat v0.x).
 *   - v4.0.5: [FIX-HOOKS] zldRenderDependencies passa a disparar OZI.hooks apos
 *     os hooks do zldConf. Garante que plugins registrados em OZI.hooks.afterRender
 *     (ex: component:select) re-inicializam em conteudo carregado por fetch,
 *     sem depender da ponte instalada pelo ozi.js em _bridgeHooks().
 *   - v4.0.4: [FIX-CSS] zldResponseValidClass/InvalidClass defaults corrigidos
 *     de 'is-valid'/'is-invalid' (BS5) para 'ozi-valid'/'ozi-invalid' (neutro OZI).
 *     Adicionado _zldClassMap() — le OZI.conf.classMap primeiro, com zldConf
 *     como fallback. Mesma filosofia do _classMap() dos componentes.
 *     Dev com tema 'bootstrap5' recebe 'is-valid'/'is-invalid' automaticamente
 *     via classMap — sem precisar configurar zldConf separadamente.
 *   - v4.0.3: [FIX-P1] Removido window.oziConf = oziConf — sobrescrevia o
 *     window.oziConf do ozi.js (core), descartando configuracoes de tema,
 *     lang e plugins silenciosamente. A funcao oziConf() interna do loaddata
 *     configura apenas zldConf — e de uso exclusivamente interno.
 *   - v4.0.2: Removido oziValidateContainer interna — delegado para OziCollector.collect()
 *   - v4.0.2: Removido zldSyncTriggerState duplicava logica do validate — usa collector
 *   - v4.0.2: Removido funcoes internas de validacao (400+ linhas)
 *   - v4.0.2: Mantido toda a logica de fetch, progress, busy, actions, bind, hooks
 *   - v4.0.2: Adicionado auto-carregamento do collector via _loadCollector()
 */

(function (window, document) {
    'use strict';

    if (window.__oziLoadInited) return;
    window.__oziLoadInited = true;


    // ---------------------------------------------
    // [1] MANIFESTO (formato 2) — fatia gerada pelo build
    // ---------------------------------------------

    // >>> manifest:runtime — fatia de execução de modules/ozi-load/ozi-load.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-load",
        "namespace": "load",
        "attributes": [
            {"name": "data-ozi-load-url", "type": "url"},
            {"name": "data-ozi-load-mode", "type": "enum", "default": "fetch", "values": ["fetch", "window", "page"]},
            {"name": "data-ozi-load-mode-method", "type": "string", "default": "POST"},
            {"name": "data-ozi-load-mode-page-target", "type": "string", "default": "_self"},
            {"name": "data-ozi-load-catch-group-id", "type": "list"},
            {"name": "data-ozi-load-catch-item-name", "type": "list"},
            {"name": "data-ozi-load-json", "type": "string"},
            {"name": "data-ozi-load-destiny-id", "type": "string"},
            {"name": "data-ozi-load-destiny-append", "type": "flag"},
            {"name": "data-ozi-load-destiny-before", "type": "flag"},
            {"name": "data-ozi-load-expect-json", "type": "flag"},
            {"name": "data-ozi-load-api", "type": "flag"},
            {"name": "data-ozi-load-form-busy", "type": "flag"},
            {"name": "data-ozi-load-form-clear", "type": "flag"},
            {"name": "data-ozi-load-log", "type": "flag"}
        ],
        "events": [],
        "api": ["send", "inspect", "applyTriggerState", "syncRelatedTriggers", "initInteractiveValidation", "evalAllTriggers", "renderDependencies"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();


    // ---------------------------------------------
    // [2] CONFIGURACAO — padrões do módulo
    // oziConf({ modules: { load: { chave: valor } } }) → OZI.conf.pluginConf.load
    // ---------------------------------------------

    var conf = {
        progressBarGlobalOption: true,
        progressBarGlobalClass:  'ozi-load-progress',
        progressLoadingClass:    'ozi-load-progress-loading',
        progressSuccessClass:    'ozi-load-progress-success',
        progressErrorClass:      'ozi-load-progress-error',

        // neutros OZI — o classMap do tema sobrescreve via _classMapOf()
        responseValidClass:   'ozi-valid',
        responseInvalidClass: 'ozi-invalid',

        interactiveValidation: true,
        interactiveEvents:     'input change blur',

        buttonDisabledClass: 'ozi-disabled',
        buttonEnabledClass:  '',
        useNativeDisabled:   false,
        ariaDisabled:        true,

        alertClass:        'ozi-load-alert',
        alertWarningClass: 'ozi-load-alert-warning',
        alertDangerClass:  'ozi-load-alert-danger',
        alertMetaClass:    'ozi-load-alert-meta',

        // [L20] true = manda o campo com o nome da 2.x (zldJson[i]) durante a migração do PHP do app
        legacyNames: false,

        hooks: {
            beforeRender: [],
            afterRender:  []
        },

        log: false
    };

    function helpers() {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        return h && typeof h._devWarn === 'function' ? h : null;
    }

    function renamed(oldName, newName) {
        var h = helpers();
        if (h) h._renamed(oldName, newName, 'load');
    }

    function _cap(k) { return k.charAt(0).toUpperCase() + k.slice(1); }

    /** Opção do módulo: oziConf modules.load → (apelido: pluginConf.loaddata, chaves zld*) → padrão. */
    function opt(key) {
        var pc = (window.OZI && window.OZI.conf && window.OZI.conf.pluginConf) || {};
        var load = pc.load || {};
        if (Object.prototype.hasOwnProperty.call(load, key)) return load[key];
        var old = pc.loaddata || {};
        var oldKey = 'zld' + _cap(key);
        if (Object.prototype.hasOwnProperty.call(old, oldKey) || Object.prototype.hasOwnProperty.call(old, key)) {
            renamed('oziConf loaddata.' + (old[oldKey] !== undefined ? oldKey : key), 'modules.load.' + key);
            return old[oldKey] !== undefined ? old[oldKey] : old[key];
        }
        return conf[key];
    }

    // ── atributos: novos (data-ozi-load-*) e antigos (data-zld-*, data-ld-*) ──
    // [atributo 3.x, chave da opção (camelCase, #41 B27), liga/desliga?, nome 2.x, nome v0]
    var ATTR_MAP = [
        ['data-ozi-load-url',              'url',            0, 'data-zld-url',              'data-ld-url'],
        ['data-ozi-load-destiny-id',       'destinyId',      0, 'data-zld-destiny-id',       'data-ld-destiny-id'],
        ['data-ozi-load-destiny-append',   'destinyAppend',  1, 'data-zld-destiny-append',   'data-ld-destiny-append'],
        ['data-ozi-load-destiny-before',   'destinyBefore',  1, 'data-zld-destiny-before',   'data-ld-destiny-before'],
        ['data-ozi-load-catch-group-id',   'catchGroupId',   0, 'data-zld-catch-group-id',   'data-ld-catch-group-id'],
        ['data-ozi-load-catch-item-name',  'catchItemName',  0, 'data-zld-catch-item-name',  'data-ld-catch-item-name'],
        ['data-ozi-load-mode',             'mode',           0, 'data-zld-mode',             'data-ld-way'],
        ['data-ozi-load-mode-method',      'modeMethod',     0, 'data-zld-mode-method',      'data-ld-way-page-method'],
        ['data-ozi-load-mode-page-target', 'modePageTarget', 0, 'data-zld-mode-page-target', 'data-ld-way-page-target'],
        ['data-ozi-load-form-clear',       'formClear',      1, 'data-zld-form-clear',       'data-ld-form-clear'],
        ['data-ozi-load-form-busy',        'formBusy',       1, 'data-zld-form-busy',        'data-ld-busy'],
        ['data-ozi-load-json',             'json',           0, 'data-zld-json',             null],
        ['data-ozi-load-expect-json',      'expectJson',     1, 'data-zld-expect-json',      'data-ld-expect-json'],
        ['data-ozi-load-api',              'api',            1, 'data-zld-api',              'data-ld-api'],
        ['data-ozi-load-log',              'log',            1, 'data-zld-log',              'data-ld-log']
    ];

    var SEL_TRIGGER = '[data-ozi-load-url], [data-zld-url]';

    /** Nome 3.x de um atributo da 2.x (para o inspect apontar). */
    function _newNameOf(oldName) {
        for (var i = 0; i < ATTR_MAP.length; i++) {
            if (ATTR_MAP[i][3] === oldName || ATTR_MAP[i][4] === oldName) return ATTR_MAP[i][0];
        }
        return null;
    }

    /**
     * Configuração de um gatilho. Atributo novo pela config do core (presença liga, B25); se só
     * existir o antigo, lê como na 2.x ("true" liga) e avisa o nome novo uma vez.
     */
    function _readEl(el) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var core = (a && typeof a.config === 'function') ? a.config(el, 'load') : null;
        var out = {};
        ATTR_MAP.forEach(function (m) {
            var name = m[0], key = m[1], flag = !!m[2];
            if (el.hasAttribute(name)) {
                out[key] = core && key in core ? core[key] : (flag ? true : el.getAttribute(name));
                return;
            }
            var olds = [m[3], m[4]];
            for (var i = 0; i < olds.length; i++) {
                if (olds[i] && el.hasAttribute(olds[i])) {
                    renamed(olds[i], name);
                    var raw = el.getAttribute(olds[i]);
                    out[key] = flag ? _bool(raw) : raw;
                    return;
                }
            }
            out[key] = core && key in core ? core[key] : (flag ? false : undefined);
        });
        return out;
    }

    // ── opções da chamada JS: novas e antigas (zld*/ld*) ──
    var LEGACY_OPTS = {
        url: ['zldUrl', 'ldUrl'], destinyId: ['zldDestinyId', 'ldDestinyId'],
        destinyAppend: ['zldDestinyAppend', 'ldDestinyAppend'], destinyBefore: ['zldDestinyBefore', 'ldDestinyBefore'],
        catchGroupId: ['zldCatchGroupId', 'ldCatchGroupId'], catchItemName: ['zldCatchItemName', 'ldCatchItemName', 'ldCatchItenName'],
        mode: ['zldMode', 'ldWay'], modeMethod: ['zldModeMethod', 'ldWayPageMethod'],
        modePageTarget: ['zldModePageTarget', 'ldWayPageTarget'], formClear: ['zldFormClear', 'ldFormClear'],
        formBusy: ['zldFormBusy', 'ldBusy'], expectJson: ['zldExpectJson', 'ldExpectJson'], api: ['zldApi', 'ldApi'],
        json: ['zldJson'], files: ['zldFiles'], log: ['zldLog', 'ldLog']
    };

    function _normalize(data) {
        data = data || {};
        var out = {};
        Object.keys(LEGACY_OPTS).forEach(function (key) {
            if (data[key] !== undefined) { out[key] = data[key]; return; }
            var olds = LEGACY_OPTS[key];
            for (var i = 0; i < olds.length; i++) {
                if (data[olds[i]] !== undefined) {
                    renamed('{ ' + olds[i] + ' }', '{ ' + key + ' }');
                    out[key] = data[olds[i]];
                    return;
                }
            }
        });
        return out;
    }


    // ---------------------------------------------
    // [4] HELPERS
    // ---------------------------------------------

    function _bool(val) {
        if (val === true) return true;
        if (val === undefined || val === null) return false;
        var s = String(val).trim().toLowerCase();
        return s === 'true' || s === '1' || s === 'on' || s === 'yes';
    }

    // [5.0.3] texto do dicionario (OZI.lang) com fallback pt-BR embutido (regra R11)
    function _t(key, fallback, params) {
        var lang = window.OZI && window.OZI.lang;
        var v = (lang && typeof lang.t === 'function') ? lang.t(key, params) : '';
        if (!v || v === key) {
            v = String(fallback || key).replace(/\{(\w+)\}/g, function (m, k) {
                return params && params[k] !== undefined ? params[k] : m;
            });
        }
        return v;
    }

    function _tStatus(status) {
        return _t('load.status', 'Status {status}', { status: status });
    }

    function _genId() {
        return 'ozi-load-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
    }

    function _byId(id, log) {
        if (id && typeof id === 'string' && id.trim() !== '') {
            var el = document.getElementById(id);
            if (el) return el;
            if (log) console.warn('[OZI:load] Elemento nao encontrado: #' + id);
        } else {
            if (log) console.warn('[OZI:load] ID vazio passado para _byId()');
        }
        return null;
    }

    // aplica/remove uma ou mais classes (string separada por espaco) num Element
    function _classListOp(el, classString, method) {
        if (!el || !classString) return;
        String(classString).trim().split(/\s+/).forEach(function (c) {
            if (c) el.classList[method](c);
        });
    }

    // Element ou Document que corresponde ao seletor, incluindo o proprio
    // escopo se ele mesmo casar (equivalente a $scope.find(sel).addBack(sel))
    function _matchSelfAndDescendants(scope, selector) {
        var found = Array.prototype.slice.call(scope.querySelectorAll(selector));
        if (scope.nodeType === 1 && scope.matches(selector)) found.unshift(scope);
        return found;
    }

    // ---------------------------------------------
    // _classMapOf — le OZI.conf.classMap primeiro,
    // com a opção do módulo como fallback.
    // Mesma filosofia do _classMap() dos componentes:
    // o tema ativo define as classes, a opção é fallback.
    // ---------------------------------------------

    function _classMapOf(key, fallback) {
        var c      = window.OZI && window.OZI.conf;
        var mapped = c && c.classMap && c.classMap[key];
        return mapped || fallback || '';
    }

    // flag de reentrada por fase — impede que um hook do afterRender
    // dispare outro afterRender antes do primeiro terminar (loop)
    var _renderRunning = { before: false, after: false };

    function _renderDependencies(root, loadData, phase) {
        if (!root) return;

        // protecao contra reentrada — corta o loop imediatamente
        if (_renderRunning[phase]) {
            if (loadData && loadData.log) {
                console.warn('[OZI:load] _renderDependencies reentrada bloqueada — phase:', phase);
            }
            return;
        }

        var hooks = opt('hooks') || {};
        var list  = phase === 'before' ? hooks.beforeRender : hooks.afterRender;

        _renderRunning[phase] = true;
        try {
            if (Array.isArray(list)) {
                list.forEach(function (fn) {
                    try {
                        if (typeof fn === 'function') fn(root, loadData);
                    } catch (e) {
                        if (loadData && loadData.log) {
                            console.warn('[OZI:load] Hook erro (' + phase + ')', e);
                        }
                    }
                });
            }
        } finally {
            _renderRunning[phase] = false;
        }

        // ── ponte OZI.hooks ───────────────────────────────────────────
        // Re-inicializa componentes OZI (ozi-select, ozi-editor, etc.) no
        // conteudo recem-injetado: plugins registrados em OZI.hooks.afterRender
        // (ex: 'component:select') rodam no destino depois do render.
        var OZI     = window.OZI;
        var channel = OZI && OZI.hooks &&
            (phase === 'before' ? OZI.hooks.beforeRender : OZI.hooks.afterRender);

        if (channel && typeof channel.run === 'function') {
            try {
                channel.run(root, loadData);
            } catch (e) {
                if (loadData && loadData.log) {
                    console.warn('[OZI:load] OZI.hooks.run erro (' + phase + ')', e);
                }
            }
        }
    }

    function _parseList(raw) {
        return window.OziCollector
            ? window.OziCollector.parseList(raw)
            : (Array.isArray(raw) ? raw : (raw ? String(raw).split(',').map(function (x) { return x.trim(); }).filter(Boolean) : []));
    }

    function _normId(v) {
        return window.OziCollector
            ? window.OziCollector.normalizeDomId(v)
            : String(v == null ? '' : v).trim().replace(/^['"]|['"]$/g, '').replace(/^#/, '');
    }

    /* [5.0.2, SEGURANCA] titulo e meta do alerta sao TEXTO. O titulo pode ser o
       `json.message` do servidor, que costuma repetir o que o usuario digitou
       ("O nome <x> e invalido"); antes entrava cru no HTML e executava. */
    var _escMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    function _esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return _escMap[c]; }); }

    function _alertHtml(type, title, meta) {
        var isDanger    = String(type || '').toLowerCase() === 'danger';
        var alertClass  = [
            opt('alertClass'),
            isDanger ? opt('alertDangerClass') : opt('alertWarningClass')
        ].filter(Boolean).join(' ');

        return '<div class="' + _esc(alertClass) + '">' +
            '<b>' + _esc(title || '') + '</b>' +
            (meta ? '<div class="' + _esc(opt('alertMetaClass')) + '">' + _esc(meta) + '</div>' : '') +
            '</div>';
    }

    /* [5.0.2, SEGURANCA] o token CSRF da sessao so vai para a MESMA ORIGEM. Antes o
       header X-CSRF-TOKEN e o _token no corpo seguiam para qualquer url — uma URL de
       outro dominio (ou `//host`) recebia o token da sessao do usuario. */
    function _sameOrigin(url) {
        try { return new URL(String(url || ''), window.location.href).origin === window.location.origin; }
        catch (e) { return false; }
    }

    // [5.0.1] envio em andamento por destino (modo de substituicao): o novo aborta o anterior
    var _inflight = {};

    // [5.0.1] devolve o botao ao estado coerente com a validade atual dele: classe,
    // aria-disabled e data-ozi-load-busy andam juntos (antes a classe saia e o aria ficava).
    function _releaseButton(button) {
        var stillInvalid = button.getAttribute('data-ozi-load-disabled') === 'true';

        if (opt('buttonDisabledClass')) _classListOp(button, opt('buttonDisabledClass'), stillInvalid ? 'add' : 'remove');
        if (opt('buttonEnabledClass'))  _classListOp(button, opt('buttonEnabledClass'),  stillInvalid ? 'remove' : 'add');
        if (opt('ariaDisabled'))        button.setAttribute('aria-disabled', stillInvalid ? 'true' : 'false');

        button.setAttribute('data-ozi-load-busy', 'false');
    }

    function _isFile(value) {
        return typeof Blob === 'function' && value instanceof Blob;
    }

    // falha alto: arquivo que nao cabe no modo de envio nao some em silencio
    function _warnFileDropped(field, where) {
        console.warn('[OZI:load] arquivo do campo "' + field + '" NAO foi enviado: ' + where +
            ' nao transporta arquivos. Use mode "fetch" ou "page" com POST.');
    }


    // ---------------------------------------------
    // [5] PROGRESS BAR
    // ---------------------------------------------

    function _progressBar() {
        var cls = opt('progressBarGlobalClass');
        var bar = document.querySelector('.' + cls);

        if (!bar) {
            bar = document.createElement('div');
            bar.className = cls;
            var inner = document.createElement('div');
            inner.className = 'ozi-load-progress-bar';
            bar.appendChild(inner);
            document.body.insertBefore(bar, document.body.firstChild);
        }

        return bar;
    }

    function _progressStart() {
        if (!opt('progressBarGlobalOption')) return;
        var bar = _progressBar();
        _classListOp(bar, opt('progressSuccessClass'), 'remove');
        _classListOp(bar, opt('progressErrorClass'),   'remove');
        _classListOp(bar, opt('progressLoadingClass'), 'add');
    }

    function _progressFinish(success) {
        if (!opt('progressBarGlobalOption')) return;
        var bar         = _progressBar();
        var finishClass = success !== false
            ? opt('progressSuccessClass')
            : opt('progressErrorClass');

        _classListOp(bar, opt('progressLoadingClass'), 'remove');
        _classListOp(bar, finishClass, 'add');

        setTimeout(function () {
            _classListOp(bar, finishClass, 'remove');
        }, 600);
    }


    // ---------------------------------------------
    // [6] COLETA — delega para OziCollector
    // ---------------------------------------------

    function _collect(config) {
        if (!window.OziCollector) {
            console.error('[OZI:load] OziCollector nao disponivel. Verifique se ozi-load-collector.js carregou (deps do manifesto).');
            return {
                formData:        config.formData || new FormData(),
                data:            {},
                isValid:         false,
                invalidFields:   [],
                ldValidate:      1,
                zldValidateName: ''
            };
        }

        return window.OziCollector.collect({
            catchGroupId:  config.catchGroupId,
            catchItemName: config.catchItemName,
            formData:         config.formData,
            silent:           config.silent,
            log:              config.log
        });
    }


    // ---------------------------------------------
    // [7] VALIDACAO INTERATIVA
    // ---------------------------------------------

    function _readTriggerConfig(el) {
        var c = _readEl(el);
        return {
            catchGroupId:  _parseList(c.catchGroupId),
            catchItemName: _parseList(c.catchItemName),
            log:           !!c.log
        };
    }

    function applyTriggerState(el, isValid) {
        var valid = !!isValid;

        if (!el.hasAttribute('data-ozi-load-show-errors')) {
            el.setAttribute('data-ozi-load-show-errors', 'false');
        }

        el.setAttribute('data-ozi-load-valid',    valid ? 'true' : 'false');
        el.setAttribute('data-ozi-load-disabled', valid ? 'false' : 'true');

        if (opt('ariaDisabled')) {
            el.setAttribute('aria-disabled', valid ? 'false' : 'true');
        }

        if (opt('buttonDisabledClass')) {
            _classListOp(el, opt('buttonDisabledClass'), valid ? 'remove' : 'add');
        }

        if (opt('buttonEnabledClass')) {
            _classListOp(el, opt('buttonEnabledClass'), valid ? 'add' : 'remove');
        }

        if (opt('useNativeDisabled') === true) {
            el.disabled = !valid;
        }
    }

    function _fieldMatchesTrigger(field, triggerConfig) {
        if (!field || !triggerConfig) return false;

        var fieldName = String(field.name || '').trim();

        var insideGroup = triggerConfig.catchGroupId.some(function (rawId) {
            var id = _normId(rawId);
            if (!id) return false;
            var container = document.getElementById(id);
            return !!(container && container.contains(field));
        });

        if (insideGroup) return true;

        return triggerConfig.catchItemName.some(function (item) {
            if (!item || String(item).indexOf(':') !== -1) return false;
            return String(item).trim() === fieldName;
        });
    }

    function _evalTriggerState(triggerEl) {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate) return;

        var cfg = _readTriggerConfig(triggerEl);

        var result = _collect({
            catchGroupId:  cfg.catchGroupId,
            catchItemName: cfg.catchItemName,
            silent:        true,
            log:           cfg.log
        });

        applyTriggerState(triggerEl, result.isValid);
    }

    function _evalAllTriggers(scope) {
        var root = scope || document;
        _matchSelfAndDescendants(root, SEL_TRIGGER).forEach(function (el) {
            _evalTriggerState(el);
        });
    }

    function syncRelatedTriggers(field) {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.field !== 'function') return;

        var triggers = Array.prototype.slice.call(document.querySelectorAll(SEL_TRIGGER));

        var belongs = triggers.some(function (trigger) {
            return _fieldMatchesTrigger(field, _readTriggerConfig(trigger));
        });

        if (!belongs) return;

        validate.field(field);

        triggers.forEach(function (trigger) {
            if (_fieldMatchesTrigger(field, _readTriggerConfig(trigger))) {
                _evalTriggerState(trigger);
            }
        });
    }

    function initInteractiveValidation(scope) {
        var root = scope || document;

        _matchSelfAndDescendants(root, SEL_TRIGGER).forEach(function (el) {
            el.setAttribute('data-ozi-load-show-errors', 'false');
            el.setAttribute('data-ozi-load-busy',        'false');

            _evalTriggerState(el);
        });
    }


    // ---------------------------------------------
    // [8] ACTIONS
    // ---------------------------------------------

    function _runActions(actionsArr, ctx) {
        if (!Array.isArray(actionsArr) || !actionsArr.length) return;

        var actionsModule = window.OZI && window.OZI.modules && window.OZI.modules.actions;
        if (actionsModule && typeof actionsModule.run === 'function') {
            actionsModule.run(actionsArr, ctx);
            return;
        }

        console.warn('[OZI:load] OZI.modules.actions indisponivel — executando fallback basico.');
        actionsArr.forEach(function (action) {
            if (!action || !action.type) return;
            try {
                if (action.type === 'redirect' && action.url) {
                    window.location.href = action.url;
                } else if (action.type === 'reload') {
                    window.location.reload();
                }
            } catch (e) {
                console.error('[OZI:load] actions (fallback) erro:', e);
            }
        });
    }


    // ---------------------------------------------
    // [9] send — funcao principal (ex-oziLoadData)
    // ---------------------------------------------

    function send(data, loadAttribute, clickedEl) {
        var o = _normalize(data);

        var formData = new FormData();

        var dataResponse = {
            perm: 0, isJson: false, ok: false,
            status: 0, data: null, html: null, error: null, aborted: false
        };

        var loadData = {
            log: _bool(o.log),

            url:           o.url || '',
            destinyId:     o.destinyId || '',
            destinyAppend: _bool(o.destinyAppend),
            destinyBefore: _bool(o.destinyBefore),

            catchGroupId:  o.catchGroupId,
            catchItemName: o.catchItemName,

            mode:           o.mode || 'fetch',
            modeMethod:     o.modeMethod || 'POST',
            modePageTarget: o.modePageTarget || '_self',

            formClear:  _bool(o.formClear),
            formBusy:   _bool(o.formBusy),
            expectJson: _bool(o.expectJson),
            api:        _bool(o.api),

            json:  o.json,
            files: Array.isArray(o.files) ? o.files : []
        };

        if (loadData.log) console.log('[OZI:load] loadData:', loadData);

        loadData.catchGroupId  = _parseList(loadData.catchGroupId);
        loadData.catchItemName = _parseList(loadData.catchItemName);

        // [5.0.1] sem clickedEl (chamada por JS) nao cria mais um <span> no <body>:
        // cada chamada deixava um elemento orfao. id continua existindo (ctx das actions).
        var elementData = clickedEl || null;
        if (elementData && (!elementData.id || elementData.id.trim() === '')) {
            elementData.id = _genId();
        }
        loadData.id = elementData ? elementData.id : 'ozi-load-script-' + _genId();

        var button = elementData ? _byId(loadData.id, loadData.log) : null;

        // ── busy state ────────────────────────────────────────────
        if (loadData.formBusy === true && button) {
            var disabledClass = opt('buttonDisabledClass') || '';
            if (disabledClass && button.classList.contains(disabledClass)) return { perm: 1 };

            if (disabledClass)              _classListOp(button, disabledClass, 'add');
            if (opt('buttonEnabledClass')) _classListOp(button, opt('buttonEnabledClass'), 'remove');
            if (opt('ariaDisabled'))       button.setAttribute('aria-disabled', 'true');
            button.setAttribute('data-ozi-load-busy', 'true');
        }

        // ── coleta via collector ──────────────────────────────────
        var collected = _collect({
            catchGroupId:  loadData.catchGroupId,
            catchItemName: loadData.catchItemName,
            formData:      formData,
            silent:        false,
            log:           loadData.log
        });

        formData = collected.formData;
        loadData.invalidNames = collected.zldValidateName;

        // ── json (L20: campo ozi_json[i]; legacyNames: true manda zldJson[i]) ──
        if (loadData.json) {
            var jsonField = opt('legacyNames') === true ? 'zldJson' : 'ozi_json';
            try {
                var arr = Array.isArray(loadData.json)
                    ? loadData.json
                    : JSON.parse(loadData.json);
                arr.forEach(function (row, i) {
                    formData.append(jsonField + '[' + i + ']', JSON.stringify(row));
                });
            } catch (e) {
                if (loadData.log) console.warn('[OZI:load] json invalido:', loadData.json);
            }
        }

        // ── CSRF ──────────────────────────────────────────────────
        // [5.0.1][SEGURANCA] o _token so viaja no CORPO de um envio nao-GET. Em 'window'
        // (sempre query string) e em 'page' com GET ele ia para a URL: historico, logs do
        // servidor e Referer. Remove tambem o _token coletado de um @csrf dentro do grupo.
        var csrfMeta    = document.querySelector('meta[name="csrf-token"]');
        var token       = csrfMeta ? csrfMeta.getAttribute('content') : null;
        var sendMethod  = (loadData.modeMethod || 'POST').toUpperCase();
        var tokenInBody = (loadData.mode === 'fetch' || loadData.mode === 'page') && sendMethod !== 'GET' &&
                          _sameOrigin(loadData.url);

        if (!tokenInBody) {
            formData.delete('_token');
        } else if (token && !formData.has('_token')) {
            formData.append('_token', token);
        }

        // ── arquivos ──────────────────────────────────────────────
        if (Array.isArray(loadData.files) && loadData.files.length) {
            loadData.files.forEach(function (entry) {
                if (!entry || !entry.name || !entry.file) return;
                var fieldName = String(entry.name).trim();
                if (!fieldName) return;
                var filename  = entry.filename ? String(entry.filename).trim() : '';
                if (filename) {
                    formData.append(fieldName, entry.file, filename);
                } else {
                    formData.append(fieldName, entry.file);
                }
            });
        }

        // ── bloqueio de validacao ─────────────────────────────────
        if (!collected.isValid) {
            // [5.0.1] antes so tirava a classe: aria-disabled e data-ozi-load-busy ficavam "true"
            // e o leitor de tela seguia anunciando o botao como desabilitado.
            if (button && button.getAttribute('data-ozi-load-busy') === 'true') _releaseButton(button);
            dataResponse.perm = collected.ldValidate;
            return dataResponse;
        }

        var v_url = loadData.url;

        // [5.0.1] resposta antiga nao sobrescreve a nova: so no modo de SUBSTITUICAO do
        // destino. Com append/before cada resposta acrescenta conteudo (ex.: "carregar
        // mais") e abortar a anterior perderia dados.
        var destKey    = loadData.destinyId || '';
        var replaces   = !!destKey && !loadData.destinyAppend && !loadData.destinyBefore;
        var controller = (replaces && loadData.mode === 'fetch' && typeof AbortController === 'function')
            ? new AbortController()
            : null;

        if (controller) {
            if (_inflight[destKey]) _inflight[destKey].abort();
            _inflight[destKey] = controller;
        }

        var isAborted = function () { return !!(controller && controller.signal.aborted); };

        _progressStart();

        var finishUi = function (success) {
            // abortado: a barra de progresso pertence ao envio mais novo, nao mexe nela
            if (!isAborted()) _progressFinish(success !== false);

            if (button) {
                setTimeout(function () { _releaseButton(button); }, 400);
            }
        };

        var renderToDestiny = function (html) {
            if (isAborted()) return;

            var ld_destiny = loadData.destinyId;
            if (!ld_destiny) return;

            var destiny = document.getElementById(ld_destiny);
            if (!destiny) {
                if (loadData.log) console.warn('[OZI:load] destino nao encontrado:', ld_destiny);
                return;
            }

            var root = destiny;

            _renderDependencies(root, loadData, 'before');

            if (loadData.destinyAppend)      destiny.insertAdjacentHTML('beforeend', html);
            else if (loadData.destinyBefore) destiny.insertAdjacentHTML('beforebegin', html);
            else                             destiny.innerHTML = html;

            _renderDependencies(root, loadData, 'after');
        };

        var handleHttpErrorHtml = function (status, html) {
            if (isAborted()) return;
            renderToDestiny(_alertHtml('warning', _t('load.error', 'Erro ao carregar.'), _tStatus(status)));

            var titleEl = document.getElementById('logErrorLaravelOziTitle');
            if (titleEl) titleEl.textContent = String(status);

            /* [5.0.2, SEGURANCA] a pagina de erro do servidor (ex.: debug do Laravel) pode
               repetir o que o usuario enviou. Antes ia para o body de um iframe de MESMA
               origem via innerHTML: um <img onerror> ali executava com acesso a pagina.
               Agora o iframe recebe `sandbox` (sem allow-scripts) e o HTML por srcdoc. */
            var iframe = document.getElementById('logErrorLaravelOzi');
            if (iframe) {
                iframe.setAttribute('sandbox', '');
                iframe.setAttribute('srcdoc', String(html == null ? '' : html));
            }
        };

        // ── modos de envio ────────────────────────────────────────

        if (loadData.mode === 'fetch') {
            var method    = (loadData.modeMethod || 'POST').toUpperCase();
            var wantsJson = loadData.api === true || loadData.expectJson === true || method !== 'GET';

            // [3.x L19] só X-OZI-Load (o X-ZLD saiu sem transição; o ozi:upgrade acha no PHP do app)
            var headers = {
                'X-Requested-With': 'XMLHttpRequest',
                'X-OZI-Load':       'true',
                'Accept':           wantsJson ? 'application/json' : 'text/html, */*;q=0.8'
            };

            var csrf = document.querySelector('meta[name="csrf-token"]');
            if (csrf && _sameOrigin(v_url)) headers['X-CSRF-TOKEN'] = csrf.getAttribute('content');

            var fetchOptions = method === 'GET'
                ? { method: method, headers: headers }
                : { method: method, headers: headers, body: formData };

            if (controller) fetchOptions.signal = controller.signal;

            return fetch(v_url, fetchOptions)
                .then(function (response) {
                    dataResponse.ok     = response.ok;
                    dataResponse.status = response.status;

                    // superado por um envio mais novo enquanto o servidor respondia
                    if (isAborted()) { dataResponse.aborted = true; return dataResponse; }

                    var ct = String(response.headers.get('content-type') || '').toLowerCase();
                    dataResponse.isJson = ct.indexOf('application/json') !== -1;

                    if (dataResponse.isJson) {
                        return response.json().then(function (json) {
                            dataResponse.data = json;

                            if (isAborted()) { dataResponse.aborted = true; return dataResponse; }

                            if (loadData.log) {
                                console.log('[OZI:load] JSON response:', { status: response.status, ok: response.ok, json: json });
                            }

                            if (json && Array.isArray(json.actions)) {
                                _runActions(json.actions, { loadData: loadData, response: response, json: json });
                            }

                            if (!response.ok && !(json && json.actions && json.actions.length)) {
                                renderToDestiny(_alertHtml(
                                    'warning',
                                    (json && json.message) || _t('load.processError', 'Erro ao processar.'),
                                    _tStatus(response.status)
                                ));
                            }

                            return dataResponse;
                        }).catch(function (err) {
                            dataResponse.error = err;
                            if (isAborted()) { dataResponse.aborted = true; return dataResponse; }
                            renderToDestiny(_alertHtml('danger', _t('load.invalidJson', 'Resposta JSON inválida.'),
                                _t('load.invalidJsonHint', 'Verifique o retorno da rota.')));
                            return dataResponse;
                        });
                    }

                    return response.text().then(function (html) {
                        dataResponse.html = html;
                        if (isAborted()) { dataResponse.aborted = true; return dataResponse; }
                        if (!response.ok) { handleHttpErrorHtml(response.status, html); return dataResponse; }
                        renderToDestiny(html);
                        return dataResponse;
                    });
                })
                .catch(function (err) {
                    dataResponse.error = err;
                    if (isAborted()) { dataResponse.aborted = true; return dataResponse; }
                    if (loadData.log) console.error('[OZI:load] fetch falhou:', err);
                    renderToDestiny(_alertHtml('danger', _t('load.network', 'Não foi possível carregar.'),
                        _t('load.networkHint', 'Verifique sua conexão.')));
                    return dataResponse;
                })
                .finally(function () {
                    if (controller && _inflight[destKey] === controller) delete _inflight[destKey];

                    finishUi(dataResponse.ok);

                    // [5.0.1] so limpa com resposta ok: antes limpava no erro de rede e no 422,
                    // e o usuario perdia o que tinha digitado.
                    if (loadData.formClear && dataResponse.ok && !dataResponse.aborted) {
                        (loadData.catchGroupId || []).forEach(function (groupId) {
                            if (!groupId) return;
                            var group = document.getElementById(groupId);
                            if (!group) return;

                            formData.forEach(function (value, key) {
                                var inputs = group.querySelectorAll('[name="' + key + '"]');
                                inputs.forEach(function (input) {
                                    if (input.type !== 'hidden') {
                                        // [FIX-CSS] usa _classMapOf para respeitar o tema ativo
                                        _classListOp(input, _classMapOf('valid',   opt('responseValidClass')),   'remove');
                                        _classListOp(input, _classMapOf('invalid', opt('responseInvalidClass')), 'remove');
                                        input.value = '';
                                    }
                                });
                            });
                        });
                    }
                });

        } else if (loadData.mode === 'window') {
            var qs = '';
            formData.forEach(function (value, key) {
                // [5.0.1] arquivo nao cabe numa query string: avisa em vez de enviar "[object File]"
                if (_isFile(value)) { _warnFileDropped(key, "mode 'window'"); return; }
                qs += encodeURIComponent(key) + '=' + encodeURIComponent(value) + '&';
            });
            window.open(loadData.url + '?' + qs, '_blank', 'noopener,noreferrer');
            finishUi();

        } else if (loadData.mode === 'page') {
            var form = document.createElement('form');
            form.method = sendMethod;
            form.target = loadData.modePageTarget || '_self';
            form.action = loadData.url;

            formData.forEach(function (value, key) {
                var input = document.createElement('input');
                input.name = key;

                if (_isFile(value)) {
                    // [5.0.1] antes virava um hidden com "[object File]". Com POST vai num
                    // <input type=file> de verdade (DataTransfer); com GET nao ha como enviar.
                    if (sendMethod === 'GET' || typeof DataTransfer !== 'function') {
                        _warnFileDropped(key, "mode 'page' com GET");
                        return;
                    }
                    var dt = new DataTransfer();
                    dt.items.add(value);
                    input.type  = 'file';
                    input.files = dt.files;
                    form.enctype = 'multipart/form-data';
                } else {
                    input.type  = 'hidden';
                    input.value = value;
                }
                form.appendChild(input);
            });

            document.body.appendChild(form);
            form.submit();
            // com target _self a pagina navega; com _blank o <form> ficava no DOM para sempre
            setTimeout(function () { if (form.parentNode) form.parentNode.removeChild(form); }, 0);
            finishUi();

        } else {
            if (loadData.log) console.warn('[OZI:load] mode invalido:', loadData.mode);
            finishUi();
        }

        dataResponse.perm = collected.ldValidate;
        return dataResponse;
    }


    // ---------------------------------------------
    // [10] BIND AUTOMATICO
    // ---------------------------------------------

    function _handleDispatch(el, e) {
        // [3.x] atributos novos pela config do core; antigos (data-zld-*) com aviso, leitura da 2.x
        var attributes = _readEl(el);
        var log = !!attributes.log;

        if (opt('interactiveValidation') === true) {
            el.setAttribute('data-ozi-load-show-errors', 'true');

            var cfg = _readTriggerConfig(el);
            var result = _collect({
                catchGroupId:  cfg.catchGroupId,
                catchItemName: cfg.catchItemName,
                silent:        false,
                log:           cfg.log
            });

            if (log) console.log('[OZI:load] validacao no clique:', result);

            if (!result || result.isValid !== true) {
                e.preventDefault();
                e.stopPropagation();
                return;
            }
        }

        send(attributes, null, el);
    }

    document.addEventListener('click', function (e) {
        var el = e.target.closest(SEL_TRIGGER);
        if (!el) return;
        _handleDispatch(el, e);
    });

    document.addEventListener('change', function (e) {
        var el = e.target.closest('select[data-ozi-load-url], select[data-zld-url]');
        if (!el) return;
        _handleDispatch(el, e);
    });


    // ---------------------------------------------
    // [11] BIND INTERATIVO DE CAMPOS
    // ---------------------------------------------

    var _syncDebounceTimer = null;

    function _onInteractiveFieldEvent(e) {
        if (opt('interactiveValidation') !== true) return;
        var field = e.target;
        if (!field.matches('input, select, textarea')) return;

        clearTimeout(_syncDebounceTimer);
        _syncDebounceTimer = setTimeout(function () {
            syncRelatedTriggers(field);
        }, 150);
    }

    // 'focusout' no lugar de 'blur' — blur nao faz bubble, delegacao precisa de bubble
    document.addEventListener('input',    _onInteractiveFieldEvent);
    document.addEventListener('change',   _onInteractiveFieldEvent);
    document.addEventListener('focusout', _onInteractiveFieldEvent);


    // ---------------------------------------------
    // [12] INICIALIZACAO
    // Movida para dentro do [14] BOOT — garante que
    // OziCollector ja esta disponivel antes de rodar.
    // ---------------------------------------------


    // ---------------------------------------------
    // [13] API PUBLICA — OZI.modules.load
    // ---------------------------------------------

    /* [5.1.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura. */
    function inspect(el) {
        if (!el || el.nodeType !== 1) return { mounted: false };
        var has = false;
        for (var i = 0; i < el.attributes.length; i++) {
            var n = el.attributes[i].name;
            if (n.indexOf('data-ozi-load-') === 0 || n.indexOf('data-zld-') === 0) { has = true; break; }
        }
        if (!has) return { mounted: false };
        var out = { mounted: true, state: {
            busy:         el.getAttribute('data-ozi-load-busy') === 'true',
            ariaDisabled: el.getAttribute('aria-disabled') === 'true',
            collector:    !!window.OziCollector
        } };
        var olds = [];
        for (var j = 0; j < el.attributes.length; j++) {
            if (el.attributes[j].name.indexOf('data-zld-') === 0) olds.push(el.attributes[j].name);
        }
        if (olds.length) {
            out.problems = olds.map(function (n) { return { code: 'renamed', message: n + ' → ' + (_newNameOf(n) || '(saiu na 3.0)') }; });
        }
        return out;
    }

    var loadApi = {
        send:                      send,
        inspect:                   inspect,
        applyTriggerState:         applyTriggerState,
        syncRelatedTriggers:       syncRelatedTriggers,
        initInteractiveValidation: initInteractiveValidation,
        evalAllTriggers:           _evalAllTriggers,
        renderDependencies:        _renderDependencies,
        conf:                      conf
    };

    if (window.OZI) {
        window.OZI.modules = window.OZI.modules || {};
        window.OZI.modules.load = loadApi;
    }

    // [3.x B37] apelidos com aviso (uma vez por nome, só em desenvolvimento); saem na 4.0
    var LEGACY = [
        ['oziLoadData',                  'OZI.modules.load.send()',                      send],
        ['oziLoaddata',                  'OZI.modules.load.send()',                      send],
        ['__zldConf',                    "oziConf({ modules: { load: { … } } })",        conf],
        ['zldConf',                      "oziConf({ modules: { load: { … } } })",        conf],
        ['zldRenderDependencies',        'OZI.modules.load.renderDependencies()',        _renderDependencies],
        ['zldParseBool',                 'OZI.helpers.parseBool()',                      _bool],
        ['zldGenerateId',                'OZI.helpers.generateId()',                     _genId],
        ['zldSafeById',                  'OZI.helpers.safeById()',                       _byId],
        ['zldParseList',                 'OZI.helpers.parseList()',                      _parseList],
        ['zldNormalizeDomId',            'OZI.helpers.normalizeDomId()',                 _normId],
        ['zldApplyTriggerState',         'OZI.modules.load.applyTriggerState()',         applyTriggerState],
        ['zldSyncRelatedTriggers',       'OZI.modules.load.syncRelatedTriggers()',       syncRelatedTriggers],
        ['zldInitInteractiveValidation', 'OZI.modules.load.initInteractiveValidation()', initInteractiveValidation],
        ['zldEvalAllTriggers',           'OZI.modules.load.evalAllTriggers()',           _evalAllTriggers]
    ];
    LEGACY.forEach(function (l) {
        var get = function () { return l[2]; };
        // o ozi.js 2.x definia window.zldConf; e o helpers define zldParseBool & cia.: troca pelo apelido daqui
        try { if (Object.prototype.hasOwnProperty.call(window, l[0])) delete window[l[0]]; } catch (e) {}
        var h = helpers();
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, l[0], 'window.' + l[0], l[1], get, 'load');
        } else if (!Object.prototype.hasOwnProperty.call(window, l[0])) {
            Object.defineProperty(window, l[0], { get: get, enumerable: false, configurable: true });
        }
    });


    // ---------------------------------------------
    // [14] BOOT
    // O collector vem antes pelo deps do manifesto (L13). O hook afterRender
    // do core faz o replay da 1ª rodada (#44 T-a): basta registrar.
    // ---------------------------------------------

    conf.hooks.afterRender.push(function (root) {
        initInteractiveValidation(root);
    });

    var hooksCore = window.OZI && window.OZI.hooks && window.OZI.hooks.afterRender;
    if (hooksCore && typeof hooksCore.register === 'function') {
        hooksCore.register('module:load', function (root) { initInteractiveValidation(root); });
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { initInteractiveValidation(document); });
    } else {
        initInteractiveValidation(document);
    }

})(window, document);
