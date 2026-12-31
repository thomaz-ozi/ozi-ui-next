/**
 *  ------------------------------------------
 *  ozi-theme
 *  ------------------------------------------
 *  Ver: 1.0.0
 *  2026-12-29
 *
 *  3.x (2026-12-29, B19) — 'app' é o padrão. Sem configuração, quem escreve `data-ozi-theme` no <html> continua
 *    mandando (o modo 'app' declarado assume o atributo, como antes). A leitura do fundo passou a ver também o
 *    degradê e a caixa que cobre a tela (o app que pinta o wrapper e não o <body>), e a acompanhar a troca de
 *    <body> do wire:navigate. A cor que aparece vence a classe `dark` do <html>: o Flux põe a classe pelo sistema,
 *    também num layout que só existe em claro.
 *
 *  v1.0.0 — subsistema novo (pacote 2.8.0). Dá vida ao `themeMode` do ozi-conf, que existia
 *    desde a v2 mas nada lia, e acrescenta o modo 'app': o ozi-ui segue o tema DO APP, não o
 *    do sistema operacional. Origem: [OZI-09]/[OZI-10] do SNDESK, app com tema escuro próprio
 *    (`body.dark-mode`) — a lista do select ficava branca no app escuro e o editor escurecia
 *    pelo Windows com o app claro.
 *
 * Responsabilidade:
 *   - Escreve `data-ozi-theme="light|dark"` no <html> conforme o modo. Todo o CSS do ozi-ui
 *     (componentes e themes/*\/dark.css) já reage a esse atributo; nenhum CSS muda de contrato.
 *
 * Modos (oziConf({ themeMode }) ou <html data-ozi-theme-mode="...">; o oziConf vence):
 *   'auto'  — segue o sistema: o CSS (@media prefers-color-scheme) só vale com data-ozi-theme-mode="auto" no <html>.
 *             Quem o escreve no markup não depende do JS; o oziConf() o escreve daqui. Era o padrão da 2.x.
 *   'light' — força claro.   'dark' — força escuro.
 *   'app'   — padrão. Detecta o tema do app, em camadas, da mais explícita para a mais genérica:
 *               1. `data-bs-theme` no <html>/<body> ou na caixa que cobre a tela (Bootstrap 5.3)
 *               2. luminância do fundo que aparece: a caixa mais interna que cobre a tela, senão o <body>,
 *                  senão o <html>. Vale cor e degradê; imagem (url) não dá para ler: declare o themeMode
 *               3. classe `dark` no <html> (convenção do Tailwind): sem cor para ler, com o fundo ainda na
 *                  transição ou com imagem
 *               4. fundo transparente → a tela é o canvas do navegador: branco, salvo
 *                  `color-scheme` escuro no <html> ('light dark' consulta o sistema)
 *             e reavalia quando o app troca de tema (atributos de <html>/<body>, fim de
 *             transição do fundo, `load`, mudança do tema do sistema).
 *
 * Expõe: window.OziTheme (o boot liga em OZI.theme)
 *
 * ⚠️ MutationObserver aqui é exceção consciente à R5 (que veta observer para RE-INIT pós-morph,
 * papel do ozi-hooks): este observa só ATRIBUTOS de poucos nós (<html>, <body> e as caixas que cobrem a
 * tela), com filtro, e só existe no modo 'app'. O `data-ozi-theme` entra no filtro só no <html>, para ver o
 * app escrevendo nele; a escrita daqui é reconhecida pelo valor (_written) e ignorada.
 *
 * NÃO depende de nenhum outro subsistema OZI (o ozi-conf o chama se ele existir).
 */

(function (window, document) {
    'use strict';

    // [1] GUARD singleton
    if (window.OziTheme) return;

    /* ─────────────────────────────────────────────
     * [2] CONSTANTES
     * ───────────────────────────────────────────── */

    var MODES = ['auto', 'light', 'dark', 'app'];

    // atributos que o app usa para trocar de tema (ver camadas no cabeçalho)
    var WATCHED_ATTRS = ['class', 'style', 'data-bs-theme', 'data-theme', 'data-ozi-theme-mode'];

    // luminância relativa (WCAG) abaixo disto = fundo escuro. 0.18 ≈ cinza médio
    // perceptual (L* 50): #1f2937 dá 0.02, #f3f4f6 dá 0.90 — sobra margem dos dois lados.
    var DARK_LUMINANCE = 0.18;

    // "cobre a tela": o menu ao lado do conteúdo e um cartão no meio não contam
    var COVER_WIDTH = 0.9, COVER_HEIGHT = 0.8, COVER_DEPTH = 5, COVER_SIBLINGS = 30;

    var COLOR_IN_GRADIENT = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^()]*\)/gi;

    /* ─────────────────────────────────────────────
     * [3] ESTADO
     * ───────────────────────────────────────────── */

    var root = document.documentElement;

    var _mode     = 'auto';
    var _implicit = false;   // 'app' por ser o padrão, sem ninguém pedir: a escolha do app no <html> vence
    var _written  = null;    // último valor escrito aqui
    var _surface  = [];      // <html>, <body> e as caixas que cobrem a tela, de fora para dentro
    var _owned    = false;   // o data-ozi-theme atual foi escrito por este arquivo
    var _hostMode = null;    // o data-ozi-theme-mode do host, guardado enquanto o 'auto' escreve o dele
    var _marked   = false;
    var _hostAttr = null;    // valor que o host tinha antes de assumirmos (restaurado no 'auto')
    var _observer = null;
    var _mql      = null;
    var _canvas   = null;

    /* ─────────────────────────────────────────────
     * [4] LEITURA DE COR
     * ───────────────────────────────────────────── */

    // → [r, g, b, a] (0–255, alpha 0–1) ou null
    function _parseColor(value) {
        if (!value) return null;
        var m = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:\s*[,/]\s*([\d.]+)(%?))?\s*\)$/i.exec(value.trim());
        if (m) {
            var a = m[4] === undefined ? 1 : parseFloat(m[4]) / (m[5] ? 100 : 1);
            return [+m[1], +m[2], +m[3], a];
        }
        // oklch()/color()/lab() — o computed style de cores modernas (Tailwind 4 usa oklch)
        // não sai em rgb(). O canvas aceita qualquer cor CSS e devolve sRGB.
        try {
            _canvas = _canvas || document.createElement('canvas');
            _canvas.width = _canvas.height = 1;
            var ctx = _canvas.getContext('2d', { willReadFrequently: true });
            if (!ctx) return null;
            ctx.clearRect(0, 0, 1, 1);
            ctx.fillStyle = '#000';
            ctx.fillStyle = value;
            ctx.fillRect(0, 0, 1, 1);
            var d = ctx.getImageData(0, 0, 1, 1).data;
            return [d[0], d[1], d[2], d[3] / 255];
        } catch (e) {
            return null;
        }
    }

    function _luminance(rgb) {
        var c = rgb.slice(0, 3).map(function (v) {
            v /= 255;
            return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    }

    /* ─────────────────────────────────────────────
     * [5] DETECÇÃO DO TEMA DO APP (modo 'app')
     * ───────────────────────────────────────────── */

    function _systemDark() {
        return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    }

    /** <html>, <body> e cada caixa que cobre a tela, de fora para dentro. O que flutua (véu, menu fixo) fica fora. */
    function _findSurface() {
        var el = document.body;
        if (!el) return [root];
        var list = [root, el];
        var minW = root.clientWidth * COVER_WIDTH, minH = window.innerHeight * COVER_HEIGHT;
        if (!minW || !minH) return list;

        for (var depth = 0; el && depth < COVER_DEPTH; depth++) {
            var kids = el.children, next = null;
            for (var i = 0; i < kids.length && i < COVER_SIBLINGS && !next; i++) {
                var box = kids[i].getBoundingClientRect();
                if (box.width < minW || box.height < minH) continue;
                var pos = window.getComputedStyle(kids[i]).position;
                if (pos !== 'fixed' && pos !== 'absolute') next = kids[i];
            }
            if (next) list.push(next);
            el = next;
        }
        return list;
    }

    // luminância do que o elemento pinta, ou null se ele deixa ver o que está atrás
    function _paint(el) {
        var css = window.getComputedStyle(el), image = css.backgroundImage || 'none';

        // degradê: a média das cores; com ponta transparente é enfeite, e vale o que está atrás
        if (image !== 'none' && image.indexOf('url(') === -1) {
            var stops = (image.match(COLOR_IN_GRADIENT) || []).map(_parseColor);
            if (stops.length && stops.every(function (c) { return c && c[3] > 0.5; })) {
                return stops.reduce(function (sum, c) { return sum + _luminance(c); }, 0) / stops.length;
            }
        }
        var rgba = _parseColor(css.backgroundColor);
        return rgba && rgba[3] > 0.5 ? _luminance(rgba) : null;
    }

    // a cor lida agora não é a que vai ficar (transição) ou não é a que aparece (imagem)
    function _isMisleading(el) {
        if (window.getComputedStyle(el).backgroundImage.indexOf('url(') !== -1) return true;
        return !!el.getAnimations && el.getAnimations().some(function (a) {
            return /^background/.test(a.transitionProperty || '') && a.playState === 'running';
        });
    }

    // → 'light' | 'dark'
    function _detect() {
        var i, hasDarkClass = root.classList.contains('dark');
        _surface = _findSurface();

        // 1. Bootstrap 5.3: vale o mais interno, como no CSS dele
        for (i = _surface.length - 1; i >= 0; i--) {
            var bs = _surface[i].getAttribute('data-bs-theme');
            if (bs === 'dark' || bs === 'light') return bs;
        }

        // 2. fundo que aparece: de dentro para fora, o primeiro com cor
        for (i = _surface.length - 1; i >= 0; i--) {
            var lum = _paint(_surface[i]);
            if (hasDarkClass && _isMisleading(_surface[i])) return 'dark';
            if (lum !== null) return lum < DARK_LUMINANCE ? 'dark' : 'light';
        }

        // 3. Tailwind (darkMode: 'class')
        if (hasDarkClass) return 'dark';

        // 4. tudo transparente: o que aparece é o canvas do navegador
        var scheme = (window.getComputedStyle(root).colorScheme || '').toLowerCase();
        var hasDark = scheme.indexOf('dark') !== -1;
        var hasLight = scheme.indexOf('light') !== -1;
        if (hasDark && !hasLight) return 'dark';
        if (hasDark && hasLight) return _systemDark() ? 'dark' : 'light';
        return 'light';
    }

    /* ─────────────────────────────────────────────
     * [6] ESCRITA NO <html>
     * ───────────────────────────────────────────── */

    function _write(theme) {
        if (!_owned) {
            _hostAttr = root.getAttribute('data-ozi-theme');
            _owned = true;
        }
        _written = theme;
        if (root.getAttribute('data-ozi-theme') !== theme) root.setAttribute('data-ozi-theme', theme);
    }

    function _release() {
        if (!_owned) return;
        if (_hostAttr === null) root.removeAttribute('data-ozi-theme');
        else root.setAttribute('data-ozi-theme', _hostAttr);
        _owned = false;
        _hostAttr = null;
        _written = null;
    }

    // o @media do CSS só vale com esta marca: sem ela (e sem JS) o sistema não escurece os campos numa página clara
    function _markAuto() {
        if (root.getAttribute('data-ozi-theme-mode') === 'auto') return;
        if (!_marked) _hostMode = root.getAttribute('data-ozi-theme-mode');
        _marked = true;
        root.setAttribute('data-ozi-theme-mode', 'auto');
    }

    function _unmarkAuto() {
        if (!_marked) return;
        if (_hostMode === null) root.removeAttribute('data-ozi-theme-mode');
        else root.setAttribute('data-ozi-theme-mode', _hostMode);
        _marked = false;
        _hostMode = null;
    }

    // o wire:navigate tira do <html> o que o servidor não mandou; no 'app' quem repõe é o refresh()
    function _onNavigated() {
        if (_mode === 'auto') _markAuto();
        else if (_mode !== 'app') _write(_mode);
    }

    // no padrão, o `data-ozi-theme` que o app pôs no <html> é a escolha dele
    function _hostChose() {
        if (!_implicit) return false;
        var attr = root.getAttribute('data-ozi-theme');
        if (!attr || (_owned && attr === _written)) return false;
        _owned = false;
        _written = null;
        return true;
    }

    function refresh() {
        if (_mode !== 'app' || _hostChose()) return;
        _write(_detect());
        _observeSurface();
    }

    /* ─────────────────────────────────────────────
     * [7] OBSERVADORES (só no modo 'app')
     * ───────────────────────────────────────────── */

    function _onMutation(records) {
        for (var i = 0; i < records.length; i++) {
            if (records[i].target === root && records[i].attributeName === 'data-ozi-theme-mode') {
                var attrMode = root.getAttribute('data-ozi-theme-mode');
                if (attrMode && attrMode !== _mode) { setMode(attrMode); return; }
            }
        }
        refresh();
    }

    function _onTransitionEnd(e) {
        if (_surface.indexOf(e.target) !== -1 &&
            /background/.test(e.propertyName || '')) refresh();
    }

    // repetir o observe() no mesmo nó não duplica o aviso
    function _observeSurface() {
        if (!_observer) return;
        _surface.forEach(function (el) {
            if (el !== root) _observer.observe(el, { attributes: true, attributeFilter: WATCHED_ATTRS });
        });
    }

    function _onDomReady() {
        document.removeEventListener('DOMContentLoaded', _onDomReady);
        refresh();
    }

    function _start() {
        if (_observer || typeof MutationObserver === 'undefined') { refresh(); return; }

        _observer = new MutationObserver(_onMutation);
        _observer.observe(root, { attributes: true, attributeFilter: WATCHED_ATTRS.concat('data-ozi-theme') });

        document.addEventListener('transitionend', _onTransitionEnd, true);
        window.addEventListener('load', refresh);
        document.addEventListener('livewire:navigated', refresh);   // o <body> é outro

        if (window.matchMedia) {
            _mql = window.matchMedia('(prefers-color-scheme: dark)');
            if (_mql.addEventListener) _mql.addEventListener('change', refresh);
        }

        // @oziScripts roda no <head>: o <body> ainda não existe, e é nele que o app costuma
        // pôr o fundo. Até lá, a leitura do <html> já dá um palpite.
        if (!document.body || document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _onDomReady);

        refresh();
    }

    function _stop() {
        if (_observer) { _observer.disconnect(); _observer = null; }
        document.removeEventListener('transitionend', _onTransitionEnd, true);
        document.removeEventListener('DOMContentLoaded', _onDomReady);
        window.removeEventListener('load', refresh);
        document.removeEventListener('livewire:navigated', refresh);
        if (_mql && _mql.removeEventListener) _mql.removeEventListener('change', refresh);
        _mql = null;
    }

    /* ─────────────────────────────────────────────
     * [8] API PÚBLICA
     * ───────────────────────────────────────────── */

    function setMode(mode) {
        mode = String(mode || '').trim().toLowerCase();
        if (MODES.indexOf(mode) === -1) {
            console.warn('[OZI:theme] themeMode inválido ignorado: "' + mode + '" (use ' + MODES.join(' | ') + ')');
            return;
        }

        var previous = _mode;
        _mode = mode;
        _implicit = false;
        if (mode !== 'auto') _unmarkAuto();

        if (mode === 'app') { _start(); return; }
        if (previous === 'app') _stop();

        if (mode === 'auto') { _release(); _markAuto(); }
        else _write(mode);
    }

    var OziTheme = {
        setMode: setMode,
        refresh: refresh,

        /** Modo ativo: 'auto' | 'light' | 'dark' | 'app' */
        mode: function () { return _mode; },

        /**
         * Tema efetivo: 'light' | 'dark'. No 'auto' é o do sistema (é o que o CSS aplica);
         * nos outros, o valor que está no <html>.
         */
        current: function () {
            if (_mode === 'auto') {
                var attr = root.getAttribute('data-ozi-theme');
                if (attr === 'light' || attr === 'dark') return attr;
                return _systemDark() ? 'dark' : 'light';
            }
            return root.getAttribute('data-ozi-theme');
        }
    };

    window.OziTheme = OziTheme;
    document.addEventListener('livewire:navigated', _onNavigated);

    // [9] modo declarado no markup, senão o padrão — vale até um oziConf({ themeMode }) dizer outra coisa
    var initial = root.getAttribute('data-ozi-theme-mode');
    if (initial) setMode(initial);
    if (_mode === 'auto' && initial !== 'auto') { _mode = 'app'; _implicit = true; _start(); }

})(window, document);
