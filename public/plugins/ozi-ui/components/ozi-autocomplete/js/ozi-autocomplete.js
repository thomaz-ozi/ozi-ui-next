/**
 * ------------------------------------------
 * ozi-autocomplete
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-28) — texto que não está na lista, sem -free, é erro do campo (autor 28/12): ao sair, o texto fica e o
 *   feedback mostra "Escolha um item da lista"; o gate do validate barra o envio, também no campo opcional. Antes, o
 *   texto ficava na tela e o valor ia vazio, sem aviso. Só depois que a pessoa digita: a página aberta não acusa.
 *
 * 3.x (2026-12-27) — B13 camada 2 (<x-ozi-autocomplete>; autor 27/12):
 *   - valor inicial (ou do wire:model) que não está nas opções avisa em desenvolvimento.
 *   - a lista também é procurada na moldura (`data-ozi-field`), antes da página; duas opções com o mesmo texto: no
 *     início, vale a que veio com `selected`.
 *   - a mensagem de erro aparece também no tema tailwind (ficava escondida pelo próprio CSS).
 *
 * 3.x (2026-12-24) — K5 camada 2, ponto 5e (autor 24/12): o posicionamento da lista (popover, abrir para cima, fechar
 *   quando o campo sai da vista) passa a ser o `OZI.helpers.popover` do core, o mesmo do select e do ozi-time. Era
 *   código copiado. Resize e rolagem só são ouvidos com a lista aberta (antes, sempre), um por quadro, como no select.
 *
 * 3.x (2026-12-11) — rodada transversal da B9: instância por elemento (decidido 01/12; A3; autor 11/12):
 *   - o mapa por chave saiu: a instância fica no registro do core (`OZI.helpers.registry`, WeakMap por elemento).
 *     A chave pode repetir na página: todos montam (antes o 2º não montava e só avisava).
 *   - `get(el)` = a do elemento; `get('chave')` = a 1ª da página; `getAll('chave')` = todas dessa chave;
 *     `getAll()` = todas as montadas. Tudo na ordem do documento.
 *   - A3: o `unique` procura os outros campos do GRUPO entre as instâncias montadas, inclusive os de mesma chave
 *     (antes a mesma chave era a mesma instância e ficava de fora).
 *   - chave repetida no MESMO <form> avisa (desenvolvimento) e o OZI.inspect aponta `duplicate-key-form`.
 *   - o init destrói antes a instância cujo elemento saiu do DOM sem destroy (solta os ouvintes da window).
 *     O destroy de um campo já fora do DOM não quebra mais (o invólucro sem pai lançava erro).
 *   - o inspect do plugin perde `stale-instance`/`duplicate-key` (não existem mais por elemento).
 *
 * 3.x (2026-12-11) — porte, camada 1: estrutura e nomes (#49, #40 B25/B26/B37, #41, #35 item 9):
 *   - manifesto formato 2 embutido (fatia abaixo); a configuração vem do core (atributo → pluginConf.autocomplete
 *     → padrão do manifesto; valor inválido avisa e usa o padrão). Sem o core, os mesmos padrões lidos daqui.
 *   - B25: os atributos de ligar e desligar valem pela presença (`="false"` desliga).
 *   - A2: `-zld-*` → `-load-*` (url, method, param, min, delay). Os antigos avisam e valem; com os dois, vale o novo.
 *   - obrigatório pelo vocabulário comum do validate (como o select): `data-ozi-required` e
 *     `data-ozi-required-message`; `data-ozi-autocomplete-required` e `-required-message` avisam e valem. O adapter
 *     ganha `isRequired` e `selector` (B26) e o autocomplete para de copiar o `data-ozi-required` no input.
 *   - um log só (como o select): `data-ozi-autocomplete-log` grava init, destroy (com quem chamou) e a busca no
 *     histórico do OZI.inspect (sai o console); `-zld-log` avisa e vale.
 *   - B37: `window.OziAutocomplete` vira apelido com aviso (sai na 4.0); `OZI.components.autocomplete` no carregamento.
 *   - `window.oziAutocompleteInitFetched` (depreciado na 2.x) saiu (autor 11/12, rampa B2).
 *   - avisos pelo core (`_devWarn`/`_renamed`), em pt-BR/en/es, só em desenvolvimento: JSON de opções inválido,
 *     chave repetida (era um return calado) e erro de init.
 *
 * 3.x (2026-12-11) — porte, camada 2: busca pelo ozi-suggest (#49 A6, #48 S3/S6/S16/S17; modelo: camada 2 do select):
 *   - S17: a busca remota vai pelo `OZI.modules.suggest` (sobre o ozi-load): saem o fetch, o CSRF e as `actions`
 *     próprios. Os ozi:load-* saem do <input>; erro do servidor deixa a lista como estava.
 *   - S6/A6: rolar até o fim da lista com mais páginas pede a próxima (`more()`), com "Carregando mais..."
 *     (`autocomplete.loadingMore`); página curta (sem barra de rolagem) pede a seguinte sozinha.
 *     `data-ozi-autocomplete-load-page-param` (padrão `page`) e `-load-cache` (`="false"` desliga), nomes do select.
 *   - o servidor manda: o resultado do termo aparece como veio, sem o filtro de texto local (só no debounce).
 *   - `data-ozi-autocomplete-load-item-name` (novo, como o do select): `name` de campo do form ou `chave:valor`,
 *     lidos a cada busca e enviados com o termo; os valores entram na chave do cache do suggest.
 *   - S3/S16 (autor 11/12, igual ao select): setOptions mantém a escolha que continua na lista nova; a que saiu é
 *     limpa, com ozi:change `source: 'api'`. Esvazia o cache da busca. Antes limpava sempre, sem evento.
 *
 * 3.x (2026-12-17) — K1 camada 4 / A7 = S8 do select (autor 16/12):
 *   - com a Popover API, a lista (.ozi-autocomplete-dropdown) vira `popover="manual"` no mesmo lugar do DOM: sai do
 *     corte do que rola e fica por cima de tudo, com posição fixa calculada pelo campo. Sem a API, como antes.
 *   - a lista fecha quando o campo sai da área visível (rolagem da página ou do que o contém).
 *   - Esc com a lista fechada não é mais segurado (preventDefault): fecha a camada em volta, como no select.
 *
 * 3.x (2026-12-11) — porte, camada 4: interface e acessibilidade (#49 A5/A7/A9, #43 B22/B40, D13; autor):
 *   - A5: combobox no <input> (role, aria-autocomplete="list", aria-haspopup, aria-expanded, aria-controls,
 *     aria-activedescendant na opção das setas, aria-required); lista role="listbox"; opções <div role="option">
 *     com id e aria-selected (antes <button>, que entrava no Tab); "Buscando..."/"Nenhuma opção" com role="status".
 *     `autocomplete="off"` quando o app não definiu. O destroy() devolve os atributos que o input tinha.
 *   - A9: o termo digitado é destacado no rótulo pelo `OZI.helpers.highlight` (core, comum ao search):
 *     <mark class="ozi-autocomplete-mark">, sem acento, por nós de texto. Sempre ligado (autor).
 *   - A7: abre para cima quando falta espaço embaixo e sobra em cima (`.is-drop-up` no dropdown), recalculado ao
 *     abrir, quando a lista muda e em resize/rolagem (regra do select, S7).
 *   - B22: 6 partes públicas no manifesto (control, dropdown, option, empty, mark, feedback); o resto é interno.
 *
 * 3.x (2026-12-11) — porte, camada 3: controle de formulário e Livewire (#49 A1/A4/A10, #29 B5, #41 B34b; autor):
 *   - A1: o <input> vira controle pelo core (`OZI.integrations.control(input, 'autocomplete')`): `el.value` é o
 *     VALOR da opção (não o texto) e `input`/`change` saem com ele quando muda. `wire:model` direto no input.
 *     O texto digitado é lido/escrito pelo `value` nativo do protótipo (`_text`/`_setText`).
 *   - os `input`/`change` nativos da digitação são segurados (captura no wrap): quem ouve no campo só recebe o
 *     valor, sem null a cada tecla (autor 11/12). Valor escrito no input antes de montar vale (pelo valor da opção).
 *   - A10 `data-ozi-autocomplete-free`: sem opção que case, o texto é o valor; os nativos passam (campo de texto
 *     comum) e o ozi:change sai no fim da interação. Sem o atributo, como antes.
 *   - A4 `unique` pelo validate (autor 11/12): o valor repetido fica, o campo fica inválido com a mensagem no
 *     feedback (aria-invalid + aria-describedby) e o gate barra o envio até corrigir. Saem o toast e o
 *     `ozi:unique-invalid`. Mudar um campo do grupo confere de novo os que mostram o erro.
 *   - ozi:change só quando o valor muda (um `_commit` só), também ao apagar o texto de uma escolha (antes calado);
 *     `clear()` da API sai com source 'api'.
 *   - sai a ficha integrations/plugins/ozi-autocomplete.plugin.js (e os modos A/B com `-text-model`, que avisam
 *     pelo adapter Livewire); a lista pelo Livewire é o `data-ozi-livewire-options` genérico.
 *
 * Changelog (linha 2.x):
 *   - v4.2.1: correções da análise externa de 01/12 (pacote 2.13.2):
 *       - [FIX] `destroy()` só removia o listener do document: os de focus/click/input/keydown/blur
 *         ficavam no <input>, que continua na página, presos à instância velha. Depois de `reload()`
 *         (ou destroy + init no mesmo campo) a busca remota saía em dobro e, no blur, a instância
 *         velha reescrevia o campo com o estado antigo. Agora todo listener passa por `_on()` e o
 *         destroy remove todos; o blur adiado não roda numa instância destruída.
 *       - [FIX] destroy no meio de uma busca deixava a classe de carregamento no input.
 *       - [FIX] Chave com aspas (ou `\`) quebrava o seletor do `<script>` de opções e o init lançava
 *         SyntaxError (mesmo caso do check 3.0.1): a chave vai escapada (CSS.escape).
 *   - v4.2.0: `inspect(el)` e `inspectRoot(el)` (gancho do OZI.inspect, N8, 2.13.0): valor, rótulo,
 *       aberto, nº de opções; do dropdown gerado a raiz é o input;
 *       `stale-instance`/`duplicate-key`. Só leitura.
 *   - v4.1.2: [I18N] Os textos padrão nunca passavam pelo dicionário: "No results", "Searching...",
 *       "Required field" e "Value already selected" eram fixos em INGLÊS (regra R11), e as chaves
 *       `autocomplete.empty`/`uniqueMessage` dos lang/*.js nunca eram lidas. Num site em português o
 *       usuário via "No results". Agora `autocomplete.empty`, `autocomplete.searching` (nova),
 *       `common.required` e `autocomplete.uniqueMessage`, com fallback pt-BR. Os atributos
 *       `-msg-empty`, `-msg-search`, `-required-message` e `-unique-message` continuam vencendo.
 *       Sai a chave morta `autocomplete.searchPlaceholder` (o autocomplete não tem campo de busca
 *       próprio). Achado ao montar o manifesto (26/11).
 *       [FIX] Autocomplete obrigatório não barrava o envio: o adapter só lia
 *       `data-ozi-autocomplete-required` (o genérico `data-ozi-required="true"`, que a doc do
 *       validate ensina, era ignorado), e o gate do validate só enxerga campo marcado com
 *       `data-ozi-required` — então NEM o atributo próprio barrava o submit. Agora os dois valem,
 *       e o campo obrigatório espelha `data-ozi-required="true"` (mesma correção do select 6.5.1).
 *       Aceite `aceite-autocomplete-required-i18n.html` (negativo: 4 caem na 4.1.1).
 *   - v4.1.1: [SEGURANCA] busca remota: o token CSRF da sessão (header X-CSRF-TOKEN e _token
 *       no corpo) ia para QUALQUER `zld-url`, inclusive outro domínio ou `//host`. Agora só para
 *       a mesma origem da página (mesmo critério do ozi-select 6.6.4 e do ozi-loaddata 5.0.2).
 *   - v4.1.0: [DEBUG] Flag local `data-ozi-autocomplete-log` (convenção `data-ozi-{plugin}-log`,
 *       espelha o zldLog do ozi-loaddata): método _dbg loga init()/destroy() deste widget com
 *       prefixo [OZI:autocomplete#<uid>]; destroy() com console.trace p/ apontar quem chamou.
 *       Complementa o `data-ozi-autocomplete-zld-log` existente (esse é só do fetch ZLD, mantido).
 *       Zero custo/ruído quando ausente/false; por instância. Atributo novo → MINOR (staged 2.3.0).
 *   - v4.0.1: [V2-F5B] Fix: init() aceita Document/DocumentFragment.
 *       O OZI.hooks.afterRender chama init(root) com `document` (ozi-hooks.js
 *       converte root null -> document). Como document.nodeType === 9 (e nao 1),
 *       o argumento caia no ramo de seletor e estourava
 *       "DOMException: document.querySelector('[object HTMLDocument]')".
 *       Agora a resolucao e por tipo: string -> querySelector; no com
 *       querySelectorAll (Element/Document/Fragment) -> escopo direto; senao null.
 *   - v4.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Zero jQuery: DOM via document.createElement/querySelector/classList;
 *         "wrap" do input feito manualmente (insertBefore + appendChild) no
 *         lugar de $.wrap()/$.unwrap().
 *       - Delegacao de mousedown nas opcoes via addEventListener + closest()
 *         no dropdown; clique-fora via listener em document + contains().
 *       - Toast de violacao "unique" reimplementado com Web Animations API
 *         (Element.animate) no lugar de $.animate(); posicionamento via
 *         getBoundingClientRect() (mais correto que offset() do jQuery para
 *         um elemento position:fixed — offset() e relativo ao documento).
 *       - Fim do dual-dispatch: emit() usa somente OZI.helpers.emit() (mesmo
 *         shim generico do ozi-select cobre o formato posicional legado —
 *         integrations/adapters/ozi-change-v1-compat.shim.js).
 *       - emit() ganha `source` ('user'|'api'); setValue() (API programatica)
 *         emite source:'api'.
 *       - _registerAdapter() marca `nativeElement: true` no ozi-validate.
 *       - init idempotente via marker `el.__oziAutocompleteInitialized` (era
 *         $input.data('ozi-autocomplete-initialized')).
 *       - API publica inalterada: OZI.components.autocomplete.{init,get,
 *         getAll,destroy,reload,value,item,clear,setOptions}; window.OziAutocomplete
 *         mantido.
 *   - v3.0.3: [FIX-P1] Fallback 'invalid-feedback' (BS5) → 'ozi-feedback' em _buildUI.
 *   - v3.0.3: [FIX-A]  Classes 'is-valid'/'is-invalid' hardcoded em _validateUnique
 *     substituídas por _classMap('valid','ozi-valid') e _classMap('invalid','ozi-invalid').
 *   - v3.0.3: [FIX-B]  Fallback 'is-valid' em validate() → 'ozi-valid'.
 *   - v3.0.3: [FIX-C]  Classe 'is-loading' → _classMap('loading','ozi-loading')
 *     em _setLoading() para consistência com o sistema de temas.
 */

(function () {
    'use strict';

    // [3.x] hasOwnProperty, não window.OziAutocomplete: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziAutocomplete')) return;

    var _instanceCounter = 0;

    // [3.x B9] registro do core: instância por elemento (criado na 1ª vez que o helper existe)
    var _registry = null;
    function _reg() {
        if (_registry) return _registry;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (h && typeof h.registry === 'function') _registry = h.registry('data-ozi-autocomplete', 'autocomplete');
        return _registry;
    }
    function _all() { var reg = _reg(); return reg ? reg.getAll() : []; }

    // >>> manifest:runtime — fatia de execução de components/ozi-autocomplete/ozi-autocomplete.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-autocomplete",
        "namespace": "autocomplete",
        "attributes": [
            {"name": "data-ozi-autocomplete", "type": "string"},
            {"name": "data-ozi-autocomplete-options", "type": "string", "on": "script"},
            {"name": "data-ozi-autocomplete-hidden-name", "type": "string"},
            {"name": "data-ozi-autocomplete-as", "type": "map"},
            {"name": "data-ozi-autocomplete-msg-empty", "type": "string", "default": "lang:autocomplete.empty"},
            {"name": "data-ozi-autocomplete-msg-search", "type": "string", "default": "lang:autocomplete.searching"},
            {"name": "data-ozi-autocomplete-required", "type": "bool"},
            {"name": "data-ozi-autocomplete-required-message", "type": "string"},
            {"name": "data-ozi-autocomplete-unique", "type": "string"},
            {"name": "data-ozi-autocomplete-unique-message", "type": "string", "default": "lang:autocomplete.uniqueMessage"},
            {"name": "data-ozi-autocomplete-free", "type": "bool"},
            {"name": "data-ozi-autocomplete-load-url", "type": "url"},
            {"name": "data-ozi-autocomplete-load-method", "type": "enum", "default": "POST", "values": ["GET", "POST"]},
            {"name": "data-ozi-autocomplete-load-param", "type": "string", "default": "search"},
            {"name": "data-ozi-autocomplete-load-min", "type": "int", "default": 1, "min": 0},
            {"name": "data-ozi-autocomplete-load-delay", "type": "int", "default": 300, "min": 0},
            {"name": "data-ozi-autocomplete-load-item-name", "type": "list"},
            {"name": "data-ozi-autocomplete-load-page-param", "type": "string", "default": "page"},
            {"name": "data-ozi-autocomplete-load-cache", "type": "bool", "default": true},
            {"name": "data-ozi-autocomplete-zld-url", "type": "url"},
            {"name": "data-ozi-autocomplete-zld-method", "type": "enum", "values": ["GET", "POST"]},
            {"name": "data-ozi-autocomplete-zld-param", "type": "string"},
            {"name": "data-ozi-autocomplete-zld-min", "type": "int", "min": 0},
            {"name": "data-ozi-autocomplete-zld-delay", "type": "int", "min": 0},
            {"name": "data-ozi-autocomplete-zld-log", "type": "bool"},
            {"name": "data-ozi-autocomplete-log", "type": "bool", "default": false},
            {"name": "data-ozi-autocomplete-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:change", "detail": {"component": "'ozi-autocomplete'", "name": "string", "value": "string | null", "items": "object[]", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "get", "getAll", "value", "item", "clear", "setOptions", "reload", "destroy", "inspect"],
        "slots": [],
        "value": "string | null",
        "internal": ["data-ozi-autocomplete-hidden"]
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
        if (h) h._devWarn('autocomplete:' + key, text, 'autocomplete');
    }

    function _renamed(oldName, newName) {
        var h = _helpers();
        if (h) h._renamed(oldName, newName, 'autocomplete');
    }

    /* ─── configuração (lista de porte, item 2) ─────────────────────── */

    var BASE = 'data-ozi-autocomplete';

    // [3.x] nomes antigos: [antigo, chave nova na config, nome novo]. Valem quando o novo não está no elemento.
    var LEGACY = [
        ['data-ozi-autocomplete-zld-url',    'load-url',    'data-ozi-autocomplete-load-url'],
        ['data-ozi-autocomplete-zld-method', 'load-method', 'data-ozi-autocomplete-load-method'],
        ['data-ozi-autocomplete-zld-param',  'load-param',  'data-ozi-autocomplete-load-param'],
        ['data-ozi-autocomplete-zld-min',    'load-min',    'data-ozi-autocomplete-load-min'],
        ['data-ozi-autocomplete-zld-delay',  'load-delay',  'data-ozi-autocomplete-load-delay'],
        ['data-ozi-autocomplete-zld-log',    'log',         'data-ozi-autocomplete-log']
    ];

    var FALSE_WORDS = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    function _attrDef(name) {
        var list = MANIFEST.attributes || [];
        for (var i = 0; i < list.length; i++) if (list[i].name === name) return list[i];
        return null;
    }

    function _keyOf(name) { return name === BASE ? 'autocomplete' : name.slice(BASE.length + 1); }

    /** Valor de um atributo pelo tipo do manifesto (sem o core, ou para os nomes antigos). */
    function _typedLocal(a, raw) {
        var v = String(raw == null ? '' : raw).trim();
        var fb = a['default'] === undefined ? null : a['default'];
        switch (a.type) {
            case 'bool': return !FALSE_WORDS[v.toLowerCase()];
            case 'flag': return true;
            case 'int':
                if (!/^-?\d+$/.test(v)) return fb;
                var n = parseInt(v, 10);
                return (a.min !== undefined && n < a.min) ? fb : n;
            case 'enum': return (a.values || []).indexOf(v) > -1 ? v : fb;
            default:     return v;
        }
    }

    /**
     * Configuração do autocomplete: core (atributo → pluginConf.autocomplete[nome do atributo] → padrão; inválido
     * avisa). Sem o core (carga avulsa), lê os atributos com os mesmos padrões. Depois, os nomes antigos.
     * @returns {{ values: object, origin: object }}
     */
    function _config(el) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(el, 'autocomplete', true) : null;
        if (!c) {
            c = { values: {}, origin: {} };
            (MANIFEST.attributes || []).forEach(function (d) {
                var key = _keyOf(d.name);
                if (el.hasAttribute(d.name)) { c.values[key] = _typedLocal(d, el.getAttribute(d.name)); c.origin[key] = 'attribute'; return; }
                c.values[key] = d['default'] === undefined ? (d.type === 'bool' ? false : null) : d['default'];
                c.origin[key] = 'default';
            });
        }
        LEGACY.forEach(function (l) {
            if (!el.hasAttribute(l[0])) return;
            _renamed(l[0], l[2]);
            if (el.hasAttribute(l[2])) return;
            var raw = el.getAttribute(l[0]);
            if (l[1] === 'load-method') raw = String(raw || '').toUpperCase();   // a 2.x aceitava "get"
            c.values[l[1]] = _typedLocal(_attrDef(l[2]), raw);
            c.origin[l[1]] = 'attribute';
        });
        return c;
    }

    /** Padrão "lang:chave" do manifesto → texto do dicionário (a chave vem literal: o build-manifest confere). */
    function _text(value, key, fallback) {
        var v = value == null ? '' : String(value).trim();
        if (!v || v.indexOf('lang:') === 0) return _t(key, fallback);
        return v;
    }

    /** Atributo de ligar pela presença (B25): sem valor liga, `="false"` desliga. */
    function _on(el, name) {
        if (!el.hasAttribute(name)) return false;
        return !FALSE_WORDS[String(el.getAttribute(name) || '').trim().toLowerCase()];
    }

    /** Obrigatório (B26): `data-ozi-required`; o nome antigo `data-ozi-autocomplete-required` avisa e vale. */
    function _requiredOf(el) {
        if (el.hasAttribute('data-ozi-required')) return _on(el, 'data-ozi-required');
        if (el.hasAttribute('data-ozi-autocomplete-required')) {
            _renamed('data-ozi-autocomplete-required', 'data-ozi-required');
            return _on(el, 'data-ozi-autocomplete-required');
        }
        return false;
    }

    /** Mensagem do obrigatório: `data-ozi-required-message` → nome antigo (avisa) → `common.required`. */
    function _requiredMessageOf(el) {
        var m = el.getAttribute('data-ozi-required-message');
        if (m) return m;
        m = el.getAttribute('data-ozi-autocomplete-required-message');
        if (m) { _renamed('data-ozi-autocomplete-required-message', 'data-ozi-required-message'); return m; }
        return _t('common.required', 'Campo obrigatório');
    }

    // [3.x] o _sameOrigin (CSRF só na mesma origem, 4.1.1) saiu: a busca vai pelo ozi-load, que tem a mesma regra

    /** Lista de um atributo `list` (o core já entrega array; sem o core, texto separado por vírgula). */
    function _list(raw) {
        if (Array.isArray(raw)) return raw.map(function (s) { return String(s).trim(); }).filter(Boolean);
        var s = String(raw == null ? '' : raw).trim();
        return s ? s.split(',').map(function (i) { return i.trim(); }).filter(Boolean) : [];
    }

    // texto do dicionário (OZI.lang) com fallback pt-BR embutido (regra R11)
    function _t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback || key;
    }

    /* ─── DOM helpers ────────────────────────────── */

    function _make(tag, attrs) {
        var el = document.createElement(tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (k) {
                if (attrs[k] !== undefined && attrs[k] !== null) el.setAttribute(k, attrs[k]);
            });
        }
        return el;
    }

    // [3.x B13] class:parte: classes do app numa parte (data-ozi-autocomplete-class-{parte})
    function _part(node, owner, part) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        return h && h._partClass ? h._partClass(node, owner, 'data-ozi-autocomplete-class-' + part) : node;
    }

    // [4.2.1] valor de atributo num seletor (CSS.escape; fallback para aspas e barra), como o check 3.0.1
    function _cssEscape(value) {
        value = String(value);
        if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(value);
        return value.replace(/["\\]/g, '\\$&');
    }

    // [3.x A1, camada 3] o core define `value` no próprio <input> (o valor da opção, para o wire:model direto):
    // o texto digitado passa a ser lido e escrito pelo `value` nativo do protótipo
    var _NATIVE_VALUE = (typeof HTMLInputElement !== 'undefined')
        ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value') : null;

    function _textOf(el) {
        var v = _NATIVE_VALUE ? _NATIVE_VALUE.get.call(el) : el.value;
        return v == null ? '' : String(v);
    }

    function _setTextOf(el, v) {
        v = v == null ? '' : String(v);
        if (_NATIVE_VALUE) _NATIVE_VALUE.set.call(el, v); else el.value = v;
    }

    /** Mesmo valor? (texto; null e '' são o vazio) */
    function _sameValue(a, b) {
        var n = function (v) { return v == null || v === '' ? null : String(v); };
        return n(a) === n(b);
    }

    function _classListOp(el, classString, method) {
        if (!el || !classString) return;
        String(classString).trim().split(/\s+/).forEach(function (c) {
            if (c) el.classList[method](c);
        });
    }

    /* ─── CONSTRUCTOR ───────────────────────────── */

    function OziAutocomplete(element) {
        this.input = element;
        this.key   = String(this.input.getAttribute('data-ozi-autocomplete') || '').trim();
        if (!this.key) throw new Error('[OZI:autocomplete] data-ozi-autocomplete é obrigatório.');

        this.uid = 'ozi-autocomplete-' + (++_instanceCounter);

        // [3.x] configuração resolvida pelo manifesto (lista de porte, item 2)
        var c = _config(this.input), v = c.values;
        this.config = c;

        this.hiddenName  = String(v['hidden-name'] || this.key).trim();
        // textos padrão pelo dicionário (R11); o atributo do app continua vencendo
        this.msgEmpty    = _text(v['msg-empty'],  'autocomplete.empty',     'Nenhum resultado encontrado');
        this.msgSearch   = _text(v['msg-search'], 'autocomplete.searching', 'Pesquisando...');
        // [3.x B26] obrigatório e mensagem lidos na hora (isRequired()/_requiredMessageOf), sem cópia no input

        this.loadUrl    = String(v['load-url'] || '').trim();
        this.loadMethod = v['load-method'] === 'GET' ? 'GET' : 'POST';
        this.loadParam  = String(v['load-param'] || 'search').trim();
        this.loadMin    = v['load-min'];
        this.loadDelay  = v['load-delay'];
        this.loadItemName  = _list(v['load-item-name']);
        this.loadPageParam = String(v['load-page-param'] || 'page').trim() || 'page';
        this.loadCache     = v['load-cache'] !== false;
        // [3.x] um log só: init, destroy e a busca no histórico do OZI.inspect (`-zld-log` é apelido)
        this.debug      = !!v.log;

        this.uniqueGroup   = String(v.unique || '').trim();
        this.uniqueMessage = _text(v['unique-message'], 'autocomplete.uniqueMessage', 'Este item já foi selecionado.');
        this._uniqueShown  = false;   // [3.x A4] o erro de valor repetido está no feedback

        this._typed      = false;     // a pessoa mexeu no texto desde a última escolha
        this._looseShown = false;     // o erro de texto fora da lista está no feedback

        // [3.x A10] texto fora da lista vira o valor (a digitação se comporta como um campo de texto comum)
        this.free = !!v.free;
        this._lastValue = null;       // último valor avisado (ozi:change só quando muda)

        this.options          = [];
        this.initialOptions   = [];
        this.filteredOptions  = [];
        this.selectedItem     = null;
        this.highlightedIndex = -1;
        this.isOpen           = false;
        this.isLoading        = false;

        this._searcher       = null;    // buscador do ozi-suggest (3.x), criado na 1ª busca
        this.remoteResultFor = null;    // termo cujo resultado remoto está na lista (aparece sem refiltro)
        this.remoteHasMore   = false;   // o servidor tem mais páginas para esse termo
        this.loadingMore     = false;

        this.wrap     = null;
        this.dropdown = null;
        this.list     = null;
        this.hidden   = null;
        this.feedback = null;

        this._onDocumentClick = null;
    }

    /* ─── HELPERS ───────────────────────────────── */

    // [3.x] `data-ozi-autocomplete-log` grava no histórico único do OZI.inspect (OziInspect._record, só em
    // desenvolvimento), no lugar do console da 2.x. `withCaller` guarda quem chamou (o destroy vindo do host).
    OziAutocomplete.prototype._log = function (name, data, withCaller) {
        if (!this.debug) return;
        var ins = (window.OZI && window.OZI.inspect) || window.OziInspect;
        if (!ins || typeof ins._record !== 'function') return;
        var entry = { name: name };
        if (data) Object.keys(data).forEach(function (k) { entry[k] = data[k]; });
        if (withCaller) {
            var stack = String((new Error()).stack || '').split('\n').slice(2, 5).map(function (l) { return l.trim(); });
            entry.caller = stack.join(' | ');
        }
        ins._record(this.input, entry);
    };

    // [3.x A1] texto digitado pelo `value` nativo (o `el.value` do input é o valor da opção)
    OziAutocomplete.prototype._text    = function ()  { return _textOf(this.input); };
    OziAutocomplete.prototype._setText = function (v) { _setTextOf(this.input, v); };

    // [3.x B26] obrigatório lido na hora do atributo (sem cópia no input)
    OziAutocomplete.prototype.isRequired = function () { return !this.input.disabled && _requiredOf(this.input); };

    OziAutocomplete.prototype._classMap = function (key, fb) {
        var conf = window.OZI && window.OZI.conf;
        return (conf && conf.classMap && conf.classMap[key]) || fb || '';
    };

    OziAutocomplete.prototype._normalize = function (v) {
        return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    };

    OziAutocomplete.prototype.isRemoteEnabled = function () { return !!this.loadUrl; };

    /* ─── ALIAS MAP ─────────────────────────────── */

    OziAutocomplete.prototype._parseAliasMap = function () {
        var raw = String(this.input.getAttribute('data-ozi-autocomplete-as') || '').trim();
        var map = {};
        if (!raw) return map;
        raw.split(',').forEach(function (chunk) {
            var p = chunk.split('=');
            var c = String(p[0] || '').trim(), a = String(p[1] || '').trim();
            if (c && a && c !== a) map[c] = a;
        });
        return map;
    };

    OziAutocomplete.prototype._normalizeOptions = function (options) {
        var map = this.aliasMap;
        if (!map || !Object.keys(map).length) return options;
        return (Array.isArray(options) ? options : []).map(function (item) {
            if (!item || typeof item !== 'object') return item;
            var n = {};
            Object.keys(item).forEach(function (k) { n[k] = item[k]; });
            Object.keys(map).forEach(function (c) {
                var a = map[c];
                if (Object.prototype.hasOwnProperty.call(item, a)) { n[c] = item[a]; delete n[a]; }
            });
            return n;
        });
    };

    OziAutocomplete.prototype._cloneOptions = function (o) {
        try { return JSON.parse(JSON.stringify(Array.isArray(o) ? o : [])); }
        catch (e) { return Array.isArray(o) ? o.slice() : []; }
    };

    /* ─── UNIQUE (3.x A4: erro de validação do campo) ─── */
    // Valor repetido no grupo é erro do próprio campo: o valor fica, o feedback mostra a mensagem (com o ARIA da
    // V5) e o gate do validate barra o envio até corrigir (o adapter conta o campo como obrigatório enquanto o
    // erro existe). Saíram o toast próprio e o `ozi:unique-invalid` (autor 11/12).

    OziAutocomplete.prototype._isUniqueViolation = function (value) {
        var self = this, group = self.uniqueGroup;
        if (!group || value == null || value === '') return false;
        // [3.x A3] os outros do grupo, por instância: a mesma chave em outro elemento é outro campo
        return _all().some(function (inst) {
            if (inst === self || inst.uniqueGroup !== group) return false;
            var other = inst.getValue();
            return other != null && String(other) === String(value);
        });
    };

    /** O valor atual repete o de outro campo do grupo? */
    OziAutocomplete.prototype._uniqueViolated = function () {
        return !!this.uniqueGroup && this._isUniqueViolation(this.getValue());
    };

    /** Mostra ou tira o erro de valor repetido (no blur, na escolha e quando outro campo do grupo muda). */
    OziAutocomplete.prototype._validateUnique = function () {
        if (!this.uniqueGroup) return;
        if (this._uniqueViolated()) {
            this._uniqueShown = true;
            this._markInvalid(this.uniqueMessage);
        } else if (this._uniqueShown) {
            this._uniqueShown = false;
            this._clearInvalid();
            this._validateLoose();
        }
    };

    /* ─── TEXTO FORA DA LISTA (3.x, autor 28/12) ─── */

    /** Sem -free: a pessoa digitou algo que não é de nenhuma opção (o valor está vazio, e o texto, na tela). */
    OziAutocomplete.prototype._isLoose = function () {
        if (this.free || !this._typed || this.selectedItem || this.input.disabled) return false;
        var text = this._text().trim();
        return !!text && !this._findByLabel(text);
    };

    /** Mostra ou tira o erro de texto fora da lista (no fim da interação, nunca a cada tecla). */
    OziAutocomplete.prototype._validateLoose = function () {
        if (this._isLoose()) {
            this._looseShown = true;
            this._markInvalid();
        } else if (this._looseShown) {
            this._looseShown = false;
            this._clearInvalid();
        }
    };

    /** Outro valor neste campo: os do grupo que mostram o erro conferem de novo (pode ter deixado de repetir). */
    OziAutocomplete.prototype._recheckGroup = function () {
        var self = this;
        if (!this.uniqueGroup) return;
        _all().forEach(function (inst) {
            if (inst !== self && inst.uniqueGroup === self.uniqueGroup && inst._uniqueShown) inst._validateUnique();
        });
    };

    /* ─── INIT ──────────────────────────────────── */

    OziAutocomplete.prototype.init = function () {
        if (this.input.__oziAutocompleteInitialized) return;
        this.input.__oziAutocompleteInitialized = true;

        this._log('autocomplete:init', { key: this.key, remote: this.loadUrl || null });
        this.aliasMap        = this._parseAliasMap();
        this.options         = this._normalizeOptions(this._loadOptions());
        this.initialOptions  = this._cloneOptions(this.options);
        this.filteredOptions = this.options.slice();

        this._buildUI();
        this._syncInitialFromHidden();
        this._bindEvents();
    };

    /* ─── LOAD OPTIONS ──────────────────────────── */

    OziAutocomplete.prototype._loadOptions = function () {
        var key = this.key;
        // [4.2.1] chave escapada: com aspas (ou `\`) o seletor lançava SyntaxError e o init caía
        var sel = 'script[data-ozi-autocomplete-options="' + _cssEscape(key) + '"]';

        var script = null;
        var sib = this.input.nextElementSibling;
        while (sib) {
            if (sib.matches(sel)) { script = sib; break; }
            sib = sib.nextElementSibling;
        }
        if (!script && this.input.parentElement) script = this.input.parentElement.querySelector(sel);
        // [3.x B13] a moldura dos componentes Blade: a lista fica nela, fora do wire:ignore
        var frame = this.input.closest('[data-ozi-field]');
        if (!script && frame) script = frame.querySelector(sel);
        if (!script) script = document.querySelector(sel);
        if (!script) return [];

        try {
            var p = JSON.parse((script.textContent || '').trim() || '[]');
            return Array.isArray(p) ? p : [];
        } catch (e) {
            _devWarn('options-json:' + key, {
                'pt-BR': 'o JSON de opções do autocomplete "' + key + '" é inválido (' + e.message + '): a lista fica vazia.',
                en:      'the options JSON of autocomplete "' + key + '" is invalid (' + e.message + '): the list stays empty.',
                es:      'el JSON de opciones del autocomplete "' + key + '" no es válido (' + e.message + '): la lista queda vacía.'
            });
            return [];
        }
    };

    /* ─── BUILD UI ──────────────────────────────── */

    OziAutocomplete.prototype._buildUI = function () {
        this.input.classList.add('ozi-autocomplete-input');
        if (!this.input.parentElement || !this.input.parentElement.classList.contains('ozi-autocomplete-wrap')) {
            var wrapper = _make('div', { class: 'ozi-autocomplete-wrap' });
            this.input.parentNode.insertBefore(wrapper, this.input);
            wrapper.appendChild(this.input);
        }
        this.wrap = this.input.parentElement;

        this.dropdown = _part(_make('div', { class: 'ozi-autocomplete-dropdown' }), this.input, 'dropdown');
        this.dropdown.style.display = 'none';
        var self = this, h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        this._pop = h.popover(this.dropdown, {   // [3.x S8; K5 camada 2: pelo OZI.helpers.popover]
            field:  this.input,
            box:    this.wrap,
            onLost: function () { self._closeDropdown(); }
        });
        this.list = _make('div', { class: 'ozi-autocomplete-list', id: this.uid + '-list', role: 'listbox' });
        this.dropdown.appendChild(this.list);
        this.wrap.appendChild(this.dropdown);
        this._setupAria();

        this.hidden = _make('input', {
            type:                          'hidden',
            name:                          this.hiddenName,
            'data-ozi-autocomplete-hidden': this.key
        });
        this.wrap.appendChild(this.hidden);

        // [FIX-P1] fallback neutro OZI em vez de 'invalid-feedback' (BS5)
        var fbClass = this._classMap('feedback', 'ozi-feedback');
        this.feedback = _part(_make('div', { class: fbClass + ' ozi-autocomplete-feedback', id: this.uid + '-feedback' }), this.input, 'feedback');
        this.feedback.style.display = 'none';
        this.wrap.appendChild(this.feedback);
    };

    /* ─── ARIA E POSIÇÃO (3.x, camada 4) ────────── */

    // atributos que o autocomplete põe no <input>: o valor de antes fica guardado e volta no destroy()
    var ARIA_ATTRS = ['role', 'aria-autocomplete', 'aria-haspopup', 'aria-expanded', 'aria-controls',
                      'aria-activedescendant', 'aria-required', 'autocomplete'];

    /**
     * [3.x A5, D13] Combobox (mesma régua do select): o foco fica no <input>, a lista é `listbox` e a opção das
     * setas é apontada por `aria-activedescendant`. O nome acessível é o do próprio input (`<label for>`,
     * `aria-label`). `autocomplete="off"` para a lista do navegador não cobrir a nossa (o app que definiu fica).
     */
    OziAutocomplete.prototype._setupAria = function () {
        var input = this.input, saved = {};
        ARIA_ATTRS.forEach(function (a) { saved[a] = input.getAttribute(a); });
        this._ariaSaved = saved;
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'list');
        input.setAttribute('aria-haspopup', 'listbox');
        input.setAttribute('aria-expanded', 'false');
        input.setAttribute('aria-controls', this.list.id);
        input.removeAttribute('aria-activedescendant');
        if (saved.autocomplete === null) input.setAttribute('autocomplete', 'off');
        this._syncAriaRequired();
    };

    /** `aria-required` acompanha o obrigatório (lido na hora: o atributo pode mudar depois do init). */
    OziAutocomplete.prototype._syncAriaRequired = function () {
        if (this.isRequired()) this.input.setAttribute('aria-required', 'true');
        else if (this._ariaSaved && this._ariaSaved['aria-required'] !== null) this.input.setAttribute('aria-required', this._ariaSaved['aria-required']);
        else this.input.removeAttribute('aria-required');
    };

    OziAutocomplete.prototype._restoreAria = function () {
        var input = this.input, saved = this._ariaSaved;
        if (!saved) return;
        ARIA_ATTRS.forEach(function (a) {
            if (saved[a] === null) input.removeAttribute(a);
            else input.setAttribute(a, saved[a]);
        });
        this._ariaSaved = null;
    };


    /* ─── lista como popover (3.x, K1 camada 4 / S8; abrir para cima, A7) ── */

    /**
     * [3.x K5 camada 2, 5e] O posicionamento é o `OZI.helpers.popover` do core (era código copiado aqui e no
     * select): com a Popover API a lista vai para o top layer no mesmo lugar do DOM, abre para cima sem espaço
     * embaixo (.is-drop-up no dropdown) e fecha quando o campo sai da vista. Sem a API, fica como antes (absolute).
     * Recalculado ao abrir, quando a lista muda e, enquanto aberta, em resize/rolagem (o helper acompanha).
     */
    OziAutocomplete.prototype._placeDropdown = function () {
        if (!this.isOpen || !this.dropdown || !this._pop) return;
        this._pop.place();
    };

    /* ─── EVENTOS ───────────────────────────────── */

    // [4.2.1] todo listener passa por aqui e fica registrado: o destroy() remove todos. Antes só o
    // do document saía, e os do <input> (que continua na página) seguiam presos à instância velha.
    OziAutocomplete.prototype._on = function (target, type, fn, capture) {
        target.addEventListener(type, fn, !!capture);
        this._listeners.push([target, type, fn, !!capture]);
    };

    OziAutocomplete.prototype._bindEvents = function () {
        var self = this;
        this._listeners = [];

        function onFocusOrClick() {
            self._filterAndRender(self._text() || '');
            self._openDropdown();
        }
        this._on(this.input, 'focus', onFocusOrClick);
        this._on(this.input, 'click', onFocusOrClick);

        // [3.x A1, autor 11/12] a digitação dispara `input`/`change` nativos a cada tecla, mas o valor do campo é o
        // da opção: os nativos são segurados aqui (captura no wrap, antes de chegar ao <input>), e só saem
        // `input`/`change` com o valor quando ele muda (core, pelo ozi:change). Com `-free` (A10) o texto é o
        // valor e os nativos passam, como num campo de texto comum. Ouvinte em captura no document ainda os vê.
        function native(e) { return e.target === self.input && !(typeof CustomEvent === 'function' && e instanceof CustomEvent); }
        this._on(this.wrap, 'input', function (e) {
            if (!native(e)) return;
            if (!self.free) e.stopPropagation();
            self._onTyping();
        }, true);
        this._on(this.wrap, 'change', function (e) {
            if (native(e) && !self.free) e.stopPropagation();
        }, true);

        this._on(this.input, 'keydown', function (e) { self._handleKeydown(e); });

        this._on(this.input, 'blur', function () {
            setTimeout(function () {
                if (self._destroyed) return;   // [4.2.1] destroy() dentro dos 120 ms
                self._syncInputToSelectionOrExactMatch();
                self._validateUnique();
                self._closeDropdown();
            }, 120);
        });

        this._on(this.dropdown, 'mousedown', function (e) {
            var opt = e.target.closest('.ozi-autocomplete-option');
            if (!opt) return;
            e.preventDefault();
            var item = self.filteredOptions[Number(opt.getAttribute('data-index'))];
            if (item) self._selectItem(item);
        });

        // [3.x S6] fim da lista com mais páginas no servidor: a próxima (quem rola é o dropdown)
        this._on(this.dropdown, 'scroll', function () { self._onListScroll(); });

        // [3.x S8] a lista fechada de fora (a camada em volta fechou, o app chamou hidePopover): fecha junto
        this._on(this.dropdown, 'toggle', function (e) { if (e.newState === 'closed' && self.isOpen) self._closeDropdown(); });

        this._onDocumentClick = function (e) {
            if (!self.wrap.contains(e.target)) {
                self._syncInputToSelectionOrExactMatch();
                self._closeDropdown();
            }
        };
        this._on(document, 'click', this._onDocumentClick);
        // [3.x A7] a lista aberta acompanha a janela (resize e rolagem): pelo helper, enquanto ela está aberta
    };

    /* ─── HANDLE INPUT ──────────────────────────── */

    /** Uma tecla: o texto deixou de ser o rótulo da escolha → a escolha sai (o valor muda e é avisado). */
    OziAutocomplete.prototype._onTyping = function () {
        var text = this._text();
        if (this.selectedItem && text !== String(this.selectedItem.label || '')) this.selectedItem = null;
        this._typed = true;
        if (this._looseShown) { this._looseShown = false; this._clearInvalid(); }   // corrigindo: o erro volta ao sair
        this._syncHidden();
        // sem -free o valor virou null agora (avisa); com -free o valor é o texto e o aviso vem no fim (blur)
        if (!this.free) this._commit('user');
        this._handleInput(text);
    };

    OziAutocomplete.prototype._handleInput = function (text) {
        var self = this;
        this._filterAndRender(text);
        this._openDropdown();
        if (!this.isRemoteEnabled()) return;
        var query = String(text || '').trim();
        if (!query.length || query.length < this.loadMin) { this._abortRemote(); this._resetToInitialOptions(); return; }
        var sr = this._searcherOf();
        if (!sr) return;
        this.loadingMore = false;
        this._setMoreIndicator(false);
        this._log('autocomplete:search', { query: query, method: this.loadMethod });
        sr.fetch(query).then(function (res) {
            if (!res || self._destroyed) return;                            // substituída por outra busca, ou desmontado
            if (res.error) { self._log('autocomplete:search-error', { query: query, error: String(res.error) }); return; }
            self.remoteHasMore   = !!res.hasMore;
            self.options         = self._cloneOptions(self._normalizeOptions(res.options));
            // [3.x] o servidor manda (como o select, 10/12): o resultado deste termo aparece como veio, sem o filtro local
            self.remoteResultFor = query;
            self._filterAndRender(self._text() || '');
            self._log('autocomplete:search-done', { query: query, options: res.options.length, hasMore: !!res.hasMore });
            self._fillIfShort();
            // a resposta chegou depois que a pessoa saiu: o nome completo dela pode estar na lista agora
            if (self._looseShown) self._syncInputToSelectionOrExactMatch();
        });
    };

    /* ─── BUSCA REMOTA (3.x: pelo ozi-suggest, #48 S17) ─── */
    // Um fetch só na biblioteca: o suggest busca pelo ozi-load (CSRF só na mesma origem, timeout, X-OZI-Load,
    // `actions` da resposta, ozi:load-* saindo do <input>). O autocomplete cuida só da tela: lista, rolagem
    // (S6, `more()`), carregando. Cache por termo no suggest (S16), esvaziado no setOptions.

    /** Buscador do suggest, criado na 1ª busca (o suggest é dependência: carrega antes). */
    OziAutocomplete.prototype._searcherOf = function () {
        if (this._searcher) return this._searcher;
        var sg = window.OZI && window.OZI.modules && window.OZI.modules.suggest;
        if (!sg || typeof sg.createRemoteSearcher !== 'function') {
            _devWarn('no-suggest', {
                'pt-BR': 'busca remota sem o ozi-suggest carregado: a busca não roda (o autocomplete depende dele).',
                en:      'remote search without ozi-suggest loaded: the search does not run (the autocomplete depends on it).',
                es:      'búsqueda remota sin ozi-suggest cargado: la búsqueda no se ejecuta (el autocomplete depende de él).'
            });
            return null;
        }
        var self = this;
        this._searcher = sg.createRemoteSearcher({
            url:       this.loadUrl,
            method:    this.loadMethod,
            param:     this.loadParam,
            pageParam: this.loadPageParam,
            min:       this.loadMin,
            delay:     this.loadDelay,
            cache:     this.loadCache,
            trigger:   this.input,
            fields:    function () { return self._extraFields(); }
        });
        // a página seguinte tem o indicador próprio no fim da lista: o "Pesquisando..." é só da 1ª página
        this._searcher.onLoadingChange(function (state) { if (!self.loadingMore && !self._destroyed) self._setLoading(state); });
        return this._searcher;
    };

    /**
     * Campos extras da busca (`data-ozi-autocomplete-load-item-name`, como o do select): `chave:valor` fixo, ou o
     * `name` de um campo do form (o valor dele agora; outro autocomplete ou select também serve, pelos ocultos
     * deles). Lido a cada busca.
     */
    OziAutocomplete.prototype._extraFields = function () {
        var out = {}, self = this;
        this.loadItemName.forEach(function (entry) {
            var i = entry.indexOf(':');
            if (i > 0) { out[entry.slice(0, i).trim()] = entry.slice(i + 1).trim(); return; }
            var v = self._fieldValue(entry);
            if (v !== null) out[entry] = v;
        });
        return out;
    };

    /** Valor atual de um campo pelo `name` (no form do input, senão na página); lista para `name[]` e múltiplos. */
    OziAutocomplete.prototype._fieldValue = function (name) {
        var scope = this.input.form || document;
        var sel = function (n) { return scope.querySelectorAll('[name="' + _cssEscape(n) + '"]'); };
        var els = Array.prototype.slice.call(sel(name));
        var list = !els.length;
        if (list) els = Array.prototype.slice.call(sel(name + '[]'));
        if (!els.length) return null;
        var vals = [];
        els.forEach(function (el) {
            if (el.disabled) return;
            var t = (el.type || '').toLowerCase();
            if ((t === 'checkbox' || t === 'radio') && !el.checked) return;
            if (el.tagName === 'SELECT' && el.multiple) {
                Array.prototype.forEach.call(el.selectedOptions, function (o) { vals.push(o.value); });
                list = true;
                return;
            }
            vals.push(el.value);
        });
        if (list || vals.length > 1) return vals;
        return vals.length ? vals[0] : '';
    };

    OziAutocomplete.prototype._abortRemote = function () {
        this.loadingMore = false;
        if (this._searcher) this._searcher.abort();
        this._setMoreIndicator(false);
    };

    OziAutocomplete.prototype._resetToInitialOptions = function () {
        this.remoteResultFor = null;
        this.remoteHasMore   = false;
        this.options = this._cloneOptions(this.initialOptions);
        this._filterAndRender(this._text() || '');
    };

    OziAutocomplete.prototype._setLoading = function (state) {
        this.isLoading = !!state;
        // [FIX-C] usa _classMap para consistência com o sistema de temas
        var clsLoading = this._classMap('loading', 'ozi-loading');
        this.input.classList.toggle('ozi-autocomplete-loading', this.isLoading);
        if (clsLoading) _classListOp(this.input, clsLoading, this.isLoading ? 'add' : 'remove');
        this._renderList();
    };

    /* ─── ROLAGEM: PÁGINA SEGUINTE (S6) ─────────── */

    /** Perto do fim da lista (quem rola é o dropdown) e com mais páginas: pede a próxima. */
    OziAutocomplete.prototype._onListScroll = function () {
        if (!this.remoteHasMore || this.loadingMore || this.remoteResultFor === null) return;
        var d = this.dropdown;
        if (d.scrollTop + d.clientHeight >= d.scrollHeight - 24) this._loadMore();
    };

    /** A página chegou e a lista ainda não rola: sem rolagem não haveria como pedir a próxima. */
    OziAutocomplete.prototype._fillIfShort = function () {
        if (!this.isOpen || !this.remoteHasMore || this.loadingMore || this.remoteResultFor === null) return;
        if (this.dropdown.scrollHeight <= this.dropdown.clientHeight) this._loadMore();
    };

    OziAutocomplete.prototype._setMoreIndicator = function (on) {
        if (!this.list) return;
        var old = this.list.querySelector('.ozi-autocomplete-more');
        if (old) old.remove();
        if (!on) return;
        var el = _make('div', { class: 'ozi-autocomplete-more', role: 'status' });
        el.textContent = _t('autocomplete.loadingMore', 'Carregando mais...');
        this.list.appendChild(el);
    };

    OziAutocomplete.prototype._loadMore = function () {
        var self = this, sr = this._searcher, query = this.remoteResultFor;
        if (!sr || this.loadingMore) return;
        this.loadingMore = true;
        this._setMoreIndicator(true);
        this._log('autocomplete:more', { query: query });
        sr.more().then(function (res) {
            self.loadingMore = false;
            self._setMoreIndicator(false);
            if (!res || self._destroyed || self.remoteResultFor !== query) return;   // outro termo assumiu
            if (res.error) { self._log('autocomplete:more-error', { query: query, error: String(res.error) }); return; }
            var seen = {};
            self.options.forEach(function (o) { seen[String(o.value)] = true; });
            var add = self._cloneOptions(self._normalizeOptions(res.options)).filter(function (o) {
                if (!o || seen[String(o.value)]) return false;
                seen[String(o.value)] = true;
                return true;
            });
            self.remoteHasMore = !!res.hasMore;
            // a lista cresce sem perder a rolagem nem a opção destacada pelo teclado
            var top = self.dropdown.scrollTop, hi = self.highlightedIndex;
            self.options = self.options.concat(add);
            self.filteredOptions = self._filterOptions(self._text() || '');
            self._renderList();
            if (hi >= 0) self._highlightOption(hi);
            self.dropdown.scrollTop = top;
            self._log('autocomplete:more-done', { query: query, options: add.length, hasMore: self.remoteHasMore });
            self._fillIfShort();
        });
    };

    /* ─── KEYDOWN ───────────────────────────────── */

    OziAutocomplete.prototype._handleKeydown = function (e) {
        if (!this.isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            this._filterAndRender(this._text() || '');
            this._openDropdown();
            e.key === 'ArrowDown' ? this._highlightNext() : this._highlightPrev();
            return;
        }
        switch (e.key) {
            case 'ArrowDown': e.preventDefault(); this._highlightNext(); break;
            case 'ArrowUp':   e.preventDefault(); this._highlightPrev(); break;
            case 'Enter':
                if (!this.isOpen) return;
                e.preventDefault();
                if (this.highlightedIndex >= 0 && this.filteredOptions[this.highlightedIndex]) {
                    this._selectItem(this.filteredOptions[this.highlightedIndex]);
                } else {
                    this._syncInputToSelectionOrExactMatch();
                    this._closeDropdown();
                }
                break;
            case 'Escape':
                this._abortRemote();
                // [3.x K1 camada 4] só segura o Esc quando há lista para fechar: com ela fechada, o Esc é da camada
                // em volta (modal, sidebar), como no select
                if (!this.isOpen) break;
                e.preventDefault(); this._closeDropdown(); break;
            case 'Tab':    this._syncInputToSelectionOrExactMatch(); this._closeDropdown(); break;
        }
    };

    /* ─── FILTER / RENDER ───────────────────────── */

    OziAutocomplete.prototype._filterOptions = function (query) {
        var self = this, norm = this._normalize(query);
        if (!norm) return this.options.slice();
        // [3.x] resultado remoto deste termo: o servidor já filtrou (CPF, código…), aparece como veio. No debounce
        // de um termo novo, filtra a lista que está na tela, como antes.
        if (this.remoteResultFor !== null && String(query || '').trim() === this.remoteResultFor) return this.options.slice();
        return this.options.filter(function (o) {
            return self._normalize(o.label || '').indexOf(norm) !== -1 ||
                self._normalize(String(o.value || '')).indexOf(norm) !== -1;
        });
    };

    OziAutocomplete.prototype._filterAndRender = function (query) {
        this.filteredOptions  = this._filterOptions(query);
        this.highlightedIndex = -1;
        this._renderList();
    };

    OziAutocomplete.prototype._renderList = function () {
        this._renderOptions();
        this._placeDropdown();   // [3.x A7] a altura mudou
    };

    OziAutocomplete.prototype._renderOptions = function () {
        var self = this;
        this.list.innerHTML = '';
        this.input.removeAttribute('aria-activedescendant');
        if (this.isLoading) {
            // [3.x D13] o leitor anuncia "Buscando..." e "Nenhuma opção" (role="status", como no select)
            var loadingEl = _part(_make('div', { class: 'ozi-autocomplete-empty ozi-autocomplete-loading-msg', role: 'status' }), this.input, 'empty');
            loadingEl.textContent = this.msgSearch;
            this.list.appendChild(loadingEl);
            return;
        }
        if (!this.filteredOptions.length) {
            var emptyEl = _part(_make('div', { class: 'ozi-autocomplete-empty', role: 'status' }), this.input, 'empty');
            emptyEl.textContent = this.msgEmpty;
            this.list.appendChild(emptyEl);
            return;
        }
        // [3.x A9] o termo digitado é destacado no rótulo pelo helper comum (<mark class="ozi-autocomplete-mark">)
        var hl = (window.OZI && window.OZI.helpers) || window.OziHelpers;
        var term = String(this._text() || '').trim();
        this.filteredOptions.forEach(function (item, idx) {
            var isSel = !!(self.selectedItem && String(self.selectedItem.value) === String(item.value));
            // [3.x A5] <div role="option"> (fora da ordem de Tab; o foco fica no input), como no select
            var opt = _make('div', {
                id:              self.uid + '-opt-' + idx,
                role:            'option',
                class:           'ozi-autocomplete-option' + (isSel ? ' is-selected' : ''),
                'aria-selected': isSel ? 'true' : 'false',
                'data-index':    idx
            });
            _part(opt, self.input, 'option');
            var label = _make('span', { class: 'ozi-autocomplete-label' });
            label.textContent = item.label || item.value || '';
            opt.appendChild(label);
            if (term && hl && typeof hl.highlight === 'function') hl.highlight(label, term, { className: ('ozi-autocomplete-mark ' + (self.input.getAttribute('data-ozi-autocomplete-class-mark') || '')).trim() });
            if (item.subLabel) {
                var sub = _make('span', { class: 'ozi-autocomplete-sublabel' });
                sub.textContent = item.subLabel;
                opt.appendChild(sub);
            }
            self.list.appendChild(opt);
        });
    };

    /* ─── OPEN / CLOSE / HIGHLIGHT ──────────────── */

    OziAutocomplete.prototype._openDropdown = function () {
        if (this.isOpen) return;
        this.isOpen = true;
        this.dropdown.style.display = '';
        this._pop.open();                // [3.x S8] antes de medir; acompanha resize e rolagem
        this.input.setAttribute('aria-expanded', 'true');
        this._syncAriaRequired();
        this._placeDropdown();
    };
    OziAutocomplete.prototype._closeDropdown = function () {
        if (!this.isOpen) return;
        this.isOpen = false;
        this._pop.close();               // [3.x S8] esconde e tira o .is-drop-up
        this.dropdown.style.display = 'none';
        this.input.setAttribute('aria-expanded', 'false');
        this._clearHighlight();
    };
    OziAutocomplete.prototype._clearHighlight = function () {
        this.highlightedIndex = -1;
        this.input.removeAttribute('aria-activedescendant');
        Array.prototype.forEach.call(this.list.querySelectorAll('.ozi-autocomplete-option'), function (o) { o.classList.remove('is-highlighted'); });
    };

    OziAutocomplete.prototype._highlightOption = function (idx) {
        var opts = this.list.querySelectorAll('.ozi-autocomplete-option');
        if (!opts.length) { this.highlightedIndex = -1; return; }
        idx = Math.max(0, Math.min(idx, opts.length - 1));
        this.highlightedIndex = idx;
        Array.prototype.forEach.call(opts, function (o) { o.classList.remove('is-highlighted'); });
        var cur = opts[idx];
        cur.classList.add('is-highlighted');
        this.input.setAttribute('aria-activedescendant', cur.id);   // [3.x A5] o leitor anuncia a opção das setas
        var lEl = this.dropdown, oEl = cur;
        if (lEl && oEl) {
            var oT = oEl.offsetTop, oB = oT + oEl.offsetHeight;
            var lT = lEl.scrollTop, lB = lT + lEl.clientHeight;
            if (oT < lT) lEl.scrollTop = oT;
            else if (oB > lB) lEl.scrollTop = oB - lEl.clientHeight;
        }
    };

    OziAutocomplete.prototype._highlightNext = function () {
        if (!this.isOpen || !this.filteredOptions.length) return;
        this._highlightOption(this.highlightedIndex + 1);
    };
    OziAutocomplete.prototype._highlightPrev = function () {
        if (!this.isOpen || !this.filteredOptions.length) return;
        this._highlightOption(this.highlightedIndex <= 0 ? this.filteredOptions.length - 1 : this.highlightedIndex - 1);
    };

    /* ─── SELEÇÃO ───────────────────────────────── */

    /**
     * [3.x] Um aviso de mudança só, e só quando o valor muda: ozi:change (o core transforma o do usuário em
     * `input`/`change` com o valor, para o wire:model). Depois, os campos do grupo `unique` conferem de novo.
     */
    OziAutocomplete.prototype._commit = function (source) {
        var v = this.getValue();
        if (_sameValue(v, this._lastValue)) return false;
        this._lastValue = v;
        this._emit('ozi:change', { value: v, item: this.selectedItem, source: source || 'user' });
        this._recheckGroup();
        return true;
    };

    OziAutocomplete.prototype._selectItem = function (item) {
        if (!item) return;
        this.selectedItem = item;
        this._typed = false;
        this._setText(item.label || '');
        this._syncHidden();
        this._filterAndRender(this._text());
        this._closeDropdown();
        this._clearInvalid();
        this._commit('user');
        this._validateUnique();
    };

    // o oculto leva o mesmo valor do campo (com -free, o texto quando não há opção escolhida)
    OziAutocomplete.prototype._syncHidden = function () {
        if (!this.hidden) return;
        var v = this.getValue();
        this.hidden.value = v == null ? '' : String(v);
    };

    OziAutocomplete.prototype._findByLabel = function (text) {
        var norm = this._normalize(text);
        if (!norm) return null;
        for (var i = 0; i < this.options.length; i++) {
            if (this._normalize(this.options[i].label || '') === norm) return this.options[i];
        }
        return null;
    };

    /** Fim da interação (blur, Tab, Enter, clique fora): o texto vira a escolha exata, ou (sem -free) nada. */
    OziAutocomplete.prototype._syncInputToSelectionOrExactMatch = function () {
        var text = this._text().trim();
        if (!text) { this._clearSelection('user'); return; }
        if (!(this.selectedItem && text === String(this.selectedItem.label || ''))) {
            var exact = this._findByLabel(text);
            if (exact) {
                this.selectedItem = exact;
                this._setText(exact.label || '');
            } else {
                this.selectedItem = null;   // sem -free o valor fica vazio; com -free o valor é o texto
            }
        }
        this._syncHidden();
        this._commit('user');
        this._validateLoose();
    };

    /**
     * Escolha inicial: pelo oculto, pelo rótulo no campo ou (3.x A1) pelo valor no campo — o Livewire/Alpine pode
     * ter gravado o valor da opção no <input> antes de o autocomplete montar. Com -free, texto sem opção fica.
     */
    OziAutocomplete.prototype._syncInitialFromHidden = function () {
        var self = this;
        var hVal = String(this.hidden ? this.hidden.value : '').trim();
        var iVal = this._text().trim();
        var pick = null;
        if (hVal) pick = this.options.filter(function (o) { return String(o.value) === hVal; })[0] || null;
        if (!pick && iVal) {
            var same = this.options.filter(function (o) { return self._normalize(o.label || '') === self._normalize(iVal); });
            pick = same.filter(function (o) { return o.selected === true; })[0] || same[0] ||
                   this.options.filter(function (o) { return String(o.value) === iVal; })[0] || null;
        }
        this.selectedItem = pick;
        if (pick) this._setText(pick.label || '');
        else if (!this.free) this._warnMissing([iVal]);
        this._syncHidden();
        this._lastValue = this.getValue();
    };

    /**
     * [3.x B13, camada 2] Valor que não está nas opções: o campo fica vazio e o envio também. Avisa em desenvolvimento,
     * um instante depois (a lista pode chegar na sequência). `values` vazio cancela o aviso pendente.
     */
    OziAutocomplete.prototype._warnMissing = function (values) {
        var self = this;
        clearTimeout(this._missingTimer);
        values = (values || []).filter(function (v) { return v != null && String(v).trim() !== ''; });
        if (!values.length) return;
        this._missingTimer = setTimeout(function () {
            if (self._destroyed) return;
            var gone = values.filter(function (v) { return !self.options.some(function (o) { return o && String(o.value) === String(v); }); }).join(', ');
            if (!gone) return;
            _devWarn('missing:' + self.key + ':' + gone, {
                'pt-BR': self.key + ': o valor ' + gone + ' não está nas opções: o campo fica sem escolha e é enviado vazio. Passe o registro atual em :options (ou no <script data-ozi-autocomplete-options>).',
                en:      self.key + ': value ' + gone + ' is not in the options: nothing is selected and the field is sent empty. Pass the current record in :options (or in <script data-ozi-autocomplete-options>).',
                es:      self.key + ': el valor ' + gone + ' no está en las opciones: el campo queda sin elección y se envía vacío. Pase el registro actual en :options (o en <script data-ozi-autocomplete-options>).'
            });
        }, 300);
    };

    /** Limpa o campo. `source` ('user' | 'api') é o do ozi:change, que só sai se havia valor. */
    OziAutocomplete.prototype._clearSelection = function (source) {
        this.selectedItem = null;
        this._typed = this._looseShown = false;
        this._setText('');
        this._clearInvalid();
        this._syncHidden();
        this._filterAndRender('');
        this._commit(source || 'user');
    };

    /* ─── VALIDAÇÃO ─────────────────────────────── */

    /** Tem valor? (opção escolhida; com -free, também texto) */
    OziAutocomplete.prototype._hasValue = function () {
        var v = this.getValue();
        return v != null && v !== '';
    };

    OziAutocomplete.prototype.isValid = function () {
        if (this.isRequired() && !this._hasValue()) return false;
        return !this._uniqueViolated() && !this._isLoose();   // [3.x A4] repetido no grupo, ou texto fora da lista
    };

    /** Mensagem do erro: a do valor repetido ou a do texto fora da lista, quando é o caso; senão a do obrigatório. */
    OziAutocomplete.prototype._markInvalid = function (msg) {
        _classListOp(this.input, this._classMap('valid', 'ozi-valid'), 'remove');
        _classListOp(this.input, this._classMap('invalid', 'ozi-invalid'), 'add');
        if (!msg) msg = this._uniqueViolated() ? this.uniqueMessage
            : this._isLoose() ? _t('autocomplete.notInList', 'Escolha um item da lista.') : _requiredMessageOf(this.input);
        if (this.feedback) {
            this.feedback.textContent = msg;
            this.feedback.style.display = 'block';   // o CSS a esconde; no tema tailwind nada a mostrava de volta
            // [3.x A4 + V5] o leitor de tela ouve o erro: aria-invalid e aria-describedby apontando o feedback
            this.input.setAttribute('aria-invalid', 'true');
            var ids = String(this.input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
            if (ids.indexOf(this.feedback.id) === -1) { ids.push(this.feedback.id); this.input.setAttribute('aria-describedby', ids.join(' ')); }
        }
    };

    OziAutocomplete.prototype._clearInvalid = function () {
        var clsValid   = this._classMap('valid',   'ozi-valid');
        var clsInvalid = this._classMap('invalid', 'ozi-invalid');
        _classListOp(this.input, clsInvalid, 'remove');
        _classListOp(this.input, clsValid,   'remove');
        if (this.feedback) {
            this.feedback.style.display = 'none';
            this.input.removeAttribute('aria-invalid');
            var fid = this.feedback.id;
            var ids = String(this.input.getAttribute('aria-describedby') || '').split(/\s+/).filter(function (x) { return x && x !== fid; });
            if (ids.length) this.input.setAttribute('aria-describedby', ids.join(' '));
            else this.input.removeAttribute('aria-describedby');
        }
    };

    OziAutocomplete.prototype.validate = function (focusOnError) {
        var valid = this.isValid();
        if (!valid) {
            this._markInvalid();
            if (focusOnError) this.input.focus();
        } else {
            this._clearInvalid();
            // [FIX-B] fallback neutro OZI em vez de 'is-valid' (BS5)
            if (this.isRequired()) _classListOp(this.input, this._classMap('valid', 'ozi-valid'), 'add');
        }
        return valid;
    };

    // [3.x B13] `message`: o texto do servidor (data-ozi-error), no lugar do obrigatório
    OziAutocomplete.prototype.setState = function (state, message) {
        this._clearInvalid();
        if (state === 'invalid') this._markInvalid(message);
        else if (this._looseShown && this._isLoose()) { this._markInvalid(); return; }   // salvou, e o texto segue fora da lista
        if (state === 'valid')   _classListOp(this.input, this._classMap('valid', 'ozi-valid'), 'add');
    };

    /* ─── EMIT — contrato v2, sem dual-dispatch ─── */
    // O formato antigo do jQuery (event, items) saiu na 3.x com a ponte da v1 (B2): os dados vêm em event.detail.

    OziAutocomplete.prototype._emit = function (eventName, payload) {
        payload = payload || {};
        var detail = {
            component: 'ozi-autocomplete',
            name:      this.key,
            value:     ('value' in payload) ? payload.value : this.getValue(),
            items:     payload.item ? [payload.item] : [],
            source:    payload.source || 'user'
        };

        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(this.input, eventName, detail);
        } else if (typeof CustomEvent === 'function') {
            this.input.dispatchEvent(new CustomEvent(eventName, { bubbles: true, detail: detail }));
        }
    };

    /* ─── I/O PÚBLICO ───────────────────────────── */

    /** Valor: o da opção escolhida; com -free (A10), o texto digitado quando nenhuma opção casa; senão null. */
    OziAutocomplete.prototype.getValue = function () {
        if (this.selectedItem) return this.selectedItem.value;
        if (this.free) { var t = this._text().trim(); return t ? t : null; }
        return null;
    };
    OziAutocomplete.prototype.getItem   = function () { return this.selectedItem || null; };

    /**
     * Escreve o valor (API e `el.value = …`): a opção com esse valor; com -free, valor fora da lista vira o texto.
     * ozi:change com source 'api' só quando muda.
     */
    OziAutocomplete.prototype.setValue = function (value) {
        var found = value == null ? null : this.options.filter(function (o) { return String(o.value) === String(value); })[0];
        if (!found) {
            if (this.free && value != null && String(value).trim() !== '') {
                this.selectedItem = null;
                this._setText(String(value));
                this._syncHidden();
                this._filterAndRender(this._text());
                this._closeDropdown();
                this._clearInvalid();
                this._commit('api');
                this._validateUnique();
                return String(value);
            }
            this._clearSelection('api');
            this._warnMissing([value]);
            return null;
        }
        this._warnMissing([]);
        this.selectedItem = found;
        this._setText(found.label || '');
        this._syncHidden();
        this._filterAndRender(this._text());
        this._closeDropdown();
        this._clearInvalid();
        this._commit('api');
        this._validateUnique();
        return found.value;
    };

    /**
     * [3.x S3/S16, autor 11/12, igual ao select] Lista nova: a escolha que continua fica (com o objeto novo); a que
     * saiu é limpa, com ozi:change `source: 'api'`. Sem escolha, o texto digitado sai (com -free, é o valor que
     * sai, com evento). O cache da busca esvazia.
     */
    OziAutocomplete.prototype.setOptions = function (options) {
        var had = this.selectedItem;
        this._abortRemote();
        if (this._searcher) this._searcher.clear();
        this.remoteResultFor = null;
        this.remoteHasMore   = false;
        this.options         = this._cloneOptions(this._normalizeOptions(Array.isArray(options) ? options : []));
        this.initialOptions  = this._cloneOptions(this.options);
        this.filteredOptions = this.options.slice();
        var kept = had ? this.options.filter(function (o) { return o && String(o.value) === String(had.value); })[0] : null;
        if (kept) {
            this.selectedItem = kept;
            this._setText(kept.label || '');
            this._syncHidden();
            this._filterAndRender(this._text());
            return;
        }
        this._clearSelection('api');
    };

    OziAutocomplete.prototype.destroy = function () {
        this._log('autocomplete:destroy', { key: this.key }, true);
        this._destroyed = true;
        clearTimeout(this._missingTimer);
        this._abortRemote();
        // [4.2.1] todos os listeners (input, dropdown, document), não só o do document
        (this._listeners || []).forEach(function (l) { l[0].removeEventListener(l[1], l[2], !!l[3]); });
        this._listeners = [];
        if (this._pop) this._pop.destroy();   // [3.x K5 camada 2] para de acompanhar resize/rolagem
        // [4.2.1] destroy no meio de uma busca deixava o input com a classe de carregamento
        this.isLoading = false;
        this.input.classList.remove('ozi-autocomplete-loading');
        _classListOp(this.input, this._classMap('loading', 'ozi-loading'), 'remove');
        if (this.dropdown) this.dropdown.remove();
        if (this.hidden)   this.hidden.remove();
        this._clearInvalid();
        this._restoreAria();   // [3.x A5] o input volta com os atributos que tinha
        if (this.feedback) this.feedback.remove();
        if (this.wrap && this.input.parentElement === this.wrap && this.wrap.parentNode) {
            this.wrap.parentNode.insertBefore(this.input, this.wrap);
            this.wrap.remove();
        }
        var clsValid   = this._classMap('valid',   'ozi-valid');
        var clsInvalid = this._classMap('invalid', 'ozi-invalid');
        this.input.classList.remove('ozi-autocomplete-input');
        _classListOp(this.input, clsValid,   'remove');
        _classListOp(this.input, clsInvalid, 'remove');
        delete this.input.__oziAutocompleteInitialized;
        var reg = _reg();
        if (reg) reg.remove(this.input, this);
    };

    OziAutocomplete.prototype.reload = function () {
        var el = this.input; this.destroy();
        var fresh = new OziAutocomplete(el); fresh.init();
        _reg().set(el, fresh);
        _control(el);   // já ligado no 1º init: o core não liga de novo (o valor segue pela API)
        return fresh;
    };

    /* ─── API ESTÁTICA ──────────────────────────── */

    // [3.x B9] elemento → a dele; 'chave' → a 1ª da página; senão seletor CSS
    function _resolve(k) {
        var reg = _reg();
        return reg ? reg.get(k) : null;
    }

    var autocompleteAPI = {
        init: function (root) {
            var scope = !root ? document
                      : (typeof root === 'string' ? document.querySelector(root)
                        : (root.querySelectorAll ? root : null));
            if (!scope) return;

            var targets = (scope.nodeType === 1 && scope.matches && scope.matches('[data-ozi-autocomplete]')) ? [scope] : [];
            targets = targets.concat(Array.prototype.slice.call(scope.querySelectorAll('[data-ozi-autocomplete]')));

            // [3.x B9] instância por elemento: a chave pode repetir na página (todos montam)
            var reg = _reg();
            if (!reg) return;
            // quem saiu do DOM sem destroy (re-render, wire:navigate) é destruído antes
            reg.sweep(function (inst) { inst.destroy(); });

            targets.forEach(function (el) {
                var key = reg.keyOf(el);
                if (!key) return;
                if (reg.of(el) && el.__oziAutocompleteInitialized) return;

                try {
                    var inst = reg.set(el, new OziAutocomplete(el));
                    inst.init();
                    _control(el);   // depois de entrar no registro (o core lê o valor pela API)
                    reg.warnSameForm(el);   // mesma chave no mesmo <form>: monta, mas avisa
                } catch (e) {
                    _devWarn('init:' + key, {
                        'pt-BR': 'o autocomplete "' + key + '" não iniciou: ' + e.message,
                        en:      'autocomplete "' + key + '" did not start: ' + e.message,
                        es:      'el autocomplete "' + key + '" no se inició: ' + e.message
                    });
                }
            });
        },
        get:        function (k)       { return _resolve(k); },
        /* [4.2.0, N8] ganchos do OZI.inspect (core/ozi-inspect.js): só leitura */
        inspect:    function (el) {
            // [3.x B9] a instância é a do próprio elemento (chave repetida no mesmo form: a parte genérica aponta)
            var reg = _reg(), i = reg ? reg.of(el) : null;
            if (!i) return { mounted: false, problems: [] };
            var item = i.getItem();
            return {
                mounted: true,
                state: {
                    value:   i.getValue(),
                    label:   item && item.label != null ? String(item.label) : null,
                    open:    !!i.isOpen,
                    options: (i.options || []).length
                }
            };
        },
        /* o dropdown é gerado fora do <input>: dele, a raiz é o input da instância */
        inspectRoot: function (el) {
            var dd = el && el.closest ? el.closest('.ozi-autocomplete-dropdown') : null;
            if (!dd) return null;
            var hit = _all().filter(function (i) { return i.dropdown === dd; })[0];
            return hit ? hit.input : null;
        },
        getAll:     function (k)       { var reg = _reg(); return reg ? reg.getAll(k) : []; },
        destroy:    function (k)       { var i = _resolve(k); if (i) i.destroy(); },
        reload:     function (k)       { var i = _resolve(k); return i ? i.reload() : null; },
        value:      function (k, v)    { var i = _resolve(k); if (!i) return undefined; return v === undefined ? i.getValue() : i.setValue(v); },
        item:       function (k)       { var i = _resolve(k); return i ? i.getItem() : null; },
        clear:      function (k)       { var i = _resolve(k); if (i) i._clearSelection('api'); },   // [3.x] API = source 'api'
        setOptions: function (k, opts) { var i = _resolve(k); if (i) i.setOptions(opts); }
    };

    /* ─── BOOT ──────────────────────────────────── */

    // [3.x A1/B5, camada 3] o <input> vira controle de formulário pelo core, genérico (#29, #41 B34b): `el.value` é
    // o valor da opção e `input`/`change` saem com ele na mudança. É o que liga o wire:model direto no input,
    // sem a ficha ozi-autocomplete.plugin.js.
    function _control(el) {
        var integ = window.OZI && window.OZI.integrations;
        if (integ && typeof integ.control === 'function') integ.control(el, 'autocomplete');
    }


    // [3.x B26] `isRequired` (o validate pergunta ao adapter) e `selector` (o input entra na coleta do gate sem
    // precisar do data-ozi-required copiado). O adapter recebe sempre o Element (sem `nativeElement`).
    function _registerAdapter() {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.registerAdapter !== 'function') return;
        validate.registerAdapter({
            name:       'ozi-autocomplete',
            selector:   '[data-ozi-autocomplete]',
            match:      function (el) { return el.hasAttribute('data-ozi-autocomplete'); },
            // [3.x A4] valor repetido no grupo (ou texto fora da lista) conta como obrigatório enquanto o erro existe: o gate barra o envio
            // (como o -min do ozi-check); sem erro, o campo opcional não é pintado de válido
            isRequired: function (el) { var i = _resolve(el); return i ? (i.isRequired() || i._uniqueViolated() || i._isLoose()) : (!el.disabled && _requiredOf(el)); },
            isValid:    function (el) { var i = _resolve(el); return i ? i.isValid() : true; },
            getValue:   function (el) { var i = _resolve(el); return i ? i.getValue() : null; },
            setState:   function (el, state, message) { var i = _resolve(el); if (i) i.setState(state, message); }
        });
    }

    function _boot() {
        autocompleteAPI.init();
        _registerAdapter();
        var OZI = window.OZI;
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.autocomplete = autocompleteAPI;
        }
        // re-init do conteúdo novo (Livewire, ozi-load): o OZI.hooks, com replay no core (#44 T-a)
        if (OZI && OZI.hooks && OZI.hooks.afterRender &&
            typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:autocomplete', function (root) {
                autocompleteAPI.init(root);
            });
        }
    }

    // [3.x] atribuído já no carregamento (a ficha e o OZI.inspect não caem mais no window.OziAutocomplete);
    // o _boot repete por segurança
    if (window.OZI && window.OZI.components) window.OZI.components.autocomplete = autocompleteAPI;

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0.
    // [3.x] window.oziAutocompleteInitFetched (depreciado na 2.x) saiu (autor 11/12, rampa B2)
    (function () {
        var h = _helpers();
        var get = function () { return autocompleteAPI; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziAutocomplete', 'window.OziAutocomplete', 'OZI.components.autocomplete', get, 'autocomplete');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziAutocomplete')) {
            Object.defineProperty(window, 'OziAutocomplete', { get: get, enumerable: false, configurable: true });
        }
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})();
