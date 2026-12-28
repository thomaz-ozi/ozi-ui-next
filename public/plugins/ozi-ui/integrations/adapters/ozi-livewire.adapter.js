/**
 *
 * ------------------------------------------
 * ozi-livewire.adapter
 * ------------------------------------------
 * Ver: 2.3.1
 * 2026-11-27
 *
 *
 * Responsabilidade:
 *   - Adaptar plugins OZI ao Livewire 3 e 4 (auto-detect)
 *   - Propagar ozi:change (CustomEvent, contrato v2) → Livewire
 *   - Receber opções atualizadas via Livewire.on() / dispatch
 *   - Sincronizar valor inicial via data-ozi-livewire-value
 *   - Eventos DOM imperativos: ozi:set-value, ozi:set-options
 *
 * Modos de propagação (A ou B, o adapter escolhe; C soma-se a eles):
 *   A) wire:model NATIVO (preferido) — data-ozi-livewire-native aponta o input
 *      wire:model; no ozi:change o adapter faz dispatch de `input`+`change`
 *      nativos nele → o Livewire trata pela própria máquina de wire:model
 *      (respeita .live/.debounce/.lazy). É o caminho robusto para timing.
 *   B) component.set() (compat) — data-ozi-livewire-model + component.set(prop).
 *      Com data-ozi-livewire-defer, set(prop, valor, false): sem ida ao servidor.
 *   C) component.call() (v2.3.0) — data-ozi-livewire-call (+ -args): chama um método.
 *
 * Atributos HTML reconhecidos:
 *   data-ozi-livewire-model         → propriedade Livewire (modo B)
 *   data-ozi-livewire-text-model    → propriedade Livewire (texto, opcional; modo B)
 *   data-ozi-livewire-native        → modo A: ''/'true' = o próprio el é o input
 *                                     wire:model; ou um seletor CSS p/ o input
 *   data-ozi-livewire-options-event → evento que atualiza opções
 *   data-ozi-livewire-value         → valor inicial (sobrescreve opções)
 *   data-ozi-select-footer-call     → método Livewire chamado no clique do rodapé do
 *                                     ozi-select (via evento ozi:select-footer)
 *   data-ozi-livewire-call          → modo C: método chamado no ozi:change do usuário,
 *                                     component.call(metodo, ...args, valor)
 *   data-ozi-livewire-args          → JSON com os argumentos que vêm ANTES do valor
 *   data-ozi-livewire-defer         → modo B deferido: component.set(prop, valor, false)
 *
 * Dependências:
 *   - ozi-integrations.js (OZI.integrations.registerAdapter)
 *   - Livewire 3 ou 4 (detectado automaticamente)
 *   - Re-init pós-morph: papel do OZI.hooks (fontes livewire3/livewire4) — o
 *     adapter não reinicia nada. Os únicos ganchos dele (3.x) são os do morph que
 *     PRESERVAM a interface montada ao lado do campo ([6d]).
 *
 * Changelog:
 *   - 3.x (2026-12-15, porte do ozi-editor, camada 5): o morph não apaga mais a interface que um plugin montou ao lado
 *     do campo (ganchos `morph`/`morph.updating`/`morphed`, os mesmos no Livewire 3 e 4; só os hosts do componente
 *     redesenhado, não os de um filho [wire:id]). O editor sai do `wire:ignore`; serve também aos outros (audio,
 *     select) quando registrarem a interface no core.
 *   - 3.x (2026-12-10, porte do ozi-select, camada 3; #29 B5/B6): plugin portado não tem ficha: o core liga o
 *     controle de formulário (`el.value` + `input`/`change`) e o `wire:model` direto funciona por ele. Aqui entra
 *     `control(el, ns)`: `data-ozi-livewire-options="prop"` (`$wire.$watch` → setOptions, e o valor do modelo
 *     reaplicado depois de cada lista, §3.4 da A9), modo C (`-call`) e aviso para os modos A/B
 *     (`-model`, `-native`, `-value`, `-options-event`, `-text-model`, `-defer`), que saem plugin a plugin
 *     no porte (autor 10/12): os ainda não portados seguem pelo caminho antigo abaixo até o porte deles.
 *   - v2.3.1: achados do manifesto (2.11.9):
 *     - [FIX] data-ozi-livewire-options-event: o Livewire.on era registrado uma vez por
 *       nome de evento, preso ao 1o elemento. Dois elementos com o mesmo evento: so o 1o
 *       recebia; elemento trocado pelo morph (wire:key): as opcoes iam para o antigo, fora
 *       da pagina. Agora cada nome guarda a lista dos elementos ligados e entrega a todos os
 *       que ainda estao no documento (os que sairam sao descartados).
 *     - [FIX] Trava de valor repetido (data-ozi-livewire-last-value) so acompanhava o que o
 *       adapter propagava. Depois de um setValue vindo do servidor (source 'api'), escolher
 *       de novo o valor anterior era "sem mudanca" e nao propagava: o Livewire ficava com o
 *       valor do servidor. Agora o source 'api' atualiza a trava (sem propagar).
 *     - [FIX] ozi:set-value / ozi:set-options com aspas (ou \) na chave: o seletor ia sem
 *       escape e lancava SyntaxError. Agora CSS.escape.
 *   - v2.3.0: [FEAT] [OZI-15] do SNDESK. Modo C `data-ozi-livewire-call` (+ `-args`):
 *     `component.call(metodo, ...args, valor)` no ozi:change do usuário — o SNDESK tinha 10
 *     ouvintes manuais de ozi:change com o mesmo molde. `data-ozi-livewire-defer`: o modo B
 *     passa `live = false` ao `set` (sem ida ao servidor por mudança — o editor emite a cada
 *     tecla). call/args/defer são lidos NO EVENTO (o morph pode trocá-los). `source:'api'`
 *     segue ignorado nos três modos. Args inválidos ou sem [wire:id] ancestral: console.warn.
 *     Aditivo → MINOR.
 *   - v2.2.0: [FIX] Seletor de plugin com MAIS DE UM GRUPO (vírgula) era composto
 *     errado. `_scan` e os eventos imperativos concatenavam `plugin.selector + '[attr]'`,
 *     o que num seletor tipo `'[a], [b]'` produz `'[a], [b][attr]'` — o 1º grupo fica
 *     SEM o sufixo e casa qualquer elemento do plugin, ignorando o filtro. Não era
 *     visível porque todos os plugins tinham seletor de grupo único até o
 *     `ozi-editor.plugin` 2.1.0 passar a declarar `'[data-ozi-editor-html],
 *     [data-ozi-editor-md]'`. Agora `_composeSelector()` distribui o sufixo por cada
 *     grupo. [FEAT] Campo opcional `keyAttributes: []` no contrato de registerPlugin,
 *     p/ plugin cuja chave pode vir em mais de um atributo (o editor: `-html` ou `-md`);
 *     `keyAttribute` (string) segue válido e é o fallback. Aditivo → MINOR.
 *   - v2.1.0: [FEAT] Modo `-footer-call` do rodapé do ozi-select. No evento
 *     `ozi:select-footer` (emitido pelo botão de rodapé, ozi-select v6.2.0), lê
 *     `data-ozi-select-footer-call` no root do select e chama `component.call(metodo)`
 *     no componente Livewire ancestral. Extensão dos modos A/B: agora um `component.call()`
 *     p/ ação (não só `set`). Mantém o framework isolado no adapter — o componente ozi-select
 *     só emite o evento neutro (R6). Aditivo → MINOR.
 *   - v2.0.0: [V2-F4] Contrato v2. Guard por `e.detail.source === 'api'`:
 *     mudanças programáticas (setValue, tipicamente originadas do próprio
 *     Livewire) não repropagam — elimina o loop wire:model→setValue→ozi:change→
 *     set de forma alinhada ao contrato (§1.3), além do guard secundário por
 *     valor. Novo modo A (dispatch nativo em wire:model) via
 *     data-ozi-livewire-native; component.set() vira fallback. Zero jQuery
 *     (sempre foi). Header alinhado ao boot nativo do core.
 *   - v1.0.0: binding ozi:change → component.set(); options via Livewire.on();
 *     eventos imperativos ozi:set-value/ozi:set-options; valor inicial.
 */

(function (window, document) {
    'use strict';

    // ─────────────────────────────────────────────
    // [1] GUARD
    // ─────────────────────────────────────────────

    if (window.__oziLivewireAdapterInited) return;
    window.__oziLivewireAdapterInited = true;


    // ─────────────────────────────────────────────
    // [2] ATRIBUTOS RECONHECIDOS
    // ─────────────────────────────────────────────

    var ATTR = {
        model:        'data-ozi-livewire-model',
        textModel:    'data-ozi-livewire-text-model',
        native:       'data-ozi-livewire-native',
        optionsEvent: 'data-ozi-livewire-options-event',
        value:        'data-ozi-livewire-value',
        call:         'data-ozi-livewire-call',     // v2.3.0 — modo C: chamar método
        args:         'data-ozi-livewire-args',     // v2.3.0 — args JSON antes do valor
        defer:        'data-ozi-livewire-defer',    // v2.3.0 — modo B sem ida ao servidor
        bound:        'data-ozi-livewire-bound',
        lastValue:    'data-ozi-livewire-last-value'
    };


    // ─────────────────────────────────────────────
    // [3] HELPERS INTERNOS
    // ─────────────────────────────────────────────

    var _H = (window.OZI && window.OZI.integrations && window.OZI.integrations.helpers) || {};

    function _hasLivewire() { return !!window.Livewire; }

    function _getComponent(el) {
        if (!_hasLivewire() || !el) return null;
        var host = el.closest ? el.closest('[wire\\:id]') : null;
        if (!host) return null;
        var id = host.getAttribute('wire:id');
        return id ? window.Livewire.find(id) : null;
    }

    function _parseJsonSafe(val, fallback) {
        return _H.parseJsonSafe ? _H.parseJsonSafe(val, fallback) : (function () {
            try { return JSON.parse(val); } catch (e) { return fallback; }
        })();
    }

    function _isBlank(val) {
        return _H.isBlank ? _H.isBlank(val) : (val === null || val === undefined || val === '');
    }

    function _stableStr(val) {
        return _H.stableStringify ? _H.stableStringify(val) : JSON.stringify(val);
    }

    // [2.3.1] Por nome de evento: UM Livewire.on e a lista dos elementos ligados. Antes o
    // registro era so por nome, preso ao 1o elemento: o 2o com o mesmo evento nunca recebia,
    // e um elemento trocado pelo morph (wire:key) deixava as opcoes indo para o antigo.
    var _eventTargets = {};   // nome -> [{ el, deliver }]

    function _registerLivewireEvent(eventName, el, deliver) {
        var list = _eventTargets[eventName];
        if (list) {
            for (var i = 0; i < list.length; i++) if (list[i].el === el) return;
            list.push({ el: el, deliver: deliver });
            return;
        }
        list = _eventTargets[eventName] = [{ el: el, deliver: deliver }];
        if (!_hasLivewire()) return;

        function dispatch(payload) {
            // entrega aos que ainda estao na pagina; os que o morph tirou saem da lista
            _eventTargets[eventName] = list = list.filter(function (t) { return document.contains(t.el); });
            list.forEach(function (t) { t.deliver(payload); });
        }
        try {
            window.Livewire.on(eventName, dispatch);
        } catch (e) {
            // Livewire 4 pode ter API diferente — tenta via document
            document.addEventListener('livewire:' + eventName, function (ev) {
                dispatch(ev.detail || {});
            });
        }
    }


    // ─────────────────────────────────────────────
    // [3b] PROPAGAÇÃO v2 — modo A (wire:model nativo) | modo B (component.set)
    // ─────────────────────────────────────────────

    // Resolve o alvo de dispatch nativo:
    //   ''/'true'  → o próprio elemento é o input wire:model
    //   '<seletor>'→ aponta para o input wire:model (ex: '#uf-hidden')
    function _nativeTarget(el) {
        var sel = el.getAttribute(ATTR.native);
        if (sel === null) return null;
        if (sel === '' || sel === 'true') return el;
        try { return document.querySelector(sel); } catch (e) { return null; }
    }

    // Modo A: seta o valor e dispara input+change nativos (bubbling) — o Livewire
    // trata pela própria máquina de wire:model (respeita .live/.debounce/.lazy).
    function _dispatchNative(target, value) {
        var v = (value === null || value === undefined) ? ''
              : (typeof value === 'object' ? JSON.stringify(value) : value);
        if ('value' in target) target.value = v;
        target.dispatchEvent(new Event('input',  { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
    }

    // Atributo booleano: presença liga; "false"/"0"/"no"/"off" desliga.
    function _boolAttr(el, name) {
        if (!el.hasAttribute(name)) return false;
        var raw = String(el.getAttribute(name) || '').trim().toLowerCase();
        return !(raw === 'false' || raw === '0' || raw === 'no' || raw === 'off');
    }

    // Propaga o valor do componente OZI para o Livewire.
    // Preferência v2: modo A (wire:model nativo). Fallback: modo B (component.set).
    function _propagate(el, modelProp, textProp, value, detail) {
        var target = _nativeTarget(el);
        if (target) { _dispatchNative(target, value); return; }

        if (!modelProp) return;
        var comp = _getComponent(el);
        if (!comp) return;
        // v2.3.0 ([OZI-15]): -defer → set(prop, value, false), o 3º argumento `live` do Livewire.
        // O valor vai junto da próxima requisição, sem uma ida ao servidor por mudança — o caso do
        // ozi-editor, que emite ozi:change a cada tecla. Lido no evento (o morph pode trocar).
        var live = !_boolAttr(el, ATTR.defer);
        try {
            comp.set(modelProp, value, live);
            // text-model (autocomplete — label além do value)
            if (textProp && detail && detail.label !== undefined) {
                comp.set(textProp, detail.label || '', live);
            }
        } catch (err) {
            console.warn('[OZI:livewire] component.set falhou:', err.message);
        }
    }

    // Modo C (v2.3.0, [OZI-15]): data-ozi-livewire-call="metodo" (+ -args='[...]') →
    // component.call(metodo, ...args, valor). Tira das telas o ouvinte manual de ozi:change
    // (guard de source, closest('[wire:id]'), Livewire.find(...).call). Lido no evento.
    function _callMethod(el, value) {
        var method = String(el.getAttribute(ATTR.call) || '').trim();
        if (!method) return;
        var comp = _getComponent(el);
        if (!comp || typeof comp.call !== 'function') {
            console.warn('[OZI:livewire] livewire-call "' + method + '": componente Livewire não encontrado (falta um ancestral [wire:id]?).');
            return;
        }
        // JSON.parse direto (não o _parseJsonSafe): o helper troca o fallback por null, e um
        // args inválido viraria [null] e chamaria o método com um argumento que ninguém pediu
        var rawArgs = el.getAttribute(ATTR.args);
        var args = [];
        if (!_isBlank(rawArgs)) {
            try { args = JSON.parse(rawArgs); }
            catch (e) {
                console.warn('[OZI:livewire] livewire-args não é JSON válido: ' + rawArgs);
                return;
            }
        }
        if (!Array.isArray(args)) args = [args];
        try { comp.call.apply(comp, [method].concat(args, [value])); }
        catch (err) { console.warn('[OZI:livewire] livewire-call falhou:', err.message); }
    }


    // ─────────────────────────────────────────────
    // [4] BIND DE UM ELEMENTO
    // Amarra ozi:change → Livewire (componente OZI é a fonte da verdade)
    // ─────────────────────────────────────────────

    function _bindElement(el, plugin) {
        if (!el || el.getAttribute(ATTR.bound)) return;
        el.setAttribute(ATTR.bound, '1');

        var modelProp  = el.getAttribute(ATTR.model);
        var textProp   = el.getAttribute(ATTR.textModel);
        var optEvent   = el.getAttribute(ATTR.optionsEvent);
        var initValue  = el.getAttribute(ATTR.value);
        var nativeAttr = el.getAttribute(ATTR.native);   // v2 — modo wire:model nativo
        var hasCall    = el.hasAttribute(ATTR.call);      // v2.3.0 — modo C

        // suporta: optionsEvent sem model (ex: ozi-search recebe itens sem sync de valor);
        // modo nativo (wire:model) sem model; e modo C (call) sem model.
        if (!modelProp && !optEvent && nativeAttr === null && !hasCall) return;

        // — valor inicial — (só quando há model)
        if (modelProp && !_isBlank(initValue)) {
            var parsed = _parseJsonSafe(initValue, initValue);
            setTimeout(function () {
                try { plugin.setValue(el, parsed); } catch (e) {}
            }, 0);
        }

        // — ozi:change → Livewire — (modo A nativo e/ou modo B component.set; modo C call)
        if (modelProp || nativeAttr !== null || hasCall) {
            el.addEventListener(plugin.changeEvent || 'ozi:change', function (e) {
                // v2 (contrato §1.3): source:'api' = mudança programática (setValue,
                // tipicamente originada do próprio Livewire) — não repropaga, senão
                // vira loop wire:model → setValue → ozi:change → set.
                var inst = plugin.getInstance(el);
                if (e.detail && e.detail.source === 'api') {
                    // [2.3.1] o valor mudou fora do usuario (tipicamente o proprio Livewire): a
                    // trava passa a ser esse valor, senao escolher de novo o anterior seria
                    // "sem mudanca" e o Livewire ficaria com o do servidor
                    if (inst) el.setAttribute(ATTR.lastValue, _stableStr(plugin.getValue(inst)));
                    return;
                }
                if (!inst) return;

                var value    = plugin.getValue(inst);
                var valueStr = _stableStr(value);

                // guard secundário: só propaga se o valor realmente mudou
                if (el.getAttribute(ATTR.lastValue) === valueStr) return;
                el.setAttribute(ATTR.lastValue, valueStr);

                if (modelProp || nativeAttr !== null) _propagate(el, modelProp, textProp, value, e.detail);
                if (hasCall) _callMethod(el, value);
            });
        }

        // — Livewire.on(optionsEvent) → atualiza opções —
        if (optEvent) {
            _registerLivewireEvent(optEvent, el, function (payload) {
                var options = Array.isArray(payload)
                    ? payload
                    : ((payload && (payload.options || payload.data)) || []);

                var inst = plugin.getInstance(el);
                if (inst && typeof plugin.setOptions === 'function') {
                    plugin.setOptions(el, options);
                }
            });
        }
    }


    // ─────────────────────────────────────────────
    // [5] SCAN — percorre DOM por elementos do plugin
    // ─────────────────────────────────────────────

    /**
     * Distribui um sufixo de atributo por TODOS os grupos do seletor do plugin.
     *
     * `plugin.selector` pode ter vírgula (ex.: o ozi-editor lê a chave em
     * `data-ozi-editor-html` OU `-md`). Concatenar direto — `'[a], [b]' + '[x]'` —
     * deixa o 1º grupo sem o sufixo, e ele passa a casar qualquer elemento do
     * plugin. O erro é silencioso: traz elemento a mais, não a menos.
     */
    function _composeSelector(selector, suffix) {
        var parts = String(selector).split(',');
        var out   = [];

        for (var i = 0; i < parts.length; i++) {
            var part = parts[i].replace(/^\s+|\s+$/g, '');
            if (part) out.push(part + suffix);
        }

        return out.join(',');
    }

    /**
     * Atributos que carregam a chave do plugin. `keyAttributes` (lista) tem
     * precedência; `keyAttribute` (string) é o contrato antigo e segue válido.
     */
    function _keyAttributes(plugin) {
        if (plugin.keyAttributes && plugin.keyAttributes.length) return plugin.keyAttributes;
        return plugin.keyAttribute ? [plugin.keyAttribute] : [];
    }

    /** Elemento do plugin cuja chave é `key`, procurando em todos os keyAttributes. */
    function _findByKey(plugin, key) {
        if (!plugin || !plugin.selector) return null;

        var attrs = _keyAttributes(plugin);
        // [2.3.1] a chave vai escapada: aspas (ou \\) lancavam SyntaxError no querySelector
        var k = String(key == null ? '' : key);
        k = (window.CSS && typeof window.CSS.escape === 'function') ? window.CSS.escape(k) : k.replace(/["\\]/g, '\\$&');

        for (var i = 0; i < attrs.length; i++) {
            var el = null;
            try {
                el = document.querySelector(
                    _composeSelector(plugin.selector, '[' + attrs[i] + '="' + k + '"]')
                );
            } catch (e) { el = null; }
            if (el) return el;
        }

        return null;
    }

    function _scan(plugin, scope) {
        if (!plugin || !plugin.selector) return;
        scope = scope || document;

        var elements = [];
        if (scope.querySelectorAll) {
            var sel = _composeSelector(plugin.selector, '[' + ATTR.model + ']') + ',' +
                      _composeSelector(plugin.selector, '[' + ATTR.optionsEvent + ']') + ',' +
                      _composeSelector(plugin.selector, '[' + ATTR.native + ']') + ',' +
                      _composeSelector(plugin.selector, '[' + ATTR.call + ']');
            elements = scope.querySelectorAll(sel);
        }

        Array.prototype.forEach.call(elements, function (el) {
            _bindElement(el, plugin);
        });
    }


    // ─────────────────────────────────────────────
    // [6] EVENTOS DOM IMPERATIVOS
    // Permitem controle sem depender de Livewire diretamente.
    // Disparados por ozi-actions (set-value, set-options).
    // ─────────────────────────────────────────────

    document.addEventListener('ozi:set-value', function (e) {
        var detail  = e.detail || {};
        var plugins = window.OZI && window.OZI.integrations;
        if (!plugins) return;

        var plugin = plugins.getPlugin(detail.plugin);
        if (!plugin) return;

        var el = _findByKey(plugin, detail.key);
        if (!el) return;

        try { plugin.setValue(el, detail.value); } catch (err) {}
    });

    document.addEventListener('ozi:set-options', function (e) {
        var detail  = e.detail || {};
        var plugins = window.OZI && window.OZI.integrations;
        if (!plugins) return;

        var plugin = plugins.getPlugin(detail.plugin);
        if (!plugin || typeof plugin.setOptions !== 'function') return;

        var el = _findByKey(plugin, detail.key);
        if (!el) return;

        try { plugin.setOptions(el, detail.options || []); } catch (err) {}
    });


    // ─────────────────────────────────────────────
    // [6b] RODAPÉ DO OZI-SELECT — data-ozi-select-footer-call → component.call()
    // O botão de rodapé (ozi-select v6.2.0) emite `ozi:select-footer` (bubbles). Se o root do
    // select declarar `data-ozi-select-footer-call="metodo"`, chamamos o método no componente
    // Livewire ancestral. Framework isolado aqui — o componente só emite o evento neutro (R6).
    // ─────────────────────────────────────────────

    document.addEventListener('ozi:select-footer', function (e) {
        var el = e.target;
        if (!el || !el.getAttribute) return;
        var method = el.getAttribute('data-ozi-select-footer-call');
        if (!method) return;
        var comp = _getComponent(el);
        if (!comp || typeof comp.call !== 'function') return;
        try { comp.call(method); }
        catch (err) { console.warn('[OZI:livewire] footer-call falhou:', err.message); }
    });


    // ─────────────────────────────────────────────
    // [6c] CONTROLE DE FORMULÁRIO (3.x, #29 B5/B6) — o core liga `el.value` + `input`/`change` na raiz
    // (OZI.integrations.control); o `wire:model` direto já funciona sozinho por ele. Aqui fica só o que é
    // do Livewire: a lista de opções da propriedade (`data-ozi-livewire-options="prop"`, `$wire.$watch`),
    // a regra de ordem valor × lista (§3.4 da A9: depois de cada lista nova, o valor do modelo é reaplicado)
    // e o modo C (`data-ozi-livewire-call`). Os modos A/B da 2.x não valem num plugin portado: avisam.
    // ─────────────────────────────────────────────

    var ATTR_OPTIONS = 'data-ozi-livewire-options';
    var OLD_MODES = [ATTR.model, ATTR.textModel, ATTR.native, ATTR.value, ATTR.optionsEvent, ATTR.defer];

    function _devWarn(key, text) {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        if (h && typeof h._devWarn === 'function') h._devWarn('livewire:' + key, text, 'livewire');
    }

    /** $wire do componente Livewire ancestral (LW4: o find já devolve o $wire; LW3: componente.$wire). */
    function _wire(el) {
        var comp = null;
        try { comp = _getComponent(el); } catch (e) { comp = null; }   // antes do Livewire iniciar, o find pode falhar
        if (!comp) return null;
        if (typeof comp.$watch === 'function') return comp;
        return comp.$wire && typeof comp.$wire.$watch === 'function' ? comp.$wire : null;
    }

    function _control(el, ns) {
        if (!el || el.__oziLwControl) return;
        el.__oziLwControl = true;

        var old = OLD_MODES.filter(function (a) { return el.hasAttribute(a); });
        if (old.length) {
            _devWarn('old-modes:' + ns, {
                'pt-BR': old.join(', ') + ' saiu na 3.0 no ozi-' + ns + ': ponha wire:model direto no elemento (e data-ozi-livewire-options="propriedade" para a lista).',
                en:      old.join(', ') + ' was removed in 3.0 for ozi-' + ns + ': put wire:model directly on the element (and data-ozi-livewire-options="property" for the list).',
                es:      old.join(', ') + ' se eliminó en la 3.0 en ozi-' + ns + ': ponga wire:model directamente en el elemento (y data-ozi-livewire-options="propiedad" para la lista).'
            });
        }

        // modo C: ação no ozi:change do usuário (lido no evento: o morph pode trocar)
        el.addEventListener('ozi:change', function (e) {
            if (e.target !== el || !e.detail || e.detail.source === 'api') return;
            if (el.hasAttribute(ATTR.call)) _callMethod(el, e.detail.value);
        });

        _watchField(el, ns);

        var prop = String(el.getAttribute(ATTR_OPTIONS) || '').trim();
        if (!prop) return;
        var attached = false;
        function attach() {
            if (attached) return true;
            var w = _wire(el);
            if (!w) return false;
            attached = true;
            w.$watch(prop, function (lista) {
                var api = window.OZI && window.OZI.integrations && window.OZI.integrations.pluginApi(ns);
                if (!api || typeof api.setOptions !== 'function' || !document.documentElement.contains(el)) return;
                api.setOptions(el, Array.isArray(lista) ? lista : []);
                _fromModel(el);
            });
            return true;
        }
        if (!attach()) {
            // o Livewire ainda não iniciou (o ozi-ui montou antes): liga quando ele terminar
            document.addEventListener('livewire:initialized', function () {
                if (!attach()) _devWarn('options-no-wire:' + prop, {
                    'pt-BR': 'data-ozi-livewire-options="' + prop + '": componente Livewire não encontrado (falta um ancestral [wire:id]?).',
                    en:      'data-ozi-livewire-options="' + prop + '": Livewire component not found (missing a [wire:id] ancestor?).',
                    es:      'data-ozi-livewire-options="' + prop + '": componente Livewire no encontrado (¿falta un ancestro [wire:id]?).'
                });
            }, { once: true });
        }
    }


    // ─────────────────────────────────────────────
    // [6c-2] MOLDURA DOS COMPONENTES BLADE (3.x, B13) — o componente fica num wire:ignore, e o que o servidor muda
    // chega pela moldura (data-ozi-field): a lista, no <script> que fica fora do wire:ignore. O desabilitado e o
    // obrigatório saem do HTML novo do próprio campo, que o morph pula. Compara sempre com o que o SERVIDOR mandou
    // por último, não com a página (a API do plugin pode ter mudado o campo).
    // ─────────────────────────────────────────────

    var _fields = [];   // { el, ns, list, state }
    var FIELD_STATE = ['data-ozi-required', 'data-ozi-required-message'];

    /** §3.4: o modelo é a verdade; o valor pode ter chegado antes da lista nova (Livewire 3). */
    function _fromModel(el) {
        if (!el._x_model || typeof el._x_model.get !== 'function') return;
        var m = el._x_model.get();
        el.value = (m === undefined ? null : m);
    }

    /** Texto da lista na moldura, ou null (o componente sem lista: busca remota). */
    function _fieldList(el, ns) {
        var frame = el.closest('[data-ozi-field]');
        if (!frame) return null;
        for (var c = frame.firstElementChild; c; c = c.nextElementSibling) {
            if (c.tagName === 'SCRIPT' && c.hasAttribute('data-ozi-' + ns + '-options')) return c.textContent;
        }
        return null;
    }

    // o autocomplete é um <input>: o desabilitado dele é o nativo; nos outros, o atributo do plugin
    function _fieldState(el, ns) {
        return FIELD_STATE.concat('disabled' in el ? 'disabled' : 'data-ozi-' + ns + '-disabled').map(function (a) { return el.getAttribute(a); });
    }

    function _watchField(el, ns) {
        if (!el.closest('[data-ozi-field]') || !el.closest('[wire\\:ignore]')) return;
        _fields.push({ el: el, ns: ns, list: _fieldList(el, ns), state: _fieldState(el, ns) });
    }

    /** Os campos deste componente Livewire (um filho tem o próprio morph). */
    function _fieldsOf(root) {
        _fields = _fields.filter(function (f) { return document.documentElement.contains(f.el); });
        return _fields.filter(function (f) { return f.el.closest('[wire\\:id]') === root; });
    }

    /** Antes do morph: o HTML novo do campo diz se o servidor mudou o desabilitado ou o obrigatório. */
    function _readFields(root, toEl) {
        _fieldsOf(root).forEach(function (f) {
            if (!f.el.id) return;
            var twin = Array.prototype.filter.call(toEl.querySelectorAll('[data-ozi-field] [id]'), function (n) { return n.id === f.el.id; })[0];
            if (!twin) return;
            var next = _fieldState(twin, f.ns), was = f.state;
            f.state = next;
            FIELD_STATE.forEach(function (a, i) {
                if (next[i] === was[i]) return;
                if (next[i] === null) f.el.removeAttribute(a); else f.el.setAttribute(a, next[i]);
            });
            var last = FIELD_STATE.length;
            if (next[last] === was[last]) return;
            if ('disabled' in f.el) { f.el.disabled = next[last] !== null; return; }
            var api = window.OZI.integrations.pluginApi(f.ns);
            var off = next[last] !== null && !/^(false|0|no|off)$/i.test(next[last]);
            if (api && typeof api.disable === 'function' && typeof api.enable === 'function') api[off ? 'disable' : 'enable'](f.el);
        });
    }

    /** Depois do morph: a lista mudou no servidor → o componente troca as opções e relê o valor do modelo. */
    function _applyFields(root) {
        _fieldsOf(root).forEach(function (f) {
            var list = _fieldList(f.el, f.ns);
            if (list === null || list === f.list) return;
            f.list = list;
            var api = window.OZI.integrations.pluginApi(f.ns);
            if (!api || typeof api.setOptions !== 'function') return;
            var parsed = _parseJsonSafe(list, []);
            api.setOptions(f.el, Array.isArray(parsed) ? parsed : []);
            _fromModel(f.el);
        });
    }


    // ─────────────────────────────────────────────
    // [7] REGISTRO NO OZI.integrations
    // ─────────────────────────────────────────────

    // ─────────────────────────────────────────────
    // [6d] REDESENHO (3.x, camada 5 do editor) — o morph do Livewire compara o DOM com o HTML do servidor e
    // apagaria o que um plugin montou ao lado do campo (o wrap do ozi-editor depois do <textarea>), mostrando
    // o campo cru. Antes do morph, o core põe no HTML novo um marcador no lugar desse nó (_mirror) e o par
    // nó × marcador é pulado (morph.updating → skip): o nó não sai do documento (foco, cursor, Ctrl+Z, popover
    // e tela cheia continuam). Depois (_settle), o campo volta escondido. Sem wire:ignore e sem remontar.
    // Os ganchos `morph`/`morph.updating`/`morphed` existem no Livewire 3 e no 4 (mesmos nomes e campos).
    // ─────────────────────────────────────────────

    /**
     * [3.x B13] O morph compara os filhos, e o que está num <template> não é filho (fica no `content`): o modal abria
     * com o texto do 1º desenho. Fora: os do Alpine (x-if, x-for) e os que têm um componente Livewire inteiro (no
     * redesenho do pai, o servidor manda só o lugar dele, sem o conteúdo).
     */
    function _syncTemplate(el, toEl) {
        if (el.tagName !== 'TEMPLATE' || toEl.tagName !== 'TEMPLATE' || el.innerHTML === toEl.innerHTML) return;
        if (Array.prototype.some.call(el.attributes, function (a) { return a.name.indexOf('x-') === 0; })) return;
        if (el.content.querySelector('[wire\\:id]') || toEl.content.querySelector('[wire\\:id]')) return;
        el.innerHTML = toEl.innerHTML;
    }

    var _mirrors = typeof WeakMap === 'function' ? new WeakMap() : null;

    function _bindMorph() {
        if (_bindMorph.done || !window.Livewire || typeof window.Livewire.hook !== 'function' || !_mirrors) return !!_bindMorph.done;
        var I = window.OZI && window.OZI.integrations;
        if (!I || typeof I._mirror !== 'function') return false;
        _bindMorph.done = true;
        window.Livewire.hook('morph', function (p) {
            if (!p || !p.el || !p.toEl) return;
            var root = p.el;
            // só o que é deste componente: um filho Livewire tem o próprio morph
            var st = I._mirror(root, p.toEl, function (host) {
                var c = host.closest ? host.closest('[wire\\:id]') : null;
                return !c || c === root;
            });
            if (st.placed.length || st.parked.length) _mirrors.set(root, st);
            _readFields(root, p.toEl);
        });
        window.Livewire.hook('morph.updating', function (p) {
            if (p && p.el && typeof p.skip === 'function' && I._isOwned(p.el)) p.skip();
            if (p && p.el && p.toEl) _syncTemplate(p.el, p.toEl);
        });
        window.Livewire.hook('morphed', function (p) {
            if (!p || !p.el) return;
            _applyFields(p.el);
            var st = _mirrors.get(p.el);
            if (!st) return;
            _mirrors.delete(p.el);
            I._settle(st);
        });
        return true;
    }

    function _boot() {
        var integrations = window.OZI && window.OZI.integrations;
        if (!integrations || !integrations.registerAdapter) {
            console.warn('[OZI:livewire] OZI.integrations não encontrado.');
            return;
        }

        if (!_bindMorph()) document.addEventListener('livewire:init', _bindMorph, { once: true });

        integrations.registerAdapter({
            name:       'livewire',
            attrPrefix: 'data-ozi-livewire-',
            scan:       _scan,
            control:    _control    // [3.x] plugins portados: controle de formulário do core
        });
    }

    // boot imediato ou após OZI ready
    if (window.OZI && window.OZI.isReady) {
        _boot();
    } else if (window.OZI && window.OZI.ready) {
        window.OZI.ready(function () { _boot(); });
    } else {
        document.addEventListener('DOMContentLoaded', _boot);
    }

})(window, document);
