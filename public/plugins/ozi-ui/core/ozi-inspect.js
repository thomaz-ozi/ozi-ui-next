/**
 * ------------------------------------------
 * ozi-inspect
 * ------------------------------------------
 * Ver: 1.0.2
 * 2026-12-08
 *
 * Changelog:
 *   - 3.x (2026-12-26, B63) — problema `satellite-core`: o satélite do plugin pede um core mais novo que o da página.
 *   - 3.x (2026-12-15) — porta dos satélites (#63 item 3): o resumo da página traz `versions` ({ core,
 *       satellites: { nome: versão } }); atributo de plugin que virou satélite, sem o satélite, vira o problema
 *       `satellite-missing` (com o pacote a instalar); a chave da instância vem do `instanceKey` do manifesto
 *       (B51: saiu o caso `ns === 'audio'`); um satélite entra no resumo pelo registro do W001, como os do core.
 *   - 3.x (2026-12-12) — porte do editor (E3): o editor entra na instância por elemento; a chave repetida dele vira
 *       `duplicate-key-form` (só no mesmo <form>), como no select e no autocomplete. Saíram `duplicate-key` (página) e
 *       `stale-instance`: o registro do core varre quem saiu do DOM sem destroy.
 *   - 3.x (2026-12-11) — B9 (instância por elemento): select e autocomplete montam com a chave repetida; a
 *       chave repetida na página deixa de ser problema neles e vira `duplicate-key-form` só quando repete no
 *       MESMO <form> (no envio parecem o mesmo campo). O editor segue com `duplicate-key` na página até o porte (E3).
 *   - 3.x (2026-12-08, versão = a do pacote, #57) — piloto ozi-toggle, etapa 2:
 *       - manifesto: a fatia embutida no plugin (formato 2, OZI.attrs.runtime) vem primeiro, sem rede; o
 *         completo vem do OZI.manifest() (ozi-attrs.js), e saiu daqui o cálculo da URL (#41 B36);
 *       - formato 2: a config mostrada é a que o core resolveu (OZI.attrs.config), com a origem
 *         attribute / pluginConf / default, e valor inválido vira problema `bad-value` (#41 B34a);
 *       - histórico único (#42 B28): além do ozi:change, todo evento declarado nas fatias registradas
 *         (ozi:toggle-* etc.); `OziInspect._record(el, entrada)` para os `data-ozi-{plugin}-log`.
 *       - `data-ozi-required` vazio vale true em todo campo (#40 B25, porte do ozi-validate): saiu a
 *         mensagem `requiredEmpty` e o problema A2 dele (a ambiguidade da 2.x acabou).
 *       - (2026-12-10, porte do ozi-select) formato 2: o padrão `lang:chave` aparece como o texto, origem
 *         `i18n` com a chave (aparecia cru); atributo com `on` (script/template, ex. data-ozi-select-options)
 *         vai para `parts`, como no formato 1 (a fatia passou a levar o `on`).
 *   - v1.0.2: [FIX] `OZI.inspect.version` dizia 1.0.0 desde a 1.0.1; agora acompanha o cabeçalho.
 *   - v1.0.1 (pacote 2.13.1): `data-ozi-required=""` ganha mensagem própria (`requiredEmpty`, problema
 *       A2): diz que ali vale NÃO obrigatório e que no ozi-select/ozi-autocomplete o mesmo vazio torna o
 *       campo obrigatório (decisão do autor em 30/11: só avisar na 2.x; unificar fica para a v3). A dica
 *       do atributo que saiu vem traduzida (`OziAttrs.hintText`, ozi-attrs 1.2.1). Base dos assets: o
 *       `urlBase` deixou de sumir no wire:navigate (ozi-conf 3.2.1), mas a base do próprio <script src>
 *       segue sendo a fonte (não depende da ordem dos scripts).
 *
 * Responsabilidade:
 *   - `await OZI.inspect(alvo?, opts?)` (N8 do roadmap "pronto para IA", 2.13.0): o que um
 *     componente REALMENTE entendeu, para conferir pelo console (pessoa ou agente). Para cada
 *     componente: configuração efetiva com a origem de cada valor, problemas daquele elemento,
 *     estado e os últimos eventos. Sem alvo: o resumo da página.
 *   - Desenho fechado com o autor em 2026-11-29 (ozi-ui-docs/v2/roadmap/ozi-inspect-n8.md,
 *     decisões D1–D11).
 *
 * Como funciona:
 *   - Parte genérica (D1): lê o manifesto do plugin sob demanda (fetch, cache por plugin; D2) e,
 *     para cada atributo, dá o valor e a origem: `attribute` (no elemento) → `i18n` (padrão
 *     `lang:chave`) → `default` (padrão do manifesto). `pluginConf` só quando o gancho do plugin
 *     confirma (D9); o `pluginConf` do plugin é sempre listado à parte, sem afirmar ligação.
 *   - Gancho (D7): se a API pública do plugin tiver `inspect(el)`, ele devolve
 *     `{ mounted, state, problems, config }` e o `config` dele substitui a entrada genérica (ele sabe
 *     o que usou). Gancho que lança exceção vira o problema `hook-failed`, nunca derruba o inspect.
 *     `inspectRoot(el)` opcional: a raiz do componente quando `el` está na UI que o plugin gerou fora
 *     dela (editor, autocomplete).
 *   - Eventos (D6): um ouvinte de `ozi:change` no document guarda os últimos 10 por raiz, só em
 *     desenvolvimento (mesma regra do OZI-W001: OziAttrs.enabled()).
 *   - Resultado (D3): objeto JSON serializável (nada de nó DOM nem função). Resumo impresso com
 *     console.group só em desenvolvimento, ou com `{ print: true }`. OZI.inspect existe sempre.
 *
 * Dependências: core/ozi-attrs.js (registro, sugestões, enabled). Opcionais: OziConf (base,
 *   _pluginMap, pluginConf), OZI.lang (i18n), OZI.integrations (adapter livewire).
 * Expõe: OZI.inspect(alvo?, opts?) e window.OziInspect (o mesmo, mais `_events` para os aceites).
 */

(function (window, document) {
    'use strict';

    // [1] GUARD — singleton (o @oziScripts reinsere scripts no wire:navigate)
    if (window.OziInspect) {
        if (window.OZI && !window.OZI.inspect) window.OZI.inspect = window.OziInspect;
        return;
    }

    // ─────────────────────────────────────────────
    // [2] CONSTANTES
    // ─────────────────────────────────────────────

    var EVENTS_MAX = 10;

    // [3.x] a base do manifesto (URL) mora no ozi-attrs.js (OZI.manifest), não mais aqui
    var TRUE_WORDS  = { 'true': 1, '1': 1, 'yes': 1, 'on': 1 };
    var FALSE_WORDS = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    // ─────────────────────────────────────────────
    // [3] MENSAGENS (pt-BR / en / es) — R11, fallback pt-BR
    // ─────────────────────────────────────────────

    var DICT = {
        'pt-BR': { inspect: {
            notLoaded:   "plugin '{plugin}' não carregado: acrescente-o ao @oziScripts (ou ao oziConf({ plugins }))",
            notMounted:  'o componente não montou neste elemento',
            satelliteCore: 'o satélite "{package}" pede o core {needs} ou mais novo, e esta página usa o {core}',
            unknown:     'atributo desconhecido "{name}"',
            didYouMean:  'você quis dizer {list}?',
            gone:        'ele saiu na {since}',
            goneHint:    'ele saiu na {since}; use {hint}',
            emptyBool:   'presente mas sem "true": vale o padrão ({value}). Use ="true" (armadilha A2)',
            badValue:    'valor "{value}" fora de {values}',
            flagFalse:   '="{value}" desliga',
            depMissing:  "dependência '{dep}' não carregada",
            noIgnore:    'ligação do Livewire (data-ozi-livewire-model, -native…) fora de um wire:ignore: o Livewire pode refazer o DOM do componente',
            noManifest:  'manifesto indisponível ({url}): config só com os atributos presentes',
            hookFailed:  'o gancho inspect() do plugin falhou: {message}',
            notFound:    'nenhum elemento para {target}',
            noComponent: 'o elemento não pertence a nenhum componente do ozi-ui',
            eventsProd:  'gravado só em desenvolvimento',
            duplicateKeyForm: 'a chave "{key}" se repete no mesmo <form> ({n} elementos): todos montam, mas no envio parecem o mesmo campo',
            noItems:     'o seletor de itens não achou nada',
            noContent:   'nenhum conteúdo com este nome',
            cssMissing:  'ozi-{plugin}.css não está entre as folhas de estilo da página: falta o @oziStyles(["{plugin}"])? (se o CSS vem num bundle do app, ignore)',
            summary:     '{n} componente(s), {p} com problema',
            title:       'OZI.inspect'
        } },
        'en': { inspect: {
            notLoaded:   "plugin '{plugin}' not loaded: add it to @oziScripts (or to oziConf({ plugins }))",
            notMounted:  'the component did not mount on this element',
            satelliteCore: 'satellite "{package}" needs core {needs} or newer, and this page uses {core}',
            unknown:     'unknown attribute "{name}"',
            didYouMean:  'did you mean {list}?',
            gone:        'it was removed in {since}',
            goneHint:    'it was removed in {since}; use {hint}',
            emptyBool:   'present without "true": the default applies ({value}). Use ="true" (pitfall A2)',
            badValue:    'value "{value}" not in {values}',
            flagFalse:   '="{value}" turns it off',
            depMissing:  "dependency '{dep}' not loaded",
            noIgnore:    'Livewire binding (data-ozi-livewire-model, -native…) outside a wire:ignore: Livewire may redo the component DOM',
            noManifest:  'manifest unavailable ({url}): config only has the attributes present',
            hookFailed:  "the plugin's inspect() hook failed: {message}",
            notFound:    'no element for {target}',
            noComponent: 'the element does not belong to any ozi-ui component',
            eventsProd:  'recorded only in development',
            duplicateKeyForm: 'key "{key}" repeats in the same <form> ({n} elements): all of them mount, but on submit they look like the same field',
            noItems:     'the item selector found nothing',
            noContent:   'no content with this name',
            cssMissing:  'ozi-{plugin}.css is not among the page stylesheets: missing @oziStyles(["{plugin}"])? (ignore if the CSS comes in an app bundle)',
            summary:     '{n} component(s), {p} with problems',
            title:       'OZI.inspect'
        } },
        'es': { inspect: {
            notLoaded:   "plugin '{plugin}' no cargado: agréguelo a @oziScripts (o a oziConf({ plugins }))",
            notMounted:  'el componente no se montó en este elemento',
            satelliteCore: 'el satélite "{package}" pide el core {needs} o más nuevo, y esta página usa el {core}',
            unknown:     'atributo desconocido "{name}"',
            didYouMean:  '¿quiso decir {list}?',
            gone:        'se eliminó en la {since}',
            goneHint:    'se eliminó en la {since}; use {hint}',
            emptyBool:   'presente sin "true": vale el predeterminado ({value}). Use ="true" (trampa A2)',
            badValue:    'valor "{value}" fuera de {values}',
            flagFalse:   '="{value}" lo apaga',
            depMissing:  "dependencia '{dep}' no cargada",
            noIgnore:    'enlace de Livewire (data-ozi-livewire-model, -native…) fuera de un wire:ignore: Livewire puede rehacer el DOM del componente',
            noManifest:  'manifiesto no disponible ({url}): config solo con los atributos presentes',
            hookFailed:  'el gancho inspect() del plugin falló: {message}',
            notFound:    'ningún elemento para {target}',
            noComponent: 'el elemento no pertenece a ningún componente de ozi-ui',
            eventsProd:  'grabado solo en desarrollo',
            duplicateKeyForm: 'la clave "{key}" se repite en el mismo <form> ({n} elementos): todos se montan, pero al enviar parecen el mismo campo',
            noItems:     'el selector de ítems no encontró nada',
            noContent:   'ningún contenido con este nombre',
            cssMissing:  'ozi-{plugin}.css no está entre las hojas de estilo de la página: ¿falta @oziStyles(["{plugin}"])? (si el CSS viene en un bundle de la app, ignore)',
            summary:     '{n} componente(s), {p} con problemas',
            title:       'OZI.inspect'
        } }
    };

    var _dictRegistered = false;
    function _t(key, params) {
        var lang = window.OZI && window.OZI.lang;
        if (!_dictRegistered && lang && typeof lang.register === 'function') {
            Object.keys(DICT).forEach(function (l) { lang.register(l, DICT[l]); });
            _dictRegistered = true;
        }
        var full = 'inspect.' + key;
        var text = null;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(full, params);
            if (v && v !== full) text = v;
        }
        if (text === null) text = DICT['pt-BR'].inspect[key] || key;
        return String(text).replace(/\{(\w+)\}/g, function (m, k) {
            return params && params[k] !== undefined ? params[k] : m;
        });
    }

    // ─────────────────────────────────────────────
    // [4] ACESSO AO CORE (tudo opcional, nada lança)
    // ─────────────────────────────────────────────

    function _attrs()    { return window.OziAttrs || (window.OZI && window.OZI.attrs) || null; }
    function _confObj()  {
        var c = window.OziConf;
        try { return (c && c.get && c.get()) || (window.OZI && window.OZI.conf) || {}; } catch (e) { return {}; }
    }
    function _pluginMap() {
        try { return (window.OziConf && window.OziConf.getPluginMap && window.OziConf.getPluginMap()) || {}; } catch (e) { return {}; }
    }
    function _devMode() {
        var a = _attrs();
        try { return !!(a && a.enabled && a.enabled()); } catch (e) { return false; }
    }
    function _meta() {
        var a = _attrs();
        return (a && a.meta) ? a.meta() : { namespaces: [], registry: {}, shared: [], sharedInternal: [] };
    }

    /** API pública do plugin: components / modules / behaviors (livewire = adapter registrado). */
    function _api(ns) {
        var O = window.OZI || {};
        if (ns === 'livewire') {
            var i = O.integrations;
            return (i && i.getAdapter && i.getAdapter('livewire')) || null;
        }
        return (O.components && O.components[ns]) || (O.modules && O.modules[ns]) ||
               (O.behaviors && O.behaviors[ns]) || null;   // 3.x: o ozi-load está em OZI.modules.load
    }

    function _camel(s) { return String(s).replace(/-([a-z])/g, function (m, c) { return c.toUpperCase(); }); }

    // ─────────────────────────────────────────────
    // [5] MANIFESTO (sob demanda, cache por plugin) — D2
    // ─────────────────────────────────────────────

    var _manifests = {};

    /** { manifest, url }: a fatia embutida (formato 2) primeiro; senão o .json pelo OZI.manifest(). */
    function _manifest(ns) {
        if (_manifests[ns]) return _manifests[ns];
        var a  = _attrs();
        var rt = a && typeof a.runtime === 'function' ? a.runtime(ns) : null;
        var p;
        if (rt) {
            p = Promise.resolve({ manifest: rt, url: '(embutido no plugin)' });
        } else if (a && typeof a.manifest === 'function') {
            var url = a.manifest.url ? a.manifest.url(ns) : null;
            p = a.manifest(ns).then(function (m) { return { manifest: m, url: url }; });
        } else {
            p = Promise.resolve({ manifest: null, url: null });
        }
        _manifests[ns] = p;
        return p;
    }

    // ─────────────────────────────────────────────
    // [6] RAIZ E PERTENCIMENTO
    // ─────────────────────────────────────────────

    /** Atributos de autor do namespace presentes no elemento (sem os internos). */
    function _authorAttrsOf(el, ns, meta) {
        var out = [];
        if (!el || !el.attributes) return out;
        var isLoad = ns === 'load';   // 3.x: os data-zld-* da 2.x contam como do ozi-load (o gancho aponta o nome novo)
        var reg   = meta.registry[ns];
        var internal = {};
        if (reg) reg.internal.forEach(function (s) { internal['data-ozi-' + ns + '-' + s] = true; });
        for (var i = 0; i < el.attributes.length; i++) {
            var n = el.attributes[i].name;
            if (isLoad && n.indexOf('data-zld-') === 0) { out.push(n); continue; }
            if ((n === 'data-ozi-' + ns || n.indexOf('data-ozi-' + ns + '-') === 0) && !internal[n]) out.push(n);
        }
        return out;
    }

    // o tema e o skin são da página (o ozi-theme.js escreve no <html>), não de um campo
    var PAGE_ATTR = /^data-ozi-(theme|skin)/;

    function _hasShared(el, meta) {
        return meta.shared.some(function (n) { return !PAGE_ATTR.test(n) && el.hasAttribute && el.hasAttribute(n); });
    }

    function _namespacesOf(el, meta) {
        // <script data-ozi-select-options> / <template data-ozi-select-footer>: parte, nunca raiz
        if (el.tagName === 'SCRIPT' || el.tagName === 'TEMPLATE') return [];
        var list = meta.namespaces.slice();   // 3.x: o ozi-load (data-ozi-load-*) entrou no registro
        var out  = list.filter(function (ns) { return _authorAttrsOf(el, ns, meta).length > 0; });
        // campo só com os compartilhados (data-ozi-required…) é do validate
        if (!out.length && _hasShared(el, meta)) out.push('validate');
        return out;
    }

    /**
     * Sobe de `el` até a raiz do componente: `{ el, nss }` ou null.
     * 1. `inspectRoot(el)` do gancho: a raiz quando `el` está na UI que o plugin gerou fora dela
     *    (editor, autocomplete) ou quando a unidade do componente não leva atributo (o <form> do auth).
     * 2. ancestral mais próximo com atributo de autor.
     */
    function _rootOf(el, meta) {
        var names = meta.namespaces;
        for (var i = 0; i < names.length; i++) {
            var api = _api(names[i]);
            if (api && typeof api.inspectRoot === 'function') {
                try {
                    var r = api.inspectRoot(el);
                    if (r && r.nodeType === 1) {
                        var extra = _namespacesOf(r, meta).filter(function (n) { return n !== names[i]; });
                        return { el: r, nss: [names[i]].concat(extra) };
                    }
                } catch (e) { /* segue */ }
            }
        }
        var cur = el;
        while (cur && cur.nodeType === 1) {
            var nss = _namespacesOf(cur, meta);
            if (nss.length) return { el: cur, nss: nss };
            cur = cur.parentElement;
        }
        return null;
    }

    function _describe(el) {
        if (!el || el.nodeType !== 1) return String(el);
        var s = '<' + el.tagName.toLowerCase();
        var shown = 0;
        for (var i = 0; i < el.attributes.length && shown < 4; i++) {
            var a = el.attributes[i];
            // ⚠️ nunca o valor de campo (senha!): o resultado vai para console, log e agente
            if (a.name === 'value') continue;
            shown++;
            var v = String(a.value);
            s += ' ' + a.name + (v === '' ? '' : '="' + (v.length > 40 ? v.slice(0, 40) + '…' : v) + '"');
        }
        if (el.attributes.length > shown + (el.hasAttribute('value') ? 1 : 0)) s += ' …';
        return s + '>';
    }

    // ─────────────────────────────────────────────
    // [7] EVENTOS — D6 (só em desenvolvimento)
    // ─────────────────────────────────────────────

    var _events = typeof WeakMap !== 'undefined' ? new WeakMap() : null;

    function _short(v) {
        try {
            var s = JSON.stringify(v);
            if (s === undefined) return String(v);
            return s.length > 200 ? JSON.parse(JSON.stringify(s.slice(0, 200) + '…')) : JSON.parse(s);
        } catch (e) { return String(v); }
    }

    function _pad(n, w) { n = String(n); while (n.length < w) n = '0' + n; return n; }
    function _now() {
        var d = new Date();
        return _pad(d.getHours(), 2) + ':' + _pad(d.getMinutes(), 2) + ':' + _pad(d.getSeconds(), 2) + '.' + _pad(d.getMilliseconds(), 3);
    }

    function _onChange(e) {
        if (!_events || !_devMode()) return;
        var target = e.target && e.target.nodeType === 1 ? e.target : null;
        if (!target) return;
        var found = _rootOf(target, _meta());
        var root  = found ? found.el : target;
        var d     = e.detail || {};
        var list = _events.get(root);
        if (!list) { list = []; _events.set(root, list); }
        list.push({ name: e.type, component: d.component || null, value: _short(d.value),
                    source: d.source || null, at: _now() });
        if (list.length > EVENTS_MAX) list.shift();
    }

    var _listening = {};
    function _listen(name) {
        if (_listening[name] || !document || !document.addEventListener) return;
        _listening[name] = true;
        document.addEventListener(name, _onChange, true);
    }
    _listen('ozi:change');

    // [3.x B28] eventos declarados nas fatias dos manifestos (formato 2): os já registrados e os próximos
    function _listenManifest(slice) {
        (slice && slice.events || []).forEach(function (ev) { if (ev && ev.name) _listen(ev.name); });
    }
    (function () {
        var a = _attrs();
        if (!a) return;
        var prev = a._onManifest;
        a._onManifest = function (slice) { _listenManifest(slice); if (typeof prev === 'function') prev(slice); };
        (a.meta ? a.meta().namespaces : []).forEach(function (ns) { if (a.runtime) _listenManifest(a.runtime(ns)); });
    })();

    /** [3.x B28] entrada no histórico de um elemento (para os data-ozi-{plugin}-log). Só em desenvolvimento. */
    function _record(el, entry) {
        if (!_events || !_devMode() || !el || el.nodeType !== 1) return;
        var found = _rootOf(el, _meta());
        var root  = found ? found.el : el;
        var list = _events.get(root);
        if (!list) { list = []; _events.set(root, list); }
        var e = { name: (entry && entry.name) || 'log', at: _now() };
        for (var k in entry) if (k !== 'name') e[k] = _short(entry[k]);
        list.push(e);
        if (list.length > EVENTS_MAX) list.shift();
    }

    // ─────────────────────────────────────────────
    // [8] CONFIG GENÉRICA — D1, D9
    // ─────────────────────────────────────────────

    function _parse(attr, raw) {
        var type = attr.type;
        if (raw === null) return undefined;
        var low = String(raw).trim().toLowerCase();
        if (type === 'flag') return !FALSE_WORDS[low];
        if (type === 'bool') return TRUE_WORDS[low] ? true : (FALSE_WORDS[low] ? false : null);
        if (type === 'int')  { var n = parseInt(raw, 10); return isNaN(n) ? raw : n; }
        return raw;
    }

    function _defaultOf(attr) {
        var d = attr['default'];
        if (d === undefined) {
            if (attr.type === 'flag') return { value: false, from: 'default' };
            if (attr.type === 'bool') return { value: false, from: 'default' };
            return null;
        }
        if (typeof d === 'string' && d.indexOf('lang:') === 0) {
            var key  = d.slice(5);
            var lang = window.OZI && window.OZI.lang;
            var v    = (lang && lang.t) ? lang.t(key) : key;
            return { value: v, from: 'i18n', key: key };
        }
        return { value: d, from: 'default' };
    }

    /** Variantes `{bp}` do manifesto viram os nomes reais. */
    function _expand(attrs) {
        var out = [];
        attrs.forEach(function (a) {
            if (a.variants && a.name.indexOf('{') > -1) {
                a.variants.forEach(function (v) {
                    var c = {}; for (var k in a) c[k] = a[k];
                    c.name = a.name.replace(/\{[^}]+\}/, v);
                    out.push(c);
                });
            } else out.push(a);
        });
        return out;
    }

    function _genericConfig(root, ns, key, manifest, problems) {
        var config = [], parts = [];
        if (!manifest) {
            _authorAttrsOf(root, ns, _meta()).forEach(function (n) {
                config.push({ attr: n, value: root.getAttribute(n), from: 'attribute' });
            });
            return { config: config, parts: parts };
        }
        var core = _attrs();
        if (manifest.format === 2 && core && typeof core.config === 'function') {
            // [3.x B34a] o que o plugin recebe é o que o core resolveu: mostra o mesmo, com a origem
            var res  = core.config(root, ns, true) || { values: {}, origin: {} };
            var base = 'data-ozi-' + ns;
            (manifest.attributes || []).forEach(function (a) {
                // [3.x, porte do select] atributo que mora em outro elemento com a mesma chave
                // (<script data-ozi-select-options="uf">, <template data-ozi-select-footer="uf">): vai para parts
                if ((a.on === 'script' || a.on === 'template') && key) {
                    var other = document.querySelector('[' + a.name + '="' + String(key).replace(/"/g, '\\"') + '"]');
                    if (other) parts.push({ attr: a.name, element: _describe(other) });
                    return;
                }
                var k = a.name === base ? ns : a.name.slice(base.length + 1);
                if (!(k in res.values)) return;
                var present = root.hasAttribute(a.name);
                var v = res.values[k], from = res.origin[k];
                if (!present && from === 'default' && (v === null || v === false)) return;
                // [3.x, porte do select] padrão "lang:chave" do manifesto: o texto do dicionário, origem i18n
                if (!present && from === 'default' && typeof v === 'string' && v.indexOf('lang:') === 0) {
                    var d18 = _defaultOf(a);
                    if (d18) { config.push({ attr: a.name, value: d18.value, from: d18.from, key: d18.key }); return; }
                }
                var entry = { attr: a.name, value: v, from: from };
                if (present && from === 'default') {
                    entry.note = _t('badValue', { value: root.getAttribute(a.name), values: a.type });
                    problems.push({ code: 'bad-value', attr: a.name, message: entry.note });
                }
                config.push(entry);
            });
        } else {
        var shared = (manifest.shared || []).map(function (n) { return { name: n, type: 'bool' }; });
        _expand(manifest.attributes || []).concat(shared).forEach(function (a) {
            var name = a.name;
            // atributo que mora em outro elemento com a mesma chave (<script data-ozi-select-options="uf">)
            if ((a.on === 'script' || a.on === 'template') && key) {
                var other = document.querySelector('[' + name + '="' + String(key).replace(/"/g, '\\"') + '"]');
                if (other) parts.push({ attr: name, element: _describe(other) });
                return;
            }
            if (root.hasAttribute(name)) {
                var raw = root.getAttribute(name);
                var entry = { attr: name, value: _parse(a, raw), from: 'attribute' };
                if (name === 'data-ozi-required' && entry.value === null) {
                    entry.value = true;   // [3.x B25] a presença liga em todo campo; a armadilha A2 acabou
                } else if (a.type === 'bool' && entry.value === null) {
                    var def = _defaultOf(a);
                    entry.value = def ? def.value : false;
                    entry.note  = _t('emptyBool', { value: String(entry.value) });
                    problems.push({ code: 'A2', attr: name, message: entry.note });
                } else if (a.type === 'flag' && raw !== '' && entry.value === false) {
                    entry.note = _t('flagFalse', { value: raw });
                } else if (a.type === 'enum' && a.values && a.values.indexOf(String(raw)) === -1) {
                    entry.note = _t('badValue', { value: raw, values: a.values.join('|') });
                    problems.push({ code: 'bad-value', attr: name, message: entry.note });
                }
                config.push(entry);
                return;
            }
            var d = _defaultOf(a);
            if (d) {
                var e2 = { attr: name, value: d.value, from: d.from };
                if (d.key) e2.key = d.key;
                config.push(e2);
            }
        });
        }
        // compartilhados presentes na raiz que o manifesto não lista (campo do validate)
        _meta().shared.forEach(function (name) {
            if (!root.hasAttribute(name)) return;
            for (var j = 0; j < config.length; j++) if (config[j].attr === name) return;
            var isBool = name === 'data-ozi-required';
            var raw = root.getAttribute(name);
            var en  = { attr: name, value: isBool ? _parse({ type: 'bool' }, raw) : raw, from: 'attribute' };
            if (isBool && en.value === null) en.value = true;   // [3.x B25] presença liga (era a armadilha A2)
            config.push(en);
        });
        // atributos do mesmo plugin em elementos de dentro (auth: inputs do form; toggle: rótulos)
        var inner = root.querySelectorAll ? root.querySelectorAll('*') : [];
        var meta  = _meta();
        for (var i = 0; i < inner.length && parts.length < 50; i++) {
            _authorAttrsOf(inner[i], ns, meta).forEach(function (n) {
                parts.push({ attr: n, element: _describe(inner[i]) });
            });
        }
        return { config: config, parts: parts };
    }

    // ─────────────────────────────────────────────
    // [9] PROBLEMAS GENÉRICOS
    // ─────────────────────────────────────────────

    function _unknownProblems(el, problems) {
        var a = _attrs();
        if (!a || !el.attributes) return;
        for (var i = 0; i < el.attributes.length; i++) {
            var n = el.attributes[i].name;
            if (n.indexOf('data-ozi-') !== 0 || a.isKnown(n)) continue;
            var p = { code: 'OZI-W001', attr: n };
            var g = a.gone ? a.gone(n) : null;
            var mv = !g && a.moved ? a.moved(n) : null;
            if (mv) {
                // [3.x, porta dos satélites] plugin que virou satélite, sem o satélite na página
                p.code = 'satellite-missing'; p.package = mv.package; p.since = mv.since;
                p.message = mv.message;
            } else if (g) {
                p.gone = g.since; if (g.hint) p.hint = g.hint;
                p.message = _t('unknown', { name: n }) + ': ' + (g.hint
                    ? _t('goneHint', { since: g.since, hint: a.hintText ? a.hintText(g.hint) : g.hint })
                    : _t('gone', g));
            } else {
                var s = a.suggest(n);
                if (s.length) p.suggest = s;
                p.message = _t('unknown', { name: n }) + (s.length ? ': ' + _t('didYouMean', { list: s.join(' | ') }) : '');
            }
            problems.push(p);
        }
    }

    function _depProblems(ns, problems) {
        var entry = _pluginMap()[ns];
        if (!entry || !entry.deps) return;
        entry.deps.forEach(function (dep) {
            var k  = _camel(dep);
            var ok = _api(dep) || _api(k) || window['Ozi' + k.charAt(0).toUpperCase() + k.slice(1)] || _scriptOf(dep);
            if (!ok) problems.push({ code: 'dep-missing', dep: dep, message: _t('depMissing', { dep: dep }) });
        });
    }

    /** [3.x] dependência sem API própria (ex.: load-collector): o arquivo dela está na página? */
    function _scriptOf(dep) {
        var e = _pluginMap()[dep];
        if (!e || !e.js) return false;
        var scripts = document.scripts || [];
        for (var i = 0; i < scripts.length; i++) {
            if (String(scripts[i].src || '').indexOf(e.js) > -1) return true;
        }
        return false;
    }

    function _livewireProblems(el, problems) {
        // pelo registro (nome montado por concatenação é proibido pelo build-manifest --check)
        if (!_authorAttrsOf(el, 'livewire', _meta()).length || !el.closest) return;
        var inLw = el.closest('[wire\\:id]');
        if (inLw && !el.closest('[wire\\:ignore], [wire\\:ignore\\.self]')) {
            problems.push({ code: 'livewire-no-ignore', message: _t('noIgnore') });
        }
    }

    /* chave de instância repetida. [3.x B9] instância por elemento (select, autocomplete e, desde o porte dele, o
       editor): todos montam; só a repetição no MESMO <form> é problema (no envio parecem o mesmo campo). */
    var KEYED = { select: 'data-ozi-select', autocomplete: 'data-ozi-autocomplete',
                  editor: ['data-ozi-editor-html', 'data-ozi-editor-md'] };

    function _duplicateProblems(root, ns, key, problems) {
        if (!KEYED[ns] || !key) return;
        var scope = root && root.closest ? root.closest('form') : null;
        if (!scope) return;   // fora de form, repetir a chave é permitido
        var attrs = [].concat(KEYED[ns]), n = 0;
        attrs.forEach(function (a) {
            var list = scope.querySelectorAll('[' + a + ']');
            for (var i = 0; i < list.length; i++) if (String(list[i].getAttribute(a)).trim() === key) n++;
        });
        if (n < 2) return;
        problems.push({ code: 'duplicate-key-form', key: key, count: n, message: _t('duplicateKeyForm', { key: key, n: n }) });
    }

    /* tema ativo, modo e tokens; CSS do componente carregado (sinal forte de "funciona mas aparece quebrado") */
    function _theme(ns, problems) {
        var conf  = _confObj();
        var html  = document.documentElement;
        var token = '';
        try { token = window.getComputedStyle(html).getPropertyValue('--ozi-color-primary').trim(); } catch (e) { /* sem layout */ }
        var entry = _pluginMap()[ns];
        var css   = null;
        if (entry && entry.css) {
            var file = entry.css.split('/').pop();
            css = false;
            var sheets = document.styleSheets || [];
            for (var i = 0; i < sheets.length; i++) {
                var node = sheets[i].ownerNode;
                // data-ozi-css: a folha posta em camada (Tailwind 4, core/ozi-conf.js [7c])
                var href = sheets[i].href || (node && node.getAttribute && (node.getAttribute('href') || node.getAttribute('data-ozi-css'))) || '';
                if (href.split('?')[0].split('/').pop() === file) { css = true; break; }
            }
            if (!css) problems.push({ code: 'css-missing', message: _t('cssMissing', { plugin: ns }) });
        }
        return { name: conf.theme || 'default', mode: html.getAttribute('data-ozi-theme'),
                 tokens: token !== '', css: css };
    }

    // ─────────────────────────────────────────────
    // [10] UM COMPONENTE
    // ─────────────────────────────────────────────

    function _keyOf(root, ns, manifest) {
        // [3.x B51] a chave da instância vem do manifesto ("instanceKey": "id": o audio guarda pelo id, o valor é o modo)
        if (manifest && manifest.instanceKey === 'id' && root.id) return root.id;
        var base = ns === 'load' ? null : root.getAttribute('data-ozi-' + ns);
        if (base) return base;
        var keyed = KEYED[ns] ? [].concat(KEYED[ns]) : [];
        for (var k = 0; k < keyed.length; k++) {
            if (root.hasAttribute(keyed[k]) && root.getAttribute(keyed[k])) return String(root.getAttribute(keyed[k])).trim();
        }
        if (manifest && manifest.attributes) {
            for (var i = 0; i < manifest.attributes.length; i++) {
                var a = manifest.attributes[i];
                if (a.required && a.name.indexOf('{') === -1 && root.hasAttribute(a.name) && root.getAttribute(a.name)) {
                    return root.getAttribute(a.name);
                }
            }
        }
        // check (-item/-group/-switch), toggle (-trigger/-content): o valor do 1º atributo do plugin
        var own = _authorAttrsOf(root, ns, _meta());
        for (var j = 0; j < own.length; j++) {
            var v = root.getAttribute(own[j]);
            if (v) return String(v).trim();
        }
        return root.getAttribute('name') || root.id || null;
    }

    function _clone(v) {
        try { return v === undefined ? null : JSON.parse(JSON.stringify(v)); } catch (e) { return String(v); }
    }

    function _inspectOne(root, ns) {
        return _manifest(ns).then(function (res) {
            var manifest = res.manifest;
            var problems = [];
            var key      = _keyOf(root, ns, manifest);
            var api      = _api(ns);
            var out = {
                plugin: ns, key: key, root: _describe(root),
                loaded: !!api, mounted: null,
                config: [], parts: [], problems: problems,
                state: null, pluginConf: null, theme: null, lang: null, events: [], eventsNote: null
            };

            if (!manifest) problems.push({ code: 'manifest-unavailable', message: _t('noManifest', { url: res.url || '?' }) });
            if (!api) problems.push({ code: 'not-loaded', message: _t('notLoaded', { plugin: ns }) });
            var sc = window.OziConf && typeof window.OziConf._satelliteCore === 'function' ? window.OziConf._satelliteCore(ns) : null;
            if (sc) problems.push({ code: 'satellite-core', package: sc.package, needs: sc.needs, core: sc.core, message: _t('satelliteCore', sc) });

            var gen = _genericConfig(root, ns, key, manifest, problems);
            out.config = gen.config; out.parts = gen.parts;

            var pc = _confObj().pluginConf;
            out.pluginConf = pc && pc[ns] ? _clone(pc[ns]) : null;

            if (api) _depProblems(ns, problems);
            _duplicateProblems(root, ns, key, problems);
            out.theme = _theme(ns, problems);
            // [B45] idioma ativo e de onde veio: conf | server | html | browser | fallback | use
            out.lang = window.OziConf && typeof window.OziConf._lang === 'function' ? window.OziConf._lang() : null;
            _unknownProblems(root, problems);
            _livewireProblems(root, problems);

            // gancho do plugin — D7, D9
            if (api && typeof api.inspect === 'function') {
                try {
                    var h = api.inspect(root) || {};
                    if (h.mounted !== undefined) out.mounted = !!h.mounted;
                    if (h.state !== undefined) out.state = _clone(h.state);
                    (h.problems || []).forEach(function (p) {
                        p = _clone(p);
                        // código conhecido sai no idioma da página (R11); o do gancho é o fallback
                        var k = _camel(String(p.code || ''));
                        if (DICT['pt-BR'].inspect[k]) p.message = _t(k, { key: key, plugin: ns });
                        problems.push(p);
                    });
                    if (h.config) {
                        Object.keys(h.config).forEach(function (short) {
                            var name = short.indexOf('data-') === 0 ? short : 'data-ozi-' + ns + '-' + short;
                            var v    = _clone(h.config[short]); v.attr = name;
                            var idx  = -1;
                            out.config.forEach(function (c, i) { if (c.attr === name) idx = i; });
                            if (idx > -1) out.config[idx] = v; else out.config.push(v);
                        });
                    }
                } catch (err) {
                    problems.push({ code: 'hook-failed', message: _t('hookFailed', { message: String(err && err.message || err) }) });
                }
            }
            if (out.mounted === false) problems.push({ code: 'not-mounted', message: _t('notMounted') });

            if (_devMode()) out.events = (_events && _events.get(root) || []).slice();
            else out.eventsNote = _t('eventsProd');
            return out;
        });
    }

    // ─────────────────────────────────────────────
    // [11] ENTRADA PÚBLICA — D3, D4
    // ─────────────────────────────────────────────

    function _resolveTarget(target) {
        if (target && target.nodeType === 1) return target;
        if (typeof target === 'string') { try { return document.querySelector(target); } catch (e) { return null; } }
        if (target && target.jquery && target[0]) return target[0];
        return null;
    }

    function _pageRoots(meta) {
        var all   = document.querySelectorAll('*');
        var roots = [];
        var seen  = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
        function add(el, ns) {
            if (seen) {
                var s = seen.get(el); if (!s) { s = {}; seen.set(el, s); }
                if (s[ns]) return; s[ns] = true;
            }
            roots.push({ el: el, ns: ns });
        }
        for (var i = 0; i < all.length; i++) {
            var el  = all[i];
            var nss = _namespacesOf(el, meta);
            if (!nss.length) continue;
            nss.forEach(function (ns) {
                // a raiz que o próprio plugin indica (input do auth -> o <form>)
                var api = _api(ns);
                if (api && typeof api.inspectRoot === 'function') {
                    try { var r = api.inspectRoot(el); if (r && r.nodeType === 1) { add(r, ns); return; } } catch (e) { /* segue */ }
                }
                // parte de um componente do mesmo plugin dentro de outro elemento dele não é raiz
                var up = el.parentElement;
                while (up) { if (_authorAttrsOf(up, ns, meta).length) return; up = up.parentElement; }
                add(el, ns);
            });
        }
        return roots;
    }

    function _print(result) {
        if (!window.console || !console.groupCollapsed) return;
        try {
            if (result.components) {
                console.groupCollapsed('[OZI] ' + _t('title') + ' — ' + result.summary);
                if (result.versions) console.log('versions', result.versions);
                if (console.table) console.table(result.components);
                console.groupEnd();
                return;
            }
            (result.results || [result]).forEach(function (r) {
                if (!r.plugin) { console.warn('[OZI] ' + _t('title') + ':', r.error); return; }
                console.groupCollapsed('[OZI] ' + _t('title') + ' ' + r.plugin + (r.key ? ' "' + r.key + '"' : '') +
                    ' — ' + (r.problems.length ? r.problems.length + ' ⚠' : 'OK'));
                if (r.problems.length) console.warn(r.problems);
                if (console.table) console.table(r.config);
                if (r.state) console.log('state', r.state);
                if (r.events.length) console.log('events', r.events);
                console.groupEnd();
            });
        } catch (e) { /* impressão nunca quebra o inspect */ }
    }

    /**
     * [3.x, porta dos satélites] versões na página: { core, satellites: { audio: '1.0.0' } }. A do satélite vem do
     * PHP (`data-ozi-satellites`) ou, no CDN, da URL (`@1.0.0/`), senão '?'.
     */
    function _versions() {
        var O = window.OZI || {}, sats = {};
        try {
            var s = (window.OziConf && typeof window.OziConf._satellites === 'function') ? window.OziConf._satellites() : {};
            Object.keys(s).forEach(function (n) { sats[n] = s[n].version; });
        } catch (e) { /* segue sem */ }
        return { core: O.version || null, satellites: sats };
    }

    function inspect(target, opts) {
        opts = opts || {};
        var meta  = _meta();
        var print = opts.print === true || _devMode();
        var done  = function (r) { if (print) _print(r); return r; };

        // sem alvo: resumo da página (D4, D10)
        if (target === undefined || target === null) {
            var roots = _pageRoots(meta);
            return Promise.all(roots.map(function (r) { return _inspectOne(r.el, r.ns); })).then(function (list) {
                var comps = list.map(function (c) {
                    return { plugin: c.plugin, key: c.key, root: c.root, loaded: c.loaded, mounted: c.mounted,
                             problems: c.problems.length,
                             codes: c.problems.map(function (p) { return p.code; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' ') };
                });
                var withP = comps.filter(function (c) { return c.problems > 0; }).length;
                return done({ summary: _t('summary', { n: comps.length, p: withP }), components: comps, problems: withP,
                              versions: _versions() });
            });
        }

        var el = _resolveTarget(target);
        if (!el) return Promise.resolve(done({ error: _t('notFound', { target: String(target) }) }));
        var found = _rootOf(el, meta);
        if (!found) {
            var p0 = []; _unknownProblems(el, p0);
            return Promise.resolve(done({ error: _t('noComponent'), element: _describe(el), problems: p0 }));
        }
        var root = found.el;
        return Promise.all(found.nss.map(function (ns) { return _inspectOne(root, ns); })).then(function (list) {
            // um plugin = o objeto direto; mais de um no mesmo elemento = { results: [...] }
            return done(list.length === 1 ? list[0] : { root: _describe(root), results: list });
        });
    }

    // ─────────────────────────────────────────────
    // [12] EXPOSIÇÃO
    // ─────────────────────────────────────────────

    inspect._events = _events;   // para os aceites
    inspect._record = _record;   // [3.x B28] histórico para os data-ozi-{plugin}-log
    inspect.version = '1.0.2';
    window.OziInspect = inspect;
    // só se pendura num OZI que já existe: criar um parcial aqui quebraria a ponte do @oziScripts
    // e o boot do ozi.js (que fazem `window.OZI = window.OZI || {...}`)
    function _attach() { if (window.OZI && !window.OZI.inspect) window.OZI.inspect = inspect; }
    _attach();
    if (!window.OZI || !window.OZI.inspect) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _attach);
        else setTimeout(_attach, 0);
    }

})(window, document);
