/**
 * ------------------------------------------
 * ozi-audio
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-11) — porte, camada 1: estrutura e nomes (#50, #40 B25/B37, #41, #44; autor 11/12):
 *   - manifesto formato 2 embutido (fatia abaixo; `api`, `slots`, `value`, eventos com tipos); a configuração vem
 *     do core (atributo → pluginConf.audio → padrão do manifesto; valor inválido avisa). Sem o core, os mesmos
 *     padrões lidos daqui.
 *   - B25: volume e velocidade ligados por padrão; `="false"` desliga.
 *   - registro do core (`OZI.helpers.registry`, B9): instância por elemento, varredura de quem saiu do DOM no init;
 *     a API segue aceitando o `id`, o elemento ou um seletor; `getAll()` na ordem do documento.
 *   - ícones só pelo `OZI.helpers.icon` (D10): saiu a busca própria do SVG; `setIconBase()` avisa e sai na 4.0.
 *   - um log só: `data-ozi-audio-log` grava o ciclo no histórico do OZI.inspect (sai o console).
 *   - avisos pelo core (modo inválido, player sem url, erro ao tocar, erro de init), pt-BR/en/es, só em dev.
 *   - B37: `window.OziAudio` vira apelido com aviso (sai na 4.0); `OZI.components.audio` no carregamento.
 *     `refresh()` (só existia no global) avisa e chama o `init()`. O skin clarity usa o `OZI.components.audio`.
 *   - adapter do validate sem `nativeElement` (o adapter recebe sempre o Element, D9).
 *
 * 3.x (2026-12-11) — porte, camada 2: comportamento (#50 AU-c, AU-d, AU-e, AU-f; autor 11/12):
 *   - AU-c: uma mensagem por causa (`audio.micDenied`, `micNotFound`, `recorderUnsupported`, `stopError`; o resto
 *     cai em `micUnavailable`); `ozi:audio-record-error` ganha `reason` ('denied' | 'not-found' | 'unsupported' |
 *     'unavailable' | 'stop' | 'pause' | 'resume'). Falha depois do microfone aberto fecha o microfone.
 *   - AU-d: envio só pelo `OZI.modules.load`; sem ele, "Erro ao salvar" + `ozi:audio-save-error` + aviso de dev
 *     (sai o texto "ZLD indisponível" e a chave `audio.senderError`).
 *   - AU-e: `data-ozi-audio-max-duration` (segundos): no limite a gravação para sozinha (source 'api') e o status
 *     diz `audio.maxReached`.
 *   - AU-f: botão Descartar (`.ozi-audio__discard`) na revisão de recorder e full, com ou sem save-url: volta ao
 *     início (no full, ao áudio de `data-ozi-audio-url`, se houver), emite `ozi:audio-discard` e `ozi:change`
 *     (valor null). API `discard(ref)`. O skin clarity descarta por ela.
 *
 * 3.x (2026-12-11) — porte, camada 3: controle de formulário e Livewire (#50 AU-a, AU-h; #29 B5, #40 B26; autor 11/12):
 *   - AU-a: o valor é o texto que o servidor responde ao salvar (`{ value }`; `{ value, url }` quando o endereço que
 *     toca é outro). Gravar e Descartar não mexem no valor: `ozi:change` só sai quando ele muda (salvar, `value()`,
 *     `wire:model`). No player e no full o `data-ozi-audio-url` é o valor inicial e trocar o valor carrega o áudio.
 *     Resposta ok sem `value`: salvo, valor igual, aviso de dev. Revê a camada 2 (o Descartar emitia ozi:change null).
 *   - a raiz vira campo pelo core (`OZI.integrations.control`): `el.value` e `input`/`change` na raiz; API `value()`.
 *     Sai a ficha `integrations/plugins/ozi-audio.plugin.js` (mandava o `File` ao `wire:model`, não funcionava).
 *   - AU-h: gravando, o envio é barrado pelo validate (obrigatório ou não) com "Pare a gravação antes de enviar"
 *     (`audio.stopBeforeSubmit`) abaixo do widget, com ARIA; parar limpa. `data-ozi-audio-required` e
 *     `-required-message` (o `data-ozi-required` genérico também vale); `isRequired` no adapter (B26). O validate
 *     coleta o valor (texto), não mais o `File`.
 *
 * 3.x (2026-12-11) — porte, camada 4: interface (#50 AU-b; #40 B22, B40; autor 11/12):
 *   - AU-b: linha do tempo e volume viram `role="slider"` com teclado (sai o `progressbar`). Linha do tempo: setas ±5 s,
 *     PageUp/PageDown ±30 s, Home/End início/fim, `aria-valuetext` "1:23 de 4:05". Volume: setas ±10%, Home/End 0/100%,
 *     "50%". Sem áudio carregado, os dois saem do Tab (`aria-disabled`).
 *   - mudo com `aria-pressed` (rótulo "Silenciar"); a velocidade anuncia a atual ("Velocidade: 1.5x"); o status é
 *     `aria-live="polite"`. Chaves novas: `audio.seek`, `audio.volumeLevel`, `audio.mute`, `audio.timeOf`.
 *   - CSS em `--ozi-rem`, foco visível, `prefers-reduced-motion`; partes públicas no manifesto (B22).
 *
 * Changelog (linha 2.x):
 *   - v4.4.1: correções da análise externa de 01/12 (pacote 2.13.2):
 *       - [FIX] Gravação webm do Chrome sai com `duration = Infinity` (o MediaRecorder não grava a
 *         duração no arquivo): o tempo total mostrava 0:00, a barra não andava e o clique na linha
 *         do tempo lançava TypeError (`currentTime = Infinity`). `_duration()` usa a duração do
 *         `<audio>` quando é finita e, na gravação, cai no `recordDuration` medido pelo cronômetro.
 *       - [FIX] Fallback de ícone em entidade HTML (`'&#9654;'`): o `OZI.helpers.icon` aplica o
 *         fallback por textContent, então, se o SVG falhasse, aparecia `&#9654;` escrito. Agora o
 *         caractere de verdade (▶ ❚❚ 🔊 🔇 ● ■), e o caminho sem helper também usa textContent.
 *       - [FIX] `ozi:audio-pause` com `source:'user'` em pausa automática (outro player começou,
 *         fim do áudio, início da gravação): agora `'api'` (contrato de eventos v2).
 *   - v4.4.0: `inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): modo, url, tocando, tempo/duração,
 *       gravando, pausado, status; `stale-instance`. Só leitura.
 *   - v4.3.1: achados do manifesto (2.11.7):
 *       - [FIX] Parar a gravacao com ela PAUSADA contava o tempo de pausa na
 *         duracao (evento ozi:audio-recorded e o `duration` enviado ao servidor):
 *         o recordStartedAt so era compensado no resume.
 *       - [FIX] Clique duplo em Gravar abria o microfone duas vezes (isRecording so
 *         vira true depois do getUserMedia): duas gravacoes, a 1a orfa. Trava
 *         `_starting` ate o microfone responder.
 *       - [FIX] destroy() remove tambem is-empty, is-paused e ozi-audio--invalid
 *         (re-init em outro modo herdava o is-empty e escondia o player).
 *       - [FIX] source 'api' em stopRecord()/save() pela API: ozi:audio-recorded,
 *         ozi:change, ozi:audio-saved/-save-error e os erros de parar/pausar.
 *       - [A11Y] A raiz ganha role="group" + aria-label ("Player de audio" /
 *         "Gravador de audio", chaves audio.player/recorder, que existiam e
 *         ninguem lia), so quando o app nao deu aria-label/aria-labelledby.
 *   - v4.3.0: [FEAT] Pausar/retomar gravação — API pública nova `recordPause(id)` /
 *       `recordResume(id)` (e métodos _pauseRecording/_resumeRecording). Usa
 *       MediaRecorder.pause()/resume(); o cronômetro compensa o tempo pausado
 *       (recordStartedAt ajustado no resume) para não pular. Estado `isPaused` no
 *       root via classe `is-paused`; eventos `ozi:audio-record-pause`/`-resume`.
 *       Aditivo, sem quebra — habilita o transporte do skin clarity (ozi-audio-clarity.js)
 *       sem tocar no fluxo existente. No pacote: MINOR (ozi-ui/core 2.3.0).
 *   - v4.2.0: [SKIN/UX] Fim do <audio controls> NATIVO na revisão pós-gravação —
 *       os modos `recorder` E `full` passam a usar só o skin próprio do player
 *       (o nativo escuro sobrepunha o tema). O `recorder` ganhou revelação
 *       progressiva (3 etapas: gravar → gravando → parado p/ escutar) via classe
 *       `is-empty` no root (play/timeline/volume/speed escondidos até existir
 *       gravação); no stop, ambos os modos chamam _attachRecordedToPlayer e mostram
 *       status 'Parado' (nova chave i18n audio.stopped, pt-BR/en/es). No `recorder`,
 *       salvar com sucesso reseta ao estado inicial (_resetRecorder — só gravar, volta
 *       a `is-empty` pronto p/ nova gravação); o `full` NÃO reseta.
 *       [DEBUG] Novo flag local `data-ozi-audio-log` (convenção `data-ozi-{plugin}-log`,
 *       espelha o zldLog do ozi-loaddata): quando ligado, o método _dbg loga o ciclo de
 *       vida deste widget (init/record/gravado/save ok|erro/reset/destroy) com prefixo
 *       [OZI:audio#<uid>]; o destroy() sai com console.trace p/ apontar QUEM chamou
 *       (o caso do incidente SNDesk). Zero ruído quando ausente/false. Removidos: o
 *       preview nativo (DOM/CSS/estado + data-ozi-audio-preview) e o método morto
 *       _buildRecorderBox. Como há atributo novo (data-ozi-audio-log), no pacote entra
 *       como MINOR (ozi-ui/core 2.2.0) — feature aditiva não cabe em PATCH (versionamento.md §2).
 *   - v4.1.0: [SKIN] Novo visual flat (accent laranja do ozi, ver ozi-audio.css v1.1.0).
 *       [FEAT] Ciclo de velocidade agora 1 → 1.25 → 1.5 → 1.75 → 2 → 0.5 → 1
 *       (antes o passo lento era 0.75). Botão .ozi-audio__speed já existia (showSpeed).
 *   - v4.0.2: [FIX] i18n — 13 chaves audio.* faltavam nos 3 dicionários e caíam no
 *       fallback embutido (play/pause/record/stopRecord/save/volume/speed/sending/
 *       saved/saveError/senderError/noRecording/noDestiny), adicionadas em pt-BR/en/es.
 *       [FIX] CSS — .ozi-audio__time ganhou width:75px + flex-shrink:0 + white-space:nowrap
 *       (não sofrer influência de classes externas; o tempo quebrava em 2 linhas).
 *   - v4.0.1: [V2-F5B] Fix: init() aceita Document/DocumentFragment.
 *       O OZI.hooks.afterRender chama init(root) com `document` (ozi-hooks.js
 *       converte root null -> document). Como document.nodeType === 9 (e não 1),
 *       o argumento caía no ramo de seletor e estourava
 *       "DOMException: document.querySelector('[object HTMLDocument]')".
 *       Agora a resolução é por tipo: string -> querySelector; nó com
 *       querySelectorAll (Element/Document/Fragment) -> escopo direto; senão null.
 *   - v4.0.0: [V2-F2] Migração para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Zero jQuery. Toda a UI construída com document.createElement (helper _el);
 *         manipulação via classList/textContent/style/setAttribute nativos.
 *       - Eventos de clique por instância registrados com addEventListener e
 *         rastreados em this._listeners para remoção no destroy(). Namespace
 *         jQuery (`.oziAudio.<uid>`) descartado.
 *       - Geometria de seek/volume via getBoundingClientRect() + e.clientX
 *         (viewport-relativo) no lugar de $.outerWidth()/$.offset()+pageX.
 *       - Estado de init por-elemento migrado de $.data() para o marker nativo
 *         `el.__oziAudioInitialized`.
 *       - Fim do dual-dispatch: emit() usa somente OZI.helpers.emit() (CustomEvent
 *         bubbles:true, payload em detail no contrato v2:
 *         { component:'ozi-audio', name, value, source, ...extra }). Nomes ozi:*
 *         preservados. Sem shim — ozi:audio-* não é consumido no Central RH
 *         (inventário F0). Adicionados ozi:init (pós-init) e ozi:change (quando
 *         há nova gravação) e ozi:destroy (no destroy). source: 'user' na
 *         interação, 'api' nas chamadas programáticas da API.
 *       - Adapter ozi-validate declara nativeElement:true e recebe Element nativo
 *         (padrão do ozi-select F2#4). getValue() do adapter retorna o File real
 *         (recorder/full) ou a url (player) para o FormData; o detail.value do
 *         evento é serializável (nome do arquivo / url).
 *       - Boot $(fn) -> document.readyState/DOMContentLoaded nativo.
 *       - [FIX] Modificador de modo (ozi-audio-player/-recorder/-full) passou a
 *         ser aplicado DEPOIS do _buildShell() — na v1 era adicionado antes e o
 *         removeClass do _buildShell o apagava, deixando as regras CSS
 *         `.ozi-audio-player .ozi-audio__main` (align) sem efeito (bug latente).
 *       - Sistema de ícones SVG (DOMParser/fetch/cache) já era nativo; _setIcon
 *         passou a receber Element e usa OZI.helpers.icon quando disponível.
 *       - API pública inalterada: OZI.components.audio.{init,get,getAll,destroy,
 *         play,pause,record,stopRecord,save,setIconBase}; window.OziAudio mantido.
 *
 *   Histórico anterior (jQuery):
 *   - v3.0.2: [FIX-P2] strings PT hardcoded em _setStatus -> _t(); [FIX-P3]
 *     adapter OZI.modules.validate registrado no _boot(); isValid por modo.
 */

(function (window, document) {
    'use strict';

    // [3.x] hasOwnProperty, não window.OziAudio: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziAudio')) return;

    /* ─────────────────────────────────────────────
     * [1] REGISTRY
     * ───────────────────────────────────────────── */

    var _instanceCounter      = 0;
    var _activePlayerInstance = null;

    // [3.x B9] registro do core: instância por elemento (criado na 1ª vez que o helper existe)
    var _registry = null;
    function _reg() {
        if (_registry) return _registry;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (h && typeof h.registry === 'function') _registry = h.registry('data-ozi-audio', 'audio');
        return _registry;
    }

    // >>> manifest:runtime — fatia de execução de components/ozi-audio/ozi-audio.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-audio",
        "namespace": "audio",
        "attributes": [
            {"name": "data-ozi-audio", "type": "enum", "values": ["player", "recorder", "full"]},
            {"name": "data-ozi-audio-url", "type": "url"},
            {"name": "data-ozi-audio-title", "type": "string"},
            {"name": "data-ozi-audio-volume", "type": "bool", "default": true},
            {"name": "data-ozi-audio-speed", "type": "bool", "default": true},
            {"name": "data-ozi-audio-save-url", "type": "url"},
            {"name": "data-ozi-audio-save-field", "type": "string", "default": "audio_file"},
            {"name": "data-ozi-audio-max-duration", "type": "int", "min": 1},
            {"name": "data-ozi-audio-required", "type": "bool"},
            {"name": "data-ozi-audio-required-message", "type": "string"},
            {"name": "data-ozi-audio-saved", "type": "enum", "default": "player", "values": ["player", "combo"]},
            {"name": "data-ozi-audio-bg", "type": "enum", "values": ["off", "none"]},
            {"name": "data-ozi-audio-log", "type": "bool", "default": false}
        ],
        "events": [
            {"name": "ozi:init", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'player' | 'recorder' | 'full'"}},
            {"name": "ozi:audio-play", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'player' | 'recorder' | 'full'", "url": "string"}},
            {"name": "ozi:audio-pause", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'player' | 'recorder' | 'full'", "url": "string"}},
            {"name": "ozi:audio-record-start", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'player' | 'recorder' | 'full'"}},
            {"name": "ozi:audio-record-pause", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'player' | 'recorder' | 'full'"}},
            {"name": "ozi:audio-record-resume", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'player' | 'recorder' | 'full'"}},
            {"name": "ozi:audio-record-error", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "reason": "'denied' | 'not-found' | 'unsupported' | 'unavailable' | 'stop' | 'pause' | 'resume'", "message": "string"}},
            {"name": "ozi:audio-recorded", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "duration": "number", "mimeType": "string", "size": "number", "file": "File"}},
            {"name": "ozi:change", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'"}},
            {"name": "ozi:audio-discard", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "mode": "'recorder' | 'full'"}},
            {"name": "ozi:audio-saved", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "response": "object"}},
            {"name": "ozi:audio-save-error", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'", "response": "object", "error": "Error"}},
            {"name": "ozi:destroy", "detail": {"component": "'ozi-audio'", "name": "string", "value": "string | null", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "get", "getAll", "play", "pause", "record", "recordPause", "recordResume", "stopRecord", "save", "value", "discard", "destroy", "inspect"],
        "slots": [],
        "value": "string | null",
        "instanceKey": "id"
    };
    // <<< manifest:runtime

    // registra a fatia no core: config resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    /* ─── avisos pelo core (D8): uma vez por chave, só em desenvolvimento ── */

    function _helpers() {
        return (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers
             : (window.OziHelpers && window.OziHelpers._devWarn ? window.OziHelpers : null);
    }

    function _devWarn(key, text) {
        var h = _helpers();
        if (h) h._devWarn('audio:' + key, text, 'audio');
    }

    function _renamed(oldName, newName) {
        var h = _helpers();
        if (h) h._renamed(oldName, newName, 'audio');
    }

    /* ─── configuração (lista de porte, item 2) ─────────────────────── */

    var BASE  = 'data-ozi-audio';
    var MODES = ['player', 'recorder', 'full'];
    var FALSE_WORDS = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    function _keyOf(name) { return name === BASE ? 'audio' : name.slice(BASE.length + 1); }

    /** Valor de um atributo pelo tipo do manifesto (sem o core). */
    function _typedLocal(a, raw) {
        var v = String(raw == null ? '' : raw).trim();
        var fb = a['default'] === undefined ? null : a['default'];
        switch (a.type) {
            case 'bool': return !FALSE_WORDS[v.toLowerCase()];
            case 'enum': return (a.values || []).indexOf(v) > -1 ? v : fb;
            case 'int':
                if (!/^-?\d+$/.test(v)) return fb;
                var n = parseInt(v, 10);
                return (a.min !== undefined && n < a.min) ? fb : n;
            default:     return v;
        }
    }

    /**
     * Configuração do audio: core (atributo → pluginConf.audio[nome do atributo] → padrão; inválido avisa).
     * Sem o core (carga avulsa), lê os atributos com os mesmos padrões.
     * @returns {{ values: object, origin: object }}
     */
    function _config(el) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(el, 'audio', true) : null;
        if (c) return c;
        c = { values: {}, origin: {} };
        (MANIFEST.attributes || []).forEach(function (d) {
            var key = _keyOf(d.name);
            if (el.hasAttribute(d.name)) { c.values[key] = _typedLocal(d, el.getAttribute(d.name)); c.origin[key] = 'attribute'; return; }
            c.values[key] = d['default'] === undefined ? (d.type === 'bool' ? false : null) : d['default'];
            c.origin[key] = 'default';
        });
        return c;
    }

    /* ─────────────────────────────────────────────
     * [2] HELPERS DE DOM (nativos)
     * ───────────────────────────────────────────── */

    // Cria um elemento aplicando um objeto de props no estilo $('<tag>', {...}).
    function _el(tag, props) {
        var node = document.createElement(tag);
        if (props) {
            for (var k in props) {
                if (!Object.prototype.hasOwnProperty.call(props, k)) continue;
                var v = props[k];
                if (k === 'class')          node.className   = v;
                else if (k === 'text')      node.textContent = v;
                else if (k === 'html')      node.innerHTML   = v;
                else if (k === 'hidden')    { if (v) node.hidden = true; }
                else if (k === 'disabled')  { if (v) node.disabled = true; }
                else if (k === 'controls')  { if (v) node.controls = true; }
                else                        node.setAttribute(k, v);
            }
        }
        return node;
    }

    // Anexa filhos (ignora nulos). _append(parent, a, b, ...)
    function _append(parent) {
        for (var i = 1; i < arguments.length; i++) {
            if (arguments[i]) parent.appendChild(arguments[i]);
        }
    }

    function _empty(el) {
        if (!el) return;
        while (el.firstChild) el.removeChild(el.firstChild);
    }

    /* ─────────────────────────────────────────────
     * [3] HELPER DE TRADUÇÃO
     * ───────────────────────────────────────────── */

    function _t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback || key;
    }

    // [3.x AU-b] "1:23 de 4:05" (aria-valuetext da linha do tempo) e "Velocidade: 1.5x"
    function _timeOf(current, total) {
        return _t('audio.timeOf', '{current} de {total}').replace('{current}', current).replace('{total}', total);
    }
    function _speedLabel(rate) { return _t('audio.speed', 'Velocidade') + ': ' + rate + 'x'; }

    /* ─────────────────────────────────────────────
     * [4] ÍCONES — só pelo OZI.helpers.icon (3.x, D10: saiu a busca própria do SVG)
     * ───────────────────────────────────────────── */

    function _setIcon(el, iconFile, fallback) {
        if (!el) return;

        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.icon === 'function') {
            var name = iconFile.replace(/\.svg$/, '').replace(/^icon-/, '');
            h.icon(el, name, { plugin: 'audio', fallback: fallback });
            return;
        }

        // sem o helper (carga avulsa, fora do core): o caractere de reserva, como texto
        el.textContent = fallback || '';
    }

    /* ─────────────────────────────────────────────
     * [5] CONSTRUCTOR
     * ───────────────────────────────────────────── */

    function OziAudio(element) {
        this.root = element;

        // [3.x] configuração pelo core (manifesto): atributo → pluginConf.audio → padrão
        var c = _config(this.root), v = c.values;
        this.configOrigin = c.origin;
        // modo: o core avisa valor fora da lista; "Player" (maiúscula) valia na 2.x e continua valendo
        var raw = String(this.root.getAttribute(BASE) || '').trim().toLowerCase();
        this.mode = v.audio || (MODES.indexOf(raw) > -1 ? raw : '');

        this.uid = this.root.id || ('ozi-audio-' + (++_instanceCounter));
        this.root.id = this.uid;

        this.url         = String(v.url   || '').trim();
        this.title       = String(v.title || '').trim();
        this.showVolume  = v.volume !== false;
        this.showSpeed   = v.speed  !== false;
        this.debug       = !!v.log;   // `data-ozi-audio-log`: histórico do OZI.inspect
        this.saveUrl     = String(v['save-url']   || '').trim();
        this.saveField   = String(v['save-field'] || 'audio_file').trim();
        this.maxDuration = v['max-duration'] > 0 ? v['max-duration'] : 0;   // [3.x AU-e] segundos; 0 = sem limite
        this.required        = !!v.required;                                  // [3.x AU-h, B26]
        this.requiredMessage = String(v['required-message'] || '').trim();
        // [3.x AU-a] valor = o último salvo (texto do servidor); no player/full começa no data-ozi-audio-url
        this.value       = (this.mode === 'player' || this.mode === 'full') && this.url ? this.url : null;
        this._painted    = false;   // o validate pintou o widget (o gate limpa ao parar)

        this.audio           = null;
        this.playerTimer     = null;
        this.playerObjectUrl = '';

        this.mediaStream      = null;
        this.mediaRecorder    = null;
        this.recordChunks     = [];
        this.recordTimer      = null;
        this.recordStartedAt  = 0;
        this.recordDuration   = 0;
        this.recordedBlob     = null;
        this.recordedFile     = null;
        this.recordedMimeType = '';
        this.isRecording      = false;
        this.isPaused         = false;   // v4.3 — pausa da gravação (recordPause/Resume)
        this.recordPausedAt   = 0;       // instante da pausa, p/ compensar o cronômetro
        this._starting        = false;   // v4.3.1 — getUserMedia em curso (trava o 2o clique)
        this._stopSource      = null;    // v4.3.1 — 'user'|'api' de quem parou (eventos do stop)
        this._ariaAdded       = [];      // v4.3.1 — role/aria-label postos por nos (sai no destroy)

        this._listeners = []; // { el, type, handler } — removidos no destroy

        this.ui = null; this.box = null; this.title_el = null;
        this.play = null; this.timeline = null; this.progress = null;
        this.timeCurrent = null; this.timeLength = null;
        this.volumeWrap = null; this.volumeBtn = null;
        this.volumeBar = null; this.volumeFill = null;
        this.speed = null; this.record = null; this.status = null;
        this.save = null; this.discard = null;
    }

    /* ─────────────────────────────────────────────
     * [6] HELPERS DE INSTÂNCIA
     * ───────────────────────────────────────────── */

    OziAudio.prototype._on = function (el, type, handler) {
        if (!el) return;
        el.addEventListener(type, handler);
        this._listeners.push({ el: el, type: type, handler: handler });
    };

    // [3.x] `data-ozi-audio-log` grava no histórico único do OZI.inspect (OziInspect._record, só em
    // desenvolvimento), no lugar do console da 2.x. `withCaller` guarda quem chamou (o destroy vindo do host).
    OziAudio.prototype._log = function (name, data, withCaller) {
        if (!this.debug) return;
        var ins = (window.OZI && window.OZI.inspect) || window.OziInspect;
        if (!ins || typeof ins._record !== 'function') return;
        var entry = { name: name };
        if (data) Object.keys(data).forEach(function (k) { entry[k] = data[k]; });
        if (withCaller) {
            var stack = String((new Error()).stack || '').split('\n').slice(2, 5).map(function (l) { return l.trim(); });
            entry.caller = stack.join(' | ');
        }
        ins._record(this.root, entry);
    };

    // [3.x AU-a] valor = o último salvo (texto do servidor, ou o data-ozi-audio-url inicial); gravação não salva não conta
    OziAudio.prototype.getValue = function () { return this.value; };

    OziAudio.prototype.isRequired = function () {
        return this.required || this.root.hasAttribute('data-ozi-required');
    };

    /** Troca o valor (API, wire:model). Igual ao atual: nada. Emite ozi:change com source 'api'. */
    OziAudio.prototype.setValue = function (v, source) {
        v = (v === undefined || v === null || v === '') ? null : String(v);
        if (v === this.value) return;
        this._applyValue(v, null, source || 'api');
    };

    // valor novo: no player/full, o endereço que toca (url da resposta, senão o próprio valor). Gravação em curso ou
    // em revisão segue no player; o Descartar volta a este áudio.
    OziAudio.prototype._applyValue = function (v, url, source) {
        this.value = v;
        if (this.mode === 'player' || this.mode === 'full') {
            this.url = v === null ? '' : String(url || v);
            if (!this.isRecording && !this._starting && !this.recordedFile) {
                if (this.url) this._setAudioSource(this.url, false);
                else this._clearAudio();
            }
        }
        this._log('audio:value', { value: v });
        this.emit('ozi:change', { source: source });
        this._recheck();
    };

    OziAudio.prototype._clearAudio = function () {
        if (this.audio) { this.audio.pause(); this.audio.removeAttribute('src'); }
        if (this.playerObjectUrl) {
            try { URL.revokeObjectURL(this.playerObjectUrl); } catch (e) {}
            this.playerObjectUrl = '';
        }
        this._setPlayState(false);
        this._updateProgress(0);
        this._updateTime(0, 0);
        this._syncPlayerAvailability(false);
    };

    // [3.x AU-h] o validate pintou o widget (gate da gravação, obrigatório): refaz a conta quando o estado muda
    OziAudio.prototype._recheck = function () {
        if (!this._painted) return;
        var val = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!val) return;
        if (val.isRequired(this.root)) val.field(this.root);
        else val.applyState(this.root, 'reset');
    };

    // emit — contrato v2, sem dual-dispatch. extra estende o detail; extra.source
    // (opcional) define 'user'|'api'.
    OziAudio.prototype.emit = function (eventName, extra) {
        extra = extra || {};
        var detail = {
            component: 'ozi-audio',
            name:      this.saveField || this.uid,
            value:     this.getValue(),
            source:    extra.source || 'user'
        };
        for (var k in extra) {
            if (Object.prototype.hasOwnProperty.call(extra, k) && k !== 'source') detail[k] = extra[k];
        }
        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(this.root, eventName, detail);
        } else if (typeof CustomEvent === 'function') {
            this.root.dispatchEvent(new CustomEvent(eventName, { bubbles: true, detail: detail }));
        }
    };

    OziAudio.prototype._getTimeCode = function (num) {
        if (!Number.isFinite(Number(num))) return '0:00';
        var s = parseInt(num, 10);
        var m = parseInt(s / 60, 10); s -= m * 60;
        var h = parseInt(m / 60, 10); m -= h * 60;
        if (h === 0) return m + ':' + String(s % 60).padStart(2, '0');
        return String(h).padStart(2, '0') + ':' + m + ':' + String(s % 60).padStart(2, '0');
    };

    OziAudio.prototype._guessExtension = function (mimeType) {
        var t = String(mimeType || '').toLowerCase();
        if (t.indexOf('ogg') !== -1) return 'ogg';
        if (t.indexOf('mp4') !== -1) return 'mp4';
        if (t.indexOf('mpeg') !== -1 || t.indexOf('mp3') !== -1) return 'mp3';
        return 'webm';
    };

    OziAudio.prototype._getPreferredMimeType = function () {
        if (!window.MediaRecorder || typeof MediaRecorder.isTypeSupported !== 'function') return '';
        var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus', 'audio/ogg', 'audio/mp4'];
        for (var i = 0; i < candidates.length; i++) {
            if (MediaRecorder.isTypeSupported(candidates[i])) return candidates[i];
        }
        return '';
    };

    /* ─────────────────────────────────────────────
     * [7] BUILD UI
     * ───────────────────────────────────────────── */

    OziAudio.prototype._buildShell = function () {
        _empty(this.root);
        this.root.classList.remove('ozi-audio-player', 'ozi-audio-recorder', 'ozi-audio-full', 'is-empty', 'is-paused');
        this.root.classList.add('ozi-audio');
        this.ui = _el('div', { class: 'ozi-audio__main' });
        this.root.appendChild(this.ui);
    };

    OziAudio.prototype._appendTitleBox = function (target) {
        var box = _el('div', { class: 'ozi-audio__timeline-box' });
        if (this.title) {
            this.title_el = _el('div', { class: 'ozi-audio__title', text: this.title });
            box.appendChild(this.title_el);
        }
        target.appendChild(box);
        return box;
    };

    OziAudio.prototype._ensureAudio = function () {
        var self = this;
        if (this.audio) return;
        this.audio = new Audio();
        this.audio.preload = 'metadata';
        this.audio.volume  = 0.5;
        this.audio.addEventListener('loadedmetadata', function () { self._onLoadedMetadata(); });
        this.audio.addEventListener('ended',          function () { self._onEnded(); });
    };

    OziAudio.prototype._setAudioSource = function (src, isObjectUrl) {
        if (!src) { this._syncPlayerAvailability(false); return; }
        this._ensureAudio();

        if (this.playerObjectUrl) {
            try { URL.revokeObjectURL(this.playerObjectUrl); } catch (e) {}
            this.playerObjectUrl = '';
        }

        if (isObjectUrl) this.playerObjectUrl = src;

        this.audio.pause();
        this.audio.src = src;
        this.audio.load();

        if (this.speed) { this.audio.playbackRate = 1; this.speed.textContent = '1x'; this.speed.setAttribute('aria-label', _speedLabel(1)); }

        this._updateProgress(0);
        this._updateTime(0, 0);
        this._setPlayState(false);
        this._syncVolumeUI();
        this._syncPlayerAvailability(true);
    };

    OziAudio.prototype._syncPlayerAvailability = function (enabled) {
        if (this.play)      this.play.disabled = !enabled;
        if (this.timeline)  this.timeline.classList.toggle('is-disabled', !enabled);
        if (this.volumeBtn) this.volumeBtn.disabled = !enabled;
        if (this.volumeBar) this.volumeBar.classList.toggle('is-disabled', !enabled);
        // [3.x AU-b] sem áudio, os sliders saem do Tab
        [this.timeline, this.volumeBar].forEach(function (s) {
            if (!s) return;
            s.setAttribute('tabindex', enabled ? '0' : '-1');
            if (enabled) s.removeAttribute('aria-disabled'); else s.setAttribute('aria-disabled', 'true');
        });
        if (this.speed)     this.speed.disabled = !enabled;
    };

    OziAudio.prototype._buildPlayerControls = function () {
        this.play = _el('button', { type: 'button', class: 'ozi-audio__play is-play', 'aria-label': _t('audio.play', 'Reproduzir') });
        var playIcon  = _el('span', { class: 'ozi-audio__play-icon',  'aria-hidden': 'true' });
        var pauseIcon = _el('span', { class: 'ozi-audio__pause-icon', 'aria-hidden': 'true' });
        _append(this.play, playIcon, pauseIcon);
        _setIcon(playIcon,  'icon-play.svg',  '▶');
        _setIcon(pauseIcon, 'icon-pause.svg', '❚❚');

        // [3.x AU-b] slider com teclado (era progressbar num controle que se mexe); valores em segundos
        this.timeline = _el('div', { class: 'ozi-audio__timeline', role: 'slider', tabindex: '0', 'aria-label': _t('audio.seek', 'Posição do áudio'),
            'aria-valuemin': '0', 'aria-valuemax': '0', 'aria-valuenow': '0', 'aria-valuetext': _timeOf('0:00', '0:00') });
        this.progress = _el('div', { class: 'ozi-audio__progress' });
        this.timeline.appendChild(this.progress);

        var meta = _el('div', { class: 'ozi-audio__meta' });
        var time = _el('div', { class: 'ozi-audio__time' });
        this.timeCurrent = _el('span', { class: 'ozi-audio__time-current', text: '0:00' });
        this.timeLength  = _el('span', { class: 'ozi-audio__time-length',  text: '0:00' });
        _append(time, this.timeCurrent, _el('span', { class: 'ozi-audio__time-sep', text: '/' }), this.timeLength);
        meta.appendChild(time);

        if (this.showVolume) {
            this.volumeWrap = _el('div', { class: 'ozi-audio__volume', role: 'group', 'aria-label': _t('audio.volume', 'Volume') });
            this.volumeBtn  = _el('button', { type: 'button', class: 'ozi-audio__volume-btn is-on', 'aria-label': _t('audio.mute', 'Silenciar'), 'aria-pressed': 'false' });
            var volOn  = _el('span', { class: 'ozi-audio__volume-on',  'aria-hidden': 'true' });
            var volOff = _el('span', { class: 'ozi-audio__volume-off', 'aria-hidden': 'true' });
            _append(this.volumeBtn, volOn, volOff);
            _setIcon(volOn,  'icon-volume-on.svg',  '🔊');
            _setIcon(volOff, 'icon-volume-off.svg', '🔇');
            this.volumeBar  = _el('div', { class: 'ozi-audio__volume-bar', role: 'slider', tabindex: '0', 'aria-label': _t('audio.volumeLevel', 'Nível do volume'),
                'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '50', 'aria-valuetext': '50%' });
            this.volumeFill = _el('div', { class: 'ozi-audio__volume-fill' });
            this.volumeBar.appendChild(this.volumeFill);
            _append(this.volumeWrap, this.volumeBtn, this.volumeBar);
            meta.appendChild(this.volumeWrap);
        }

        _append(this.box, this.timeline, meta);
        _append(this.ui, this.play, this.box);

        if (this.showSpeed) {
            this.speed = _el('button', { type: 'button', class: 'ozi-audio__speed', 'aria-label': _speedLabel(1), text: '1x' });
            this.ui.appendChild(this.speed);
        }
    };

    OziAudio.prototype._buildRecorderControls = function () {
        this.record = _el('button', { type: 'button', class: 'ozi-audio__record is-idle', 'aria-label': _t('audio.record', 'Gravar') });
        var recIdle = _el('span', { class: 'ozi-audio__record-idle-icon', 'aria-hidden': 'true' });
        var recStop = _el('span', { class: 'ozi-audio__record-stop-icon', 'aria-hidden': 'true' });
        _append(this.record, recIdle, recStop);
        _setIcon(recIdle, 'icon-record.svg', '●');
        _setIcon(recStop, 'icon-stop.svg',   '■');
        this.ui.appendChild(this.record);
    };

    // [3.x AU-f] Descartar: só aparece quando há gravação (recorder e full, com ou sem save-url)
    OziAudio.prototype._buildDiscardButton = function () {
        this.discard = _el('button', { type: 'button', class: 'ozi-audio__discard', 'aria-label': _t('audio.discard', 'Descartar'), hidden: true });
        _setIcon(this.discard, 'icon-trash.svg', '✕');
        this.ui.appendChild(this.discard);
    };

    OziAudio.prototype._buildSaveButton = function () {
        this.save = _el('button', { type: 'button', class: 'ozi-audio__save', 'aria-label': _t('audio.save', 'Salvar áudio'), disabled: true });
        _setIcon(this.save, 'icon-save.svg', _t('audio.save', 'Salvar'));
        this.ui.appendChild(this.save);
    };

    /* ─────────────────────────────────────────────
     * [8] INIT POR MODO
     * ───────────────────────────────────────────── */

    OziAudio.prototype.init = function () {
        if (this.root.__oziAudioInitialized) return;
        this.root.__oziAudioInitialized = true;

        this._log('audio:init', { mode: this.mode });
        if      (this.mode === 'player')   this._initPlayer();
        else if (this.mode === 'recorder') this._initRecorder();
        else if (this.mode === 'full')     this._initFull();
        else _devWarn('mode:' + this.uid, {
            'pt-BR': 'o áudio #' + this.uid + ' não tem modo válido em data-ozi-audio (player, recorder ou full): nada foi montado.',
            en:      'audio #' + this.uid + ' has no valid mode in data-ozi-audio (player, recorder or full): nothing was mounted.',
            es:      'el audio #' + this.uid + ' no tiene modo válido en data-ozi-audio (player, recorder o full): no se montó nada.'
        });

        this._applyAccessibleName();

        this.emit('ozi:init', { source: 'api', mode: this.mode });
    };

    // [4.3.1] nome do widget para leitores de tela, no idioma do app. So quando o
    // app nao deu o seu; o que for posto aqui sai no destroy().
    OziAudio.prototype._applyAccessibleName = function () {
        this._ariaAdded = [];
        var r = this.root;
        if (['player', 'recorder', 'full'].indexOf(this.mode) === -1) return;
        if (!r.hasAttribute('role')) { r.setAttribute('role', 'group'); this._ariaAdded.push('role'); }
        if (!r.hasAttribute('aria-label') && !r.hasAttribute('aria-labelledby')) {
            r.setAttribute('aria-label', this.mode === 'player'
                ? _t('audio.player', 'Player de áudio')
                : _t('audio.recorder', 'Gravador de áudio'));
            this._ariaAdded.push('aria-label');
        }
    };

    OziAudio.prototype._initPlayer = function () {
        this._buildShell(); // reseta modificadores; o modificador do modo é aplicado depois
        this.root.classList.add('ozi-audio-player');
        this.box = this._appendTitleBox(this.ui);
        this._buildPlayerControls();
        this._bindPlayerEvents();
        this._updateTime(0, 0);

        if (!this.url) {
            // [3.x camada 5] o valor pode chegar logo depois da montagem (wire:model, el.value do app): só avisa se,
            // passada a carga, o player continua sem áudio
            var self = this;
            setTimeout(function () {
                if (self.url || self.value !== null || !self.root || !self.root.isConnected) return;
                _devWarn('no-url:' + self.uid, {
                    'pt-BR': 'o player #' + self.uid + ' está sem data-ozi-audio-url (nem valor): os controles ficam desabilitados.',
                    en:      'player #' + self.uid + ' has no data-ozi-audio-url (nor a value): the controls stay disabled.',
                    es:      'el player #' + self.uid + ' no tiene data-ozi-audio-url (ni valor): los controles quedan deshabilitados.'
                });
            }, 0);
            this._syncPlayerAvailability(false);
            return;
        }
        this._setAudioSource(this.url, false);
    };

    OziAudio.prototype._initRecorder = function () {
        this._buildShell();
        // `is-empty`: etapas 1-2 (gravar/gravando) escondem o skin do player via CSS;
        // no stop a classe é removida e o player revelado (revelação progressiva).
        this.root.classList.add('ozi-audio-recorder', 'is-empty');
        this.box = this._appendTitleBox(this.ui);
        this._buildPlayerControls();            // skin próprio (play/timeline/volume/speed) — igual ao `full`

        this.status = _el('div', { class: 'ozi-audio__status', 'aria-live': 'polite', text: _t('audio.ready', 'Pronto') });   // [3.x] o leitor de tela fala a mudança
        var meta = this.box.querySelector('.ozi-audio__meta');
        if (meta) meta.appendChild(this.status);

        this._buildRecorderControls();
        if (this.saveUrl) this._buildSaveButton();
        this._buildDiscardButton();

        this._bindPlayerEvents();
        this._bindRecorderEvents();
        this._updateTime(0, 0);
        this._updateRecorderTime(0);
        this._syncPlayerAvailability(false);    // player desabilitado enquanto não há gravação
        this._setStatus(_t('audio.ready', 'Pronto'));
    };

    OziAudio.prototype._initFull = function () {
        this._buildShell();
        this.root.classList.add('ozi-audio-full');
        this.box = this._appendTitleBox(this.ui);
        this._buildPlayerControls();

        this.status = _el('div', { class: 'ozi-audio__status', 'aria-live': 'polite', text: _t('audio.ready', 'Pronto') });   // [3.x] o leitor de tela fala a mudança
        var meta = this.box.querySelector('.ozi-audio__meta');
        if (meta) meta.appendChild(this.status);

        this._buildRecorderControls();
        if (this.saveUrl) this._buildSaveButton();
        this._buildDiscardButton();

        this._bindPlayerEvents();
        this._bindRecorderEvents();
        this._updateTime(0, 0);
        this._setStatus(_t('audio.ready', 'Pronto'));

        if (this.url) { this._setAudioSource(this.url, false); }
        else          { this._syncPlayerAvailability(false); }
    };

    /* ─────────────────────────────────────────────
     * [9] EVENTOS (nativos, rastreados p/ destroy)
     * ───────────────────────────────────────────── */

    OziAudio.prototype._bindPlayerEvents = function () {
        var self = this;
        if (this.play)     this._on(this.play,     'click', function (e) { e.preventDefault(); if (self.audio) self._togglePlay(); });
        if (this.timeline) this._on(this.timeline, 'click', function (e) { if (self.audio) self._seekTo(e); });
        if (this.timeline) this._on(this.timeline, 'keydown', function (e) { self._timelineKey(e); });
        if (this.volumeBar) this._on(this.volumeBar, 'keydown', function (e) { self._volumeKey(e); });

        if (this.showVolume && this.volumeBar && this.volumeBtn) {
            this._on(this.volumeBar, 'click', function (e) { if (self.audio) self._setVolumeFromEvent(e); });
            this._on(this.volumeBtn, 'click', function (e) { e.preventDefault(); if (self.audio) self._toggleMute(); });
        }

        if (this.showSpeed && this.speed) {
            this._on(this.speed, 'click', function (e) { e.preventDefault(); if (self.audio) self._toggleSpeed(); });
        }
    };

    OziAudio.prototype._bindRecorderEvents = function () {
        var self = this;
        if (this.record) this._on(this.record, 'click', function (e) { e.preventDefault(); self._toggleRecord(); });
        if (this.save)   this._on(this.save,   'click', function (e) { e.preventDefault(); self._saveRecording(); });
        if (this.discard) this._on(this.discard, 'click', function (e) { e.preventDefault(); self._discard(); });
    };

    /* ─────────────────────────────────────────────
     * [10] PLAYER
     * ───────────────────────────────────────────── */

    OziAudio.prototype._pauseOthers = function () {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.exclusiveActor === 'function') {
            var prev = h.exclusiveActor('audio-player', this);
            // [4.4.1] pausa automática (outro player começou): 'api', não 'user'
            if (prev && prev !== this && typeof prev.pause === 'function') prev.pause('api');
            return;
        }
        if (_activePlayerInstance && _activePlayerInstance !== this) _activePlayerInstance.pause('api');
        _activePlayerInstance = this;
    };

    OziAudio.prototype._togglePlay = function () {
        if (!this.audio) return;
        this.audio.paused ? this.play_() : this.pause();
    };

    // play_ é o método interno de reprodução (a propriedade this.play é o botão DOM).
    OziAudio.prototype.play_ = function (source) {
        var self = this;
        if (!this.audio) return;
        this._pauseOthers();
        this.audio.play().then(function () {
            self._setPlayState(true);
            self._startPlayerLoop();
            self.emit('ozi:audio-play', { source: source || 'user', mode: self.mode, url: self.audio ? self.audio.src : '' });
        }).catch(function (err) {
            var msg = err && err.message ? err.message : String(err);
            _devWarn('play:' + self.uid, {
                'pt-BR': 'o áudio #' + self.uid + ' não tocou: ' + msg,
                en:      'audio #' + self.uid + ' did not play: ' + msg,
                es:      'el audio #' + self.uid + ' no se reprodujo: ' + msg
            });
        });
    };

    OziAudio.prototype.pause = function (source) {
        if (!this.audio) return;
        this.audio.pause();
        this._setPlayState(false);
        this._stopPlayerLoop();
        this.emit('ozi:audio-pause', { source: source || 'user', mode: this.mode, url: this.audio ? this.audio.src : '' });
    };

    OziAudio.prototype._setPlayState = function (playing) {
        if (!this.play) return;
        this.play.classList.toggle('is-pause', !!playing);
        this.play.classList.toggle('is-play', !playing);
        this.play.setAttribute('aria-label', playing ? _t('audio.pause', 'Pausar') : _t('audio.play', 'Reproduzir'));
    };

    // [4.4.1] duração utilizável: a do <audio> quando é finita; numa gravação (blob do
    // MediaRecorder, que no Chrome sai com Infinity) cai na medida pelo cronômetro.
    OziAudio.prototype._duration = function () {
        var d = this.audio ? this.audio.duration : 0;
        if (Number.isFinite(d) && d > 0) return d;
        if (this.playerObjectUrl && this.recordDuration > 0) return this.recordDuration;
        return 0;
    };

    OziAudio.prototype._onLoadedMetadata = function () {
        if (this.audio) this._updateTime(this.audio.currentTime || 0, this._duration());
    };

    OziAudio.prototype._onEnded = function () {
        if (!this.audio) return;
        this.pause('api');   // [4.4.1] fim do áudio não é ação do usuário
        this.audio.currentTime = 0;
        this._updateProgress(0);
        this._updateTime(0, this._duration());
    };

    OziAudio.prototype._startPlayerLoop = function () {
        var self = this;
        this._stopPlayerLoop();
        this.playerTimer = setInterval(function () {
            if (!self.audio) return;
            var c = self.audio.currentTime || 0, d = self._duration();
            self._updateProgress(d > 0 ? (c / d) * 100 : 0);
            self._updateTime(c, d);
        }, 250);
    };

    OziAudio.prototype._stopPlayerLoop = function () {
        if (this.playerTimer) { clearInterval(this.playerTimer); this.playerTimer = null; }
    };

    OziAudio.prototype._updateProgress = function (pct) {
        if (!this.progress || !this.timeline) return;
        pct = isNaN(pct) ? 0 : pct;
        this.progress.style.width = pct + '%';
    };

    OziAudio.prototype._updateTime = function (current, duration) {
        if (this.timeCurrent) this.timeCurrent.textContent = this._getTimeCode(current);
        if (this.timeLength)  this.timeLength.textContent  = this._getTimeCode(duration);
        if (this.timeline) {
            var d = Number.isFinite(Number(duration)) ? Math.max(0, Math.round(duration)) : 0;
            var c = Number.isFinite(Number(current))  ? Math.max(0, Math.min(d, Math.round(current))) : 0;
            this.timeline.setAttribute('aria-valuemax', String(d));
            this.timeline.setAttribute('aria-valuenow', String(c));
            this.timeline.setAttribute('aria-valuetext', _timeOf(this._getTimeCode(current), this._getTimeCode(duration)));
        }
    };

    // [3.x AU-b] teclado da linha do tempo: setas ±5 s, PageUp/PageDown ±30 s, Home/End
    var SEEK_STEP = 5, SEEK_PAGE = 30, VOL_STEP = 0.1;
    OziAudio.prototype._timelineKey = function (e) {
        var d = this._duration();
        if (!this.audio || !d || (this.timeline && this.timeline.getAttribute('aria-disabled') === 'true')) return;
        var c = this.audio.currentTime || 0, t = null;
        switch (e.key) {
            case 'ArrowRight': case 'ArrowUp':   t = c + SEEK_STEP; break;
            case 'ArrowLeft':  case 'ArrowDown': t = c - SEEK_STEP; break;
            case 'PageUp':   t = c + SEEK_PAGE; break;
            case 'PageDown': t = c - SEEK_PAGE; break;
            case 'Home': t = 0; break;
            case 'End':  t = d; break;
            default: return;
        }
        e.preventDefault();
        this._seekToTime(t);
    };

    OziAudio.prototype._seekToTime = function (t) {
        var d = this._duration();
        if (!this.audio || !d) return;
        t = Math.max(0, Math.min(d, t));
        this.audio.currentTime = t;
        this._updateProgress((t / d) * 100);
        this._updateTime(t, d);
    };

    // [3.x AU-b] teclado do volume: setas ±10%, Home/End 0/100%
    OziAudio.prototype._volumeKey = function (e) {
        if (!this.audio || (this.volumeBar && this.volumeBar.getAttribute('aria-disabled') === 'true')) return;
        var v = this.audio.volume, n = null;
        switch (e.key) {
            case 'ArrowRight': case 'ArrowUp':   n = v + VOL_STEP; break;
            case 'ArrowLeft':  case 'ArrowDown': n = v - VOL_STEP; break;
            case 'Home': n = 0; break;
            case 'End':  n = 1; break;
            default: return;
        }
        e.preventDefault();
        this.audio.volume = Math.max(0, Math.min(1, Math.round(n * 10) / 10));
        this.audio.muted  = false;
        this._syncVolumeUI();
    };

    OziAudio.prototype._seekTo = function (e) {
        var d = this._duration();   // [4.4.1] nunca Infinity/NaN (TypeError no currentTime)
        if (!this.audio || !d || !this.timeline) return;
        var rect = this.timeline.getBoundingClientRect();
        var w = rect.width;
        var x = e.clientX - rect.left;
        var r = w > 0 ? Math.max(0, Math.min(1, x / w)) : 0;
        this.audio.currentTime = r * d;
        this._updateProgress(r * 100);
        this._updateTime(r * d, d);
    };

    OziAudio.prototype._setVolumeFromEvent = function (e) {
        if (!this.audio || !this.volumeBar) return;
        var rect = this.volumeBar.getBoundingClientRect();
        var w = rect.width;
        var x = e.clientX - rect.left;
        this.audio.volume = w > 0 ? Math.max(0, Math.min(1, x / w)) : 0;
        this.audio.muted  = false;
        this._syncVolumeUI();
    };

    OziAudio.prototype._toggleMute = function () {
        if (!this.audio) return;
        this.audio.muted = !this.audio.muted;
        this._syncVolumeUI();
    };

    OziAudio.prototype._syncVolumeUI = function () {
        if (!this.showVolume || !this.volumeFill || !this.volumeBtn || !this.audio) return;
        var v = this.audio.muted ? 0 : this.audio.volume;
        this.volumeFill.style.width = (v * 100) + '%';
        this.volumeBtn.classList.toggle('is-off', !!this.audio.muted);
        this.volumeBtn.classList.toggle('is-on', !this.audio.muted);
        // [3.x AU-b] mudo como botão de alternância; o slider anuncia o nível (o próprio volume, não o efeito do mudo)
        this.volumeBtn.setAttribute('aria-pressed', this.audio.muted ? 'true' : 'false');
        if (this.volumeBar) {
            var lv = Math.round(this.audio.volume * 100);
            this.volumeBar.setAttribute('aria-valuenow', String(lv));
            this.volumeBar.setAttribute('aria-valuetext', lv + '%');
        }
    };

    OziAudio.prototype._toggleSpeed = function () {
        if (!this.audio || !this.speed) return;
        var c = this.audio.playbackRate || 1, n = 1;
        if      (c === 1)    n = 1.25;
        else if (c === 1.25) n = 1.5;
        else if (c === 1.5)  n = 1.75;
        else if (c === 1.75) n = 2;
        else if (c === 2)    n = 0.5;
        this.audio.playbackRate = n;
        this.speed.textContent = n + 'x';
        this.speed.setAttribute('aria-label', _speedLabel(n));
    };

    /* ─────────────────────────────────────────────
     * [11] RECORDER
     * ───────────────────────────────────────────── */

    OziAudio.prototype._toggleRecord = function () {
        this.isRecording ? this._stopRecording() : this._startRecording();
    };

    OziAudio.prototype._startRecording = function (source) {
        var self = this;
        // [4.3.1] isRecording so vira true depois do getUserMedia: sem a trava, um 2o
        // clique nesse intervalo abria o microfone de novo (duas gravacoes)
        if (this.isRecording || this._starting) return;
        if (this.audio && !this.audio.paused) this.pause('api');   // [4.4.1] pausa automática

        // [3.x AU-c] sem a API (navegador antigo ou página fora de HTTPS): não dá para gravar aqui
        if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || !window.MediaRecorder) {
            if (window.isSecureContext === false) _devWarn('insecure', {
                'pt-BR': 'o navegador só libera o microfone em HTTPS (ou localhost): esta página não é um contexto seguro.',
                en:      'the browser only allows the microphone over HTTPS (or localhost): this page is not a secure context.',
                es:      'el navegador solo permite el micrófono en HTTPS (o localhost): esta página no es un contexto seguro.'
            });
            this._recordError('unsupported', source, null, !window.MediaRecorder ? 'MediaRecorder indisponível' : 'getUserMedia indisponível');
            return;
        }

        this._starting = true;
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
            self._starting = false;
            var mimeType = self._getPreferredMimeType();
            var config   = mimeType ? { mimeType: mimeType } : {};

            self._cleanupRecorderMedia();
            self.mediaStream      = stream;
            self.recordChunks     = [];
            self.recordStartedAt  = Date.now();
            self.recordDuration   = 0;
            self.recordedBlob     = null;
            self.recordedFile     = null;
            self.recordedMimeType = mimeType || 'audio/webm';

            if (self.save) self.save.disabled = true;
            if (self.discard) self.discard.hidden = true;
            self._stopByLimit = false;

            self.mediaRecorder = new MediaRecorder(stream, config);

            self.mediaRecorder.addEventListener('dataavailable', function (e) {
                if (e.data && e.data.size > 0) self.recordChunks.push(e.data);
            });

            self.mediaRecorder.addEventListener('stop', function () { self._handleRecorderStop(); });

            self.mediaRecorder.start();
            self.isRecording = true;
            self.isPaused    = false;
            self._setRecordState(true);
            // recorder: re-gravar recolapsa o player (volta às etapas 1-2)
            if (self.mode === 'recorder') self.root.classList.add('is-empty');
            self._setStatus(_t('audio.recording', 'Gravando...'));
            self._log('audio:record-start', { mime: mimeType || null });
            self._startRecorderLoop();
            self.emit('ozi:audio-record-start', { source: source || 'user', mode: self.mode });

        }).catch(function (err) {
            self._starting = false;
            // [3.x] a falha pode vir depois do microfone aberto (MediaRecorder recusou o formato): fecha
            self._cleanupRecorderMedia();
            self.isRecording = false;
            self._setRecordState(false);
            self._recordError(_reasonOf(err), source, err, 'Erro ao acessar microfone');
        });
    };

    OziAudio.prototype._stopRecording = function (source) {
        if (!this.mediaRecorder || !this.isRecording) return;
        // [4.3.1] parar pausado: desconta a pausa em curso (antes so o resume compensava,
        // e a duracao enviada ao servidor incluia o tempo pausado)
        if (this.isPaused && this.recordPausedAt) this.recordStartedAt += (Date.now() - this.recordPausedAt);
        this._stopSource = source || 'user';
        this.isRecording = false;
        this.isPaused    = false;
        this.recordPausedAt = 0;
        this.root.classList.remove('is-paused');
        this._stopRecorderLoop();
        this._setRecordState(false);
        this._setStatus(_t('audio.processing', 'Processando...'));
        try { this.mediaRecorder.stop(); }
        catch (err) {
            this._recordError('stop', this._stopSource, err, 'Erro ao parar gravação');
            this._stopSource = null;
            this._cleanupRecorderMedia();
        }
    };

    // v4.3 — pausa/retoma a gravação em andamento (MediaRecorder.pause/resume).
    // O cronômetro roda por (now - recordStartedAt); no resume empurramos
    // recordStartedAt para frente pelo tempo pausado, então o tempo não pula.
    OziAudio.prototype._pauseRecording = function (source) {
        if (!this.mediaRecorder || !this.isRecording || this.isPaused) return;
        if (this.mediaRecorder.state !== 'recording') return;
        try { this.mediaRecorder.pause(); }
        catch (err) {
            this._recordError('pause', source, err, 'Erro ao pausar gravação');
            return;
        }
        this.isPaused = true;
        this.recordPausedAt = Date.now();
        this._stopRecorderLoop();
        this.root.classList.add('is-paused');
        this._setStatus(_t('audio.paused', 'Pausado'));
        this._log('audio:record-pause');
        this.emit('ozi:audio-record-pause', { source: source || 'user', mode: this.mode });
    };

    OziAudio.prototype._resumeRecording = function (source) {
        if (!this.mediaRecorder || !this.isRecording || !this.isPaused) return;
        try { this.mediaRecorder.resume(); }
        catch (err) {
            this._recordError('resume', source, err, 'Erro ao retomar gravação');
            return;
        }
        if (this.recordPausedAt) this.recordStartedAt += (Date.now() - this.recordPausedAt);
        this.recordPausedAt = 0;
        this.isPaused = false;
        this.root.classList.remove('is-paused');
        this._startRecorderLoop();
        this._setStatus(_t('audio.recording', 'Gravando...'));
        this._log('audio:record-resume');
        this.emit('ozi:audio-record-resume', { source: source || 'user', mode: this.mode });
    };

    // [3.x AU-c] causa → chave do status. pause/resume não mudam o status (a gravação segue como estava).
    var ERROR_STATUS = {
        'denied':      ['audio.micDenied',           'Permissão do microfone negada'],
        'not-found':   ['audio.micNotFound',         'Nenhum microfone encontrado'],
        'unsupported': ['audio.recorderUnsupported', 'Gravação não suportada neste navegador'],
        'unavailable': ['audio.micUnavailable',      'Microfone indisponível'],
        'stop':        ['audio.stopError',           'Erro ao parar a gravação']
    };

    function _reasonOf(err) {
        var n = err && err.name ? String(err.name) : '';
        if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') return 'denied';
        if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') return 'not-found';
        return 'unavailable';   // em uso por outro programa (NotReadableError), formato recusado etc.
    }

    OziAudio.prototype._recordError = function (reason, source, err, fallbackMsg) {
        var s = ERROR_STATUS[reason];
        if (s) this._setStatus(_t(s[0], s[1]));
        this._log('audio:record-error', { reason: reason, error: err && err.name ? err.name : null });
        this.emit('ozi:audio-record-error', {
            source:  source || 'user',
            reason:  reason,
            message: err && err.message ? err.message : fallbackMsg
        });
    };

    OziAudio.prototype._handleRecorderStop = function () {
        var mimeType  = (this.mediaRecorder && this.mediaRecorder.mimeType) || this.recordedMimeType || 'audio/webm';
        var duration  = (Date.now() - this.recordStartedAt) / 1000;
        var extension = this._guessExtension(mimeType);
        var filename  = 'gravacao-' + this.uid + '-' + Date.now() + '.' + extension;
        var blob      = new Blob(this.recordChunks, { type: mimeType });
        var file;

        try { file = new File([blob], filename, { type: mimeType }); }
        catch (e) { file = blob; file.name = filename; }

        this.recordedBlob     = blob;
        this.recordedFile     = file;
        this.recordedMimeType = mimeType;
        this.recordDuration   = Math.max(0, duration);

        // recorder e full: a revisão pós-gravação usa o skin próprio do player (nunca o
        // <audio controls> nativo). O display de tempo (0:00 / duração) fica a cargo do
        // player (loadedmetadata), não do contador de gravação.
        this._attachRecordedToPlayer(blob);
        if (this.mode === 'recorder') this.root.classList.remove('is-empty'); // revela o player (etapa 3)
        if (this.save) this.save.disabled = false;
        if (this.discard) this.discard.hidden = false;
        var byLimit = this._stopByLimit;
        this._stopByLimit = false;
        this._setStatus(byLimit ? _t('audio.maxReached', 'Limite de tempo atingido') : _t('audio.stopped', 'Parado'));
        this._cleanupRecorderMedia();

        var source = this._stopSource || 'user';
        this._stopSource = null;
        var payload = {
            source:   source,
            duration: parseFloat(this.recordDuration.toFixed(2)),
            mimeType: mimeType,
            size:     file.size || blob.size || 0,
            file:     file
        };
        this._log('audio:recorded', { duration: payload.duration, size: payload.size, mime: mimeType });
        this.emit('ozi:audio-recorded', payload);
        // [3.x AU-a] gravar não muda o valor (só o salvo conta): sem ozi:change aqui; o gate do validate se refaz
        this._recheck();
    };

    OziAudio.prototype._attachRecordedToPlayer = function (blob) {
        if (!blob) return;
        this._setAudioSource(URL.createObjectURL(blob), true);
    };

    OziAudio.prototype._startRecorderLoop = function () {
        var self = this;
        this._stopRecorderLoop();
        this.recordTimer = setInterval(function () {
            var secs = (Date.now() - self.recordStartedAt) / 1000;
            // [3.x AU-e] no limite, para sozinha (não é ação do usuário: source 'api')
            if (self.maxDuration && secs >= self.maxDuration) {
                self._updateRecorderTime(self.maxDuration);
                self._stopByLimit = true;
                self._log('audio:max-duration', { max: self.maxDuration });
                self._stopRecording('api');
                return;
            }
            self._updateRecorderTime(secs);
        }, 250);
    };

    OziAudio.prototype._stopRecorderLoop = function () {
        if (this.recordTimer) { clearInterval(this.recordTimer); this.recordTimer = null; }
    };

    OziAudio.prototype._updateRecorderTime = function (seconds) {
        if (this.timeCurrent) this.timeCurrent.textContent = this._getTimeCode(seconds);
    };

    OziAudio.prototype._setRecordState = function (recording) {
        if (!this.record) return;
        this.record.classList.toggle('is-recording', !!recording);
        this.record.classList.toggle('is-idle', !recording);
        this.record.setAttribute('aria-label', recording ? _t('audio.stopRecord', 'Parar gravação') : _t('audio.record', 'Gravar'));
    };

    OziAudio.prototype._setStatus = function (text) {
        if (this.status) this.status.textContent = String(text || '').trim();
    };

    // recorder: volta ao estado inicial (etapa 1 — pronto p/ gravar de novo) após salvar.
    // O `full` NÃO reseta — mantém o áudio no player para reouvir/re-salvar.
    OziAudio.prototype._resetRecorder = function () {
        this._log('audio:reset');
        if (this.audio) { this.audio.pause(); this.audio.src = ''; }
        if (this.playerObjectUrl) {
            try { URL.revokeObjectURL(this.playerObjectUrl); } catch (e) {}
            this.playerObjectUrl = '';
        }
        this.recordedBlob     = null;
        this.recordedFile     = null;
        this.recordDuration   = 0;
        this.recordedMimeType = '';
        this.root.classList.add('is-empty');     // recolhe o player (volta às etapas 1-2)
        this._setPlayState(false);
        this._updateProgress(0);
        this._updateTime(0, 0);
        this._updateRecorderTime(0);
        this._syncPlayerAvailability(false);
        if (this.save) this.save.disabled = true;
        if (this.discard) this.discard.hidden = true;
    };

    // [3.x AU-f] Descartar: recorder volta a "só gravar"; full volta ao áudio inicial (data-ozi-audio-url) ou vazio.
    // Só com gravação pronta (durante a gravação, pare antes). Emite ozi:audio-discard; o valor (o salvo) não muda.
    OziAudio.prototype._discard = function (source) {
        if (!this.recordedFile || this.isRecording || this._starting) return;
        source = source || 'user';
        this._log('audio:discard');
        this._resetRecorder();
        if (this.mode === 'full') {
            this.root.classList.remove('is-empty');
            if (this.url) this._setAudioSource(this.url, false);
        }
        this._setStatus(_t('audio.ready', 'Pronto'));
        this.emit('ozi:audio-discard', { source: source, mode: this.mode });
        this._recheck();
    };

    OziAudio.prototype._saveRecording = function (source) {
        var self   = this;
        source     = source || 'user';
        // [3.x] envio pelo ozi-load (#50 AU-d, #35 L14): opções sem "zld"
        var load   = window.OZI && window.OZI.modules && window.OZI.modules.load;
        var sender = load && typeof load.send === 'function' ? load.send : null;

        if (!this.recordedFile) { this._log('audio:save-skip', { reason: 'no-recording' }); this._setStatus(_t('audio.noRecording', 'Sem gravação'));    return; }
        if (!this.saveUrl)      { this._log('audio:save-skip', { reason: 'no-save-url' });  this._setStatus(_t('audio.noDestiny',   'Sem destino'));      return; }
        if (!sender) {
            // [3.x AU-d] o envio é do ozi-load (deps do manifesto); sem ele, erro ao salvar + aviso de dev
            this._log('audio:save-skip', { reason: 'no-load' });
            _devWarn('no-load', {
                'pt-BR': 'o ozi-audio envia a gravação pelo OZI.modules.load, que não está carregado: carregue o ozi-load.',
                en:      'ozi-audio sends the recording through OZI.modules.load, which is not loaded: load ozi-load.',
                es:      'ozi-audio envía la grabación por OZI.modules.load, que no está cargado: cargue ozi-load.'
            });
            this._setStatus(_t('audio.saveError', 'Erro ao salvar'));
            this.emit('ozi:audio-save-error', { source: source, error: new Error('OZI.modules.load indisponível') });
            return;
        }

        if (this.save) this.save.disabled = true;
        this._setStatus(_t('audio.sending', 'Enviando...'));
        this._log('audio:save', { url: this.saveUrl, field: this.saveField });

        var payload = {
            url:        this.saveUrl,
            mode:       'fetch',
            modeMethod: 'POST',
            expectJson: true,
            api:        true,
            files: [{
                name:     this.saveField,
                file:     this.recordedFile,
                filename: this.recordedFile.name || ('gravacao.' + this._guessExtension(this.recordedMimeType))
            }],
            json: [{
                duration: parseFloat(this.recordDuration.toFixed(2)),
                mimeType: this.recordedFile.type || this.recordedMimeType || '',
                size:     this.recordedFile.size || 0,
                source:   'oziAudio'
            }]
        };

        var result = sender(payload, null, this.save ? this.save : this.root);

        if (result && typeof result.then === 'function') {
            result.then(function (res) {
                if (res && res.ok === true) {
                    self._log('audio:save-done', { status: res.status || null });
                    self._setStatus(_t('audio.saved', 'Salvo'));
                    self.emit('ozi:audio-saved', { source: source, response: res });
                    // recorder é "só gravar": após salvar volta ao início (pronto p/ nova gravação).
                    // O status "Salvo" fica visível na visão recolhida até o próximo record.
                    // full: a gravação virou o valor (não há mais o que descartar)
                    if (self.mode === 'recorder') self._resetRecorder();
                    else { self.recordedFile = null; if (self.discard) self.discard.hidden = true; }
                    // [3.x AU-a] o valor é o que o servidor respondeu: { value } ou { value, url }
                    var data = res.data && typeof res.data === 'object' ? res.data : null;
                    var nv   = data ? data.value : undefined;
                    if (nv === undefined || nv === null || nv === '') {
                        _devWarn('no-value:' + self.uid, {
                            'pt-BR': 'o áudio #' + self.uid + ' foi salvo, mas a resposta não trouxe { value }: o valor do campo não mudou. Responda, por exemplo, { "value": "audios/123.webm" }.',
                            en:      'audio #' + self.uid + ' was saved, but the response has no { value }: the field value did not change. Respond, for example, { "value": "audios/123.webm" }.',
                            es:      'el audio #' + self.uid + ' se guardó, pero la respuesta no trajo { value }: el valor del campo no cambió. Responda, por ejemplo, { "value": "audios/123.webm" }.'
                        });
                    } else if (String(nv) !== self.value) {
                        self._applyValue(String(nv), data.url ? String(data.url) : null, source);
                    }
                } else {
                    self._log('audio:save-error', { status: res && res.status ? res.status : null });
                    self._setStatus(_t('audio.saveError', 'Erro ao salvar'));
                    self.emit('ozi:audio-save-error', { source: source, response: res });
                }
            }).catch(function (err) {
                self._log('audio:save-error', { message: err && err.message ? err.message : String(err) });
                self._setStatus(_t('audio.saveError', 'Erro ao salvar'));
                self.emit('ozi:audio-save-error', { source: source, error: err });
            }).then(function () {
                // .finally() substituído por .then() para compat com browsers legados.
                // Após reset do recorder (recordedFile=null) o salvar segue desabilitado;
                // em erro, recordedFile permanece → salvar reabilita para nova tentativa.
                if (self.save) self.save.disabled = !self.recordedFile;
            });
            return;
        }

        if (this.save) this.save.disabled = false;
    };

    OziAudio.prototype._cleanupRecorderMedia = function () {
        if (this.mediaStream) {
            this.mediaStream.getTracks().forEach(function (t) { t.stop(); });
            this.mediaStream = null;
        }
        this.mediaRecorder = null;
    };

    /* ─────────────────────────────────────────────
     * [12] DESTROY
     * ───────────────────────────────────────────── */

    OziAudio.prototype.destroy = function () {
        this._log('audio:destroy', null, true);
        this._stopPlayerLoop();
        this._stopRecorderLoop();

        // remove listeners próprios
        for (var i = 0; i < this._listeners.length; i++) {
            var L = this._listeners[i];
            try { L.el.removeEventListener(L.type, L.handler); } catch (e) {}
        }
        this._listeners = [];

        if (this.playerObjectUrl) {
            try { URL.revokeObjectURL(this.playerObjectUrl); } catch (e) {}
            this.playerObjectUrl = '';
        }

        if (this.audio) { this.audio.pause(); this.audio.src = ''; this.audio = null; }

        this._cleanupRecorderMedia();

        this.emit('ozi:destroy', { source: 'api' });

        delete this.root.__oziAudioInitialized;
        // [4.3.1] tambem as classes de estado (re-init em outro modo herdava o is-empty)
        this.root.classList.remove('ozi-audio', 'ozi-audio-player', 'ozi-audio-recorder', 'ozi-audio-full',
            'is-empty', 'is-paused', 'ozi-audio--invalid');
        var self = this;
        (this._ariaAdded || []).forEach(function (a) { self.root.removeAttribute(a); });
        this._ariaAdded = [];
        _empty(this.root);

        if (_activePlayerInstance === this) _activePlayerInstance = null;

        var reg = _reg();
        if (reg) reg.remove(this.root, this);
    };

    /* ─────────────────────────────────────────────
     * [13] API ESTÁTICA
     * ───────────────────────────────────────────── */

    var audioAPI = {

        init: function (scope) {
            var targets;
            if (!scope) {
                targets = Array.prototype.slice.call(document.querySelectorAll('[data-ozi-audio]'));
            } else {
                var root = (typeof scope === 'string') ? document.querySelector(scope)
                         : (scope.querySelectorAll ? scope : null);
                if (!root) return this;
                targets = (root.matches && root.matches('[data-ozi-audio]')) ? [root] : [];
                targets = targets.concat(Array.prototype.slice.call(root.querySelectorAll('[data-ozi-audio]')));
            }

            // [3.x B9] instância por elemento; quem saiu do DOM sem destroy é destruído antes
            var reg = _reg();
            if (!reg) return this;
            reg.sweep(function (inst) { inst.destroy(); });

            targets.forEach(function (el) {
                if (reg.of(el) && el.__oziAudioInitialized) return;
                try {
                    var inst = reg.set(el, new OziAudio(el));
                    inst.init();
                    _control(el);
                } catch (e) {
                    _devWarn('init:' + (el.id || ''), {
                        'pt-BR': 'o áudio ' + (el.id ? '#' + el.id + ' ' : '') + 'não iniciou: ' + e.message,
                        en:      'audio ' + (el.id ? '#' + el.id + ' ' : '') + 'did not start: ' + e.message,
                        es:      'el audio ' + (el.id ? '#' + el.id + ' ' : '') + 'no se inició: ' + e.message
                    });
                }
            });

            return this;
        },

        // [3.x B9] elemento → a dele; texto → pelo id, senão seletor CSS
        get: function (ref) {
            var reg = _reg();
            if (!ref || !reg) return null;
            if (typeof ref !== 'string') return reg.of(ref);
            var el = document.getElementById(ref);
            if (!el) { try { el = document.querySelector(ref); } catch (e) { el = null; } }
            return reg.of(el);
        },

        /* [4.4.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura */
        inspect: function (el) {
            // [3.x B9] a instância é a do próprio elemento
            var reg = _reg(), i = reg ? reg.of(el) : null;
            if (!i) return { mounted: false, problems: [] };
            var a = i.audio;
            return {
                mounted: true,
                state: {
                    mode:      i.mode,
                    value:     i.value,
                    url:       i.url || null,
                    playing:   !!(a && !a.paused),
                    time:      a ? Math.round((a.currentTime || 0) * 10) / 10 : null,
                    duration:  a && isFinite(a.duration) ? Math.round(a.duration * 10) / 10 : null,
                    recording: !!i.isRecording,
                    paused:    !!i.isPaused,
                    status:    i.status ? String(i.status.textContent || '') : null
                }
            };
        },
        getAll:     function ()   { var reg = _reg(); return reg ? reg.getAll() : []; },
        destroy:    function (id) { var i = this.get(id); if (i) i.destroy(); },
        play:       function (id) { var i = this.get(id); if (i) i.play_('api'); },
        pause:      function (id) { var i = this.get(id); if (i) i.pause('api'); },
        record:     function (id) { var i = this.get(id); if (i) i._startRecording('api'); },
        stopRecord: function (id) { var i = this.get(id); if (i) i._stopRecording('api'); },
        save:       function (id) { var i = this.get(id); if (i) i._saveRecording('api'); },
        recordPause:  function (id) { var i = this.get(id); if (i) i._pauseRecording('api'); },
        recordResume: function (id) { var i = this.get(id); if (i) i._resumeRecording('api'); },
        discard:    function (id) { var i = this.get(id); if (i) i._discard('api'); },
        // [3.x AU-a] lê o valor; com v, troca (ozi:change com source 'api'). Sem instância: undefined (o core usa)
        value:      function (id, v) { var i = this.get(id); if (!i) return undefined; if (v === undefined) return i.getValue(); i.setValue(v, 'api'); },

        // [3.x] avisa e sai na 4.0: o endereço dos arquivos vem do oziConf({ core: { urlBase } })
        setIconBase: function (path) {
            _devWarn('setIconBase', {
                'pt-BR': 'OZI.components.audio.setIconBase() sai na 4.0: os ícones vêm do OZI.helpers.icon, pelo urlBase do oziConf({ core: { urlBase } }).',
                en:      'OZI.components.audio.setIconBase() is removed in 4.0: icons come from OZI.helpers.icon, through oziConf({ core: { urlBase } }).',
                es:      'OZI.components.audio.setIconBase() se elimina en la 4.0: los íconos vienen de OZI.helpers.icon, por el urlBase de oziConf({ core: { urlBase } }).'
            });
            if (window.OZI && window.OZI.conf && window.OZI.conf.core) {
                window.OZI.conf.core.urlBase = String(path || '').replace(/\/?$/, '/');
            }
        }
    };

    /* ─────────────────────────────────────────────
     * [14] BOOT
     * ───────────────────────────────────────────── */

    // [3.x AU-a, B5/B34b] a raiz vira campo pelo core: el.value e input/change (wire:model, Alpine), sem ficha
    function _control(el) {
        var integ = window.OZI && window.OZI.integrations;
        if (integ && typeof integ.control === 'function') integ.control(el, 'audio');
    }

    function _registerAdapter() {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.registerAdapter !== 'function') return;

        var gravando = function (i) { return !!(i && (i.isRecording || i._starting)); };
        validate.registerAdapter({
            name:     'ozi-audio',
            selector: '[data-ozi-audio]',   // a raiz é um <div>: entra na coleta pelo seletor

            match: function (el) { return el.hasAttribute('data-ozi-audio'); },

            // [3.x AU-h, B26] gravando conta como obrigatório: o gate barra o envio (obrigatório ou não)
            isRequired: function (el) {
                var i = audioAPI.get(el);
                if (i) return i.isRequired() || gravando(i);
                var r = el.getAttribute('data-ozi-audio-required');
                return (r !== null && !FALSE_WORDS[String(r).trim().toLowerCase()]) || el.hasAttribute('data-ozi-required');
            },

            isValid: function (el) {
                var i = audioAPI.get(el);
                if (!i) return true;
                if (gravando(i)) return false;
                return i.isRequired() ? i.value !== null : true;
            },

            // [3.x AU-a] o valor (texto do servidor), não o File
            getValue: function (el) { var i = audioAPI.get(el); return i ? i.value : null; },

            // o audio não tem feedback próprio: o validate pinta abaixo do widget (classes do tema, ARIA)
            setState: function (el, state) {
                var i = audioAPI.get(el);
                if (!i) return;
                i.root.classList.toggle('ozi-audio--invalid', state === 'invalid');
                i._painted = state === 'invalid' || state === 'valid';
                var msg;
                if (state === 'invalid') {
                    msg = gravando(i) ? _t('audio.stopBeforeSubmit', 'Pare a gravação antes de enviar') : (i.requiredMessage || undefined);
                }
                if (typeof validate._paint === 'function') validate._paint(el, state, msg);
            }
        });
    }

    function _boot() {
        audioAPI.init();
        _registerAdapter();

        var OZI = window.OZI;
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.audio = audioAPI;
        }

        if (OZI && OZI.hooks && OZI.hooks.afterRender &&
            typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:audio', function (root) {
                audioAPI.init(root);
            });
        }
    }

    // [3.x] refresh() só existia no window.OziAudio da 2.x: avisa e chama o init (não enumerável, fora da doc)
    Object.defineProperty(audioAPI, 'refresh', {
        value: function (root) { _renamed('OZI.components.audio.refresh()', 'OZI.components.audio.init()'); return audioAPI.init(root); },
        enumerable: false, configurable: true, writable: true
    });

    // [3.x] atribuído já no carregamento (o OZI.inspect e o skin clarity não caem mais no window.OziAudio);
    // o _boot repete por segurança
    if (window.OZI && window.OZI.components) window.OZI.components.audio = audioAPI;

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0
    (function () {
        var h = _helpers();
        var get = function () { return audioAPI; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziAudio', 'window.OziAudio', 'OZI.components.audio', get, 'audio');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziAudio')) {
            Object.defineProperty(window, 'OziAudio', { get: get, enumerable: false, configurable: true });
        }
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
