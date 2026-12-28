/**
 * ------------------------------------------
 * ozi-check
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-09) — porte, camada 1: estrutura (#47 C4/C9/C10, #40 B37, #41 B34):
 *   - manifesto formato 2 embutido (fatia abaixo): W001, OZI.manifest() e o histórico do OZI.inspect.
 *   - C9: o evento é o `ozi:change` do contrato comum; o `ozi:check-change` saiu (o `ozi:check --lint`
 *     aponta o nome antigo no código do app).
 *   - C10: sai o `detail.group` (repetia o `name`).
 *   - C4: lista com vírgula só no `-switch`; em `-group`/`-item` avisa (desenvolvimento) e o elemento fica
 *     fora de todos os grupos.
 *   - B37: `window.OziCheck` vira apelido com aviso (sai na 4.0); saem o `window.oziCheckInitFetched`
 *     (#45) e a ficha `integrations/plugins/ozi-check.plugin.js` (nunca funcionou; chave `check-plugin`
 *     avisa no @oziScripts).
 *
 * 3.x (2026-12-09) — porte, camada 2 (parte do check): comportamento (#47 C1/C2/C3/C5/C6/C7/C8, D9):
 *   - C2: `detail.value` = lista dos `value` marcados e habilitados do grupo (o que o formulário envia;
 *     grupo desligado = []; autor).
 *   - C3: o `ozi:change` sai do elemento que mudou (pela API: do `-group`, senão do 1º item).
 *   - C1: todo checkbox que o check muda por JS recebe `input` + `change` nativos (o wire:model nos itens
 *     acompanha); uma trava impede que voltem ao check como cliques.
 *   - C8: unidade = (escopo, grupo); escopo = [data-ozi-check-scope] → <form> → document.
 *   - C7: vários níveis (o mesmo checkbox é -group de um nível e -item do de cima): marcar desce, mudar
 *     sobe recalculando o tristate; um evento por clique (o nó misto emite como `group`).
 *   - C5/C6: `data-ozi-check-min`/`-max` no container dos itens (autor); adapter do validate só valida
 *     (isRequired = data-ozi-required ou -min ≥ 1; grupo desligado não barra); no limite do -max os livres
 *     ficam desabilitados (data-ozi-check-limited) e o "marcar todos" preenche até o limite e, cheio,
 *     desmarca todos (autor).
 *   - Sem switch, o check não mexe mais no `disabled` dos itens (antes o refresh reabilitava o que o app
 *     tinha desabilitado).
 *
 * Changelog (linha 2.x):
 *
 * Responsabilidade:
 *   - Gerenciar checkboxes hierárquicos em 3 níveis por grupo
 *   - Hierarquia: switch → group → item
 *   - Estado tristate (indeterminate) automático no "group"
 *   - Singleton puro — sem estado interno, lê o DOM a cada operação
 *
 * Atributos:
 *   data-ozi-check-switch="grupo"            ← habilita/desabilita 1 grupo
 *   data-ozi-check-switch="grupo1,grupo2"    ← habilita/desabilita N grupos simultaneamente
 *   data-ozi-check-group="grupo"             ← marca/desmarca todos os items do grupo
 *   data-ozi-check-item="grupo"              ← checkbox individual
 *
 * Dependências: ozi.js (OZI.hooks, OZI.helpers) — zero jQuery (contrato de camadas v2).
 * Expõe: OZI.components.check (window.OziCheck: apelido com aviso na 3.x)
 * Eventos: ozi:change (3.x; na 2.x, ozi:check-change)
 *
 * Changelog:
 *   - v3.1.0: `inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): papel (switch/group/item),
 *       marcado/indeterminado/desabilitado e cada grupo (habilitado, itens, marcados). `_initDone`
 *       marca a delegação ligada.
 *   - v3.0.1: 4 correcoes achadas pelo manifesto (ozi-check.manifest.json, pacote 2.11.4), sem
 *       mudar a API:
 *       - [FIX] Nome de grupo com aspas (ou `\`) quebrava o seletor: o querySelectorAll lancava
 *         SyntaxError e, como o refresh() passa por todos os grupos, derrubava a pagina inteira
 *         (inclusive o boot). Agora o nome vai escapado (CSS.escape).
 *       - [FIX] refresh()/syncAllGroups() com o switch desligado zerava o `group`: o tristate
 *         contava so itens habilitados, e desligado nenhum esta. Com o grupo desligado, conta
 *         todos (a marcacao real), como a doc promete.
 *       - [FIX] source do evento: chamada pela API (setAllItems, setGroupEnabledState) emitia
 *         'user'. Agora 'api' (contrato de eventos v2); clique continua 'user'.
 *       - [FIX] detail.group volta ao evento (a doc o promete; o v3.0.0 o tirava por ja estar
 *         em `name`). `name` continua.
 *   - v3.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Coleta/estado via querySelectorAll/classList/propriedades nativas
 *         (checked/indeterminate/disabled) — zero jQuery.
 *       - Delegacao de 'change' nativa em document (closest() por seletor,
 *         3 listeners independentes — switch/group/item — mesma estrutura da v1).
 *       - Fim do dual-dispatch: _emit() usa somente OZI.helpers.emit(). O
 *         payload original tinha uma chave `source` ('switch'|'group'|'item')
 *         que colidia com o `source` do contrato ('user'|'api') — renomeada
 *         para `level`; demais chaves preservadas no detail.
 *       - Removido o listener de evento jQuery customizado 'oziCheck:initFetched'
 *         do componente (nao pode existir em modules/components/behaviors —
 *         contrato de camadas v2 §2). Documentado como compat opcional em
 *         integrations/adapters/ozi-check-v1-events.shim.js para hosts que
 *         ainda disparam esse evento via jQuery. O alias por chamada direta
 *         window.oziCheckInitFetched(root) continua funcionando sem jQuery.
 *       - API publica inalterada: OZI.components.check.{init,refresh,getGroups,
 *         getGroupElements,isGroupEnabled,setGroupEnabledState,setAllItems,
 *         syncGroup,syncAllGroups}; window.OziCheck mantido.
 *
 * Changelog v2.2.0:
 *   - [BREAKING] data-ozi-check-enabled    → data-ozi-check-switch
 *   - [BREAKING] data-ozi-check-all        → data-ozi-check-group
 *   - data-ozi-check-item permanece inalterado
 *   - data-ozi-check-switch aceita lista CSV de grupos
 *   - switch com "grupo1,grupo2" controla ambos simultaneamente
 *   - getGroups() expande CSV — grupos individuais corretamente coletados
 *   - getGroupElements() encontra switch multi-grupo via filter
 *   - _bindSwitch() itera cada grupo do CSV ao mudar estado
 *
 * Changelog v2.1.0:
 *   - [BREAKING] enabled não altera mais o estado de marcação
 *   - enabled controla apenas interatividade (disabled/enabled visual)
 *   - Preserva checked/indeterminate ao desabilitar e reabilitar grupo
 *   - syncGroup sempre reflete estado real dos items, independente do enabled
 *
 * Changelog v2.0.0 / v1.0.1:
 *   - Corrigido: loop recursivo syncGroup → setGroupEnabledState (v0.x)
 *   - Corrigido: syncAllGroups chamava syncGroup duas vezes quando enabled (v0.x)
 *   - Corrigido: scope mantido nos métodos de leitura/sync
 *   - Corrigido: binds sempre delegados no document
 *   - Adicionado: classe CSS .ozi-check-disabled aplicada nos elementos desabilitados
 *   - Adicionado: ozi:check-change em todos os pontos de mudança de estado
 *   - Adicionado: hook OZI.hooks.afterRender registrado como 'component:check'
 *   - Mantido: compatibilidade oziCheckInitFetched + zldConf.zldHooks.afterRender
 */

(function (window, document) {
    'use strict';

    // ─────────────────────────────────────────────
    // [1] GUARD — Singleton
    // ─────────────────────────────────────────────

    // [3.x] hasOwnProperty, não window.OziCheck: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziCheck')) return;


    // ─────────────────────────────────────────────
    // [2] SELETORES, ATRIBUTOS E MANIFESTO
    // ─────────────────────────────────────────────

    var SEL_SWITCH   = '[data-ozi-check-switch]';
    var SEL_GROUP    = '[data-ozi-check-group]';
    var SEL_ITEM     = '[data-ozi-check-item]';
    var SEL_ALL      = SEL_SWITCH + ', ' + SEL_GROUP + ', ' + SEL_ITEM;
    var SEL_SCOPE    = '[data-ozi-check-scope]';
    // [3.x C5/C6] container do grupo: -min/-max (ou data-ozi-required num elemento que não é campo)
    var SEL_LIMITS   = '[data-ozi-check-min], [data-ozi-check-max]';
    var LIMITED      = 'data-ozi-check-limited';   // item desabilitado pelo -max (não pelo switch)
    var CSS_DISABLED = 'ozi-check-disabled';

    // >>> manifest:runtime — fatia de execução de components/ozi-check/ozi-check.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-check",
        "namespace": "check",
        "attributes": [
            {"name": "data-ozi-check-switch", "type": "list"},
            {"name": "data-ozi-check-group", "type": "string"},
            {"name": "data-ozi-check-item", "type": "string"},
            {"name": "data-ozi-check-scope", "type": "flag"},
            {"name": "data-ozi-check-min", "type": "int", "empty": 1, "min": 0},
            {"name": "data-ozi-check-max", "type": "int", "min": 1},
            {"name": "data-ozi-check-min-message", "type": "string"}
        ],
        "events": [
            {"name": "ozi:change", "detail": {"component": "'ozi-check'", "name": "string", "value": "string[]", "source": "'user' | 'api'", "level": "'switch' | 'group' | 'item'", "enabled": "boolean", "checked": "boolean"}}
        ],
        "api": ["init", "refresh", "getGroups", "getGroupElements", "isGroupEnabled", "setGroupEnabledState", "setAllItems", "syncGroup", "syncAllGroups", "inspect"],
        "slots": [],
        "value": null,
        "internal": ["data-ozi-check-limited"]
    };
    // <<< manifest:runtime

    // registra a fatia no core: configuração resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (MANIFEST && a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    function _helpers() {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        return h && typeof h._devWarn === 'function' ? h : null;
    }

    function _warn(key, text) {
        var h = _helpers();
        if (h) h._devWarn(key, text, 'check');
    }

    /**
     * [3.x C4] Nome do grupo de um `-group`/`-item`: um só, sem vírgula. Com vírgula avisa (uma vez por
     * valor, só em desenvolvimento) e devolve '' (o elemento fica fora de todos os grupos).
     */
    function _singleGroup(el, attr) {
        var raw = String(el.getAttribute(attr) || '').trim();
        if (raw.indexOf(',') === -1) return raw;
        _warn('check-list:' + attr + '=' + raw, {
            'pt-BR': attr + '="' + raw + '": um grupo só, sem vírgula (a lista vale só no data-ozi-check-switch). O elemento fica fora dos grupos.',
            'en':    attr + '="' + raw + '": one group only, no comma (a list is only valid on data-ozi-check-switch). The element is left out of the groups.',
            'es':    attr + '="' + raw + '": un solo grupo, sin coma (la lista solo vale en data-ozi-check-switch). El elemento queda fuera de los grupos.'
        });
        return '';
    }

    /** "nordeste, norte" → ['nordeste', 'norte'] */
    function _parseGroupList(attrValue) {
        if (!attrValue) return [];
        return String(attrValue).split(',').map(function (g) { return g.trim(); }).filter(Boolean);
    }

    function _slice(list) { return Array.prototype.slice.call(list || []); }

    function _switchGroups(el) { return _parseGroupList(el.getAttribute('data-ozi-check-switch')); }

    /** Configuração do container pela fatia do manifesto (-min, -max); sem o core, leitura direta. */
    function _conf(el) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(el, 'check') : null;
        if (c) return c;
        var num = function (n, empty) {
            if (!el.hasAttribute(n)) return null;
            var v = String(el.getAttribute(n) || '').trim();
            return v === '' ? empty : (/^\d+$/.test(v) ? parseInt(v, 10) : empty);
        };
        return { min: num('data-ozi-check-min', 1), max: num('data-ozi-check-max', null) };
    }


    // ─────────────────────────────────────────────
    // [3] ESCOPO E UNIDADES (3.x C8)
    // Uma unidade é (escopo, grupo): o mesmo nome de grupo em dois forms (ou dois
    // [data-ozi-check-scope]) são unidades independentes.
    // ─────────────────────────────────────────────

    /** Escopo de um elemento: [data-ozi-check-scope] mais próximo → <form> → document. */
    function _scopeOf(el) {
        var s = el.closest(SEL_SCOPE);
        var f = el.closest('form');
        if (s && f) return s.contains(f) ? f : s;   // o mais próximo dos dois
        return s || f || document;
    }

    /** Elementos da unidade (só os que têm exatamente esse escopo). */
    function _els(u) {
        var inUnit = function (el) { return _scopeOf(el) === u.scope; };
        var root = u.scope;
        return {
            switchEls: _slice(root.querySelectorAll(SEL_SWITCH)).filter(function (el) {
                return _switchGroups(el).indexOf(u.group) > -1 && inUnit(el);
            }),
            groupEls: _slice(root.querySelectorAll(SEL_GROUP)).filter(function (el) {
                return _singleGroup(el, 'data-ozi-check-group') === u.group && inUnit(el);
            }),
            itemEls: _slice(root.querySelectorAll(SEL_ITEM)).filter(function (el) {
                return _singleGroup(el, 'data-ozi-check-item') === u.group && inUnit(el);
            })
        };
    }

    /** Nomes de grupo de um elemento (o nó misto da C7 tem dois: o que ele controla e o de cima). */
    function _namesOf(el) {
        if (el.hasAttribute('data-ozi-check-switch')) return _switchGroups(el);
        var out = [];
        if (el.hasAttribute('data-ozi-check-group')) out.push(_singleGroup(el, 'data-ozi-check-group'));
        if (el.hasAttribute('data-ozi-check-item'))  out.push(_singleGroup(el, 'data-ozi-check-item'));
        return out.filter(Boolean);
    }

    /** Unidades com algum elemento dentro de `root` (Element ou document). */
    function _unitsIn(root) {
        root = root || document;
        var all = _slice(root.querySelectorAll(SEL_ALL));
        if (root.nodeType === 1 && root.matches(SEL_ALL)) all.unshift(root);
        var units = [];
        all.forEach(function (el) {
            var scope = _scopeOf(el);
            _namesOf(el).forEach(function (g) {
                for (var i = 0; i < units.length; i++) {
                    if (units[i].scope === scope && units[i].group === g) return;
                }
                units.push({ scope: scope, group: g });
            });
        });
        return units;
    }

    /** Unidades de um grupo pelo nome (API): dentro de `scope`, ou na página toda. */
    function _unitsOf(group, scope) {
        return _unitsIn(scope || document).filter(function (u) { return u.group === group; });
    }

    function _sameUnit(a, b) { return a.scope === b.scope && a.group === b.group; }

    function _enabledUnit(u, els) {
        els = els || _els(u);
        return !els.switchEls.length || els.switchEls[0].checked === true;
    }

    /** Desligado de verdade (switch ou o app); o desabilitado pelo -max conta como ativo. */
    function _isOff(el) { return el.disabled === true && !el.hasAttribute(LIMITED); }

    /** [3.x C5/C6] container do grupo: o ancestral dos itens com -min/-max (ou data-ozi-required). */
    function _containerOf(u, els) {
        els = els || _els(u);
        var first = els.itemEls[0];
        if (!first || !first.parentElement) return null;
        var c = first.parentElement.closest(SEL_LIMITS + ', [data-ozi-required]');
        if (!c || c.tagName === 'INPUT' || c.tagName === 'SELECT' || c.tagName === 'TEXTAREA') return null;
        return c;
    }

    /** [3.x C2] lista dos `value` dos itens marcados e habilitados (o que o formulário envia). */
    function _valueOf(u, els) {
        els = els || _els(u);
        return els.itemEls.filter(function (el) { return el.checked && !el.disabled; })
                          .map(function (el) { return el.value; });
    }


    // ─────────────────────────────────────────────
    // [4] MUDANÇAS FEITAS PELO CHECK (3.x C1)
    // Todo checkbox que o check muda por JS recebe `input` + `change` nativos no fim da
    // operação (o wire:model acompanha). A trava impede que esses eventos voltem ao check
    // como cliques novos.
    // ─────────────────────────────────────────────

    var _dispatching = false;

    function _setChecked(el, checked, changed) {
        checked = !!checked;
        if (el.checked === checked && !el.indeterminate) return;
        var before = el.checked;
        el.checked = checked;
        el.indeterminate = false;
        if (before !== checked && changed.indexOf(el) === -1) changed.push(el);
    }

    function _flush(changed, except) {
        if (!changed.length) return;
        _dispatching = true;
        try {
            changed.forEach(function (el) {
                if (el === except) return;
                el.dispatchEvent(new Event('input',  { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
            });
        } finally {
            _dispatching = false;
        }
    }

    function _applyDisabledVisual(els, disabled) {
        els.forEach(function (el) {
            el.disabled = disabled;
            el.classList.toggle(CSS_DISABLED, disabled);
            if (!disabled) el.removeAttribute(LIMITED);
        });
    }


    // ─────────────────────────────────────────────
    // [5] ESTADO: SWITCH, MÁXIMO, TRISTATE (3.x C6, C7)
    // ─────────────────────────────────────────────

    /** Desabilitado do switch: group e itens da unidade (a marcação não muda). */
    function _applySwitch(u, els) {
        if (!els.switchEls.length) return;   // sem switch: o desabilitado é do app, não do check
        var on = _enabledUnit(u, els);
        _applyDisabledVisual(els.groupEls, !on);
        _applyDisabledVisual(els.itemEls, !on);
    }

    /** [C6] no limite do -max, os itens livres ficam desabilitados (marca LIMITED) até alguém desmarcar. */
    function _applyMax(u, els) {
        var c   = _containerOf(u, els);
        var max = c ? _conf(c).max : null;
        var limited = els.itemEls.filter(function (el) { return el.hasAttribute(LIMITED); });
        if (max == null || !_enabledUnit(u, els)) {
            limited.forEach(function (el) { el.disabled = false; el.removeAttribute(LIMITED); el.classList.remove(CSS_DISABLED); });
            return;
        }
        var count = els.itemEls.filter(function (el) { return el.checked && !_isOff(el); }).length;
        els.itemEls.forEach(function (el) {
            if (count >= max) {
                if (!el.checked && !el.disabled) {
                    el.disabled = true; el.setAttribute(LIMITED, ''); el.classList.add(CSS_DISABLED);
                }
            } else if (el.hasAttribute(LIMITED)) {
                el.disabled = false; el.removeAttribute(LIMITED); el.classList.remove(CSS_DISABLED);
            }
        });
    }

    /**
     * Tristate do `-group` pelos itens. Com o grupo ligado, item desligado à parte (app) não conta; o
     * desabilitado pelo -max conta (o grupo no limite fica indeterminate). Desligado pelo switch: conta
     * todos (a marcação real). Item indeterminate (nó misto da C7) deixa o grupo indeterminate.
     * Devolve true se mudou algum `-group`.
     */
    function _syncTristate(u, els, changed) {
        if (!els.groupEls.length) return false;
        var active = _enabledUnit(u, els) ? els.itemEls.filter(function (el) { return !_isOff(el); }) : els.itemEls;
        var total  = active.length;
        var on     = active.filter(function (el) { return el.checked; }).length;
        var partial = active.some(function (el) { return el.indeterminate; });
        var checked = total > 0 && on === total && !partial;
        var indet   = !checked && (on > 0 || partial);
        var moved = false;
        els.groupEls.forEach(function (el) {
            if (el.checked === checked && el.indeterminate === indet) return;
            var before = el.checked;
            el.checked = checked;
            el.indeterminate = indet;
            if (before !== checked && changed && changed.indexOf(el) === -1) changed.push(el);
            moved = true;
        });
        return moved;
    }

    /**
     * Recalcula o escopo inteiro: switch → máximo → tristate, até estabilizar (a C7 sobe de nível em
     * nível; o limite de passadas impede ciclo).
     */
    function _syncScope(scope, changed) {
        var units = _unitsIn(scope).filter(function (u) { return u.scope === scope; });
        units.forEach(function (u) { var e = _els(u); _applySwitch(u, e); _applyMax(u, e); });
        for (var pass = 0; pass < 10; pass++) {
            var moved = false;
            units.forEach(function (u) { if (_syncTristate(u, _els(u), changed)) moved = true; });
            if (!moved) break;
        }
        units.forEach(function (u) { _applyMax(u, _els(u)); });
    }

    /**
     * Marca/desmarca os itens da unidade e desce pelos níveis abaixo (C7). Item desligado não é forçado.
     * Com -max (escolha do autor, 09/12): marcar só preenche os livres até o limite, na ordem da página.
     */
    function _setAll(u, checked, changed, visited) {
        visited = visited || [];
        for (var i = 0; i < visited.length; i++) if (_sameUnit(visited[i], u)) return;
        visited.push(u);

        var els = _els(u);
        if (!_enabledUnit(u, els)) return;
        var c    = _containerOf(u, els);
        var max  = (checked && c) ? _conf(c).max : null;
        var room = max == null ? Infinity
                 : max - els.itemEls.filter(function (el) { return el.checked && !_isOff(el); }).length;

        els.itemEls.forEach(function (el) {
            if (el.disabled && !el.hasAttribute(LIMITED)) return;   // desligado: não força
            if (checked && !el.checked) {
                if (room <= 0) return;
                room--;
            }
            _setChecked(el, checked, changed);
            // nó misto: este item é o -group de um nível abaixo
            if (el.hasAttribute('data-ozi-check-group')) {
                var g = _singleGroup(el, 'data-ozi-check-group');
                if (g) _setAll({ scope: u.scope, group: g }, el.checked, changed, visited);
            }
        });
        _applyMax(u, els);
    }

    function _isFull(u, els) {
        var c   = _containerOf(u, els);
        var max = c ? _conf(c).max : null;
        if (max == null) return false;
        return els.itemEls.filter(function (el) { return el.checked && !_isOff(el); }).length >= max;
    }


    // ─────────────────────────────────────────────
    // [6] EVENTO — ozi:change (3.x C2, C3, C9, C10)
    // ─────────────────────────────────────────────

    /** Sai do elemento que mudou (C3); pela API, do `-group` da unidade, senão do 1º item. */
    function _emit(u, target, payload, origin) {
        var els = _els(u);
        target = target || els.groupEls[0] || els.itemEls[0] || els.switchEls[0];
        if (!target) return;
        var detail = {
            component: 'ozi-check',
            name:      u.group,
            value:     _valueOf(u, els),
            source:    origin === 'api' ? 'api' : 'user'
        };
        Object.keys(payload || {}).forEach(function (k) { detail[k] = payload[k]; });

        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(target, 'ozi:change', detail);
        } else if (typeof CustomEvent === 'function') {
            target.dispatchEvent(new CustomEvent('ozi:change', { bubbles: true, detail: detail }));
        }
    }


    // ─────────────────────────────────────────────
    // [7] OPERAÇÕES (clique e API)
    // ─────────────────────────────────────────────

    function _onSwitch(el, origin) {
        var scope = _scopeOf(el);
        var changed = [];
        _syncScope(scope, changed);
        _flush(changed, el);
        _switchGroups(el).forEach(function (g) {
            var u = { scope: scope, group: g };
            _emit(u, el, { level: 'switch', enabled: el.checked === true }, origin);
        });
    }

    /** "Marcar todos". Com -max: marca os livres até o limite; no limite, desmarca todos (autor, 09/12). */
    function _onGroup(el, origin, forced) {
        var g = _singleGroup(el, 'data-ozi-check-group');
        if (!g) return;
        var u = { scope: _scopeOf(el), group: g };
        var els = _els(u);
        if (!_enabledUnit(u, els)) return;
        var c = _containerOf(u, els);
        var target = forced !== undefined ? !!forced
                   : (c && _conf(c).max != null) ? !_isFull(u, els)
                   : el.checked === true;
        var changed = [];
        _setAll(u, target, changed);
        _syncScope(u.scope, changed);
        _flush(changed, el);
        _emit(u, el, { level: 'group', checked: el.checked === true }, origin);
    }

    function _onItem(el, origin) {
        var g = _singleGroup(el, 'data-ozi-check-item');
        if (!g) return;
        var u = { scope: _scopeOf(el), group: g };
        if (!_enabledUnit(u)) return;
        var changed = [];
        _syncScope(u.scope, changed);
        _flush(changed, el);
        _emit(u, el, { level: 'item', checked: el.checked === true }, origin);
    }

    // [3.x C7] uma delegação só: o papel sai dos atributos do elemento clicado (um evento por clique)
    function _onChange(e) {
        if (_dispatching) return;
        var el = e.target;
        if (!el || el.nodeType !== 1 || !el.matches || !el.matches(SEL_ALL)) return;
        if (el.hasAttribute('data-ozi-check-switch')) _onSwitch(el, 'user');
        else if (el.hasAttribute('data-ozi-check-group')) _onGroup(el, 'user');
        else _onItem(el, 'user');
        // [3.x V6] mexeu no grupo: o erro do servidor no container sai
        var scope = _scopeOf(el);
        _namesOf(el).forEach(function (g) { _clearServerError({ scope: scope, group: g }); });
    }


    // ─────────────────────────────────────────────
    // [8] API LEGADA DE LEITURA (por nome, sem escopo = página toda)
    // ─────────────────────────────────────────────

    function getGroupElements(group, scope) {
        var root = scope || document;
        var by = function (sel, attr) {
            return _slice(root.querySelectorAll(sel)).filter(function (el) { return _singleGroup(el, attr) === group; });
        };
        return {
            switchEls: _slice(root.querySelectorAll(SEL_SWITCH)).filter(function (el) { return _switchGroups(el).indexOf(group) > -1; }),
            groupEls:  by(SEL_GROUP, 'data-ozi-check-group'),
            itemEls:   by(SEL_ITEM, 'data-ozi-check-item')
        };
    }

    function getGroups(scope) {
        var out = [];
        _unitsIn(scope || document).forEach(function (u) { if (out.indexOf(u.group) === -1) out.push(u.group); });
        return out;
    }

    function isGroupEnabled(group, scope) {
        var units = _unitsOf(group, scope);
        return !units.length || units.every(function (u) { return _enabledUnit(u); });
    }

    function setGroupEnabledState(group, enabled, scope) {
        _unitsOf(group, scope).forEach(function (u) {
            var els = _els(u);
            _applyDisabledVisual(els.groupEls, !enabled);
            _applyDisabledVisual(els.itemEls, !enabled);
            if (enabled) { _applyMax(u, els); _syncTristate(u, els, null); }
            _emit(u, els.switchEls[0] || null, { level: 'switch', enabled: !!enabled }, 'api');
        });
    }

    function setAllItems(group, checked, scope) {
        _unitsOf(group, scope).forEach(function (u) {
            var changed = [];
            _setAll(u, !!checked, changed);
            _syncScope(u.scope, changed);
            _flush(changed, null);
            var els = _els(u);
            _emit(u, null, { level: 'group', checked: els.groupEls[0] ? els.groupEls[0].checked : !!checked }, 'api');
        });
    }

    function syncGroup(group, scope) {
        _unitsOf(group, scope).forEach(function (u) { _syncTristate(u, _els(u), null); });
    }

    /** Recalcula desabilitado, máximo e tristate de todas as unidades com elementos em `scope`. Sem eventos. */
    function syncAllGroups(scope) {
        var scopes = [];
        _unitsIn(scope || document).forEach(function (u) { if (scopes.indexOf(u.scope) === -1) scopes.push(u.scope); });
        scopes.forEach(function (s) { _syncScope(s, null); });
    }


    // ─────────────────────────────────────────────
    // [9] ADAPTER DO VALIDATE (3.x C5, D9)
    // Só valida, no container do grupo: não devolve valor (os itens já entram no FormData
    // pelo adapter nativo). Grupo desligado pelo switch não barra.
    // ─────────────────────────────────────────────

    var REQ_FALSE = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    function _isContainer(el) {
        if (!el || el.nodeType !== 1) return false;
        var t = el.tagName;
        if (t === 'INPUT' || t === 'SELECT' || t === 'TEXTAREA') return false;
        if (el.matches(SEL_LIMITS)) return true;
        return el.hasAttribute('data-ozi-required') && !!el.querySelector(SEL_ITEM);
    }

    /** Unidade do container: a dos itens de dentro (itens de dois grupos: avisa e vale o 1º). */
    function _unitOfContainer(c) {
        var items = _slice(c.querySelectorAll(SEL_ITEM));
        var names = [];
        items.forEach(function (el) {
            var g = _singleGroup(el, 'data-ozi-check-item');
            if (g && names.indexOf(g) === -1) names.push(g);
        });
        if (!names.length) return null;
        if (names.length > 1) {
            _warn('check-container-groups:' + names.join(','), {
                'pt-BR': 'data-ozi-check-min/-max: o container tem itens de mais de um grupo (' + names.join(', ') + '); vale o 1º. Um container por grupo.',
                'en':    'data-ozi-check-min/-max: the container has items from more than one group (' + names.join(', ') + '); the first one is used. One container per group.',
                'es':    'data-ozi-check-min/-max: el contenedor tiene ítems de más de un grupo (' + names.join(', ') + '); vale el 1.º. Un contenedor por grupo.'
            });
        }
        var first = items.filter(function (el) { return _singleGroup(el, 'data-ozi-check-item') === names[0]; })[0];
        return { scope: _scopeOf(first), group: names[0] };
    }

    function _requiredOf(c) {
        if (c.hasAttribute('data-ozi-required')) {
            var v = String(c.getAttribute('data-ozi-required') || '').trim().toLowerCase();
            if (!REQ_FALSE[v]) return true;
        }
        var min = _conf(c).min;
        return typeof min === 'number' && min >= 1;
    }

    /** Regra quebrada: { rule, params } ou null. */
    function _ruleOf(c) {
        var u = _unitOfContainer(c);
        if (!u) return null;
        var els = _els(u);
        if (!_enabledUnit(u, els)) return null;
        var conf  = _conf(c);
        var min   = typeof conf.min === 'number' ? conf.min : (_requiredOf(c) ? 1 : 0);
        if (min < 1 && _requiredOf(c)) min = 1;
        var count = els.itemEls.filter(function (el) { return el.checked && !_isOff(el); }).length;
        if (count < min) return { rule: 'checkMin', params: { min: min } };
        if (conf.max != null && count > conf.max) return { rule: 'checkMax', params: { max: conf.max } };
        return null;
    }

    var RULE_FALLBACK = { checkMin: 'Marque ao menos {min}.', checkMax: 'Marque no máximo {max}.' };

    function _messageOf(c, r) {
        var own = r.rule === 'checkMin' ? c.getAttribute('data-ozi-check-min-message') : null;
        if (own) return own;
        var general = c.getAttribute('data-ozi-required-message');
        if (general) return general;
        var lang = window.OZI && window.OZI.lang;
        var key  = 'common.' + r.rule;
        var v    = (lang && typeof lang.t === 'function') ? lang.t(key, r.params) : '';
        if (v && v !== key) return v;
        return RULE_FALLBACK[r.rule].replace(/\{(\w+)\}/g, function (m, k) { return r.params[k] !== undefined ? r.params[k] : m; });
    }

    var _adapter = {
        name:     'ozi-check',
        selector: SEL_LIMITS,
        match:    _isContainer,
        key:      function (c) { var u = _unitOfContainer(c); return u ? u.group : ''; },
        isRequired: _requiredOf,
        isValid:  function (c) { return _ruleOf(c) === null; },
        getValue: function () { return null; },
        setState: function (c, state, message) {
            var v = window.OZI && window.OZI.modules && window.OZI.modules.validate;
            if (!v || typeof v._paint !== 'function') return;
            // [3.x V6] erro do servidor no container (data-ozi-error="{{ $message }}"): a mensagem dele vence
            // [3.x B13] ou vinda da moldura (data-ozi-field)
            var server = message || String(c.getAttribute('data-ozi-error') || '').trim();
            var r = state === 'invalid' && !server ? (_ruleOf(c) || { rule: 'checkMin', params: { min: 1 } }) : null;
            v._paint(c, state, state === 'invalid' ? (server || _messageOf(c, r)) : null);
        }
    };

    /** [3.x V6] a pessoa mexeu no grupo: o erro do servidor no container sai (como no campo comum). */
    function _clearServerError(u, els) {
        var c = _containerOf(u, els);
        var holder = !c || c.hasAttribute('data-ozi-error') ? c : c.closest('[data-ozi-field][data-ozi-error]');   // [3.x B13] ou na moldura
        if (!holder) return;
        holder.removeAttribute('data-ozi-error');
        var v = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (v && typeof v._paint === 'function') v._paint(c, 'reset', null);
    }

    function _registerAdapter() {
        var v = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (v && typeof v.registerAdapter === 'function') v.registerAdapter(_adapter);   // idempotente (pelo nome)
    }


    // ─────────────────────────────────────────────
    // [10] INIT / REFRESH
    // ─────────────────────────────────────────────

    var _initDone = false;   // [3.1.0] delegação ligada (o OZI.inspect pergunta "montou?")

    function init() {
        if (!_initDone) {
            _initDone = true;
            document.addEventListener('change', _onChange);
        }
        syncAllGroups();
    }

    function refresh(scope) {
        syncAllGroups(scope || document);
    }


    // ─────────────────────────────────────────────
    // [11] API PÚBLICA — OZI.components.check
    // ─────────────────────────────────────────────

    var check = {
        init:                 init,
        refresh:              refresh,
        getGroups:            getGroups,
        getGroupElements:     getGroupElements,
        isGroupEnabled:       isGroupEnabled,
        setGroupEnabledState: setGroupEnabledState,
        setAllItems:          setAllItems,
        syncGroup:            syncGroup,
        syncAllGroups:        syncAllGroups,
        /* [3.1.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura */
        inspect: function (el) {
            if (_isContainer(el)) {
                var cu = _unitOfContainer(el);
                var conf = _conf(el);
                return { mounted: _initDone, state: { role: 'container', group: cu ? cu.group : null,
                         min: conf.min, max: conf.max, value: cu ? _valueOf(cu) : [], broken: cu ? _ruleOf(el) : null } };
            }
            var role = el.hasAttribute('data-ozi-check-switch') ? 'switch'
                     : el.hasAttribute('data-ozi-check-group')  ? 'group'
                     : el.hasAttribute('data-ozi-check-item')   ? 'item' : null;
            if (!role) return { mounted: false };
            var scope = _scopeOf(el);
            return {
                mounted: _initDone,
                state: {
                    role: role, checked: !!el.checked, indeterminate: !!el.indeterminate, disabled: !!el.disabled,
                    limited: el.hasAttribute(LIMITED),
                    scope: scope === document ? 'document' : (scope.tagName === 'FORM' ? 'form' : 'data-ozi-check-scope'),
                    groups: _namesOf(el).map(function (g) {
                        var u = { scope: scope, group: g }, e = _els(u);
                        return { name: g, enabled: _enabledUnit(u, e), items: e.itemEls.length, value: _valueOf(u, e) };
                    })
                }
            };
        }
    };


    // ─────────────────────────────────────────────
    // [12] EXPOSIÇÃO
    // ─────────────────────────────────────────────

    if (window.OZI && window.OZI.components) {
        window.OZI.components.check = check;
    }

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0. Saíram o
    // window.oziCheckInitFetched (#45; use OZI.components.check.refresh()) e a compat zldConf.zldHooks
    // (o HTML do ozi-load passa pelo OZI.hooks.afterRender, com replay no core).
    (function () {
        var h = _helpers();
        var get = function () { return check; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziCheck', 'window.OziCheck', 'OZI.components.check', get, 'check');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziCheck')) {
            Object.defineProperty(window, 'OziCheck', { get: get, enumerable: false, configurable: true });
        }
    })();


    // ─────────────────────────────────────────────
    // [13] AUTO-INIT E HOOKS
    // ─────────────────────────────────────────────

    function _boot() {
        init();
        _registerAdapter();
        // o validate pode carregar depois do check (sem dependência entre os dois): o OZI.ready roda
        // quando todos os plugins já carregaram
        if (window.OZI && typeof window.OZI.ready === 'function') window.OZI.ready(_registerAdapter);

        if (window.OZI && window.OZI.hooks) {
            // o adapter registra de novo a cada render: o validate pode ter carregado depois do check
            window.OZI.hooks.afterRender.register('component:check', function (root, ctx) {
                _registerAdapter();
                refresh();
                // [3.x B13] no Livewire 3 o wire:model marca as caixas logo depois do redesenho: recalcula o "todas"
                if (ctx && /^livewire/.test(ctx.source || '')) setTimeout(refresh, 0);
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
