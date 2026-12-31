/**

 *  ------------------------------------------
 *  ozi-conf
 *  ------------------------------------------
 *  Ver: 3.2.1
 *  2026-11-30
 *
 *  3.x (2026-12-08, versão = a do pacote, #57):
 *    - forma da configuração por plugin decidida na #41 (B27) e na #45: oziConf({ components: { select: {…} },
 *      modules: { load: {…} }, behaviors: { toggle: {…} } }) vai para o mesmo pluginConf[nome] de sempre
 *      (pluginConf continua aceito). Chave = nome do atributo ou da opção.
 *    - ozi-loaddata → ozi-load (#35 L14): entradas 'load' e 'load-collector' (o collector pelo deps, L13);
 *      'loaddata' na lista de plugins vira apelido de 'load', com aviso. Os padrões do módulo moram no
 *      próprio ozi-load.js (saiu o pluginConf.loaddata daqui).
 *    - (2026-12-10, porte do ozi-select) saiu o pluginConf.select (imageDimension: '24px', autoObserve): o
 *      padrão mora no manifesto do select; `pluginConf.select.imageDimension` do app avisa e vale.
 *    - (2026-12-10, camada 3 do select) saiu a entrada 'select-plugin' (a ficha): o controle de formulário é
 *      genérico no core (OZI.integrations.control) e o adapter Livewire liga o resto.
 *    - (2026-12-11, porte do ozi-autocomplete) saiu o pluginConf.autocomplete (autoObserve, nunca lido): os
 *      padrões moram no manifesto do autocomplete.
 *    - (2026-12-11, camada 3 do autocomplete) saiu a entrada 'autocomplete-plugin' (a ficha), como a do select.
 *    - (2026-12-11, camada 3 do audio) saiu a entrada 'audio-plugin' (a ficha), como a do select e a do autocomplete.
 *    - (2026-12-12, camada 1 do editor, #52) saiu a entrada 'editor-plugin' (a ficha) e o pluginConf.editor.uicolor
 *      (o padrão mora no manifesto do editor; o do app segue valendo).
 *    - (2026-12-15, camada 3 do editor, #52 E8) entradas 'editor-table' e 'editor-image': as ferramentas table e
 *      image saíram do ozi-editor.js para módulos (no 'all', depois do editor). Sem a chave na lista, o
 *      editor pede o arquivo quando uma toolbar declara a ferramenta.
 *    - (2026-12-15/16, porta dos satélites, #63) [7b]: `_addPlugins` (entradas de um satélite ozi-ui/<nome>, no 'all'
 *      depois dos plugins do core e antes das integrações), fila `__oziSatellites` (CDN), `_satellites()`, `icons`
 *      na entrada e `_themeCss(chave)` (CSS do plugin por tema, entrada `themes`, troca com o oziConf({ theme })).
 *      A entrada 'audio' saiu: vem do satélite ozi-device/audio 1.0.0. Plugin desconhecido que virou satélite
 *      (OziAttrs.moved) diz no aviso o que instalar; o aviso sai uma vez por nome. O ?v= do CSS por tema é o
 *      `cache` do data-ozi-satellites (o mesmo dos outros arquivos do satélite) ou a versão da URL no CDN.
 *    - (2026-12-26, B61) dependência circular não estoura mais a pilha no _resolvePlugins: avisa em desenvolvimento com o
 *      caminho (a → b → a), ignora a volta e a página carrega. O ozi:check e o build-manifest reprovam.
 *    - (2026-12-26, B63) campo `core` do satélite ("3.0" = 3.0 ou mais novo, na mesma linha): `_checkSatellites()` avisa
 *      em desenvolvimento quando o core da página não atende; `_satelliteCore(chave)` serve o OZI.inspect. Só avisa.
 *    - (2026-12-16, K4) entrada 'alert' (behaviors/ozi-alert), no 'all' antes do toggle.
 *    - (2026-12-17, K2 camada 2) entrada 'confirm' (behaviors/ozi-confirm; deps: modal; lang próprio), no 'all'
 *      depois do sidebar.
 *    - (2026-12-18, K2 camada 4, autor) os presets dos 3 temas ganham buttonPrimary, buttonSecondary e buttonDanger,
 *      com os valores de themes/<tema>/classmap.js: com só oziConf({ theme: 'bootstrap5' }) os botões do diálogo
 *      pronto já são o .btn do app (antes, sem o classmap.js na página, saíam ozi-btn-*). No tailwind, as mesmas
 *      classes do classmap.js (o @source dele, B38, continua cobrindo). O classmap.js do tema segue para personalizar.
 *    - (2026-12-19, K3 camada 1) entrada 'notify' (modules/ozi-notify, sem deps nem lang próprio), no 'all' antes do
 *      actions (a ação `toast` passa a usá-lo na camada 2).
 *    - (2026-12-22, K3 camada 2) 'actions' depende do 'notify' (ação `notify`, `toast` apelido; #68).
 *    - (2026-12-24, K5 camada 1) entradas 'time-engine' (modules/ozi-time-engine, o motor de hora, sem DOM) e 'time'
 *      (components/ozi-time; deps: time-engine, validate; lang próprio), no 'all' depois do editor-sanitize e do
 *      autocomplete.
 *    - (2026-12-26) `plugins` que não é 'all' nem lista (objeto ou texto) não carrega nada: agora avisa em
 *      desenvolvimento, com a lista e o lugar certo da configuração de cada plugin.
 *    - (2026-12-29) [7d] CSS do tema escrito pelo @oziStyles a partir do config('ozi-ui.theme'): o oziConf({ theme }) da
 *      página troca os arquivos, e o mesmo arquivo linkado à mão desliga o repetido.
 *    - (2026-12-16, K1) entradas 'layer' (modules/ozi-layer, o motor), 'modal' e 'sidebar' (deps: layer), no 'all'
 *    - (2026-12-16, K1 camada 2) 'layer' depende do 'load' (conteúdo por URL) e tem lang/{lang}.js
 *      antes do alert.
 *
 *  v3.2.1 — [FIX] guarda de singleton (`if (window.OziConf) return`), como os demais arquivos do
 *    core. No `wire:navigate` o Livewire reexecuta os scripts do <body>, e a ordem de execução
 *    deles não é garantida: quando este arquivo rodava DEPOIS do core/ozi-assets-boot.js, trocava
 *    o OziConf por uma instância nova e vazia. `OziConf.get().core.urlBase` voltava a null e
 *    `OZI.conf` ficava apontando para a instância antiga (medido no -tw: 1 a 2 em cada 8
 *    navegações). O boot continua chamando init() a cada tela, então a configuração da tela
 *    anterior segue sem vazar. Achado 3 do OZI.inspect (N8).
 *    [FIX] `_deepMerge` copia os objetos aninhados em vez de guardar a referência. O init() partia de
 *    `_deepMerge({}, _defaults)`, e `core`/`pluginConf` da configuração ativa eram os próprios
 *    objetos dos padrões: o apply() os reescrevia e o init() da tela seguinte (wire:navigate)
 *    herdava a configuração da anterior (ex.: `pluginConf.auth.passMin`). Ficava escondido porque o
 *    arquivo era recriado a cada navegação; com a guarda acima, passaria a aparecer.
 *    [FIX] padrão `pluginConf.editor.uicolor` passa a ser `var(--ozi-color-primary, #3b82f6)`, o
 *    mesmo fallback do ozi-editor 4.8.0: o editor 4.11.1 passa a ler esse padrão, e sem o
 *    `#3b82f6` um host sem o tokens.css do tema perdia a cor da UI.
 *  v3.2.0 — [FEAT] chave `warnUnknown` (default null = automático): liga/desliga o aviso OZI-W001
 *    de atributo data-ozi-* desconhecido (core/ozi-attrs.js). null segue o APP_DEBUG no
 *    @oziScripts e o host (localhost, *.test...) no standalone; true/false vence a detecção.
 *  v3.1.0 — [FEAT] `themeMode` passa a ter efeito: apply() repassa o valor ao
 *    core/ozi-theme.js (se carregado), que escreve `data-ozi-theme` no <html>.
 *    Valor novo 'app' (segue o tema do app). O default continua 'auto' e não é
 *    aplicado no init — comportamento de quem não configura nada fica idêntico.
 *    Chamada guardada por `window.OziTheme`: o ozi-conf segue sem depender de
 *    outro subsistema.
 *  v3.0.1 — [FIX] entrada `editor-sanitize` no _pluginMap/_allPlugins (módulo
 *    puro extraído do ozi-editor, Fase 3 da nova leva de ferramentas — ver
 *    ozi-ui-docs/v3/roadmap/ozi-editor-subdivisao.md); `editor` passa a
 *    declarar `deps: ['validate', 'editor-sanitize']`. Sem mudança de
 *    comportamento do próprio ozi-conf — bump patch por ser só adição de
 *    entrada no mapa, não mudança de contrato.
 *  v3.0.0 — versionamento da geração v2 (major +1). Mantém-se a fonte única de
 *    _pluginMap/_allPlugins, classMap por tema e resolução de deps.
 *
 * Responsabilidade:
 *   - Define todos os valores default do OZI-UI
 *   - Recebe e aplica customizações via oziConf()
 *   - Resolve mapa de plugins (nome → arquivos JS/CSS/lang)
 *   - Resolve presets de tema (classMap por framework)
 *
 * Expõe: window.OziConf
 *
 * NÃO depende de nenhum outro subsistema OZI.
 * Deve ser carregado ANTES de todos os outros.
 */

(function (window) {
    'use strict';

    // GUARD singleton (3.2.1): no wire:navigate este arquivo pode rodar de novo DEPOIS do boot do
    // @oziScripts; uma instância nova apagaria a configuração aplicada (urlBase, lang, classMap)
    if (window.OziConf) return;

    /* ─────────────────────────────────────────────
     * [1] DEFAULTS GLOBAIS
     * ───────────────────────────────────────────── */

    var _defaults = {
        theme:       'default',   // 'default' | 'bootstrap5' | 'tailwind' | 'custom'
        themeMode:   'app',       // 'app' (segue o app) | 'auto' (segue o sistema) | 'light' | 'dark' — ver core/ozi-theme.js
        lang:        'app',       // 'app' (segue o app, ver [5b]) | 'en' | 'pt-BR' | 'es' | locale do app; no boot vira o idioma real
        fallbackLang:'en',
        cssLayer:    null,        // camada do CSS (B47): null = só no Tailwind 4 | true | false — ver [7c]
        warnUnknown: null,        // null = só em dev (APP_DEBUG / localhost) | true | false — ver core/ozi-attrs.js

        plugins: 'all',           // 'all' | ['load', 'select', ...]

        core: {
            urlBase:  null,   // resolvido pelo ozi.js via auto-detecção do <script src>
            log:      false,
            failFast: false
        },

        // configurações por plugin — sobrescritas via oziConf({ plugins: { select: {} } })
        pluginConf: {
            // [3.x] sem select: o padrão das imagens é o do manifesto (data-ozi-select-image-dimension, 24px) e o
            // autoObserve nunca foi lido (o select não tem mais MutationObserver). Sem autocomplete (11/12): o
            // autoObserve dele também nunca foi lido; os padrões moram no manifesto. Sem audio (11/12): idem.
            // Sem auth (11/12, #51): 12/64/4 moram no manifesto (data-ozi-auth-pass-min/-pass-max/-user-min).
            // Sem editor (12/12, #52): o padrão do uicolor mora no manifesto (data-ozi-editor-uicolor)
        },

        // classMap — tokens semânticos → classes do framework UI
        // preenchido pelo preset do tema escolhido
        classMap: {}
    };

    /* ─────────────────────────────────────────────
     * [2] PRESETS DE TEMA
     * classMap por framework UI
     * ───────────────────────────────────────────── */

    var _presets = {

        'default': {
            invalid:       'ozi-invalid',
            valid:         'ozi-valid',
            formValidated: 'ozi-validated',
            feedback:      'ozi-feedback',
            buttonPrimary:   'ozi-btn-primary',
            buttonSecondary: 'ozi-btn-secondary',
            buttonDanger:    'ozi-btn-danger'
        },

        'bootstrap5': {
            invalid:       'is-invalid',
            valid:         'is-valid',
            formValidated: 'was-validated',
            feedback:      'invalid-feedback',
            buttonPrimary:   'btn btn-primary',
            buttonSecondary: 'btn btn-secondary',
            buttonDanger:    'btn btn-danger'
        },

        'tailwind': {
            invalid:       'border-red-500 text-red-600',
            valid:         'border-green-500 text-green-600',
            formValidated: 'ozi-validated',
            feedback:      'text-red-600 text-sm mt-1',
            // [K2 camada 4] os mesmos textos de themes/tailwind/classmap.js (o @source dele cobre o build)
            buttonPrimary:   'px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors',
            buttonSecondary: 'px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors',
            buttonDanger:    'px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors'
        }
    };

    /* ─────────────────────────────────────────────
     * [3] MAPA DE PLUGINS
     *
     * Define para cada plugin:
     *   - deps:  plugins que devem ser carregados antes
     *   - js:    caminho do script principal
     *   - css:   caminho do CSS (null = sem CSS)
     *   - lang:  caminho do arquivo de lang ({lang} = substituído pelo locale)
     *
     * Caminhos relativos ao urlBase.
     * ───────────────────────────────────────────── */

    var _pluginMap = {

        // ── modules ────────────────────────────────

        'validate': {
            deps: [],
            js:   'modules/ozi-validate/js/ozi-validate.js',
            css:  'modules/ozi-validate/css/ozi-validate.css',   // 3.x (#42 B18): classes de validação moram aqui; carrega sempre
            lang: null
        },

        // 3.x (K3, 19/12): os avisos que aparecem e somem (OZI.modules.notify). Sem lang próprio (o X usa o common.close)
        'notify': {
            deps: [],
            js:   'modules/ozi-notify/js/ozi-notify.js',
            css:  'modules/ozi-notify/css/ozi-notify.css',
            lang: null
        },

        'actions': {
            deps: ['notify'],   // 3.x (K3 camada 2): a ação `notify` (e o apelido `toast`) usa o OZI.modules.notify
            js:   'modules/ozi-actions/js/ozi-actions.js',
            css:  null,
            lang: null
        },

        'suggest': {
            deps: ['load'],   // 3.x (#48 S17): o transporte da busca é o ozi-load
            js:   'modules/ozi-suggest/js/ozi-suggest.js',
            css:  null,
            lang: null
        },

        // 3.x (K1, 16/12): o motor das camadas do modal e do sidebar
        'layer': {
            deps: ['load'],
            js:   'modules/ozi-layer/js/ozi-layer.js',
            css:  'modules/ozi-layer/css/ozi-layer.css',
            lang: 'modules/ozi-layer/lang/{lang}.js'
        },

        'password-rules': {
            deps: [],
            js:   'modules/ozi-password-rules/js/ozi-password-rules.js',
            css:  null,
            lang: null
        },

        'editor-sanitize': {
            deps: [],
            js:   'modules/ozi-editor-sanitize/js/ozi-editor-sanitize.js',
            css:  null,
            lang: null
        },

        // 3.x (K5, 24/12): o motor de hora (OZI.modules.timeEngine), sem DOM; o ozi-time e, depois, o ozi-date usam
        'time-engine': {
            deps: [],
            js:   'modules/ozi-time-engine/js/ozi-time-engine.js',
            css:  null,
            lang: null
        },

        // [3.x L13] o collector é dependência declarada, não mais injetado pelo plugin
        'load-collector': {
            deps: [],
            js:   'modules/ozi-load/js/ozi-load-collector.js',
            css:  null,
            lang: null
        },

        'load': {
            deps: ['validate', 'actions', 'load-collector'],
            js:   'modules/ozi-load/js/ozi-load.js',
            css:  'modules/ozi-load/css/ozi-load.css',
            lang: 'modules/ozi-load/lang/{lang}.js'
        },

        // ── components ─────────────────────────────

        // 3.x (K1, 16/12): novos. Sem lang próprio (o fechar usa o common.close do core)
        'modal': {
            deps: ['layer'],
            js:   'components/ozi-modal/js/ozi-modal.js',
            css:  'components/ozi-modal/css/ozi-modal.css',
            lang: null
        },

        'sidebar': {
            deps: ['layer'],
            js:   'components/ozi-sidebar/js/ozi-sidebar.js',
            css:  'components/ozi-sidebar/css/ozi-sidebar.css',
            lang: null
        },

        'select': {
            deps: ['load', 'suggest', 'validate'],
            js:   'components/ozi-select/js/ozi-select.js',
            css:  'components/ozi-select/css/ozi-select.css',
            lang: 'components/ozi-select/lang/{lang}.js'
        },

        'autocomplete': {
            deps: ['load', 'suggest', 'validate'],
            js:   'components/ozi-autocomplete/js/ozi-autocomplete.js',
            css:  'components/ozi-autocomplete/css/ozi-autocomplete.css',
            lang: 'components/ozi-autocomplete/lang/{lang}.js'
        },

        // 3.x (K5, 24/12): o campo de hora (OZI.components.time)
        'time': {
            deps: ['time-engine', 'validate'],
            js:   'components/ozi-time/js/ozi-time.js',
            css:  'components/ozi-time/css/ozi-time.css',
            lang: 'components/ozi-time/lang/{lang}.js'
        },

        'editor': {
            deps: ['validate', 'editor-sanitize'],
            js:   'components/ozi-editor/js/ozi-editor.js',
            css:  'components/ozi-editor/css/ozi-editor.css',
            lang: 'components/ozi-editor/lang/{lang}.js',
            icons: 'components/ozi-editor/svg/'   // [3.x] pasta com icons.json (OZI.helpers.icon); era a lista ICON_BUNDLES
        },

        'editor-md': {
            deps: ['editor'],
            js:   'components/ozi-editor/js/ozi-editor-md.js',
            css:  null,
            lang: null
        },

        // 3.x (#52 E8): ferramentas table/image em módulo. Listadas aqui chegam no carregamento; sem elas,
        // o editor pede o arquivo quando uma toolbar declara a ferramenta. CSS e textos ficam no editor.
        'editor-table': {
            deps: ['editor'],
            js:   'components/ozi-editor/js/ozi-editor-table.js',
            css:  null,
            lang: null
        },

        'editor-image': {
            deps: ['editor'],
            js:   'components/ozi-editor/js/ozi-editor-image.js',
            css:  null,
            lang: null
        },

        // 'audio' saiu na 3.0 para o satélite ozi-device/audio (#63): a entrada vem dele, pela porta ([7b])

        'auth': {
            deps: ['password-rules'],
            js:   'components/ozi-auth/js/ozi-auth.js',
            css:  'components/ozi-auth/css/ozi-auth.css',
            lang: 'components/ozi-auth/lang/{lang}.js',
            icons: 'components/ozi-auth/svg/'
        },

        'check': {
            deps: [],
            js:   'components/ozi-check/js/ozi-check.js',
            css:  'components/ozi-check/css/ozi-check.css',
            lang: null
        },

        'search': {
            deps: [],
            js:   'components/ozi-search/js/ozi-search.js',
            css:  'components/ozi-search/css/ozi-search.css',
            lang: 'components/ozi-search/lang/{lang}.js'
        },

        // ── behaviors ──────────────────────────────

        // 'copy' e 'paste' ARQUIVADOS no corte 2.0.0 — descontinuados na v2
        // (uso zero medido na F0). Substitutos: receitas Alpine em
        // ozi-ui-docs/v2/referencia/_meta/receitas-alpine.md. Codigo na tag v1-final.

        // 3.x (B13 camada 4): só CSS, sem JS (o @oziStyles e o ozi.js carregam; o @oziScripts não)
        'badge': { deps: [], js: null, css: 'components/ozi-badge/css/ozi-badge.css', lang: null },
        'card':  { deps: [], js: null, css: 'components/ozi-card/css/ozi-card.css', lang: null },

        // 3.x (K4, 16/12): novo. Sem lang próprio (o botão de fechar usa o common.close do core)
        'alert': {
            deps: [],
            js:   'behaviors/ozi-alert/js/ozi-alert.js',
            css:  'behaviors/ozi-alert/css/ozi-alert.css',
            lang: null
        },

        // 3.x (K2 camada 2, 17/12): novo. Sem CSS (o diálogo é o do modal); lang próprio (confirm.default)
        'confirm': {
            deps: ['modal'],
            js:   'behaviors/ozi-confirm/js/ozi-confirm.js',
            css:  null,
            lang: 'behaviors/ozi-confirm/lang/{lang}.js'
        },

        'toggle': {
            deps: [],
            js:   'behaviors/ozi-toggle/js/ozi-toggle.js',
            css:  'behaviors/ozi-toggle/css/ozi-toggle.css',
            lang: null
        },

        // ── integrations ───────────────────────────

        // 'select-plugin' saiu na 3.x (#48, camada 3 do porte): o core liga o controle de formulário pelo
        // manifesto (OZI.integrations.control) e o adapter Livewire faz o resto, sem ficha

        // 'autocomplete-plugin' saiu na 3.x (#49, camada 3 do porte): o mesmo controle genérico do core

        // 'editor-plugin' saiu na 3.x (#52 E1, camada 1 do porte): o mesmo controle genérico do core

        // 'audio-plugin' saiu na 3.x (#50, camada 3 do porte): o mesmo controle genérico do core

        // 'auth-plugin' saiu na 3.x (#51 AT-a, camada 1 do porte): chamava auth.get(), que não existe; os campos
        // do auth são inputs nativos (o wire:model funciona neles) e o "pode salvar?" é o detail.access do ozi:auth-change

        // 'check-plugin' saiu na 3.x (#47, camada 1): nunca funcionou; o Livewire liga pelos itens (C1)

        'search-plugin': {
            deps: ['search'],
            js:   'integrations/plugins/ozi-search.plugin.js',
            css:  null,
            lang: null
        },

        // 'toggle-plugin' saiu na 3.x (#44, etapa 2): o toggle não tem valor de formulário

        'livewire': {
            deps: [],
            js:   'integrations/adapters/ozi-livewire.adapter.js',
            css:  null,
            lang: null
        }
    };

    // Ordem de carregamento quando plugins: 'all'
    var _allPlugins = [
        'validate',
        'notify',    // 3.x (K3): antes do actions (a ação toast o usa, camada 2)
        'actions',
        'password-rules',
        'editor-sanitize',
        'time-engine',   // 3.x (K5): antes do time (deps)
        'load-collector',
        'load',
        'suggest',   // 3.x: depois do load (deps, #48 S17)
        'select',
        'autocomplete',
        'time',          // 3.x (K5): o campo de hora
        'editor',
        'editor-md',
        'editor-table',
        'editor-image',
        'auth',
        'check',
        'search',
        'layer',     // 3.x (K1): antes do modal e do sidebar (deps)
        'modal',
        'sidebar',
        'badge',     // 3.x (B13): só CSS
        'card',      // 3.x (B13): só CSS
        'confirm',   // 3.x (K2): depois do modal (deps)
        'alert',
        'toggle',
        'search-plugin',
        'livewire'
    ];

    /* ─────────────────────────────────────────────
     * [4] ESTADO INTERNO
     * ───────────────────────────────────────────── */

    var _conf = null;   // configuração ativa (após init)
    var _pending = {};  // customizações recebidas antes do init

    /* ─────────────────────────────────────────────
     * [5] MERGE PROFUNDO
     * ───────────────────────────────────────────── */

    function _deepMerge(target, source) {
        if (!source || typeof source !== 'object') return target;
        Object.keys(source).forEach(function (key) {
            var srcVal = source[key];
            var tgtVal = target[key];
            var srcObj = srcVal && typeof srcVal === 'object' && !Array.isArray(srcVal);
            if (srcObj && tgtVal && typeof tgtVal === 'object' && !Array.isArray(tgtVal)) {
                _deepMerge(tgtVal, srcVal);
            } else if (srcObj && Object.prototype.toString.call(srcVal) === '[object Object]') {
                // [3.2.1] cópia, nunca a referência: o init() fazia _deepMerge({}, _defaults) e o
                // `core`/`pluginConf` da configuração ativa ERAM os objetos dos padrões, então o
                // apply() reescrevia os padrões e o init() da tela seguinte não zerava nada
                target[key] = _deepMerge({}, srcVal);
            } else {
                target[key] = Array.isArray(srcVal) ? srcVal.slice() : srcVal;
            }
        });
        return target;
    }

    /* ─────────────────────────────────────────────
     * [6] RESOLUÇÃO DE PLUGINS
     *
     * Recebe 'all' ou array de nomes.
     * Resolve dependências automaticamente.
     * Retorna lista ordenada sem duplicatas.
     * ───────────────────────────────────────────── */

    // [3.x] nomes antigos de plugin: funcionam e avisam (uma vez, só em desenvolvimento)
    var RENAMED_PLUGINS = { 'loaddata': 'load' };

    function _renamedPlugin(name) {
        var neu = RENAMED_PLUGINS[name];
        if (!neu) return name;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (h && typeof h._renamed === 'function') h._renamed("'" + name + "'", "'" + neu + "'", 'conf');
        return neu;
    }

    /**
     * [3.x, #41 B27 / #45] oziConf({ components|modules|behaviors|integrations: { nome: {…} } }) →
     * pluginConf[nome]. Devolve uma cópia rasa sem as quatro chaves.
     */
    var KINDS = ['components', 'modules', 'behaviors', 'integrations'];
    function _byKind(userConfig) {
        var has = KINDS.some(function (k) { return userConfig[k] && typeof userConfig[k] === 'object'; });
        if (!has) return userConfig;
        var out = {};
        Object.keys(userConfig).forEach(function (k) { if (KINDS.indexOf(k) === -1) out[k] = userConfig[k]; });
        out.pluginConf = _deepMerge({}, userConfig.pluginConf || {});
        KINDS.forEach(function (k) {
            var group = userConfig[k];
            if (!group || typeof group !== 'object') return;
            Object.keys(group).forEach(function (name) {
                var target = name;   // 'loaddata' segue como está: o ozi-load avisa ao ler (opt)
                out.pluginConf[target] = _deepMerge(out.pluginConf[target] || {}, group[name] || {});
            });
        });
        return out;
    }

    var _unknownWarned = {};   // [3.x] o aviso de plugin desconhecido sai uma vez por nome (getLoadList/hasPlugin repetem)

    /**
     * [3.x] `plugins` é 'all' ou a lista do que carregar. Um objeto (a forma que o README ensinava) ou um texto vira
     * lista vazia, sem erro nenhum: avisa e mostra a forma certa. Só em desenvolvimento, uma vez.
     */
    function _warnPluginsShape(requested) {
        if (!requested || requested === 'all' || Array.isArray(requested)) return;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (!h || typeof h._devWarn !== 'function') return;

        var isObj = typeof requested === 'object';
        var names = [], kinds = {};
        (isObj ? Object.keys(requested) : String(requested).split(',')).forEach(function (raw) {
            var name = String(raw).trim();
            if (!_pluginMap[name]) name = name.toLowerCase();
            name = RENAMED_PLUGINS[name] || name;
            if (!_pluginMap[name] || names.indexOf(name) > -1) return;
            names.push(name);
            var kind = String(_pluginMap[name].js || '').split('/')[0];
            if (KINDS.indexOf(kind) < 0) kind = 'components';   // satélite: a URL é inteira
            (kinds[kind] = kinds[kind] || []).push(name + ': {…}');
        });
        if (!names.length) { names = ['select']; kinds = { components: ['select: {…}'] }; }

        var list = "plugins: ['" + names.join("', '") + "']";
        var conf = Object.keys(kinds).map(function (k) { return k + ': { ' + kinds[k].join(', ') + ' }'; }).join(', ');
        h._devWarn('conf:plugins-shape', {
            'pt-BR': 'oziConf: "plugins" é a lista do que carregar. Use ' + list + '.' +
                     (isObj ? ' A configuração de cada um vai em ' + conf + '.' : ''),
            en:      'oziConf: "plugins" is the list of what to load. Use ' + list + '.' +
                     (isObj ? ' The settings of each one go in ' + conf + '.' : ''),
            es:      'oziConf: "plugins" es la lista de lo que se carga. Use ' + list + '.' +
                     (isObj ? ' La configuración de cada uno va en ' + conf + '.' : '')
        }, 'conf');
    }

    /** [B61] ['a', 'b', 'a'] → aviso com o caminho, uma vez por ciclo (desenvolvimento). */
    function _warnCycle(cycle) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (!h || typeof h._devWarn !== 'function') return;
        var way = cycle.join(' → ');
        h._devWarn('deps-cycle:' + cycle.slice(1).sort().join(), {
            'pt-BR': 'dependência circular: ' + way + '. A volta foi ignorada; a ordem desses plugins não é garantida.',
            en:      'circular dependency: ' + way + '. The way back was ignored; the order of these plugins is not guaranteed.',
            es:      'dependencia circular: ' + way + '. La vuelta se ignoró; el orden de estos plugins no está garantizado.'
        }, 'conf');
    }

    function _resolvePlugins(requested) {
        _warnPluginsShape(requested);
        var list = requested === 'all' ? _allPlugins.slice() : (Array.isArray(requested) ? requested : []);

        // expande dependências
        var resolved = [];
        var seen     = {};

        // [B61] path: o caminho aberto até aqui; voltar a um nome dele é ciclo (a volta é ignorada)
        function add(name, path) {
            if (seen[name]) return;
            var at = path.indexOf(name);
            if (at > -1) { _warnCycle(path.slice(at).concat(name)); return; }
            if (!_pluginMap[name]) {
                // [3.x] plugin que virou satélite: a mensagem diz o que instalar (a do ozi-attrs, no idioma ativo)
                if (_unknownWarned[name]) return;
                _unknownWarned[name] = 1;
                var mv = window.OziAttrs && typeof window.OziAttrs.moved === 'function' ? window.OziAttrs.moved('data-ozi-' + name) : null;
                console.warn('[OZI:conf] plugin desconhecido ignorado: "' + name + '"' + (mv ? ' — ' + mv.message : ''));
                return;
            }
            // deps primeiro
            (_pluginMap[name].deps || []).forEach(function (dep) { add(dep, path.concat(name)); });
            seen[name] = true;
            resolved.push(name);
        }

        list.forEach(function (name) { add(_renamedPlugin(String(name).trim()), []); });
        return resolved;
    }

    /* ─────────────────────────────────────────────
     * [5b] IDIOMA (B45, #43 item 6)
     *
     * lang: 'app' (o padrão): o locale do Laravel (@oziScripts) → <html lang> → navigator.languages →
     * fallbackLang. O oziConf({ lang }) vence todos. O OZI.conf.lang guarda sempre o idioma real, nunca 'app'.
     * Detectado, cai num dos LANGS; pedido no oziConf, a região fica ('en-GB') e os textos vêm do 'en'.
     * ───────────────────────────────────────────── */

    var LANGS = ['pt-BR', 'en', 'es'];   // os dicionários publicados; a mesma lista do OziAssets::normalizeLocale
    var _langAsked, _langServer, _langInfo;

    function _resetLang() { _langAsked = 'app'; _langServer = null; _langInfo = { source: 'fallback' }; }
    _resetLang();

    /** 'pt' | 'pt_BR' | 'pt-PT' → 'pt-BR'; 'es-MX' → 'es'; sem dicionário → null. */
    function _publishedLang(raw) {
        var tag  = String(raw || '').trim().replace(/_/g, '-').toLowerCase();
        var base = tag.split('-')[0];
        if (!base) return null;
        var exact = LANGS.filter(function (l) { return l.toLowerCase() === tag; })[0];
        return exact || LANGS.filter(function (l) { return l.toLowerCase().split('-')[0] === base; })[0] || null;
    }

    /** O idioma da página, com o motivo em _langInfo. */
    function _resolveLang(fallbackLang) {
        var asked = String(_langAsked || 'app').trim().replace(/_/g, '-');
        if (asked && asked.toLowerCase() !== 'app') {
            _langInfo = { source: 'conf' };
            var p = asked.split('-');
            // só o idioma ('pt') vira o publicado; com região, fica o que o app pediu
            return (p.length === 1 && _publishedLang(asked)) || (p[0].toLowerCase() + (p[1] ? '-' + p[1].toUpperCase() : ''));
        }
        if (_langServer) { _langInfo = { source: 'server' }; return _langServer; }

        var fallback = _publishedLang(fallbackLang) || fallbackLang || 'en';
        var page = ((document.documentElement && document.documentElement.getAttribute('lang')) || '').trim();
        if (page) {
            var own = _publishedLang(page);
            _langInfo = own ? { source: 'html' } : { source: 'fallback', missing: page };
            return own || fallback;
        }
        var nav = window.navigator || {};
        var list = (nav.languages && nav.languages.length ? nav.languages : [nav.language]) || [];
        for (var i = 0; i < list.length; i++) {
            var hit = _publishedLang(list[i]);
            if (hit) { _langInfo = { source: 'browser' }; return hit; }
        }
        _langInfo = { source: 'fallback' };
        return fallback;
    }

    /** <html lang> sem dicionário: um aviso, em desenvolvimento, depois do boot (quando já se sabe o idioma). */
    function _checkLang() {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (!_langInfo.missing || !h || typeof h._devWarn !== 'function') return;
        var tag = '"' + _langInfo.missing + '"', used = '"' + _conf.lang + '"', has = LANGS.join(', ');
        h._devWarn('conf:lang-missing', {
            'pt-BR': '<html lang=' + tag + '>: o ozi-ui não tem esse idioma (' + has + '); usando ' + used + '. Com dicionário próprio, use oziConf({ lang: ' + tag + ' }).',
            en:      '<html lang=' + tag + '>: ozi-ui does not have this language (' + has + '); using ' + used + '. With your own dictionary, use oziConf({ lang: ' + tag + ' }).',
            es:      '<html lang=' + tag + '>: ozi-ui no tiene ese idioma (' + has + '); se usa ' + used + '. Con un diccionario propio, use oziConf({ lang: ' + tag + ' }).'
        }, 'conf');
    }

    /* ─────────────────────────────────────────────
     * [7] RESOLUÇÃO DE ARQUIVOS DE UM PLUGIN
     * ───────────────────────────────────────────── */

    function _resolveFiles(pluginName, urlBase, lang) {
        var def = _pluginMap[pluginName];
        if (!def) return null;

        var base   = String(urlBase || './plugins/ozi-ui/').replace(/\/$/, '') + '/';
        var locale = String(lang || 'en');

        function resolvePath(path, loc) {
            if (!path) return null;
            path = path.replace('{lang}', loc || locale);
            // [3.x] entrada de satélite já vem com a URL inteira (base do satélite, não a do core)
            return _isAbsolute(path) ? path : base + path;
        }

        // [B45] idioma só do app ('en-GB', 'fr'): antes do arquivo dele, o publicado que completa os textos
        var published = LANGS.indexOf(locale) > -1 ? null :
            (_publishedLang(locale) || _publishedLang((_conf || _defaults).fallbackLang) || 'en');

        return {
            name: pluginName,
            js:   resolvePath(def.js),
            css:  resolvePath(def.css),
            lang: resolvePath(def.lang),
            langBase: published ? resolvePath(def.lang, published) : null
        };
    }

    /* ─────────────────────────────────────────────
     * [7b] SATÉLITES (3.x, porta interna, #63 item 3)
     *
     * Interno (com `_`), fora da doc; congelado até a 4.0. Um satélite (`ozi-ui/<nome>` ou `ozi-device/<nome>`, #73) põe
     * as entradas dele no _pluginMap, no formato do mapa, com caminhos relativos à base dele. O nome final é
     * único no conjunto: ozi-ui/x e ozi-device/x não convivem, vale o primeiro (avisa):
     *   - @oziScripts: o core/ozi-assets-boot.js, com o que o PHP mandou no `data-ozi-satellites`;
     *   - CDN/standalone: o `ozi-satellite.js` do satélite, carregado pelo ozi.js a partir do
     *     `oziConf({ satellites: [url] })`.
     * Entram na ordem do 'all' depois dos plugins do core e antes das integrações. Chave que já existe no
     * core não é trocada (avisa); dependência desconhecida avisa e sai. Repetir o mesmo satélite não faz nada.
     * ───────────────────────────────────────────── */

    var _satellites = {};   // nome → { package, version, base, keys, cache, needs }
    var FIRST_INTEGRATION = 'search-plugin';
    var FILE_FIELDS = ['js', 'css', 'lang', 'icons', 'manifest'];

    function _isAbsolute(path) { return /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(path) || String(path).charAt(0) === '/'; }

    function _satWarn(key, text) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (h && typeof h._devWarn === 'function') h._devWarn('satellite:' + key, text, 'conf');
    }

    /** versão pela URL do CDN (`…@1.0.0/…`, `…@v1.2.3-beta.1/…`), senão '?' */
    function _versionFromUrl(url) {
        var m = /@v?(\d+\.\d+\.\d+(?:-[0-9a-z.]+)?)\//i.exec(String(url || ''));
        return m ? m[1] : '?';
    }

    /**
     * @param {object} entries  { chave: { deps, js, css, lang, icons, manifest } } (relativos a info.base)
     * @param {object} info     { package: 'ozi-device/audio', base: 'https://…/satellites/audio/', version?: '1.0.0', core?: '3.0' }
     * @returns {string[]} chaves que entraram
     */
    function _addPlugins(entries, info) {
        info = info || {};
        var pkg  = String(info.package || '');
        var m    = /^(?:ozi-ui|ozi-device)\/([a-z][a-z0-9-]*)$/.exec(pkg);   // = OziSatellites::ORIGINS
        if (!m || m[1] === 'core') {
            _satWarn('package:' + pkg, {
                'pt-BR': 'satélite "' + pkg + '" recusado: a porta só aceita pacotes ozi-ui/<nome> e ozi-device/<nome>.',
                en:      'satellite "' + pkg + '" refused: the port only accepts ozi-ui/<name> and ozi-device/<name> packages.',
                es:      'satélite "' + pkg + '" rechazado: la puerta solo acepta paquetes ozi-ui/<nombre> y ozi-device/<nombre>.'
            });
            return [];
        }
        var name = m[1];
        if (_satellites[name]) {
            var first = _satellites[name].package;
            if (first === pkg) return _satellites[name].keys.slice();   // wire:navigate roda o boot de novo
            _satWarn('name:' + pkg, {
                'pt-BR': 'satélite "' + pkg + '": o nome "' + name + '" já é do "' + first + '"; vale o primeiro, e este ficou de fora.',
                en:      'satellite "' + pkg + '": the name "' + name + '" already belongs to "' + first + '"; the first one wins and this one was left out.',
                es:      'satélite "' + pkg + '": el nombre "' + name + '" ya es de "' + first + '"; vale el primero y este quedó fuera.'
            });
            return [];
        }

        var base = String(info.base || '').replace(/\/?$/, '/');
        var own  = Object.keys(entries || {});
        var keys = [];
        own.forEach(function (key) {
            var e = entries[key];
            if (!e || typeof e !== 'object' || !e.js) return;
            if (_pluginMap[key]) {
                _satWarn('clash:' + key, {
                    'pt-BR': 'satélite "' + pkg + '": a chave "' + key + '" já existe no core; o plugin do satélite ficou de fora.',
                    en:      'satellite "' + pkg + '": the key "' + key + '" already exists in the core; the satellite plugin was left out.',
                    es:      'satélite "' + pkg + '": la clave "' + key + '" ya existe en el core; el plugin del satélite quedó fuera.'
                });
                return;
            }
            var def = { deps: [], satellite: name };
            (Array.isArray(e.deps) ? e.deps : []).forEach(function (dep) {
                if (_pluginMap[dep] || own.indexOf(dep) > -1) { def.deps.push(dep); return; }
                _satWarn('dep:' + key + ':' + dep, {
                    'pt-BR': 'satélite "' + pkg + '", plugin "' + key + '": dependência "' + dep + '" desconhecida.',
                    en:      'satellite "' + pkg + '", plugin "' + key + '": unknown dependency "' + dep + '".',
                    es:      'satélite "' + pkg + '", plugin "' + key + '": dependencia "' + dep + '" desconocida.'
                });
            });
            var abs = function (p) { return _isAbsolute(p) ? String(p) : base + String(p).replace(/^\.?\//, ''); };
            FILE_FIELDS.forEach(function (f) { def[f] = e[f] ? abs(e[f]) : null; });
            // CSS do plugin por tema ({ default: 'themes/default/x.css', … }): o _themeCss põe o do tema ativo
            if (e.themes && typeof e.themes === 'object') {
                def.themes = {};
                Object.keys(e.themes).forEach(function (t) { if (e.themes[t]) def.themes[t] = abs(e.themes[t]); });
            }
            _pluginMap[key] = def;
            keys.push(key);
        });

        // ordem do 'all': core → satélites → integrações
        var at = _allPlugins.indexOf(FIRST_INTEGRATION);
        if (at < 0) at = _allPlugins.length;
        _allPlugins.splice.apply(_allPlugins, [at, 0].concat(keys));

        // cache: o valor do ?v= que o @oziScripts usa nos arquivos do satélite (a version é o rótulo, "1.x-dev (abc1234)")
        _satellites[name] = { package: pkg, version: String(info.version || _versionFromUrl(base)), base: base, keys: keys,
                              cache: info.cache ? String(info.cache) : null, needs: info.core ? String(info.core) : null };
        return keys.slice();
    }

    /**
     * [B63] O core da página atende o `core` do satélite? "3.2" vale como o ^3.2 do Composer; a pré-versão
     * (3.2.0-beta.1) conta como 3.2. Devolve null se atende (ou se não dá para saber), senão { package, needs, core }.
     */
    function _satCore(name) {
        var s    = _satellites[name];
        var core = String((window.OZI && window.OZI.version) || '');
        var need = s && /^(\d+)\.(\d+)$/.exec(s.needs || '');
        var have = /^(\d+)\.(\d+)\./.exec(core);
        if (!need || !have || (have[1] === need[1] && +have[2] >= +need[2])) return null;
        return { package: s.package, needs: s.needs, core: core };
    }

    /** [B63] Chamado pelos dois boots depois do idioma. Só avisa: o satélite carrega assim mesmo. */
    function _checkSatellites() {
        Object.keys(_satellites).forEach(function (name) {
            var p = _satCore(name);
            if (!p) return;
            _satWarn('core:' + name, {
                'pt-BR': 'satélite "' + p.package + '" pede o core ' + p.needs + ' ou mais novo, e esta página usa o ' + p.core + '. Atualize o ozi-ui/core (no CDN, o endereço do ozi.js).',
                en:      'satellite "' + p.package + '" needs core ' + p.needs + ' or newer, and this page uses ' + p.core + '. Update ozi-ui/core (on a CDN, the ozi.js address).',
                es:      'satélite "' + p.package + '" pide el core ' + p.needs + ' o más nuevo, y esta página usa el ' + p.core + '. Actualice ozi-ui/core (en un CDN, la dirección de ozi.js).'
            });
        });
    }

    /**
     * CSS do plugin para o tema ativo (`oziConf({ theme })`), da entrada `themes` do satélite. O plugin chama ao
     * carregar (só ele sabe que está na página); a troca de tema pelo oziConf troca o arquivo. Tema sem arquivo =
     * nenhum (o plugin fica com o CSS dele). Devolve a URL posta, ou null.
     */
    var _themeLinks = {};   // chave → <link>
    var _themeKeys  = {};   // chaves que pediram (a troca de tema refaz todas, também as sem arquivo no tema atual)
    function _themeCss(key) {
        var e = _pluginMap[key];
        if (!e || !e.themes || typeof document === 'undefined') return null;
        _themeKeys[key] = true;
        var url  = e.themes[(_conf || _defaults).theme] || null;
        var link = _themeLinks[key];
        if (!url) {
            if (link && link.parentNode) link.parentNode.removeChild(link);
            delete _themeLinks[key];
            return null;
        }
        var s = e.satellite && _satellites[e.satellite];
        var v = s ? (s.cache || (s.version !== '?' ? s.version : '')) : '';
        if (v) url += (url.indexOf('?') < 0 ? '?' : '&') + 'v=' + encodeURIComponent(v);
        if (!link) {
            link = document.createElement('link');
            link.rel = 'stylesheet';
            link.setAttribute('data-ozi-theme-css', key);
            // antes do CSS do próprio plugin, como o <link> de um tema (a ordem de hoje: o CSS do componente
            // vence no empate; os tokens do tema valem em qualquer ordem)
            var head = document.head || document.documentElement, own = null;
            if (e.css) {
                var a = document.createElement('a');
                a.href = String(e.css);
                var file = a.href.split('?')[0];   // URL resolvida, como o l.href
                Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"], style[data-ozi-css]'), function (l) {
                    if (!own && _cssUrl(l).split('?')[0] === file) own = l;
                });
            }
            if (own && own.parentNode) own.parentNode.insertBefore(link, own);
            else head.insertBefore(link, head.firstChild);
            _themeLinks[key] = link;
        }
        if (link.getAttribute('href') !== url) link.setAttribute('href', url);
        _syncLayer();
        return url;
    }

    /* ─────────────────────────────────────────────
     * [7c] CAMADA DO CSS (3.x, B13/B47): no Tailwind 4, a classe do app vence o CSS do OZI
     *
     * CSS sem camada vence qualquer camada, e as utilitárias do Tailwind 4 moram em `@layer utilities`: sem isto,
     * class="py-6" num componente não muda nada. O CSS do OZI entra em `utilities.ozi`: perde para as utilitárias e
     * continua vencendo o `@layer components` do app, como sempre venceu. Um <link> não aceita camada: a folha entra
     * por <style data-ozi-css="URL">@import … layer()</style>, e o <link> que o app escreveu fica na página com a
     * folha desligada (o HTML não muda, então o wire:navigate não o repete).
     * tokens.css e dark.css ficam de fora: só têm variáveis, e as do app têm de continuar vencendo.
     * ───────────────────────────────────────────── */

    // a ordem do Tailwind, para valer também quando o OZI chega antes dele
    var LAYER_ORDER = '@layer properties, theme, base, components, utilities;';
    var LAYER_NAME  = 'utilities.ozi';

    /** URL absoluta de um <link> ou da folha em camada. */
    function _cssUrl(node) {
        if (node.tagName !== 'STYLE') return String(node.href || '');
        var a = document.createElement('a');
        a.href = node.getAttribute('data-ozi-css');
        return a.href;
    }

    /** O Tailwind 4 está na página? No 3 não há camadas: o reset dele venceria o CSS do OZI. */
    function _hasTailwindLayers() {
        try {
            var cs = window.getComputedStyle(document.documentElement);
            if (cs.getPropertyValue('--default-font-family').trim() || cs.getPropertyValue('--spacing').trim()) return true;
        } catch (e) { /* sem layout */ }
        return Array.prototype.some.call(document.styleSheets || [], function (sheet) {
            var node = sheet.ownerNode, rules = null;
            if (node && node.hasAttribute && node.hasAttribute('data-ozi-css')) return false;   // a nossa ordem não conta
            try { rules = sheet.cssRules; } catch (e) { return false; }                          // outra origem
            return Array.prototype.some.call(rules || [], function (r) {
                return r.name === 'utilities' || !!(r.nameList && Array.prototype.indexOf.call(r.nameList, 'utilities') > -1);
            });
        });
    }

    /** true / false, ou null = ainda não dá para saber (o Tailwind pode estar chegando). */
    function _layerOn() {
        var conf = _conf || _defaults;
        if (conf.cssLayer === true || conf.cssLayer === false) return conf.cssLayer;
        // folha em camada escrita pelo servidor (config theme) vale como tema tailwind
        if (conf.theme !== 'tailwind' && !document.querySelector('style[data-ozi-css]:not([data-ozi-css-js])')) return false;
        if (_hasTailwindLayers()) return true;
        return document.readyState === 'complete' ? false : null;
    }

    function _isOziCss(url) {
        var file = url.split(/[?#]/)[0];
        if (!/\.css$/.test(file) || /\/(tokens|dark)\.css$/.test(file)) return false;
        var bases = Object.keys(_satellites).map(function (n) { return _satellites[n].base; });
        bases.push(((_conf || _defaults).core || {}).urlBase);
        return bases.some(function (b) {
            if (!b) return false;
            var a = document.createElement('a');
            a.href = String(b);
            return file.indexOf(a.href) === 0;
        });
    }

    function _layerStyle(url) {
        var st = document.createElement('style');
        st.setAttribute('data-ozi-css', url);
        st.setAttribute('data-ozi-css-js', '');
        st.textContent = LAYER_ORDER + '@import url("' + url.replace(/["\\\n<]/g, encodeURIComponent) + '") layer(' + LAYER_NAME + ');';
        return st;
    }

    function _toggleSheet(link, off) { if (link.sheet) link.sheet.disabled = off; }

    /* ─────────────────────────────────────────────
     * [7d] ARQUIVOS DO TEMA (3.x): config('ozi-ui.theme') no Laravel
     *
     * O @oziStyles escreve o CSS do tema do config com data-ozi-theme-file="<tema>". Aqui só se corrige o que o PHP não
     * tem como saber: um oziConf({ theme }) diferente na página (desliga os do config e traz os do outro tema) e o mesmo
     * arquivo linkado à mão (o do app fica, o repetido é desligado). O tema 'default' só tem o dark.css (o claro
     * dele já é o dos componentes); quem só usa oziConf({ theme }) continua linkando o CSS do tema. O HTML não muda, para o wire:navigate não repetir as folhas.
     * ───────────────────────────────────────────── */
    var THEME_FILES = {   // = OziAssets::THEME_FILES
        'default':  ['dark'],
        bootstrap5: ['tokens', 'overrides', 'dark'],
        tailwind:   ['tokens', 'overrides', 'dark']
    };

    function _path(url) { return String(url || '').split(/[?#]/)[0]; }

    function _syncThemeFiles() {
        if (typeof document === 'undefined') return;
        var all   = Array.prototype.slice.call(document.querySelectorAll('[data-ozi-theme-file]'));
        if (!all.length) return;
        var theme = (_conf || _defaults).theme;
        if (!THEME_FILES[theme]) theme = 'default';   // o tema do app parte do visual padrão
        var mine  = function (t) { return all.filter(function (n) { return n.getAttribute('data-ozi-theme-file') === t; }); };

        // do 'default' (config sem tema) não se traz nada: quem só usa oziConf({ theme }) linka o CSS dele
        var from = all.filter(function (n) { return n.getAttribute('data-ozi-theme-file') !== 'default'; })[0];
        if (from && !mine(theme).length) {
            var last = all[all.length - 1], model = _cssUrl(from);
            THEME_FILES[theme].forEach(function (name) {
                var link = document.createElement('link');
                link.rel = 'stylesheet';
                link.setAttribute('data-ozi-theme-file', theme);
                link.href = model.replace(/\/themes\/[^\/]+\/[^\/?#]+\.css/, '/themes/' + theme + '/' + name + '.css');
                last.after(link);
                last = link;
                all.push(link);
            });
        }

        var byHand = Array.prototype.filter.call(document.querySelectorAll('link[rel="stylesheet"]:not([data-ozi-theme-file])'), function (l) {
            return !l.disabled;
        }).map(function (l) { return _path(l.href); });
        var seen = {};
        all.forEach(function (n) {
            var url = _path(_cssUrl(n));
            n._oziOff = n.getAttribute('data-ozi-theme-file') !== theme || byHand.indexOf(url) > -1
                || (!!seen[url] && !n._oziBack);   // _oziBack: sai sozinha quando o <link> que a troca carregar
            if (!n._oziOff) seen[url] = true;
            _toggleSheet(n, n._oziOff || !!(n._oziLayer && n._oziLayer._ozi));
            if (n._oziWait) return;
            n._oziWait = true;
            n.addEventListener('load', function () { if (n._oziOff) _toggleSheet(n, true); });
        });
    }

    /** Põe as folhas do OZI na camada, ou de volta fora dela. Pode rodar quantas vezes for. */
    function _syncLayer() {
        if (typeof document === 'undefined') return;
        _syncThemeFiles();
        var on = _layerOn();
        if (on === null) return;
        if (on) {
            Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"]'), function (link) {
                var url = String(link.href || ''), twin = link._oziLayer;
                if (link._oziOff) { if (twin) { twin.remove(); link._oziLayer = null; } return; }   // [7d]
                if (twin && twin.isConnected && twin.getAttribute('data-ozi-css') === url) { if (twin._ozi) _toggleSheet(link, true); return; }
                if (!_isOziCss(url)) return;
                var old = twin;
                twin = link._oziLayer = _layerStyle(url);
                // o <link> só é desligado com a folha em camada já carregada: a página nunca fica sem o CSS
                twin.onload = function () {
                    twin._ozi = true;
                    if (link._oziLayer === twin) _toggleSheet(link, true);
                    if (old) old.remove();
                };
                link.addEventListener('load', function () { if (link._oziLayer === twin && twin._ozi) _toggleSheet(link, true); });
                link.after(twin);
            });
            return;
        }
        Array.prototype.forEach.call(document.querySelectorAll('link[rel="stylesheet"]'), function (link) {
            if (!link._oziLayer) return;
            _toggleSheet(link, !!link._oziOff);
            link._oziLayer.remove();
            link._oziLayer = null;
        });
        Array.prototype.forEach.call(document.querySelectorAll('style[data-ozi-css]'), function (st) {
            if (st._oziBack) return;
            st._oziBack = true;
            var link = document.createElement('link');
            link.rel = 'stylesheet';
            link.onload = link.onerror = function () { st.remove(); };
            link.href = st.getAttribute('data-ozi-css');
            if (st.hasAttribute('data-ozi-theme-file')) link.setAttribute('data-ozi-theme-file', st.getAttribute('data-ozi-theme-file'));
            st.before(link);
            _syncThemeFiles();
        });
    }

    /** Para o ozi-assets.js: a folha nova já nasce na camada (<style>), ou null = use <link>. */
    function _layeredCss(url) { return _layerOn() === true && _isOziCss(url) ? _layerStyle(url) : null; }

    if (typeof document !== 'undefined') {
        // o Tailwind pode chegar depois (o build de navegador compila em seguida); o wire:navigate traz <link> novo
        document.addEventListener('DOMContentLoaded', _syncLayer);
        window.addEventListener('load', function () { setTimeout(_syncLayer, 0); });
        document.addEventListener('livewire:navigated', _syncLayer);
    }

    // o ozi-satellite.js faz `(window.__oziSatellites = window.__oziSatellites || []).push({…})`: antes do core
    // vira fila (drenada aqui); depois, o push abaixo põe na hora (o caso do ozi.js, que o carrega no boot)
    function _drainQueue() {
        var q = Array.isArray(window.__oziSatellites) ? window.__oziSatellites : [];
        window.__oziSatellites = { push: function (s) { if (s) _addPlugins(s.plugins, s); } };
        q.forEach(function (s) { if (s) _addPlugins(s.plugins, s); });
    }

    /* ─────────────────────────────────────────────
     * [8] API PÚBLICA — OziConf
     * ───────────────────────────────────────────── */

    var OziConf = {

        /**
         * Inicializa a configuração ativa com os defaults
         * e aplica customizações pendentes (chamadas antes do init).
         * Chamado pelo ozi.js durante o bootstrap.
         */
        init: function () {
            // clona defaults
            _conf = _deepMerge({}, _defaults);
            _resetLang();
            _conf.lang = _resolveLang(_conf.fallbackLang);

            // aplica preset do tema
            var preset = _presets[_conf.theme] || _presets['default'];
            _conf.classMap = _deepMerge({}, preset);

            // aplica customizações pendentes
            if (Object.keys(_pending).length) {
                this.apply(_pending);
                _pending = {};
            }

            return _conf;
        },

        /**
         * Aplica customizações sobre a configuração ativa.
         * Se chamado antes do init, acumula em _pending.
         */
        apply: function (userConfig) {
            if (!userConfig || typeof userConfig !== 'object') return;
            userConfig = _byKind(userConfig);

            if (!_conf) {
                // ainda não inicializado — acumula
                _deepMerge(_pending, userConfig);
                return;
            }

            // aplica tema e atualiza classMap se tema mudou
            if (userConfig.theme && userConfig.theme !== _conf.theme) {
                _conf.theme = userConfig.theme;
                var preset  = _presets[_conf.theme] || _presets['default'];
                _conf.classMap = _deepMerge({}, preset);
                // [3.x] CSS por tema dos plugins de satélite já postos na página
                Object.keys(_themeKeys).forEach(_themeCss);
            }

            // merge do restante (exceto theme que já foi tratado)
            var rest = {};
            Object.keys(userConfig).forEach(function (key) {
                if (key !== 'theme') rest[key] = userConfig[key];
            });
            _deepMerge(_conf, rest);

            // [5b] o lang guardado é o idioma real; 'app' (ou vazio) volta a seguir o app
            if (userConfig.lang !== undefined) _langAsked = userConfig.lang;
            if (userConfig.lang !== undefined || userConfig.fallbackLang) _conf.lang = _resolveLang(_conf.fallbackLang);

            // depois do boot (e no @oziScripts, onde ninguém resolve a lista); no boot do ozi.js quem avisa é o
            // _resolvePlugins, já com o idioma e o warnUnknown do app valendo
            if (window.OZI && window.OZI.conf === _conf) _warnPluginsShape(userConfig.plugins);

            // classMap pontual sobrescreve o preset
            if (userConfig.classMap) {
                _deepMerge(_conf.classMap, userConfig.classMap);
            }

            if (userConfig.theme || userConfig.cssLayer !== undefined || (userConfig.core && userConfig.core.urlBase)) _syncLayer();

            // v3.1.0: themeMode deixa de ser config morta. Só quando o host PASSA o campo —
            // o padrão ('app') é do próprio ozi-theme.js, para não apagar um <html data-ozi-theme-mode>.
            if (userConfig.themeMode && window.OziTheme) {
                window.OziTheme.setMode(userConfig.themeMode);
            }
        },

        /** Retorna a configuração ativa (ou os defaults se não inicializado) */
        get: function () {
            if (_conf) return _conf;
            var c = _deepMerge({}, _defaults);
            c.lang = _resolveLang(c.fallbackLang);
            return c;
        },

        /**
         * Retorna a lista de arquivos a carregar, na ordem correta.
         * Chamado pelo ozi-assets.js (ex-ozi-loader.js) durante o boot.
         *
         * @returns Array de { name, js, css, lang }
         */
        getLoadList: function () {
            var conf    = _conf || _defaults;
            var urlBase = conf.core && conf.core.urlBase ? conf.core.urlBase : _defaults.core.urlBase;
            var lang    = this.get().lang;
            var plugins = _resolvePlugins(conf.plugins || 'all');

            return plugins.map(function (name) {
                return _resolveFiles(name, urlBase, lang);
            }).filter(Boolean);
        },

        /** Retorna o mapa de plugins (para inspeção/debug) */
        getPluginMap: function () {
            return _pluginMap;
        },

        /** Retorna a lista de todos os plugins em ordem */
        getAllPlugins: function () {
            return _allPlugins.slice();
        },

        /** Verifica se um plugin está na lista de carregamento */
        hasPlugin: function (name) {
            var conf    = _conf || _defaults;
            var plugins = _resolvePlugins(conf.plugins || 'all');
            return plugins.indexOf(name) !== -1;
        },

        // [3.x] porta dos satélites (interno, congelado até a 4.0; ver [7b])
        _addPlugins: _addPlugins,
        _themeCss: _themeCss,
        _layeredCss: _layeredCss,   // [7c]
        _checkSatellites: _checkSatellites,
        /** [5b] o locale do Laravel, pelo core/ozi-assets-boot.js */
        _serverLang: function (locale) {
            _langServer = locale || null;
            if (_conf) _conf.lang = _resolveLang(_conf.fallbackLang);
        },
        _checkLang: _checkLang,
        /** [5b] { current, source }: conf | server | html | browser | fallback | use (OZI.lang.use); o OZI.inspect mostra */
        _lang: function () {
            var now = window.OZI && window.OZI.lang && window.OZI.lang.current, set = this.get().lang;
            var out = { current: now || set, source: now && now !== set ? 'use' : _langInfo.source };
            if (_langInfo.missing && out.source === 'fallback') out.missing = _langInfo.missing;
            return out;
        },
        /** [B63] pela chave do plugin: null, ou o que o satélite dele pede e o core não atende */
        _satelliteCore: function (key) {
            var e = _pluginMap[key];
            return e && e.satellite ? _satCore(e.satellite) : null;
        },

        /** [3.x] satélites que entraram: { nome: { package, version, base, keys } } (cópia; o OZI.inspect mostra) */
        _satellites: function () {
            var out = {};
            Object.keys(_satellites).forEach(function (n) {
                var s = _satellites[n];
                out[n] = { package: s.package, version: s.version, base: s.base, keys: s.keys.slice() };
            });
            return out;
        }
    };

    window.OziConf = OziConf;
    _drainQueue();

})(window);
