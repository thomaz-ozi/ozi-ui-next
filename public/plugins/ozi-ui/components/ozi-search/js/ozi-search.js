/**
 * ------------------------------------------
 * ozi-search
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-09) — porte, camada 1: estrutura (#47 S-b, #40 B25/B37, #41):
 *   - manifesto formato 2 embutido (fatia abaixo); `-min` e `-pagination` lidos pela configuração
 *     resolvida do core (atributo → pluginConf.search → padrão; valor inválido avisa e usa o padrão).
 *   - B25: `-words` e `-no-filter` ligam pela presença (`="false"` desliga; `="true"` continua valendo).
 *   - sai o `data-ozi-search-multi` (o OZI-W001 sugere o `data-ozi-search-words`; autor 09/12).
 *   - `ozi:search-filtered` sem o `detail.query`: o termo é o `value` (lista de porte, item 7; autor 09/12).
 *   - B37: `window.OziSearch` vira apelido com aviso (sai na 4.0); a API não aceita mais objeto jQuery;
 *     sai a compat zldConf.zldHooks (vazia desde a #35).
 *
 * 3.x (2026-12-09) — porte, camada 2 (parte do search): comportamento (#47 S-a/S-c/S-d/S-e/S-f):
 *   - S-a: com -words, todas as palavras (E); `data-ozi-search-match="any"` volta ao OU.
 *   - S-c: `data-ozi-search-container` (seletor) limita filtro, grupos e setItems() (autor); que não existe
 *     avisa e deixa a busca inerte. setItems() com seletor que não é classe simples avisa.
 *   - S-d: sem acento e sem caixa ("sao" acha "São Paulo"); o destaque marca o texto original.
 *   - S-e: `[data-ozi-search-status="nome"]` (nome = name do campo, senão id; autor) recebe "Digite ao menos
 *     {min} caracteres." e "Nenhum resultado." (search.min/search.empty), com role="status" e aria-live.
 *   - S-f: setItems() com colunas: item em array (ou { cols }) vira linha com uma <div> por coluna
 *     (-row-class, -col-class), texto por textContent.
 *
 * Changelog (linha 2.x):
 *
 * Responsabilidade:
 *   - Filtro local de elementos DOM por texto, em tempo real
 *   - Highlight robusto via TreeWalker (nao quebra event handlers)
 *   - Grupos: oculta o container pai quando nenhum filho e visivel
 *   - Paginacao com reticencias (window de +-1 ao redor da pagina atual)
 *   - Modo sem filtro (apenas highlight)
 *   - Singleton puro — sem instancias por elemento; delegacao de 'input'
 *     no document. Cada <input data-ozi-search> resolve seus proprios
 *     items/grupos por seletor CSS.
 *
 * Atributos (no <input>):
 *   data-ozi-search               ← OBRIGATORIO. Seletor CSS ou nome de classe dos items
 *   data-ozi-search-group         ← seletor dos containers pais (grupos)
 *   data-ozi-search-min           ← minimo de caracteres p/ iniciar (default 0)
 *   data-ozi-search-words         ← divide a busca em palavras (espaco); presenca liga (3.x)
 *   data-ozi-search-no-filter     ← nao filtra, so aplica highlight; presenca liga (3.x)
 *   data-ozi-search-highlight     ← false = sem; true = classe padrao; string = classe custom
 *   data-ozi-search-pagination    ← itens por pagina; habilita paginacao
 *   data-ozi-search-pagination-id ← id do container do nav (obrigatorio c/ paginacao)
 *
 * Dependencias: ozi.js (OZI.hooks, OZI.helpers, OZI.lang) — zero jQuery
 *   (contrato de camadas v2 §2).
 * Expoe: OZI.components.search (window.OziSearch: apelido com aviso na 3.x)
 * Eventos: ozi:search-filtered
 *
 * Changelog:
 *   - v4.1.0: `inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): busca, itens, visíveis, paginação;
 *       `no-items` quando o seletor não acha nada. Só leitura.
 *   - v4.0.1: [SEGURANCA] achados do manifesto (2.11.5):
 *       - Highlight montado por nos de texto + <span> (textContent), nunca por
 *         innerHTML. Antes o texto do item voltava a ser lido como HTML: um item
 *         com texto escapado (Blade {{ }}) contendo "<img onerror=...>" executava
 *         o script ao destacar o termo.
 *       - Limpeza do highlight desembrulha so as marcas (<span __oziSearchMark>)
 *         em vez de regravar o innerHTML guardado na 1a busca. Antes, a cada tecla
 *         (mesmo sem highlight) todo item era recriado: checkbox desmarcava, texto
 *         digitado sumia, listener de botao morria, e conteudo trocado depois da
 *         1a busca (Livewire) voltava ao antigo.
 *       - setItems(): lembra o container dos itens; depois de uma lista vazia
 *         voltava a nao preencher nunca mais.
 *       - lang: saem search.minCharsMessage/noResultsMessage (nenhuma tela usava).
 *   - v4.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Zero jQuery. Delegacao de 'input' nativa no document
 *         (e.target.closest('[data-ozi-search]')); TreeWalker/regex ja eram nativos.
 *       - Estado por-elemento migrado de $.data() para WeakMap/WeakSet
 *         (originalHtml/originalVisible/originalInlineDisplay por item; estado
 *         de paginacao e flag de "ready" por input). Beneficio colateral: itens
 *         removidos pelo setItems() sao coletados sem deixar estado orfao.
 *       - ':visible' do jQuery substituido por _isVisible() (offsetWidth/Height/
 *         getClientRects), mesma heuristica do ozi-select/ozi-toggle.
 *       - $.contains(g, el) -> g.contains(el) nativo; $group.toggle()/$item.show()/
 *         .hide() -> manipulacao direta de style.display (respeitando o display
 *         inline original memorizado).
 *       - Fim do dual-dispatch: emit() somente via OZI.helpers.emit (CustomEvent
 *         bubbles:true, payload em detail). Sem shim — ozi:search-filtered nao e
 *         consumido no Central RH (inventario F0). Payload passa a aderir ao
 *         contrato: { component, name, value: query, query, matched, total, source }.
 *         Nenhuma chave do payload legado (query/matched/total) colide com as
 *         reservadas do contrato.
 *       - source: 'user' na digitacao delegada; 'api' quando via trigger/reset/
 *         setItems (permite adapter Livewire evitar loop).
 *       - i18n: aria-labels do nav de paginacao (antes PT hardcoded) passam por
 *         _t() com fallback PT — chaves search.pagination/prev/next/page.
 *       - [FIX] Bug latente da v1 corrigido: um grupo ocultado numa busca nao
 *         reaparecia ao ampliar/alterar o termo. _updateGroups media a
 *         visibilidade do item via ':visible'/offsetWidth, que retorna false
 *         quando o ancestral (o proprio grupo) ainda esta em display:none —
 *         chicken-egg. Passa a decidir pelo style.display do proprio item.
 *       - API publica inalterada: init, trigger, reset, goToPage, getState,
 *         setItems; window.OziSearch mantido.
 *
 *   Historico anterior (jQuery):
 *   - v3.1.0: setItems() na API (substituicao dinamica do conjunto; Livewire).
 *   - v3.0.1: boot via $(fn); OZI.components.search; hook afterRender; compat zld.
 *   - v3.0.0/v2.0.0: TreeWalker; _resolveElements com fallback de classe;
 *     paginacao com reticencias; visibilidade original preservada.
 */

(function (window, document) {
    'use strict';

    // ─────────────────────────────────────────────
    // [1] GUARD — Singleton
    // ─────────────────────────────────────────────

    // [3.x] hasOwnProperty, não window.OziSearch: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziSearch')) return;

    // >>> manifest:runtime — fatia de execução de components/ozi-search/ozi-search.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-search",
        "namespace": "search",
        "attributes": [
            {"name": "data-ozi-search", "type": "string"},
            {"name": "data-ozi-search-group", "type": "string"},
            {"name": "data-ozi-search-container", "type": "string"},
            {"name": "data-ozi-search-min", "type": "int", "default": 0, "min": 0},
            {"name": "data-ozi-search-words", "type": "bool", "default": false},
            {"name": "data-ozi-search-match", "type": "enum", "default": "all", "values": ["all", "any"]},
            {"name": "data-ozi-search-no-filter", "type": "bool", "default": false},
            {"name": "data-ozi-search-highlight", "type": "string"},
            {"name": "data-ozi-search-pagination", "type": "int", "empty": 10, "min": 1},
            {"name": "data-ozi-search-pagination-id", "type": "string"},
            {"name": "data-ozi-search-status", "type": "string"},
            {"name": "data-ozi-search-row-class", "type": "string"},
            {"name": "data-ozi-search-col-class", "type": "string"}
        ],
        "events": [
            {"name": "ozi:search-filtered", "detail": {"component": "'ozi-search'", "name": "string | null", "value": "string", "matched": "number", "total": "number", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "trigger", "reset", "goToPage", "getState", "setItems", "inspect"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    // registra a fatia no core: configuração resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (MANIFEST && a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();


    // ─────────────────────────────────────────────
    // [2] ESTADO POR-ELEMENTO (substitui $.data)
    // ─────────────────────────────────────────────

    // por item/grupo: { originalVisible: '0'|'1', originalInlineDisplay }
    var _itemState = new WeakMap();
    // por input: container onde o setItems() poe os itens (sobrevive a lista vazia)
    var _itemsHost = new WeakMap();

    // marca do highlight (o parser HTML guarda o nome em minusculas)
    var MARK_ATTR = '__oziSearchMark';
    var MARK_SEL  = '[__ozisearchmark]';
    // por input: estado de paginacao { pageSize, currentPage, totalPages, container, currentItems }
    var _pagination = new WeakMap();
    // por input: flag de paginacao ja inicializada
    var _paginationReady = new WeakSet();

    var _inputBound = false;


    // ─────────────────────────────────────────────
    // [3] HELPERS (puros — sem jQuery)
    // ─────────────────────────────────────────────

    function _t(key, fallback, params) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key, params);
            if (v && v !== key) return v;
        }
        return String(fallback || key).replace(/\{(\w+)\}/g, function (m, k) {
            return params && params[k] !== undefined ? params[k] : m;
        });
    }

    /**
     * [3.x S-e] Mensagem no elemento `[data-ozi-search-status="nome"]`, nome = `name` do campo, senão `id`
     * (autor, 09/12). O elemento ganha role="status" e aria-live="polite"; vazio limpa. Sem o elemento, nada.
     */
    function _status(input, msg) {
        var key = input.getAttribute('name') || input.id;
        if (!key) return;
        _queryAll('[data-ozi-search-status]').forEach(function (el) {
            if (String(el.getAttribute('data-ozi-search-status') || '').trim() !== key) return;
            if (!el.hasAttribute('role'))      el.setAttribute('role', 'status');
            if (!el.hasAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
            if (el.textContent !== msg) el.textContent = msg;
        });
    }

    function _isTrue(value) {
        var v = String(value == null ? '' : value).trim().toLowerCase();
        return value === true || value === 1 || v === 'true' || v === '1';
    }

    function _isFalse(value) {
        var v = String(value == null ? '' : value).trim().toLowerCase();
        return value === false || value === 0 || v === 'false' || v === '0';
    }

    function _escapeRegExp(str) {
        return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }

    /**
     * [3.x] Configuração do campo pela fatia do manifesto (core: atributo → pluginConf.search → padrão;
     * valor inválido avisa e usa o padrão). Sem o core (carga avulsa), lê os atributos com os mesmos
     * padrões. Chaves: min, words, no-filter, pagination (null = sem paginação).
     */
    function _conf(input) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(input, 'search') : null;
        if (c) return c;
        var flag = function (n) { return input.hasAttribute(n) && !_isFalse(input.getAttribute(n)); };
        var min  = parseInt(input.getAttribute('data-ozi-search-min'), 10);
        return {
            'match':      String(input.getAttribute('data-ozi-search-match') || '').trim() === 'any' ? 'any' : 'all',
            'min':        isNaN(min) || min < 0 ? 0 : min,
            'words':      flag('data-ozi-search-words'),
            'no-filter':  flag('data-ozi-search-no-filter'),
            'pagination': input.hasAttribute('data-ozi-search-pagination')
                ? _parsePaginationSize(input.getAttribute('data-ozi-search-pagination')) : null
        };
    }

    // heuristica equivalente ao jQuery :visible (mesma do ozi-select/ozi-toggle)
    function _isVisible(el) {
        return !!(el.offsetWidth || el.offsetHeight || (el.getClientRects && el.getClientRects().length));
    }

    // equivalente a $('<tag>', { attrs }) — so atributos HTML
    function _make(tag, attrs) {
        var el = document.createElement(tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (k) {
                if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) {
                    el.setAttribute(k, attrs[k]);
                }
            });
        }
        return el;
    }

    // normaliza seletor/Element para Element (3.x: objeto jQuery não é mais aceito, B2)
    function _toEl(x) {
        if (!x) return null;
        if (x.nodeType === 1) return x;
        if (typeof x === 'string') return document.querySelector(x);
        return null;
    }

    function _queryAll(sel, root) {
        try {
            return Array.prototype.slice.call((root || document).querySelectorAll(sel));
        } catch (e) {
            return [];
        }
    }

    function _devWarn(key, text) {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        if (h && typeof h._devWarn === 'function') h._devWarn(key, text, 'search');
    }

    /**
     * [3.x S-c] Onde a busca procura: o `data-ozi-search-container` (seletor) ou a página. Container que
     * não existe avisa (só em desenvolvimento) e devolve null: a busca fica inerte, sem cair na página toda.
     */
    function _rootOf(input) {
        if (!input.hasAttribute('data-ozi-search-container')) return document;
        var sel = String(input.getAttribute('data-ozi-search-container') || '').trim();
        var el  = null;
        try { el = sel ? document.querySelector(sel) : null; } catch (e) { el = null; }
        if (!el) {
            _devWarn('container:' + sel, {
                'pt-BR': 'data-ozi-search-container="' + sel + '": nada achado. A busca fica sem efeito.',
                'en':    'data-ozi-search-container="' + sel + '": nothing found. The search has no effect.',
                'es':    'data-ozi-search-container="' + sel + '": no se encontró nada. La búsqueda no tiene efecto.'
            });
        }
        return el;
    }

    /**
     * Resolve seletor dentro de `root` — se nao encontrar elementos diretamente,
     * tenta como nome de classe (sem o ponto). Retorna Array<Element>.
     */
    function _resolveElements(rawSelector, root) {
        rawSelector = String(rawSelector || '').trim();
        if (!rawSelector || !root) return [];

        var els = _queryAll(rawSelector, root);
        if (els.length) return els;

        var looksSimple = !/[.#\[\]:\s,>+~]/.test(rawSelector);
        if (looksSimple) els = _queryAll('.' + rawSelector, root);

        return els;
    }

    function _resolveItems(input)  { return _resolveElements(input.getAttribute('data-ozi-search'), _rootOf(input)); }
    function _resolveGroups(input) { return _resolveElements(input.getAttribute('data-ozi-search-group'), _rootOf(input)); }

    /** [3.x S-d] texto sem acento e em minúsculas ("São" → "sao"). */
    // marcas de acento combinantes U+0300..U+036F (por código, sem escape nem caractere invisível no fonte)
    var DIACRITICS = new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g');

    function _fold(s) {
        s = String(s == null ? '' : s);
        if (typeof s.normalize === 'function') s = s.normalize('NFD').replace(DIACRITICS, '');
        return s.toLowerCase();
    }

    /**
     * [3.x S-d] Texto dobrado + mapa de posições: map[i] = posição no original do i-ésimo caractere dobrado.
     * O destaque acha o termo no dobrado e marca o trecho ORIGINAL (com acento).
     */
    function _foldMap(text) {
        var out = '', map = [];
        for (var i = 0; i < text.length; i++) {
            var f = _fold(text.charAt(i));
            for (var k = 0; k < f.length; k++) { out += f.charAt(k); map.push(i); }
        }
        return { text: out, map: map };
    }

    /** Termos já dobrados, sem vazios, do maior para o menor (o destaque prefere o mais longo). */
    function _foldTerms(terms) {
        return terms.map(_fold).filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    }


    // ─────────────────────────────────────────────
    // [4] HTML / VISIBILIDADE ORIGINAL
    // ─────────────────────────────────────────────

    function _state(el) {
        var st = _itemState.get(el);
        if (!st) { st = {}; _itemState.set(el, st); }
        return st;
    }

    // [4.0.1] Desembrulha so as marcas do highlight: o resto do item (inputs,
    // listeners, conteudo trocado pelo Livewire) fica intacto. Antes regravava o
    // innerHTML guardado na 1a busca, recriando o item inteiro a cada tecla.
    function _clearHighlights(items) {
        items.forEach(function (el) {
            var marks = el.querySelectorAll(MARK_SEL);
            if (!marks.length) return;
            var parents = [];
            Array.prototype.forEach.call(marks, function (mark) {
                var p = mark.parentNode;
                if (!p) return;
                p.replaceChild(document.createTextNode(mark.textContent), mark);
                if (parents.indexOf(p) < 0) parents.push(p);
            });
            parents.forEach(function (p) { p.normalize(); });
        });
    }

    function _storeOriginalVisibility(els) {
        els.forEach(function (el) {
            var st = _state(el);
            if (st.originalVisible !== undefined) return;
            st.originalVisible       = _isVisible(el) ? '1' : '0';
            st.originalInlineDisplay = el.style.display || '';
        });
    }

    function _hide(el) { el.style.display = 'none'; }

    // mostra restaurando o display inline original memorizado (equivale a $.show())
    function _show(el) {
        var st = _itemState.get(el);
        el.style.display = st ? (st.originalInlineDisplay || '') : '';
    }

    function _restoreVisibility(els) {
        els.forEach(function (el) {
            var st       = _itemState.get(el);
            var visible  = !st || st.originalVisible !== '0';
            var display  = st ? st.originalInlineDisplay : '';
            el.style.display = visible ? (display || '') : 'none';
        });
    }


    // ─────────────────────────────────────────────
    // [5] HIGHLIGHT VIA TREEWALKER (preservado do v2.0.0)
    // ─────────────────────────────────────────────

    // [3.x S-d] recebe os termos já dobrados: acha no texto dobrado e marca o trecho original (com acento)
    function _applyHighlight(element, terms, highlightClass) {
        if (!terms.length) return;
        var regex = new RegExp(terms.map(_escapeRegExp).join('|'), 'g');
        var root = element;
        if (!root) return;

        var blocked = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA'];

        var walker = document.createTreeWalker(
            root,
            NodeFilter.SHOW_TEXT,
            {
                acceptNode: function (node) {
                    var parent = node.parentElement;
                    if (!parent) return NodeFilter.FILTER_REJECT;
                    if (blocked.indexOf(parent.tagName) > -1) return NodeFilter.FILTER_REJECT;
                    if (parent.hasAttribute(MARK_ATTR)) return NodeFilter.FILTER_REJECT;
                    if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                    return NodeFilter.FILTER_ACCEPT;
                }
            }
        );

        var nodes = [];
        var node;
        while ((node = walker.nextNode())) nodes.push(node);

        // [4.0.1] Monta por nos (texto + <span> com textContent), nunca por
        // innerHTML: o texto do item e texto, mesmo quando parece HTML.
        nodes.forEach(function (textNode) {
            var text = textNode.nodeValue;
            var fm   = _foldMap(text);
            regex.lastIndex = 0;
            if (!regex.test(fm.text)) return;
            regex.lastIndex = 0;

            var frag = document.createDocumentFragment();
            var last = 0, m;
            while ((m = regex.exec(fm.text)) !== null) {
                if (!m[0]) { regex.lastIndex++; continue; }
                // posições no original: início do 1º caractere; fim = início do próximo (leva os acentos
                // combinantes que vêm depois da letra)
                var s = fm.map[m.index];
                var endF = m.index + m[0].length;
                var e = endF < fm.map.length ? fm.map[endF] : text.length;
                if (s < last) continue;
                if (s > last) frag.appendChild(document.createTextNode(text.slice(last, s)));
                var mark = document.createElement('span');
                mark.setAttribute(MARK_ATTR, '');
                mark.className   = highlightClass;
                mark.textContent = text.slice(s, e);
                frag.appendChild(mark);
                last = e;
            }
            if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));

            if (textNode.parentNode) textNode.parentNode.replaceChild(frag, textNode);
        });
    }


    // ─────────────────────────────────────────────
    // [6] GRUPOS
    // ─────────────────────────────────────────────

    function _updateGroups(groups, items) {
        if (!groups.length || !items.length) return;
        groups.forEach(function (group) {
            var st = _itemState.get(group);
            if (st && st.originalVisible === '0') { _hide(group); return; }
            // Um item conta como "visivel para o grupo" pela decisao que o motor
            // acabou de tomar (style.display do proprio item), NAO por _isVisible():
            // se o grupo estava oculto de uma busca anterior, o item recem-exibido
            // ainda tem o ancestral em display:none e _isVisible() retornaria false
            // (chicken-egg). Isso corrige um bug latente da v1, onde um grupo ocultado
            // nunca reaparecia ao ampliar a busca ($(item).is(':visible') dependia do
            // ancestral). Itens originalmente ocultos ja foram _hide()'d acima.
            var hasVisible = items.some(function (item) {
                return group.contains(item) && item.style.display !== 'none';
            });
            if (hasVisible) _show(group); else _hide(group);
        });
    }


    // ─────────────────────────────────────────────
    // [7] PAGINACAO
    // ─────────────────────────────────────────────

    function _parsePaginationSize(raw) {
        var n = parseInt(String(raw || '').trim(), 10);
        return isNaN(n) || n < 1 ? 10 : n;
    }

    function _getPaginationState(input) {
        return _pagination.get(input) || null;
    }

    function _setPaginationState(input, state) {
        _pagination.set(input, state);
    }

    function _buildPageWindows(totalPages, currentPage) {
        if (totalPages <= 7) {
            var pages = [];
            for (var i = 1; i <= totalPages; i++) pages.push(i);
            return pages;
        }
        var result = [];
        var delta  = 1;
        var left   = Math.max(2, currentPage - delta);
        var right  = Math.min(totalPages - 1, currentPage + delta);

        result.push(1);
        if (left > 2) result.push('...');
        for (var p = left; p <= right; p++) result.push(p);
        if (right < totalPages - 1) result.push('...');
        result.push(totalPages);
        return result;
    }

    function _buildPaginationNav(totalPages, currentPage, input) {
        var nav = _make('nav', { 'class': 'ozi-search-pagination', 'aria-label': _t('search.pagination', 'Paginação') });
        var ul  = _make('ul', { 'class': 'ozi-search-pagination__list' });

        function pageBtn(attrs, htmlOrText, isHtml) {
            var btn = _make('button', attrs);
            if (isHtml) btn.innerHTML = htmlOrText; else btn.textContent = htmlOrText;
            return btn;
        }

        // prev
        var prevLi  = _make('li', { 'class': 'ozi-search-pagination__item' + (currentPage === 1 ? ' is-disabled' : '') });
        prevLi.appendChild(pageBtn({
            type: 'button', 'class': 'ozi-search-pagination__btn',
            'data-ozi-page': currentPage - 1, 'aria-label': _t('search.prev', 'Anterior'),
            disabled: currentPage === 1 ? 'disabled' : false
        }, '&#8249;', true));
        ul.appendChild(prevLi);

        // paginas
        _buildPageWindows(totalPages, currentPage).forEach(function (page) {
            if (page === '...') {
                var elip = _make('li', { 'class': 'ozi-search-pagination__item is-ellipsis' });
                var span = _make('span', { 'class': 'ozi-search-pagination__ellipsis' });
                span.textContent = '...';
                elip.appendChild(span);
                ul.appendChild(elip);
                return;
            }
            var isCurrent = page === currentPage;
            var li = _make('li', { 'class': 'ozi-search-pagination__item' + (isCurrent ? ' is-active' : '') });
            li.appendChild(pageBtn({
                type: 'button',
                'class': 'ozi-search-pagination__btn' + (isCurrent ? ' is-active' : ''),
                'data-ozi-page': page,
                'aria-label': _t('search.page', 'Página') + ' ' + page,
                'aria-current': isCurrent ? 'page' : false
            }, String(page), false));
            ul.appendChild(li);
        });

        // next
        var nextLi = _make('li', { 'class': 'ozi-search-pagination__item' + (currentPage === totalPages ? ' is-disabled' : '') });
        nextLi.appendChild(pageBtn({
            type: 'button', 'class': 'ozi-search-pagination__btn',
            'data-ozi-page': currentPage + 1, 'aria-label': _t('search.next', 'Próxima'),
            disabled: currentPage === totalPages ? 'disabled' : false
        }, '&#8250;', true));
        ul.appendChild(nextLi);

        nav.appendChild(ul);

        // clique delegado no nav (nav e removido/recriado a cada render — sem leak)
        nav.addEventListener('click', function (e) {
            var btn = e.target.closest ? e.target.closest('[data-ozi-page]') : null;
            if (!btn || !nav.contains(btn)) return;
            var page = Number(btn.getAttribute('data-ozi-page'));
            if (!page || page < 1 || page > totalPages) return;
            _goToPage(input, page);
        });

        return nav;
    }

    function _renderPagination(input, visibleItems, pageSize, currentPage) {
        var state = _getPaginationState(input);
        if (!state) return;

        var container  = state.container;
        var total      = visibleItems.length;
        var totalPages = Math.max(1, Math.ceil(total / pageSize));

        currentPage       = Math.max(1, Math.min(currentPage, totalPages));
        state.currentPage = currentPage;
        state.totalPages  = totalPages;
        _setPaginationState(input, state);

        // mostra/oculta itens da pagina
        var start = (currentPage - 1) * pageSize;
        var end   = start + pageSize;
        visibleItems.forEach(function (el, index) {
            if (index >= start && index < end) _show(el); else _hide(el);
        });

        // nav
        Array.prototype.slice.call(container.querySelectorAll('.ozi-search-pagination'))
            .forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        if (totalPages > 1) container.appendChild(_buildPaginationNav(totalPages, currentPage, input));
    }

    function _goToPage(input, page) {
        var state = _getPaginationState(input);
        if (!state) return;
        _renderPagination(input, state.currentItems, state.pageSize, page);
    }

    function _initPagination(input, allItems) {
        if (!input.hasAttribute('data-ozi-search-pagination')) return false;

        var pageSize    = _conf(input).pagination || 10;   // [3.x] padrão e aviso pelo manifesto
        var containerId = String(input.getAttribute('data-ozi-search-pagination-id') || '').trim();

        if (!containerId) {
            console.warn('[OZI:search] data-ozi-search-pagination-id é obrigatório com paginação.');
            return false;
        }

        var container = document.getElementById(containerId);
        if (!container) {
            console.warn('[OZI:search] container não encontrado: #' + containerId);
            return false;
        }

        _setPaginationState(input, {
            pageSize:     pageSize,
            currentPage:  1,
            totalPages:   1,
            container:    container,
            currentItems: allItems
        });

        _renderPagination(input, allItems, pageSize, 1);
        return true;
    }

    function _updatePagination(input, visibleItems) {
        var state = _getPaginationState(input);
        if (!state) return false;
        state.currentItems = visibleItems;
        _setPaginationState(input, state);
        _renderPagination(input, visibleItems, state.pageSize, 1);
        return true;
    }

    function _initPaginationInScope(root) {
        var scope = (root && root.querySelectorAll) ? root : document;

        var inputs = Array.prototype.slice.call(scope.querySelectorAll('[data-ozi-search][data-ozi-search-pagination]'));

        // addBack: o proprio root pode ser o input
        if (root && root.nodeType === 1 && root.matches &&
            root.matches('[data-ozi-search][data-ozi-search-pagination]') &&
            inputs.indexOf(root) === -1) {
            inputs.push(root);
        }

        inputs.forEach(function (input) {
            if (_paginationReady.has(input)) return;
            _paginationReady.add(input);

            var items = _resolveItems(input);
            if (!items.length) return;

            items.forEach(_show);
            _storeOriginalVisibility(items);
            _initPagination(input, items);
        });
    }


    // ─────────────────────────────────────────────
    // [8] EMIT — contrato v2, sem dual-dispatch
    // ─────────────────────────────────────────────

    function _emit(input, query, matched, total, source) {
        // [3.x] sem `query`: o termo é o `value` (lista de porte, item 7)
        var detail = {
            component: 'ozi-search',
            name:      input.getAttribute('name') || input.id || null,
            value:     query,
            matched:   matched,
            total:     total,
            source:    source || 'user'
        };

        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(input, 'ozi:search-filtered', detail);
        } else if (typeof CustomEvent === 'function') {
            input.dispatchEvent(new CustomEvent('ozi:search-filtered', { bubbles: true, detail: detail }));
        }
    }


    // ─────────────────────────────────────────────
    // [9] MOTOR PRINCIPAL — filtro/highlight (logica v2.0.0)
    // source: 'user' (digitacao) | 'api' (trigger/reset/setItems)
    // ─────────────────────────────────────────────

    function _filter(input, source) {
        // [3.x] pela configuração resolvida (manifesto); -words/-no-filter pela presença (B25)
        var conf      = _conf(input);
        var minLength = conf.min || 0;
        var words     = conf.words === true;
        var noFilter  = conf['no-filter'] === true;

        var highlightRaw     = input.getAttribute('data-ozi-search-highlight');
        var highlightEnabled = highlightRaw !== null && !_isFalse(highlightRaw);
        var highlightClass   = (highlightRaw === null || highlightRaw === '' || _isTrue(highlightRaw))
            ? 'ozi-search-highlight'
            : String(highlightRaw).trim();

        var hasPagination = input.getAttribute('data-ozi-search-pagination') !== null;

        var items  = _resolveItems(input);
        var groups = _resolveGroups(input);

        if (!items.length) { _status(input, ''); return; }

        // init paginacao na primeira execucao
        if (hasPagination && !_getPaginationState(input)) {
            _initPagination(input, items);
        }

        _clearHighlights(items);
        _storeOriginalVisibility(items);
        _storeOriginalVisibility(groups);

        var value = String(input.value || '').trim();

        // busca vazia ou abaixo do minimo — restaura ([3.x S-e] abaixo do mínimo avisa no -status)
        if (value === '' || value.length < minLength) {
            _restoreVisibility(items);
            _restoreVisibility(groups);
            if (hasPagination) _updatePagination(input, items);
            _status(input, value === '' ? '' : _t('search.min', 'Digite ao menos {min} caracteres.', { min: minLength }));

            _emit(input, value, items.length, items.length, source);
            return;
        }

        // [3.x S-d] tudo comparado sem acento; [S-a] com -words, todas as palavras (E), ou qualquer
        // uma com data-ozi-search-match="any"
        var terms = _foldTerms(words ? value.split(/\s+/) : [value]);
        var any   = conf.match === 'any';

        if (!terms.length) {
            _restoreVisibility(items);
            _restoreVisibility(groups);
            if (hasPagination) _updatePagination(input, items);
            _status(input, '');
            return;
        }

        var hits = function (text) {
            var t = _fold(text);
            var has = function (w) { return t.indexOf(w) > -1; };
            return any ? terms.some(has) : terms.every(has);
        };

        // modo sem filtro — so highlight
        if (noFilter) {
            _restoreVisibility(items);
            _restoreVisibility(groups);
            if (highlightEnabled) {
                items.filter(_isVisible).forEach(function (el) {
                    _applyHighlight(el, terms, highlightClass);
                });
            }
            _status(input, '');
            _emit(input, value, items.length, items.length, source);
            return;
        }

        // filtra
        var matched = [];

        items.forEach(function (item) {
            var st = _itemState.get(item);
            if (st && st.originalVisible === '0') { _hide(item); return; }

            if (hits(item.textContent)) {
                _show(item);
                if (highlightEnabled) _applyHighlight(item, terms, highlightClass);
                matched.push(item);
            } else {
                _hide(item);
            }
        });

        _updateGroups(groups, items);
        if (hasPagination) _updatePagination(input, matched);
        _status(input, matched.length ? '' : _t('search.empty', 'Nenhum resultado.'));

        _emit(input, value, matched.length, items.length, source);
    }


    // ─────────────────────────────────────────────
    // [10] DELEGACAO NATIVA — input no document
    // ─────────────────────────────────────────────

    /** [3.x] filtra de novo todo campo com termo digitado (conteúdo novo: morph, ozi-load). */
    function _refilter() {
        _queryAll('[data-ozi-search]').forEach(function (input) {
            if (String(input.value || '').trim() !== '') _filter(input, 'api');
        });
    }

    function _bindInput() {
        if (_inputBound) return;
        _inputBound = true;
        document.addEventListener('input', function (e) {
            var input = (e.target && e.target.closest) ? e.target.closest('[data-ozi-search]') : null;
            if (!input) return;
            _filter(input, 'user');
        });
    }


    // ─────────────────────────────────────────────
    // [11] API PUBLICA — OZI.components.search
    // ─────────────────────────────────────────────

    var searchAPI = {

        init: function (root) {
            _initPaginationInScope(root);
        },

        trigger: function (selectorOrEl, query) {
            var input = _toEl(selectorOrEl);
            if (!input) return;
            var q = query !== undefined ? String(query) : input.value;
            input.value = q;
            _filter(input, 'api');
        },

        reset: function (selectorOrEl) {
            var input = _toEl(selectorOrEl);
            if (!input) return;
            input.value = '';
            _filter(input, 'api');
        },

        goToPage: function (selectorOrEl, page) {
            var input = _toEl(selectorOrEl);
            if (!input) return;
            _goToPage(input, page);
        },

        getState: function (selectorOrEl) {
            var input = _toEl(selectorOrEl);
            if (!input) return null;
            return _getPaginationState(input);
        },

        /* [4.1.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura */
        inspect: function (el) {
            if (!el || !el.hasAttribute || !el.hasAttribute('data-ozi-search')) return { mounted: false };
            var items = _resolveItems(el);
            var shown = items.filter(function (it) { return it.style.display !== 'none' && !it.hidden; }).length;
            var pg    = _getPaginationState(el);
            var out   = { mounted: _inputBound, state: { query: String(el.value || ''), items: items.length, visible: shown,
                          pagination: pg ? { page: pg.currentPage, pages: pg.totalPages, pageSize: pg.pageSize } : null } };
            // [3.x S-c] container que não existe: a busca está inerte
            if (el.hasAttribute('data-ozi-search-container') && !_rootOf(el)) {
                out.problems = [{ code: 'container-not-found', message: 'data-ozi-search-container="' + el.getAttribute('data-ozi-search-container') + '" → 0' }];
            } else if (!items.length) {
                out.problems = [{ code: 'no-items', message: 'data-ozi-search="' + el.getAttribute('data-ozi-search') + '" → 0' }];
            }
            return out;
        },

        setItems: function (selectorOrEl, items) {
            var input = _toEl(selectorOrEl);
            if (!input) return;

            var rawSelector = String(input.getAttribute('data-ozi-search') || '').trim();
            if (!rawSelector) return;

            // [3.x S-c] o setItems() cria os itens pela classe: seletor composto avisa (antes, calado)
            if (!/^\.?[\w-]+$/.test(rawSelector)) {
                _devWarn('setitems-selector:' + rawSelector, {
                    'pt-BR': 'setItems(): data-ozi-search="' + rawSelector + '" não é uma classe simples (.item); os itens não são trocados.',
                    'en':    'setItems(): data-ozi-search="' + rawSelector + '" is not a plain class (.item); the items are not replaced.',
                    'es':    'setItems(): data-ozi-search="' + rawSelector + '" no es una clase simple (.item); los ítems no se reemplazan.'
                });
                return;
            }
            var itemClass = rawSelector.charAt(0) === '.' ? rawSelector.slice(1) : rawSelector;

            // [3.x S-c] com data-ozi-search-container, os itens vivem nele; sem ele, como na 2.x: o pai do
            // 1º item da página (lembrado por input: depois de uma lista vazia não há item para achar o pai)
            var container, existing;
            if (input.hasAttribute('data-ozi-search-container')) {
                container = _rootOf(input);
                if (!container) return;
                existing = _queryAll('.' + itemClass, container);
            } else {
                existing  = _queryAll('.' + itemClass);
                container = existing.length ? existing[0].parentNode : _itemsHost.get(input);
                if (!container || !container.isConnected) return;
                _itemsHost.set(input, container);
            }

            existing.forEach(function (el) { if (el.parentNode) el.parentNode.removeChild(el); });

            // [3.x S-f] item em array (ou { cols: [...] }) vira linha com uma <div> por coluna; classes por
            // data-ozi-search-row-class e data-ozi-search-col-class (uma para todas, ou uma por coluna
            // separadas por vírgula); texto sempre por textContent
            var rowClass = String(input.getAttribute('data-ozi-search-row-class') || '').trim();
            var colClass = String(input.getAttribute('data-ozi-search-col-class') || '').split(',').map(function (c) { return c.trim(); });
            var addClasses = function (el, cls) {
                String(cls || '').split(/\s+/).forEach(function (c) { if (c) el.classList.add(c); });
            };

            var list = Array.isArray(items) ? items : [];
            for (var i = 0; i < list.length; i++) {
                var item = list[i];
                var cols = Array.isArray(item) ? item : (item && Array.isArray(item.cols) ? item.cols : null);
                var div  = document.createElement('div');
                div.className = itemClass;
                if (cols) {
                    addClasses(div, rowClass);
                    for (var c = 0; c < cols.length; c++) {
                        var col = document.createElement('div');
                        addClasses(col, colClass.length > 1 ? colClass[c] : colClass[0]);
                        col.textContent = cols[c] == null ? '' : String(cols[c]);
                        div.appendChild(col);
                    }
                } else {
                    div.textContent = typeof item === 'string' ? item : (item && (item.label || item.text)) || String(item);
                }
                container.appendChild(div);
            }

            _paginationReady.delete(input);
            _pagination.delete(input);
            _initPaginationInScope(input);
            searchAPI.trigger(selectorOrEl, input.value || '');
        }
    };


    // ─────────────────────────────────────────────
    // [12] EXPOSICAO + BOOT
    // ─────────────────────────────────────────────

    // [3.x] atribuído já no carregamento (a ficha ozi-search.plugin.js registra no OZI.ready e não cai
    // mais no window.OziSearch); o _boot repete por segurança
    if (window.OZI && window.OZI.components) window.OZI.components.search = searchAPI;

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0. A compat
    // zldConf.zldHooks saiu (o HTML do ozi-load passa pelo OZI.hooks.afterRender, com replay no core).
    (function () {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._aliasProp) ? window.OZI.helpers : window.OziHelpers;
        var get = function () { return searchAPI; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziSearch', 'window.OziSearch', 'OZI.components.search', get, 'search');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziSearch')) {
            Object.defineProperty(window, 'OziSearch', { get: get, enumerable: false, configurable: true });
        }
    })();

    function _boot() {
        _bindInput();
        searchAPI.init();

        var OZI = window.OZI;

        // namespace defensivo
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.search = searchAPI;
        }

        // OZI.hooks.afterRender — re-init de paginacao em conteudo dinamico
        // [3.x, achado do anel 2] e o filtro de novo: o morph do Livewire (ou o HTML novo do ozi-load) traz a lista
        // sem o display:none e sem o destaque. Todo campo com termo digitado filtra outra vez (source 'api').
        if (OZI && OZI.hooks && OZI.hooks.afterRender &&
            typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:search', function (root) {
                searchAPI.init(root);
                _refilter();
            });
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
