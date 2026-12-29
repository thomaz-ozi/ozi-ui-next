/**
 * ------------------------------------------
 * ozi-auth
 * ------------------------------------------
 * Ver: 4.2.0
 * 2026-11-30
 *
 * 3.x (2026-12-27) — B13 camada 3 (autor 27/12): campo de senha com `autocomplete="current-password"` (login, "senha
 *   atual" na troca) fica só com mostrar/ocultar e Caps Lock: as regras são de quem cria senha. Num form só com ele, o
 *   botão de envio não espera regra de senha.
 *
 * Responsabilidade:
 *   - Validacao de senha/confirmacao/email/usuario aplicada a um <form> inteiro
 *   - Feedback em tempo real: dropdown (focus) e/ou lista estatica em container
 *   - Toggle show/hide senha, badge de comprimento, gestao do botao submit
 *   - As regras sao do ozi-password-rules (OZI.modules.passwordRules, em `deps`): um motor so (3.x, #51 AT-c)
 *   - Singleton: escaneia forms, nao cria instancia por <input>. Delegacao
 *     de eventos nativa no document (um unico bind global).
 *
 * 3.x (#51; porte em 4 camadas, autor 11/12), camada 1 — estrutura, nomes e motor único:
 *   - manifesto formato 2 embutido (fatia de execução); padrões no manifesto e configuração pelo core
 *     (`OZI.attrs.config`): atributo → `oziConf({ components: { auth: { 'pass-min': … } } })` → padrão (12/64/4);
 *     `pluginConf.auth.passMin/passMax/userCaracter` avisam e valem; sai o bloco `auth` do `ozi-conf` do core;
 *   - AT-c: sai o motor embutido (`_oziAuth`): as regras são as do ozi-password-rules (sem senha, "sem espaços"
 *     não conta como cumprida, igual ao módulo);
 *   - `data-ozi-auth-user-min` no lugar de `-user-caracter` (o antigo avisa e vale; sai na 4.0);
 *   - sai a ficha `integrations/plugins/ozi-auth.plugin.js` (AT-a; chamava `auth.get()`, que não existe);
 *   - `window.OziAuth`, `window.oziAuth`, `oziAuthInit` e `oziAuthInitFetched` avisam (B37; saem na 4.0);
 *   - avisos pelo core (D8): token desconhecido em `-disable` e `mail` desligado não são mais `console.warn`.
 *
 * 3.x, camada 2 — comportamento (#51 AT-b, AT-d, AT-g, AT-e, AT-f; escolhas do autor 11/12):
 *   - AT-b: regra de usuário na lista (1º item) e num dropdown próprio no campo usuário; o campo ganha valid/invalid;
 *   - AT-d: `ozi:auth-ready` só na virada inválido → válido (e no init, se já nasce válido); `ozi:auth-broken` na
 *     virada contrária e no envio barrado (`detail.submit` true/false);
 *   - AT-g: `data-ozi-auth-optional` no campo senha: senha e confirmação vazias = manter a atual (as regras delas
 *     não barram, itens neutros, resumo `auth.summaryKept`, `result.passKept`);
 *   - AT-e: `data-ozi-auth-generate[="N"]` no campo senha: botão que gera pelo `passwordRules.generate()`
 *     (`crypto.getRandomValues`, tamanho N ou 16 dentro de min/max), preenche senha e confirmação, mostra as duas,
 *     `input`/`change` nativos e `ozi:auth-generate` (`detail.length`, nunca a senha); API `generate(form)`;
 *   - AT-f: `result.strength` ('weak' | 'medium' | 'strong' | null) sempre; barra só com `data-ozi-auth-meter`.
 *
 * 3.x, camada 3 — interface e acessibilidade (#51 AT-h, AT-i; #43 B22, B40; #42 B18; escolhas do autor 11/12):
 *   - mostrar/ocultar sempre (`data-ozi-auth-toggle="false"` desliga), SVG próprio (olho, MDI) pelo `OZI.helpers.icon`
 *     (classes no `-pass`/`-confirm` trocam o SVG); no Tab, `aria-controls`, rótulo alterna; o foco só volta ao
 *     campo no clique do mouse; o gerar é só o ícone (dado) com `aria-label`/`title`;
 *   - AT-h: "Caps Lock ativado" logo abaixo da senha/confirmação enquanto o campo tem foco (`aria-live`);
 *   - AT-i: `aria-describedby` do campo para a lista (ou o dropdown dele); estado oculto em cada item; região oculta
 *     `aria-live` com "Faltam N regras." / "Todas as regras cumpridas." (+ nível, com o medidor) depois de 1 s sem
 *     digitar; barra do medidor `aria-hidden`;
 *   - contador `.ozi-auth-count` (a `.ozi-badge-count` segue junto na 3.x, sai na 4.0); 11 partes públicas;
 *   - o destroy devolve os atributos que o auth pôs nos campos (`aria-describedby`, `autocomplete`).
 *
 * 3.x, camada 4 — demo e bancadas (#51; escolhas do autor 11/12):
 *   - Livewire sem `wire:ignore`: o form que perdeu as peças no morph (ou ganhou campo novo) é remontado em silêncio
 *     no afterRender, com foco/cursor, mostrar/ocultar e o botão travado de volta (`_lostParts`/`_remount`);
 *   - sem campo de e-mail, sem regra de e-mail; API com texto = id, senão seletor; escopo inexistente não faz nada.
 *
 * Campos (atributos): data-ozi-auth-{user,mail,pass,confirm}
 * Config no submit:    data-ozi-auth-{submit,list-id,dropdown,check,disable}
 *
 * Dependencias: ozi.js (OZI.hooks, OZI.helpers, OZI.lang, OZI.conf.pluginConf.auth)
 *   — zero jQuery (contrato de camadas v2 §2).
 * Expoe: OZI.components.auth, window.OziAuth, window.oziAuth (motor puro),
 *        window.oziAuthInit, window.oziAuthInitFetched (compat)
 * Eventos: ozi:init, ozi:auth-change, ozi:auth-ready, ozi:auth-broken, ozi:destroy
 *
 * Changelog:
 *   - v4.2.0: `inspect(el)` e `inspectRoot(el)` (gancho do OZI.inspect, N8, 2.13.0): a raiz é o
 *       <form>; campos presentes, regras que passam, acesso, e a origem de
 *       passMin/passMax/userCaracter (atributo/pluginConf/padrão). Nunca devolve valor de campo nem
 *       o tamanho da senha. `_authParams()` extraído do `_evaluateForm` (mesma conta).
 *   - v4.1.2: achados do manifesto (2.11.8):
 *       - [FIX] "Nao pode conter partes do email": o fim do dominio (com, net, org, br...)
 *         entrava na lista, e com joao@empresa.com qualquer senha com "com" era barrada
 *         (Comunidade, Recomeco). Depois do 1o pedaco do dominio, partes com ate 3 letras
 *         nao contam; o usuario e o nome do dominio seguem barrados. Igual no motor puro
 *         ozi-password-rules 1.1.1.
 *       - [FIX] destroy() devolve o botao de envio habilitado (ficava desabilitado e o form
 *         nunca mais enviava).
 *       - [FIX] Form SEM campo de usuario nunca liberava o botao: o padrao do ozi-conf e
 *         pluginConf.auth.userCaracter = 4, e o motor comparava um usuario vazio com 4. A
 *         regra nao aparece em lista nenhuma, entao tudo ficava verde e o botao travado.
 *         Agora a regra de usuario so vale quando o form tem data-ozi-auth-user.
 *   - v4.1.1: [fix] o contador "faltam N" da regra de tamanho conta ate o minimo configurado
 *       (data-ozi-auth-pass-min / pluginConf.auth.passMin), nao ate 8 fixo. [seguranca] titulo,
 *       regras e resumo da lista montados com DOM + textContent (eram string HTML em innerHTML):
 *       uma traducao registrada com tags nao vira elemento. Aceite: aceite-auth-badge-texto.html.
 *       result.passMin entra no detail de ozi:auth-change (ao lado do passLen, aditivo).
 *   - v4.1.0: [feat] data-ozi-auth-disable no botao submit — desliga regras
 *       individuais (tokens: lowercase, uppercase, number, special, no-space,
 *       no-email-parts, confirm, user, length). Regra desligada some da lista e
 *       do dropdown, sai do AND do access, e o campo correspondente deixa de ser
 *       decorado. 'mail' NAO e desabilitavel (email sempre obrigatorio) — com isso
 *       o access nunca fica vacuamente true. Motor _oziAuth passa a aceitar
 *       data.disabled (mapa de chaves internas). Espelhado no motor puro
 *       ozi-password-rules v1.1.0. Retrocompativel: sem o atributo, as 9 regras
 *       de sempre. (Pedido de customizacao — thomaz.)
 *   - v4.0.1: [i18n] Adicionadas 5 chaves de lang que o JS referencia mas os
 *       dicionarios nao tinham (caiam no fallback PT embutido; console avisava
 *       "chave nao encontrada" e en/es viam portugues): auth.mailRequired (193),
 *       auth.remaining (448), auth.exceeded (450), auth.summaryValid (473),
 *       auth.summaryInvalid (353/474). Adicionadas em pt-BR/en/es. Sem mudanca de
 *       logica no JS. (Cacado pelo piloto do Central RH, revenda/empresa/form.)
 *   - v4.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Zero jQuery. Toda manipulacao de DOM via APIs nativas
 *         (querySelector/classList/insertAdjacentElement/wrap manual).
 *       - Delegacao de input/change/focusout/submit NATIVA no document
 *         (singleton, e.target.closest) em vez de $form.on() por formulario.
 *         'blur' delegado -> 'focusout' (que borbulha).
 *       - Estado por-elemento migrado de $.data() para WeakSet/WeakMap
 *         (forms inicializados, inputs com toggle/dropdown prontos, container da
 *         lista, e o elemento dropdown de cada input).
 *       - [LACUNA CORRIGIDA] Era o unico componente sem CustomEvent. Os eventos
 *         eram jQuery-only ($form.trigger('ozi:auth-*', [payload])). Agora sao
 *         CustomEvent nativos via OZI.helpers.emit(), payload em detail aderente
 *         ao contrato: { component:'ozi-auth', name, value:access, source,
 *         result, access }. Adicionados ozi:init (pos-init de cada form) e
 *         ozi:destroy (via API destroy). Sem shim — ozi:auth-* nao e consumido
 *         no Central RH (inventario F0). source: 'user' na interacao, 'api' no
 *         init/evaluate/destroy programaticos.
 *       - API publica: init, evaluate + destroy (novo). window.OziAuth/oziAuth/
 *         oziAuthInit/oziAuthInitFetched mantidos (aceitam Element|jQuery|seletor).
 *
 *   Historico anterior (jQuery):
 *   - v3.0.1: classes is-valid/is-invalid BS5 -> _classMap(); strings PT -> _t().
 */

(function (window, document) {
    'use strict';

    // ─────────────────────────────────────────────
    // [0] GUARD — Singleton
    // ─────────────────────────────────────────────

    // [3.x] hasOwnProperty, não window.OziAuth: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziAuth')) return;

    // >>> manifest:runtime — fatia de execução de components/ozi-auth/ozi-auth.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-auth",
        "namespace": "auth",
        "attributes": [
            {"name": "data-ozi-auth-mail", "type": "flag"},
            {"name": "data-ozi-auth-pass", "type": "list"},
            {"name": "data-ozi-auth-pass-min", "type": "int", "default": 12, "min": 1},
            {"name": "data-ozi-auth-pass-max", "type": "int", "default": 64, "min": 1},
            {"name": "data-ozi-auth-generate", "type": "int", "empty": 16, "min": 4},
            {"name": "data-ozi-auth-meter", "type": "flag"},
            {"name": "data-ozi-auth-optional", "type": "flag"},
            {"name": "data-ozi-auth-confirm", "type": "list"},
            {"name": "data-ozi-auth-class", "type": "string"},
            {"name": "data-ozi-auth-toggle", "type": "bool", "default": true},
            {"name": "data-ozi-auth-user", "type": "flag"},
            {"name": "data-ozi-auth-user-min", "type": "int", "default": 4, "min": 0},
            {"name": "data-ozi-auth-user-caracter", "type": "int", "min": 0},
            {"name": "data-ozi-auth-submit", "type": "flag"},
            {"name": "data-ozi-auth-list-id", "type": "string"},
            {"name": "data-ozi-auth-dropdown", "type": "flag"},
            {"name": "data-ozi-auth-check", "type": "list"},
            {"name": "data-ozi-auth-disable", "type": "list"},
            {"name": "data-ozi-auth-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:init", "detail": {"component": "'ozi-auth'", "name": "string | null", "value": "boolean | null", "source": "'user' | 'api'"}},
            {"name": "ozi:auth-change", "detail": {"component": "'ozi-auth'", "name": "string | null", "value": "boolean | null", "source": "'user' | 'api'", "result": "object", "access": "boolean"}},
            {"name": "ozi:auth-ready", "detail": {"component": "'ozi-auth'", "name": "string | null", "value": "boolean | null", "source": "'user' | 'api'", "result": "object", "access": "boolean"}},
            {"name": "ozi:auth-broken", "detail": {"component": "'ozi-auth'", "name": "string | null", "value": "boolean | null", "source": "'user' | 'api'", "result": "object", "access": "boolean", "submit": "boolean"}},
            {"name": "ozi:auth-generate", "detail": {"component": "'ozi-auth'", "name": "string | null", "value": "boolean | null", "source": "'user' | 'api'", "access": "boolean", "length": "number"}},
            {"name": "ozi:destroy", "detail": {"component": "'ozi-auth'", "name": "string | null", "value": "boolean | null", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "evaluate", "destroy", "generate", "inspect"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    // registra a fatia no core: config resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    /* ─── avisos pelo core (D8): uma vez por chave, só em desenvolvimento ── */

    function _helpers() {
        return (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers
             : (window.OziHelpers && window.OziHelpers._devWarn ? window.OziHelpers : null);
    }

    function _devWarn(key, text) {
        var h = _helpers();
        if (h) h._devWarn('auth:' + key, text, 'auth');
    }

    function _renamed(oldName, newName) {
        var h = _helpers();
        if (h) h._renamed(oldName, newName, 'auth');
    }

    var FIELD_SEL = '[data-ozi-auth-mail], [data-ozi-auth-pass], [data-ozi-auth-confirm], [data-ozi-auth-user]';

    // estado por-elemento (substitui $.data)
    var _inited        = new WeakSet(); // <form> ja inicializado
    var _toggleReady   = new WeakSet(); // input com toggle construido
    var _listReady     = new WeakSet(); // container da lista renderizado
    var _dropdownReady = new WeakSet(); // input com dropdown bindado
    var _dropdowns     = new WeakMap(); // input -> elemento do dropdown
    var _toggles       = new WeakMap(); // input -> { btn, iconShow, iconHide } do mostrar/ocultar
    var _genReady      = new WeakSet(); // campo senha com o botão de gerar (AT-e)
    var _meters        = new WeakMap(); // campo senha -> barra do medidor (AT-f)
    var _lastAccess    = new WeakMap(); // <form> -> último access (AT-d: ready/broken só na virada)
    // [3.x camada 4, autor 11/12] remontar depois do morph do Livewire (o HTML do servidor não tem o que o auth monta)
    var _made          = new WeakMap(); // <form> -> nós que o auth criou, na ordem (a desmontagem vai do fim)
    var _built         = new WeakSet(); // campos que passaram pela montagem (campo novo = o morph trocou)
    var _shown         = new WeakMap(); // <form> -> { pass, confirm }: mostrar/ocultar sobrevive à troca do campo
    var _focus         = new WeakMap(); // <form> -> { role, start, end }: o campo com foco e o cursor
    var _ddBlur        = new WeakMap(); // campo -> timer que fecha o dropdown dele

    var _docBound = false;


    // ─────────────────────────────────────────────
    // [1] HELPERS INTERNOS
    // ─────────────────────────────────────────────

    function _classMap(key, fallback) {
        var conf = window.OZI && window.OZI.conf;
        return (conf && conf.classMap && conf.classMap[key]) || fallback || '';
    }

    function _t(key, fallback, params) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key, params);
            if (v && v !== key) return v;
        }
        if (params && fallback) {
            return fallback.replace(/\{(\w+)\}/g, function (_, k) {
                return params[k] !== undefined ? params[k] : '{' + k + '}';
            });
        }
        return fallback || key;
    }

    function _trim(v) { return String(v == null ? '' : v).trim(); }
    function _val(el) { return el ? String(el.value || '') : ''; }
    function _attr(el, name) { return el ? el.getAttribute(name) : null; }

    // classList.add/remove aceitando string com multiplas classes (ex.: tailwind)
    function _classListOp(el, classString, method) {
        if (!el || !classString) return;
        String(classString).trim().split(/\s+/).forEach(function (c) { if (c) el.classList[method](c); });
    }

    // normaliza Element | jQuery | seletor -> Element (API publica)
    function _toEl(x) {
        if (!x) return null;
        if (x.nodeType === 1 || x.nodeType === 9) return x;
        // [3.x camada 4] texto → pelo id, senão seletor CSS (como o audio, B9); seletor inválido = nada
        if (typeof x === 'string') {
            var byId = document.getElementById(x);
            if (byId) return byId;
            try { return document.querySelector(x); } catch (e) { return null; }
        }
        if (x.jquery) return x[0] || null; // objeto jQuery da API — so leitura de propriedade
        return null;
    }


    // tokens publicos de data-ozi-auth-disable -> chave interna do resultado.
    // 'mail' intencionalmente ausente: email e sempre obrigatorio (v4.1.0).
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

    // chaves internas que compoem o access (na ordem de avaliacao)
    var _ACCESS_KEYS = [
        'userValid', 'mailValid', 'passLength', 'passLowercase', 'passUppercase',
        'passNumber', 'passSpecial', 'passNoSpace', 'passNoEmailParts', 'passConfirm'
    ];

    // sub-conjunto que decora o campo senha (mailValid e passConfirm ficam de fora)
    var _PASS_KEYS = [
        'passLength', 'passLowercase', 'passUppercase', 'passNumber',
        'passSpecial', 'passNoSpace', 'passNoEmailParts'
    ];

    // "lowercase, no-space" -> { passLowercase:true, passNoSpace:true }.
    // Token desconhecido (ou 'mail') e ignorado com aviso no console.
    function _parseDisabled(raw) {
        var disabled = {};
        String(raw == null ? '' : raw).split(',').forEach(function (tok) {
            var t = _trim(tok).toLowerCase();
            if (!t) return;
            if (Object.prototype.hasOwnProperty.call(_DISABLE_TOKENS, t)) {
                disabled[_DISABLE_TOKENS[t]] = true;
            } else if (t === 'mail') {
                _devWarn('disable-mail', {
                    'pt-BR': 'data-ozi-auth-disable: "mail" não pode ser desligado (o e-mail é sempre obrigatório); ignorado.',
                    en:      'data-ozi-auth-disable: "mail" cannot be turned off (the e-mail is always required); ignored.',
                    es:      'data-ozi-auth-disable: "mail" no se puede desactivar (el e-mail siempre es obligatorio); ignorado.'
                });
            } else {
                _devWarn('disable:' + t, {
                    'pt-BR': 'data-ozi-auth-disable: regra desconhecida "' + t + '"; ignorada.',
                    en:      'data-ozi-auth-disable: unknown rule "' + t + '"; ignored.',
                    es:      'data-ozi-auth-disable: regla desconocida "' + t + '"; ignorada.'
                });
            }
        });
        return disabled;
    }


    // ─────────────────────────────────────────────
    // [2] MOTOR — o ozi-password-rules (3.x, #51 AT-c: um motor só)
    // ─────────────────────────────────────────────

    function _engine() {
        var m = window.OZI && window.OZI.modules && window.OZI.modules.passwordRules;
        if (m && typeof m.run === 'function') return m;
        _devWarn('no-rules', {
            'pt-BR': 'o ozi-password-rules não está carregado (dependência do ozi-auth): os formulários ficam sem as regras.',
            en:      'ozi-password-rules is not loaded (an ozi-auth dependency): the forms have no rules.',
            es:      'ozi-password-rules no está cargado (dependencia de ozi-auth): los formularios quedan sin las reglas.'
        });
        return null;
    }

    // resultado das regras pelo módulo; null sem o módulo (o form não é barrado)
    function _run(p, disabled) {
        var eng = _engine();
        if (!eng) return null;
        return eng.run({
            user:     p.user ? _val(p.user) : undefined,   // sem campo de usuário, sem regra de usuário
            userMin:  p.userMin,
            mail:     p.mail ? _val(p.mail) : undefined,   // [3.x camada 4] sem campo de e-mail, sem regra de e-mail
            password: _val(p.pass),
            confirm:  _val(p.confirm),
            passMin:  p.passMin,
            passMax:  p.passMax,
            disabled: Object.keys(disabled || {})
        });
    }


    // ─────────────────────────────────────────────
    // [3] REGRAS — textos via _t()
    // ─────────────────────────────────────────────

    // hasMail false: o form não tem campo de e-mail, e a regra dele não aparece (3.x camada 4)
    function _getPassRules(passMin, passMax, disabled, hasMail) {
        disabled = disabled || {};
        if (hasMail === false) {
            disabled = Object.keys(disabled).reduce(function (o, k) { o[k] = disabled[k]; return o; }, {});
            disabled.mailValid = true;
        }
        return [
            { key: 'mailValid',        text: _t('auth.mailRequired', 'Preencher email obrigatório') },
            { key: 'passLength',       text: _t('auth.passLength', '{min} até {max} caracteres', { min: passMin, max: passMax }), badge: true, passMin: passMin, passMax: passMax },
            { key: 'passLowercase',    text: _t('auth.lowercase', '1 letra minúscula') },
            { key: 'passUppercase',    text: _t('auth.uppercase', '1 letra maiúscula') },
            { key: 'passNumber',       text: _t('auth.number', '1 número') },
            { key: 'passSpecial',      text: _t('auth.special', '1 caractere especial') },
            { key: 'passNoSpace',      text: _t('auth.noSpace', 'Não pode conter espaços') },
            { key: 'passNoEmailParts', text: _t('auth.noEmailParts', 'Não pode conter partes do email') }
        ].filter(function (r) { return !disabled[r.key]; });
    }

    function _getConfirmRules(disabled) {
        disabled = disabled || {};
        return [{ key: 'passConfirm', text: _t('auth.confirm', 'Senha e confirmação devem ser iguais') }]
            .filter(function (r) { return !disabled[r.key]; });
    }

    // [3.x #51 AT-b] a regra de usuário aparece (na lista e num dropdown no campo): o botão não trava mais sem dizer por quê
    function _getUserRules(p, disabled) {
        disabled = disabled || {};
        if (!p.user || !(p.userMin > 0) || disabled.userValid) return [];
        return [{ key: 'userValid', text: _t('auth.userMin', 'Usuário: mínimo {min} caracteres', { min: p.userMin }) }];
    }

    // [3.x #51 AT-g] com a senha mantida, estes itens ficam neutros (nem cumpridos, nem faltando)
    var _KEPT_KEYS = _PASS_KEYS.concat(['passConfirm']);


    // ─────────────────────────────────────────────
    // [4] MODO
    // ─────────────────────────────────────────────

    function _getMode(form) {
        var submit = form.querySelector('[data-ozi-auth-submit]');
        // [3.x B13] só a senha atual (login): nenhuma regra de senha
        var login = !!form.querySelector(CURRENT_SEL) && !form.querySelector(PASS_SEL);
        if (!submit) return { submit: null, listId: '', list: false, dropdown: true, checkIcons: null, disabled: login ? _noRules({}) : {}, login: login };

        var listId      = _trim(submit.getAttribute('data-ozi-auth-list-id'));
        var hasDropdown = submit.matches('[data-ozi-auth-dropdown]');
        var checkRaw    = _trim(submit.getAttribute('data-ozi-auth-check'));
        var checkIcons  = null;
        var disabled    = _parseDisabled(submit.getAttribute('data-ozi-auth-disable'));

        if (checkRaw) {
            var parts = checkRaw.split(',').map(_trim).filter(Boolean);
            checkIcons = { invalid: parts[0] || '', valid: parts[1] || parts[0] || '' };
        }

        if (login) disabled = _noRules(disabled);
        return { submit: submit, listId: listId, list: !!listId && !login, dropdown: hasDropdown || !listId, checkIcons: checkIcons, disabled: disabled, login: login };
    }

    function _noRules(disabled) {
        var out = {};
        Object.keys(disabled).concat(_KEPT_KEYS).forEach(function (k) { out[k] = true; });
        return out;
    }


    // ─────────────────────────────────────────────
    // [5] TOGGLE SHOW/HIDE SENHA
    // ─────────────────────────────────────────────

    /* [3.x camada 3, autor 11/12] o botão vem sempre (data-ozi-auth-toggle="false" desliga), com o SVG próprio
       (olho, MDI) pelo OZI.helpers.icon; classes no -pass/-confirm trocam o SVG por <i class>. Entra no Tab, com
       aria-controls; o rótulo alterna "Mostrar senha"/"Ocultar senha". iconShow/iconHide null = SVG. */
    function _buildToggle(input, iconShow, iconHide) {
        if (_toggles.has(input)) return;
        if (String(input.getAttribute('type') || '').toLowerCase() !== 'password') return;

        var customClass = _trim(input.getAttribute('data-ozi-auth-class'));
        var btnClass    = customClass || 'ozi-auth-btn-toggle';

        _ensureGroup(input);

        var toggle = document.createElement('button');
        toggle.type = 'button';
        _classListOp(toggle, btnClass, 'add');
        _part(toggle, input, 'toggle');
        toggle.setAttribute('aria-label', _t('auth.showPassword', 'Mostrar senha'));
        _addAttr(input, 'id', _newId('ozi-auth-campo'));
        toggle.setAttribute('aria-controls', input.id);
        input.insertAdjacentElement('afterend', toggle);
        _keep(input.closest('form'), toggle);
        _toggles.set(input, { btn: toggle, iconShow: iconShow, iconHide: iconHide, svg: !iconShow });
        _paintToggle(input, false);

        toggle.addEventListener('click', function (e) {
            _setShown(input, input.getAttribute('type') === 'password');
            // pelo mouse o foco volta ao campo (como antes); pelo teclado (Enter/Espaço: detail 0) fica no botão
            if (e.detail !== 0) input.focus();
        });
    }

    // ícone do mostrar/ocultar: SVG (olho / olho cortado) ou as classes que o app deu
    function _paintToggle(input, shown) {
        var t = _toggles.get(input);
        if (!t) return;
        if (t.svg) {
            _icon(t.btn, shown ? 'eye-off' : 'eye', shown ? '◡' : '◉');
            return;
        }
        var ic = t.btn.querySelector('i');
        if (!ic) { ic = document.createElement('i'); t.btn.textContent = ''; t.btn.appendChild(ic); }
        ic.setAttribute('class', shown ? t.iconHide : t.iconShow);
        ic.setAttribute('aria-hidden', 'true');
    }

    // SVG do plugin pelo core (pacote svg/icons.json); sem o helper, o texto de reserva
    function _icon(el, name, fallback) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.icon === 'function') {
            h.icon(el, name, { plugin: 'auth', fallback: fallback }).then(function () {
                var svg = el.querySelector('svg');
                if (svg) { svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false'); }
            });
        } else {
            el.textContent = fallback;
        }
    }

    /* atributos que o auth põe nos campos do app (id, aria-*, autocomplete): só quando o app não pôs, e anotados
       para o destroy devolver o campo como estava */
    var _added = new WeakMap();   // campo -> { attrs: [nomes], describedby: [ids] }
    var _uid = 0;
    function _newId(prefix) { _uid++; return prefix + '-' + _uid; }
    function _note(el) {
        var n = _added.get(el);
        if (!n) { n = { attrs: [], describedby: [] }; _added.set(el, n); }
        return n;
    }
    function _addAttr(el, name, value) {
        if (!el || el.hasAttribute(name)) return;
        el.setAttribute(name, value);
        _note(el).attrs.push(name);
    }
    function _addDescribedBy(el, id) {
        if (!el || !id) return;
        var cur = _trim(el.getAttribute('aria-describedby')).split(/\s+/).filter(Boolean);
        if (cur.indexOf(id) > -1) return;
        cur.push(id);
        el.setAttribute('aria-describedby', cur.join(' '));
        _note(el).describedby.push(id);
    }
    function _restoreAdded(el) {
        var n = _added.get(el);
        if (!n) return;
        if (n.describedby.length) {
            var left = _trim(el.getAttribute('aria-describedby')).split(/\s+/).filter(function (t) {
                return t && n.describedby.indexOf(t) === -1;
            });
            if (left.length) el.setAttribute('aria-describedby', left.join(' '));
            else el.removeAttribute('aria-describedby');
        }
        n.attrs.forEach(function (a) { if (a !== 'id') el.removeAttribute(a); });   // o id fica: o aria-controls do botão aponta para ele
        _added.delete(el);
    }

    // [3.x camada 4] tudo o que o auth cria entra aqui, para a remontagem tirar depois do morph
    function _keep(form, node) {
        if (!form || !node) return node;
        var list = _made.get(form);
        if (!list) { list = []; _made.set(form, list); }
        list.push(node);
        return node;
    }

    // papel do campo no form (o morph troca o elemento; o papel acha o novo)
    // [3.x B13] a senha atual não segue as regras de criar senha
    var CURRENT_SEL = '[data-ozi-auth-pass][autocomplete~="current-password" i]';
    var PASS_SEL    = '[data-ozi-auth-pass]:not([autocomplete~="current-password" i])';
    var ROLE_SEL = { current: CURRENT_SEL, pass: PASS_SEL, confirm: '[data-ozi-auth-confirm]', user: '[data-ozi-auth-user]', mail: '[data-ozi-auth-mail]' };
    function _role(field) {
        for (var r in ROLE_SEL) if (field.matches(ROLE_SEL[r])) return r;
        return null;
    }

    // [3.x B13] class:parte: classes do app numa parte (data-ozi-auth-class-{parte})
    function _part(node, owner, part) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        return h && h._partClass ? h._partClass(node, owner, 'data-ozi-auth-class-' + part) : node;
    }

    // wrap: <div class="ozi-auth-input-group"> input </div> (o mostrar/ocultar e o gerar moram nele)
    function _ensureGroup(input) {
        var parent = input.parentElement;
        if (parent && parent.classList.contains('ozi-auth-input-group')) return parent;
        var group = document.createElement('div');
        group.className = 'ozi-auth-input-group';
        input.parentNode.insertBefore(group, input);
        group.appendChild(input);
        return _keep(input.closest('form'), group);
    }

    // mostra (texto) ou oculta (password) o campo, com o botão de mostrar/ocultar acompanhando
    function _setShown(input, shown) {
        input.setAttribute('type', shown ? 'text' : 'password');
        var form = input.closest('form'), role = _role(input);
        if (form && role) { var s = _shown.get(form) || {}; s[role] = shown; _shown.set(form, s); }
        var t = _toggles.get(input);
        if (!t) return;
        t.btn.setAttribute('aria-label', shown
            ? _t('auth.hidePassword', 'Ocultar senha')
            : _t('auth.showPassword', 'Mostrar senha'));
        _paintToggle(input, shown);
    }


    // ─────────────────────────────────────────────
    // [5b] GERAR SENHA — [3.x #51 AT-e] só o tipo "forte"; data-ozi-auth-generate no campo senha
    // ─────────────────────────────────────────────

    function _initGenerate(form, p) {
        var pass = p.pass;
        if (!pass || !p.genLength) return;

        // o navegador oferece guardar a senha nova (e não preenche com a salva); o app pode ter dito outra coisa.
        // Antes da trava do botão: o destroy devolve o atributo e um init novo o põe de volta.
        [pass, p.confirm].forEach(function (el) { _addAttr(el, 'autocomplete', 'new-password'); });

        if (_genReady.has(pass)) return;
        _genReady.add(pass);

        var group = _ensureGroup(pass);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ozi-auth-btn-generate';
        _part(btn, pass, 'generate');
        // [3.x camada 3] só o ícone (dado, MDI); o nome vai no aria-label e no title
        var label = _t('auth.generate', 'Gerar senha');
        btn.setAttribute('aria-label', label);
        btn.setAttribute('title', label);
        group.appendChild(btn);
        _keep(form, btn);
        _icon(btn, 'dice-multiple', '⚄');
        btn.addEventListener('click', function () {
            if (_generate(form, 'user')) pass.focus();
        });
    }

    /* gera, preenche a senha e a confirmação, mostra as duas e avisa (input/change nativos: o wire:model
       recebe). A senha nunca vai no evento nem no retorno (auditoria de 19/11: senha não vaza). */
    function _generate(form, source) {
        var eng = _engine();
        if (!eng || typeof eng.generate !== 'function') return false;
        var p = _authParams(form), mode = _getMode(form);
        if (!p.pass) return false;
        var pwd = eng.generate({
            mail:     _val(p.mail),
            passMin:  p.passMin,
            passMax:  p.passMax,
            length:   p.genLength || null,
            disabled: Object.keys(mode.disabled || {})
        });
        if (!pwd) return false;

        var fields = [p.pass];
        if (p.confirm && !mode.disabled.passConfirm) fields.push(p.confirm);
        fields.forEach(function (el) {
            el.value = pwd;
            _setShown(el, true);
        });
        fields.forEach(function (el) {
            el.dispatchEvent(new Event('input',  { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
        });
        var len = pwd.length;
        pwd = null;
        _emit(form, 'ozi:auth-generate', { access: !!_lastAccess.get(form), length: len }, source);
        return true;
    }

    function _initPasswordToggle(form) {
        Array.prototype.forEach.call(form.querySelectorAll('[data-ozi-auth-pass], [data-ozi-auth-confirm]'), function (input) {
            if (_toggleReady.has(input)) return;
            _toggleReady.add(input);

            // [3.x camada 3] sempre, menos com data-ozi-auth-toggle="false"
            if (!_toggleOn(input)) return;

            var icons = _trim(input.getAttribute('data-ozi-auth-pass') || input.getAttribute('data-ozi-auth-confirm'));
            var parts = icons ? icons.split(',').map(_trim).filter(Boolean) : [];
            // sem classes: o SVG próprio (null); com uma só, ela vale para os dois estados (como antes)
            _buildToggle(input, parts[0] || null, parts[1] || parts[0] || null);
        });
    }

    // data-ozi-auth-toggle (bool, padrão true no manifesto); components.auth.toggle = false desliga no site
    function _toggleOn(input) {
        var core = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (core && typeof core.config === 'function') ? core.config(input, 'auth') : null;
        if (c) return c.toggle !== false;
        return _trim(input.getAttribute('data-ozi-auth-toggle')).toLowerCase() !== 'false';
    }


    // ─────────────────────────────────────────────
    // [6] HELPERS DE RENDER
    // ─────────────────────────────────────────────

    // 4.1.1: DOM + textContent (era string HTML em innerHTML): o texto vem das traduções, e um
    // dicionário registrado pelo app com tags não pode virar elemento. Mesmo molde do dropdown.
    // [3.x camada 3] um molde para a lista e o dropdown. O ícone fica fora do leitor de tela (aria-hidden) e o estado
    // vai num texto oculto (.ozi-auth-sr: "cumprida"/"não cumprida"), pintado no _paintItem (AT-i).
    function _buildItemEl(rule, prefix, iconCls, textCls) {
        var item = document.createElement('div');
        item.className = prefix + ' ' + prefix + '--invalid';
        item.setAttribute('data-rule', rule.key);

        var icon = document.createElement('span');
        icon.className = iconCls;
        icon.setAttribute('aria-hidden', 'true');
        var ii = document.createElement('i');
        ii.className = 'ozi-auth-icon-invalid';
        icon.appendChild(ii);

        var text = document.createElement('span');
        text.className = textCls;
        text.appendChild(document.createTextNode(rule.text + (rule.badge ? ' ' : '')));
        if (rule.badge) {
            var badge = document.createElement('span');
            // [3.x camada 3, B18] a classe é do auth (.ozi-auth-count, parte "count"); a antiga segue junto na 3.x
            badge.className = 'ozi-auth-count ozi-badge-count';
            badge.textContent = '0/' + (rule.passMax || 14);
            text.appendChild(badge);
        }
        var sr = document.createElement('span');
        sr.className = 'ozi-auth-sr';
        text.appendChild(sr);

        item.appendChild(icon);
        item.appendChild(text);
        return item;
    }

    function _buildRuleItemEl(rule) {
        return _buildItemEl(rule, 'ozi-auth-list-item', 'ozi-auth-rule-icon', 'ozi-auth-rule-text');
    }

    function _buildDropdownItemEl(rule) {
        return _buildItemEl(rule, 'ozi-auth-dropdown-item', 'ozi-auth-dd-icon', 'ozi-auth-dd-text');
    }


    // ─────────────────────────────────────────────
    // [7] LIST
    // ─────────────────────────────────────────────

    function _ensureList(form, mode, p) {
        if (!mode.list || !mode.listId) return null;
        var container = document.getElementById(mode.listId);
        if (!container) return null;
        if (_listReady.has(container)) return container;
        _listReady.add(container);

        var passRules    = _getUserRules(p, mode.disabled).concat(_getPassRules(p.passMin, p.passMax, mode.disabled, !!p.mail));
        var confirmRules = _getConfirmRules(mode.disabled);

        function el(tag, cls, txt) {
            var n = document.createElement(tag);
            n.className = cls;
            if (txt !== undefined) n.textContent = txt;
            return n;
        }
        var box   = el('div', 'ozi-auth-alert ozi-auth-alert-box');
        var rules = el('div', 'ozi-auth-list-rules');
        passRules.concat(confirmRules).forEach(function (r) { rules.appendChild(_buildRuleItemEl(r)); });
        box.appendChild(el('div', 'ozi-auth-alert-title', _t('auth.rulesTitle', 'Regras da senha')));
        box.appendChild(rules);
        box.appendChild(el('div', 'ozi-auth-summary ozi-auth-summary--invalid',
            _t('auth.summaryInvalid', 'Preencha os critérios acima para continuar.')));

        container.textContent = '';
        container.appendChild(box);
        _keep(form, box);
        return container;
    }


    // ─────────────────────────────────────────────
    // [8] DROPDOWNS
    // ─────────────────────────────────────────────

    function _ensureDropdowns(form, mode, p) {
        if (!mode.dropdown) return;

        var pass    = p.pass;
        var confirm = p.confirm;
        var user    = p.user;
        var passMin = p.passMin, passMax = p.passMax;

        if (!window.__oziAuthDropdownOutsideBound) {
            window.__oziAuthDropdownOutsideBound = true;
            document.addEventListener('mousedown', function (e) {
                if (!(e.target && e.target.closest && e.target.closest('.ozi-auth-dropdown-wrap'))) {
                    Array.prototype.forEach.call(document.querySelectorAll('.ozi-auth-dropdown-menu'), function (m) {
                        m.style.display = 'none';
                    });
                }
            });
        }

        /* os ouvintes ficam no campo uma vez só e acham o dropdown na hora: depois do morph o campo pode ser o
           mesmo e o dropdown, um novo (camada 4) */
        function _bindDropdown(input) {
            if (_dropdownReady.has(input)) return;
            _dropdownReady.add(input);
            function open() {
                var dropdown = _dropdowns.get(input);
                if (!dropdown) return;
                clearTimeout(_ddBlur.get(input));
                Array.prototype.forEach.call(document.querySelectorAll('.ozi-auth-dropdown-menu'), function (m) {
                    if (m !== dropdown) m.style.display = 'none';
                });
                dropdown.style.display = 'block';
            }
            input.addEventListener('focus', open);
            input.addEventListener('click', open);
            input.addEventListener('blur', function () {
                var dropdown = _dropdowns.get(input);
                if (dropdown) _ddBlur.set(input, setTimeout(function () { dropdown.style.display = 'none'; }, 150));
            });
        }

        function _createDropdown(input, rules, extraClass) {
            var existing = _dropdowns.get(input);
            if (existing) return existing;

            var wrap = document.createElement('div');
            wrap.className = 'ozi-auth-dropdown-wrap';
            input.parentNode.insertBefore(wrap, input);
            wrap.appendChild(input);
            _keep(form, wrap);

            var dropdown = document.createElement('div');
            dropdown.className = 'ozi-auth-dropdown-menu ' + (extraClass || '');
            _part(dropdown, input, 'dropdown');
            dropdown.id = _newId('ozi-auth-regras');   // alvo do aria-describedby do campo (AT-i)
            rules.forEach(function (rule) { dropdown.appendChild(_part(_buildDropdownItemEl(rule), input, 'dropdown-item')); });
            dropdown.addEventListener('mousedown', function () { clearTimeout(_ddBlur.get(input)); });

            input.insertAdjacentElement('afterend', dropdown);
            _keep(form, dropdown);
            _dropdowns.set(input, dropdown);
            return dropdown;
        }

        if (pass) {
            _createDropdown(pass, _getPassRules(passMin, passMax, mode.disabled, !!p.mail), 'ozi-auth-dropdown-pass');
            _bindDropdown(pass);
        }

        if (confirm && !mode.disabled.passConfirm) {
            _createDropdown(confirm, _getConfirmRules(mode.disabled), 'ozi-auth-dropdown-confirm');
            _bindDropdown(confirm);
        }

        // [3.x #51 AT-b] no modo dropdown (o padrão sem lista), a regra de usuário ganha o dropdown dela
        var userRules = _getUserRules(p, mode.disabled);
        if (user && userRules.length) {
            _createDropdown(user, userRules, 'ozi-auth-dropdown-user');
            _bindDropdown(user);
        }
    }


    // ─────────────────────────────────────────────
    // [9] UPDATE UI
    // ─────────────────────────────────────────────

    // ok: true | false | null (neutro: senha mantida no modo perfil, AT-g)
    function _resolveRuleIcon(item, ok, checkIcons) {
        var icon = item.querySelector('.ozi-auth-rule-icon i, .ozi-auth-dd-icon i');
        if (!icon) return;
        if (checkIcons) icon.setAttribute('class', ok ? checkIcons.valid : checkIcons.invalid);
        else            icon.setAttribute('class', ok === null ? 'ozi-auth-icon-neutral' : (ok ? 'ozi-auth-icon-valid' : 'ozi-auth-icon-invalid'));
    }

    // estado de um item: true/false pelo resultado; null quando a senha está mantida (AT-g)
    function _itemState(key, result) {
        if (result.passKept && _KEPT_KEYS.indexOf(key) > -1) return null;
        return !!result[key];
    }

    // pinta um item da lista ou do dropdown (prefix: 'ozi-auth-list-item' | 'ozi-auth-dropdown-item')
    function _paintItem(item, prefix, result, checkIcons, passMax) {
        var key = String(item.getAttribute('data-rule') || '');
        var ok  = _itemState(key, result);
        item.classList.remove(prefix + '--valid', prefix + '--invalid', prefix + '--neutral');
        item.classList.add(prefix + (ok === null ? '--neutral' : (ok ? '--valid' : '--invalid')));
        _resolveRuleIcon(item, ok, checkIcons);
        if (key === 'passLength') _updateBadge(item, result.passLen, result.passMin, passMax);
        // [3.x camada 3, AT-i] o estado para o leitor de tela (o ícone e a cor não chegam lá)
        var sr = item.querySelector('.ozi-auth-sr');
        if (sr) sr.textContent = ' (' + (ok === null ? _t('auth.ruleKept', 'não exigida')
                                      : (ok ? _t('auth.ruleMet', 'cumprida') : _t('auth.ruleUnmet', 'não cumprida'))) + ')';
    }

    // 4.1.1: "faltam N" conta até o mínimo configurado (data-ozi-auth-pass-min / pluginConf.auth.passMin),
    // não até 8 fixo: com mínimo 12 e 9 caracteres, a regra ficava inválida sem dizer que faltavam 3.
    function _updateBadge(item, passLen, passMin, passMax) {
        var badge = item.querySelector('.ozi-auth-count');
        if (!badge) return;
        var len  = Math.min(passLen, passMax);
        var rest = Math.max(0, (passMin || 8) - passLen);
        if (passLen === 0) {
            badge.textContent = '0/' + passMax;
        } else if (passLen <= passMax) {
            badge.textContent = len + '/' + passMax + (rest > 0 ? ' · ' + _t('auth.remaining', 'faltam') + ' ' + rest : '');
        } else {
            badge.textContent = passLen + '/' + passMax + ' · ' + _t('auth.exceeded', 'excedido');
        }
    }

    function _updateList(form, result, mode, passMax) {
        if (!mode.list || !mode.listId) return;
        var container = document.getElementById(mode.listId);
        if (!container) return;

        Array.prototype.forEach.call(container.querySelectorAll('[data-rule]'), function (item) {
            _paintItem(item, 'ozi-auth-list-item', result, mode.checkIcons, passMax);
        });

        var summary = container.querySelector('.ozi-auth-summary');
        if (summary) {
            summary.classList.remove('ozi-auth-summary--valid', 'ozi-auth-summary--invalid');
            summary.classList.add(result.access ? 'ozi-auth-summary--valid' : 'ozi-auth-summary--invalid');
            summary.textContent = !result.access
                ? _t('auth.summaryInvalid', 'Preencha os critérios acima para continuar.')
                : (result.passKept
                    ? _t('auth.summaryKept',  'Deixe em branco para manter a senha atual.')
                    : _t('auth.summaryValid', 'Senha pronta para salvar.'));
        }
    }

    function _updateDropdown(dropdown, result, checkIcons, passMax) {
        if (!dropdown) return;
        Array.prototype.forEach.call(dropdown.querySelectorAll('[data-rule]'), function (item) {
            _paintItem(item, 'ozi-auth-dropdown-item', result, checkIcons, passMax);
        });
    }

    function _updateDropdowns(form, result, mode, passMax) {
        if (!mode.dropdown) return;
        [PASS_SEL, '[data-ozi-auth-confirm]', '[data-ozi-auth-user]'].forEach(function (sel) {
            var input = form.querySelector(sel);
            _updateDropdown(input && _dropdowns.get(input), result, mode.checkIcons, passMax);
        });
    }

    // [3.x #51 AT-f] barra do medidor (só com data-ozi-auth-meter no campo senha); o visual fino é da camada 3
    var _STRENGTH_TEXT = {
        weak:   ['auth.strengthWeak',   'Fraca'],
        medium: ['auth.strengthMedium', 'Média'],
        strong: ['auth.strengthStrong', 'Forte']
    };

    function _ensureMeter(form, pass) {
        if (!pass || !pass.hasAttribute('data-ozi-auth-meter') || _meters.has(pass)) return;
        // depois do que embrulha o campo (grupo do mostrar/gerar e o dropdown)
        var outer = _outerOf(pass, form);
        var meter = document.createElement('div');
        meter.className = 'ozi-auth-meter';
        _part(meter, pass, 'meter');
        meter.setAttribute('data-strength', '');
        var bar = document.createElement('div');
        bar.className = 'ozi-auth-meter-bar';
        bar.setAttribute('aria-hidden', 'true');   // o nível chega ao leitor de tela pela região do resumo (AT-i)
        var text = document.createElement('span');
        text.className = 'ozi-auth-meter-text';
        meter.appendChild(bar);
        meter.appendChild(text);
        outer.insertAdjacentElement('afterend', meter);
        _keep(form, meter);
        _meters.set(pass, meter);
    }

    // ─── [3.x camada 3] Caps Lock (AT-h) e leitor de tela (AT-i) ───

    // o que embrulha o campo (grupo do mostrar/gerar e o dropdown): o que vem "logo abaixo" entra depois dele
    function _outerOf(field, form) {
        var outer = field;
        while (outer.parentElement && outer.parentElement !== form &&
               (outer.parentElement.classList.contains('ozi-auth-input-group') ||
                outer.parentElement.classList.contains('ozi-auth-dropdown-wrap'))) {
            outer = outer.parentElement;
        }
        return outer;
    }

    var _caps = new WeakMap();   // campo senha/confirmação -> aviso de Caps Lock

    // AT-h: sempre (sem atributo); a região existe desde o init (aria-live só anuncia mudança em região que já estava lá)
    function _ensureCaps(form, field) {
        if (!field || _caps.has(field)) return;
        var caps = document.createElement('div');
        caps.className = 'ozi-auth-caps';
        _part(caps, field, 'caps');
        caps.setAttribute('aria-live', 'polite');
        _outerOf(field, form).insertAdjacentElement('afterend', caps);
        _keep(form, caps);
        _caps.set(field, caps);
    }

    function _setCaps(field, on) {
        var caps = _caps.get(field);
        if (!caps) return;
        var text = on ? _t('auth.capsLock', 'Caps Lock ativado') : '';
        if (caps.textContent !== text) caps.textContent = text;
    }

    function _onKeyCaps(e) {
        var field = (e.target && e.target.closest) ? e.target.closest('[data-ozi-auth-pass], [data-ozi-auth-confirm]') : null;
        if (!field || !_caps.has(field) || typeof e.getModifierState !== 'function') return;
        _setCaps(field, e.getModifierState('CapsLock'));
    }

    function _onBlurCaps(e) {
        var field = (e.target && e.target.closest) ? e.target.closest('[data-ozi-auth-pass], [data-ozi-auth-confirm]') : null;
        if (field) _setCaps(field, false);
    }

    // AT-i: cada campo descreve-se pela lista (ou pelo dropdown dele)
    function _wireDescribedBy(form, mode, p) {
        var listEl = mode.list ? document.getElementById(mode.listId) : null;
        [p.pass, p.confirm, p.user].forEach(function (field) {
            if (!field) return;
            var target = listEl || _dropdowns.get(field);
            if (!target) return;
            if (!target.id) target.id = _newId('ozi-auth-regras');
            _addDescribedBy(field, target.id);
        });
    }

    var _live      = new WeakMap();   // <form> -> região oculta do resumo
    var _liveTimer = new WeakMap();   // <form> -> timer da pausa
    var LIVE_PAUSE = 1000;            // autor 11/12: fala depois de 1 s sem digitar, nunca a cada tecla

    function _ensureLive(form) {
        if (_live.has(form)) return _live.get(form);
        var live = document.createElement('div');
        live.className = 'ozi-auth-sr ozi-auth-live';
        live.setAttribute('aria-live', 'polite');
        live.setAttribute('aria-atomic', 'true');
        form.appendChild(live);
        _keep(form, live);
        _live.set(form, live);
        return live;
    }

    // "Faltam 2 regras." / "Falta 1 regra." / "Todas as regras cumpridas." (+ "Senha forte.")
    function _liveText(p, mode, result) {
        var keys = _getUserRules(p, mode.disabled)
            .concat(_getPassRules(p.passMin, p.passMax, mode.disabled, !!p.mail), _getConfirmRules(mode.disabled))
            .map(function (r) { return r.key; });
        var missing = keys.filter(function (k) { return _itemState(k, result) === false; }).length;
        var text = missing > 1 ? _t('auth.srMissing', 'Faltam {n} regras.', { n: missing })
                 : missing === 1 ? _t('auth.srMissingOne', 'Falta 1 regra.')
                 : (result.passKept ? _t('auth.srKept', 'Senha atual mantida.') : _t('auth.srAllMet', 'Todas as regras cumpridas.'));
        var lv = { weak: ['auth.srWeak', 'Senha fraca.'], medium: ['auth.srMedium', 'Senha média.'], strong: ['auth.srStrong', 'Senha forte.'] }[result.strength];
        if (lv && _meters.has(p.pass)) text += ' ' + _t(lv[0], lv[1]);   // o nível só com o medidor ligado
        return text;
    }

    function _announce(form, p, mode, result, source) {
        if (source !== 'user' || mode.login) return;   // init e API não falam; no login não há regra para resumir
        var live = _ensureLive(form);
        var text = _liveText(p, mode, result);
        clearTimeout(_liveTimer.get(form));
        _liveTimer.set(form, setTimeout(function () { live.textContent = text; }, LIVE_PAUSE));
    }

    function _updateMeter(pass, strength) {
        var meter = pass && _meters.get(pass);
        if (!meter) return;
        meter.setAttribute('data-strength', strength || '');
        var text = meter.querySelector('.ozi-auth-meter-text');
        if (text) text.textContent = strength ? _t(_STRENGTH_TEXT[strength][0], _STRENGTH_TEXT[strength][1]) : '';
    }

    function _updateFieldState(field, valid, emptyOk) {
        if (!field) return;
        var val        = String(field.value || '').trim();
        var clsValid   = _classMap('valid',   'ozi-valid');
        var clsInvalid = _classMap('invalid', 'ozi-invalid');
        _classListOp(field, clsValid, 'remove');
        _classListOp(field, clsInvalid, 'remove');
        if (val === '' && emptyOk !== false) return;
        _classListOp(field, valid ? clsValid : clsInvalid, 'add');
    }

    function _updateConfirmState(confirm, result) {
        if (!confirm) return;
        var confirmVal = String(confirm.value || '');
        var clsValid   = _classMap('valid',   'ozi-valid');
        var clsInvalid = _classMap('invalid', 'ozi-invalid');
        _classListOp(confirm, clsValid, 'remove');
        _classListOp(confirm, clsInvalid, 'remove');
        if (confirmVal === '') return;
        _classListOp(confirm, result.passConfirm ? clsValid : clsInvalid, 'add');
    }

    function _updateButton(form, result, mode) {
        if (!mode.submit) return;
        var submit = mode.submit;

        submit.disabled = !result.access;
        submit.classList.toggle('ozi-auth-submit--disabled', !result.access);
        submit.classList.toggle('ozi-auth-submit--ready', !!result.access);

        if (mode.checkIcons) {
            var icon = submit.querySelector('.ozi-auth-btn-check-icon');
            if (!icon) {
                icon = document.createElement('i');
                icon.className = 'ozi-auth-btn-check-icon';
                submit.insertBefore(icon, submit.firstChild);
            }
            icon.setAttribute('class', 'ozi-auth-btn-check-icon ' + (result.access ? mode.checkIcons.valid : mode.checkIcons.invalid));
        }
    }


    // ─────────────────────────────────────────────
    // [10] EMIT — contrato v2, sem dual-dispatch
    // ─────────────────────────────────────────────

    function _emit(form, name, extra, source) {
        extra = extra || {};
        var access = extra.access;
        if (access === undefined && extra.result) access = !!extra.result.access;

        var detail = {
            component: 'ozi-auth',
            name:      form.getAttribute('name') || form.id || null,
            value:     (access === undefined || access === null) ? null : !!access,
            source:    source || 'user'
        };
        if (extra.result !== undefined) detail.result = extra.result;
        if (extra.access !== undefined) detail.access = extra.access;
        if (extra.submit !== undefined) detail.submit = extra.submit;   // ozi:auth-broken (AT-d)
        if (extra.length !== undefined) detail.length = extra.length;   // ozi:auth-generate (AT-e)

        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(form, name, detail);
        } else if (typeof CustomEvent === 'function') {
            form.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail }));
        }
    }


    // ─────────────────────────────────────────────
    // [11] AVALIACAO DO FORM
    // ─────────────────────────────────────────────

    /* [3.x] padrão de um atributo pela fatia do manifesto (sem o core de atributos, só por segurança) */
    // chave da configuração → nome do atributo (escrito inteiro: o build-manifest confere a deriva)
    var ATTR = { 'pass-min': 'data-ozi-auth-pass-min', 'pass-max': 'data-ozi-auth-pass-max', 'user-min': 'data-ozi-auth-user-min' };

    function _default(key) {
        var name = ATTR[key], list = (MANIFEST && MANIFEST.attributes) || [];
        for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i]['default'];
        return null;
    }

    /* [4.2.0] os parametros da avaliacao, num lugar so: o _evaluateForm e o gancho do OZI.inspect
       (que precisa dizer DE ONDE veio cada numero, sem repetir a conta). `from` por parametro:
       'attribute' | 'pluginConf' | 'default'.
       [3.x] pela configuração do core (OZI.attrs.config: atributo → components.auth[chave] → padrão do manifesto).
       Os nomes da 2.x (`-user-caracter`; `pluginConf.auth.passMin/passMax/userCaracter`) avisam e valem
       quando o nome novo não foi dado. */
    function _authParams(form) {
        var mail    = form.querySelector('[data-ozi-auth-mail]');
        var pass    = form.querySelector(PASS_SEL);
        var confirm = form.querySelector('[data-ozi-auth-confirm]');
        var user    = form.querySelector('[data-ozi-auth-user]');
        var pc   = (window.OZI && window.OZI.conf && window.OZI.conf.pluginConf && window.OZI.conf.pluginConf.auth) || {};
        var core = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var from = {}, path = {};

        function num(el, key, oldAttr, oldConf) {
            var c = (core && typeof core.config === 'function') ? core.config(el || form, 'auth', true) : null;
            var v = c ? c.values[key] : _default(key);
            var o = c ? c.origin[key] : 'default';
            if (el && oldAttr && el.hasAttribute(oldAttr)) {
                _renamed(oldAttr, ATTR[key]);
                var na = parseInt(el.getAttribute(oldAttr), 10);
                if (o !== 'attribute' && !isNaN(na) && na >= 0) { v = na; o = 'attribute'; }
            }
            if (o === 'default' && pc[oldConf] !== undefined && pc[oldConf] !== null && pc[oldConf] !== '') {
                _renamed('pluginConf.auth.' + oldConf, "components.auth['" + key + "']");
                var nc = parseInt(pc[oldConf], 10);
                if (!isNaN(nc)) { v = nc; o = 'pluginConf'; path[key] = 'auth.' + oldConf; }
            }
            from[key] = o;
            if (o === 'pluginConf' && !path[key]) path[key] = 'auth.' + key;
            return v;
        }

        var passMin = num(pass, 'pass-min', null, 'passMin');
        var passMax = num(pass, 'pass-max', null, 'passMax');
        // [4.1.2] sem campo de usuario nao ha regra de usuario
        var userMin = user ? num(user, 'user-min', 'data-ozi-auth-user-caracter', 'userCaracter') : 0;
        if (!user) from['user-min'] = 'default';

        // [3.x #51 AT-e] gerar liga pela presença no campo senha; o valor é o tamanho (sem valor: 16, ou o do oziConf)
        var genLength = 0;
        if (pass && pass.hasAttribute('data-ozi-auth-generate')) {
            var cg = (core && typeof core.config === 'function') ? core.config(pass, 'auth') : null;
            genLength = (cg && cg.generate) || 16;
        }

        return { mail: mail, pass: pass, confirm: confirm, user: user,
                 passMin: passMin, passMax: passMax, userMin: userMin, from: from, path: path,
                 genLength: genLength,
                 optional: !!(pass && pass.hasAttribute('data-ozi-auth-optional')) };
    }

    function _evaluateForm(form, source, quiet) {
        var mode     = _getMode(form);
        var disabled = mode.disabled || {};

        var p       = _authParams(form);
        var mail    = p.mail, pass = p.pass, confirm = p.confirm;
        var passMin = p.passMin, passMax = p.passMax;

        // [3.x #51 AT-g] modo perfil: senha e confirmação vazias = manter a atual; as regras delas não barram
        var kept = p.optional && _val(pass) === '' && _val(confirm) === '';
        var runDisabled = disabled;
        if (kept) {
            runDisabled = {};
            Object.keys(disabled).forEach(function (k) { runDisabled[k] = true; });
            _KEPT_KEYS.forEach(function (k) { runDisabled[k] = true; });
        }

        var result = _run(p, runDisabled);
        if (!result) return null;

        result.passLen  = _val(pass).length;
        result.passMin  = passMin;
        result.passKept = kept;

        _updateFieldState(mail, result.mailValid, _val(pass) === '');
        _updateFieldState(pass, _PASS_KEYS.every(function (k) {
            return disabled[k] ? true : result[k];
        }), true);
        if (!disabled.passConfirm) _updateConfirmState(confirm, result);
        if (_getUserRules(p, disabled).length) _updateFieldState(p.user, result.userValid, true);   // AT-b
        _updateButton(form, result, mode);
        _updateList(form, result, mode, passMax);
        _updateDropdowns(form, result, mode, passMax);
        _updateMeter(pass, result.strength);
        if (!quiet) _announce(form, p, mode, result, source);   // AT-i: resumo curto depois da pausa

        // [3.x #51 AT-d] ready só na virada inválido → válido (e no init, se já nasce válido); broken na
        // virada contrária. O envio barrado também emite broken (submit: true, no _onSubmit).
        var prev = _lastAccess.get(form);
        _lastAccess.set(form, !!result.access);

        _emit(form, 'ozi:auth-change', { result: result, access: result.access }, source);
        if (result.access && prev !== true) {
            _emit(form, 'ozi:auth-ready', { result: result, access: true }, source);
        } else if (!result.access && prev === true) {
            _emit(form, 'ozi:auth-broken', { result: result, access: false, submit: false }, source);
        }

        return result;
    }


    // ─────────────────────────────────────────────
    // [12] DELEGACAO NATIVA — singleton no document
    // ─────────────────────────────────────────────

    function _onFieldEvent(e) {
        var field = (e.target && e.target.closest) ? e.target.closest(FIELD_SEL) : null;
        if (!field) return;
        var form = field.closest('form');
        if (!form || !_inited.has(form)) return;
        _evaluateForm(form, 'user', field.matches(CURRENT_SEL));   // a senha atual não muda as regras: sem resumo falado
    }

    // [3.x 2026-12-28] envio barrado: o foco vai ao 1º campo do form com regra faltando (na senha, abre as regras)
    function _focusFirstBroken(form, result) {
        var disabled = _getMode(form).disabled || {};
        var p = _authParams(form);
        var fails = function (k) { return !disabled[k] && result[k] === false; };
        var broken = [];
        if (p.mail && fails('mailValid')) broken.push(p.mail);
        if (p.user && fails('userValid')) broken.push(p.user);
        if (p.pass && _PASS_KEYS.some(fails)) broken.push(p.pass);
        if (p.confirm && fails('passConfirm')) broken.push(p.confirm);
        broken.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
        if (broken[0]) broken[0].focus();
    }

    function _onSubmit(e) {
        var form = e.target;
        if (!form || form.nodeName !== 'FORM' || !_inited.has(form)) return;
        var result = _evaluateForm(form, 'user');
        if (result && !result.access) {
            // já impedido por outro (Livewire, ozi-validate, o app): quem impediu cuida do foco
            var mine = !e.defaultPrevented;
            e.preventDefault();
            if (mine) _focusFirstBroken(form, result);
            _emit(form, 'ozi:auth-broken', { result: result, access: false, submit: true }, 'user');
        }
    }

    // [3.x camada 4] o campo do auth com foco e o cursor: o morph troca o campo, e a remontagem devolve os dois
    function _authFieldOf(target) {
        var field = (target && target.closest) ? target.closest(FIELD_SEL) : null;
        var form = field && field.closest('form');
        return form && _inited.has(form) ? { field: field, form: form } : null;
    }
    function _onCaret(e) {
        var x = _authFieldOf(e.target);
        if (!x || document.activeElement !== x.field) return;
        var start = null, end = null;
        try { start = x.field.selectionStart; end = x.field.selectionEnd; } catch (err) { /* e-mail não tem cursor */ }
        _focus.set(x.form, { role: _role(x.field), start: start, end: end });
    }
    function _onLeave(e) {
        var x = _authFieldOf(e.target);
        if (!x) return;
        // saiu de verdade (o campo segue na página): esquece; tirado pelo morph: guarda para a remontagem
        setTimeout(function () {
            if (x.field.isConnected && document.activeElement !== x.field) {
                var r = _focus.get(x.form);
                if (r && r.role === _role(x.field)) _focus.delete(x.form);
            }
        }, 0);
    }

    function _bindDocOnce() {
        if (_docBound) return;
        _docBound = true;
        document.addEventListener('focusin', _onCaret);
        document.addEventListener('input', _onCaret);
        document.addEventListener('keyup', _onCaret);
        document.addEventListener('mouseup', _onCaret);
        document.addEventListener('focusout', _onLeave);
        // 'focusout' (borbulha) no lugar do 'blur' delegado da v1
        document.addEventListener('input', _onFieldEvent);
        document.addEventListener('change', _onFieldEvent);
        document.addEventListener('focusout', _onFieldEvent);
        // [3.x camada 3, AT-h] Caps Lock: o estado vem em todo evento de tecla; sair do campo apaga o aviso
        document.addEventListener('keydown', _onKeyCaps);
        document.addEventListener('keyup', _onKeyCaps);
        document.addEventListener('focusout', _onBlurCaps);
        document.addEventListener('submit', _onSubmit);
    }


    // ─────────────────────────────────────────────
    // [13] INIT / DESTROY NO ESCOPO
    // ─────────────────────────────────────────────

    function _initForm(form) {
        var hasAuth = form.querySelector('[data-ozi-auth-mail], [data-ozi-auth-pass], [data-ozi-auth-confirm]');
        if (!hasAuth) return;
        if (_inited.has(form)) {
            if (_lostParts(form)) _remount(form);   // [3.x camada 4] o morph do Livewire passou por aqui
            return;
        }
        _inited.add(form);

        _build(form);

        _emit(form, 'ozi:init', { result: null, access: null }, 'api');
        _evaluateForm(form, 'api');
    }

    // monta o que o auth põe no form (init e remontagem)
    function _build(form) {
        var mode    = _getMode(form);
        var p       = _authParams(form);

        _initPasswordToggle(form);
        _initGenerate(form, p);              // antes dos dropdowns: o botão vai no grupo do campo
        _ensureList(form, mode, p);
        _ensureDropdowns(form, mode, p);
        _ensureMeter(form, p.pass);
        _ensureCaps(form, p.pass);           // depois do medidor: o aviso fica logo abaixo do campo
        if (!mode.disabled.passConfirm) _ensureCaps(form, p.confirm);
        Array.prototype.forEach.call(form.querySelectorAll(CURRENT_SEL), function (f) { _ensureCaps(form, f); });
        _wireDescribedBy(form, mode, p);
        _ensureLive(form);
        Array.prototype.forEach.call(form.querySelectorAll(FIELD_SEL), function (f) { _built.add(f); });
    }

    /* [3.x camada 4, autor 11/12] depois de uma resposta do Livewire, o morph deixa o form como o servidor
       mandou: sem o que o auth montou (grupo, botões, lista, dropdowns, medidor, avisos, ARIA), com campos novos
       e o botão de envio liberado. O core avisa (OZI.hooks.afterRender, no commit) e o init cai aqui. Sinal: a
       região falada (filha do form, que o servidor não tem) sumiu, ou há campo que não passou pela montagem. */
    function _lostParts(form) {
        var live = _live.get(form);
        if (!live || !form.contains(live)) return true;
        return Array.prototype.some.call(form.querySelectorAll(FIELD_SEL), function (f) { return !_built.has(f); });
    }

    // tira o que sobrou do que o auth criou (do fim para o começo: o dropdown sai de dentro do grupo antes dele)
    function _teardown(form) {
        var list = _made.get(form) || [];
        for (var i = list.length - 1; i >= 0; i--) {
            var n = list[i];
            if (!n.parentNode) continue;
            if (n.classList.contains('ozi-auth-input-group') || n.classList.contains('ozi-auth-dropdown-wrap')) {
                // devolve ao lugar o que não é do auth (o campo) e tira o embrulho
                Array.prototype.slice.call(n.childNodes).forEach(function (c) {
                    if (list.indexOf(c) === -1) n.parentNode.insertBefore(c, n);
                });
            }
            n.parentNode.removeChild(n);
        }
        _made.delete(form);
        Array.prototype.forEach.call(form.querySelectorAll(FIELD_SEL), function (f) {
            _restoreAdded(f);
            _toggleReady.delete(f); _toggles.delete(f); _genReady.delete(f);
            _meters.delete(f); _caps.delete(f); _dropdowns.delete(f);   // os ouvintes do dropdown ficam (_dropdownReady)
        });
        var mode = _getMode(form);
        var container = mode.listId ? document.getElementById(mode.listId) : null;
        if (container) _listReady.delete(container);
        clearTimeout(_liveTimer.get(form));
        _live.delete(form);
    }

    /* remonta em silêncio: sem ozi:init/ozi:destroy, e o _lastAccess fica (ready/broken só numa virada de
       verdade). Volta o mostrar/ocultar e o foco com o cursor; reavaliar trava o botão de novo. */
    function _remount(form) {
        var shown = _shown.get(form) || {};
        _teardown(form);
        _build(form);
        var p = _authParams(form);
        if (shown.pass && p.pass) _setShown(p.pass, true);
        if (shown.confirm && p.confirm) _setShown(p.confirm, true);
        var cur = shown.current && form.querySelector(CURRENT_SEL);
        if (cur) _setShown(cur, true);
        var r = _focus.get(form), a = document.activeElement;
        if (r && (!a || a === document.body || !a.isConnected)) {
            var field = form.querySelector(ROLE_SEL[r.role]);
            if (field) {
                field.focus({ preventScroll: true });
                if (r.start !== null) { try { field.setSelectionRange(r.start, r.end); } catch (err) { /* sem cursor */ } }
            }
        }
        _evaluateForm(form, 'api');
    }

    function _collectForms(root) {
        var scope = (root && root.querySelectorAll) ? root : document;
        var forms = Array.prototype.slice.call(scope.querySelectorAll('form'));
        if (root && root.nodeType === 1 && root.matches && root.matches('form') && forms.indexOf(root) === -1) {
            forms.push(root); // addBack — root pode ser o proprio form
        }
        return forms;
    }

    function _initScope(root) {
        _bindDocOnce();
        _collectForms(root).forEach(_initForm);
    }

    function _destroyScope(root) {
        _collectForms(root).forEach(function (form) {
            if (!_inited.has(form)) return;
            _inited.delete(form);
            _lastAccess.delete(form);   // um init novo conta a virada do zero (AT-d)
            _shown.delete(form);
            _focus.delete(form);
            // [3.x camada 3] os atributos que o auth pôs nos campos voltam como o app deixou; sem fala pendente
            Array.prototype.forEach.call(form.querySelectorAll(FIELD_SEL), function (f) { _restoreAdded(f); _setCaps(f, false); });
            clearTimeout(_liveTimer.get(form));
            var live = _live.get(form);
            if (live) live.textContent = '';
            // [4.1.2] o botao fica como estava antes do init (desabilitado, o form nao enviava mais)
            var submit = form.querySelector('[data-ozi-auth-submit]');
            if (submit) {
                submit.disabled = false;
                submit.classList.remove('ozi-auth-submit--disabled', 'ozi-auth-submit--ready');
            }
            _emit(form, 'ozi:destroy', { result: null, access: null }, 'api');
        });
    }


    // ─────────────────────────────────────────────
    // [14] API PUBLICA — OZI.components.auth
    // ─────────────────────────────────────────────

    var authAPI = {
        /* [3.x camada 4] escopo pedido e não achado = nada (antes caía na página inteira: destroy('x') desligava
           todos os forms) */
        init: function (root) {
            var el = _toEl(root);
            if (root && !el) return;
            _initScope(el || document);
        },
        evaluate: function (formEl) {
            var el = _toEl(formEl);
            if (!el) return;
            var form = el.nodeName === 'FORM' ? el : (el.closest ? el.closest('form') : null);
            return form ? (_evaluateForm(form, 'api') || undefined) : undefined;
        },
        destroy: function (root) {
            var el = _toEl(root);
            if (root && !el) return;
            _destroyScope(el || document);
        },
        /* [3.x #51 AT-e] gera a senha do form (o mesmo do botão, sem precisar do atributo): preenche a senha e a
           confirmação, mostra as duas e emite ozi:auth-generate com source 'api'. Devolve true/false, nunca a senha. */
        generate: function (formEl) {
            var el = _toEl(formEl);
            if (!el) return false;
            var form = el.nodeName === 'FORM' ? el : (el.closest ? el.closest('form') : null);
            return !!(form && _inited.has(form) && _generate(form, 'api'));
        },
        /* [4.2.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura. A unidade do
           componente é o <form>; os atributos ficam nos campos. ⚠️ Nunca devolve valor de campo nem
           o tamanho da senha (auditoria de 2026-11-19: a senha não vaza em DOM/log/evento): só quais
           regras passam e se o acesso está liberado. */
        inspect: function (el) {
            var form = el && el.nodeName === 'FORM' ? el : (el && el.closest ? el.closest('form') : null);
            if (!form) return { mounted: false };
            var p = _authParams(form), mode = _getMode(form);
            var r = _run(p, mode.disabled) || {};
            var rules = {};
            Object.keys(r).forEach(function (k) { if (typeof r[k] === 'boolean') rules[k] = r[k]; });
            var cfg = {}, map = { 'pass-min': 'passMin', 'pass-max': 'passMax', 'user-min': 'userMin' };
            Object.keys(map).forEach(function (k) {
                var e = { value: p[map[k]], from: p.from[k] };
                if (p.from[k] === 'pluginConf') e.path = p.path[k];
                cfg[k] = e;
            });
            return {
                mounted: _inited.has(form),
                state: { fields: { mail: !!p.mail, current: !!form.querySelector(CURRENT_SEL), pass: !!p.pass, confirm: !!p.confirm, user: !!p.user },
                         rules: rules, submit: !!mode.submit, list: !!mode.list, dropdown: !!mode.dropdown,
                         // [3.x] o que o campo senha ligou; o medidor não entra (diria algo do tamanho da senha)
                         generate: !!p.genLength, meter: !!(p.pass && p.pass.hasAttribute('data-ozi-auth-meter')),
                         optional: !!p.optional },
                config: cfg
            };
        },
        /* campo do auth -> o <form> dele */
        inspectRoot: function (el) {
            if (!el || !el.closest) return null;
            if (!el.closest('[data-ozi-auth-mail], [data-ozi-auth-pass], [data-ozi-auth-confirm], [data-ozi-auth-user], [data-ozi-auth-submit]') &&
                !(el.nodeName === 'FORM' && _inited.has(el))) return null;
            return el.nodeName === 'FORM' ? el : el.closest('form');
        }
    };


    // ─────────────────────────────────────────────
    // [15] COMPAT ZLD — zldConf.zldHooks.afterRender
    // ─────────────────────────────────────────────

    function _bindZldCompat() {
        /* 3.x (#35): saiu a compat com o zldConf.zldHooks. O HTML que o ozi-load injeta já passa
           pelo OZI.hooks.afterRender (com replay no core), onde este plugin está registrado. */
    }


    // ─────────────────────────────────────────────
    // [16] EXPOSICAO + BOOT
    // ─────────────────────────────────────────────

    // [3.x] atribuído já no carregamento; o _boot repete por segurança
    if (window.OZI && window.OZI.components) window.OZI.components.auth = authAPI;

    // [3.x B37] apelidos com aviso (uma vez, só em desenvolvimento); saem na 4.0
    (function () {
        var h = _helpers();
        function alias(prop, novo, get) {
            if (h && typeof h._aliasProp === 'function') h._aliasProp(window, prop, 'window.' + prop, novo, get, 'auth');
            else if (!Object.prototype.hasOwnProperty.call(window, prop)) {
                Object.defineProperty(window, prop, { get: get, enumerable: false, configurable: true });
            }
        }
        var init = function (scope) { authAPI.init(scope); };
        alias('OziAuth', 'OZI.components.auth', function () { return authAPI; });
        alias('oziAuth', 'OZI.modules.passwordRules.run', function () {
            return function (data) { var e = _engine(); return e ? e.run(data) : null; };
        });
        alias('oziAuthInit', 'OZI.components.auth.init', function () { return init; });
        alias('oziAuthInitFetched', 'OZI.components.auth.init', function () { return init; });
    })();

    function _boot() {
        _initScope(document);

        var OZI = window.OZI;
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.auth = authAPI;
        }

        if (OZI && OZI.hooks && OZI.hooks.afterRender &&
            typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:auth', function (root) {
                authAPI.init(root);
            });
        }

        _bindZldCompat();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
