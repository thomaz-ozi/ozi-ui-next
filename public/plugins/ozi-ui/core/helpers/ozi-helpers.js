/**
 *  ------------------------------------------
 *  ozi-helpers
 *  ------------------------------------------
 *  Ver: 1.2.0
 *  2026-11-18
 *
 *
 *
 * Responsabilidade:
 *   - Prover funcoes puras e reutilizaveis para todos os plugins
 *   - Sem estado proprio, sem DOM persistente, sem dependencia de outros modules
 *   - Ponto unico de emissao de eventos do contrato v2 (emit)
 *
 * NAO faz:
 *   - Nao acessa OZI.modules.* nem OZI.components.*
 *   - Nao depende de OZI.conf (recebe o que precisa por parametro)
 *   - Nao manipula DOM de forma persistente
 *
 * Dependencias: NENHUMA — zero jQuery (contrato de camadas v2).
 *   Funcoes que recebem elemento aceitam Element nativo OU objeto jQuery
 *   (normalizacao interna via toElement) para conviver com plugins v1
 *   durante a migracao F2.
 * Consumido por: ozi.js (window.OziHelpers → OZI.helpers)
 * Usado por: todos os plugins
 *
 * Changelog:
 *   - 3.x (2026-12-24, K5 camada 2, ponto 5e): popover(el, { field, box, upEl, onLost, onClosed }) — a lista aberta
 *       junto do campo, no top layer (Popover API; sem ela, absolute): abrir para cima (S7), fechar quando o campo
 *       sai da vista (S8), acompanhar resize/rolagem só enquanto aberta. Era código copiado no select e no
 *       autocomplete; os dois passam a usar, e o ozi-time nasce com ele.
 *   - 3.x (2026-12-16, K1/B8): instancesIn(root) — as instâncias de todos os registros montadas em `root` ou dentro
 *       dele (base do OZI.destroy(root)).
 *   - 3.x (2026-12-12, porte do editor, E3): registry(attrs, tag) aceita uma lista de atributos de chave (o editor
 *       tem `data-ozi-editor-html` e `-md`): a chave é a do 1º atributo presente, e a ordem segue o documento.
 *   - 3.x (2026-12-11): registry(attr, tag) — instância por elemento (B9, decidido 01/12): WeakMap
 *       elemento → instância, o DOM dá a ordem (get('chave') = a 1ª, getAll('chave') = todas, getAll() = todas
 *       as montadas); sweep() destrói a instância cujo elemento saiu do DOM sem destroy; warnSameForm() avisa
 *       chave repetida no mesmo <form> (autor 11/12). Usado pelo select e pelo autocomplete; o editor entra no porte.
 *   - 3.x (2026-12-11): highlight(root, terms, { className }) e unhighlight(root) — destaque do termo comum
 *       (#49 A9, D10): <mark data-ozi-mark> montado por nós de texto (nunca innerHTML), sem acento e sem
 *       maiúscula, o mais longo primeiro; o unhighlight só desembrulha as próprias marcas. Veio do search
 *       (S-d), que passa a usar; o autocomplete também.
 *   - 3.x (2026-12-08, versão = a do pacote, #57): avisos de desenvolvimento internos
 *       _devWarn(key, text, tag), _renamed(old, new, tag), _aliasProp(target, prop, …): uma vez
 *       por chave, só em desenvolvimento (OziAttrs.enabled()), pt-BR/en/es. Base dos apelidos com
 *       aviso da 3.x (#35, #40 B37/B11, #44). O ozi-assets.js já usa.
 *   - v1.2.0: [PERF] icon(): (1) cache da Promise por URL — o mesmo icone em
 *       varias instancias e pedidos simultaneos viram UMA requisicao (falha
 *       nao fica no cache); (2) pacote por plugin `svg/icons.json` (editor,
 *       audio; gerado por tools/build-icons.mjs): 1 requisicao no lugar de
 *       uma por icone, com fallback pro arquivo avulso quando o nome nao esta
 *       no pacote ou o pacote nao veio. `OZI.conf.core.iconBundle = false`
 *       desliga o pacote (host que substituiu um icon-*.svg avulso).
 *       Assinatura e saida no DOM iguais. Medido: aceite do audio 23 → 1
 *       pedido de icone; editor com tabela 28 → 1.
 *   - v1.1.0: [V2-F1] Dependencia de jQuery removida por completo:
 *       - toElement(x) — normaliza Element | jQuery | seletor string
 *       - parseBool/parseInt/icon aceitam Element ou jQuery
 *       - emit(el, name, detail) — ponto unico de CustomEvent do contrato v2
 *         (bubbles: true, payload em detail; ver docs/ozi-ui-v2-contratos.md)
 *       - runBatch DEPRECIADO para v2 (mantido funcional p/ plugins v1;
 *         agora aceita tambem NodeList/Array sem jQuery)
 *   - v1.0.2: guard singleton; parseInt renomeado internamente p/ parseIntAttr;
 *     runBatch com guard graceful; guard typeof fetch no icon()
 */

(function (window, document) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD — singleton
    // ---------------------------------------------

    if (window.OziHelpers) return;


    // ---------------------------------------------
    // [2] NORMALIZACAO DE ELEMENTO
    // Ponte de transicao v1/v2: toda funcao que recebe
    // elemento aceita Element nativo, objeto jQuery ou
    // seletor string.
    // ---------------------------------------------

    /**
     * toElement(x)
     * Normaliza para Element nativo.
     *
     * @param {Element|jQuery|string|null} x
     * @returns {Element|null}
     *
     * @example
     * toElement(document.getElementById('a')) // Element
     * toElement($('#a'))                      // Element (primeiro do set)
     * toElement('#a')                         // Element via querySelector
     */
    function toElement(x) {
        if (!x) return null;
        if (x.nodeType === 1 || x.nodeType === 9) return x;          // Element | Document
        if (typeof x === 'string') return document.querySelector(x); // seletor
        if (typeof x.jquery === 'string' || (x.length !== undefined && x[0] && x[0].nodeType === 1)) {
            return x[0] || null;                                     // jQuery / array-like
        }
        return null;
    }


    /**
     * toElements(x)
     * Normaliza para Array<Element>.
     * Aceita Element, NodeList, Array, jQuery, seletor string.
     *
     * @param {*} x
     * @returns {Element[]}
     */
    function toElements(x) {
        if (!x) return [];
        if (x.nodeType === 1) return [x];
        if (typeof x === 'string') return Array.prototype.slice.call(document.querySelectorAll(x));
        if (x.length !== undefined) {
            return Array.prototype.slice.call(x).filter(function (el) {
                return el && el.nodeType === 1;
            });
        }
        return [];
    }


    // ---------------------------------------------
    // [3] PARSERS DE ATRIBUTO HTML
    // Leitura segura de atributos com fallback.
    // ---------------------------------------------

    function _attr(el, attrName) {
        el = toElement(el);
        if (!el || typeof el.getAttribute !== 'function') return null;
        return el.getAttribute(attrName);
    }

    /**
     * parseBool(el, attrName, fallback?)
     * Le atributo HTML e converte para boolean.
     * Aceita: 'true'|'1'|'yes'|'on' -> true
     *         'false'|'0'|'no'|'off' -> false
     *
     * @param {Element|jQuery} el
     * @param {string} attrName
     * @param {boolean} [fallback=false]
     * @returns {boolean}
     */
    function parseBool(el, attrName, fallback) {
        if (fallback === undefined) fallback = false;
        var raw = _attr(el, attrName);
        if (raw === undefined || raw === null) return fallback;
        var val = String(raw).trim().toLowerCase();
        if (val === 'true'  || val === '1' || val === 'yes' || val === 'on')  return true;
        if (val === 'false' || val === '0' || val === 'no'  || val === 'off') return false;
        return fallback;
    }


    /**
     * parseIntAttr(el, attrName, fallback?)
     * Le atributo HTML e converte para inteiro.
     *
     * @param {Element|jQuery} el
     * @param {string} attrName
     * @param {number} [fallback=0]
     * @returns {number}
     */
    function parseIntAttr(el, attrName, fallback) {
        if (fallback === undefined) fallback = 0;
        var raw = _attr(el, attrName);
        if (raw === undefined || raw === null || raw === '') return fallback;
        var parsed = window.parseInt(raw, 10);
        return isNaN(parsed) ? fallback : parsed;
    }


    /**
     * parseList(raw)
     * Converte string separada por virgula em array limpo.
     * Se ja for array, retorna copia.
     *
     * @param {string|Array} raw
     * @returns {string[]}
     *
     * @example
     * parseList('bold, italic, underline') // ['bold', 'italic', 'underline']
     * parseList(['a', 'b'])                // ['a', 'b']
     * parseList('')                        // []
     */
    function parseList(raw) {
        if (!raw) return [];
        if (Array.isArray(raw)) return raw.slice();
        return String(raw).split(',')
            .map(function (s) { return s.trim(); })
            .filter(function (s) { return s.length > 0; });
    }


    // ---------------------------------------------
    // [4] IDENTIFICADORES
    // ---------------------------------------------

    var _idCounter = 0;

    /**
     * generateId(prefix?)
     * Gera ID unico crescente para uso no DOM.
     *
     * @param {string} [prefix='ozi']
     * @returns {string}
     *
     * @example
     * generateId('select') // 'select-1', 'select-2', ...
     * generateId()         // 'ozi-1'
     */
    function generateId(prefix) {
        return (prefix || 'ozi') + '-' + (++_idCounter);
    }


    /**
     * normalizeDomId(value)
     * Sanitiza string para uso seguro como ID ou seletor CSS.
     *
     * @param {string} value
     * @returns {string}
     *
     * @example
     * normalizeDomId('Meu Campo!')  // 'meu-campo'
     * normalizeDomId('user email')  // 'user-email'
     */
    function normalizeDomId(value) {
        if (!value) return '';
        return String(value)
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_]+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-|-$/g, '');
    }


    /**
     * safeById(id)
     * Retorna elemento por ID de forma segura (null se nao existir).
     *
     * @param {string} id
     * @returns {Element|null}
     */
    function safeById(id) {
        if (!id) return null;
        return document.getElementById(String(id).replace(/^#/, '')) || null;
    }


    // ---------------------------------------------
    // [5] STRING
    // ---------------------------------------------

    /**
     * normalize(str)
     * NFD + remove diacriticos + lowercase.
     * Usado para busca e comparacao sem acentos.
     *
     * @param {string} str
     * @returns {string}
     *
     * @example
     * normalize('São Paulo') // 'sao paulo'
     * normalize('Ação 2036')  // 'acao 2036'
     */
    function normalize(str) {
        if (!str) return '';
        // [3.x, achado do porte do ozi-suggest 10/12] a classe era [0300-036f] (sem o \u, desde a v2-F1):
        // apagava os caracteres 0, 3, 6 e f e deixava os acentos
        return String(str)
            .normalize('NFD')
            .replace(new RegExp('[' + String.fromCharCode(0x300) + '-' + String.fromCharCode(0x36f) + ']', 'g'), '')
            .toLowerCase();
    }


    /**
     * escapeRegExp(str)
     * Escapa caracteres especiais para uso em RegExp.
     *
     * @param {string} str
     * @returns {string}
     */
    function escapeRegExp(str) {
        if (!str) return '';
        return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }


    // ---------------------------------------------
    // [5b] DESTAQUE DO TERMO — 3.x (#49 A9, D10: uma peça só, usada pelo search e pelo autocomplete)
    // ---------------------------------------------

    // marca das <mark> deste helper: o unhighlight só desembrulha as próprias (nunca um <mark> do app)
    var MARK_ATTR = 'data-ozi-mark';
    var MARK_SKIP = ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'TEMPLATE'];

    /** Texto dobrado + mapa: map[i] = posição no original do i-ésimo caractere dobrado ("São" → "sao", [0,1,2]). */
    function _foldMap(text) {
        var out = '', map = [];
        for (var i = 0; i < text.length; i++) {
            var f = normalize(text.charAt(i));
            for (var k = 0; k < f.length; k++) { out += f.charAt(k); map.push(i); }
        }
        return { text: out, map: map };
    }

    /**
     * unhighlight(root)
     * Desembrulha só as <mark data-ozi-mark> dentro de `root` (e o próprio texto volta a um nó só). O resto do
     * conteúdo (inputs, listeners, o que o Livewire trocou) fica intacto.
     *
     * @param {Element} root
     * @returns {number} quantas marcas saíram
     */
    function unhighlight(root) {
        root = toElement(root);
        if (!root || !root.querySelectorAll) return 0;
        var marks = root.querySelectorAll('mark[' + MARK_ATTR + ']');
        var parents = [];
        Array.prototype.forEach.call(marks, function (mark) {
            var p = mark.parentNode;
            if (!p) return;
            p.replaceChild(document.createTextNode(mark.textContent), mark);
            if (parents.indexOf(p) < 0) parents.push(p);
        });
        parents.forEach(function (p) { p.normalize(); });
        return marks.length;
    }

    /**
     * highlight(root, terms, options?)
     * Marca o termo procurado no texto de `root` com <mark data-ozi-mark class="…">. Acha sem acento e sem
     * maiúscula ("sao" marca "São", com o acento original); vários termos, o mais longo primeiro. Monta por nós de
     * texto (nunca innerHTML): texto que parece HTML continua texto. Pula script/style/textarea/template e o texto
     * dentro de qualquer <mark> (o do app também); chamar de novo com outro termo desfaz o destaque anterior antes.
     *
     * @param {Element}         root
     * @param {string|string[]} terms        termo ou lista de termos (vazios são ignorados)
     * @param {Object}          [options]
     * @param {string}          [options.className]  classe da <mark> (a do plugin: ozi-search-highlight…)
     * @returns {number} quantas marcas foram postas
     *
     * @example
     * OZI.helpers.highlight(el, 'sao', { className: 'ozi-autocomplete-mark' })
     * // <span>…<mark data-ozi-mark class="ozi-autocomplete-mark">São</mark> Paulo</span>
     */
    function highlight(root, terms, options) {
        root = toElement(root);
        if (!root || !root.ownerDocument) return 0;
        unhighlight(root);
        options = options || {};
        var list = (Array.isArray(terms) ? terms : [terms])
            .map(function (t) { return normalize(t == null ? '' : String(t)).trim(); })
            .filter(Boolean)
            .sort(function (a, b) { return b.length - a.length; });
        if (!list.length) return 0;
        var regex = new RegExp(list.map(escapeRegExp).join('|'), 'g');
        var cls = options.className ? String(options.className) : '';

        var walker = root.ownerDocument.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: function (node) {
                var parent = node.parentElement;
                if (!parent) return NodeFilter.FILTER_REJECT;
                if (MARK_SKIP.indexOf(parent.tagName) > -1) return NodeFilter.FILTER_REJECT;
                if (parent.closest('mark')) return NodeFilter.FILTER_REJECT;   // nunca <mark> dentro de <mark> (nem no do app)
                if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
                return NodeFilter.FILTER_ACCEPT;
            }
        });
        var nodes = [], node;
        while ((node = walker.nextNode())) nodes.push(node);

        var count = 0;
        nodes.forEach(function (textNode) {
            var text = textNode.nodeValue;
            var fm = _foldMap(text);
            regex.lastIndex = 0;
            if (!regex.test(fm.text)) return;
            regex.lastIndex = 0;
            var frag = root.ownerDocument.createDocumentFragment();
            var last = 0, m;
            while ((m = regex.exec(fm.text)) !== null) {
                if (!m[0]) { regex.lastIndex++; continue; }
                // posições no original: início do 1º caractere; fim = início do próximo (leva os acentos
                // combinantes que vêm depois da letra)
                var s = fm.map[m.index];
                var endF = m.index + m[0].length;
                var e = endF < fm.map.length ? fm.map[endF] : text.length;
                if (s < last) continue;
                if (s > last) frag.appendChild(root.ownerDocument.createTextNode(text.slice(last, s)));
                var mark = root.ownerDocument.createElement('mark');
                mark.setAttribute(MARK_ATTR, '');
                if (cls) mark.className = cls;
                mark.textContent = text.slice(s, e);
                frag.appendChild(mark);
                count++;
                last = e;
            }
            if (last < text.length) frag.appendChild(root.ownerDocument.createTextNode(text.slice(last)));
            if (textNode.parentNode) textNode.parentNode.replaceChild(frag, textNode);
        });
        return count;
    }


    // ---------------------------------------------
    // [5c] REGISTRO DE INSTÂNCIAS — 3.x (B9, decidido 01/12; A3, E3)
    // ---------------------------------------------
    // Instância por ELEMENTO (WeakMap), não por chave. A chave (data-ozi-x="chave") vira nome do campo e atalho
    // de busca, e pode repetir na página. O DOM é a fonte da ordem: get('chave') = a 1ª montada da página,
    // getAll('chave') = todas dessa chave, getAll() = todas as montadas, sempre na ordem do documento.
    // A lista forte `live` existe só para a varredura: instância cujo elemento saiu do DOM sem destroy
    // (re-render, wire:navigate) é destruída no próximo init, o que solta os ouvintes da window que a
    // prenderiam viva. Chave repetida no MESMO <form> monta, mas avisa (em desenvolvimento): no envio os
    // dois parecem o mesmo campo.

    var REG_MSG = {
        'pt-BR': 'a chave "{key}" se repete no mesmo <form> ({n} elementos): todos montam, mas no envio parecem o mesmo campo. Use chaves diferentes dentro do form.',
        en:      'key "{key}" repeats in the same <form> ({n} elements): all of them mount, but on submit they look like the same field. Use different keys inside the form.',
        es:      'la clave "{key}" se repite en el mismo <form> ({n} elementos): todos se montan, pero al enviar parecen el mismo campo. Use claves distintas dentro del form.'
    };

    /**
     * registry(attr, tag) — registro de instâncias de um plugin.
     * @param {string|string[]} attr  atributo da chave (ex.: 'data-ozi-select'); lista quando a chave pode vir em
     *                                mais de um (editor: ['data-ozi-editor-html', 'data-ozi-editor-md'])
     * @param {string} tag   nome do plugin nos avisos (ex.: 'select')
     * @returns {{ keyOf, set, remove, of, get, getAll, sweep, sameForm, warnSameForm }}
     */
    // [3.x B8, K1] todos os registros, para o OZI.destroy(root) achar as instâncias de dentro de um elemento
    var _registries = [];

    /** Instâncias montadas em `root` ou dentro dele, de todos os registros: [{ el, inst }]. */
    function instancesIn(root) {
        var out = [];
        if (!root || (root.nodeType !== 1 && root.nodeType !== 9)) return out;
        _registries.forEach(function (getLive) {
            getLive().forEach(function (r) {
                if (r.el === root || (root.contains && root.contains(r.el))) out.push({ el: r.el, inst: r.inst });
            });
        });
        return out;
    }

    function registry(attr, tag) {
        var map   = new WeakMap();
        var live  = [];   // [{ el, inst }]
        _registries.push(function () { return live; });
        var attrs = [].concat(attr);
        var sel   = attrs.map(function (a) { return '[' + a + ']'; }).join(', ');

        function keyOf(el) {
            if (!el || !el.getAttribute) return '';
            for (var i = 0; i < attrs.length; i++) {
                if (el.hasAttribute(attrs[i])) return String(el.getAttribute(attrs[i]) || '').trim();
            }
            return '';
        }
        function of(el) {
            return (el && el.nodeType === 1 && map.get(el)) || null;
        }
        /** Montadas na ordem do documento; com chave, só as dessa chave. */
        function getAll(key, scope) {
            var k = key == null ? null : String(key).trim();
            var list = (scope || document).querySelectorAll(sel), out = [];
            for (var i = 0; i < list.length; i++) {
                var inst = map.get(list[i]);
                if (inst && (k === null || keyOf(list[i]) === k)) out.push(inst);
            }
            return out;
        }
        /** Outras montadas com a mesma chave no mesmo <form> (0 = nenhuma ou fora de form). */
        function sameForm(el) {
            var form = el && el.closest ? el.closest('form') : null;
            if (!form) return 0;
            var key = keyOf(el), n = 0;
            getAll(key, form).forEach(function (inst) { if (inst !== map.get(el)) n++; });
            return n;
        }

        return {
            keyOf: keyOf,
            of:    of,
            getAll: function (key) { return getAll(key); },

            set: function (el, inst) {
                map.set(el, inst);
                for (var i = 0; i < live.length; i++) {
                    if (live[i].el === el) { live[i].inst = inst; return inst; }
                }
                live.push({ el: el, inst: inst });
                return inst;
            },

            /** Tira o elemento; com `inst`, só se ainda for a dele (o reload já pode ter posto a nova). */
            remove: function (el, inst) {
                if (inst && map.get(el) !== inst) return;
                map.delete(el);
                live = live.filter(function (r) { return r.el !== el; });
            },

            /** Elemento → a dele; texto → a 1ª da chave na página, senão o seletor CSS; o resto → null. */
            get: function (ref) {
                if (!ref) return null;
                if (typeof ref !== 'string') return of(ref);
                var byKey = getAll(ref)[0];
                if (byKey) return byKey;
                var el = null;
                try { el = document.querySelector(ref); } catch (e) { el = null; }
                return of(el);
            },

            /** Destrói (pelo `destroy` do plugin) as instâncias cujo elemento saiu do DOM. */
            sweep: function (destroy) {
                live.slice().forEach(function (r) {
                    if (r.el.isConnected) return;
                    try { destroy(r.inst, r.el); } catch (e) { /* elemento solto: o que der para soltar, soltou */ }
                    map.delete(r.el);
                    live = live.filter(function (x) { return x !== r; });
                });
            },

            sameForm: sameForm,

            /** Aviso de desenvolvimento, uma vez por chave, se a chave repete no mesmo <form>. */
            warnSameForm: function (el) {
                var n = sameForm(el);
                if (!n) return false;
                var key = keyOf(el), text = {};
                Object.keys(REG_MSG).forEach(function (l) {
                    text[l] = REG_MSG[l].replace('{key}', key).replace('{n}', String(n + 1));
                });
                return devWarn(tag + ':same-form:' + key, text, tag);
            }
        };
    }


    /**
     * splitTopLevel(raw, separator, openChar?, closeChar?)
     * Divide string por separador respeitando delimitadores aninhados.
     * Util para parsear sintaxe de toolbar: "bold; [ul,ol]; codeblock"
     *
     * @param {string} raw
     * @param {string} separator  — ex: ';' ou ','
     * @param {string} [openChar='[']
     * @param {string} [closeChar=']']
     * @returns {string[]}
     *
     * @example
     * splitTopLevel('bold; [ul,ol]; italic', ';')
     * // ['bold', '[ul,ol]', 'italic']
     */
    function splitTopLevel(raw, separator, openChar, closeChar) {
        if (!raw) return [];
        openChar  = openChar  || '[';
        closeChar = closeChar || ']';

        var results = [];
        var depth   = 0;
        var current = '';

        for (var i = 0; i < raw.length; i++) {
            var ch = raw[i];
            if (ch === openChar)  depth++;
            if (ch === closeChar) depth--;

            if (ch === separator && depth === 0) {
                var trimmed = current.trim();
                if (trimmed) results.push(trimmed);
                current = '';
            } else {
                current += ch;
            }
        }

        var last = current.trim();
        if (last) results.push(last);

        return results;
    }


    /**
     * classNames(...args)
     * Junta classes condicionalmente.
     * Aceita strings, arrays e objetos { 'classe': boolean }.
     *
     * @param {...(string|string[]|object)} args
     * @returns {string}
     *
     * @example
     * classNames('btn', { 'btn-primary': true, 'disabled': false })
     * // 'btn btn-primary'
     */
    function classNames() {
        var classes = [];

        Array.prototype.slice.call(arguments).forEach(function (arg) {
            if (!arg) return;

            if (typeof arg === 'string') {
                classes.push(arg);
            } else if (Array.isArray(arg)) {
                arg.forEach(function (cls) { if (cls) classes.push(cls); });
            } else if (typeof arg === 'object') {
                Object.keys(arg).forEach(function (key) {
                    if (arg[key]) classes.push(key);
                });
            }
        });

        return classes.filter(Boolean).join(' ');
    }


    // ---------------------------------------------
    // [6] EVENTOS — contrato v2
    // Ponto UNICO de emissao de CustomEvent.
    // Ver docs/ozi-ui-v2-contratos.md §1.
    // ---------------------------------------------

    /**
     * emit(el, name, detail?, options?)
     * Emite CustomEvent nativo conforme o contrato v2:
     * bubbles: true, payload exclusivamente em detail.
     *
     * detail padrao do contrato:
     *   { component, name, value, items?, source: 'user'|'api' }
     *
     * @param {Element|jQuery} el       — elemento de origem
     * @param {string}         name     — ex: 'ozi:change'
     * @param {object}         [detail] — payload (contrato §1.3)
     * @param {object}         [options]
     * @param {boolean}        [options.bubbles=true]
     * @param {boolean}        [options.cancelable=false]
     * @returns {boolean} — false se preventDefault() foi chamado
     *
     * @example
     * OZI.helpers.emit(root, 'ozi:change', {
     *     component: 'ozi-select',
     *     name:      'uf',
     *     value:     'SP',
     *     source:    'user'
     * });
     */
    function emit(el, name, detail, options) {
        el = toElement(el);
        if (!el || !name) return true;

        options = options || {};
        detail  = detail  || {};

        // aviso de contrato — apenas com log ativo, nunca bloqueia
        if (window.OZI && window.OZI.conf && window.OZI.conf.core && window.OZI.conf.core.log) {
            if (name.indexOf('ozi:') === 0 && !detail.component) {
                console.warn('[OZI:helpers] emit(' + name + '): detail.component ausente (contrato v2 §1.3).');
            }
        }

        var event = new CustomEvent(name, {
            bubbles:    options.bubbles !== false,
            cancelable: options.cancelable === true,
            detail:     detail
        });

        return el.dispatchEvent(event);
    }


    // ---------------------------------------------
    // [7] ICONES — sistema unificado
    // Resolve icones SVG inline conforme urlBase.
    // ---------------------------------------------

    /**
     * icon(el, name, options?)
     * Insere icone SVG no elemento via fetch.
     *
     * @param {Element|jQuery} el
     * @param {string}  name     — ex: 'close', 'play', 'bold'
     * @param {object}  [options]
     * @param {string}  [options.fallback]  — texto/emoji se icone nao carregar
     * @param {string}  [options.size]      — ex: '16px'
     * @param {string}  [options.color]     — ex: 'var(--ozi-color-primary)'
     * @param {string}  [options.plugin]    — plugin dono do icone (ex: 'editor')
     *                                        null = procura em core/svg/
     * @returns {Promise<void>}
     *
     * @example
     * OZI.helpers.icon(btn, 'close')
     * OZI.helpers.icon(btn, 'bold', { plugin: 'editor' })
     * OZI.helpers.icon(btn, 'play', { plugin: 'audio', fallback: '▶' })
     */
    /* [v1.2.0] cache de ICONE (unico estado deste arquivo — so texto de
       SVG por URL, nada de DOM). Antes cada chamada fazia um fetch: o mesmo
       icone em 2 editores ou 3 players de audio virava 2-3 requisicoes (a
       pagina de aceite do audio fazia 23 pedidos para 7 arquivos).
       Guarda a PROMISE, entao pedidos simultaneos do mesmo icone viram um so.
       Falha nao fica no cache: a proxima chamada tenta de novo. */
    var _iconText    = {};
    var _iconBundles = {};

    /* [3.x, porta dos satélites] plugins que publicam svg/icons.json (gerado por tools/build-icons.mjs): toda
       entrada do _pluginMap com `icons` (a pasta). Era a lista fechada ICON_BUNDLES (editor, audio, auth):
       continua fechada (sem `icons`, nem tenta, para não dar 404 no console do host), só que declarada na
       entrada, onde o satélite também declara a dele (URL inteira, na base do satélite). */
    function _iconEntry(plugin) {
        if (!plugin) return null;
        var map = null;
        try { map = window.OziConf && window.OziConf.getPluginMap && window.OziConf.getPluginMap(); } catch (e) { map = null; }
        var e = map && map[plugin];
        return e && e.icons ? e : null;
    }

    function _fetchIconText(url) {
        if (!_iconText[url]) {
            _iconText[url] = fetch(url)
                .then(function (res) {
                    if (!res.ok) throw new Error('icon not found: ' + url);
                    return res.text();
                })
                .catch(function (err) { delete _iconText[url]; throw err; });
        }
        return _iconText[url];
    }

    /* pacote do plugin: 1 requisicao no lugar de uma por icone. Resolve null
       (e fica null — sem repetir o pedido) se o arquivo nao veio ou nao e o
       formato esperado; quem chama cai no arquivo avulso. */
    function _iconBundle(plugin, dirUrl, conf) {
        if (!_iconEntry(plugin)) return Promise.resolve(null);
        if (conf && conf.core && conf.core.iconBundle === false) return Promise.resolve(null);
        var url = dirUrl + 'icons.json';
        if (!_iconBundles[url]) {
            _iconBundles[url] = fetch(url)
                .then(function (res) { return res.ok ? res.json() : null; })
                .then(function (data) { return (data && data.icons && typeof data.icons === 'object') ? data.icons : null; })
                .catch(function () { return null; });
        }
        return _iconBundles[url];
    }

    function icon(el, name, options) {
        options = options || {};
        el = toElement(el);
        if (!el) return Promise.resolve();

        // guard — fetch pode nao estar disponivel em ambientes antigos
        if (typeof fetch === 'undefined') {
            if (options.fallback) el.textContent = options.fallback;
            return Promise.resolve();
        }

        var conf    = window.OZI && window.OZI.conf;
        var urlBase = (conf && conf.core && conf.core.urlBase) || '/plugins/ozi-ui/';
        if (urlBase.charAt(urlBase.length - 1) !== '/') urlBase += '/';

        // [3.x] pasta dos ícones: a da entrada (`icons`; a do satélite já vem inteira), senão a de sempre
        var entry = _iconEntry(options.plugin);
        var own   = entry ? String(entry.icons).replace(/\/?$/, '/') : null;
        var dir = own
            ? (/^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(own) || own.charAt(0) === '/' ? own : urlBase + own)
            : options.plugin
                ? urlBase + 'components/ozi-' + options.plugin + '/svg/'
                : urlBase + 'core/svg/';
        var path = dir + 'icon-' + name + '.svg';

        return _iconBundle(options.plugin, dir, conf)
            .then(function (bundle) {
                if (bundle && typeof bundle[name] === 'string') return bundle[name];
                return _fetchIconText(path);
            })
            .then(function (svg) {
                if (options.size || options.color) {
                    svg = svg.replace('<svg', '<svg style="' +
                        (options.size  ? 'width:' + options.size + ';height:' + options.size + ';' : '') +
                        (options.color ? 'color:' + options.color + ';fill:currentColor;' : '') +
                        '"');
                }
                el.innerHTML = svg;
            })
            .catch(function () {
                if (options.fallback) el.textContent = options.fallback;
            });
    }


    // ---------------------------------------------
    // [8] ASYNC — DEPRECIADO para v2
    // ---------------------------------------------

    /**
     * runBatch(items, callbackItem, callbackEnd?)
     * DEPRECIADO (v2): use toElements(x).forEach().
     * Mantido funcional para plugins v1 durante a F2.
     *
     * Se jQuery estiver presente e items for jQuery, o callback recebe
     * $(item) como na v1. Caso contrario recebe Element nativo.
     *
     * @param {jQuery|NodeList|Element[]} items
     * @param {function} callbackItem  — fn(item, index)
     * @param {function} [callbackEnd] — fn(total)
     */
    function runBatch(items, callbackItem, callbackEnd) {
        var isJq = items && typeof items.jquery === 'string';
        var els  = toElements(items);

        if (!els.length) {
            if (typeof callbackEnd === 'function') callbackEnd(0);
            return;
        }

        var wrap = (isJq && typeof window.jQuery !== 'undefined') // guard-ok: compat v1, sem dependência
            ? function (el) { return window.jQuery(el); }         // guard-ok: compat v1, sem dependência
            : function (el) { return el; };

        els.forEach(function (el, i) {
            try {
                callbackItem(wrap(el), i);
            } catch (e) {
                console.warn('[OZI:helpers] runBatch: erro no item ' + i + ':', e);
            }
        });

        if (typeof callbackEnd === 'function') callbackEnd(els.length);
    }


    // ---------------------------------------------
    // [9] CONTROLE DE CONCORRENCIA
    // Garante instancia unica ativa por escopo.
    // ---------------------------------------------

    var _exclusiveActors = {};

    /**
     * exclusiveActor(scope, instance?)
     * Garante que apenas uma instancia esteja ativa por escopo.
     * Util para players de audio — pausa o anterior ao iniciar novo.
     *
     * @param {string}  scope      — identificador do grupo (ex: 'audio-player')
     * @param {object}  [instance] — nova instancia ativa. Sem instance = retorna atual.
     * @returns {object|null}      — instancia anterior ou atual
     *
     * @example
     * var previous = OZI.helpers.exclusiveActor('audio-player', newInstance);
     * if (previous && previous.pause) previous.pause();
     */
    function exclusiveActor(scope, instance) {
        if (!scope) return null;

        if (instance === undefined) {
            return _exclusiveActors[scope] || null;
        }

        var previous = _exclusiveActors[scope] || null;
        _exclusiveActors[scope] = instance;
        return previous;
    }


    // ---------------------------------------------
    // [10] COMPAT RETROATIVA — aliases v0.x
    // Funcoes antigas com prefixo zld* continuam
    // funcionando com warn quando log ativo.
    // ---------------------------------------------

    function _makeAlias(newFn, oldName) {
        return function () {
            if (window.OZI && window.OZI.conf && window.OZI.conf.core && window.OZI.conf.core.log) {
                console.warn('[OZI:helpers] ' + oldName + ' depreciado. Use OZI.helpers.*');
            }
            return newFn.apply(this, arguments);
        };
    }

    window.zldParseBool      = _makeAlias(parseBool,      'zldParseBool');
    window.zldParseList      = _makeAlias(parseList,      'zldParseList');
    window.zldGenerateId     = _makeAlias(generateId,     'zldGenerateId');
    window.zldNormalizeDomId = _makeAlias(normalizeDomId, 'zldNormalizeDomId');
    window.zldSafeById       = _makeAlias(safeById,       'zldSafeById');
    window.zldClassNames     = _makeAlias(classNames,     'zldClassNames');
    window.zldGetElementById = _makeAlias(safeById,       'zldGetElementById');


    // ---------------------------------------------
    // [10b] AVISOS DE DESENVOLVIMENTO — 3.x (internos, prefixo _)
    // Nome antigo que continua funcionando (#35, #40 B37, #44) e valor
    // inválido (#40 B11): avisam UMA vez por chave, só em desenvolvimento
    // (OziAttrs.enabled(), a regra do OZI-W001, #25/D8). "Desenvolvimento" é
    // lido na hora do aviso, não no carregamento: no @oziScripts o helpers
    // carrega antes do ozi-attrs.
    // ---------------------------------------------

    var DEV_MSG = {
        'pt-BR': { renamed: '{old} foi renomeado para {new} na 3.0 (o nome antigo sai na 4.0).' },
        'en':    { renamed: '{old} was renamed to {new} in 3.0 (the old name is removed in 4.0).' },
        'es':    { renamed: '{old} se renombró a {new} en la 3.0 (el nombre antiguo se elimina en la 4.0).' }
    };
    var _devWarned = {};

    function _devEnabled() {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        return !!(a && typeof a.enabled === 'function' && a.enabled());
    }

    /** Idioma ativo para mensagens do console (pt-BR, en, es; senão pt-BR). */
    function _devLocale() {
        var lang = window.OZI && window.OZI.lang;
        var cur  = String((lang && lang.current) || '');   // current é getter no ozi-lang.js
        var base = cur.split('-')[0];
        return DEV_MSG[cur] ? cur : (DEV_MSG[base] ? base : 'pt-BR');
    }

    /**
     * Aviso de desenvolvimento, uma vez por chave. `text` pode ser string ou
     * { 'pt-BR': …, en: …, es: … } (escolhido pelo idioma ativo).
     * @param {string} key   chave única (repetir a chave não repete o aviso)
     * @param {string} tag   prefixo: '[OZI:tag]' ('' → '[OZI]')
     */
    function devWarn(key, text, tag) {
        if (_devWarned[key] || !_devEnabled()) return false;
        _devWarned[key] = true;
        var msg = (text && typeof text === 'object') ? (text[_devLocale()] || text['pt-BR']) : String(text);
        console.warn('[OZI' + (tag ? ':' + tag : '') + '] ' + msg);
        return true;
    }

    /** Nome antigo usado: "{old} foi renomeado para {new}…", uma vez por nome. */
    function renamed(oldName, newName, tag) {
        return devWarn('renamed:' + oldName,
            DEV_MSG[_devLocale()].renamed.replace('{old}', oldName).replace('{new}', newName), tag);
    }

    /**
     * Apelido de propriedade/global com aviso: target[prop] passa a ser um getter
     * não enumerável (varrer o objeto não avisa) que devolve get() e chama renamed().
     * Não sobrescreve o que já existe.
     */
    function aliasProp(target, prop, oldLabel, newName, get, tag) {
        if (!target || Object.prototype.hasOwnProperty.call(target, prop)) return;
        Object.defineProperty(target, prop, {
            get: function () { renamed(oldLabel, newName, tag); return get(); },
            enumerable: false,
            configurable: true
        });
    }


    // ---------------------------------------------
    // [10c] POPOVER — a lista aberta junto do campo (3.x, K5 camada 2, ponto 5e)
    // Veio do select (S7/S8) e do autocomplete (A7), que tinham o mesmo código copiado; o ozi-time é o 3º.
    // ---------------------------------------------

    var POPOVER_OK = typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function';

    function _popShow(el) { if (el.popover && !el.matches(':popover-open')) { try { el.showPopover(); } catch (e) {} } }
    function _popHide(el) { if (el.popover && el.matches(':popover-open')) { try { el.hidePopover(); } catch (e) {} } }

    /** O campo sumiu: sem caixa (oculto) ou fora da janela ou da área visível de algum ancestral que corta. */
    function _fieldGone(el, rect) {
        if (!el.isConnected || (rect.width === 0 && rect.height === 0)) return true;
        var vw = document.documentElement.clientWidth, vh = document.documentElement.clientHeight;
        if (rect.bottom <= 0 || rect.top >= vh || rect.right <= 0 || rect.left >= vw) return true;
        for (var p = el.parentElement; p && p !== document.body && p !== document.documentElement; p = p.parentElement) {
            var cs = getComputedStyle(p);
            if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
            var r = p.getBoundingClientRect();
            if (rect.bottom <= r.top || rect.top >= r.bottom || rect.right <= r.left || rect.left >= r.right) return true;
        }
        return false;
    }

    /**
     * Põe a lista (popover) junto do campo: mesma largura e borda esquerda de `box`, 2px abaixo, ou acima com `up`.
     * Ancorada pela borda de baixo quando abre para cima, para a lista que encolhe ao filtrar continuar colada.
     */
    function _popPlace(el, box, up) {
        var vh = document.documentElement.clientHeight;
        el.style.left  = box.left + 'px';
        el.style.width = box.width + 'px';
        el.style.top    = up ? 'auto' : (box.bottom + 2) + 'px';
        el.style.bottom = up ? (vh - box.top + 2) + 'px' : 'auto';
    }

    /**
     * popover(el, options) — a lista `el` aberta junto de um campo.
     *
     * Com a Popover API, `el` vira `popover="manual"` no mesmo lugar do DOM: vai para o top layer e não é cortada
     * pelo que rola (modal com -scroll, sidebar, card de altura fixa, tabela). A posição é fixa, calculada pelo
     * campo. Sem a API, `el` fica como o CSS do plugin o põe (absolute) e só a regra de abrir para cima vale.
     *
     * @param {Element} el                     a lista (o dropdown do plugin)
     * @param {Object}  options
     * @param {Element} options.field          o campo: mede "abrir para cima" e "sumiu da vista"
     * @param {Element} [options.box]          de quem a lista copia largura e borda esquerda (padrão: field)
     * @param {Element} [options.upEl]         quem recebe `.is-drop-up` ao abrir para cima (padrão: el)
     * @param {Function} [options.onLost]      o campo saiu da vista com a lista aberta: o plugin fecha
     * @param {Function} [options.onClosed]    o popover fechou por fora (camada em volta, hidePopover do app)
     * @returns {{ isPopover, open(), place(), close(), destroy() }}
     *   open():  mostra (antes de medir) e passa a acompanhar resize e rolagem de qualquer ancestral;
     *   place(): posiciona agora (ao abrir e quando a altura da lista muda);
     *   close(): esconde, tira `.is-drop-up` e para de acompanhar.
     */
    function popover(el, options) {
        var o = options || {};
        var field = o.field, upEl = o.upEl || el;
        var isPop = POPOVER_OK;
        var isOpen = false, seen = false, pending = false;

        if (isPop) {
            el.setAttribute('popover', 'manual');
            el.addEventListener('toggle', onToggle);
        }
        // fechou por fora; o close() daqui marca isOpen = false antes de esconder, e o `toggle` (assíncrono) chega depois
        function onToggle(e) { if (e.newState === 'closed' && isOpen && o.onClosed) o.onClosed(); }

        function place() {
            if (!isOpen) return;
            var rect = field.getBoundingClientRect();
            // [S8] o campo SAIU da área visível (estava visível com a lista aberta): a lista fecha em vez de ficar
            // boiando solta. Aberta com o campo fora da vista (API, página de teste), só fecha depois que ele aparecer.
            if (isPop) {
                if (!_fieldGone(field, rect)) seen = true;
                else if (seen) { if (o.onLost) o.onLost(); return; }
            }
            upEl.classList.remove('is-drop-up');
            var box = (o.box || field).getBoundingClientRect();
            if (isPop) _popPlace(el, box, false);
            var height = el.offsetHeight;
            var vh     = window.innerHeight || document.documentElement.clientHeight;
            var below  = vh - rect.bottom, above = rect.top;
            var up     = height > below && above > below;   // [S7] sem espaço embaixo e mais espaço em cima
            if (up) upEl.classList.add('is-drop-up');
            if (isPop && up) _popPlace(el, box, true);
        }

        function reposition() {
            if (pending || !isOpen) return;
            pending = true;
            (window.requestAnimationFrame || setTimeout)(function () { pending = false; place(); });
        }
        function watch(on) {
            var fn = on ? 'addEventListener' : 'removeEventListener';
            window[fn]('resize', reposition);
            window[fn]('scroll', reposition, true);   // rolagem de qualquer ancestral
        }

        return {
            isPopover: isPop,
            open: function () {
                if (isOpen) return;
                isOpen = true;
                seen = false;
                if (isPop) _popShow(el);
                watch(true);
            },
            place: place,
            close: function () {
                if (!isOpen) return;
                isOpen = false;
                if (isPop) _popHide(el);
                upEl.classList.remove('is-drop-up');
                watch(false);
            },
            destroy: function () {
                this.close();
                if (isPop) el.removeEventListener('toggle', onToggle);
            }
        };
    }
    popover.supported = POPOVER_OK;


    // ---------------------------------------------
    // [11] EXPOSICAO — window.OziHelpers
    // Contrato interno para ozi.js.
    // Apos boot, disponivel em OZI.helpers.
    // ---------------------------------------------

    window.OziHelpers = {

        // [2] normalizacao de elemento
        toElement:      toElement,
        toElements:     toElements,

        // [3] parsers de atributo
        parseBool:      parseBool,
        parseInt:       parseIntAttr,    // exposto como parseInt na API publica
        parseList:      parseList,

        // [4] identificadores
        generateId:     generateId,
        normalizeDomId: normalizeDomId,
        safeById:       safeById,

        // [5] string
        normalize:      normalize,
        escapeRegExp:   escapeRegExp,
        splitTopLevel:  splitTopLevel,
        classNames:     classNames,

        // [5b] destaque do termo (3.x, #49 A9)
        // [3.x B13] classes do app para uma parte que o plugin monta: `attr` = o atributo (data-ozi-select-class-option)
        // no elemento do componente. Soma às classes do OZI; devolve o nó.
        _partClass: function (node, owner, attr) {
            var v = owner && owner.getAttribute ? String(owner.getAttribute(attr) || '').trim() : '';
            if (node && v) node.classList.add.apply(node.classList, v.split(/\s+/));
            return node;
        },
        highlight:      highlight,
        unhighlight:    unhighlight,

        // [5c] registro de instâncias por elemento (3.x, B9)
        registry:       registry,
        instancesIn:    instancesIn,   // 3.x (B8): base do OZI.destroy(root)

        // [10c] a lista junto do campo, no top layer (3.x, K5 camada 2): select, autocomplete, time
        popover:        popover,

        // [6] eventos — contrato v2
        emit:           emit,

        // [7] visual
        icon:           icon,

        // [8] async (depreciado p/ v2)
        runBatch:       runBatch,

        // [9] concorrencia
        exclusiveActor: exclusiveActor,

        // [10b] avisos de desenvolvimento — internos (3.x), fora da doc pública
        _devWarn:   devWarn,
        _renamed:   renamed,
        _aliasProp: aliasProp
    };

})(window, document);
