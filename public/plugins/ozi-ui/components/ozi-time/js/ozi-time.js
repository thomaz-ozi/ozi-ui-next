/**
 * ------------------------------------------
 * ozi-time
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-24) — K5, camada 1: o campo de hora (os 8 pontos decididos com o autor, ozi-time.md "Camada 1").
 *   Componente sobre um <input> comum (`data-ozi-time`, chave opcional); o motor é o OZI.modules.timeEngine.
 *   - Valor (ponto 2): `el.value` é sempre o valor de envio já arrumado, `HH:MM` 24 h (`HH:MM:SS` com
 *     `data-ozi-time-seconds`); vazio = ''. Pela integração genérica do core (manifesto com `value`): name,
 *     wire:model e form.reset() sem campo oculto. Durante a digitação o `input`/`change` nativos são SEGURADOS
 *     (captura no pai do campo): saem `input` + `change` + `ozi:change` quando a hora fica completa, no Enter ou ao
 *     sair do campo. Texto que não vira hora fica como está (o validate marca). `08:30:00` do servidor vira `08:30`;
 *     `08:30:15` sem `-seconds` mantém os segundos e avisa. `type="time"`: avisa e não monta.
 *   - Digitar primeiro (ponto 3): texto livre, sem máscara, sem mexer no texto enquanto se digita; ↑/↓ na parte do
 *     cursor, com transporte e parando em -min/-max; vazio + seta = hora atual no passo (ou o -min); o Tab sai do
 *     campo; `:` pula para os minutos; colar arruma na hora; Enter arruma antes do submit.
 *   - Passo e faixa (ponto 4): `-step` em minutos, `-min`/`-max` `HH:MM`; fora da faixa ou do passo não corrige: o
 *     validate marca pelo `check(el)` do adapter (ponto 6). min > max = faixa que atravessa a meia-noite.
 *   - Exibição (ponto 5): o campo é sempre 24 h.
 *   - Acessibilidade (ponto 7): instrução escondida por aria-describedby (`time.hint`, ou `-hint-message`); região
 *     viva escondida (uma por página, dentro do <dialog> aberto se o campo estiver nele) fala o valor depois das setas;
 *     inputmode/autocomplete/placeholder só quando o app não pôs.
 *   - Eventos e API (ponto 8): `ozi:change` { component, name, value, minutes, source }; API em OZI.components.time.
 *
 * Dependências: ozi.js (helpers, attrs, integrations, lang), ozi-time-engine; ozi-validate (adapter). Expõe:
 * OZI.components.time.
 */

(function (window, document) {
    'use strict';

    if (window.OZI && window.OZI.components && window.OZI.components.time) return;

    // >>> manifest:runtime — fatia de execução de components/ozi-time/ozi-time.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-time",
        "namespace": "time",
        "attributes": [
            {"name": "data-ozi-time", "type": "string"},
            {"name": "data-ozi-time-seconds", "type": "flag"},
            {"name": "data-ozi-time-step", "type": "int", "min": 1},
            {"name": "data-ozi-time-min", "type": "time"},
            {"name": "data-ozi-time-max", "type": "time"},
            {"name": "data-ozi-time-hint-message", "type": "string", "default": "lang:time.hint"}
        ],
        "events": [
            {"name": "ozi:change", "detail": {"component": "'ozi-time'", "name": "string", "value": "string", "minutes": "number | null", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "get", "getAll", "value", "clear", "reload", "destroy", "inspect"],
        "slots": [],
        "value": "string",
        "internal": ["data-ozi-time-hint", "data-ozi-time-live"]
    };
    // <<< manifest:runtime

    // registra a fatia no core: config resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    var BASE = 'data-ozi-time';
    // atributos lidos pela configuração resolvida do core (OZI.attrs.config): a chave é o fim do nome
    var ATTR = {
        seconds: 'data-ozi-time-seconds',
        step:    'data-ozi-time-step',
        min:     'data-ozi-time-min',
        max:     'data-ozi-time-max',
        hint:    'data-ozi-time-hint-message'
    };
    function _conf(v, name) { return v[name.slice(BASE.length + 1)]; }
    var NATIVE_VALUE = (typeof HTMLInputElement !== 'undefined')
        ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value') : null;
    var TEXT_TYPES = { '': 1, text: 1, search: 1, tel: 1 };
    var ANNOUNCE_DELAY = 300;   // ms: segurar a seta não fala a cada toque (ponto 7c)
    var DAY = 86400;

    var _seq = 0;
    var _registry = null;

    /* ─── utilitários ───────────────────────────── */

    function _engine() { return window.OZI && window.OZI.modules && window.OZI.modules.timeEngine; }

    function _reg() {
        if (_registry) return _registry;
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.registry === 'function') _registry = h.registry(BASE, 'time');
        return _registry;
    }

    function _t(key, fallback, params) {
        var lang = window.OZI && window.OZI.lang;
        var v = (lang && typeof lang.t === 'function') ? lang.t(key, params) : '';
        if (!v || v === key) v = fallback;
        return String(v).replace(/\{(\w+)\}/g, function (m, k) { return params && params[k] !== undefined ? params[k] : m; });
    }

    function _devWarn(key, text) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') h._devWarn('time:' + key, text, 'time');
    }

    function _textOf(el) {
        var v = NATIVE_VALUE ? NATIVE_VALUE.get.call(el) : el.value;
        return v == null ? '' : String(v);
    }

    function _setTextOf(el, v) {
        v = v == null ? '' : String(v);
        if (NATIVE_VALUE) NATIVE_VALUE.set.call(el, v); else el.value = v;
    }

    function _emit(el, detail) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.emit === 'function') h.emit(el, 'ozi:change', detail);
        else el.dispatchEvent(new CustomEvent('ozi:change', { bubbles: true, detail: detail }));
    }

    function _isNative(e) { return !(typeof CustomEvent === 'function' && e instanceof CustomEvent); }

    function _tokens(el, attr) { return String(el.getAttribute(attr) || '').split(/\s+/).filter(Boolean); }

    /* ─── região viva (ponto 7c): uma por página; dentro do <dialog> aberto, uma nele (fora dele, inerte) ── */

    function _liveRegion(el) {
        var host = (el.closest && el.closest('dialog')) || document.body;
        var region = null;
        for (var i = 0; i < host.children.length; i++) {
            if (host.children[i].hasAttribute('data-ozi-time-live')) { region = host.children[i]; break; }
        }
        if (!region) {
            region = document.createElement('div');
            region.className = 'ozi-time-live';
            region.setAttribute('data-ozi-time-live', '');
            region.setAttribute('aria-live', 'polite');
            region.setAttribute('aria-atomic', 'true');
            host.appendChild(region);
        }
        return region;
    }

    /* ─── instância ─────────────────────────────── */

    function OziTime(el) {
        this.input = el;
        this._off = [];
        this._added = [];        // atributos que o OZI completou (ponto 7e), tirados no destroy
        this._announceTimer = null;
        this._destroyed = false;
    }

    OziTime.prototype._on = function (target, type, fn, capture) {
        target.addEventListener(type, fn, !!capture);
        this._off.push(function () { target.removeEventListener(type, fn, !!capture); });
    };

    OziTime.prototype._readConfig = function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var v = (a && typeof a.config === 'function') ? (a.config(this.input, 'time') || {}) : {};
        this.key     = String(this.input.getAttribute(BASE) || '').trim();
        var step     = _conf(v, ATTR.step);
        this.seconds = _conf(v, ATTR.seconds) === true;
        this.step    = typeof step === 'number' && step > 0 ? step : null;
        this.min     = _conf(v, ATTR.min) || null;
        this.max     = _conf(v, ATTR.max) || null;
        var hint     = _conf(v, ATTR.hint);
        this.hint    = (hint && String(hint).indexOf('lang:') !== 0) ? String(hint)
                     : _t('time.hint', 'Hora no formato HH:MM, 24 horas. Use as setas para ajustar.');
    };

    OziTime.prototype._opts = function () { return { seconds: this.seconds }; };

    OziTime.prototype.init = function () {
        var el = this.input, self = this;
        this._readConfig();
        _setTextOf(el, this._normalized(_textOf(el), true));
        this._last = this.getValue();

        el.classList.add('ozi-time-input');

        // ponto 7e: o OZI completa o que o app não pôs
        var fill = {
            inputmode:    'numeric',
            autocomplete: 'off',
            placeholder:  this.seconds ? _t('time.placeholderSeconds', 'hh:mm:ss') : _t('time.placeholder', 'hh:mm')
        };
        Object.keys(fill).forEach(function (k) {
            if (!el.hasAttribute(k)) { el.setAttribute(k, fill[k]); self._added.push(k); }
        });

        // ponto 7b: instrução escondida, ligada pelo aria-describedby
        this.hintEl = document.createElement('span');
        this.hintEl.id = 'ozi-time-hint-' + (++_seq);
        this.hintEl.className = 'ozi-time-hint';
        this.hintEl.setAttribute('data-ozi-time-hint', '');
        this.hintEl.textContent = this.hint;
        el.insertAdjacentElement('afterend', this.hintEl);
        var t = _tokens(el, 'aria-describedby');
        t.push(this.hintEl.id);
        el.setAttribute('aria-describedby', t.join(' '));

        // ponto 2c: input/change nativos segurados na captura do pai (antes de chegar a quem ouve no campo);
        // ouvinte em captura no document ainda os vê
        this.host = el.parentNode;
        this._on(this.host, 'input', function (e) {
            if (e.target !== el || !_isNative(e)) return;
            e.stopPropagation();
            self._onTyping(e);
        }, true);
        this._on(this.host, 'change', function (e) {
            if (e.target === el && _isNative(e)) e.stopPropagation();
        }, true);

        this._on(el, 'keydown', function (e) { self._onKeydown(e); });
        this._on(el, 'blur', function () { if (!self._destroyed) self.commit('user'); });

        this.form = el.form;
        if (this.form) {
            this._on(this.form, 'reset', function () {
                setTimeout(function () { if (!self._destroyed) self.commit('api'); }, 0);
            });
        }
    };

    /**
     * Texto arrumado: o valor da hora se o texto vira hora, senão o próprio texto. `initial`: valor vindo do
     * servidor (avisa quando os segundos não são :00 e o campo não tem -seconds, ponto 2e).
     */
    OziTime.prototype._normalized = function (text, initial) {
        var trimmed = String(text).trim();
        if (!trimmed) return '';
        var p = _engine().parse(trimmed, this._opts());
        if (!p.valid) return text;
        if (p.extraSeconds) this._warnSeconds(p.value, initial);
        return p.value;
    };

    OziTime.prototype._warnSeconds = function (value, initial) {
        var k = this.key || this.input.name || '';
        _devWarn('seconds:' + k, {
            'pt-BR': 'o campo de hora "' + k + '" recebeu ' + value + ' sem data-ozi-time-seconds: os segundos foram mantidos ' +
                     'para não perder dado. Ponha data-ozi-time-seconds ou mande a hora sem segundos.',
            en:      'time field "' + k + '" received ' + value + ' without data-ozi-time-seconds: the seconds were kept so no ' +
                     'data is lost. Add data-ozi-time-seconds or send the time without seconds.',
            es:      'el campo de hora "' + k + '" recibió ' + value + ' sin data-ozi-time-seconds: se mantuvieron los segundos ' +
                     'para no perder datos. Ponga data-ozi-time-seconds o envíe la hora sin segundos.'
        });
    };

    /** Valor de envio: '' vazio; a hora arrumada quando o texto vira hora; senão o texto (ponto 2d). */
    OziTime.prototype.getValue = function () {
        var text = _textOf(this.input).trim();
        if (!text) return '';
        var p = _engine().parse(text, this._opts());
        return p.valid ? p.value : text;
    };

    OziTime.prototype._minutes = function () {
        var p = _engine().parse(_textOf(this.input), this._opts());
        return p.valid ? p.minutes : null;
    };

    /**
     * Fecha a hora: arruma o texto e, se o valor mudou, emite o ozi:change (a integração do core transforma o de
     * `source: 'user'` em input + change no campo).
     */
    OziTime.prototype.commit = function (source) {
        var el = this.input;
        var text = _textOf(el);
        var fixed = this._normalized(text, false);
        if (fixed !== text) {
            var atEnd = document.activeElement === el && el.selectionStart === text.length;
            _setTextOf(el, fixed);
            if (atEnd) { try { el.setSelectionRange(fixed.length, fixed.length); } catch (e) { /* tipo sem seleção */ } }
        }
        var value = this.getValue();
        if (value === this._last) return false;
        this._last = value;
        _emit(el, { component: 'ozi-time', name: this.key || el.name || '', value: value, minutes: this._minutes(), source: source });
        return true;
    };

    /** API: grava um valor (source 'api'). Inválido: o texto fica, com aviso (ponto 8b). */
    OziTime.prototype.setValue = function (v) {
        var s = v == null ? '' : String(v).trim();
        if (s) {
            var p = _engine().parse(s, this._opts());
            if (!p.valid) {
                var k = this.key || this.input.name || '';
                _devWarn('invalid-value:' + k + ':' + s, {
                    'pt-BR': 'o valor "' + s + '" não é uma hora (campo "' + k + '"): ficou no campo, com erro de formato.',
                    en:      'value "' + s + '" is not a time (field "' + k + '"): it stays in the field, with a format error.',
                    es:      'el valor "' + s + '" no es una hora (campo "' + k + '"): queda en el campo, con error de formato.'
                });
            }
        }
        _setTextOf(this.input, s);
        this.commit('api');
        return this.getValue();
    };

    OziTime.prototype.clear = function () { return this.setValue(''); };

    /* ─── digitação (ponto 3) ───────────────────── */

    OziTime.prototype._onTyping = function (e) {
        var el = this.input, text = _textOf(el);
        if (e && (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop')) { this.commit('user'); return; }
        if (el.selectionStart === text.length && _engine().complete(text, this._opts())) this.commit('user');
    };

    OziTime.prototype._part = function (caret, text) {
        var c1 = text.indexOf(':');
        if (c1 < 0 || caret <= c1) return 'h';
        var c2 = text.indexOf(':', c1 + 1);
        return (this.seconds && c2 > -1 && caret > c2) ? 's' : 'm';
    };

    OziTime.prototype._onKeydown = function (e) {
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        var el = this.input;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault();
            this._arrow(e.key === 'ArrowUp' ? 1 : -1);
        } else if (e.key === 'Enter') {
            this.commit('user');   // antes do submit implícito do form (o keydown vem primeiro)
        } else if (e.key === ':') {
            // já tem `:` adiante: pula para depois dele, sem repetir
            var text = _textOf(el), at = text.indexOf(':', el.selectionStart);
            if (at > -1 && el.selectionStart === el.selectionEnd) {
                e.preventDefault();
                el.setSelectionRange(at + 1, at + 1);
            }
        }
    };

    function _sec(engine, v) { if (!v) return null; var p = engine.parse(v, { seconds: true }); return p.valid ? p.seconds : null; }

    /** ↑/↓ (ponto 3b): parte do cursor, transporte, passo a partir do -min, para no limite. */
    OziTime.prototype._arrow = function (dir) {
        var E = _engine(), el = this.input, text = _textOf(el);
        var lo = _sec(E, this.min), hi = _sec(E, this.max);
        var night = lo !== null && hi !== null && lo > hi;
        var st = this.step ? this.step * 60 : 0, base = lo === null ? 0 : lo;
        var next, part, limit = null;

        if (!text.trim()) {
            // vazio: a hora atual, no passo (para cima), ou o -min se ele vier depois
            var now = new Date();
            next = now.getHours() * 3600 + now.getMinutes() * 60;
            if (st) { var off0 = (((next - base) % st) + st) % st; if (off0) next += st - off0; }
            next = next % DAY;
            if (!night && lo !== null && next < lo) next = lo;
            if (!night && hi !== null && next > hi) next = hi;
            part = 'm';
        } else {
            var p = E.parse(text, this._opts());
            if (!p.valid) return;   // texto que não é hora: a seta não inventa (o validate já marca)
            part = this._part(el.selectionStart, text);
            var cur = p.seconds;
            if (part === 'h') next = cur + dir * 3600;
            else if (part === 's') next = cur + dir;
            else if (st) {
                var off = (((cur - base) % st) + st) % st;
                next = off ? (dir > 0 ? cur + (st - off) : cur - off) : cur + dir * st;
            } else next = cur + dir * 60;

            if (night) {
                var allowed = function (s) { s = ((s % DAY) + DAY) % DAY; return s >= lo || s <= hi; };
                if (!allowed(cur)) { next = dir > 0 ? lo : hi; limit = dir > 0 ? 'min' : 'max'; }
                else if (!allowed(next)) { next = dir > 0 ? hi : lo; limit = dir > 0 ? 'max' : 'min'; }
            } else {
                if (hi !== null && next > hi) { next = hi; limit = 'max'; }
                if (lo !== null && next < lo) { next = lo; limit = 'min'; }
            }
            next = ((next % DAY) + DAY) % DAY;
        }

        var value = E.formatSeconds(next, { seconds: this.seconds || (next % 60 !== 0) });
        _setTextOf(el, value);
        var caret = part === 'h' ? 2 : (part === 's' ? 8 : 5);
        try { el.setSelectionRange(caret, caret); } catch (e) { /* sem seleção */ }
        this.commit('user');
        this._announce(limit ? _t(limit === 'min' ? 'time.atMin' : 'time.atMax',
            limit === 'min' ? '{value}, mínimo' : '{value}, máximo', { value: value }) : value);
    };

    OziTime.prototype._announce = function (text) {
        var self = this;
        clearTimeout(this._announceTimer);
        this._announceTimer = setTimeout(function () {
            if (self._destroyed) return;
            var region = _liveRegion(self.input);
            region.textContent = '';
            setTimeout(function () { region.textContent = text; }, 30);
        }, ANNOUNCE_DELAY);
    };

    /* ─── regras para o validate (ponto 6) ─────── */

    OziTime.prototype.check = function () {
        var E = _engine(), text = _textOf(this.input).trim();
        if (!text) return { valid: true, rule: null };   // vazio: o obrigatório é do validate
        var p = E.parse(text, this._opts());
        if (!p.valid) return { valid: false, rule: 'format', params: { format: this.seconds ? 'HH:MM:SS' : 'HH:MM' }, lang: 'time.format' };
        var show = function (v) { var q = E.parse(v, { seconds: true }); return q.valid ? (q.seconds % 60 ? q.value : E.formatSeconds(q.seconds)) : v; };
        var lo = this.min, hi = this.max;
        if (lo && hi && E.compare(lo, hi) > 0) {
            if (!E.inRange(p.value, lo, hi)) return { valid: false, rule: 'range', params: { min: show(lo), max: show(hi) }, lang: 'time.range' };
        } else {
            if (lo && E.compare(p.value, lo) < 0) return { valid: false, rule: 'min', params: { min: show(lo) }, lang: 'time.min' };
            if (hi && E.compare(p.value, hi) > 0) return { valid: false, rule: 'max', params: { max: show(hi) }, lang: 'time.max' };
        }
        if (this.step && !E.onStep(p.value, this.step, lo)) return { valid: false, rule: 'step', params: { step: this.step }, lang: 'time.step' };
        return { valid: true, rule: null };
    };

    /* ─── ciclo de vida ─────────────────────────── */

    OziTime.prototype.destroy = function () {
        if (this._destroyed) return;
        this._destroyed = true;
        clearTimeout(this._announceTimer);
        this._off.forEach(function (f) { f(); });
        this._off = [];
        var el = this.input;
        if (this.hintEl) {
            var id = this.hintEl.id;
            var t = _tokens(el, 'aria-describedby').filter(function (x) { return x !== id; });
            if (t.length) el.setAttribute('aria-describedby', t.join(' ')); else el.removeAttribute('aria-describedby');
            if (this.hintEl.parentNode) this.hintEl.parentNode.removeChild(this.hintEl);
        }
        this._added.forEach(function (k) { el.removeAttribute(k); });
        el.classList.remove('ozi-time-input');
        var reg = _reg();
        if (reg) reg.remove(el, this);
    };

    OziTime.prototype.reload = function () {
        var el = this.input;
        this.destroy();
        var fresh = new OziTime(el);
        _reg().set(el, fresh);
        fresh.init();
        _control(el);   // já ligado no 1º init: o core não liga de novo
        return fresh;
    };

    /* ─── montagem ──────────────────────────────── */

    function _mountable(el) {
        var k = String(el.getAttribute(BASE) || '').trim();
        if (el.tagName !== 'INPUT') {
            _devWarn('not-input:' + k, {
                'pt-BR': 'data-ozi-time vai num <input type="text"> (achado em <' + el.tagName.toLowerCase() + '>): não montou.',
                en:      'data-ozi-time goes on an <input type="text"> (found on <' + el.tagName.toLowerCase() + '>): not mounted.',
                es:      'data-ozi-time va en un <input type="text"> (encontrado en <' + el.tagName.toLowerCase() + '>): no se montó.'
            });
            return false;
        }
        var type = String(el.getAttribute('type') || '').toLowerCase();
        if (!TEXT_TYPES[type]) {
            // ponto 2f: no type="time" quem manda na exibição é o navegador
            _devWarn('type:' + type + ':' + k, {
                'pt-BR': 'data-ozi-time num <input type="' + type + '">: o navegador controla esse campo e o OZI não monta. ' +
                         'Use type="text" com inputmode="numeric".',
                en:      'data-ozi-time on an <input type="' + type + '">: the browser controls that field and OZI does not mount. ' +
                         'Use type="text" with inputmode="numeric".',
                es:      'data-ozi-time en un <input type="' + type + '">: el navegador controla ese campo y OZI no se monta. ' +
                         'Use type="text" con inputmode="numeric".'
            });
            return false;
        }
        return true;
    }

    function _control(el) {
        var integ = window.OZI && window.OZI.integrations;
        if (integ && typeof integ.control === 'function') integ.control(el, 'time');
    }

    function _resolve(k) { var reg = _reg(); return reg ? reg.get(k) : null; }

    var timeAPI = {
        init: function (root) {
            var scope = !root ? document
                      : (typeof root === 'string' ? document.querySelector(root) : (root.querySelectorAll ? root : null));
            if (!scope || !_engine()) return;
            var reg = _reg();
            if (!reg) return;
            reg.sweep(function (inst) { inst.destroy(); });
            var targets = (scope.nodeType === 1 && scope.matches && scope.matches('[' + BASE + ']')) ? [scope] : [];
            targets = targets.concat(Array.prototype.slice.call(scope.querySelectorAll('[' + BASE + ']')));
            targets.forEach(function (el) {
                if (reg.of(el) || !_mountable(el)) return;
                try {
                    var inst = reg.set(el, new OziTime(el));
                    inst.init();
                    _control(el);
                    if (reg.keyOf(el)) reg.warnSameForm(el);
                } catch (e) {
                    reg.remove(el);
                    _devWarn('init:' + reg.keyOf(el), {
                        'pt-BR': 'o campo de hora "' + reg.keyOf(el) + '" não iniciou: ' + e.message,
                        en:      'time field "' + reg.keyOf(el) + '" did not start: ' + e.message,
                        es:      'el campo de hora "' + reg.keyOf(el) + '" no se inició: ' + e.message
                    });
                }
            });
        },
        get:     function (k) { return _resolve(k); },
        getAll:  function (k) { var reg = _reg(); return reg ? reg.getAll(k) : []; },
        value:   function (k, v) { var i = _resolve(k); if (!i) return undefined; return v === undefined ? i.getValue() : i.setValue(v); },
        clear:   function (k) { var i = _resolve(k); if (i) i.clear(); },
        reload:  function (k) { var i = _resolve(k); return i ? i.reload() : null; },
        destroy: function (k) { var i = _resolve(k); if (i) i.destroy(); },
        inspect: function (el) {
            var reg = _reg(), i = reg ? reg.of(el) : null;
            if (!i) return { mounted: false, problems: [] };
            return {
                mounted: true,
                state: {
                    value:   i.getValue(),
                    text:    _textOf(el),
                    minutes: i._minutes(),
                    seconds: i.seconds,
                    step:    i.step,
                    min:     i.min,
                    max:     i.max
                },
                problems: []
            };
        }
    };

    // ponto 6a: o validate trata o campo como nativo (obrigatório, formato no opcional, feedback, ARIA, mensagem
    // por regra) e acrescenta estas regras; o time não pinta nada sozinho
    function _registerAdapter() {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.registerAdapter !== 'function') return;
        validate.registerAdapter({
            name:  'ozi-time',
            match: function (el) { return el.hasAttribute(BASE) && !!_resolve(el); },
            check: function (el) { var i = _resolve(el); return i ? i.check() : { valid: true, rule: null }; }
        });
    }

    function _boot() {
        var OZI = window.OZI;
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.time = timeAPI;
        }
        _registerAdapter();
        timeAPI.init();
        if (OZI && OZI.hooks && OZI.hooks.afterRender && typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:time', function (root) { timeAPI.init(root); });
        }
    }

    if (window.OZI && window.OZI.components) window.OZI.components.time = timeAPI;

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _boot);
    else _boot();

})(window, document);
