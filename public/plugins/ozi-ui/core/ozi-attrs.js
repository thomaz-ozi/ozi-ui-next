/**
 * ------------------------------------------
 * ozi-attrs
 * ------------------------------------------
 * Ver: 1.2.1
 * 2026-11-30
 *
 * Responsabilidade:
 *   - Registro dos atributos `data-ozi-*` que o ozi-ui conhece (todos os plugins, num lugar só).
 *   - Aviso OZI-W001: atributo `data-ozi-*` desconhecido no DOM, com sugestão do nome certo
 *     ("você quis dizer data-ozi-select-required?"). É o erro mais comum de quem escreve o markup
 *     sem conhecer o plugin, humano ou IA: o código parece certo e nada acontece.
 *
 * Quando avisa (decisão #25 — só em desenvolvimento):
 *   1. `oziConf({ warnUnknown: true | false })` explícito vence sempre;
 *   2. senão, com `@oziScripts`, segue o APP_DEBUG do Laravel (boot tag `data-ozi-debug`,
 *      gravado em `OZI.appDebug` pelo core/ozi-assets-boot.js);
 *   3. senão (ozi.js standalone), liga em localhost, 127.0.0.1, ::1, *.localhost, *.test,
 *      *.local e file://. Visitante de site em produção nunca vê o aviso.
 *
 * Como varre:
 *   - Registra `core:attrs` no OZI.hooks.afterRender: roda no boot (fonte `dom`), a cada commit do
 *     Livewire e no `wire:navigate`, sempre no escopo que mudou. Sem OZI.hooks, varre no
 *     DOMContentLoaded.
 *   - Uma vez por elemento e atributo (WeakMap, regra R9): re-render não repete o aviso.
 *   - Varre o DOM inteiro do escopo, não só a raiz de cada componente: pega também erro no NOME do
 *     plugin (`data-ozi-selcet`) e atributo de plugin que nem foi carregado.
 *
 * O registro de um plugin COM manifesto ({tipo}/ozi-{nome}/ozi-{nome}.manifest.json, roadmap
 * ozi-ui-pronto-para-ia.md, N3) é gerado por `node tools/build-manifest.mjs` entre os marcadores
 * `// >>> manifest:{ns}` e `// <<< manifest:{ns}`: não editar à mão, editar o manifesto. O mesmo
 * script confere a deriva código × manifesto e roda no CI com `--check`. Desde a 2.11: select;
 * depois autocomplete, editor, validate e check (o loaddata tem manifesto, mas `data-zld-*` fica fora).
 * Os demais plugins seguem escritos à mão aqui até ganharem manifesto. Atributo novo num plugin
 * sem manifesto = entrada aqui, senão o aviso acusa o próprio ozi-ui (o aceite `aceite-attrs.html`
 * e a bateria inteira, que roda com o aviso ligado por estar em 127.0.0.1, pegam isso).
 *
 * Expõe: window.OziAttrs e OZI.attrs — { scan(root?), isKnown(name), suggest(name), enabled(),
 *        known(), meta(), gone(name), hintText(hint) }.
 *
 * Changelog:
 *   - 3.x (2026-12-24, K5 ozi-time): tipo `time` no manifesto (`HH:MM` ou `HH:MM:SS`, 24 h; inválido avisa e vale o
 *       padrão). Compartilhados novos do validate: `data-ozi-format-message`, `-range-message`, `-step-message`.
 *   - 3.x (2026-12-16, K4 ozi-alert): `"empty"` do manifesto também em `enum` (presença sem valor = um dos values).
 *   - 3.x (2026-12-15, porta dos satélites, #63 item 3): o `_registerManifest` de um namespace fora do registro
 *       gerado (plugin de satélite) põe os atributos da fatia no registro do W001 e varre a página de novo;
 *       atributo de satélite já no _pluginMap e ainda sem manifesto espera (no CDN o plugin chega depois da 1ª
 *       varredura). MOVED_PREFIXES: plugin que saiu do core para um satélite avisa "instale ozi-ui/<nome>"
 *       (API `moved(name)`). `data-ozi-satellites` (boot do @oziScripts) e `data-ozi-theme-css` (o <link> do
 *       OziConf._themeCss, achado do anel 2 do audio) entram nos internos. O manifesto
 *       completo de um satélite vem da URL da entrada (`manifest`).
 *   - 3.x (2026-12-11): `data-ozi-mark` (a <mark> do OZI.helpers.highlight) entra nos internos compartilhados:
 *       o scan do afterRender acusava OZI-W001 com a lista do autocomplete aberta (achado do anel 2).
 *   - 3.x (2026-12-08, versão = a do pacote, #57) — manifesto formato 2 em tempo de execução (#41 B34/B36,
 *       piloto ozi-toggle, etapa 2):
 *       - `_registerManifest(fatia)`: o plugin registra a fatia de execução embutida no seu JS pelo build
 *         (sem rede). `runtime(ns)` devolve a fatia.
 *       - `config(el, ns, withOrigin?)`: configuração resolvida no core, um lugar só para os padrões:
 *         atributo → pluginConf[ns][nome-do-atributo] (#41 B27) → padrão do manifesto. Atributo presente
 *         sem valor (`"empty"` do manifesto, ex.: data-ozi-toggle-slide) usa o pluginConf, se houver. Valor inválido
 *         avisa (#40 B11, OZI.helpers._devWarn, só em desenvolvimento) e usa o padrão.
 *       - `OZI.manifest(ns)` (público, B36): Promise do manifesto completo (o .json, buscado uma vez). A
 *         URL era calculada no ozi-inspect; agora mora aqui e o inspect usa esta.
 *   - v1.2.1: [I18N] a dica do atributo que saiu ("use receitas Alpine", no `data-ozi-copy`/`-paste`)
 *       saía em português nas 3 línguas: era o texto cru do GONE_PREFIXES. Agora `hintText()` a
 *       traduz (`attrs.hintAlpineRecipes`), como o `ozi:check` já fazia no terminal; o valor no
 *       registro (`hint: 'receitas Alpine'`) continua sendo a chave lida pelo build-manifest e pelo
 *       PHP. O OZI.inspect usa a mesma função.
 *       [I18N] o aviso do 1º scan (boot) saía inteiro em pt-BR em qualquer idioma: no ozi.js a
 *       varredura do boot roda antes do `OZI.lang.init()`, e sem `OZI.lang` o fallback era pt-BR fixo.
 *       Agora o fallback é o dicionário próprio no idioma do `oziConf({ lang })` (pt/pt-BR, en, es).
 *   - v1.2.0: `meta()` (namespaces, registro por plugin, compartilhados) e `gone(name)` (atributo
 *       que saiu, com versão e dica) na API, para o `OZI.inspect` (core/ozi-inspect.js, 2.13.0, N8)
 *       usar o mesmo registro e a mesma regra do aviso, sem duplicar. Aviso inalterado.
 *   - v1.1.7: registro do livewire gerado do manifesto do adapter (integrations/adapters/,
 *       2.11.9). Mesma lista. Agora todo registro por plugin sai de um manifesto; sobram à mão só
 *       SHARED_* e SPECIAL.
 *   - v1.1.6: registro do auth gerado do manifesto (2.11.8). Mesma lista que já estava escrita à
 *       mão (nenhum nome entra nem sai). Com ele, todos os plugins com `data-ozi-*` têm o registro gerado.
 *   - v1.1.5: registro do audio gerado do manifesto (2.11.7). Sai `preview` (saiu no ozi-audio
 *       4.2.0, pacote 2.2.0), que o registro manual aceitava calado; agora avisa que saiu (SPECIAL).
 *       `bg` fica: é lido pelo CSS do skin clarity (`"readBy": "css"` no manifesto).
 *   - v1.1.4: registro do toggle gerado do manifesto (2.11.6). Mesma lista que já estava escrita à
 *       mão (nenhum nome entra nem sai).
 *   - v1.1.3: registro do search gerado do manifesto (2.11.5). Mesma lista que já estava escrita à
 *       mão (nenhum nome entra nem sai).
 *   - v1.1.2: registro do check gerado do manifesto (2.11.4). Saem `all` e `enabled`, que o
 *       ozi-check não lê desde a 2.2.0 e o aviso aceitava calado; agora avisam com a resposta pronta
 *       (`data-ozi-check-enabled` → `-switch`, `data-ozi-check-all` → `-group`, no SPECIAL).
 *   - v1.1.1: registros do autocomplete (2.11.2) e do editor (2.11.3) gerados dos manifestos. No
 *       editor, duas correções de classificação: `data-ozi-editor-counter` (escrito por quem usa,
 *       liga o contador) passa de interno a autor e entra nas sugestões; `data-ozi-editor-type` (o
 *       plugin grava no wrapper) passa de autor a interno e deixa de ser sugerido. Sai a constante
 *       BREAKPOINTS (o manifesto declara a família `tools-{bp}`).
 *   - v1.1.0: [FEAT] registro do select gerado do ozi-select.manifest.json (ozi-ui/core 2.11.0,
 *       N3). Única mudança de comportamento: `data-ozi-select-footer` (o `<template>` do rodapé,
 *       escrito por quem usa o plugin) passa de interno a atributo de autor e entra nas sugestões.
 *   - v1.0.0: [FEAT] criado (ozi-ui/core 2.10.0, N1 do roadmap "pronto para IA").
 */

(function (window, document) {
    'use strict';

    if (window.OziAttrs) return;

    var DOCS_URL = 'https://oziui.com/docs/warnings#ozi-w001';

    // ─────────────────────────────────────────────
    // [1] REGISTRO
    // author:   o que o desenvolvedor escreve no markup (entra nas sugestões)
    // internal: o que os plugins escrevem no DOM que eles mesmos geram (conhecido, nunca sugerido)
    // Sufixo '' = a chave do próprio plugin (`data-ozi-select="key"`).
    // ─────────────────────────────────────────────

    var REGISTRY = {
        // >>> manifest:select — gerado de components/ozi-select/ozi-select.manifest.json por tools/build-manifest.mjs; não editar à mão
        select: {
            author: ['', 'as', 'check', 'class-control', 'class-dropdown', 'class-feedback',
                'class-footer', 'class-option', 'class-search', 'class-tag', 'creatable',
                'creatable-label', 'creatable-sublabel', 'disabled', 'footer', 'footer-call',
                'footer-icon', 'footer-label', 'image-dimension', 'list', 'load-cache',
                'load-delay', 'load-item-name', 'load-method', 'load-min', 'load-page-param',
                'load-param', 'load-url', 'log', 'multiple', 'multiple-count', 'multiple-group',
                'multiple-label', 'options', 'required', 'required-message', 'search-icon',
                'search-placeholder', 'submit-extra', 'submit-mode', 'submit-name', 'template',
                'value-icon', 'value-placeholder', 'zld-delay', 'zld-item-name', 'zld-log',
                'zld-method', 'zld-min', 'zld-param', 'zld-url'],
            internal: ['action', 'creatable-option', 'generated-hidden']
        },
        // <<< manifest:select
        // >>> manifest:autocomplete — gerado de components/ozi-autocomplete/ozi-autocomplete.manifest.json por tools/build-manifest.mjs; não editar à mão
        autocomplete: {
            author: ['', 'as', 'class-dropdown', 'class-empty', 'class-feedback', 'class-mark',
                'class-option', 'free', 'hidden-name', 'load-cache', 'load-delay', 'load-item-name',
                'load-method', 'load-min', 'load-page-param', 'load-param', 'load-url', 'log',
                'msg-empty', 'msg-search', 'options', 'required', 'required-message', 'unique',
                'unique-message', 'zld-delay', 'zld-log', 'zld-method', 'zld-min', 'zld-param',
                'zld-url'],
            internal: ['hidden']
        },
        // <<< manifest:autocomplete
        // >>> manifest:time — gerado de components/ozi-time/ozi-time.manifest.json por tools/build-manifest.mjs; não editar à mão
        time: {
            author: ['', 'class-dropdown', 'class-option', 'class-option-duration', 'class-toggle',
                'duration', 'exclude', 'hint-message', 'list', 'max', 'min', 'overnight', 'seconds',
                'start', 'step', 'total'],
            internal: ['hint', 'live']
        },
        // <<< manifest:time
        // >>> manifest:editor — gerado de components/ozi-editor/ozi-editor.manifest.json por tools/build-manifest.mjs; não editar à mão
        editor: {
            author: ['class', 'class-button', 'class-content', 'class-counter', 'class-feedback',
                'class-footer', 'class-group', 'class-popover', 'class-source', 'class-toolbar',
                'counter', 'ctrl-enter', 'disabled', 'height', 'html', 'log', 'maxlength', 'md',
                'placeholder', 'required', 'required-message', 'sanitize', 'theme', 'tools',
                'tools-lg', 'tools-md', 'tools-scroll', 'tools-scroll-lg', 'tools-scroll-md',
                'tools-scroll-sm', 'tools-scroll-xl', 'tools-scroll-xxl', 'tools-sm', 'tools-xl',
                'tools-xxl', 'uicolor', 'upload-url'],
            internal: ['collapse-id', 'collapse-panel', 'image-align', 'image-align-icon',
                'image-align-pending', 'image-alt-input', 'image-apply', 'image-file-input',
                'image-filename', 'image-height-input', 'image-remove', 'image-url-input',
                'image-width-input', 'link-apply', 'link-input', 'link-remove', 'popover-id',
                'popover-wrap', 'scroll-dir', 'swatch', 'swatch-custom', 'swatch-none',
                'table-action', 'table-apply', 'table-col', 'table-cols', 'table-grid',
                'table-header', 'table-panel', 'table-row', 'table-rows', 'table-size-label',
                'tool', 'tool-blocked', 'tool-pending', 'toolbar-bp', 'toolbar-bp-until', 'type']
        },
        // <<< manifest:editor
        // >>> manifest:auth — gerado de components/ozi-auth/ozi-auth.manifest.json por tools/build-manifest.mjs; não editar à mão
        auth: {
            author: ['check', 'class', 'class-caps', 'class-dropdown', 'class-dropdown-item',
                'class-generate', 'class-meter', 'class-toggle', 'confirm', 'disable', 'dropdown',
                'generate', 'list-id', 'mail', 'meter', 'optional', 'pass', 'pass-max', 'pass-min',
                'submit', 'toggle', 'user', 'user-caracter', 'user-min'],
            internal: []
        },
        // <<< manifest:auth
        // >>> manifest:check — gerado de components/ozi-check/ozi-check.manifest.json por tools/build-manifest.mjs; não editar à mão
        check: {
            author: ['group', 'item', 'max', 'min', 'min-message', 'scope', 'switch'],
            internal: ['limited']
        },
        // <<< manifest:check
        // >>> manifest:search — gerado de components/ozi-search/ozi-search.manifest.json por tools/build-manifest.mjs; não editar à mão
        search: {
            author: ['', 'col-class', 'container', 'group', 'highlight', 'match', 'min',
                'no-filter', 'pagination', 'pagination-id', 'row-class', 'status', 'words'],
            internal: []
        },
        // <<< manifest:search
        // >>> manifest:alert — gerado de behaviors/ozi-alert/ozi-alert.manifest.json por tools/build-manifest.mjs; não editar à mão
        alert: {
            author: ['', 'class-close', 'close', 'dismissible'],
            internal: []
        },
        // <<< manifest:alert
        // >>> manifest:confirm — gerado de behaviors/ozi-confirm/ozi-confirm.manifest.json por tools/build-manifest.mjs; não editar à mão
        confirm: {
            author: ['', 'cancel', 'icon', 'ok', 'title', 'variant'],
            internal: []
        },
        // <<< manifest:confirm
        // >>> manifest:toggle — gerado de behaviors/ozi-toggle/ozi-toggle.manifest.json por tools/build-manifest.mjs; não editar à mão
        toggle: {
            author: ['content', 'hide', 'icon', 'options', 'show', 'slide', 'trigger'],
            internal: []
        },
        // <<< manifest:toggle
        // >>> manifest:load — gerado de modules/ozi-load/ozi-load.manifest.json por tools/build-manifest.mjs; não editar à mão
        load: {
            author: ['api', 'cancel-message', 'catch-group-id', 'catch-item-name', 'destiny-append',
                'destiny-before', 'destiny-id', 'expect-json', 'form-busy', 'form-clear', 'json',
                'log', 'mode', 'mode-method', 'mode-page-target', 'timeout', 'url'],
            internal: ['busy', 'disabled', 'show-errors', 'valid']
        },
        // <<< manifest:load
        // >>> manifest:livewire — gerado de integrations/adapters/ozi-livewire.manifest.json por tools/build-manifest.mjs; não editar à mão
        livewire: {
            author: ['args', 'call', 'defer', 'model', 'native', 'options', 'options-event',
                'text-model', 'value'],
            internal: ['bound', 'last-value']
        },
        // <<< manifest:livewire
        // >>> manifest:validate — gerado de modules/ozi-validate/ozi-validate.manifest.json por tools/build-manifest.mjs; não editar à mão
        validate: {
            author: ['', 'group'],
            internal: ['feedback']
        },
        // <<< manifest:validate
        // >>> manifest:suggest — gerado de modules/ozi-suggest/ozi-suggest.manifest.json por tools/build-manifest.mjs; não editar à mão
        suggest: {
            author: [],
            internal: []
        },
        // <<< manifest:suggest
        // >>> manifest:layer — gerado de modules/ozi-layer/ozi-layer.manifest.json por tools/build-manifest.mjs; não editar à mão
        layer: {
            author: [],
            internal: ['host', 'item', 'state']
        },
        // <<< manifest:layer
        // >>> manifest:notify — gerado de modules/ozi-notify/ozi-notify.manifest.json por tools/build-manifest.mjs; não editar à mão
        notify: {
            author: [],
            internal: ['position']
        },
        // <<< manifest:notify
        // >>> manifest:modal — gerado de components/ozi-modal/ozi-modal.manifest.json por tools/build-manifest.mjs; não editar à mão
        modal: {
            author: ['', 'class-body', 'class-close', 'class-footer', 'class-header', 'class-panel',
                'class-title', 'close', 'icon', 'id', 'keep', 'open', 'scroll', 'size', 'static',
                'title'],
            internal: []
        },
        // <<< manifest:modal
        // >>> manifest:sidebar — gerado de components/ozi-sidebar/ozi-sidebar.manifest.json por tools/build-manifest.mjs; não editar à mão
        sidebar: {
            author: ['', 'class-body', 'class-close', 'class-footer', 'class-header', 'class-panel',
                'class-title', 'close', 'height', 'icon', 'id', 'keep', 'no-backdrop', 'open',
                'position', 'static', 'title', 'width'],
            internal: []
        },
        // <<< manifest:sidebar
    };

    // atributos sem namespace de plugin (lidos por mais de um, ou pelo core)
    var SHARED_AUTHOR   = ['data-ozi-required', 'data-ozi-required-message', 'data-ozi-theme',
        'data-ozi-theme-mode', 'data-ozi-skin',
        // [3.x B13] só CSS, sem plugin: o badge e o card (components/ozi-badge, ozi-card)
        'data-ozi-badge', 'data-ozi-card',
        // [3.x] ozi-validate camada 2 (V6, V9, V10): o build-manifest reprova se um "shared" faltar aqui
        'data-ozi-error', 'data-ozi-field', 'data-ozi-match', 'data-ozi-email-message', 'data-ozi-url-message',
        'data-ozi-number-message', 'data-ozi-minlength-message', 'data-ozi-maxlength-message',
        'data-ozi-min-message', 'data-ozi-max-message', 'data-ozi-pattern-message', 'data-ozi-match-message',
        // [3.x K5 camada 1, ponto 6] regras novas do validate (formato, faixa noturna, passo)
        'data-ozi-format-message', 'data-ozi-range-message', 'data-ozi-step-message',
        // [3.x K5 camada 2, ponto 3d] faixa bloqueada do ozi-time
        'data-ozi-exclude-message',
        // [3.x K5 camada 3, ponto 4b] fim depois do início (ozi-time `-start`)
        'data-ozi-after-message'];
    var SHARED_INTERNAL = ['data-ozi-base', 'data-ozi-locale', 'data-ozi-debug', 'data-ozi-used', 'data-ozi-satellites', 'data-ozi-component-hidden', 'data-ozi-group',
        'data-ozi-group-toggle', 'data-ozi-heading', 'data-ozi-class', 'data-ozi-img-tmp', 'data-ozi-page',
        // [3.x #49 A9] a <mark> do OZI.helpers.highlight (search, autocomplete). Achado do anel 2 do autocomplete: o
        // scan do afterRender (morph do Livewire) via a lista aberta e acusava OZI-W001
        'data-ozi-mark',
        // [3.x #63] o <link> do CSS de um plugin por tema (OziConf._themeCss). Achado do anel 2 do audio: a varredura
        // depois do wire:navigate via o link no <head> e acusava OZI-W001
        'data-ozi-theme-css',
        // [3.x B47] a folha do OZI posta na camada do Tailwind (OziConf [7c]; @oziStyles) e o valor do servidor no boot
        'data-ozi-css', 'data-ozi-css-js', 'data-ozi-css-layer',
        // [3.x] config('ozi-ui.theme'): o tema para o boot e as folhas dele no @oziStyles (OziConf [7d])
        'data-ozi-preset', 'data-ozi-theme-file',
        // [3.x B13] escrito pelo <x-ozi-select>: valor inicial que não está nas opções (o select avisa)
        'data-ozi-missing'];

    // nomes que existiram ou que parecem certos, com a resposta pronta
    var SPECIAL = {
        'data-ozi-editor': { suggest: ['data-ozi-editor-html', 'data-ozi-editor-md'] },
        // [1.1.2] renomeados no ozi-check 2.2.0
        'data-ozi-check-enabled': { suggest: ['data-ozi-check-switch'] },
        'data-ozi-check-all': { suggest: ['data-ozi-check-group'] },
        'data-ozi-search-menu': { gone: '2.0' },
        // [3.x #47 S-b] outro nome do -words na 2.x; saiu (autor 09/12)
        'data-ozi-search-multi': { suggest: ['data-ozi-search-words'] },
        // [3.x #48] o modo legacy do envio do select saiu (autor 10/12): ficam value e value-label + submit-extra
        'data-ozi-select-submit-fields': { gone: '3.0' },
        // [1.1.5] saiu no ozi-audio 4.2.0 (pacote 2.2.0); o registro manual ainda o aceitava
        'data-ozi-audio-preview': { gone: '2.2' }
    };
    var GONE_PREFIXES = [
        { prefix: 'data-ozi-copy', since: '2.0', hint: 'receitas Alpine' },
        { prefix: 'data-ozi-paste', since: '2.0', hint: 'receitas Alpine' }
    ];
    // [3.x, porta dos satélites] plugin que saiu do core para um satélite: atributo com o prefixo e sem o
    // satélite carregado avisa "instale o pacote" (não o "desconhecido"). Único lugar em que o core cita um
    // satélite pelo nome; o build-manifest leva a tabela para o ozi-attrs.json (ozi:check e ozi:upgrade).
    // Só vale quando o namespace não está no registro: enquanto o plugin mora no core, não avisa.
    var MOVED_PREFIXES = [
        { prefix: 'data-ozi-audio', package: 'ozi-device/audio', since: '3.0' }
    ];

    var _known  = {};   // nome -> true
    var _author = [];   // pool de sugestões

    Object.keys(REGISTRY).forEach(function (ns) {
        var base = 'data-ozi-' + ns;
        REGISTRY[ns].author.forEach(function (s) {
            var n = s ? base + '-' + s : base;
            _known[n] = true; _author.push(n);
        });
        REGISTRY[ns].internal.forEach(function (s) { _known[base + '-' + s] = true; });
    });
    SHARED_AUTHOR.forEach(function (n) { _known[n] = true; _author.push(n); });
    SHARED_INTERNAL.forEach(function (n) { _known[n] = true; });


    // ─────────────────────────────────────────────
    // [2] MENSAGENS (pt-BR / en / es)
    // Registradas no OZI.lang quando ele existe; sem ele, pt-BR (regra R11).
    // ─────────────────────────────────────────────

    var DICT = {
        'pt-BR': { attrs: {
            unknown:    'OZI-W001 atributo desconhecido "{name}".',
            didYouMean: 'Você quis dizer {list}?',
            or:         ' ou ',
            gone:       'Ele saiu na {since}.',
            goneHint:   'Ele saiu na {since}; use {hint}.',
            hintAlpineRecipes: 'receitas Alpine',
            moved:      'O plugin saiu do core na {since} e virou o satélite {package}: instale com "composer require {package}" (ou, sem Laravel, o oziConf({ satellites })).',
            more:       'Lista de atributos: {url}'
        } },
        'en': { attrs: {
            unknown:    'OZI-W001 unknown attribute "{name}".',
            didYouMean: 'Did you mean {list}?',
            or:         ' or ',
            gone:       'It was removed in {since}.',
            goneHint:   'It was removed in {since}; use {hint}.',
            hintAlpineRecipes: 'Alpine recipes',
            moved:      'The plugin left the core in {since} and became the satellite {package}: install it with "composer require {package}" (or, without Laravel, oziConf({ satellites })).',
            more:       'Attribute list: {url}'
        } },
        'es': { attrs: {
            unknown:    'OZI-W001 atributo desconocido "{name}".',
            didYouMean: '¿Quiso decir {list}?',
            or:         ' o ',
            gone:       'Se eliminó en la {since}.',
            goneHint:   'Se eliminó en la {since}; use {hint}.',
            hintAlpineRecipes: 'recetas de Alpine',
            moved:      'El plugin salió del core en la {since} y pasó a ser el satélite {package}: instálelo con "composer require {package}" (o, sin Laravel, oziConf({ satellites })).',
            more:       'Lista de atributos: {url}'
        } }
    };

    var _dictRegistered = false;
    function _registerDict() {
        var lang = window.OZI && window.OZI.lang;
        if (_dictRegistered || !lang || typeof lang.register !== 'function') return;
        Object.keys(DICT).forEach(function (l) { lang.register(l, DICT[l]); });
        _dictRegistered = true;
    }

    function _interp(str, p) {
        return String(str).replace(/\{(\w+)\}/g, function (m, k) { return p && p[k] !== undefined ? p[k] : m; });
    }

    // [1.2.1] dica do GONE_PREFIXES → chave de mensagem (o valor do registro é lido pelo PHP como chave)
    var HINT_KEYS = { 'receitas Alpine': 'hintAlpineRecipes' };
    function _hintText(hint) {
        var k = HINT_KEYS[hint];
        return k ? _t(k) : String(hint || '');
    }

    function _t(key, params) {
        _registerDict();
        var lang = window.OZI && window.OZI.lang;
        var full = 'attrs.' + key;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(full, params);
            if (v && v !== full) return v;
        }
        // [1.2.1] OZI.lang ainda não pronto (a varredura do boot roda antes do lang.init no ozi.js):
        // o dicionário próprio no idioma da configuração, não pt-BR fixo
        var d = DICT[_confLocale()] || DICT['pt-BR'];
        return _interp(d.attrs[key] !== undefined ? d.attrs[key] : DICT['pt-BR'].attrs[key], params);
    }

    function _confLocale() {
        var c = (window.OziConf && typeof window.OziConf.get === 'function' && window.OziConf.get()) ||
                (window.OZI && window.OZI.conf) || {};
        var l = String(c.lang || '');
        if (DICT[l]) return l;
        var p = l.split(/[-_]/)[0].toLowerCase();
        return p === 'pt' ? 'pt-BR' : (DICT[p] ? p : 'pt-BR');
    }


    // ─────────────────────────────────────────────
    // [3] QUANDO AVISAR (decisão #25)
    // ─────────────────────────────────────────────

    function _isDevHost() {
        var loc = window.location || {};
        if (loc.protocol === 'file:') return true;
        var h = String(loc.hostname || '').toLowerCase();
        if (h === 'localhost' || h === '127.0.0.1' || h === '::1' || h === '[::1]') return true;
        return /\.(localhost|test|local)$/.test(h);
    }

    function enabled() {
        var OZI  = window.OZI || {};
        var conf = OZI.conf || (window.OziConf && window.OziConf.get && window.OziConf.get()) || {};
        if (conf.warnUnknown === true || conf.warnUnknown === false) return conf.warnUnknown;
        if (OZI.appDebug === true || OZI.appDebug === false) return OZI.appDebug;
        return _isDevHost();
    }


    // ─────────────────────────────────────────────
    // [4] SUGESTÃO
    // ─────────────────────────────────────────────

    function _distance(a, b) {
        if (a === b) return 0;
        var prev = [], cur, i, j;
        for (j = 0; j <= b.length; j++) prev[j] = j;
        for (i = 1; i <= a.length; i++) {
            cur = [i];
            for (j = 1; j <= b.length; j++) {
                cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1,
                    prev[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1));
            }
            prev = cur;
        }
        return prev[b.length];
    }

    function _namespace(name) {
        var rest = name.slice('data-ozi-'.length);
        var ns = rest.split('-')[0];
        return REGISTRY[ns] ? ns : '';
    }

    /** Nomes certos para um nome errado (vazio = sem sugestão). */
    function suggest(name) {
        name = String(name || '').toLowerCase();
        if (SPECIAL[name] && SPECIAL[name].suggest) return SPECIAL[name].suggest.slice();

        // 1. falta ou sobra o `zld-` da busca remota (`data-ozi-autocomplete-url`): regra exata,
        //    vem antes da aproximada (`-url` está a 3 letras de `-as` e de `-log`)
        var ns   = _namespace(name);
        var base = ns ? 'data-ozi-' + ns + '-' : '';
        var tail = ns ? name.slice(base.length) : '';
        if (ns && tail) {
            var alt = tail.indexOf('zld-') === 0 ? base + tail.slice(4) : base + 'zld-' + tail;
            if (_author.indexOf(alt) > -1) return [alt];
        }

        // 2. erro de digitação: distância de edição <= 2, só os mais próximos
        var best = 3, hits = [];
        _author.forEach(function (n) {
            if (Math.abs(n.length - name.length) > 2) return;
            var d = _distance(name, n);
            if (d > 2) return;
            if (d < best) { best = d; hits = [n]; }
            else if (d === best) hits.push(n);
        });
        if (hits.length && hits.length <= 3) return hits;

        if (ns) {
            // 3. o fim do nome bate com um atributo do mesmo plugin (`-placeholder`)
            if (tail) {
                var ends = _author.filter(function (n) {
                    return n.indexOf(base) === 0 && n !== name && (n.slice(-(tail.length + 1)) === '-' + tail);
                });
                if (ends.length && ends.length <= 3) return ends;
            }
        }
        return [];
    }

    function _gone(name) {
        if (SPECIAL[name] && SPECIAL[name].gone) return { since: SPECIAL[name].gone };
        for (var i = 0; i < GONE_PREFIXES.length; i++) {
            var g = GONE_PREFIXES[i];
            if (name === g.prefix || name.indexOf(g.prefix + '-') === 0) return g;
        }
        return null;
    }

    /** [3.x] atributo de plugin que virou satélite, com o satélite ausente: { prefix, package, since } ou null */
    function _moved(name) {
        for (var i = 0; i < MOVED_PREFIXES.length; i++) {
            var g = MOVED_PREFIXES[i];
            if (name !== g.prefix && name.indexOf(g.prefix + '-') !== 0) continue;
            return REGISTRY[g.prefix.slice('data-ozi-'.length)] ? null : g;
        }
        return null;
    }

    /**
     * [3.x] namespace de um satélite já no _pluginMap e cujo plugin ainda não registrou o manifesto (no CDN ele
     * chega depois da 1ª varredura): os atributos dele esperam; o registro do manifesto varre de novo.
     */
    function _pending(name) {
        var ns = String(name).slice('data-ozi-'.length).split('-')[0];
        if (!ns || REGISTRY[ns]) return false;
        var map = {};
        try { map = (window.OziConf && window.OziConf.getPluginMap && window.OziConf.getPluginMap()) || {}; } catch (e) {}
        return !!(map[ns] && map[ns].satellite);
    }

    function isKnown(name) { return !!_known[String(name || '').toLowerCase()]; }


    // ─────────────────────────────────────────────
    // [5] VARREDURA
    // ─────────────────────────────────────────────

    var _warned = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
    var _count  = 0;   // avisos emitidos (o scan() devolve quantos foram novos)

    function _warnOnce(el, name) {
        if (_warned) {
            var seen = _warned.get(el);
            if (!seen) { seen = {}; _warned.set(el, seen); }
            if (seen[name]) return;
            seen[name] = true;
        }
        _count++;

        var ns   = _namespace(name);
        var tag  = ns ? '[OZI:' + ns + ']' : '[OZI]';
        var msg  = tag + ' ' + _t('unknown', { name: name });
        var gone = _gone(name);
        var moved = gone ? null : _moved(name);
        if (moved) {
            msg = '[OZI:' + moved.prefix.slice('data-ozi-'.length) + '] ' + _t('unknown', { name: name }) + ' ' +
                  _t('moved', { since: moved.since, package: moved.package });
        } else if (gone) {
            msg += ' ' + (gone.hint ? _t('goneHint', { since: gone.since, hint: _hintText(gone.hint) })
                                    : _t('gone', { since: gone.since }));
        } else {
            var s = suggest(name);
            if (s.length) {
                msg += ' ' + _t('didYouMean', {
                    list: s.map(function (n) { return '"' + n + '"'; }).join(_t('or'))
                });
            }
        }
        msg += ' ' + _t('more', { url: DOCS_URL });
        console.warn(msg, el);
    }

    // [3.x, #42 item 1, B17] o que a varredura do app achou (o OziAssets.php manda em desenvolvimento, quando carrega
    // tudo): um atributo de plugin que ela não viu é um plugin que faltaria em produção
    var _used = null;

    function _compare(el, name) {
        var h = _helpersDev(), key = name === 'data-ozi-editor-md' ? 'editor-md' : null;
        if (!key) {
            var ns = name.slice(9).split('-')[0];
            if (!REGISTRY[ns]) return;   // compartilhado: é do validate, que entra sempre
            key = ns === 'livewire' ? 'livewire-adapter' : ns;
        }
        if (!h || _used.indexOf(key) > -1) return;
        var fix = "@oziScripts([..., '" + key + "'])";
        h._devWarn('scan:' + key, {
            'pt-BR': name + " está nesta página, mas a leitura do app não o encontrou. Em produção (APP_DEBUG=false) o plugin '" + key + "' não seria carregado. Use " + fix + ", ou 'scripts' => 'all' em config/ozi-ui.php.",
            en:      name + " is on this page, but the app scan did not find it. In production (APP_DEBUG=false) the plugin '" + key + "' would not be loaded. Use " + fix + ", or 'scripts' => 'all' in config/ozi-ui.php.",
            es:      name + " está en esta página, pero la lectura de la app no lo encontró. En producción (APP_DEBUG=false) el plugin '" + key + "' no se cargaría. Use " + fix + ", o 'scripts' => 'all' en config/ozi-ui.php."
        }, '');
    }

    function _checkEl(el) {
        var attrs = el.attributes;
        if (!attrs) return;
        for (var i = 0; i < attrs.length; i++) {
            var name = attrs[i].name;
            if (name.indexOf('data-ozi-') !== 0) continue;
            if (_known[name]) { if (_used) _compare(el, name); continue; }
            if (_pending(name)) continue;   // [3.x] satélite a caminho: a varredura do registro dele confere
            _warnOnce(el, name);
        }
    }

    /** Varre `root` (Element ou document; padrão: document). Não faz nada fora de dev. */
    function scan(root) {
        if (!enabled()) return 0;
        root = root && root.nodeType ? root : document;
        var before = _count;
        if (root.nodeType === 1) _checkEl(root);
        var all = root.querySelectorAll ? root.querySelectorAll('*') : [];
        for (var i = 0; i < all.length; i++) _checkEl(all[i]);
        return _count - before;
    }


    // ─────────────────────────────────────────────
    // [6] EXPOSIÇÃO + BOOT
    // ─────────────────────────────────────────────

    // ─────────────────────────────────────────────
    // [3.x] MANIFESTO EM TEMPO DE EXECUÇÃO (formato 2, #41 B34/B36)
    // ─────────────────────────────────────────────

    var _runtime   = {};      // ns → fatia de execução (registrada pelo plugin)
    var _fullCache = {};      // ns → Promise do manifesto completo
    var _attrsBase = (function () {
        var me  = document.currentScript;
        var src = me && me.src ? String(me.src) : '';
        var i   = src.indexOf('core/ozi-attrs.js');
        return i > -1 ? src.slice(0, i) : null;
    })();

    function _helpersDev() {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        return h && typeof h._devWarn === 'function' ? h : null;
    }

    /**
     * [3.x, porta dos satélites] namespace que não veio no REGISTRY gerado (plugin de satélite): os atributos da
     * fatia entram no registro do OZI-W001 (`attributes` = de autor; `internal` = nomes completos) e a página é
     * varrida de novo, para conferir o que esperou (_pending). Namespace do core não muda: o gerado é a fonte.
     */
    function _addNamespace(slice) {
        var ns = slice.namespace;
        if (REGISTRY[ns] || !/^[a-z]+$/.test(ns)) return false;
        var base = 'data-ozi-' + ns, author = [], internal = [];
        (slice.attributes || []).forEach(function (a) {
            if (!a || !a.name || a.name.indexOf('{') > -1) return;
            if (a.name !== base && a.name.indexOf(base + '-') !== 0) return;   // compartilhado não entra
            author.push(a.name === base ? '' : a.name.slice(base.length + 1));
        });
        (slice.internal || []).forEach(function (n) {
            if (String(n).indexOf(base + '-') === 0) internal.push(String(n).slice(base.length + 1));
        });
        REGISTRY[ns] = { author: author, internal: internal };
        author.forEach(function (s) { var n = s ? base + '-' + s : base; _known[n] = true; _author.push(n); });
        internal.forEach(function (s) { _known[base + '-' + s] = true; });
        return true;
    }

    function registerManifest(slice) {
        if (!slice || !slice.namespace || slice.format !== 2) return false;
        if (_addNamespace(slice) && document.readyState !== 'loading') {
            // a 1ª varredura já pode ter passado; antes do DOMContentLoaded ela ainda vai rodar
            try { scan(document); } catch (e) {}
        }
        _runtime[slice.namespace] = slice;
        if (typeof api !== 'undefined' && typeof api._onManifest === 'function') {
            try { api._onManifest(slice); } catch (e) {}
        }
        return true;
    }

    function runtime(ns) { return _runtime[ns] || null; }

    var INVALID = {
        'pt-BR': '{attr}="{v}" inválido ({expected}); usando {fallback}.',
        'en':    '{attr}="{v}" is invalid ({expected}); using {fallback}.',
        'es':    '{attr}="{v}" no es válido ({expected}); usando {fallback}.'
    };
    var EXPECTED = {
        'int':  { 'pt-BR': 'inteiro', 'en': 'integer', 'es': 'entero' },
        'bool': { 'pt-BR': 'true/false', 'en': 'true/false', 'es': 'true/false' },
        'enum': { 'pt-BR': 'um de: ', 'en': 'one of: ', 'es': 'uno de: ' }
    };

    function _fallbackOf(a, present) {
        if (present && a.empty !== undefined) return a.empty;
        return a.default === undefined ? null : a.default;
    }

    /** Converte o texto do atributo pelo tipo. { ok, value } */
    function _typed(a, raw) {
        var v = String(raw == null ? '' : raw).trim();
        switch (a.type) {
            case 'int':
                if (v === '' && a.empty !== undefined) return { ok: true, value: a.empty, empty: true };
                if (!/^-?\d+$/.test(v)) return { ok: false };
                var n = parseInt(v, 10);
                if (a.min !== undefined && n < a.min) return { ok: false };
                return { ok: true, value: n };
            case 'flag':
                return { ok: true, value: true };
            case 'time':
                // [3.x K5] hora HH:MM (ou HH:MM:SS) em 24 h; o resto avisa e vale o padrão (ponto 4e)
                return /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v) ? { ok: true, value: v } : { ok: false };
            case 'duration':
                // [3.x K5 camada 3] duração: sem teto de 24 h, sinal opcional (44:00, -10:00)
                return /^-?\d{2,6}:[0-5]\d(:[0-5]\d)?$/.test(v) ? { ok: true, value: v } : { ok: false };
            case 'bool':
                if (v === '' || TRUE_WORDS[v.toLowerCase()]) return { ok: true, value: true };
                if (FALSE_WORDS[v.toLowerCase()]) return { ok: true, value: false };
                return { ok: false };
            case 'enum':
                // [3.x K4] presença sem valor ("empty" do manifesto): data-ozi-alert = info
                if (v === '' && a.empty !== undefined) return { ok: true, value: a.empty, empty: true };
                return (a.values || []).indexOf(v) > -1 ? { ok: true, value: v } : { ok: false };
            default:
                return { ok: true, value: v };
        }
    }
    var TRUE_WORDS  = { 'true': 1, '1': 1, 'yes': 1, 'on': 1 };
    var FALSE_WORDS = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    function _warnInvalid(ns, a, raw, fallback) {
        var h = _helpersDev();
        if (!h) return;
        var text = {};
        Object.keys(INVALID).forEach(function (l) {
            var exp = EXPECTED[a.type] ? EXPECTED[a.type][l] + (a.type === 'enum' ? (a.values || []).join(', ') : '') : a.type;
            if (a.type === 'int' && a.min !== undefined) exp += ' ≥ ' + a.min;
            text[l] = INVALID[l].replace('{attr}', a.name).replace('{v}', String(raw)).replace('{expected}', exp)
                                .replace('{fallback}', fallback === null ? '—' : String(fallback));
        });
        h._devWarn('invalid:' + a.name + '=' + String(raw), text, ns);
    }

    /**
     * Configuração resolvida de `el` para o plugin `ns`, pela fatia do manifesto:
     * atributo → pluginConf[ns][chave] → padrão. Chave = nome do atributo sem o prefixo
     * `data-ozi-{ns}-` (#41 B27). Famílias `{x}` ficam de fora (o plugin lê as variantes).
     * @returns {object|null} valores; com withOrigin, { values, origin } (attribute|pluginConf|default)
     */
    function config(el, ns, withOrigin) {
        var m = _runtime[ns];
        if (!m || !el || !el.getAttribute) return null;
        var base   = 'data-ozi-' + ns;
        var conf   = (window.OZI && window.OZI.conf) || {};
        var pc     = (conf.pluginConf && conf.pluginConf[ns]) || {};
        var values = {}, origin = {};
        (m.attributes || []).forEach(function (a) {
            if (a.name.indexOf('{') > -1) return;
            var key = a.name === base ? ns : a.name.slice(base.length + 1);
            if (el.hasAttribute(a.name)) {
                var raw = el.getAttribute(a.name);
                // [3.x K5 camada 3] "wide" num atributo `time`: com esse outro atributo no elemento, vale duração
                var at = (a.type === 'time' && a.wide && el.hasAttribute(a.wide)) ? { name: a.name, type: 'duration' } : a;
                var r = _typed(at, raw);
                // presença sem valor ("empty"): o padrão do site (pluginConf) vence o do manifesto
                if (r.ok && r.empty && Object.prototype.hasOwnProperty.call(pc, key)) {
                    var re = (typeof pc[key] === 'string') ? _typed(a, pc[key]) : { ok: true, value: pc[key] };
                    if (re.ok) { values[key] = re.value; origin[key] = 'pluginConf'; return; }
                }
                if (r.ok) { values[key] = r.value; origin[key] = 'attribute'; return; }
                var fb = _fallbackOf(a, true);
                _warnInvalid(ns, a, raw, fb);
                values[key] = fb; origin[key] = 'default';
                return;
            }
            if (Object.prototype.hasOwnProperty.call(pc, key)) {
                var pv = pc[key];
                var rp = (typeof pv === 'string') ? _typed(a, pv) : { ok: true, value: pv };
                if (rp.ok) { values[key] = rp.value; origin[key] = 'pluginConf'; return; }
            }
            values[key] = (a.type === 'flag' && a.default === undefined) ? false : _fallbackOf(a, false);
            origin[key] = 'default';
        });
        return withOrigin ? { values: values, origin: origin } : values;
    }

    /** URL do manifesto completo (.json ao lado do plugin). */
    function _manifestUrl(ns) {
        var conf = (window.OziConf && window.OziConf.get && (function () { try { return window.OziConf.get(); } catch (e) { return null; } })())
                || (window.OZI && window.OZI.conf) || {};
        var base = String((conf.core && conf.core.urlBase) || _attrsBase || './plugins/ozi-ui/').replace(/\/?$/, '/');
        var name = 'ozi-' + ns + '.manifest.json';
        if (ns === 'livewire') return base + 'integrations/adapters/' + name;
        var map = {};
        try { map = (window.OziConf && window.OziConf.getPluginMap && window.OziConf.getPluginMap()) || {}; } catch (e) {}
        var entry = map[ns];
        if (!entry || !entry.js) return null;
        // [3.x] satélite: o descritor diz onde está o manifesto (URL inteira, base do satélite)
        if (entry.manifest) return entry.manifest;
        var dir = entry.js.replace(/\/[^\/]+$/, '');
        if (/\/js$/.test(dir)) dir = dir.replace(/\/js$/, '');
        return base + dir + '/' + name;
    }

    /**
     * OZI.manifest(ns) — público (B36): Promise do manifesto completo, ou null se indisponível.
     * Buscado uma vez por plugin. Para a fatia de execução (síncrona, sem rede): OZI.attrs.runtime(ns).
     */
    function manifest(ns) {
        ns = String(ns || '').replace(/^ozi-/, '');
        if (_fullCache[ns]) return _fullCache[ns];
        var url = _manifestUrl(ns);
        var p = (!url || typeof fetch !== 'function') ? Promise.resolve(null)
            : fetch(url, { credentials: 'same-origin' })
                .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
                .catch(function () { return null; });
        _fullCache[ns] = p;
        return p;
    }
    manifest.url = _manifestUrl;

    var api = {
        // [3.x] manifesto em tempo de execução
        _registerManifest: registerManifest,
        runtime:  runtime,
        config:   config,
        manifest: manifest,
        scan:    scan,
        isKnown: isKnown,
        suggest: suggest,
        enabled: enabled,
        known:   function () { return Object.keys(_known).sort(); },
        /** [1.2.0] o registro, para o OZI.inspect: { namespaces, registry: { ns: { author, internal } }, shared, sharedInternal } */
        meta:    function () {
            var reg = {};
            Object.keys(REGISTRY).forEach(function (ns) {
                reg[ns] = { author: REGISTRY[ns].author.slice(), internal: REGISTRY[ns].internal.slice() };
            });
            return { namespaces: Object.keys(REGISTRY), registry: reg,
                     shared: SHARED_AUTHOR.slice(), sharedInternal: SHARED_INTERNAL.slice() };
        },
        /** [1.2.0] atributo que saiu: { since, hint } ou null */
        gone:    function (name) {
            var g = _gone(String(name || '').toLowerCase());
            return g ? { since: g.since, hint: g.hint || null } : null;
        },
        /** [1.2.1] a dica de um atributo que saiu, no idioma ativo (a do registro é a chave) */
        hintText: function (hint) { return _hintText(hint); },
        _setUsed: function (list) { _used = Array.isArray(list) ? list : null; },   // [3.x, B17] core/ozi-assets-boot.js
        /** [3.x] atributo de plugin que virou satélite, sem o satélite: { package, since } ou null */
        moved:   function (name) {
            var g = _moved(String(name || '').toLowerCase());
            return g ? { package: g.package, since: g.since, message: _t('moved', { since: g.since, package: g.package }) } : null;
        }
    };

    window.OziAttrs = api;
    if (window.OZI) {
        window.OZI.attrs = api;
        window.OZI.manifest = manifest;      // [3.x] público (B36)
    }

    var hooks = window.OziHooks || (window.OZI && window.OZI.hooks);
    if (hooks && hooks.afterRender && typeof hooks.afterRender.register === 'function') {
        // FIFO: registrado no core, roda antes dos plugins em cada render
        hooks.afterRender.register('core:attrs', function (root) {
            if (window.OZI && !window.OZI.attrs) window.OZI.attrs = api;
            if (window.OZI && !window.OZI.manifest) window.OZI.manifest = manifest;
            scan(root);
        });
    } else if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { scan(document); });
    } else {
        setTimeout(function () { scan(document); }, 0);
    }

})(window, document);
