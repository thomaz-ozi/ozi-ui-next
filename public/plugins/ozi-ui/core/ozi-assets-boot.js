/**
 *  ------------------------------------------
 *  ozi-assets-boot
 *  ------------------------------------------
 *  Ver: 1.2.0
 *  2026-12-02
 *
 *  3.x (porta dos satélites, #63 item 3): lê `data-ozi-satellites` da própria tag (o OziAssets.php emite as
 *    entradas de cada satélite registrado) e as põe no _pluginMap pelo OziConf._addPlugins (interno).
 *
 *  3.x (2026-12-26, #57 e B63): VERSION = versão do pacote; no fim, OziConf._checkSatellites() avisa o satélite que
 *    pede um core mais novo (no Laravel: arquivos publicados de um core antigo).
 *
 *  3.x (2026-12-29): `data-ozi-preset` = config('ozi-ui.theme') do Laravel, aplicado antes do oziConf() da página.
 *
 *  v1.2.0 (pacote 2.14.0, B39 da v3 antecipada) — `OZI.version` e `OZI.ready(fn)` também no
 *    caminho @oziScripts, como no ozi.js. `OZI.version` é a versão do ozi.js (o mesmo valor nos
 *    dois caminhos, decisão do autor em 02/12; o aceite-oziscripts-ready confere contra o ozi.js).
 *    `OZI.ready(fn)` chama fn(OZI) na hora se o boot já terminou, senão enfileira em
 *    OZI._readyCallbacks; quem dispara a fila é o core/ozi-assets-ready.js. Se o ozi.js já tiver
 *    definido os dois (página com os dois caminhos), nada é sobrescrito.
 *
 *  v1.1.0 — lê `data-ozi-debug` da própria tag (o OziAssets.php emite "1"/"0" a partir do
 *    APP_DEBUG) e grava em OZI.appDebug: o aviso OZI-W001 do core/ozi-attrs.js segue o APP_DEBUG
 *    no caminho Laravel (decisão #25). Sem o atributo (pacote antigo), OZI.appDebug fica indefinido.
 *
 *  v1.0.0 — boot do caminho @oziScripts (Laravel), que até o pacote 2.7.2 era um
 *    <script> INLINE emitido pelo OziAssets.php. Virou arquivo por causa do [OZI-11] do
 *    SNDESK: no `wire:navigate` o Livewire reinsere os scripts do <body> de uma vez, e o
 *    navegador executa os inline NA HORA e os externos DEPOIS, em ordem. O boot inline
 *    rodava antes de qualquer arquivo do core e gravava OZI.hooks = {}, OZI.helpers = {},
 *    deixava OZI.conf nulo e descartava o oziConf() do blade. Como arquivo externo, ele
 *    entra na fila dos externos e roda depois do core em qualquer cenário.
 *
 * Responsabilidade (o que o ozi.js faz no boot standalone, para o caminho @oziScripts):
 *   - inicializa OZI.conf (base e locale vêm dos data-* da própria tag, ver OziAssets.php)
 *   - liga OZI.helpers / OZI.lang / OZI.theme / OZI.hooks / OZI.integrations
 *   - instala o oziConf() de verdade e aplica a fila de chamadas feitas antes dele
 *     (a ponte inline do OziAssets enfileira em window.__oziConfQueue)
 *
 * Par: core/ozi-assets-ready.js (sobe OZI.isReady depois dos plugins).
 * Carregado SÓ pelo @oziScripts; o boot standalone é o ozi.js.
 */

(function (window, document) {
    'use strict';

    var me     = document.currentScript;
    var base   = (me && me.getAttribute('data-ozi-base')) || '';
    var locale = me ? me.getAttribute('data-ozi-locale') : null;
    var debug  = me ? me.getAttribute('data-ozi-debug') : null;

    var OZI = window.OZI = window.OZI ||
        { components: {}, behaviors: {}, modules: {}, helpers: {}, conf: null, lang: null };

    OZI.helpers = window.OziHelpers || OZI.helpers || {};

    // v1.2.0: mesmo contrato do ozi.js. Manter VERSION igual ao `version` do ozi.js (o aceite confere).
    var VERSION = '3.0.0-beta.1';
    if (!OZI.version) OZI.version = VERSION;
    if (!OZI._readyCallbacks) OZI._readyCallbacks = [];
    if (typeof OZI.ready !== 'function') {
        OZI.ready = function (callback) {
            if (typeof callback !== 'function') return this;
            if (this.isReady) callback(this);
            else this._readyCallbacks.push(callback);
            return this;
        };
    }

    // v1.1.0: APP_DEBUG do Laravel → aviso de atributo desconhecido (core/ozi-attrs.js, #25)
    if (debug === '1' || debug === '0') OZI.appDebug = (debug === '1');
    if (window.OziAttrs) OZI.attrs = window.OziAttrs;

    // OziConf.init() recomeça do zero: numa navegação SPA entre duas telas com ozi-ui, a
    // configuração da tela anterior não vaza para esta (a fila abaixo traz a desta)
    if (window.OziConf) {
        window.OziConf.init();
        window.OziConf.apply({ core: { urlBase: base } });
        window.OziConf._serverLang(locale);   // [B45] o locale do Laravel; o oziConf({ lang }) da página ainda vence
        // [3.x] config('ozi-ui.theme') do servidor; o oziConf({ theme }) da página ainda vence
        var theme = me ? me.getAttribute('data-ozi-preset') : null;
        if (theme) window.OziConf.apply({ theme: theme });
        // [3.x B47] config('ozi-ui.css_layer') do servidor; o oziConf({ cssLayer }) da página ainda vence
        var layer = me ? me.getAttribute('data-ozi-css-layer') : null;
        if (layer !== null) window.OziConf.apply({ cssLayer: layer === '1' });
        OZI.conf = window.OziConf.get();
    }

    // 3.x (porta dos satélites, #63 item 3): o PHP manda as entradas de cada satélite registrado
    // (OziSatellites), com a base e a versão dele; entram no _pluginMap antes dos plugins rodarem
    var sats = me ? me.getAttribute('data-ozi-satellites') : null;
    if (sats && window.OziConf && typeof window.OziConf._addPlugins === 'function') {
        try {
            var list = JSON.parse(sats) || {};
            Object.keys(list).forEach(function (n) { window.OziConf._addPlugins(list[n].plugins, list[n]); });
        } catch (e) {
            if (window.console) console.warn('[OZI] data-ozi-satellites inválido:', e && e.message);
        }
    }

    // 3.x (B17): em desenvolvimento, a lista da varredura; sem ela (lista na view, produção), nada a comparar
    var used = me ? me.getAttribute('data-ozi-used') : null;
    if (window.OziAttrs && window.OziAttrs._setUsed) {
        try { window.OziAttrs._setUsed(used ? JSON.parse(used) : null); } catch (e) { window.OziAttrs._setUsed(null); }
    }

    function initLang() {
        if (!window.OziLang) return;
        OZI.lang = window.OziLang;
        if (typeof window.OziLang.init === 'function') {
            var c = OZI.conf || {};
            window.OziLang.init(c.lang || locale || 'en', c.fallbackLang || 'en');
        }
    }
    initLang();

    OZI.theme        = window.OziTheme || {};
    OZI.hooks        = window.OziHooks || {};
    OZI.integrations = window.OziIntegrations || {};
    if (window.OziIntegrations && typeof window.OziIntegrations._boot === 'function') {
        window.OziIntegrations._boot([]);
    }

    // oziConf() de verdade. Re-inicializa o lang quando o host passa lang/fallbackLang
    // depois do boot (o blade costuma chamar oziConf({lang}) logo após o @oziScripts).
    function oziConf(c) {
        if (!window.OziConf || !c || typeof c !== 'object') return;
        window.OziConf.apply(c);
        OZI.conf = window.OziConf.get();
        if (c.lang || c.fallbackLang) initLang();
    }
    window.oziConf = oziConf;

    var queue = window.__oziConfQueue || [];
    window.__oziConfQueue = null;
    queue.forEach(oziConf);

    // 3.x B63: depois da fila, já com o idioma e o warnUnknown da página
    if (window.OziConf && typeof window.OziConf._checkSatellites === 'function') window.OziConf._checkSatellites();
    if (window.OziConf && typeof window.OziConf._checkLang === 'function') window.OziConf._checkLang();

})(window, document);
