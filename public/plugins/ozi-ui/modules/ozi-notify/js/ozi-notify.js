/**
 * ------------------------------------------
 * ozi-notify
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-19) — K3, camada 1: avisos que aparecem e somem (os 8 pontos decididos com o autor, ozi-notify.md §7).
 *   Promove o `toast` do ozi-actions a módulo com API própria. Módulo: não tem atributo; o app chama.
 *   - API (pontos 1 e 2): OZI.modules.notify(msg, opções) (tipo info) + .success/.error/.warning/.info e .clear().
 *     Tipo oficial `error`, `danger` aceito como sinônimo. Opções: type, title, duration (5000 ms; 0 = fica),
 *     closable, icon (classe do ícone; false tira), position, html (só a ação do servidor). Desconhecida → devWarn.
 *     Devolve { id, el, close(), closed } (closed: Promise de quando o aviso sai da tela).
 *   - Top layer (ponto 3): um contêiner `popover="manual"` por posição. Com modal (ou sidebar com fundo) aberto pelo
 *     motor ozi-layer, o contêiner vai para DENTRO da camada do topo: fora dela o showModal() deixa tudo inerte (o
 *     aviso apareceria, mas sem clique e sem leitor de tela; prova no Edge, 18/12). Volta quando a camada começa a
 *     fechar. Sem z-index.
 *   - Pilha (ponto 4): o mais novo junto da borda; 5 visíveis por contêiner (oziConf modules.notify.max); o resto na
 *     fila, com o tempo só a partir de quando aparece; o `error` não espera (sai o mais antigo com tempo correndo;
 *     sem nenhum, ele vai para a frente da fila).
 *   - Posição (ponto 5): top|bottom × start|center|end, padrão top-end; abaixo de 576 px, largura toda (CSS).
 *   - Acessibilidade (ponto 6): role status (alert no error), aria-atomic; o texto entra no quadro seguinte ao aviso
 *     (região viva que já existe); nunca rouba o foco; mouse ou foco no contêiner pausa todos os avisos dele, aba
 *     escondida pausa tudo, e o tempo continua de onde parou; X com o common.close; Esc só com o foco no aviso.
 *   - Sem repetir (ponto 7): mesmo tipo + título + texto + posição, na tela ou na fila, não abre outro: o da tela
 *     recomeça o tempo e pulsa; não é anunciado de novo. modules.notify.duplicates: true libera.
 *   - Visual (ponto 8): as cores do ozi-alert (K4) pelos tokens --ozi-notify-*; barra de tempo. Ver o CSS.
 * 3.0 (2026-12-23) — K3, camada 3: o aviso saindo de cena (foco ainda no X que o fechou) não segura mais o Esc, que
 *   vai para o modal de baixo (achado do roteiro com teclado de verdade, demo-notify.mjs). E a página que troca o
 *   <body> com o contêiner dentro (wire:navigate, Turbo) leva os avisos junto: antes, o próximo aviso recolocava o
 *   contêiner antigo e o aviso da página anterior voltava (achado do anel2-notify.mjs).
 *
 * Dependências: ozi.js (OZI.helpers._devWarn, OZI.lang). Usa o ozi-layer se estiver carregado (pela API pública
 * e pelos eventos do modal e do sidebar), sem depender dele. Expõe: OZI.modules.notify.
 */

(function (window, document) {
    'use strict';

    if (Object.prototype.hasOwnProperty.call(window, 'OziNotify')) return;

    // >>> manifest:runtime — fatia de execução de modules/ozi-notify/ozi-notify.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-notify",
        "namespace": "notify",
        "attributes": [],
        "events": [],
        "api": ["notify", "success", "error", "warning", "info", "clear"],
        "slots": [],
        "value": null,
        "internal": ["data-ozi-notify-position"]
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    var TYPES     = { info: 1, success: 1, warning: 1, error: 1 };
    var ALIASES   = { danger: 'error' };
    var OPTS      = { type: 1, title: 1, duration: 1, closable: 1, icon: 1, position: 1, html: 1 };
    var POSITIONS = { 'top-start': 1, 'top-center': 1, 'top-end': 1, 'bottom-start': 1, 'bottom-center': 1, 'bottom-end': 1 };
    var DEFAULTS  = { duration: 5000, position: 'top-end', max: 5, duplicates: false };

    // ícones do MDI (pictogrammers.com/library/mdi): os mesmos do diálogo pronto do K2, um por tipo
    var ICON_PATHS = {
        info:    'M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z',
        success: 'M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z',
        warning: 'M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16',
        error:   'M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z'
    };
    var CLOSE_SVG = '<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" focusable="false">' +
        '<path fill="currentColor" d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z"/></svg>';

    var _seq    = 0;
    var _boxes  = {};   // posição → contêiner { el, shown: [], queue: [], hover, focus, back }
    var _hidden = false; // aba em segundo plano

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

    function devWarn(key, text) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') h._devWarn('notify:' + key, text, 'notify');
    }

    // oziConf({ modules: { notify: { … } } }) → OZI.conf.pluginConf.notify (#41 B27)
    function conf(key) {
        var pc = (window.OZI && window.OZI.conf && window.OZI.conf.pluginConf && window.OZI.conf.pluginConf.notify) || {};
        var v = pc[key];
        switch (key) {
            case 'duration': return typeof v === 'number' && v >= 0 ? v : DEFAULTS.duration;
            case 'max':      return typeof v === 'number' && v >= 1 ? Math.floor(v) : DEFAULTS.max;
            case 'position': return POSITIONS[v] ? v : DEFAULTS.position;
            case 'duplicates': return v === true;
        }
        return DEFAULTS[key];
    }

    function reducedMotion() {
        return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    // a transição de entrada e saída vem do token (como no motor das camadas); com movimento reduzido, nenhuma
    function transitionOf(el) {
        if (reducedMotion()) return 0;
        var raw = String(window.getComputedStyle(el).getPropertyValue('--ozi-notify-transition') || '').trim();
        var m = /^(\d*\.?\d+)\s*(ms|s)?$/.exec(raw);
        if (!m) return 0;
        var n = parseFloat(m[1]);
        return m[2] === 's' ? n * 1000 : n;
    }

    function nextFrame(fn) {
        if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(function () { fn(); });
        else setTimeout(fn, 16);
    }

    // ---------------------------------------------
    // [2] O CONTÊINER (um por posição) E O TOP LAYER
    // ---------------------------------------------

    /**
     * Onde o contêiner mora: dentro da camada com fundo do topo do motor (que não esteja fechando), senão no <body>.
     * Fora de um showModal() tudo fica inerte: o aviso no <body> apareceria, mas sem clique e sem leitor de tela.
     */
    function hostEl() {
        var layers = window.OZI && window.OZI.modules && window.OZI.modules.layer;
        var stack = layers && typeof layers.stack === 'function' ? layers.stack() : [];
        for (var i = stack.length - 1; i >= 0; i--) {
            var l = stack[i];
            if (l && l.backdrop && !l.closing && l.el && l.el.isConnected && l.el.open) return l.el;
        }
        return document.body;
    }

    function isOpen(el) {
        try { return el.matches(':popover-open'); } catch (e) { return false; }
    }

    function showBox(el) {
        if (typeof el.showPopover !== 'function') return;   // sem Popover API: fica no fluxo, position: fixed
        try { if (!isOpen(el)) el.showPopover(); } catch (e) { /* fora do DOM */ }
    }

    function hideBox(el) {
        if (typeof el.hidePopover !== 'function') return;
        try { if (isOpen(el)) el.hidePopover(); } catch (e) { /* já fechado */ }
    }

    /**
     * A página trocou o <body> com o contêiner dentro (wire:navigate, Turbo, um innerHTML no body): o que estava nele
     * saiu da tela junto com a página. Sem isto, o próximo aviso recolocaria o contêiner antigo e o aviso da página
     * anterior voltaria. Tudo dele (na tela e na fila) termina: o tempo para e o `closed` resolve.
     */
    function orphan(box) {
        return box.placed && !box.el.isConnected;
    }

    function drop(box) {
        box.shown.slice().forEach(function (n) { stopTimer(n); if (n.bar) n.bar.cancel(); finish(n); });
        box.queue.slice().forEach(finish);
        box.shown = [];
        box.queue = [];
        while (box.el.firstChild) box.el.removeChild(box.el.firstChild);
        box.hover = false;
        box.focus = false;
        box.back = null;
        box.placed = false;
        box.el.classList.remove('ozi-notify-stack--paused');
    }

    function boxOf(position) {
        if (_boxes[position]) {
            if (orphan(_boxes[position])) drop(_boxes[position]);
            return _boxes[position];
        }
        var el = document.createElement('div');
        el.className = 'ozi-notify-stack ozi-notify-stack--' + position;
        el.setAttribute('popover', 'manual');
        el.setAttribute('data-ozi-notify-position', position);
        var box = { el: el, position: position, shown: [], queue: [], hover: false, focus: false, back: null, placed: false };
        el.addEventListener('pointerenter', function () { box.hover = true; syncPause(box); });
        el.addEventListener('pointerleave', function () { box.hover = false; syncPause(box); });
        el.addEventListener('focusin', function (e) {
            if (!box.focus && e.relatedTarget && !el.contains(e.relatedTarget)) box.back = e.relatedTarget;
            box.focus = true;
            syncPause(box);
        });
        el.addEventListener('focusout', function (e) {
            if (e.relatedTarget && el.contains(e.relatedTarget)) return;
            box.focus = false;
            syncPause(box);
        });
        // Esc só com o foco no aviso: fecha ele e não chega ao motor (o document do ozi-layer respeita o preventDefault)
        el.addEventListener('keydown', function (e) {
            if (e.key !== 'Escape') return;
            var n = recordOf(e.target);
            // o aviso saindo de cena (foco ainda no X que fechou) não segura o Esc: ele vai para o modal de baixo
            if (!n || n.state !== 'shown') return;
            e.preventDefault();
            e.stopPropagation();
            close(n);
        });
        _boxes[position] = box;
        return box;
    }

    /**
     * Põe cada contêiner com aviso na camada certa e aberto; o vazio sai do top layer. `raise`: reabre para subir ao
     * topo do top layer (uma camada aberta depois dele ficaria por cima). Só quando precisa: fechar um popover com o
     * foco dentro tira o foco dele.
     */
    function place(raise) {
        var host = hostEl();
        Object.keys(_boxes).forEach(function (p) {
            var box = _boxes[p], el = box.el;
            if (orphan(box)) drop(box);
            if (!el.firstChild) { hideBox(el); return; }
            if (el.parentNode !== host) { hideBox(el); host.appendChild(el); }
            else if (raise === true) hideBox(el);
            box.placed = true;
            showBox(el);
        });
    }

    function raise() { place(true); }

    function placeLater() {
        // o -close é emitido antes de a camada marcar `closing` (e pode ser cancelado): decide depois
        Promise.resolve().then(place);
    }

    ['modal', 'sidebar'].forEach(function (ns) {
        document.addEventListener('ozi:' + ns + '-open', raise);
        document.addEventListener('ozi:' + ns + '-close', placeLater);
        // sem animação (movimento reduzido) o -closed vem antes do descarte, no mesmo instante: sai antes dele
        document.addEventListener('ozi:' + ns + '-closed', place);
    });

    // ---------------------------------------------
    // [3] TEMPO E PAUSA
    // ---------------------------------------------

    function paused(box) {
        return _hidden || box.hover || box.focus;
    }

    function startTimer(n) {
        if (!n.duration || n.state !== 'shown' || n.timer) return;
        n.startedAt = Date.now();
        n.timer = setTimeout(function () { n.timer = null; close(n); }, Math.max(0, n.remaining));
        if (n.bar) n.bar.play();
    }

    function stopTimer(n) {
        if (!n.timer) return;
        clearTimeout(n.timer);
        n.timer = null;
        n.remaining -= Date.now() - n.startedAt;
        if (n.bar) n.bar.pause();
    }

    function syncPause(box) {
        var p = paused(box);
        box.el.classList.toggle('ozi-notify-stack--paused', p);
        box.shown.forEach(function (n) { if (p) stopTimer(n); else startTimer(n); });
    }

    function restart(n) {
        if (!n.duration) return;
        if (n.timer) { clearTimeout(n.timer); n.timer = null; }
        n.remaining = n.duration;
        if (n.bar) { n.bar.cancel(); n.bar = progress(n); }
        if (!paused(_boxes[n.position])) startTimer(n);
    }

    function progress(n) {
        var bar = n.el.querySelector('.ozi-notify-progress');
        if (!bar || !n.duration || typeof bar.animate !== 'function') return null;
        var a = bar.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: n.duration, fill: 'forwards' });
        a.pause();
        return a;
    }

    document.addEventListener('visibilitychange', function () {
        _hidden = document.visibilityState === 'hidden';
        Object.keys(_boxes).forEach(function (p) { syncPause(_boxes[p]); });
    });

    // ---------------------------------------------
    // [4] O AVISO
    // ---------------------------------------------

    function build(n) {
        var el = document.createElement('div');
        el.id = n.id;
        el.className = 'ozi-notify ozi-notify--' + n.type;
        el.setAttribute('role', n.type === 'error' ? 'alert' : 'status');
        el.setAttribute('aria-live', n.type === 'error' ? 'assertive' : 'polite');
        el.setAttribute('aria-atomic', 'true');
        if (n.duration) el.classList.add('ozi-notify--timed');

        if (n.icon !== false) {
            var ic;
            if (typeof n.icon === 'string' && n.icon) {
                ic = document.createElement('i');
                ic.className = 'ozi-notify-icon ' + n.icon;
            } else {
                ic = document.createElement('span');
                ic.className = 'ozi-notify-icon';
                ic.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" focusable="false"><path fill="currentColor" d="' + ICON_PATHS[n.type] + '"/></svg>';
            }
            ic.setAttribute('aria-hidden', 'true');
            el.appendChild(ic);
        }

        var body = document.createElement('div');
        body.className = 'ozi-notify-body';
        if (n.title) {
            var title = document.createElement('div');
            title.className = 'ozi-notify-title';
            body.appendChild(title);
        }
        var msg = document.createElement('div');
        msg.className = 'ozi-notify-message';
        body.appendChild(msg);
        el.appendChild(body);

        if (n.closable) {
            var x = document.createElement('button');
            x.type = 'button';
            x.className = 'ozi-notify-close';
            x.setAttribute('aria-label', t('common.close', 'Close'));
            x.innerHTML = CLOSE_SVG;
            x.addEventListener('click', function () { close(n); });
            el.appendChild(x);
        }

        if (n.duration) {
            var bar = document.createElement('div');
            bar.className = 'ozi-notify-progress';
            bar.setAttribute('aria-hidden', 'true');
            el.appendChild(bar);
        }
        return el;
    }

    // o texto entra no quadro seguinte: o leitor de tela anuncia mudança numa região viva que já existe
    function fill(n) {
        if (n.state === 'closed') return;
        var title = n.el.querySelector('.ozi-notify-title');
        if (title) title.textContent = n.title;
        var msg = n.el.querySelector('.ozi-notify-message');
        if (n.html) msg.innerHTML = n.message;   // só a ação `notify` do servidor (K3-g)
        else msg.textContent = n.message;
    }

    function recordOf(node) {
        var el = node && node.closest ? node.closest('.ozi-notify') : null;
        if (!el) return null;
        var box = _boxes[el.parentNode && el.parentNode.getAttribute && el.parentNode.getAttribute('data-ozi-notify-position')];
        if (!box) return null;
        for (var i = 0; i < box.shown.length; i++) if (box.shown[i].el === el) return box.shown[i];
        return null;
    }

    function visibleCount(box) {
        var c = 0;
        box.shown.forEach(function (n) { if (n.state === 'shown') c++; });
        return c;
    }

    function show(n) {
        var box = boxOf(n.position);
        n.state = 'shown';
        n.el = build(n);
        n.api.el = n.el;
        // o mais novo junto da borda: em cima nas top-*, embaixo nas bottom-*
        if (n.position.indexOf('top') === 0) box.el.insertBefore(n.el, box.el.firstChild);
        else box.el.appendChild(n.el);
        box.shown.push(n);
        place();
        var ms = transitionOf(n.el);
        if (ms && typeof n.el.animate === 'function') {
            var dy = n.position.indexOf('top') === 0 ? '-0.5rem' : '0.5rem';
            n.el.animate([{ opacity: 0, transform: 'translateY(' + dy + ')' }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'ease-out' });
        }
        nextFrame(function () { fill(n); });
        n.bar = progress(n);
        if (!paused(box)) startTimer(n);
    }

    function finish(n) {
        n.state = 'closed';
        n.resolve();
    }

    function close(n) {
        if (!n || n.state === 'closing' || n.state === 'closed') return;
        var box = _boxes[n.position];
        if (n.state === 'queued') {
            box.queue.splice(box.queue.indexOf(n), 1);
            finish(n);
            return;
        }
        stopTimer(n);
        n.state = 'closing';
        // quem estava com o foco no aviso não fica no vazio: o X de outro aviso do contêiner ou quem estava antes
        var hadFocus = n.el.contains(document.activeElement);
        var done = function () {
            if (n.state === 'closed') return;   // a página trocou no meio da saída: o drop() já tirou tudo
            if (n.el.parentNode) n.el.parentNode.removeChild(n.el);
            box.shown.splice(box.shown.indexOf(n), 1);
            finish(n);
            if (hadFocus) {
                var other = box.el.querySelector('.ozi-notify-close');
                if (other) other.focus({ preventScroll: true });
                else if (box.back && box.back.isConnected && typeof box.back.focus === 'function') box.back.focus({ preventScroll: true });
            }
            if (!box.el.firstChild) { box.hover = false; box.focus = false; box.el.classList.remove('ozi-notify-stack--paused'); }
            pump(box);
            place();
        };
        n.el.classList.add('ozi-notify--leaving');
        var ms = transitionOf(n.el);
        if (ms && typeof n.el.animate === 'function') {
            var a = n.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
            a.onfinish = done;
            a.oncancel = done;
        } else {
            done();
        }
    }

    // a fila anda: entra o primeiro que estava esperando, se houver lugar
    function pump(box) {
        var max = conf('max');
        while (box.queue.length && visibleCount(box) < max) show(box.queue.shift());
    }

    // ---------------------------------------------
    // [5] A CHAMADA
    // ---------------------------------------------

    function sameAs(n) {
        if (conf('duplicates')) return null;
        var box = _boxes[n.position];
        if (!box) return null;
        var all = box.shown.concat(box.queue);
        for (var i = 0; i < all.length; i++) {
            var o = all[i];
            if (o.state !== 'closing' && o.state !== 'closed' && o.type === n.type && o.title === n.title && o.message === n.message) return o;
        }
        return null;
    }

    function pulse(n) {
        if (reducedMotion() || typeof n.el.animate !== 'function') return;
        n.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.03)' }, { transform: 'scale(1)' }], { duration: 240, easing: 'ease-out' });
    }

    function notify(message, opts) {
        opts = opts && typeof opts === 'object' ? opts : {};
        Object.keys(opts).forEach(function (k) {
            if (OPTS[k]) return;
            devWarn('opt:' + k, {
                'pt-BR': 'OZI.modules.notify(): a opção "' + k + '" não existe e foi ignorada (aceitas: ' + Object.keys(OPTS).join(', ') + ')',
                en:      'OZI.modules.notify(): option "' + k + '" does not exist and was ignored (accepted: ' + Object.keys(OPTS).join(', ') + ')',
                es:      'OZI.modules.notify(): la opción "' + k + '" no existe y fue ignorada (aceptadas: ' + Object.keys(OPTS).join(', ') + ')'
            });
        });

        var type = opts.type == null ? 'info' : String(opts.type);
        if (ALIASES[type]) type = ALIASES[type];
        if (!TYPES[type]) {
            devWarn('type:' + type, {
                'pt-BR': 'OZI.modules.notify(): o tipo "' + type + '" não existe; vale "info" (aceitos: info, success, warning, error, danger)',
                en:      'OZI.modules.notify(): type "' + type + '" does not exist; using "info" (accepted: info, success, warning, error, danger)',
                es:      'OZI.modules.notify(): el tipo "' + type + '" no existe; vale "info" (aceptados: info, success, warning, error, danger)'
            });
            type = 'info';
        }

        var position = conf('position');
        if (opts.position != null) {
            if (POSITIONS[opts.position]) position = opts.position;
            else devWarn('position:' + opts.position, {
                'pt-BR': 'OZI.modules.notify(): a posição "' + opts.position + '" não existe; vale "' + position + '" (aceitas: ' + Object.keys(POSITIONS).join(', ') + ')',
                en:      'OZI.modules.notify(): position "' + opts.position + '" does not exist; using "' + position + '" (accepted: ' + Object.keys(POSITIONS).join(', ') + ')',
                es:      'OZI.modules.notify(): la posición "' + opts.position + '" no existe; vale "' + position + '" (aceptadas: ' + Object.keys(POSITIONS).join(', ') + ')'
            });
        }

        var duration = conf('duration');
        if (opts.duration != null) {
            var d = Number(opts.duration);
            if (isFinite(d) && d >= 0) duration = d;
        }

        var n = {
            id: 'ozi-notify-' + (++_seq),
            type: type,
            title: opts.title != null && opts.title !== '' ? String(opts.title) : '',
            message: message == null ? '' : String(message),
            position: position,
            duration: duration,
            remaining: duration,
            closable: opts.closable !== false,
            icon: opts.icon === false ? false : (typeof opts.icon === 'string' ? opts.icon : null),
            html: opts.html === true,
            state: 'new', el: null, timer: null, startedAt: 0, bar: null
        };

        // sem repetir (ponto 7): devolve o que já existe; o da tela recomeça o tempo e pulsa
        var same = sameAs(n);
        if (same) {
            if (same.state === 'shown') { restart(same); pulse(same); }
            return same.api;
        }

        n.closed = new Promise(function (resolve) { n.resolve = resolve; });
        n.api = { id: n.id, el: null, closed: n.closed, close: function () { close(n); } };

        var box = boxOf(position);
        if (visibleCount(box) < conf('max')) {
            show(n);
        } else if (type === 'error') {
            // o erro não espera (ponto 4): sai o mais antigo com tempo correndo; sem nenhum, ele fura a fila
            var oldest = null;
            for (var i = 0; i < box.shown.length && !oldest; i++) {
                var o = box.shown[i];
                if (o.state === 'shown' && o.duration > 0) oldest = o;
            }
            if (oldest) { close(oldest); show(n); }
            else { n.state = 'queued'; box.queue.unshift(n); }
        } else {
            n.state = 'queued';
            box.queue.push(n);
        }
        return n.api;
    }

    function clear() {
        Object.keys(_boxes).forEach(function (p) {
            var box = _boxes[p];
            box.queue.slice().forEach(close);
            box.shown.slice().forEach(close);
        });
    }

    ['success', 'error', 'warning', 'info'].forEach(function (type) {
        notify[type] = function (message, opts) {
            var o = {};
            if (opts && typeof opts === 'object') Object.keys(opts).forEach(function (k) { o[k] = opts[k]; });
            o.type = type;
            return notify(message, o);
        };
    });
    notify.clear = clear;

    // ---------------------------------------------
    // [6] API — OZI.modules.notify
    // ---------------------------------------------

    Object.defineProperty(window, 'OziNotify', { value: notify, enumerable: false, configurable: true });

    function _expose() {
        if (window.OZI && window.OZI.modules) window.OZI.modules.notify = notify;
    }
    if (window.OZI && window.OZI.modules) _expose();
    else document.addEventListener('DOMContentLoaded', _expose);

})(window, document);
