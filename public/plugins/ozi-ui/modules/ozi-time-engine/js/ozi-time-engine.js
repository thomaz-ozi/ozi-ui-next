/**
 * ------------------------------------------
 * ozi-time-engine
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-24) — K5, camada 1 (ozi-time.md, ponto 1): o motor de hora, sem DOM e sem estado, no padrão do
 *   ozi-password-rules e do ozi-editor-sanitize. Lê o que a pessoa digitou (`830` → `08:30`), formata, soma, compara,
 *   confere faixa e passo. Quem usa: o componente ozi-time (camada 1) e, depois, o ozi-date (K6, motor comum, K5-j);
 *   o app também pode chamar direto (conta de horas sem campo).
 *
 *   Leitura (ponto 3a):
 *     - só dígitos: 1–2 = hora (`8` → 08:00); 3–4 = hora + minutos (`830`, `1430`); com segundos, 5–6 dígitos
 *       (`83015` → 08:30:15);
 *     - separadores `:` `h` `.` `,` espaço: `8:30`, `8h30`, `8.30`, `8,30`, `8 30`; um dígito depois do separador é o
 *       minuto (`8:5` → 08:05); `8h` → 08:00;
 *     - am/pm em qualquer idioma (`8pm`, `8:30 PM`, `12am` → 00:00);
 *     - `24:00`, `83`, `25:99` não viram hora (`24:00` é do modo duração, camada 3).
 *   Sem `seconds`, segundos que vieram (`08:30:00` de uma coluna TIME) somem quando são `:00`; outros (`08:30:15`)
 *   ficam no valor e o resultado marca `extraSeconds` (o componente avisa, ponto 2e).
 *
 * 3.0 (2026-12-24) — K5, camada 2 (a lista de horários): `slots({ min, max, step, limit })` monta os horários da
 *   lista (de 30 em 30 sem passo, na ordem do turno quando passa da meia-noite, `null` acima de 288);
 *   `parseRanges(texto)` lê o `-exclude` (`12:00-13:00, 15:00-15:30`) e `excluded(hora, faixas)` diz qual faixa
 *   bloqueia a hora (início bloqueado, fim livre).
 *
 * 3.0 (2026-12-24) — K5, camada 3 (duração e intervalo): `{ duration: true, signed? }` em parse, complete, format,
 *   formatSeconds, add e slots: sem o teto de 24 h (`22030` → `220:30`; a partir de 3 dígitos os 2 últimos são os
 *   minutos), negativo só com `signed` (sem ele, `reason: 'sign'`), sem dar a volta no dia. `diff(início, fim,
 *   { overnight? })` devolve os minutos entre duas horas do dia.
 *
 * Dependências: nenhuma. Expõe: OZI.modules.timeEngine.
 * O que NÃO faz: não lê atributo, não mexe no DOM, não emite evento (é do ozi-time).
 */

(function (window) {
    'use strict';

    if (window.OZI && window.OZI.modules && window.OZI.modules.timeEngine) return;

    var DAY = 86400;   // segundos num dia

    function pad(n) { return (n < 10 ? '0' : '') + n; }

    // am/pm no fim, com ou sem pontos e espaço (`8pm`, `8:30 PM`, `8 p.m.`)
    var AMPM = /\s*([ap])\.?\s*m\.?$/i;

    /**
     * Lê o texto em { h, m, s, ampm } (números ainda sem conferir) ou null quando não tem forma de hora.
     */
    function _split(text, withSeconds) {
        var t = String(text == null ? '' : text).trim().toLowerCase();
        if (!t) return null;
        var ampm = null;
        var mm = AMPM.exec(t);
        if (mm) { ampm = mm[1]; t = t.slice(0, mm.index).trim(); }
        if (!t) return null;

        if (/^\d+$/.test(t)) {
            var L = t.length;
            if (L <= 2) return { h: +t, m: 0, s: 0, ampm: ampm };
            if (L <= 4) return { h: +t.slice(0, L - 2), m: +t.slice(L - 2), s: 0, ampm: ampm };
            if (withSeconds && L <= 6) {
                return { h: +t.slice(0, L - 4), m: +t.slice(L - 4, L - 2), s: +t.slice(L - 2), ampm: ampm };
            }
            return null;
        }

        // com separador: `8:30`, `8h30`, `8h`, `8.30`, `8,30`, `8 30`, `08:30:15`
        var p = /^(\d{1,2})\s*(?:[:h.,]|\s)\s*(\d{1,2})?(?:\s*[:.,]\s*(\d{1,2}))?$/.exec(t);
        if (!p) return null;
        return { h: +p[1], m: p[2] === undefined ? 0 : +p[2], s: p[3] === undefined ? 0 : +p[3], ampm: ampm };
    }

    /**
     * [camada 3, 1a–1c e 2g] duração: horas sem teto, sinal opcional. { valid, …, reason: 'sign' } quando só o sinal
     * impede (negativo sem `signed`).
     */
    var DURATION = /^(\d{1,6})\s*(?:[:h.,]|\s)\s*(\d{1,2})?(?:\s*[:.,]\s*(\d{1,2}))?$/;
    function _parseDuration(text, opts) {
        var withSeconds = !!opts.seconds;
        var bad = { valid: false, value: null, minutes: null, seconds: null, extraSeconds: false };
        var t = String(text == null ? '' : text).trim().toLowerCase();
        var neg = /^[-\u2212]/.test(t);
        if (neg) t = t.slice(1).trim();
        var h, m = 0, s = 0, L = t.length;
        if (/^\d{1,10}$/.test(t)) {
            if (L <= 2) h = +t;
            else if (withSeconds && L > 4) { h = +t.slice(0, L - 4); m = +t.slice(L - 4, L - 2); s = +t.slice(L - 2); }
            else { h = +t.slice(0, L - 2); m = +t.slice(L - 2); }
        } else {
            var p = DURATION.exec(t);
            if (!p) return bad;
            h = +p[1]; m = p[2] === undefined ? 0 : +p[2]; s = p[3] === undefined ? 0 : +p[3];
        }
        if (h > 999999 || m > 59 || s > 59) return bad;
        var total = h * 3600 + m * 60 + s;
        if (neg && total) {
            if (!opts.signed) { bad.reason = 'sign'; return bad; }
            total = -total;
        }
        var extra = !withSeconds && s !== 0;
        return {
            valid: true,
            value: formatSeconds(total, { seconds: withSeconds || extra, duration: true }),
            minutes: total < 0 ? -Math.floor(-total / 60) || 0 : Math.floor(total / 60),
            seconds: total,
            extraSeconds: extra
        };
    }

    /**
     * parse(texto, { seconds?, duration?, signed? }) → { valid, value, minutes, seconds, extraSeconds, reason? }
     *   value:   'HH:MM' (ou 'HH:MM:SS' com `seconds`, ou com segundos que vieram e não são :00); null se não vira hora
     *   minutes: minutos desde 00:00 (inteiro); seconds: segundos desde 00:00
     */
    function parse(text, opts) {
        if (opts && opts.duration) return _parseDuration(text, opts);
        var withSeconds = !!(opts && opts.seconds);
        var bad = { valid: false, value: null, minutes: null, seconds: null, extraSeconds: false };
        var r = _split(text, withSeconds);
        if (!r) return bad;
        var h = r.h;
        if (r.ampm) {
            if (h < 1 || h > 12) return bad;
            h = (h % 12) + (r.ampm === 'p' ? 12 : 0);
        }
        if (h > 23 || r.m > 59 || r.s > 59) return bad;
        var total = h * 3600 + r.m * 60 + r.s;
        var extra = !withSeconds && r.s !== 0;
        return {
            valid: true,
            value: formatSeconds(total, { seconds: withSeconds || extra }),
            minutes: h * 60 + r.m,
            seconds: total,
            extraSeconds: extra
        };
    }

    /**
     * Segundos desde 00:00 → 'HH:MM' (ou 'HH:MM:SS'); dá a volta no dia (86400 → 00:00). Com `duration`, não dá a
     * volta e leva o sinal (158400 → 44:00; -9000 → -02:30).
     */
    function formatSeconds(total, opts) {
        if (opts && opts.duration) {
            var n = Math.round(total), a = Math.abs(n);
            var d = pad(Math.floor(a / 3600)) + ':' + pad(Math.floor(a / 60) % 60) + (opts.seconds ? ':' + pad(a % 60) : '');
            return (n < 0 ? '-' : '') + d;
        }
        var s = ((Math.round(total) % DAY) + DAY) % DAY;
        var out = pad(Math.floor(s / 3600)) + ':' + pad(Math.floor(s / 60) % 60);
        return (opts && opts.seconds) ? out + ':' + pad(s % 60) : out;
    }

    /** Minutos desde 00:00 → 'HH:MM' (dá a volta no dia). */
    function format(minutes, opts) {
        return formatSeconds(Math.round(Number(minutes) * 60), opts);
    }

    function _secondsOf(v) {
        if (typeof v === 'number') return isFinite(v) ? Math.round(v * 60) : null;
        var p = parse(v, { seconds: true });
        return p.valid ? p.seconds : null;
    }

    /**
     * add('08:30', 45) → '09:15' (minutos; negativo subtrai; dá a volta no dia). null se a hora não vale. Com
     * `{ duration: true }` soma durações: add('44:00', 30, { duration: true }) → '44:30' (o resultado pode ser negativo).
     */
    function add(time, minutes, opts) {
        if (opts && opts.duration) {
            var q = parse(time, { duration: true, signed: true, seconds: true });
            if (!q.valid || !isFinite(Number(minutes))) return null;
            var sum = q.seconds + Math.round(Number(minutes) * 60);
            return formatSeconds(sum, { duration: true, seconds: sum % 60 !== 0 });
        }
        var s = _secondsOf(time);
        if (s === null || !isFinite(Number(minutes))) return null;
        var hasSec = typeof time === 'string' && parse(time, { seconds: true }).seconds % 60 !== 0;
        return formatSeconds(s + Math.round(Number(minutes) * 60), { seconds: hasSec });
    }

    /**
     * [camada 3, 5d] diff('08:00', '12:00') → 240 (minutos); null se alguma não vale. Fim antes do início dá negativo;
     * com `overnight`, é o dia seguinte: diff('22:00', '06:00', { overnight: true }) → 480.
     */
    function diff(start, end, opts) {
        var a = _secondsOf(start), b = _secondsOf(end);
        if (a === null || b === null) return null;
        var d = b - a;
        if (d < 0 && opts && opts.overnight) d += DAY;
        return d / 60;
    }

    /** compare('08:30', '09:00') → -1 | 0 | 1; null se alguma não vale. Aceita minutos (número) também. */
    function compare(a, b) {
        var x = _secondsOf(a), y = _secondsOf(b);
        if (x === null || y === null) return null;
        return x < y ? -1 : (x > y ? 1 : 0);
    }

    /**
     * inRange(hora, min, max) → true | false | null (hora inválida). min/max vazios = sem limite daquele lado.
     * min > max (22:00–06:00) = faixa que atravessa a meia-noite, como o `type="time"` da spec (ponto 4d).
     */
    function inRange(time, min, max) {
        var s = _secondsOf(time);
        if (s === null) return null;
        var lo = (min === null || min === undefined || min === '') ? null : _secondsOf(min);
        var hi = (max === null || max === undefined || max === '') ? null : _secondsOf(max);
        if (lo !== null && hi !== null && lo > hi) return s >= lo || s <= hi;
        if (lo !== null && s < lo) return false;
        if (hi !== null && s > hi) return false;
        return true;
    }

    /**
     * onStep(hora, passoEmMinutos, base?) → true | false | null. O passo conta a partir da base (o -min; sem ela,
     * 00:00), como no nativo (ponto 4c): min 08:10 + passo 30 → 08:10, 08:40…
     */
    function onStep(time, step, base) {
        var s = _secondsOf(time);
        if (s === null) return null;
        var st = Math.round(Number(step) * 60);
        if (!(st > 0)) return true;
        var b = (base === null || base === undefined || base === '') ? 0 : _secondsOf(base);
        if (b === null) b = 0;
        return (((s - b) % st) + st) % st === 0;
    }

    /**
     * complete(texto, { seconds? }) → true quando o texto já diz uma hora inteira durante a digitação (ponto 3a):
     * 4 dígitos (6 com segundos) ou separador + 2 dígitos no último pedaço. `830` não está completo (pode virar 0830).
     */
    function complete(text, opts) {
        var withSeconds = !!(opts && opts.seconds);
        var t = String(text == null ? '' : text).trim();
        if (!t || AMPM.test(t)) return false;
        // [camada 3, 1d] duração só com dígitos nunca está completa: `4400` ainda pode virar `44000`
        if (opts && opts.duration && /^[-\u2212]?\s*\d+$/.test(t)) return false;
        if (/^\d+$/.test(t)) return t.length === (withSeconds ? 6 : 4) && parse(t, opts).valid;
        var parts = t.split(/\s*(?:[:h.,]|\s)\s*/i);
        if (parts.length !== (withSeconds ? 3 : 2)) return false;
        return /^\d{2}$/.test(parts[parts.length - 1]) && parse(t, opts).valid;
    }

    /* ─── camada 2: a lista e as faixas bloqueadas ─── */

    // uma faixa do -exclude: `HH:MM-HH:MM` (segundos opcionais), no formato do atributo `time` (sem `830`, sem `8h`)
    var RANGE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?\s*-\s*([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/;

    /**
     * parseRanges('12:00-13:00, 15:00-15:30') → { ranges: [{ from, to, fromS, toS }], invalid: ['12h-13'] }
     * (ponto 3a/3f da camada 2). `from` e `to` saem como `HH:MM` (ou `HH:MM:SS` quando os segundos não são :00);
     * `fromS`/`toS` em segundos. Trecho que não é faixa vai para `invalid` (o componente avisa e o ignora).
     */
    function parseRanges(text) {
        var out = { ranges: [], invalid: [] };
        String(text == null ? '' : text).split(',').forEach(function (raw) {
            var piece = raw.trim();
            if (!piece) return;
            var m = RANGE.exec(piece);
            if (!m) { out.invalid.push(piece); return; }
            var a = (+m[1]) * 3600 + (+m[2]) * 60 + (+(m[3] || 0));
            var b = (+m[4]) * 3600 + (+m[5]) * 60 + (+(m[6] || 0));
            if (a === b) { out.invalid.push(piece); return; }   // faixa vazia: não bloqueia nada
            out.ranges.push({
                from: formatSeconds(a, { seconds: a % 60 !== 0 }), to: formatSeconds(b, { seconds: b % 60 !== 0 }),
                fromS: a, toS: b
            });
        });
        return out;
    }

    /**
     * excluded(hora, faixas) → a faixa que bloqueia a hora, ou null (ponto 3b): o início é bloqueado e o fim é livre
     * (`12:00-13:00`: 12:59 bloqueia, 13:00 não). `from` > `to` (`23:00-01:00`) passa da meia-noite. `faixas`: o
     * `ranges` do parseRanges ou o texto do atributo.
     */
    function excluded(time, ranges) {
        var s = _secondsOf(time);
        if (s === null) return null;
        var list = typeof ranges === 'string' ? parseRanges(ranges).ranges : (ranges || []);
        for (var i = 0; i < list.length; i++) {
            var r = list[i];
            var hit = r.fromS < r.toS ? (s >= r.fromS && s < r.toS) : (s >= r.fromS || s < r.toS);
            if (hit) return r;
        }
        return null;
    }

    /**
     * slots({ min, max, step, limit }) → os horários da lista em segundos, na ordem do turno (ponto 2a), ou null
     * quando passam de `limit` (ponto 2e; padrão 288). Sem `step`, de 30 em 30 (ponto 1d). Sem min/max, o dia todo
     * (00:00–23:59). O passo conta do `min` (4c). min > max (22:00–06:00): de 22:00 até 06:00, passando da
     * meia-noite. Com `duration` (camada 3, 6d): de `min` (ou 00:00) até `max`, que é obrigatório (sem ele, null).
     */
    function slots(opts) {
        var o = opts || {};
        var st = Math.round((Number(o.step) > 0 ? Number(o.step) : 30) * 60);
        var limit = Number(o.limit) > 0 ? Number(o.limit) : 288;
        var lo = (o.min === null || o.min === undefined || o.min === '') ? null : _secondsOf(o.min);
        var hi = (o.max === null || o.max === undefined || o.max === '') ? null : _secondsOf(o.max);
        if (o.duration) {
            var wide = { duration: true, signed: true, seconds: true };
            var from = o.min ? parse(o.min, wide) : { valid: true, seconds: 0 }, to = parse(o.max, wide);
            if (!from.valid || !to.valid) return null;
            var list = [];
            for (var n = from.seconds; n <= to.seconds; n += st) {
                if (list.length >= limit) return null;
                list.push(n);
            }
            return list;
        }
        var start = lo === null ? 0 : lo;
        var end = hi === null ? DAY - 1 : hi;
        if (lo !== null && hi !== null && lo > hi) end = hi + DAY;   // atravessa a meia-noite
        var out = [];
        for (var s = start; s <= end; s += st) {
            if (out.length >= limit) return null;
            out.push(s % DAY);
        }
        return out;
    }

    var timeEngine = {
        parse:         parse,
        format:        format,
        formatSeconds: formatSeconds,
        add:           add,
        diff:          diff,
        compare:       compare,
        inRange:       inRange,
        onStep:        onStep,
        complete:      complete,
        parseRanges:   parseRanges,
        excluded:      excluded,
        slots:         slots
    };

    // atribuído já no carregamento (quem depende o encontra sem esperar o boot); o DOMReady repete por segurança,
    // como no ozi-password-rules
    function _expose() {
        if (window.OZI && window.OZI.modules) window.OZI.modules.timeEngine = timeEngine;
    }
    _expose();
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', _expose);
        else _expose();
    }

})(window);
