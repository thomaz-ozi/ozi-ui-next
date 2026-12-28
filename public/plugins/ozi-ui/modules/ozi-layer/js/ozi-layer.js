/**
 * ------------------------------------------
 * ozi-layer
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-27) — B13 camada 3 (<x-ozi-modal>, <x-ozi-sidebar>; autor 27/12):
 *   - as opções (título, tamanho, posição…) podem ficar no <template>; as do botão (e as da API) vencem.
 *   - `-open` no <template>: a página já nasce com a camada aberta (ex.: o servidor recusou o formulário de dentro).
 *   - <template> com `wire:` dentro avisa ao abrir (desenvolvimento): o conteúdo vai para fora do componente Livewire.
 *
 * 3.0 (2026-12-16) — K1, camada 1: o motor comum do ozi-modal e do ozi-sidebar (decidido com o autor em 01/12 e
 * 16/12). Módulo interno: não tem atributo; o modal e o sidebar são cascas finas sobre ele.
 *   - K1-a: construído na hora, sobre <dialog>.showModal() (top layer, ::backdrop, resto da página inerte); camadas
 *     ilimitadas (a última aberta fica em cima), sem z-index.
 *   - K1-k: sem fundo (sidebar `-no-backdrop`) = Popover API (popover="manual" + showPopover()): também no top layer,
 *     sem deixar a página inerte.
 *   - K1-b: fechar DESTRÓI por padrão (OZI.destroy(root), B8, e a camada sai do DOM); `keep` só oculta, e reabrir o
 *     mesmo id mostra a mesma camada, com o estado dos campos.
 *   - Esc fecha só a do topo (o `static` segura); clique no fundo fecha (o `static` segura); o foco entra
 *     pelo `[autofocus]`, senão o 1º campo, senão o 1º botão do rodapé, senão o painel (nunca o X; autor, 16/12) e,
 *     ao fechar, volta a quem abriu; a página não rola atrás de uma camada com fundo.
 *   - Eventos (K1-d, autor 16/12: o padrão do ozi-alert): ozi:{tipo}-open (depois de abrir), ozi:{tipo}-close
 *     (cancelável, antes de fechar), ozi:{tipo}-closed (depois da animação, um instante antes de sair do DOM).
 *
 * 3.0 (2026-12-16) — K1, camada 2: conteúdo por URL (os 5 pontos decididos com o autor, ozi-modal.md §8).
 *   - Valor do gatilho que não começa com `#` (ou `open({ url })`) é URL: busca pelo OZI.modules.load.send() (GET,
 *     sem a barra global, CSRF/timeout/actions do load; ozi:load-* saem da camada). Daí a dependência do `load`.
 *   - Abre na hora com título e X; o "carregando" (barra fina e texto) só depois de 150 ms; o conteúdo entra quando
 *     chega e os plugins de dentro montam (afterRender). A chegada é o ozi:load-done da camada (sem evento novo).
 *   - Erro dentro da camada: ozi:{tipo}-error (cancelável; + reason, status, url); bloco data-ozi-alert="danger" com
 *     role="alert" e o foco no botão: 401/419 "Sua sessão expirou." + "Recarregar a página"; o resto "Não foi
 *     possível carregar." + o detalhe + "Tentar de novo" (repete o pedido).
 *   - Fechar no meio aborta (ozi:load-cancel, sem erro); sem `keep` cada abertura busca de novo; com `keep` guarda só
 *     o conteúdo que chegou; sem id, o mesmo botão não abre uma 2ª camada enquanto a dele está aberta.
 *   - <script> da resposta não roda; em desenvolvimento, um aviso (uma vez) aponta o afterRender e o ozi:load-done.
 *
 * 3.0 (2026-12-17) — K1, camada 5 (ozi-modal.md §11): assumir uma camada desenhada pelo servidor.
 *   - `open({ adopt: el })`: o elemento já está no DOM com a casca inteira (painel, cabeçalho, título, X, corpo), quem
 *     o serviu é o dono (o hospedeiro Livewire); o motor não move nem cria nó: põe as classes e o estilo do tipo, liga o
 *     fundo, o Esc, o foco, a animação e os eventos, e abre. Fechar não tira do DOM (o dono tira); -keep guarda como
 *     sempre. Uma camada guardada cujo elemento saiu do DOM é esquecida.
 *
 * 3.0 (2026-12-17) — K1, camada 4 (ozi-modal.md §10):
 *   - a camada que começa a fechar fecha os popovers abertos dentro dela (a lista do select e do autocomplete, os do
 *     app): no top layer eles não somem com o painel, e com -keep a camada só se oculta. O dono acompanha pelo
 *     evento nativo `toggle`.
 *
 * 3.0 (2026-12-16) — K1, camada 3: o sidebar completo (os 5 pontos decididos com o autor, ozi-modal.md §9).
 *   - Tipo com `toggle` (o sidebar): o mesmo botão abre e fecha a camada dele (o fechar passa pelo -close
 *     cancelável, source 'user'); o 2º clique de um clique duplo e o clique durante a animação de abrir não fecham.
 *     O botão leva aria-expanded (false desde que aparece na página) e aria-controls com o id da camada.
 *   - Esc numa camada sem fundo do topo: só fecha com o foco dentro de uma camada (fecha a que tem o foco); com o
 *     foco na página, o Esc é da página (o motor não segura a tecla). Com fundo no topo, nada muda.
 *
 * 3.0 (2026-12-17) — K2, camada 1 (ozi-modal-dialogos.md §6): a casca aceita o que o diálogo pronto do modal precisa:
 *   rodapé junto do `element`, `kind` (vira o `content` dos eventos), `role` e `labelledBy`/`describedBy` (aria),
 *   `escStatic` (com `static`, o Esc ainda fecha: no diálogo pronto o static segura só o clique fora).
 *
 * 3.0 (2026-12-17) — K2, camada 4 (ozi-modal-dialogos.md §9, autor): a janela de 500 ms. Com o mouse de verdade, o 2º
 *   clique de um clique duplo no gatilho cai na camada que acabou de abrir: no fundo (fechava na hora: a camada
 *   piscava) ou, pior, no OK do diálogo pronto que abriu debaixo do cursor (confirmava sem a pessoa ler). Nos primeiros
 *   500 ms depois de abrir, o clique de ponteiro (`detail > 0`) no fundo, num botão de fechar (o X, `-close`) ou num
 *   botão do diálogo pronto (`confirm`/`alert`) é ignorado. O teclado (clique com `detail` 0) e o `el.click()` valem
 *   desde o início; o conteúdo da camada (campos, links) não muda.
 *
 * Dependências: ozi.js (OZI.helpers, OZI.hooks, OZI.lang, OZI.destroy), modules/ozi-load. Expõe: OZI.modules.layer.
 */

(function (window, document) {
    'use strict';

    if (Object.prototype.hasOwnProperty.call(window, 'OziLayer')) return;

    // >>> manifest:runtime — fatia de execução de modules/ozi-layer/ozi-layer.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-layer",
        "namespace": "layer",
        "attributes": [],
        "events": [],
        "api": ["open", "close", "destroy", "get", "top", "of", "stack", "shell"],
        "slots": [],
        "value": null,
        "internal": ["data-ozi-layer-host", "data-ozi-layer-item", "data-ozi-layer-state"]
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    // ícone "close" do MDI (pictogrammers.com/library/mdi)
    var CLOSE_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">' +
        '<path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg>';

    var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), ' +
        'textarea:not([disabled]), [contenteditable=""], [contenteditable="true"], [tabindex]:not([tabindex="-1"])';
    // campos de formulário (o passo 2 do foco): link e botão do conteúdo não contam
    var FIELDS = 'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), ' +
        '[contenteditable=""], [contenteditable="true"]';

    var GUARD_MS = 500;   // [K2 camada 4] a janela depois de abrir em que o clique de ponteiro nos controles é ignorado
    var _stack = [];      // camadas abertas, da de baixo para a do topo
    var _kept  = {};      // id → camada oculta (keep)
    var _seq   = 0;

    // ---------------------------------------------
    // [1] UTILITÁRIOS
    // ---------------------------------------------

    function t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback;
    }

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function durationOf(el, prefix) {
        if (reducedMotion()) return 0;
        var raw = String(window.getComputedStyle(el).getPropertyValue('--' + prefix + '-transition') || '').trim();
        var m = /^(\d*\.?\d+)\s*(ms|s)?$/.exec(raw);
        if (!m) return 0;
        var n = parseFloat(m[1]);
        return m[2] === 's' ? n * 1000 : n;
    }

    function detailOf(layer, source) {
        return {
            component: layer.prefix,
            name:      layer.id,
            value:     null,
            source:    source === 'user' ? 'user' : 'api',
            content:   layer.source,
            kept:      !!layer.keep
        };
    }

    function hasBackdrop() {
        for (var i = 0; i < _stack.length; i++) if (_stack[i].backdrop) return true;
        return false;
    }

    // a página não rola atrás de uma camada com fundo; a largura da barra vira padding (o conteúdo não pula)
    function syncScrollLock() {
        var html = document.documentElement;
        if (hasBackdrop()) {
            if (!html.classList.contains('ozi-layer-open')) {
                var bar = window.innerWidth - html.clientWidth;
                html.classList.add('ozi-layer-open');
                if (bar > 0) document.body.style.paddingRight = bar + 'px';
            }
        } else if (html.classList.contains('ozi-layer-open')) {
            html.classList.remove('ozi-layer-open');
            document.body.style.paddingRight = '';
        }
    }

    function top() {
        return _stack.length ? _stack[_stack.length - 1] : null;
    }

    function layerOf(el) {
        for (var i = _stack.length - 1; i >= 0; i--) {
            if (_stack[i].el === el || _stack[i].el.contains(el)) return _stack[i];
        }
        return null;
    }


    // ---------------------------------------------
    // [2] CONSTRUÇÃO
    // ---------------------------------------------

    /**
     * build(o): a camada no DOM, ainda fechada.
     * o = { prefix: 'ozi-modal', id, title, icon, classes[], backdrop, content: Node, footer: Node|null,
     *       closeAttr: 'data-ozi-modal-close', style: {} }
     */
    function build(o) {
        var p = o.prefix;
        var el = document.createElement(o.backdrop ? 'dialog' : 'div');
        el.className = [p].concat(o.classes || []).join(' ');
        if (!o.backdrop) {
            el.setAttribute('popover', 'manual');
            el.setAttribute('role', 'dialog');
        }
        if (o.style) Object.keys(o.style).forEach(function (k) { el.style.setProperty(k, o.style[k]); });

        var panel = document.createElement('div');
        panel.className = p + '-panel';
        panel.setAttribute('tabindex', '-1');

        var header = document.createElement('header');
        header.className = p + '-header';
        if (o.icon) {
            var ic = document.createElement('i');
            ic.className = p + '-icon ' + o.icon;
            ic.setAttribute('aria-hidden', 'true');
            header.appendChild(ic);
        }
        var titleId = p + '-title-' + (++_seq);
        var h = document.createElement('h2');
        h.className = p + '-title';
        h.id = titleId;
        h.textContent = o.title || '';
        header.appendChild(h);
        el.setAttribute('aria-labelledby', titleId);
        if (!o.title) { h.hidden = true; el.removeAttribute('aria-labelledby'); }
        // [K2] o diálogo pronto: role="alertdialog"; sem título, o nome vem da mensagem; a descrição, também
        if (o.role) el.setAttribute('role', o.role);
        if (!o.title && o.labelledBy) el.setAttribute('aria-labelledby', o.labelledBy);
        if (o.describedBy) el.setAttribute('aria-describedby', o.describedBy);

        var x = document.createElement('button');
        x.type = 'button';
        x.className = p + '-close';
        x.setAttribute(o.closeAttr, '');
        x.setAttribute('aria-label', t('common.close', 'Fechar'));
        x.innerHTML = CLOSE_SVG;
        header.appendChild(x);

        var body = document.createElement('div');
        body.className = p + '-body';
        if (o.content) body.appendChild(o.content);

        panel.appendChild(header);
        panel.appendChild(body);
        if (o.footer && o.footer.childNodes.length) {
            var f = document.createElement('footer');
            f.className = p + '-footer';
            f.appendChild(o.footer);
            panel.appendChild(f);
        }
        el.appendChild(panel);
        partClasses(p, o.parts, el);
        return { el: el, panel: panel, body: body };
    }


    // [3.x B13] class:parte: classes do app nas partes da camada (data-ozi-modal-class-{parte}, no botão ou no <template>)
    var PARTS = ['panel', 'header', 'title', 'body', 'footer', 'close'];
    function partClasses(p, parts, el) {
        if (!parts) return;
        PARTS.forEach(function (part) {
            // só a parte da própria camada (o conteúdo pode ter outra)
            var node = parts[part] ? el.querySelector('.' + p + '-' + part) : null;
            if (node) node.classList.add.apply(node.classList, parts[part].split(/\s+/));
        });
    }

    /**
     * [K1 camada 5] adoptShell(o): a camada que o servidor desenhou (o.adopt), assumida sem mover nem criar nó.
     * A casca tem de estar lá: .<prefix>-panel e .<prefix>-body (o cabeçalho, o título e o X como no build).
     * O motor só mexe no próprio elemento (classes, estilo, popover, aria): quem o serve protege esses atributos
     * (no Livewire, wire:ignore.self). null se a casca não está completa.
     */
    function adoptShell(o) {
        var p = o.prefix, el = o.adopt;
        var panel = el.querySelector('.' + p + '-panel'), body = el.querySelector('.' + p + '-body');
        if (!panel || !body) return null;
        el.classList.add(p);
        (o.classes || []).forEach(function (c) { el.classList.add(c); });
        if (!o.backdrop) {
            if (!el.hasAttribute('popover')) el.setAttribute('popover', 'manual');
            el.setAttribute('role', 'dialog');
        }
        if (o.style) Object.keys(o.style).forEach(function (k) { el.style.setProperty(k, o.style[k]); });
        var h = el.querySelector('.' + p + '-title');
        if (h && h.id && !h.hidden) el.setAttribute('aria-labelledby', h.id);
        else el.removeAttribute('aria-labelledby');
        return { el: el, panel: panel, body: body };
    }


    // ---------------------------------------------
    // [3] ABRIR / FECHAR
    // ---------------------------------------------

    function animate(layer, opening, done) {
        var ms = durationOf(layer.el, layer.prefix);
        if (!ms || typeof layer.panel.animate !== 'function') { done(); return; }
        var frames = layer.frames || [{ opacity: 0, transform: 'translateY(-0.75rem)' }, { opacity: 1, transform: 'none' }];
        var a = layer.panel.animate(opening ? frames : frames.slice().reverse(), { duration: ms, easing: 'ease-out' });
        a.onfinish = done;
        a.oncancel = done;
    }

    function visibleIn(scope, selector) {
        if (!scope) return null;
        var list = scope.querySelectorAll(selector);
        for (var i = 0; i < list.length; i++) if (list[i].getClientRects().length) return list[i];
        return null;
    }

    /**
     * Para onde vai o foco ao abrir (autor, 16/12): 1) o `[autofocus]` do conteúdo ou do rodapé (o dev escolhe);
     * 2) o 1º campo de formulário do conteúdo; 3) o 1º focável do rodapé (numa confirmação, o "Cancelar");
     * 4) o próprio painel (o leitor anuncia o título; o Tab segue dali). Nunca o fechar do cabeçalho.
     */
    function focusTarget(layer) {
        var footer = layer.el.querySelector('.' + layer.prefix + '-footer');
        var auto = visibleIn(layer.body, '[autofocus]') || visibleIn(footer, '[autofocus]');
        return auto || visibleIn(layer.body, FIELDS) || visibleIn(footer, FOCUSABLE) || layer.panel;
    }

    function show(layer) {
        if (layer.backdrop) layer.el.showModal();
        else layer.el.showPopover();
        _stack.push(layer);
        layer.shownAt = Date.now();
        syncScrollLock();
        focusTarget(layer).focus({ preventScroll: true });
        layer.opening = true;
        animate(layer, true, function () { layer.opening = false; });
        layer.emit('open', layer.el, detailOf(layer, layer.openSource));
    }

    /**
     * open(o): abre uma camada nova (ou a oculta de mesmo id, com keep). Devolve a camada.
     * o = build(o) + { source: 'template'|'url'|'element', keep, static, trigger, frames, emit(kind, el, detail) }
     */
    function open(o) {
        var k = keptOf(o.id);
        if (k) {
            delete _kept[o.id];
            k.trigger = o.trigger || document.activeElement;
            k.openSource = o.openSource;
            show(k);
            return k;
        }
        if (o.id) {
            for (var i = 0; i < _stack.length; i++) if (_stack[i].id === o.id) return _stack[i];   // já aberta
        }
        var b = o.adopt ? adoptShell(o) : build(o);
        if (!b) return null;
        var layer = {
            id: o.id || (o.prefix + '-' + (++_seq)), prefix: o.prefix, el: b.el, panel: b.panel, body: b.body,
            backdrop: !!o.backdrop, keep: !!o.keep, isStatic: !!o.static, escStatic: !!o.escStatic, source: o.source || 'element',
            closeAttr: o.closeAttr || null,
            trigger: o.trigger || document.activeElement, frames: o.frames, emit: o.emit, openSource: o.openSource,
            parts: o.parts || null,
            url: o.url || null, state: o.url ? 'loading' : 'ready', abort: null, adopted: !!o.adopt
        };
        b.el.setAttribute('id', layer.id);
        bindLayer(layer);
        if (!layer.adopted) {   // a assumida já está no lugar e os plugins dela já montaram com quem a serviu
            document.body.appendChild(b.el);
            // os plugins de dentro (select, editor…) montam como em qualquer conteúdo novo
            var hooks = window.OZI && window.OZI.hooks;
            if (hooks && hooks.afterRender && typeof hooks.afterRender.run === 'function') hooks.afterRender.run(b.el, { source: 'layer' });
        }
        show(layer);
        if (layer.url) fetchInto(layer);   // camada 2: abre na hora, o conteúdo chega depois
        return layer;
    }

    function close(layer, source) {
        if (typeof layer === 'string') layer = get(layer);
        if (!layer || layer.closing || _stack.indexOf(layer) === -1) return false;
        if (!layer.emit('close', layer.el, detailOf(layer, source))) return false;
        layer.closing = true;
        hideInner(layer);
        // fechar no meio do carregamento cancela o pedido (o ozi-load emite ozi:load-cancel, reason 'abort')
        if (layer.abort) { var ctrl = layer.abort; layer.abort = null; ctrl.abort(); }
        animate(layer, false, function () {
            layer.closing = false;
            var hadFocus = layer.el.contains(document.activeElement);
            if (layer.backdrop) { if (layer.el.open) layer.el.close(); }
            else if (layer.el.matches(':popover-open')) layer.el.hidePopover();
            _stack.splice(_stack.indexOf(layer), 1);
            syncScrollLock();
            if (layer.ariaTrigger) layer.ariaTrigger.setAttribute('aria-expanded', 'false');
            // antes de sair do DOM, para chegar ao document
            layer.emit('closed', layer.el, detailOf(layer, source));
            // keep só guarda conteúdo que chegou: erro ou carregamento no meio não ficam (a próxima abertura busca)
            if (layer.keep && layer.state === 'ready') _kept[layer.id] = layer;
            else discard(layer);
            var back = layer.trigger;
            if (hadFocus || !document.activeElement || document.activeElement === document.body) {
                if (back && back.isConnected && typeof back.focus === 'function') back.focus({ preventScroll: true });
            }
        });
        return true;
    }

    /**
     * [K1 camada 4] Popovers abertos dentro da camada (a lista do select e do autocomplete, os do app) fecham quando
     * ela começa a fechar: no top layer eles não somem com o painel (com -keep a camada só se oculta). Quem é dono
     * do popover acompanha pelo evento nativo `toggle`. (Uma camada nunca fica dentro de outra: todas vão no <body>.)
     */
    function hideInner(layer) {
        Array.prototype.forEach.call(layer.el.querySelectorAll('[popover]'), function (p) {
            if (!p.matches(':popover-open')) return;
            try { p.hidePopover(); } catch (e) { /* já saiu */ }
        });
    }

    function discard(layer) {
        var at = layer.ariaTrigger;
        if (at && at.getAttribute('aria-controls') === layer.id) at.removeAttribute('aria-controls');
        if (window.OZI && typeof window.OZI.destroy === 'function') window.OZI.destroy(layer.el);
        // [camada 5] a assumida fica: quem a serviu tira do DOM (o hospedeiro Livewire redesenha sem ela)
        if (!layer.adopted && layer.el.parentNode) layer.el.parentNode.removeChild(layer.el);
    }

    /**
     * A guardada (keep) deste id. [camada 5] A que o dono tirou do DOM (o servidor redesenhou sem ela) é
     * esquecida aqui: a de mesmo id que voltar é outra camada.
     */
    function keptOf(id) {
        var k = id ? _kept[id] : null;
        if (k && !k.el.isConnected) { delete _kept[id]; discard(k); k = null; }
        return k || null;
    }

    /** Descarta uma camada oculta (keep): desmonta o que há dentro e tira do DOM. */
    function destroy(id) {
        var k = keptOf(id);
        if (!k) return false;
        delete _kept[id];
        discard(k);
        return true;
    }

    function get(id) {
        for (var i = _stack.length - 1; i >= 0; i--) if (_stack[i].id === id) return _stack[i];
        return keptOf(id);
    }


    // ---------------------------------------------
    // [3b] CONTEÚDO POR URL (camada 2; decidido com o autor, 16/12, ozi-modal.md §8)
    // ---------------------------------------------

    var LOADING_DELAY = 150;   // o "carregando" só aparece se o conteúdo demorar mais que isso (não pisca)

    // <script> que rodaria numa página (sem type, ou um type de JS); o JSON do select (application/json) não conta
    var EXEC_SCRIPT = /^(|text\/javascript|application\/javascript|module|text\/ecmascript|application\/ecmascript)$/i;

    function runAfterRender(root) {
        var hooks = window.OZI && window.OZI.hooks;
        if (hooks && hooks.afterRender && typeof hooks.afterRender.run === 'function') hooks.afterRender.run(root, { source: 'layer' });
    }

    /** O <footer> de 1º nível vai para o rodapé (a mesma regra do template, autor 16/12). */
    function splitFooter(frag) {
        var footer = null;
        for (var n = frag.firstElementChild; n; n = n.nextElementSibling) {
            if (n.tagName === 'FOOTER') {
                footer = document.createDocumentFragment();
                while (n.firstChild) footer.appendChild(n.firstChild);
                frag.removeChild(n);
                break;
            }
        }
        return footer;
    }

    function setFooter(layer, footer) {
        var old = layer.panel.querySelector('.' + layer.prefix + '-footer');
        if (old) old.parentNode.removeChild(old);
        if (!footer || !footer.childNodes.length) return;
        var f = document.createElement('footer');
        f.className = layer.prefix + '-footer';
        f.appendChild(footer);
        layer.panel.appendChild(f);
        if (layer.parts && layer.parts.footer) f.classList.add.apply(f.classList, layer.parts.footer.split(/\s+/));
    }

    /** O foco só muda se ainda estiver no painel (o usuário não foi para outro lugar enquanto carregava). */
    function refocus(layer, target) {
        if (top() !== layer) return;
        var a = document.activeElement;
        if (a === layer.panel || a === document.body || !a) (target || focusTarget(layer)).focus({ preventScroll: true });
    }

    function showLoading(layer) {
        var p = layer.prefix;
        var box = document.createElement('div');
        box.className = p + '-loading';
        box.setAttribute('role', 'status');
        var bar = document.createElement('span');
        bar.className = p + '-loading-bar';
        bar.setAttribute('aria-hidden', 'true');
        var txt = document.createElement('span');
        txt.className = p + '-loading-text';
        txt.textContent = t('common.loading', 'Carregando...');
        box.appendChild(bar);
        box.appendChild(txt);
        layer.body.appendChild(box);
    }

    /** Busca a URL da camada pelo ozi-load (GET, sem a barra global) e põe o resultado no corpo. */
    function fetchInto(layer) {
        var load = window.OZI && window.OZI.modules && window.OZI.modules.load;
        layer.state = 'loading';
        layer.body.innerHTML = '';
        setFooter(layer, null);
        layer.body.setAttribute('aria-busy', 'true');
        if (!load || typeof load.send !== 'function') {
            devWarn('layer:no-load', { 'pt-BR': 'conteúdo por URL sem o ozi-load carregado (o motor das camadas depende dele)', en: 'content by URL without ozi-load loaded (the layer engine depends on it)', es: 'contenido por URL sin ozi-load cargado (el motor de las capas depende de él)' }, 'layer');
            fail(layer, { reason: 'network', status: 0 });
            return;
        }
        var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
        layer.abort = ctrl;
        var timer = setTimeout(function () { if (layer.abort === ctrl && layer.state === 'loading') showLoading(layer); }, LOADING_DELAY);
        var settle = function (r) {
            clearTimeout(timer);
            if (layer.abort !== ctrl) return;   // fechou (o close zera o abort), ou outro pedido (Tentar de novo) assumiu
            layer.abort = null;
            if (r.canceled) return;
            layer.body.removeAttribute('aria-busy');
            if (r.ok) fill(layer, r); else fail(layer, r);
        };
        load.send({ url: layer.url, modeMethod: 'GET', progress: false, signal: ctrl ? ctrl.signal : null }, null, layer.el)
            .then(function (r) { settle(r || { ok: false, reason: 'network', status: 0 }); },
                  function (e) { settle({ ok: false, reason: 'network', status: 0, error: e }); });
    }

    function fill(layer, r) {
        // resposta JSON: o ozi-load já rodou as `actions`; o corpo fica vazio (conteúdo vindo de JSON: em observação)
        var html = !r.isJson && typeof r.html === 'string' ? r.html : '';
        var tpl = document.createElement('template');
        tpl.innerHTML = html;   // <script> entra inerte: não roda (autor, 16/12)
        var scripts = Array.prototype.filter.call(tpl.content.querySelectorAll('script'), function (s) {
            return EXEC_SCRIPT.test(String(s.getAttribute('type') || '').trim());
        });
        if (scripts.length) {
            devWarn('layer:script:' + layer.url, {
                'pt-BR': layer.prefix + ': a resposta de "' + layer.url + '" traz <script>, que não roda (como no ozi-load). Ponha o JS na página: num hook OZI.hooks.afterRender.register(id, fn(root)) ou ouvindo o ozi:load-done da camada.',
                en:      layer.prefix + ': the response of "' + layer.url + '" has a <script>, which does not run (as in ozi-load). Put the JS in the page: in an OZI.hooks.afterRender.register(id, fn(root)) hook or listening to the layer\'s ozi:load-done.',
                es:      layer.prefix + ': la respuesta de "' + layer.url + '" trae <script>, que no se ejecuta (como en ozi-load). Ponga el JS en la página: en un hook OZI.hooks.afterRender.register(id, fn(root)) o escuchando el ozi:load-done de la capa.'
            }, 'layer');
        }
        var frag = tpl.content;
        var footer = splitFooter(frag);
        layer.body.innerHTML = '';
        layer.body.appendChild(frag);
        setFooter(layer, footer);
        layer.state = 'ready';
        runAfterRender(layer.el);   // os plugins do conteúdo montam (os já montados ficam)
        refocus(layer);
    }

    function fail(layer, r) {
        var p = layer.prefix, status = Number(r.status) || 0;
        var reason = r.reason || (status ? 'http' : 'network');
        layer.state = 'error';
        layer.body.innerHTML = '';
        var d = detailOf(layer, layer.openSource);
        d.reason = reason; d.status = status; d.url = layer.url;
        // cancelável: quem cancela mostra o próprio erro (a camada fica aberta, com o corpo vazio)
        if (!layer.emit('error', layer.el, d)) return;

        var session = status === 401 || status === 419;
        var box = document.createElement('div');
        box.className = p + '-error';
        box.setAttribute('data-ozi-alert', 'danger');
        box.setAttribute('role', 'alert');
        var title = document.createElement('p');
        title.className = 'ozi-alert-title ' + p + '-error-title';
        title.textContent = session ? t('layer.sessionExpired', 'Sua sessão expirou.') : t('load.network', 'Não foi possível carregar.');
        box.appendChild(title);
        if (!session) {
            var hint = document.createElement('p');
            hint.className = p + '-error-detail';
            hint.textContent = reason === 'timeout' ? t('load.timeout', 'O servidor demorou demais para responder.')
                : reason === 'http' ? t('load.status', 'Status {status}').split('{status}').join(String(status))
                : reason === 'parse' ? t('load.invalidJson', 'Resposta JSON inválida.')
                : t('load.networkHint', 'Verifique sua conexão.');
            box.appendChild(hint);
        }
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = p + '-retry';
        btn.textContent = session ? t('layer.reloadPage', 'Recarregar a página') : t('layer.retry', 'Tentar de novo');
        btn.addEventListener('click', function () {
            if (session) window.location.reload();
            else fetchInto(layer);
        });
        box.appendChild(btn);
        layer.body.appendChild(box);
        runAfterRender(box);   // o ozi-alert, se carregado, dá o visual (o role escrito aqui vale)
        refocus(layer, btn);
    }


    // ---------------------------------------------
    // [4] ESC, FUNDO E O cancel DO <dialog>
    // ---------------------------------------------

    /**
     * [K2 camada 4] A janela de 500 ms: o clique de ponteiro que chega logo depois de abrir num controle (o fundo, o X
     * ou outro botão de fechar, os botões do diálogo pronto) é o 2º clique de um clique duplo no gatilho, não uma
     * decisão. Teclado e el.click() têm detail 0 e passam.
     */
    function tooSoon(layer, e) {
        if (!(e.detail > 0) || Date.now() - (layer.shownAt || 0) >= GUARD_MS) return false;
        var t = e.target;
        if (t === layer.el) return true;   // o fundo
        if (!t || !t.closest) return false;
        if (layer.closeAttr && t.closest('[' + layer.closeAttr + ']')) return true;
        return (layer.source === 'confirm' || layer.source === 'alert') && !!t.closest('button');
    }

    function bindLayer(layer) {
        // [K2 camada 4] na captura da própria camada: nem o ouvinte do botão nem o do document recebem o clique
        layer.el.addEventListener('click', function (e) {
            if (!tooSoon(layer, e)) return;
            e.preventDefault();
            e.stopImmediatePropagation();
        }, true);
        // o clique no fundo é o clique no próprio <dialog> (o painel cobre o conteúdo); só se começou fora também
        var downOutside = false;
        layer.el.addEventListener('pointerdown', function (e) { downOutside = e.target === layer.el; });
        layer.el.addEventListener('click', function (e) {
            if (e.target !== layer.el || !downOutside || !layer.backdrop) return;
            if (top() === layer && !layer.isStatic) close(layer, 'user');
        });
        // pedido de fechar que não passou pelo keydown (botão voltar do Android, CloseWatcher): o motor decide
        layer.el.addEventListener('cancel', function (e) {
            e.preventDefault();
            if (top() === layer && (!layer.isStatic || layer.escStatic)) close(layer, 'user');
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || e.defaultPrevented) return;   // quem está dentro (lista do select) fecha antes
        var layer = top();
        if (!layer) return;
        // sem fundo no topo (camada 3, autor): só com o foco dentro de uma camada, e fecha a que tem o foco;
        // com o foco na página, o Esc é da página
        if (!layer.backdrop) {
            layer = document.activeElement ? layerOf(document.activeElement) : null;
            if (!layer) return;
        }
        e.preventDefault();   // sem o cancel nativo: o motor decide qual fecha
        if (!layer.isStatic || layer.escStatic) close(layer, 'user');   // [K2] o diálogo pronto: static não segura o Esc
    });


    // ---------------------------------------------
    // [5] CASCA — o que o modal e o sidebar têm em comum: o gatilho, o conteúdo, o fechar de dentro, a API
    // ---------------------------------------------

    /** Avisos de desenvolvimento pelo core (uma vez por chave). */
    function devWarn(key, text, tag) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') return h._devWarn(key, text, tag);
        return false;
    }

    /**
     * Conteúdo de um `#template`: { content, footer } (o <footer> de 1º nível do template vai para o rodapé).
     * null se não há <template> com esse id.
     */
    function fromTemplate(ref) {
        var id = String(ref || '').replace(/^#/, '');
        var tpl = id ? document.getElementById(id) : null;
        if (!tpl || tpl.tagName !== 'TEMPLATE') return null;
        var frag = tpl.content.cloneNode(true);
        return { content: frag, footer: splitFooter(frag) };
    }

    // wire:* que só marca o HTML ou funciona fora do componente
    var WIRE_OK = /^wire:(ignore|key|navigate|current|cloak|replace)\b/;

    /** O 1º atributo do Livewire que não vai funcionar no conteúdo copiado para o <body>, ou ''. */
    function deadWire(parts) {
        for (var p = 0; p < parts.length; p++) {
            var list = parts[p] ? parts[p].querySelectorAll('*') : [];
            for (var i = 0; i < list.length; i++) {
                if (list[i].closest('[wire\\:id]')) continue;   // componente Livewire inteiro lá dentro: o Livewire monta a cópia
                for (var j = 0; j < list[i].attributes.length; j++) {
                    var n = list[i].attributes[j].name;
                    if (n.indexOf('wire:') === 0 && !WIRE_OK.test(n)) return n;
                }
            }
        }
        return '';
    }

    /**
     * shell(spec) → a API pública de um tipo de camada.
     * spec = { ns: 'modal', options(conf) → { backdrop, classes[], style{}, frames },
     *         emit(kind: 'open'|'close'|'closed'|'error', el, detail) → boolean } — o componente emite os próprios eventos
     *         ('close' e 'error' são canceláveis),
     *         toggle: true → o mesmo botão abre e fecha, com aria-expanded/aria-controls (camada 3: o sidebar) }
     */
    function shell(spec) {
        var ns = spec.ns, prefix = 'ozi-' + ns;
        var ATTR = 'data-ozi-' + ns, CLOSE = ATTR + '-close';

        function confOf(trigger) {
            var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
            return (a && typeof a.config === 'function' && a.config(trigger, ns, true)) || { values: {}, origin: {} };
        }

        /** [B13] { parte: classes } escritas num elemento (o botão ou o <template>), por cima de `base`; null sem nenhuma. */
        function partsOf(el, base) {
            var out = null;
            PARTS.forEach(function (part) {
                var v = spec.partAttr ? String(el.getAttribute(spec.partAttr(part)) || '').trim() : '';
                v = v || (base && base[part]) || '';
                if (v) (out = out || {})[part] = v;
            });
            return out;
        }

        /** [B13] As opções escritas no <template>: só as que ele tem de verdade. */
        function templateConf(ref) {
            var tpl = document.getElementById(String(ref || '').replace(/^#/, '')), out = {};
            var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
            if (!tpl || tpl.tagName !== 'TEMPLATE' || !a || typeof a.config !== 'function') return out;
            var c = a.config(tpl, ns, true);
            if (c) Object.keys(c.values).forEach(function (k) { if (c.origin[k] === 'attribute') out[k] = c.values[k]; });
            var parts = partsOf(tpl);
            if (parts) out.parts = parts;
            // nasceu aberta sem gatilho: com um id fixo, o botão do mesmo <template> acha a camada (não abre outra)
            if (tpl.hasAttribute(ATTR + '-open') && !out.id) out.id = tpl.id + '-' + ns;
            return out;
        }

        /** o = { template, element (+ footer), adopt, title, icon, id, keep, static, …opções do tipo, trigger;
         *       [K2] kind (o `content` dos eventos), role, labelledBy, describedBy } */
        // camada 3: o botão do tipo com toggle diz se a camada dele está aberta
        function mark(layer, trigger) {
            if (!layer || !spec.toggle || !trigger || trigger.nodeType !== 1 || !trigger.hasAttribute(ATTR)) return layer;
            if (layer.ariaTrigger && layer.ariaTrigger !== trigger) layer.ariaTrigger.setAttribute('aria-expanded', 'false');
            layer.ariaTrigger = trigger;
            trigger.setAttribute('aria-expanded', 'true');
            trigger.setAttribute('aria-controls', layer.id);
            return layer;
        }

        function markAll(root) {
            if (!spec.toggle || !root || !root.querySelectorAll) return;
            var list = Array.prototype.slice.call(root.querySelectorAll('[' + ATTR + ']'));
            if (root.nodeType === 1 && root.hasAttribute(ATTR)) list.push(root);
            list.forEach(function (b) { if (!b.hasAttribute('aria-expanded')) b.setAttribute('aria-expanded', 'false'); });
        }

        /** A camada aberta deste botão: a de mesmo -id, ou a que ele abriu. */
        function openOf(o) {
            for (var i = 0; i < _stack.length; i++) {
                var l = _stack[i];
                if (l.prefix === prefix && (o.id ? l.id === o.id : l.trigger === o.trigger)) return l;
            }
            return null;
        }

        function openWith(o, source) {
            return mark(openRaw(o, source), o && o.trigger);
        }

        function openRaw(o, source) {
            o = o || {};
            if (o.template && !o.trigger) {   // pela API: o que ela não disse vem do <template> (no clique, o fromTrigger já juntou)
                var said = o, base = templateConf(o.template);
                o = {};
                Object.keys(base).forEach(function (k) { o[k] = base[k]; });
                Object.keys(said).forEach(function (k) { if (said[k] !== undefined) o[k] = said[k]; });
            }
            if (keptOf(o.id)) return open({ id: o.id, trigger: o.trigger, openSource: source });
            // sem -id, o mesmo botão não abre uma 2ª camada enquanto a dele está aberta (clique duplo = um pedido)
            if (!o.id && o.trigger) {
                for (var i = 0; i < _stack.length; i++) if (_stack[i].prefix === prefix && _stack[i].trigger === o.trigger) return _stack[i];
            }
            var c = null;
            if (o.adopt && o.adopt.nodeType === 1) c = { content: null, footer: null };   // camada 5: já desenhada
            else if (o.element && o.element.nodeType === 1) c = { content: o.element, footer: o.footer && o.footer.nodeType ? o.footer : null };
            else if (o.template) c = fromTemplate(o.template);
            else if (o.url) c = { content: null, footer: null };   // camada 2: o conteúdo chega pelo ozi-load
            if (!c) {
                devWarn(ns + ':template:' + (o.template || ''), { 'pt-BR': prefix + ': não achei o <template> "' + (o.template || '') + '"', en: prefix + ': <template> "' + (o.template || '') + '" not found', es: prefix + ': no encontré el <template> "' + (o.template || '') + '"' }, ns);
                return null;
            }
            var dead = o.template ? deadWire([c.content, c.footer]) : '';
            if (dead) {
                var call = '$this->ozi' + ns.charAt(0).toUpperCase() + ns.slice(1) + "('componente')";
                devWarn(ns + ':wire:' + o.template, {
                    'pt-BR': prefix + ': ' + dead + ' dentro do <template> "' + o.template + '" não chega ao servidor: o conteúdo é copiado para fora do componente Livewire. Abra um componente com ' + call + '.',
                    en:      prefix + ': ' + dead + ' inside <template> "' + o.template + '" does not reach the server: the content is copied outside the Livewire component. Open a component with ' + call + '.',
                    es:      prefix + ': ' + dead + ' dentro del <template> "' + o.template + '" no llega al servidor: el contenido se copia fuera del componente Livewire. Abra un componente con ' + call + '.'
                }, ns);
            }
            var opt = spec.options(o);
            return open({
                prefix: prefix, id: o.id || null, title: o.title, icon: o.icon, keep: !!o.keep, 'static': !!o['static'],
                backdrop: opt.backdrop, classes: opt.classes, style: opt.style, frames: opt.frames,
                content: c.content, footer: c.footer, parts: o.parts || null, closeAttr: CLOSE, emit: spec.emit, adopt: o.adopt || null,
                role: o.role || null, labelledBy: o.labelledBy || null, describedBy: o.describedBy || null, escStatic: !!o.escStatic,
                source: o.kind || (o.adopt ? 'server' : (o.element ? 'element' : (o.url && !o.template ? 'url' : 'template'))),
                url: o.adopt || o.element || o.template ? null : (o.url ? String(o.url) : null),
                trigger: o.trigger, openSource: source
            });
        }

        function fromTrigger(trigger) {
            var conf = confOf(trigger);
            var ref = String(trigger.getAttribute(ATTR) || '').trim();
            var o = {};
            Object.keys(conf.values).forEach(function (k) { o[k] = conf.values[k]; });
            if (ref.charAt(0) === '#') {
                o.template = ref;
                // [B13] botão → <template> → site/padrão
                var base = templateConf(ref);
                Object.keys(base).forEach(function (k) { if (conf.origin[k] !== 'attribute') o[k] = base[k]; });
            } else if (ref) o.url = ref;
            o.parts = partsOf(trigger, o.parts);
            o.trigger = trigger;
            return o;
        }

        // um listener no document: o gatilho e o fechar que chegam depois já funcionam, sem montar nada
        document.addEventListener('click', function (e) {
            var t = e.target && e.target.closest ? e.target : null;
            if (!t) return;
            var x = t.closest('[' + CLOSE + ']');
            if (x) {
                var layer = layerOf(x);
                if (layer && layer.prefix === prefix) { e.preventDefault(); close(layer, 'user'); }
                return;
            }
            var trig = t.closest('[' + ATTR + ']');
            if (!trig || trig.disabled || trig.getAttribute('aria-disabled') === 'true') return;
            e.preventDefault();
            var o = fromTrigger(trig);
            // camada 3: o mesmo botão fecha a camada dele (não no 2º clique de um clique duplo nem durante a abertura)
            var aberta = spec.toggle ? openOf(o) : null;
            if (aberta) {
                if (!aberta.opening && !aberta.closing && !(e.detail > 1)) close(aberta, 'user');
                return;
            }
            openWith(o, 'user');
        });

        // [B13] <template … -open>: abre uma vez, na chegada (página, ozi-load, Livewire). Tirar o atributo não fecha; se
        // ele sair e voltar, abre de novo.
        var _born = [];
        function openBorn() {
            var on = function (t) { return !!confOf(t).values.open; };
            _born = _born.filter(function (t) { return t.isConnected && on(t); });
            Array.prototype.forEach.call(document.querySelectorAll('template[' + ATTR + '-open]'), function (t) {
                if (_born.indexOf(t) > -1 || !on(t)) return;
                _born.push(t);
                openWith({ template: '#' + t.id }, 'api');
            });
        }
        if (window.OZI && typeof window.OZI.ready === 'function') {
            window.OZI.ready(function () {
                var h = window.OZI.hooks;
                if (h && h.afterRender && typeof h.afterRender.register === 'function') h.afterRender.register('layer:' + ns + ':open', openBorn);
                openBorn();
            });
        }

        if (spec.toggle) {
            var boot = function () {
                markAll(document);
                var hooks = window.OZI && window.OZI.hooks;
                if (hooks && hooks.afterRender && typeof hooks.afterRender.register === 'function') {
                    hooks.afterRender.register('layer:' + ns + ':expanded', markAll);
                }
            };
            if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
            else boot();
        }

        function inspect(el) {
            var layer = el ? layerOf(el) : top();
            return layer ? { id: layer.id, kept: layer.keep, backdrop: layer.backdrop, 'static': layer.isStatic, content: layer.source } : null;
        }

        return {
            open:    function (o) { var l = openWith(o, 'api'); return l ? l.el : null; },
            close:   function (id) {
                var l = id ? get(id) : null;
                if (!id) { for (var i = _stack.length - 1; i >= 0; i--) if (_stack[i].prefix === prefix) { l = _stack[i]; break; } }
                return l && l.prefix === prefix ? close(l, 'api') : false;
            },
            // destroy(id) descarta a oculta (keep); com elemento (OZI.destroy(root)) não faz nada: a camada se cuida
            destroy: function (id) { var k = typeof id === 'string' ? keptOf(id) : null; return k && k.prefix === prefix ? destroy(id) : false; },
            inspect: inspect
        };
    }


    // ---------------------------------------------
    // [6] API — OZI.modules.layer (interna: o contrato público é o do modal e do sidebar)
    // ---------------------------------------------

    var api = {
        open:    open,
        close:   close,
        destroy: function (id) { return typeof id === 'string' ? destroy(id) : false; },
        get:     get,
        top:     top,
        of:      layerOf,
        stack:   function () { return _stack.slice(); },
        shell:   shell
    };

    Object.defineProperty(window, 'OziLayer', { value: api, enumerable: false, configurable: true });

    function _expose() {
        if (window.OZI && window.OZI.modules) window.OZI.modules.layer = api;
    }
    if (window.OZI && window.OZI.modules) _expose();
    else document.addEventListener('DOMContentLoaded', _expose);

})(window, document);
