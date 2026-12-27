/**
 * ozi-integrations.js
 * Versão: 1.0.2
 * 2026-11-30
 *
 * Responsabilidade:
 *   - Manter registry de plugins e adapters de framework
 *   - Casar automaticamente plugin ↔ adapter quando ambos estiverem presentes
 *   - Expor helpers compartilhados para adapters reutilizarem
 *   - Disparar rescan automático via OZI.hooks.afterRender
 *
 * NÃO faz:
 *   - Não conhece Livewire, Alpine ou qualquer framework diretamente
 *   - Não inicializa plugins (responsabilidade do ozi-hooks)
 *   - Não contém lógica de binding bidirecional (responsabilidade dos adapters)
 *
 * Dependências: ozi-conf.js, ozi-hooks.js
 * Consumido por: ozi.js (window.OziIntegrations)
 *
 * Changelog:
 *   - 3.x (2026-12-24, K5 camada 4): `_own(..., { wrap: true, mirror })` — o invólucro posto EM VOLTA do campo (o
 *     .ozi-time-wrap) também sobrevive ao redesenho: o `_mirror` embrulha o gêmeo do campo no HTML novo, o morph
 *     entra no invólucro e atualiza só o campo (o mesmo elemento: foco, cursor, texto pela metade e lista aberta
 *     ficam); o resto do invólucro é pulado.
 *   - 3.x (2026-12-15, porte do ozi-editor, camada 5; autor: "genérico no adapter"): a interface que um plugin monta
 *     FORA do elemento do servidor (o wrap do editor depois do <textarea>) sobrevive ao redesenho de um framework.
 *     Internos: `_own(no, host, { keys, park, restore })`/`_disown`, `_mirror(raiz, raizNova, aceita)` (marcador no
 *     HTML novo logo depois do gêmeo do host, achado pela identidade: id/name/wire:key/wire:model/chave do plugin),
 *     `_isOwned` (o adapter pula o par), `_settle` (restore: host escondido de novo). Sem gêmeo, reserva: tira e
 *     devolve o nó com foco, seleção e rolagem. O nó não sai do documento no caminho normal porque o Chrome apaga o
 *     Ctrl+Z nativo quando o contenteditable sai (medido).
 *   - 3.x (2026-12-11, porte do ozi-autocomplete, camada 3): raiz que já é campo (<input>) volta ao `value` nativo
 *     quando o plugin não está montado (a API devolve undefined), em vez de ler null.
 *   - 3.x (2026-12-10, porte do ozi-select, camada 3; #29 B5, #41 B34b; autor: aqui, não no integrations-core):
 *     `control(raiz, ns)` liga o controle de formulário genérico pelo manifesto ("value" não nulo + API
 *     value()/setOptions()): `el.value` get/set e `input`/`change` com `detail` na raiz; valor gravado antes
 *     de montar vira o inicial; anti-laço por igualdade + source 'api'. `adapter.control(el, ns)` avisa os
 *     adapters (também os que chegam depois). `controls()` e `pluginApi(ns)` para os adapters e o ozi-actions.
 *   - v1.0.2: [FIX] guarda de singleton (`if (window.OziIntegrations) return`). No `wire:navigate`
 *     o Livewire reexecuta os scripts do <body>, e este arquivo criava um registro NOVO e vazio:
 *     depois da 1ª navegação o adapter `livewire` sumia de `OZI.integrations` (os adapters têm
 *     guarda e não se registram de novo) e os plugins só voltavam se o arquivo deles rodasse
 *     depois. `ozi:set-value`/`ozi:set-options` (que procuram o plugin no registro) e o
 *     OZI.inspect falhavam na tela de destino. A ligação dos elementos sobrevivia só porque o
 *     gancho `integration:rescan` antigo ainda apontava para o registro velho. Medido no -tw.
 *   - v1.0.1: [FIX-C] Removido Object.defineProperty(window, 'OziFrameworks') deste arquivo.
 *     O ozi.js ja define OziFrameworks com guard (if !getOwnPropertyDescriptor).
 *     A definicao aqui era sem guard — sobrescrevia silenciosamente a do ozi.js
 *     se ozi-integrations carregasse depois. O alias deprecado continua funcionando
 *     via ozi.js.
 */

(function (window, document) {
    'use strict';

    // GUARD singleton (1.0.2): no wire:navigate este arquivo roda de novo; um registro novo
    // perderia os adapters e plugins já registrados (eles têm guarda e não se registram de novo)
    if (window.OziIntegrations) return;

    // ─────────────────────────────────────────────
    // [1] REGISTRIES
    // ─────────────────────────────────────────────

    var _pluginRegistry  = {};
    var _adapterRegistry = {};


    // ─────────────────────────────────────────────
    // [1b] CONTROLE DE FORMULÁRIO (3.x, #29 B5 + #41 B34b) — genérico, pelo manifesto
    //
    // A raiz de um plugin com valor (manifesto com "value" não nulo e API pública value()/setOptions())
    // se comporta como um campo: `el.value` (get/set) e `input`/`change` na própria raiz, com o valor no
    // `detail`. É o contrato do DOM: serve o `wire:model` do Livewire (o `x-model` do Alpine), o Alpine e o
    // JS puro, sem ficha por plugin. O plugin chama `control(raiz, ns)` ao montar. Anti-laço: o setter só
    // aplica valor diferente, e a mudança que vem dele (source 'api') não vira `input`.
    // Os adapters de framework recebem cada controle em `adapter.control(el, ns)` (lista de opções, ações).
    // ─────────────────────────────────────────────

    var _controls = [];   // { el, ns }

    function _attrsApi() { return window.OziAttrs || (window.OZI && window.OZI.attrs) || null; }

    /** API pública do plugin (OZI.components|modules|behaviors[ns]). */
    function _pluginApi(ns) {
        var O = window.OZI || {};
        return (O.components && O.components[ns]) || (O.modules && O.modules[ns]) || (O.behaviors && O.behaviors[ns]) || null;
    }

    function _same(a, b) {
        var norm = function (v) {
            if (v === undefined || v === '') v = null;
            if (Array.isArray(v)) return JSON.stringify(v.map(function (x) { return x == null ? null : String(x); }));
            return JSON.stringify(v == null ? null : String(v));
        };
        return norm(a) === norm(b);
    }

    function _bindControl(el, ns) {
        if (!el || el.nodeType !== 1 || el.__oziControl) return false;
        var a  = _attrsApi();
        var rt = a && typeof a.runtime === 'function' ? a.runtime(ns) : null;
        if (!rt || rt.value === null || rt.value === undefined) return false;
        var api = _pluginApi(ns);
        if (!api || typeof api.value !== 'function') return false;
        el.__oziControl = ns;

        // o Alpine/Livewire pode ter gravado `value` antes do plugin montar: vira o valor inicial
        var own = Object.prototype.hasOwnProperty.call(el, 'value');
        var pending = own ? el.value : undefined;
        if (own) delete el.value;

        // [3.x, camada 3 do autocomplete] raiz que já é campo (<input>): o `value` nativo do protótipo fica para
        // quando o plugin não está montado (destroy sem init de novo): a API responde undefined e o campo volta a
        // ser um campo comum, em vez de ler null para sempre
        var nat = null;
        for (var p = Object.getPrototypeOf(el); p && !nat; p = Object.getPrototypeOf(p)) {
            nat = Object.getOwnPropertyDescriptor(p, 'value') || null;
        }
        if (nat && (typeof nat.get !== 'function' || typeof nat.set !== 'function')) nat = null;

        Object.defineProperty(el, 'value', {
            configurable: true,
            enumerable:   false,
            get: function () {
                var v = api.value(el);
                if (v === undefined && nat) return nat.get.call(el);
                return v === undefined ? null : v;
            },
            set: function (v) {
                var cur = api.value(el);
                if (cur === undefined && nat) { nat.set.call(el, v); return; }
                // '' (o Alpine escreve '' para null/undefined) vira o vazio do tipo certo
                if (v === '' || v === undefined) v = Array.isArray(cur) ? [] : null;
                if (_same(cur, v)) return;
                api.value(el, v);   // o plugin emite ozi:change com source 'api': não volta como input
            }
        });
        if (pending !== undefined && pending !== '') el.value = pending;

        // mudança do usuário → input + change na própria raiz (o wire:model usa .self e lê o detail)
        el.addEventListener('ozi:change', function (e) {
            if (e.target !== el || !e.detail || e.detail.source === 'api') return;
            var val = e.detail.value === undefined ? null : e.detail.value;
            el.dispatchEvent(new CustomEvent('input',  { bubbles: true, detail: val }));
            el.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: val }));
        });

        _shieldModel(el);

        _controls.push({ el: el, ns: ns });
        Object.keys(_adapterRegistry).forEach(function (name) {
            var ad = _adapterRegistry[name];
            if (ad && typeof ad.control === 'function') {
                _safeCall(function () { ad.control(el, ns); }, 'adapter "' + name + '" no controle "' + ns + '"');
            }
        });
        return true;
    }

    /**
     * [3.x B13] Só a raiz fala com o modelo. O x-model do Alpine (e o wire:model do Livewire 3, que é ele) ouve
     * `input` na raiz sem conferir de onde veio: digitar na busca interna do select gravava o texto digitado na
     * propriedade e apagava a escolha. O Livewire 4 já põe o `.self`. O evento da peça interna para no filho da raiz,
     * depois de passar pelos ouvintes dela; sem modelo na raiz, nada muda.
     */
    function _shieldModel(el) {
        var shut = new WeakSet();
        function stop(e) { if (el._x_model) e.stopPropagation(); }
        ['input', 'change'].forEach(function (type) {
            el.addEventListener(type, function (e) {
                var c = e.target;
                if (c === el) return;
                while (c.parentNode && c.parentNode !== el) c = c.parentNode;
                if (c.parentNode !== el || shut.has(c)) return;
                shut.add(c);   // o plugin refaz os filhos (reload): cada filho novo ganha os seus
                c.addEventListener('input', stop);
                c.addEventListener('change', stop);
            }, true);
        });
    }

    /** Controles ligados que ainda estão na página (os que saíram são descartados). */
    function _liveControls() {
        _controls = _controls.filter(function (c) { return document.documentElement.contains(c.el); });
        return _controls.slice();
    }


    // ─────────────────────────────────────────────
    // [1b] O QUE O PLUGIN MONTOU AO LADO DO CAMPO (3.x, camada 5 do editor)
    // O plugin que monta a sua interface fora do elemento do servidor (o ozi-editor põe o wrap depois do
    // <textarea> e esconde o textarea) registra aqui o nó montado, o campo (host) e como devolver o estado
    // escondido do campo. Um framework que redesenha o DOM pelo HTML do servidor (o morph do Livewire) não
    // conhece esse nó: apagaria a interface e mostraria o campo cru. Interno, sem atributo.
    //
    // Antes do redesenho, o adapter chama _mirror(raizAtual, raizNova): para cada nó registrado, acha no HTML
    // novo o "gêmeo" do host (pela identidade: id, name, wire:key, wire:model, a chave do plugin) e põe
    // logo depois dele um marcador do mesmo tag. O morph pareia o nó com o marcador e o adapter manda pular
    // esse par (_isOwned no morph.updating): o nó NUNCA sai do documento. Precisa ser assim: tirar e devolver
    // apaga o Ctrl+Z nativo do navegador (o Chrome zera o histórico de edição quando o contenteditable sai do
    // documento; medido). Depois, _settle() devolve o estado escondido do host (o morph mexe nos atributos
    // dele). Sem gêmeo (o HTML novo mudou de forma), o nó é estacionado: sai e volta depois do host, com foco,
    // seleção e rolagem (o desfazer se perde só nesse caso).
    // ─────────────────────────────────────────────

    var _owned = [];   // { node, host, park, restore, wrap, mirror }

    /**
     * Registra (ou troca) o nó que o plugin montou logo depois do host. `hooks`: função (= restore) ou
     * { keys, park, restore }. keys: atributos que identificam o host além de id/name/wire:key/wire:model (a
     * chave do plugin, ex.: data-ozi-editor-html). park(host, node) roda antes de o nó sair (ex.: o plugin guarda a sua seleção salva
     * como posição, porque um Range vivo dentro de um nó que sai do documento colapsa para fora dele);
     * restore(host, node) roda depois de o nó voltar (ex.: esconder de novo o host).
     *
     * [K5 camada 4] wrap: true = o nó está EM VOLTA do host (filho direto dele), não ao lado. mirror(host, gêmeo) roda
     * antes do redesenho, para o plugin pôr no gêmeo os atributos que ele mesmo escreveu no host (o morph os tiraria).
     */
    function _own(node, host, hooks) {
        if (!node || !host) return;
        if (typeof hooks === 'function') hooks = { restore: hooks };
        hooks = hooks || {};
        _disown(node);
        _owned.push({
            node: node, host: host,
            keys:    Array.isArray(hooks.keys) ? hooks.keys : null,
            wrap:    hooks.wrap === true,
            mirror:  typeof hooks.mirror  === 'function' ? hooks.mirror  : null,
            park:    typeof hooks.park    === 'function' ? hooks.park    : null,
            restore: typeof hooks.restore === 'function' ? hooks.restore : null
        });
    }

    /** Range → posição estática { sc, so, ec, eo } (um Range vivo colapsa quando o nó sai do documento). */
    function _rangePos(rg) {
        return { sc: rg.startContainer, so: rg.startOffset, ec: rg.endContainer, eo: rg.endOffset };
    }

    function _posRange(p) {
        try {
            var rg = document.createRange();
            rg.setStart(p.sc, p.so);
            rg.setEnd(p.ec, p.eo);
            return rg;
        } catch (e) { return null; }
    }

    function _disown(node) {
        _owned = _owned.filter(function (r) { return r.node !== node; });
    }

    /** Elementos com rolagem dentro do nó (sair do documento zera scrollTop/scrollLeft). */
    function _scrolls(node) {
        var out = [];
        var all = [node].concat(Array.prototype.slice.call(node.querySelectorAll('*')));
        all.forEach(function (el) {
            if (el.scrollTop || el.scrollLeft) out.push({ el: el, top: el.scrollTop, left: el.scrollLeft });
        });
        return out;
    }

    /**
     * Reserva do _mirror (host sem gêmeo): tira do documento os registros `recs`, guardando foco, seleção e
     * rolagem de quem estava dentro. Devolve o "estacionamento" que o _unpark() usa.
     */
    function _park(scope, recs) {
        if (!scope || !scope.contains) return [];
        var active = document.activeElement;
        var sel = window.getSelection ? window.getSelection() : null;
        var parked = [];

        recs.forEach(function (r) {
            var p = { rec: r, focus: null, ranges: [], field: null, scrolls: _scrolls(r.node) };
            if (active && r.node.contains(active)) {
                p.focus = active;
                if (typeof active.selectionStart === 'number') {
                    try { p.field = { s: active.selectionStart, e: active.selectionEnd, d: active.selectionDirection }; } catch (e) {}
                }
            }
            if (sel && sel.rangeCount) {
                for (var k = 0; k < sel.rangeCount; k++) {
                    var rg = sel.getRangeAt(k);
                    if (r.node.contains(rg.startContainer) && r.node.contains(rg.endContainer)) p.ranges.push(_rangePos(rg));
                }
            }
            if (r.park) _safeCall(function () { r.park(r.host, r.node); }, 'park antes do redesenho');
            r.node.parentNode.removeChild(r.node);
            parked.push(p);
        });
        return parked;
    }

    /** Devolve os nós estacionados logo depois do host (se o host ainda está na página). */
    function _unpark(parked) {
        (parked || []).forEach(function (p) {
            var r = p.rec;
            if (!r.host.isConnected || !r.host.parentNode) {
                // o servidor tirou o campo: a interface sai junto (como antes) e o registro também
                _disown(r.node);
                return;
            }
            if (r.host.nextSibling !== r.node) r.host.parentNode.insertBefore(r.node, r.host.nextSibling);
            if (r.restore) _safeCall(function () { r.restore(r.host, r.node); }, 'restore depois do redesenho');
            p.scrolls.forEach(function (s) { s.el.scrollTop = s.top; s.el.scrollLeft = s.left; });
            // a seleção volta ANTES do foco: o focusin do plugin (que salva a seleção) já a encontra no lugar
            _select(p.ranges);
            if (p.focus && p.focus.isConnected && typeof p.focus.focus === 'function') {
                try { p.focus.focus({ preventScroll: true }); } catch (e) { p.focus.focus(); }
                if (p.field) {
                    try { p.focus.setSelectionRange(p.field.s, p.field.e, p.field.d); } catch (e) {}
                }
                _select(p.ranges);   // focar um contenteditable pode mover o cursor para o início
            }
        });
    }

    function _select(positions) {
        if (!positions.length || !window.getSelection) return;
        var sel = window.getSelection();
        sel.removeAllRanges();
        positions.forEach(function (pos) { var rg = _posRange(pos); if (rg) sel.addRange(rg); });
    }

    function _ownedRec(node) {
        for (var i = 0; i < _owned.length; i++) if (_owned[i].node === node) return _owned[i];
        return null;
    }

    /** O nó é uma interface registrada (o adapter pula o par no redesenho). */
    function _isOwned(node) {
        var rec = node && _ownedRec(node);
        if (rec) return !rec.wrap;   // no invólucro o redesenho entra, para atualizar o campo
        var out = node && node.parentNode ? _ownedRec(node.parentNode) : null;
        return !!(out && out.wrap && node !== out.host);
    }

    function _kids(parent) {
        return Array.prototype.filter.call(parent.children, function (c) { var rec = _ownedRec(c); return !rec || rec.wrap; });
    }

    /** Identidade do host: id, name, wire:key, wire:model* e as chaves que o plugin declarou (`keys`). */
    function _identity(host, keys) {
        var sig = [];
        Array.prototype.forEach.call(host.attributes, function (a) {
            if (a.name === 'id' || a.name === 'name' || a.name === 'wire:key' || a.name.indexOf('wire:model') === 0 ||
                (keys && keys.indexOf(a.name) !== -1)) sig.push([a.name, a.value]);
        });
        return sig;
    }

    function _sameIdentity(el, sig) {
        for (var i = 0; i < sig.length; i++) if (el.getAttribute(sig[i][0]) !== sig[i][1]) return false;
        return true;
    }

    /**
     * O host correspondente na árvore nova. Pela identidade (único com o mesmo tag e os mesmos atributos de
     * identidade); com mais de um, ou sem identidade, pelo caminho de filhos (sem os nós registrados), que tem de
     * confirmar a identidade. O caminho sozinho erraria quando o servidor muda a forma antes do campo (o morph
     * alinha os @if por marcadores de comentário, que o caminho não vê): sem certeza, nenhum gêmeo (reserva).
     */
    function _twin(fromRoot, toRoot, host, keys, start) {
        var sig = _identity(host, keys);
        var cands = Array.prototype.filter.call(toRoot.getElementsByTagName(host.tagName), function (el) {
            return _sameIdentity(el, sig);
        });
        if (sig.length && cands.length === 1) return cands[0];
        if (!cands.length) return null;
        var path = [];
        for (var n = start || host; n && n !== fromRoot; n = n.parentElement) {   // start: o invólucro, que o servidor não conhece
            if (!n.parentElement) return null;
            path.unshift(_kids(n.parentElement).indexOf(n));
        }
        if (n !== fromRoot) return null;
        var t = toRoot;
        for (var i = 0; i < path.length && t; i++) t = t.children[path[i]];
        return t && t !== toRoot && cands.indexOf(t) !== -1 ? t : null;
    }

    /**
     * Antes do redesenho de `fromRoot` pela árvore `toRoot`. `accept(host)` (opcional) limita aos hosts que
     * este redesenho cobre (ex.: o componente Livewire certo). Devolve o estado para o _settle().
     */
    function _mirror(fromRoot, toRoot, accept) {
        var state = { placed: [], parked: [] };
        if (!fromRoot || !fromRoot.contains || !toRoot) return state;
        var recs = _owned.filter(function (r) {
            if (!r.node.parentNode || !fromRoot.contains(r.host) || (accept && !accept(r.host))) return false;
            for (var i = 0; i < _owned.length; i++) {
                if (_owned[i] !== r && _owned[i].node.contains(r.node)) return false;   // vai junto com o de fora
            }
            return true;
        });
        // todos os gêmeos primeiro: um marcador já posto mudaria o caminho dos seguintes
        var twins = recs.map(function (r) { return _twin(fromRoot, toRoot, r.host, r.keys, r.wrap ? r.node : null); });
        var lost = [];
        recs.forEach(function (r, i) {
            var t = twins[i];
            if (!t || !t.parentNode) { if (!r.wrap) lost.push(r); return; }   // invólucro sem gêmeo: o plugin remonta
            if (r.wrap) { _mirrorWrap(r, t); state.placed.push(r); return; }
            t.parentNode.insertBefore(document.createElement(r.node.tagName), t.nextSibling);
            state.placed.push(r);
        });
        if (lost.length) state.parked = _park(fromRoot, lost);
        return state;
    }

    /** O gêmeo do campo entra num invólucro igual ao da página, com um marcador para cada peça que o plugin montou. */
    function _mirrorWrap(r, twin) {
        var shell = r.node.cloneNode(false);
        twin.parentNode.replaceChild(shell, twin);
        Array.prototype.forEach.call(r.node.children, function (c) { shell.appendChild(c === r.host ? twin : c.cloneNode(false)); });
        if (r.mirror) _safeCall(function () { r.mirror(r.host, twin); }, 'mirror antes do redesenho');
    }

    /** Depois do redesenho: o host volta escondido; os estacionados voltam ao lugar. */
    function _settle(state) {
        if (!state) return;
        state.placed.forEach(function (r) {
            if (!r.host.isConnected || (r.wrap ? r.host.parentNode !== r.node : r.host.nextSibling !== r.node)) return;
            if (r.restore) _safeCall(function () { r.restore(r.host, r.node); }, 'restore depois do redesenho');
        });
        _unpark(state.parked);
    }


    // ─────────────────────────────────────────────
    // [2] REGISTRO DE PLUGIN
    // ─────────────────────────────────────────────

    function _registerPlugin(plugin) {
        if (!plugin || !plugin.name) {
            _log('warn', 'registerPlugin: plugin inválido (sem name).');
            return;
        }
        if (_pluginRegistry[plugin.name]) {
            _log('warn', 'registerPlugin: "' + plugin.name + '" já registrado.');
            return;
        }

        _pluginRegistry[plugin.name] = plugin;
        _log('info', 'plugin registrado: "' + plugin.name + '"');

        Object.keys(_adapterRegistry).forEach(function (adapterName) {
            var adapter = _adapterRegistry[adapterName];
            if (adapter && typeof adapter.scan === 'function') {
                _safeCall(function () {
                    adapter.scan(plugin, document);
                }, 'adapter "' + adapterName + '" ao registrar plugin "' + plugin.name + '"');
            }
        });
    }


    // ─────────────────────────────────────────────
    // [3] REGISTRO DE ADAPTER
    // ─────────────────────────────────────────────

    function _registerAdapter(adapter) {
        if (!adapter || !adapter.name) {
            _log('warn', 'registerAdapter: adapter inválido (sem name).');
            return;
        }
        if (_adapterRegistry[adapter.name]) {
            _log('warn', 'registerAdapter: "' + adapter.name + '" já registrado.');
            return;
        }

        _adapterRegistry[adapter.name] = adapter;
        _log('info', 'adapter registrado: "' + adapter.name + '"');

        // [3.x] controles de formulário já ligados antes do adapter chegar
        if (typeof adapter.control === 'function') {
            _liveControls().forEach(function (c) {
                _safeCall(function () { adapter.control(c.el, c.ns); }, 'adapter "' + adapter.name + '" no controle "' + c.ns + '"');
            });
        }

        if (typeof adapter.scan === 'function') {
            Object.keys(_pluginRegistry).forEach(function (pluginName) {
                _safeCall(function () {
                    adapter.scan(_pluginRegistry[pluginName], document);
                }, 'adapter "' + adapter.name + '" ao escanear "' + pluginName + '"');
            });
        }
    }


    // ─────────────────────────────────────────────
    // [4] RESCAN
    // ─────────────────────────────────────────────

    function _rescan(scope) {
        scope = scope || document;

        Object.keys(_adapterRegistry).forEach(function (adapterName) {
            var adapter = _adapterRegistry[adapterName];
            if (!adapter || typeof adapter.scan !== 'function') return;

            Object.keys(_pluginRegistry).forEach(function (pluginName) {
                _safeCall(function () {
                    adapter.scan(_pluginRegistry[pluginName], scope);
                }, 'rescan — adapter "' + adapterName + '" / plugin "' + pluginName + '"');
            });
        });
    }


    // ─────────────────────────────────────────────
    // [5] HELPERS COMPARTILHADOS
    // ─────────────────────────────────────────────

    var _helpers = {

        isBlank: function (value) {
            if (value === null || value === undefined) return true;
            if (typeof value === 'string') return value.trim() === '';
            if (Array.isArray(value)) return value.length === 0;
            if (typeof value === 'object') return Object.keys(value).length === 0;
            return false;
        },

        parseJsonSafe: function (value, fallback) {
            if (fallback === undefined) fallback = null;
            if (value === null || value === undefined) return fallback;
            if (typeof value === 'object') return value;
            try {
                return JSON.parse(value);
            } catch (e) {
                return fallback;
            }
        },

        stableStringify: function (value) {
            if (value === null || value === undefined) return String(value);
            if (typeof value !== 'object') return String(value);
            try {
                return JSON.stringify(value, Object.keys(value).sort());
            } catch (e) {
                return String(value);
            }
        },

        escapeAttrValue: function (str) {
            if (str === null || str === undefined) return '';
            return String(str)
                .replace(/&/g, '&amp;')
                .replace(/"/g, '&quot;')
                .replace(/'/g, '&#39;')
                .replace(/</g, '&lt;')
                .replace(/>/g, '&gt;');
        },

        ensureSingleScript: function (id, src) {
            if (document.getElementById(id)) return;
            var script  = document.createElement('script');
            script.id   = id;
            script.src  = src;
            script.async = true;
            document.head.appendChild(script);
        },

        parseIntegrationEntry: function (entry) {
            if (!entry || typeof entry !== 'string') return null;
            var parts   = entry.split(':');
            return {
                name:    parts[0].trim(),
                version: parts[1] ? parts[1].trim() : 'auto'
            };
        }
    };


    // ─────────────────────────────────────────────
    // [6] EXECUCAO SEGURA
    // ─────────────────────────────────────────────

    function _safeCall(fn, context) {
        try {
            fn();
        } catch (e) {
            _log('warn', 'erro em ' + (context || 'integrations') + ':', e);
        }
    }


    // ─────────────────────────────────────────────
    // [7] LOG INTERNO
    // ─────────────────────────────────────────────

    function _log(level, msg) {
        var conf   = window.OZI && window.OZI.conf;
        var active = conf && conf.core && conf.core.log;
        if (!active && level === 'info') return;
        var args = Array.prototype.slice.call(arguments, 1);
        args.unshift('[OZI:integrations]');
        if (level === 'warn')  console.warn.apply(console, args);
        if (level === 'error') console.error.apply(console, args);
        if (level === 'info')  console.log.apply(console, args);
    }


    // ─────────────────────────────────────────────
    // [8] API — window.OziIntegrations
    // ─────────────────────────────────────────────

    window.OziIntegrations = {

        _boot: function (integrationsList) {
            if (window.OZI && window.OZI.hooks) {
                window.OZI.hooks.afterRender.register(
                    'integration:rescan',
                    function (root) {
                        _rescan(root);
                    }
                );
            }

            if (Array.isArray(integrationsList) && integrationsList.length) {
                integrationsList.forEach(function (entry) {
                    var parsed = _helpers.parseIntegrationEntry(entry);
                    if (parsed) {
                        _log('info', 'integração declarada: "' + parsed.name + '" v' + parsed.version);
                    }
                });
            }

            _log('info', 'integrations prontos.');
        },

        registerPlugin:  _registerPlugin,
        registerAdapter: _registerAdapter,
        rescan:          _rescan,

        // [3.x] controle de formulário genérico (#29, #41 B34b)
        control:     _bindControl,
        controls:    _liveControls,
        pluginApi:   _pluginApi,

        // [3.x, camada 5 do editor] interface montada fora do elemento do servidor × redesenho (morph)
        _own:    _own,
        _disown: _disown,
        _mirror:  _mirror,
        _settle:  _settle,
        _isOwned: _isOwned,
        _rangePos: _rangePos,   // para o park/restore do plugin guardar a seleção dele
        _posRange: _posRange,

        getPlugin:   function (name) { return _pluginRegistry[name]  || null; },
        getAdapter:  function (name) { return _adapterRegistry[name] || null; },
        getPlugins:  function () { return Object.keys(_pluginRegistry).slice(); },
        getAdapters: function () { return Object.keys(_adapterRegistry).slice(); },

        helpers: _helpers
    };

})(window, document);