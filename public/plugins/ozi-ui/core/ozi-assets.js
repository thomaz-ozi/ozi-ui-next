/**
 * ozi-assets.js (ex-ozi-loader.js)
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-08): ozi-loader → ozi-assets (#35 item 1, B41). Família "assets" = arquivos da
 *   biblioteca (JS/CSS/idiomas); "load" (ozi-load) = dados do app. Junta-se ao OziAssets.php,
 *   ozi-assets-boot.js e ozi-assets-ready.js. Público: OZI.assets. Apelidos com aviso (uma vez
 *   por nome, só em desenvolvimento, mesma regra do OZI-W001): OZI.loader e window.OziLoader.
 *   Saem na 4.0. O arquivo core/ozi-loader.js não existe mais no 3.x (decisão do autor, 08/12).
 *   Logs: [OZI:assets].
 *
 * Responsabilidade:
 *   - Carrega arquivos JS em sequência (ordem importa — deps primeiro)
 *   - Injeta CSS via <link> no <head> (não bloqueia sequência JS)
 *   - Carrega lang (.js) como script normal
 *   - Evita carregar o mesmo arquivo duas vezes
 *   - Auto-detecta urlBase pelo path do ozi.js no DOM
 *   - Carrega shared/css/ozi-reset.css automaticamente antes de qualquer plugin
 *     (3.0, #42 B18: o ozi-utilities.css saiu; cada classe mora no CSS do plugin que a usa)
 *
 * Changelog (linha 2.x, como ozi-loader.js):
 *   - v1.0.2: [FIX] CSS de plugin é inserido ANTES da primeira folha de tema do ozi
 *     (`…/themes/<tema>/*.css`) em vez de no fim do <head>. O `overrides.css` do tema
 *     tem a mesma especificidade das regras do componente e perdia a cascata no modo
 *     standalone (aceite-temas 12/14: padding do select 6px em vez de 8px no tailwind,
 *     mascarado no Windows por um @media ≤768px). Ordem resultante = a documentada:
 *     framework → componentes → tema. Sem tema linkado, nada muda.
 *   - v1.0.1: [FIX] Adicionado carregamento automático de ozi-reset.css e
 *     ozi-utilities.css no início de loadPlugins(). Esses arquivos definem
 *     classes compartilhadas por todos os plugins (.ozi-disabled, .ozi-loading,
 *     .ozi-feedback, .ozi-hidden, etc.) e precisam estar disponíveis antes
 *     de qualquer componente inicializar.
 *
 * Expõe: OZI.assets (público) e window.OziAssets (interno, como os demais arquivos do core até a
 *        limpeza dos window.Ozi* da B37). Apelidos com aviso: OZI.loader, window.OziLoader.
 *
 * Não depende de jQuery — usa fetch/createElement nativos.
 */

(function (window, document) {
    'use strict';

    /* ─────────────────────────────────────────────
     * [1] CONTROLE DE ARQUIVOS JÁ CARREGADOS
     * ───────────────────────────────────────────── */

    var _loaded = {};

    function _isLoaded(url) {
        return !!_loaded[url];
    }

    function _markLoaded(url) {
        _loaded[url] = true;
    }

    /* ─────────────────────────────────────────────
     * [2] AUTO-DETECÇÃO DO urlBase
     * ───────────────────────────────────────────── */

    function _detectUrlBase() {
        var scripts = document.getElementsByTagName('script');
        for (var i = 0; i < scripts.length; i++) {
            var src = scripts[i].src || '';
            if (/\/ozi\.js(\?|$)/.test(src)) {
                return src.replace(/\/ozi\.js(\?.*)?$/, '/');
            }
        }
        return './plugins/ozi-ui/';
    }

    /* ─────────────────────────────────────────────
     * [3] CARREGAMENTO DE CSS
     * ───────────────────────────────────────────── */

    function _loadCSS(url) {
        return new Promise(function (resolve) {
            if (!url || _isLoaded(url)) { resolve(); return; }

            var existing = document.querySelector('link[href="' + url + '"]');
            if (existing) { _markLoaded(url); resolve(); return; }

            // [3.x B47] no Tailwind 4 a folha nasce na camada do OZI (OziConf, [7c]); fora dele, o <link> de sempre
            var conf    = window.OziConf;
            var link    = conf && typeof conf._layeredCss === 'function' ? conf._layeredCss(url) : null;
            if (!link) {
                link      = document.createElement('link');
                link.rel  = 'stylesheet';
                link.type = 'text/css';
                link.href = url;
            }

            link.onload = link.onerror = function () {
                _markLoaded(url);
                resolve();
            };

            // [v1.0.2] antes do tema, não no fim do <head> — ver _themeAnchor()
            var anchor = _themeAnchor();
            if (anchor) document.head.insertBefore(link, anchor);
            else        document.head.appendChild(link);
        });
    }

    /**
     * Primeira folha de tema do ozi já linkada no <head> (`…/themes/<tema>/*.css`).
     *
     * O CSS de componente precisa ficar ANTES do tema: `themes/<tema>/overrides.css`
     * estiliza as mesmas classes `ozi-*` com a mesma especificidade, então vence quem
     * vem depois. A ordem documentada (e a que o @oziStyles produz no Laravel) é
     * framework → componentes → tema. Anexar no fim do <head> invertia isso no modo
     * standalone: o tema, linkado estático pelo dev, perdia para o componente injetado
     * depois (ex.: select com padding 6px em vez dos 8px do tailwind). Sem tema linkado,
     * o comportamento é o de sempre (fim do <head>).
     */
    function _themeAnchor() {
        var links = document.head.querySelectorAll('link[rel="stylesheet"]');
        for (var i = 0; i < links.length; i++) {
            if (links[i].getAttribute('data-ozi-theme-file') !== 'default' && /\/themes\/[^\/]+\/[^\/?#]+\.css(?:[?#]|$)/.test(links[i].href || '')) return links[i];
        }
        return null;
    }

    /* ─────────────────────────────────────────────
     * [4] CARREGAMENTO DE JS
     * ───────────────────────────────────────────── */

    function _loadJS(url, optional) {
        return new Promise(function (resolve, reject) {
            if (!url || _isLoaded(url)) { resolve(); return; }

            var existing = document.querySelector('script[src="' + url + '"]');
            if (existing) { _markLoaded(url); resolve(); return; }

            var script  = document.createElement('script');
            script.type = 'text/javascript';
            script.src  = url;
            script.async = false;

            script.onload = function () {
                _markLoaded(url);
                resolve();
            };

            script.onerror = function () {
                _markLoaded(url);
                if (optional) {
                    resolve();
                } else {
                    reject(new Error('[OZI:assets] falha ao carregar: ' + url));
                }
            };

            document.head.appendChild(script);
        });
    }

    /* ─────────────────────────────────────────────
     * [5] CARREGAMENTO DE UM PLUGIN COMPLETO
     * ───────────────────────────────────────────── */

    function _loadPlugin(pluginDef, log) {
        var name = pluginDef.name;

        return Promise.resolve()
            .then(function () {
                // CSS em paralelo — não precisa esperar
                if (pluginDef.css) {
                    _loadCSS(pluginDef.css); // intencional: sem await
                }
                return Promise.resolve();
            })
            .then(function () {
                // lang — opcional; [B45] antes dele, o publicado que completa um idioma só do app
                if (pluginDef.lang && pluginDef.langBase) {
                    return _loadJS(pluginDef.langBase, true).then(function () { return _loadJS(pluginDef.lang, true); });
                }
                if (pluginDef.lang) {
                    return _loadJS(pluginDef.lang, true);
                }
                return Promise.resolve();
            })
            .then(function () {
                // JS principal — obrigatório
                if (pluginDef.js) {
                    return _loadJS(pluginDef.js, false);
                }
                return Promise.resolve();
            })
            .then(function () {
                if (log) console.log('[OZI:assets] plugin carregado: ' + name);
            })
            .catch(function (err) {
                console.error('[OZI:assets] erro ao carregar plugin "' + name + '":', err.message);
            });
    }

    /* ─────────────────────────────────────────────
     * [6] CARREGAMENTO DOS SUBSISTEMAS DO CORE
     * ───────────────────────────────────────────── */

    function _loadCoreSystems(urlBase, log) {
        var base = String(urlBase || '').replace(/\/$/, '') + '/';

        var systems = [
            base + 'core/ozi-conf.js',
            base + 'core/ozi-hooks.js',
            base + 'core/ozi-en.js',
            base + 'core/helpers/ozi-helpers.js',
            base + 'core/ozi-integrations.js'
        ];

        return systems.reduce(function (chain, url) {
            return chain.then(function () {
                return _loadJS(url, true);
            });
        }, Promise.resolve());
    }

    /* ─────────────────────────────────────────────
     * [7] CARREGAMENTO DO CSS COMPARTILHADO
     *
     * O ozi-reset.css entra ANTES de qualquer plugin e não bloqueia o JS.
     * ───────────────────────────────────────────── */

    function _loadSharedCSS(urlBase, log) {
        var base = String(urlBase || '').replace(/\/$/, '') + '/';

        var url = base + 'shared/css/ozi-reset.css';

        _loadCSS(url);
        _loadDefaultDark(base);
        if (log) console.log('[OZI:assets] shared CSS: ' + url);
    }

    /**
     * [3.x] O escuro do visual padrão, que no Laravel vem do @oziStyles. No começo do <head>: as cores que o app
     * escreveu continuam vencendo. Com um tema do pacote no oziConf(), ou já linkado, o escuro é o dele.
     */
    function _loadDefaultDark(base) {
        var conf = window.OziConf && window.OziConf.get ? window.OziConf.get() : {};
        if (conf.theme === 'bootstrap5' || conf.theme === 'tailwind' || _themeAnchor()) return;
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.setAttribute('data-ozi-theme-file', 'default');
        link.href = base + 'themes/default/dark.css';
        document.head.insertBefore(link, document.head.firstChild);
    }

    /* ─────────────────────────────────────────────
     * [8] CARREGAMENTO DA LISTA DE PLUGINS
     *
     * Carrega o CSS compartilhado primeiro,
     * depois plugins em sequência estrita.
     * ───────────────────────────────────────────── */

    function _loadPlugins(loadList, log, urlBase) {
        if (!Array.isArray(loadList) || !loadList.length) {
            if (log) console.log('[OZI:assets] nenhum plugin para carregar.');
            return Promise.resolve();
        }

        // [FIX v1.0.1] carrega shared CSS antes dos plugins
        _loadSharedCSS(urlBase, log);

        // sequência estrita — cada plugin após o anterior
        return loadList.reduce(function (chain, pluginDef) {
            return chain.then(function () {
                return _loadPlugin(pluginDef, log);
            });
        }, Promise.resolve());
    }

    /* ─────────────────────────────────────────────
     * [9] API PÚBLICA — OZI.assets
     * ───────────────────────────────────────────── */

    var OziAssets = {

        detectUrlBase: _detectUrlBase,

        /**
         * Carrega os subsistemas internos do core.
         */
        loadCore: function (urlBase, log) {
            if (log) console.log('[OZI:assets] carregando subsistemas core...');
            return _loadCoreSystems(urlBase, log);
        },

        /**
         * Carrega shared CSS + todos os plugins declarados no oziConf.
         * Recebe a lista já resolvida de OziConf.getLoadList().
         *
         * @param {Array}   loadList  resultado de OziConf.getLoadList()
         * @param {boolean} log
         * @param {string}  urlBase   base URL para localizar shared/css/
         * @returns Promise
         */
        loadPlugins: function (loadList, log, urlBase) {
            if (log) console.log('[OZI:assets] carregando plugins:', loadList.map(function (p) { return p.name; }).join(', '));
            return _loadPlugins(loadList, log, urlBase);
        },

        /**
         * Carrega um único arquivo JS.
         */
        loadJS: _loadJS,

        /**
         * Injeta um CSS no <head>.
         */
        loadCSS: _loadCSS,

        /**
         * Carrega explicitamente os CSS compartilhados.
         * Útil se o dev quiser forçar o carregamento manualmente.
         */
        loadSharedCSS: function (urlBase, log) {
            _loadSharedCSS(urlBase, log);
        },

        /**
         * Retorna lista de URLs já carregados.
         */
        getLoaded: function () {
            return Object.keys(_loaded);
        }
    };

    /* ─────────────────────────────────────────────
     * [10] APELIDOS DO NOME ANTIGO (3.x, saem na 4.0)
     *
     * OZI.loader e window.OziLoader devolvem esta mesma API e avisam uma vez
     * por nome, só em desenvolvimento: OZI.helpers._aliasProp (core, 3.x).
     * Não enumeráveis: varrer o OZI não dispara o aviso. Sem o helpers
     * (carga fora do ozi.js), o apelido existe sem aviso.
     * ───────────────────────────────────────────── */

    function _alias(target, prop, label) {
        var h = window.OziHelpers;
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(target, prop, label, 'OZI.assets', function () { return OziAssets; }, 'assets');
        } else if (target && !Object.prototype.hasOwnProperty.call(target, prop)) {
            Object.defineProperty(target, prop, { get: function () { return OziAssets; }, enumerable: false, configurable: true });
        }
    }

    window.OziAssets = OziAssets;
    _alias(window, 'OziLoader', 'window.OziLoader');

    if (window.OZI) {
        window.OZI.assets = OziAssets;
        _alias(window.OZI, 'loader', 'OZI.loader');
    }

})(window, document);