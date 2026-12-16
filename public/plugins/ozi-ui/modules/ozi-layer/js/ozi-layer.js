/**
 * ------------------------------------------
 * ozi-layer
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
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
 * Dependências: ozi.js (OZI.helpers, OZI.hooks, OZI.lang, OZI.destroy). Expõe: OZI.modules.layer.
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
        "value": null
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
        syncScrollLock();
        focusTarget(layer).focus({ preventScroll: true });
        animate(layer, true, function () {});
        layer.emit('open', layer.el, detailOf(layer, layer.openSource));
    }

    /**
     * open(o): abre uma camada nova (ou a oculta de mesmo id, com keep). Devolve a camada.
     * o = build(o) + { source: 'template'|'url'|'element', keep, static, trigger, frames, emit(kind, el, detail) }
     */
    function open(o) {
        if (o.id && _kept[o.id]) {
            var k = _kept[o.id];
            delete _kept[o.id];
            k.trigger = o.trigger || document.activeElement;
            k.openSource = o.openSource;
            show(k);
            return k;
        }
        if (o.id) {
            for (var i = 0; i < _stack.length; i++) if (_stack[i].id === o.id) return _stack[i];   // já aberta
        }
        var b = build(o);
        var layer = {
            id: o.id || (o.prefix + '-' + (++_seq)), prefix: o.prefix, el: b.el, panel: b.panel, body: b.body,
            backdrop: !!o.backdrop, keep: !!o.keep, isStatic: !!o.static, source: o.source || 'element',
            trigger: o.trigger || document.activeElement, frames: o.frames, emit: o.emit, openSource: o.openSource
        };
        b.el.setAttribute('id', layer.id);
        bindLayer(layer);
        document.body.appendChild(b.el);
        // os plugins de dentro (select, editor…) montam como em qualquer conteúdo novo
        var hooks = window.OZI && window.OZI.hooks;
        if (hooks && hooks.afterRender && typeof hooks.afterRender.run === 'function') hooks.afterRender.run(b.el, { source: 'layer' });
        show(layer);
        return layer;
    }

    function close(layer, source) {
        if (typeof layer === 'string') layer = get(layer);
        if (!layer || layer.closing || _stack.indexOf(layer) === -1) return false;
        if (!layer.emit('close', layer.el, detailOf(layer, source))) return false;
        layer.closing = true;
        animate(layer, false, function () {
            layer.closing = false;
            var hadFocus = layer.el.contains(document.activeElement);
            if (layer.backdrop) { if (layer.el.open) layer.el.close(); }
            else if (layer.el.matches(':popover-open')) layer.el.hidePopover();
            _stack.splice(_stack.indexOf(layer), 1);
            syncScrollLock();
            // antes de sair do DOM, para chegar ao document
            layer.emit('closed', layer.el, detailOf(layer, source));
            if (layer.keep) _kept[layer.id] = layer;
            else discard(layer);
            var back = layer.trigger;
            if (hadFocus || !document.activeElement || document.activeElement === document.body) {
                if (back && back.isConnected && typeof back.focus === 'function') back.focus({ preventScroll: true });
            }
        });
        return true;
    }

    function discard(layer) {
        if (window.OZI && typeof window.OZI.destroy === 'function') window.OZI.destroy(layer.el);
        if (layer.el.parentNode) layer.el.parentNode.removeChild(layer.el);
    }

    /** Descarta uma camada oculta (keep): desmonta o que há dentro e tira do DOM. */
    function destroy(id) {
        var k = _kept[id];
        if (!k) return false;
        delete _kept[id];
        discard(k);
        return true;
    }

    function get(id) {
        for (var i = _stack.length - 1; i >= 0; i--) if (_stack[i].id === id) return _stack[i];
        return _kept[id] || null;
    }


    // ---------------------------------------------
    // [4] ESC, FUNDO E O cancel DO <dialog>
    // ---------------------------------------------

    function bindLayer(layer) {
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
            if (top() === layer && !layer.isStatic) close(layer, 'user');
        });
    }

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape' || e.defaultPrevented) return;   // quem está dentro (lista do select) fecha antes
        var layer = top();
        if (!layer) return;
        e.preventDefault();   // sem o cancel nativo: a do topo, e só ela, decide
        if (!layer.isStatic) close(layer, 'user');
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
        var frag = tpl.content.cloneNode(true), footer = null;
        for (var n = frag.firstElementChild; n; n = n.nextElementSibling) {
            if (n.tagName === 'FOOTER') { footer = document.createDocumentFragment(); while (n.firstChild) footer.appendChild(n.firstChild); frag.removeChild(n); break; }
        }
        return { content: frag, footer: footer };
    }

    /**
     * shell(spec) → a API pública de um tipo de camada.
     * spec = { ns: 'modal', options(conf) → { backdrop, classes[], style{}, frames },
     *         emit(kind: 'open'|'close'|'closed', el, detail) → boolean } — o componente emite os próprios eventos
     */
    function shell(spec) {
        var ns = spec.ns, prefix = 'ozi-' + ns;
        var ATTR = 'data-ozi-' + ns, CLOSE = ATTR + '-close';

        function confOf(trigger) {
            var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
            return (a && typeof a.config === 'function' && a.config(trigger, ns)) || {};
        }

        /** o = { template, element, title, icon, id, keep, static, …opções do tipo, trigger } */
        function openWith(o, source) {
            o = o || {};
            if (o.id && _kept[o.id]) return open({ id: o.id, trigger: o.trigger, openSource: source });
            var c = null;
            if (o.element && o.element.nodeType === 1) c = { content: o.element, footer: null };
            else if (o.template) c = fromTemplate(o.template);
            else if (o.url) {
                devWarn(ns + ':url', { 'pt-BR': prefix + ': conteúdo por URL chega na camada 2 do K1 (por enquanto, só #template)', en: prefix + ': content by URL arrives in K1 layer 2 (for now, #template only)', es: prefix + ': contenido por URL llega en la capa 2 del K1 (por ahora, solo #template)' }, ns);
                return null;
            }
            if (!c) {
                devWarn(ns + ':template:' + (o.template || ''), { 'pt-BR': prefix + ': não achei o <template> "' + (o.template || '') + '"', en: prefix + ': <template> "' + (o.template || '') + '" not found', es: prefix + ': no encontré el <template> "' + (o.template || '') + '"' }, ns);
                return null;
            }
            var opt = spec.options(o);
            return open({
                prefix: prefix, id: o.id || null, title: o.title, icon: o.icon, keep: !!o.keep, 'static': !!o['static'],
                backdrop: opt.backdrop, classes: opt.classes, style: opt.style, frames: opt.frames,
                content: c.content, footer: c.footer, closeAttr: CLOSE, emit: spec.emit,
                source: o.element ? 'element' : 'template', trigger: o.trigger, openSource: source
            });
        }

        function fromTrigger(trigger) {
            var conf = confOf(trigger);
            var ref = String(trigger.getAttribute(ATTR) || '').trim();
            var o = {};
            Object.keys(conf).forEach(function (k) { o[k] = conf[k]; });
            if (ref.charAt(0) === '#') o.template = ref; else if (ref) o.url = ref;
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
            openWith(fromTrigger(trig), 'user');
        });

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
            destroy: function (id) { return typeof id === 'string' && _kept[id] && _kept[id].prefix === prefix ? destroy(id) : false; },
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
