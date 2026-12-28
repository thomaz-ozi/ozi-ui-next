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
 * 3.0 (2026-12-24) — K5, camada 2: a lista de horários (os 7 pontos decididos com o autor, ozi-time.md "Camada 2").
 *   - Opcional (1): `data-ozi-time-list`; abre no clique no campo, com Alt+↓ e no relógio da ponta
 *     (`-list="button"`, fora do Tab); o Tab ao entrar não abre. Fecha com Esc (só a lista), ao escolher, ao clicar
 *     fora e no Tab. Sem `-step`, de 30 em 30.
 *   - O que mostra (2): de -min a -max no passo contado do -min (na ordem do turno quando passa da meia-noite); o
 *     texto pelo idioma (`Intl`: 8:30 AM em en-US), o valor sempre HH:MM; digitar não filtra, leva o destaque ao
 *     item mais perto; o valor atual marcado; acima de 288 itens não monta (aviso) e o campo segue sem lista.
 *   - Faixas bloqueadas (3): `data-ozi-time-exclude="12:00-13:00, 15:00-15:30"` (início bloqueado, fim livre);
 *     apagadas na lista (aria-disabled, as setas pulam, o clique não escolhe); digitado dentro: regra `exclude` do
 *     validate; as setas do campo pulam a faixa. Também sem lista.
 *   - Teclado e ARIA (4): combobox no <input> (como o autocomplete, A5); aberta, ↑/↓ andam na lista,
 *     PageUp/PageDown pulam 1 hora, Enter escolhe e fecha sem enviar o form (destaque da digitação: vale o
 *     digitado); uma voz por vez (aria-activedescendant); dica `time.hintList`.
 *   - Posição (5): pelo OZI.helpers.popover do core (o mesmo do select e do autocomplete).
 *   - Visual e eventos (7): `.ozi-time-wrap` em volta do campo, relógio por cima na ponta; tokens --ozi-time-*;
 *     `ozi:open`/`ozi:close` (detail igual ao do ozi:change); API open(k)/close(k).
 *
 * 3.0 (2026-12-24) — K5, camada 4: achados da demo e das bancadas (Livewire real).
 *   - O relógio e a lista seguem o CAMPO (largura e altura), não o invólucro; o ícone do validate fica ao lado do relógio.
 *   - No redesenho do Livewire o campo com lista é o mesmo elemento (OZI.integrations._own com wrap): foco, cursor, texto
 *     pela metade e lista aberta ficam. Atributo mudado pelo servidor vale na hora (_refresh).
 *
 * 3.0 (2026-12-24) — K5, camada 3: duração e intervalo (os 6 pontos decididos com o autor, ozi-time.md "Camada 3").
 *   - Duração (1–3): `data-ozi-time-duration`, HH:MM sem o teto de 24 h; negativo só com `="signed"`. As setas passam
 *     de 24 h, ↑ sempre aumenta, param em -min/-max (e no zero sem `signed`); vazio começa em 00:00. -min > -max,
 *     -exclude e -start não valem nela (aviso). Textos próprios no validate; com `signed`, sem inputmode numérico.
 *   - Intervalo (4–5): o fim aponta para o início (`data-ozi-time-start="name|#id"`): regra `after`, conferida de novo
 *     quando o início muda; fim vazio + seta = 00:00 (ou o -min). `-overnight`: fim antes do início = dia seguinte.
 *     `data-ozi-time-total="name|#id"` em outro elemento mostra (e, num <input>, envia) a duração do par.
 *   - Lista (6): a do fim só traz horários depois do início, com a duração ao lado; a da duração exige -max.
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
            {"name": "data-ozi-time-min", "type": "time", "wide": "data-ozi-time-duration"},
            {"name": "data-ozi-time-max", "type": "time", "wide": "data-ozi-time-duration"},
            {"name": "data-ozi-time-exclude", "type": "string"},
            {"name": "data-ozi-time-list", "type": "enum", "empty": "list", "values": ["list", "button"]},
            {"name": "data-ozi-time-duration", "type": "enum", "empty": "positive", "values": ["positive", "signed"]},
            {"name": "data-ozi-time-start", "type": "string"},
            {"name": "data-ozi-time-overnight", "type": "flag"},
            {"name": "data-ozi-time-total", "type": "string"},
            {"name": "data-ozi-time-hint-message", "type": "string", "default": "lang:time.hint"},
            {"name": "data-ozi-time-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:change", "detail": {"component": "'ozi-time'", "name": "string", "value": "string", "minutes": "number | null", "source": "'user' | 'api'"}},
            {"name": "ozi:open", "detail": {"component": "'ozi-time'", "name": "string", "value": "string", "minutes": "number | null", "source": "'user' | 'api'"}},
            {"name": "ozi:close", "detail": {"component": "'ozi-time'", "name": "string", "value": "string", "minutes": "number | null", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "get", "getAll", "value", "clear", "reload", "destroy", "open", "close", "inspect"],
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
        list:    'data-ozi-time-list',
        exclude: 'data-ozi-time-exclude',
        hint:    'data-ozi-time-hint-message',
        duration:  'data-ozi-time-duration',
        start:     'data-ozi-time-start',
        overnight: 'data-ozi-time-overnight'
    };
    var TOTAL = 'data-ozi-time-total';   // camada 3, 5b: vai em outro elemento, não no campo
    function _conf(v, name) { return v[name.slice(BASE.length + 1)]; }
    var NATIVE_VALUE = (typeof HTMLInputElement !== 'undefined')
        ? Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value') : null;
    var TEXT_TYPES = { '': 1, text: 1, search: 1, tel: 1 };
    var ANNOUNCE_DELAY = 300;   // ms: segurar a seta não fala a cada toque (ponto 7c)
    var DAY = 86400;
    var LIST_LIMIT = 288;       // camada 2, ponto 2e: 5 em 5 o dia todo
    // camada 2, 7a: o relógio do MDI (clock-outline), a mesma fonte dos ícones do editor
    var CLOCK = 'M12,20A8,8 0 0,0 20,12A8,8 0 0,0 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20M12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22' +
                'C6.47,22 2,17.5 2,12A10,10 0 0,1 12,2M12.5,7V12.25L17,14.92L16.25,16.15L11,13V7H12.5Z';
    // camada 2, 4a: o ARIA do combobox que o OZI põe no <input>; o destroy devolve como era
    var ARIA_SAVE = ['role', 'aria-haspopup', 'aria-expanded', 'aria-controls', 'aria-activedescendant'];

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

        // camada 3: duração (1a, 1b) e o par início–fim (4a, 5a)
        var dur        = _conf(v, ATTR.duration);
        this.duration  = dur === 'positive' || dur === 'signed';
        this.signed    = dur === 'signed';
        this.startRef  = String(_conf(v, ATTR.start) || '').trim();
        this.overnight = _conf(v, ATTR.overnight) === true;
        if (this.duration) this._readDuration();

        // camada 2, ponto 3: faixas bloqueadas; trecho inválido avisa e é ignorado (3f)
        var exc      = _conf(v, ATTR.exclude);
        var pr       = _engine().parseRanges(exc || '');
        this.ranges  = pr.ranges;
        if (this.duration && exc) { this._warnIgnored(ATTR.exclude); this.ranges = []; pr.invalid = []; }
        if (pr.invalid.length) this._warnExclude(pr.invalid);

        // camada 2, ponto 1: a lista é opcional; `button` põe o relógio na ponta do campo
        var list     = _conf(v, ATTR.list);
        this.listMode = (list === 'list' || list === 'button') ? list : null;
        this.slots   = null;
        if (this.listMode && this.duration && !this.max) { this._warnListMax(); this.listMode = null; }   // camada 3, 6d
        if (this.listMode) {
            this.slots = _engine().slots({ min: this.min, max: this.max, step: this.step, limit: LIST_LIMIT, duration: this.duration });
            if (!this.slots) { this._warnListLimit(); this.listMode = null; }
        }

        var hint     = _conf(v, ATTR.hint);
        this.hint    = (hint && String(hint).indexOf('lang:') !== 0) ? String(hint)
                     : this.duration ? this._durationHint()
                     : this.listMode
                       ? _t('time.hintList', 'Hora no formato HH:MM, 24 horas. Use as setas para ajustar. Alt+seta para baixo abre a lista.')
                       : _t('time.hint', 'Hora no formato HH:MM, 24 horas. Use as setas para ajustar.');
    };

    /** Camada 3, 2d: limites da duração. Negativo sem `signed` e -min > -max avisam e não valem. */
    OziTime.prototype._readDuration = function () {
        var self = this;
        ['min', 'max'].forEach(function (k) {
            if (self[k] && !_engine().parse(self[k], { duration: true, signed: self.signed, seconds: true }).valid) {
                self._warnLimits(ATTR[k] + '="' + self[k] + '"', {
                    'pt-BR': 'limite negativo só com data-ozi-time-duration="signed"', en: 'a negative limit needs data-ozi-time-duration="signed"',
                    es: 'un límite negativo necesita data-ozi-time-duration="signed"'
                });
                self[k] = null;
            }
        });
        var lo = _durSec(this.min), hi = _durSec(this.max);
        if (lo !== null && hi !== null && lo > hi) {
            this._warnLimits('-min="' + this.min + '" -max="' + this.max + '"', {
                'pt-BR': 'numa duração o -min não pode ser maior que o -max', en: 'in a duration -min cannot be greater than -max',
                es: 'en una duración -min no puede ser mayor que -max'
            });
            this.min = this.max = null;
        }
        if (this.startRef) { this._warnIgnored(ATTR.start); this.startRef = ''; }
        if (this.overnight) { this._warnIgnored(ATTR.overnight); this.overnight = false; }
    };

    OziTime.prototype._durationHint = function () {
        return [_t('time.hintDuration', 'Duração no formato HH:MM. Use as setas para ajustar.'),
                this.signed ? _t('time.hintSigned', 'Comece com menos para valor negativo.') : '',
                this.listMode ? _t('time.hintOpen', 'Alt+seta para baixo abre a lista.') : ''].filter(Boolean).join(' ');
    };

    OziTime.prototype._warnLimits = function (what, why) {
        var k = this._name();
        _devWarn('limits:' + k + ':' + what, {
            'pt-BR': 'campo de duração "' + k + '": ' + what + ' ignorado (' + why['pt-BR'] + ').',
            en:      'duration field "' + k + '": ' + what + ' ignored (' + why.en + ').',
            es:      'campo de duración "' + k + '": ' + what + ' ignorado (' + why.es + ').'
        });
    };

    OziTime.prototype._warnIgnored = function (attr) {
        var k = this._name();
        _devWarn('ignored:' + attr + ':' + k, {
            'pt-BR': attr + ' não vale com data-ozi-time-duration (campo "' + k + '"): foi ignorado.',
            en:      attr + ' does not apply with data-ozi-time-duration (field "' + k + '"): it was ignored.',
            es:      attr + ' no vale con data-ozi-time-duration (campo "' + k + '"): se ignoró.'
        });
    };

    OziTime.prototype._warnListMax = function () {
        var k = this._name();
        _devWarn('list-max:' + k, {
            'pt-BR': 'a lista do campo de duração "' + k + '" precisa de data-ozi-time-max: não montou. O campo segue por digitação e setas.',
            en:      'the list of duration field "' + k + '" needs data-ozi-time-max: not built. The field still works by typing and arrows.',
            es:      'la lista del campo de duración "' + k + '" necesita data-ozi-time-max: no se montó. El campo sigue por escritura y flechas.'
        });
    };

    OziTime.prototype._name = function () { return this.key || this.input.name || ''; };

    OziTime.prototype._warnExclude = function (bad) {
        var k = this._name(), b = bad.join(', ');
        _devWarn('exclude:' + k + ':' + b, {
            'pt-BR': 'data-ozi-time-exclude do campo "' + k + '": "' + b + '" não é faixa HH:MM-HH:MM e foi ignorado (o resto vale).',
            en:      'data-ozi-time-exclude of field "' + k + '": "' + b + '" is not an HH:MM-HH:MM range and was ignored (the rest applies).',
            es:      'data-ozi-time-exclude del campo "' + k + '": "' + b + '" no es un rango HH:MM-HH:MM y se ignoró (el resto vale).'
        });
    };

    OziTime.prototype._warnListLimit = function () {
        var k = this._name();
        _devWarn('list-limit:' + k, {
            'pt-BR': 'a lista do campo de hora "' + k + '" passaria de ' + LIST_LIMIT + ' horários: não montou. O campo segue por ' +
                     'digitação e setas. Use um data-ozi-time-step maior ou estreite -min/-max.',
            en:      'the list of time field "' + k + '" would have more than ' + LIST_LIMIT + ' times: not built. The field still works ' +
                     'by typing and arrows. Use a larger data-ozi-time-step or narrow -min/-max.',
            es:      'la lista del campo de hora "' + k + '" pasaría de ' + LIST_LIMIT + ' horarios: no se montó. El campo sigue por ' +
                     'escritura y flechas. Use un data-ozi-time-step mayor o reduzca -min/-max.'
        });
    };

    OziTime.prototype._opts = function () { return { seconds: this.seconds, duration: this.duration, signed: this.signed }; };

    /** Camada 3, 4a: o campo do início (`name` no mesmo form, ou `#id`); null sem `-start` ou se não achado. */
    OziTime.prototype._startEl = function (warn) {
        if (!this.startRef) return null;
        var el = _byRef(this.startRef, this.input);
        if (el === this.input) el = null;
        if (!el && warn) {
            var r = ATTR.start + '="' + this.startRef + '"';
            _devWarn('start:' + this.startRef, {
                'pt-BR': r + ': campo não achado (use o name de um campo do mesmo form, ou #id). O campo segue como hora comum.',
                en:      r + ': field not found (use the name of a field in the same form, or #id). The field works as a plain time.',
                es:      r + ': campo no encontrado (use el name de un campo del mismo form, o #id). El campo sigue como hora común.'
            });
        }
        return el;
    };

    /** Os segundos do início já preenchido com uma hora válida; senão null. */
    OziTime.prototype._startSec = function () {
        var el = this._startEl(false);
        return el ? _sec(_engine(), _textOf(el).trim()) : null;
    };

    /** Camada 3, 5b/5c: a duração do par em segundos; null enquanto faltar hora ou houver erro numa delas. */
    OziTime.prototype._total = function () {
        var a = this._startSec(), b = _sec(_engine(), _textOf(this.input).trim());
        if (a === null || b === null || !this.check().valid) return null;
        var si = _reg().of(this._startEl(false));
        if (si && !si.check().valid) return null;
        return Math.round(_engine().diff(a / 60, b / 60, { overnight: this.overnight }) * 60);
    };

    OziTime.prototype.init = function () {
        var el = this.input, self = this;
        this._readConfig();
        _setTextOf(el, this._normalized(_textOf(el), true));
        this._last = this.getValue();

        el.classList.add('ozi-time-input');

        // camada 2, 7a: com a lista, o campo vai num invólucro (como o .ozi-autocomplete-wrap); a dica, a lista e o
        // botão ficam dentro dele
        if (this.listMode) {
            this.wrap = document.createElement('div');
            this.wrap.className = 'ozi-time-wrap';
            el.parentNode.insertBefore(this.wrap, el);
            this.wrap.appendChild(el);
            // a mensagem que o validate já criou (data-ozi-error na carga) entra junto: ela é irmã do campo
            var fb = this.wrap.nextElementSibling;
            if (fb && fb.hasAttribute('data-ozi-validate-feedback')) this.wrap.appendChild(fb);
        }

        // ponto 7e: o OZI completa o que o app não pôs
        var fill = {
            inputmode:    'numeric',
            autocomplete: 'off',
            placeholder:  this.seconds ? _t('time.placeholderSeconds', 'hh:mm:ss') : _t('time.placeholder', 'hh:mm')
        };
        this._fill = fill;
        if (this.signed) delete fill.inputmode;   // camada 3, 3f: o teclado numérico do iPhone não tem o `-`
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
        this._on(el, 'blur', function () {
            if (self._destroyed) return;
            self.close('user');   // camada 2, 1c: clicar fora e o Tab fecham a lista
            self.commit('user');
        });

        this.form = el.form;
        if (this.form) {
            this._on(this.form, 'reset', function () {
                setTimeout(function () { if (!self._destroyed) self.commit('api'); }, 0);
            });
        }

        if (this.listMode) this._buildList();
        this._sig = this._signature();
        // camada 4: num redesenho (Livewire) o invólucro e o campo continuam os mesmos (ozi-integrations)
        var integ = window.OZI && window.OZI.integrations;
        if (this.wrap && integ && typeof integ._own === 'function') {
            integ._own(this.wrap, el, { wrap: true, keys: [BASE], mirror: function (host, twin) { self._dress(twin, host); } });
        }
        // camada 3, 4d: depois do init dos vizinhos, para o aviso não sair com o campo ainda por chegar
        if (this.startRef) setTimeout(function () { if (!self._destroyed) self._startEl(true); }, 0);
    };

    /** Camada 4: os atributos data-ozi-time* do momento (o servidor pode trocá-los num redesenho). */
    OziTime.prototype._signature = function () {
        return Array.prototype.filter.call(this.input.attributes, function (a) { return a.name.indexOf(BASE) === 0; })
            .map(function (a) { return a.name + '=' + a.value; }).sort().join('\n');
    };

    /** Camada 4: põe em `el` o que o OZI escreveu no campo e que falta nele (o HTML do servidor não traz). */
    OziTime.prototype._dress = function (el, from) {
        var names = this._added.concat(this._ariaSaved ? ARIA_SAVE : []);
        names.forEach(function (k) { if (!el.hasAttribute(k) && from.hasAttribute(k)) el.setAttribute(k, from.getAttribute(k)); });
        el.classList.add('ozi-time-input');
        var t = _tokens(el, 'aria-describedby');
        if (this.hintEl && t.indexOf(this.hintEl.id) === -1) { t.push(this.hintEl.id); el.setAttribute('aria-describedby', t.join(' ')); }
    };

    /**
     * Camada 4: a página foi redesenhada e o campo continua montado. Repõe o que o redesenho tirou e, se o servidor
     * mudou os atributos, relê a configuração (limites na hora; lista, duração e segundos remontam, com o foco de volta).
     */
    OziTime.prototype._refresh = function () {
        var el = this.input, self = this;
        if (this._sig !== this._signature()) {
            var was = [this.listMode, this.duration, this.signed, this.seconds].join();
            this._sig = this._signature();
            this._readConfig();
            if (was !== [this.listMode, this.duration, this.signed, this.seconds].join()) {
                var had = document.activeElement === el, s = el.selectionStart, e = el.selectionEnd;
                this.reload();
                if (had) { el.focus({ preventScroll: true }); try { el.setSelectionRange(s, e); } catch (x) {} }
                return;
            }
            if (this.hintEl) this.hintEl.textContent = this.hint;
            if (this.isOpen) {
                this._render();
                if (!this._items.length) this.close('api');
                else { this._pop.place(); this._highlight(this._nearest(this._target()), false, true); }
            }
        }
        if (this.hintEl && !this.hintEl.isConnected) el.insertAdjacentElement('afterend', this.hintEl);
        this._added.forEach(function (k) { if (!el.hasAttribute(k)) el.setAttribute(k, self._fill[k]); });
        this._dress(el, el);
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
        if (e && (e.inputType === 'insertFromPaste' || e.inputType === 'insertFromDrop')) { this.commit('user'); }
        else if (el.selectionStart === text.length && _engine().complete(text, this._opts())) this.commit('user');
        // camada 2, 2c: com a lista aberta, digitar não filtra: leva o destaque ao item mais perto, sem escolher
        if (this.isOpen) {
            var p = _engine().parse(text.trim(), this._opts());
            this._highlight(p.valid ? this._nearest(p.seconds) : -1, true, false);
        }
    };

    OziTime.prototype._part = function (caret, text) {
        var c1 = text.indexOf(':');
        if (c1 < 0 || caret <= c1) return 'h';
        var c2 = text.indexOf(':', c1 + 1);
        return (this.seconds && c2 > -1 && caret > c2) ? 's' : 'm';
    };

    OziTime.prototype._onKeydown = function (e) {
        var el = this.input;
        // camada 2, 4b: Alt+↓ abre, Alt+↑ fecha
        if (this.dropdown && e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault();
            if (e.key === 'ArrowDown') this.open('user'); else this.close('user');
            return;
        }
        if (e.altKey || e.ctrlKey || e.metaKey) return;
        // camada 2, 4b: com a lista aberta, as setas andam nela (o campo não muda); Home/End ficam com o texto
        if (this.isOpen) {
            switch (e.key) {
                case 'ArrowDown': case 'ArrowUp':
                    e.preventDefault(); this._move(e.key === 'ArrowDown' ? 1 : -1); return;
                case 'PageDown': case 'PageUp':
                    e.preventDefault(); this._page(e.key === 'PageDown' ? 1 : -1); return;
                case 'Enter':
                    // escolhe e fecha SEM enviar o form (autor, 24/12); destaque vindo da digitação: vale o digitado
                    e.preventDefault();
                    if (this._hl > -1 && !this._hlTyping) this._choose(this._hl);
                    else { this.commit('user'); this.close('user'); }
                    return;
                case 'Escape':
                    // só a lista; com ela fechada o Esc é da camada em volta (como no select e no autocomplete)
                    e.preventDefault(); this.close('user'); return;
                case 'Tab':
                    this.close('user'); break;   // e segue: o Tab sai do campo (3c)
            }
        }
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

    /** Camada 3: segundos de uma duração (com sinal); null se vazia ou inválida. */
    function _durSec(v) { if (!v) return null; var p = _engine().parse(v, { duration: true, signed: true, seconds: true }); return p.valid ? p.seconds : null; }

    /** Camada 3, 4a/5b: `#id`, ou o `name` no mesmo form (fora de form, só entre os sem form), como o data-ozi-match. */
    function _byRef(ref, from) {
        if (ref.charAt(0) === '#') return document.getElementById(ref.slice(1));
        var form = from.form || (from.closest && from.closest('form'));
        if (form) {
            var n = form.elements.namedItem(ref);
            if (n && !n.tagName && n.length !== undefined) n = n[0];
            return n || null;
        }
        var list = document.getElementsByName(ref);
        for (var i = 0; i < list.length; i++) if (list[i] !== from && !list[i].form) return list[i];
        return null;
    }

    /** Camada 3, ponto 2: ↑/↓ numa duração. Sem volta no dia; ↑ sempre aumenta; sem `signed` para no zero. */
    OziTime.prototype._arrowDuration = function (dir) {
        var E = _engine(), el = this.input, text = _textOf(el);
        var min = _durSec(this.min), hi = _durSec(this.max), lo = min === null ? (this.signed ? null : 0) : min;
        var st = this.step ? this.step * 60 : 0, base = min === null ? 0 : min;
        var next, part = 'm', limit = null;
        if (!text.trim()) {
            next = Math.max(0, lo === null ? 0 : lo);   // 2c
            if (hi !== null && next > hi) next = hi;
        } else {
            var p = E.parse(text, this._opts());
            if (!p.valid) return;
            part = this._part(el.selectionStart, text);
            var cur = p.seconds;
            if (part === 'h') next = cur + dir * 3600;
            else if (part === 's') next = cur + dir;
            else if (st) {
                var off = (((cur - base) % st) + st) % st;
                next = off ? (dir > 0 ? cur + (st - off) : cur - off) : cur + dir * st;
            } else next = cur + dir * 60;
            if (hi !== null && next > hi) { next = hi; limit = 'max'; }
            if (lo !== null && next < lo) { next = lo; limit = 'min'; }
        }
        this._applyArrow(E.formatSeconds(next, { duration: true, seconds: this.seconds || next % 60 !== 0 }), part, limit);
    };

    function _sec(engine, v) { if (!v) return null; var p = engine.parse(v, { seconds: true }); return p.valid ? p.seconds : null; }

    /** ↑/↓ (ponto 3b): parte do cursor, transporte, passo a partir do -min, para no limite. */
    OziTime.prototype._arrow = function (dir) {
        if (this.duration) { this._arrowDuration(dir); return; }
        var E = _engine(), el = this.input, text = _textOf(el);
        var lo = _sec(E, this.min), hi = _sec(E, this.max);
        var night = lo !== null && hi !== null && lo > hi;
        var st = this.step ? this.step * 60 : 0, base = lo === null ? 0 : lo;
        var next, part, limit = null;

        if (!text.trim() && this._startEl(false)) {
            // camada 3, 4e (autor, 24/12): o fim vazio começa em 00:00, ou no -min
            next = this._skip(lo === null ? 0 : lo, 1, st, base) % DAY;
            part = 'm';
        } else if (!text.trim()) {
            // vazio: a hora atual, no passo (para cima), ou o -min se ele vier depois
            var now = new Date();
            next = now.getHours() * 3600 + now.getMinutes() * 60;
            if (st) { var off0 = (((next - base) % st) + st) % st; if (off0) next += st - off0; }
            next = this._skip(next % DAY, 1, st, base) % DAY;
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

            // camada 2, 3e: a seta pula a faixa bloqueada (11:45 ↑ com passo 15 → 13:00)
            next = this._skip(next, dir, st, base);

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

        this._applyArrow(E.formatSeconds(next, { seconds: this.seconds || (next % 60 !== 0) }), part, limit);
    };

    /** O fim comum das setas: grava, devolve o cursor à parte, fecha a hora e anuncia (com o limite, se parou nele). */
    OziTime.prototype._applyArrow = function (value, part, limit) {
        var el = this.input, c1 = value.indexOf(':');
        _setTextOf(el, value);
        var caret = part === 'h' ? c1 : (part === 's' ? value.length : c1 + 3);
        try { el.setSelectionRange(caret, caret); } catch (e) { /* sem seleção */ }
        this.commit('user');
        this._announce(limit ? _t(limit === 'min' ? 'time.atMin' : 'time.atMax',
            limit === 'min' ? '{value}, mínimo' : '{value}, máximo', { value: value }) : value);
    };

    /**
     * Camada 2, 3e: `s` (segundos, sem dar a volta no dia, para os limites ainda verem a virada) caiu numa faixa
     * bloqueada → para frente, o fim da faixa (livre), no passo; para trás, o último horário antes do início.
     */
    OziTime.prototype._skip = function (s, dir, st, base) {
        if (!this.ranges || !this.ranges.length) return s;
        var E = _engine();
        for (var n = 0; n < 8; n++) {
            var m = ((s % DAY) + DAY) % DAY;
            var r = E.excluded(m / 60, this.ranges);
            if (!r) return s;
            if (dir > 0) {
                s += (r.toS - m + DAY) % DAY;
                if (st) { var up = (((s - base) % st) + st) % st; if (up) s += st - up; }
            } else {
                s -= ((m - r.fromS + DAY) % DAY) + 1;
                s -= st ? ((((s - base) % st) + st) % st) : (((s % 60) + 60) % 60);
            }
        }
        return s;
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

    /* ─── a lista de horários (camada 2) ─────────── */

    function _make(tag, cls, attrs) {
        var n = document.createElement(tag);
        if (cls) n.className = cls;
        Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
        return n;
    }

    // [3.x B13] class:parte: classes do app numa parte (data-ozi-time-class-{parte})
    function _part(node, owner, part) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        return h && h._partClass ? h._partClass(node, owner, 'data-ozi-time-class-' + part) : node;
    }

    function _locale() {
        var l = window.OZI && window.OZI.lang && window.OZI.lang.current;
        return l || (document.documentElement && document.documentElement.lang) || '';
    }

    // camada 2, 2b: o texto do item no costume do idioma (`8:30 AM` em en-US); o valor continua HH:MM
    var _fmt = {};
    function _label(s) {
        var loc = _locale();
        if (!(loc in _fmt)) {
            try {
                var f0 = new Intl.DateTimeFormat(loc || undefined, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
                // idioma de 24 h: a hora com 2 dígitos, como o campo (08:30 em pt-BR; o `numeric` daria 8:30)
                var ro = f0.resolvedOptions();
                var h24 = ro.hourCycle ? (ro.hourCycle === 'h23' || ro.hourCycle === 'h24') : ro.hour12 === false;
                _fmt[loc] = h24 ? new Intl.DateTimeFormat(loc || undefined, { hour: '2-digit', minute: '2-digit', timeZone: 'UTC', hourCycle: 'h23' }) : f0;
            } catch (e) { _fmt[loc] = null; }
        }
        var f = _fmt[loc];
        return f ? f.format(new Date(Date.UTC(1970, 0, 1, Math.floor(s / 3600), Math.floor((s % 3600) / 60))))
                 : _engine().formatSeconds(s - (s % 60));
    }

    /** Camada 3, 6a: a duração ao lado do horário (`30 min`, `1 h`, `1 h 30 min`: símbolos iguais nos três idiomas). */
    function _gap(s) {
        var m = Math.floor(s / 60), h = Math.floor(m / 60);
        m = m % 60;
        return [h ? h + ' h' : '', (m || !h) ? m + ' min' : ''].filter(Boolean).join(' ');
    }

    /** Camada 3, 6a/6b: os horários de agora. Com o início preenchido, só os depois dele (com -overnight, dando a volta). */
    OziTime.prototype._slotsNow = function () {
        var a = this._startSec(), all = this.slots || [];
        if (a === null) return all;
        if (!this.overnight) return all.filter(function (s) { return s > a; });
        return all.filter(function (s) { return s !== a; })
                  .sort(function (x, y) { return ((x - a + DAY) % DAY) - ((y - a + DAY) % DAY); });
    };

    OziTime.prototype._buildList = function () {
        var el = this.input, self = this;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        this.listId = 'ozi-time-list-' + (++_seq);

        this.dropdown = _part(_make('div', 'ozi-time-dropdown'), el, 'dropdown');
        this.dropdown.style.display = 'none';
        this.listEl = _make('div', 'ozi-time-list', {
            id: this.listId, role: 'listbox',
            'aria-label': this.duration ? _t('time.listLabelDuration', 'Durações') : _t('time.listLabel', 'Horários')
        });
        this.dropdown.appendChild(this.listEl);
        this.wrap.appendChild(this.dropdown);

        // 7a/4e: o relógio por cima do campo, na ponta; fora do Tab (o teclado tem o Alt+↓), para mouse e toque
        if (this.listMode === 'button') {
            this.toggle = _make('button', 'ozi-time-toggle', {
                type: 'button', tabindex: '-1',
                'aria-label': this.duration ? _t('time.openListDuration', 'Abrir a lista de durações') : _t('time.openList', 'Abrir a lista de horários')
            });
            var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('viewBox', '0 0 24 24');
            svg.setAttribute('aria-hidden', 'true');
            svg.setAttribute('focusable', 'false');
            var path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            path.setAttribute('d', CLOCK);
            path.setAttribute('fill', 'currentColor');
            svg.appendChild(path);
            this.toggle.appendChild(svg);
            _part(this.toggle, el, 'toggle');
            el.insertAdjacentElement('afterend', this.toggle);
            this.wrap.classList.add('has-toggle');
            this._on(this.toggle, 'mousedown', function (e) { e.preventDefault(); });   // o foco fica no campo
            this._on(this.toggle, 'click', function () {
                if (self.isOpen) self.close('user');
                else { try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } self.open('user'); }
            });
        }

        // 4a: o combobox no próprio <input>; o foco fica sempre nele
        this._ariaSaved = {};
        ARIA_SAVE.forEach(function (a) { self._ariaSaved[a] = el.getAttribute(a); });
        el.setAttribute('role', 'combobox');
        el.setAttribute('aria-haspopup', 'listbox');
        el.setAttribute('aria-expanded', 'false');
        el.setAttribute('aria-controls', this.listId);
        el.removeAttribute('aria-activedescendant');

        // 5a–5c: o popover do core (top layer, abre para cima, fecha quando o campo sai da vista)
        this._pop = h.popover(this.dropdown, {
            field:    el,   // a lista tem a largura do campo, não a do invólucro (camada 4)
            onLost:   function () { self.close('user'); },
            onClosed: function () { self.close('user'); }
        });

        // 1b: o clique no campo abre (o foco pelo Tab não)
        this._on(el, 'click', function () { if (!self.isOpen) self.open('user'); });
        // a lista não tira o foco do campo (clique no item, na barra de rolagem)
        this._on(this.dropdown, 'mousedown', function (e) { e.preventDefault(); });
        this._on(this.dropdown, 'click', function (e) {
            var opt = e.target.closest && e.target.closest('[role="option"]');
            if (!opt || !self.listEl.contains(opt)) return;
            self._choose(+opt.getAttribute('data-index'));   // 3c: o apagado não escolhe (_choose confere)
        });
    };

    /** Os itens da lista (2a): o valor, se está bloqueado (3c) e se é o valor atual (2d). */
    OziTime.prototype._render = function () {
        var E = _engine(), self = this, current = this.getValue(), start = this._startSec();
        this.listEl.textContent = '';
        this._items = this._slotsNow().map(function (s, i) {
            var value = E.formatSeconds(s, { seconds: self.seconds, duration: self.duration });
            var off = !!E.excluded(s / 60, self.ranges);
            var sel = value === current;
            var opt = _make('div', 'ozi-time-option' + (off ? ' is-disabled' : '') + (sel ? ' is-selected' : ''), {
                id: self.listId + '-' + i, role: 'option', 'data-index': String(i), 'data-value': value,
                'aria-selected': sel ? 'true' : 'false'
            });
            _part(opt, self.input, 'option');
            if (off) opt.setAttribute('aria-disabled', 'true');
            opt.textContent = self.duration ? E.formatSeconds(s, { duration: true }) : _label(s);
            if (start !== null) {
                opt.appendChild(document.createTextNode(' '));
                var gap = _part(_make('span', 'ozi-time-option-duration'), self.input, 'option-duration');
                gap.textContent = '(' + _gap((s - start + DAY) % DAY) + ')';
                opt.appendChild(gap);
            }
            self.listEl.appendChild(opt);
            return { s: s, value: value, off: off, el: opt };
        });
    };

    /** O índice do item mais perto de `s` (segundos), contando a volta do dia; pula os bloqueados. -1 sem itens. */
    OziTime.prototype._nearest = function (s) {
        var items = this._items || [], best = -1, dist = Infinity;
        if (s === null || s === undefined) return -1;
        for (var i = 0; i < items.length; i++) {
            var d = Math.abs(items[i].s - s);
            if (!this.duration) d = Math.min(d, DAY - d);
            if (d < dist) { dist = d; best = i; }
        }
        if (best > -1 && items[best].off) {
            var f = this._step(best, 1);
            best = f !== best ? f : this._step(best, -1);
        }
        return best > -1 && items[best].off ? -1 : best;
    };

    /** A partir de `i`, o próximo item livre na direção `dir` (para no fim, sem dar a volta); `i` se não há. */
    OziTime.prototype._step = function (i, dir) {
        var items = this._items;
        for (var j = i + dir; j >= 0 && j < items.length; j += dir) if (!items[j].off) return j;
        return i;
    };

    OziTime.prototype._highlight = function (i, fromTyping, center) {
        var items = this._items || [];
        if (this._hl > -1 && items[this._hl]) items[this._hl].el.classList.remove('is-active');
        this._hl = (i > -1 && items[i]) ? i : -1;
        this._hlTyping = !!fromTyping;
        if (this._hl < 0) { this.input.removeAttribute('aria-activedescendant'); return; }
        var o = items[this._hl].el, box = this.dropdown;
        o.classList.add('is-active');
        // 4c: quem fala com a lista aberta é o aria-activedescendant
        this.input.setAttribute('aria-activedescendant', o.id);
        // rola só a lista (scrollIntoView rolaria a página também)
        if (center) box.scrollTop = Math.max(0, o.offsetTop - (box.clientHeight - o.offsetHeight) / 2);
        else if (o.offsetTop < box.scrollTop) box.scrollTop = o.offsetTop;
        else if (o.offsetTop + o.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = o.offsetTop + o.offsetHeight - box.clientHeight;
    };

    /** 4b: ↑/↓ com a lista aberta (pula os bloqueados, para no fim). */
    OziTime.prototype._move = function (dir) {
        if (!this._items || !this._items.length) return;
        var i = this._hl;
        if (i < 0) i = this._nearest(this._target());
        else i = this._step(i, dir);
        this._highlight(i, false, false);
    };

    /** 4b: PageUp/PageDown pulam 1 hora (o item mais perto de uma hora adiante ou atrás, sem dar a volta). */
    OziTime.prototype._page = function (dir) {
        var items = this._items;
        if (!items || !items.length) return;
        if (this._hl < 0) { this._move(dir); return; }
        var per = Math.max(1, Math.round(3600 / ((this.step || 30) * 60)));
        var j = Math.max(0, Math.min(items.length - 1, this._hl + dir * per));
        if (items[j].off) { var k = this._step(j, dir); j = k !== j ? k : this._step(j, -dir); }
        if (!items[j].off) this._highlight(j, false, false);
    };

    /** Para onde a lista abre (1b/2d): a hora do campo, ou a hora de agora com o campo vazio ou sem hora. */
    OziTime.prototype._target = function () {
        var p = _engine().parse(_textOf(this.input).trim(), this._opts());
        if (p.valid) return p.seconds;
        if (this.duration) return 0;
        // camada 3, 6a: fim vazio com o início preenchido: a lista abre no 1º horário depois dele
        if (this._startSec() !== null && this._items && this._items.length) return this._items[0].s;
        var now = new Date();
        return now.getHours() * 3600 + now.getMinutes() * 60;
    };

    OziTime.prototype._detail = function (source) {
        return { component: 'ozi-time', name: this._name(), value: this.getValue(), minutes: this._minutes(), source: source };
    };

    OziTime.prototype._emitState = function (name, source) {
        var h = window.OZI && window.OZI.helpers, d = this._detail(source);
        if (h && typeof h.emit === 'function') h.emit(this.input, name, d);
        else this.input.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: d }));
    };

    /** API e 1b: abre a lista (`ozi:open`). Campo desabilitado ou só leitura não abre. */
    OziTime.prototype.open = function (source) {
        var el = this.input;
        if (!this.dropdown || this.isOpen || this._destroyed || el.disabled || el.readOnly) return false;
        this._render();
        if (!this._items.length) return false;   // camada 3: nenhum horário depois do início
        this.isOpen = true;
        this.dropdown.style.display = '';
        this._pop.open();          // antes de medir
        el.setAttribute('aria-expanded', 'true');
        this._pop.place();
        this._hl = -1;
        this._highlight(this._nearest(this._target()), false, true);
        this._emitState('ozi:open', source || 'api');
        return true;
    };

    /** API e 1c: fecha a lista sem escolher (`ozi:close`). */
    OziTime.prototype.close = function (source) {
        if (!this.isOpen) return false;
        this.isOpen = false;
        this._pop.close();
        this.dropdown.style.display = 'none';
        this.input.setAttribute('aria-expanded', 'false');
        this._highlight(-1, false, false);
        this._emitState('ozi:close', source || 'api');
        return true;
    };

    /** Escolhe o item `i` (clique, Enter): o valor entra no campo, `ozi:change` da camada 1, a lista fecha. */
    OziTime.prototype._choose = function (i) {
        var it = this._items && this._items[i];
        if (!it || it.off) return;
        var el = this.input;
        _setTextOf(el, it.value);
        try { el.setSelectionRange(it.value.length, it.value.length); } catch (e) { /* sem seleção */ }
        this.commit('user');
        this.close('user');
    };

    /* ─── regras para o validate (ponto 6) ─────── */

    OziTime.prototype.check = function () {
        var E = _engine(), text = _textOf(this.input).trim();
        if (!text) return { valid: true, rule: null };   // vazio: o obrigatório é do validate
        var p = E.parse(text, this._opts());
        if (this.duration) return this._checkDuration(p);
        if (!p.valid) return { valid: false, rule: 'format', params: { format: this.seconds ? 'HH:MM:SS' : 'HH:MM' }, lang: 'time.format' };
        var show = function (v) { var q = E.parse(v, { seconds: true }); return q.valid ? (q.seconds % 60 ? q.value : E.formatSeconds(q.seconds)) : v; };
        var lo = this.min, hi = this.max;
        if (lo && hi && E.compare(lo, hi) > 0) {
            if (!E.inRange(p.value, lo, hi)) return { valid: false, rule: 'range', params: { min: show(lo), max: show(hi) }, lang: 'time.range' };
        } else {
            if (lo && E.compare(p.value, lo) < 0) return { valid: false, rule: 'min', params: { min: show(lo) }, lang: 'time.min' };
            if (hi && E.compare(p.value, hi) > 0) return { valid: false, rule: 'max', params: { max: show(hi) }, lang: 'time.max' };
        }
        // camada 3, 4b/5a: o fim depois do início (igual é erro; com -overnight, antes é o dia seguinte)
        var a = this._startSec();
        if (a !== null && (p.seconds === a || (p.seconds < a && !this.overnight))) {
            return { valid: false, rule: 'after', params: { start: show(E.formatSeconds(a, { seconds: true })) }, lang: 'time.after' };
        }
        // camada 2, 3d: dentro de uma faixa bloqueada; o texto não é corrigido
        var r = E.excluded(p.value, this.ranges);
        if (r) return { valid: false, rule: 'exclude', params: { from: r.from, to: r.to }, lang: 'time.exclude' };
        if (this.step && !E.onStep(p.value, this.step, lo)) return { valid: false, rule: 'step', params: { step: this.step }, lang: 'time.step' };
        return { valid: true, rule: null };
    };

    /** Camada 3, ponto 3: as mesmas regras, com os textos da duração. */
    OziTime.prototype._checkDuration = function (p) {
        var E = _engine();
        if (!p.valid) {
            return p.reason === 'sign'
                ? { valid: false, rule: 'format', params: { format: this.seconds ? 'HH:MM:SS' : 'HH:MM' }, lang: 'time.formatSign' }
                : { valid: false, rule: 'format', params: { format: this.seconds ? 'HH:MM:SS' : 'HH:MM' }, lang: 'time.formatDuration' };
        }
        var show = function (s) { return E.formatSeconds(s, { duration: true, seconds: s % 60 !== 0 }); };
        var lo = _durSec(this.min), hi = _durSec(this.max);
        if (lo !== null && p.seconds < lo) return { valid: false, rule: 'min', params: { min: show(lo) }, lang: 'time.minDuration' };
        if (hi !== null && p.seconds > hi) return { valid: false, rule: 'max', params: { max: show(hi) }, lang: 'time.maxDuration' };
        if (this.step && (p.seconds - (lo || 0)) % (this.step * 60) !== 0) {
            return { valid: false, rule: 'step', params: { step: this.step }, lang: 'time.step' };
        }
        return { valid: true, rule: null };
    };

    /* ─── o total do par (camada 3, 5b) ─────────── */

    /**
     * Escreve a duração em cada [data-ozi-time-total]. `changed`: só os totais do par desse campo, e o <input> avisa
     * (input + change, como a integração do core, para o wire:model). Sem ele (montagem, morph, reset): todos, calado.
     */
    function _updateTotals(changed) {
        var reg = _reg();
        if (!reg || !_engine()) return;
        Array.prototype.forEach.call(document.querySelectorAll('[' + TOTAL + ']'), function (out) {
            var ref = String(out.getAttribute(TOTAL) || '').trim();
            var end = ref ? _byRef(ref, out) : null, inst = end ? reg.of(end) : null;
            if (!inst || !inst.startRef) { if (!changed) _warnTotal(ref); return; }
            if (changed && changed !== end && changed !== inst._startEl(false)) return;
            var s = inst._total();
            var v = s === null ? '' : _engine().formatSeconds(s, { duration: true, seconds: s % 60 !== 0 });
            if (!/^(INPUT|TEXTAREA)$/.test(out.tagName)) { if (out.textContent !== v) out.textContent = v; return; }
            if (out.value === v) return;
            out.value = v;
            if (!changed) return;
            out.dispatchEvent(new CustomEvent('input',  { bubbles: true, detail: v }));
            out.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: v }));
        });
    }

    function _warnTotal(ref) {
        var r = TOTAL + '="' + ref + '"';
        _devWarn('total:' + ref, {
            'pt-BR': r + ': aponte para o campo do fim (name no mesmo form, ou #id), um data-ozi-time com data-ozi-time-start. O total ficou vazio.',
            en:      r + ': point to the end field (name in the same form, or #id), a data-ozi-time with data-ozi-time-start. The total stays empty.',
            es:      r + ': apunte al campo del fin (name en el mismo form, o #id), un data-ozi-time con data-ozi-time-start. El total quedó vacío.'
        });
    }

    function _bindTotals() {
        var onChange = function (e) { if (e.target && e.target.nodeType === 1) _updateTotals(e.target); };
        document.addEventListener('ozi:change', onChange);
        document.addEventListener('change', onChange);   // início que não é ozi-time
        document.addEventListener('reset', function () { setTimeout(function () { _updateTotals(null); }, 0); });
    }

    /* ─── ciclo de vida ─────────────────────────── */

    OziTime.prototype.destroy = function () {
        if (this._destroyed) return;
        this.close('api');
        this._destroyed = true;
        clearTimeout(this._announceTimer);
        this._off.forEach(function (f) { f(); });
        this._off = [];
        var el = this.input, self = this;
        // camada 2: a lista, o botão, o ARIA do combobox e o invólucro saem; o <input> volta ao lugar
        if (this._pop) this._pop.destroy();
        if (this.dropdown && this.dropdown.parentNode) this.dropdown.parentNode.removeChild(this.dropdown);
        if (this.toggle && this.toggle.parentNode) this.toggle.parentNode.removeChild(this.toggle);
        if (this._ariaSaved) {
            ARIA_SAVE.forEach(function (a) {
                var v = self._ariaSaved[a];
                if (v === null || v === undefined) el.removeAttribute(a); else el.setAttribute(a, v);
            });
        }
        if (this.hintEl) {
            var id = this.hintEl.id;
            var t = _tokens(el, 'aria-describedby').filter(function (x) { return x !== id; });
            if (t.length) el.setAttribute('aria-describedby', t.join(' ')); else el.removeAttribute('aria-describedby');
            if (this.hintEl.parentNode) this.hintEl.parentNode.removeChild(this.hintEl);
        }
        this._added.forEach(function (k) { el.removeAttribute(k); });
        el.classList.remove('ozi-time-input');
        if (this.wrap && window.OZI && OZI.integrations && OZI.integrations._disown) OZI.integrations._disown(this.wrap);
        if (this.wrap && this.wrap.parentNode) {
            // o que o app pôs no invólucro (o feedback do validate, por exemplo) sai junto com o campo, na mesma ordem
            var parent = this.wrap.parentNode;
            while (this.wrap.firstChild) parent.insertBefore(this.wrap.firstChild, this.wrap);
            parent.removeChild(this.wrap);
        }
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
                var mounted = reg.of(el);
                if (mounted) { mounted._refresh(); return; }
                if (!_mountable(el)) return;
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
            _updateTotals(null);
        },
        get:     function (k) { return _resolve(k); },
        getAll:  function (k) { var reg = _reg(); return reg ? reg.getAll(k) : []; },
        value:   function (k, v) { var i = _resolve(k); if (!i) return undefined; return v === undefined ? i.getValue() : i.setValue(v); },
        clear:   function (k) { var i = _resolve(k); if (i) i.clear(); },
        reload:  function (k) { var i = _resolve(k); return i ? i.reload() : null; },
        destroy: function (k) { var i = _resolve(k); if (i) i.destroy(); },
        // camada 2, 7c: abre e fecha a lista pela API (`ozi:open`/`ozi:close` com source 'api'); sem lista, false
        open:    function (k) { var i = _resolve(k); return i ? i.open('api') : false; },
        close:   function (k) { var i = _resolve(k); return i ? i.close('api') : false; },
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
                    max:     i.max,
                    exclude: (i.ranges || []).map(function (r) { return r.from + '-' + r.to; }),
                    duration:  i.duration ? (i.signed ? 'signed' : 'positive') : null,
                    start:     i.startRef || null,
                    overnight: i.overnight,
                    list:    i.listMode,
                    open:    !!i.isOpen,
                    items:   i.slots ? i._slotsNow().length : 0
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
            check: function (el) { var i = _resolve(el); return i ? i.check() : { valid: true, rule: null }; },
            // camada 3, 4c: mexeu no início, o fim é conferido de novo
            dependents: function (el) {
                return timeAPI.getAll().filter(function (i) { return i.startRef && i._startEl(false) === el; })
                              .map(function (i) { return i.input; });
            }
        });
    }

    function _boot() {
        var OZI = window.OZI;
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.time = timeAPI;
        }
        _registerAdapter();
        _bindTotals();
        timeAPI.init();
        if (OZI && OZI.hooks && OZI.hooks.afterRender && typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:time', function (root) { timeAPI.init(root); });
        }
    }

    if (window.OZI && window.OZI.components) window.OZI.components.time = timeAPI;

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _boot);
    else _boot();

})(window, document);
