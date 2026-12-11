# ozi-audio.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.4.1) fica no cabeçalho do `ozi-audio.js` e na documentação da 2.x.

---

## [3.x] — 2026-12-11 · porte, camada 5: demo e bancadas (#50; autor 11/12) — porte concluído

- **Player sem url que recebe o valor logo depois de montar** (`wire:model`, `el.value` do app): o aviso de
  desenvolvimento "sem data-ozi-audio-url" passa a sair só se, passada a carga, o player continua sem áudio e sem valor
  (antes avisava no init mesmo quando o valor chegava em seguida).
- **Skin clarity:** o widget que chega depois (ozi-load, `wire:navigate`) é decorado mesmo quando o hook da skin roda
  antes do `component:audio` montar o conteúdo novo (2º scan no fim da fila); a skin chama o próprio `scan()` no
  `OZI.ready` (a página não precisa mais); sem o ozi-audio carregado, o aviso é o de desenvolvimento (uma vez), não um
  `console.warn` a cada scan.
- Demo do `-hard` refeita (8 cenários, Informações pelo manifesto, changeLog deste arquivo; `?skin=nativo` mostra o
  visual sem a clarity) e bancadas `-bs`/`-tw` em `/tools/audio` com `wire:model` direto na raiz.
- `aceite-audio-controle.html`: +2 verificações (conteúdo novo decorado pela clarity; aviso do player sem url).

---

## [3.x] — 2026-12-11 · porte, camada 4: interface e acessibilidade (#50 AU-b; #40 B22, B40; autor 11/12)

- **AU-b, sliders com teclado:** a linha do tempo e o volume viram `role="slider"` (sai o `progressbar`). Linha do tempo:
  setas ±5 s, PageUp/PageDown ±30 s, Home/End, valores em segundos e `aria-valuetext` "1:23 de 4:05". Volume: setas
  ±10%, Home/End 0/100%, "50%" (mexer pelo teclado tira o mudo). Sem áudio carregado, os dois saem do Tab (`aria-disabled`).
- **Mais acessibilidade (autor):** o mudo é botão de alternância ("Silenciar", `aria-pressed`); a velocidade anuncia a
  atual ("Velocidade: 1.5x"); o status é `aria-live="polite"`; o bloco do volume é um grupo rotulado "Volume". Chaves
  novas `audio.seek`, `audio.volumeLevel`, `audio.mute`, `audio.timeOf` (pt-BR/en/es).
- **CSS:** medidas em `calc(N * var(--ozi-rem, 1rem))` (B40; borda, sombra e a media query seguem em px); foco visível
  (`:focus-visible`) nos botões e nos dois sliders; `prefers-reduced-motion` tira a transição da barra e do volume.
- **Partes públicas (B22):** root, play, timeline, progress, time, volume, speed, record, save, discard, status; as outras
  classes são internas. As classes seguem em BEM (`.ozi-audio__play`), sem renomear (autor); o `build-manifest` passa a
  aceitar `ozi-x__y` numa parte.
- Aceite `aceite-audio-interface.html` (27 verificações, com um WAV de 60 s gerado no teste; 13 provas negativas).

---

## [3.x] — 2026-12-11 · porte, camada 3: controle de formulário e Livewire (#50 AU-a, AU-h; #29 B5; #40 B26; autor 11/12)

- **AU-a, valor = resposta do servidor:** o valor é o texto que o servidor responde ao salvar (`{ "value": "audios/123.webm" }`;
  `{ value, url }` quando o endereço que toca é outro). **Gravar e Descartar não mudam o valor** (só o salvo conta):
  `ozi:change` sai só quando o valor muda (salvar, `value()`, `wire:model`) e não leva mais `file`/`duration` (o
  arquivo segue no `ozi:audio-recorded`). Revê a camada 2 (o Descartar emitia `ozi:change` null). No player e no full
  o `data-ozi-audio-url` é o valor inicial e trocar o valor carrega o áudio. Resposta ok sem `value`: "Salvo", valor
  igual, aviso de dev. No full, salvar consome a gravação (o Descartar some).
- **Campo pelo core:** a raiz responde a `el.value` e emite `input`/`change` na mudança do usuário
  (`OZI.integrations.control`); valor gravado antes de montar vira o inicial. API `value(ref, v?)`. **Sai a ficha
  `integrations/plugins/ozi-audio.plugin.js`** (mandava o `File` ao `wire:model`, não funcionava): a chave
  `audio-plugin` do `@oziScripts` avisa (OZI-W002, removida na 3.0); o grupo `livewire` traz o `audio`.
- **AU-h, gate:** gravando, o validate barra o envio (obrigatório ou não) com "Pare a gravação antes de enviar"
  (`audio.stopBeforeSubmit`) abaixo do widget, com ARIA; parar limpa (e volta a mensagem do obrigatório, se for o caso).
  `data-ozi-audio-required` e `-required-message` (o `data-ozi-required` genérico também vale); `isRequired` no
  adapter (B26), `selector` para a raiz entrar na coleta. **A coleta leva o valor (texto), não mais o `File`.**
- **Skin clarity:** o Concluir envia com `source: 'user'` (o valor salvo chega ao `wire:model`).
- Aceite `aceite-audio-controle.html` (29 verificações; 14 provas negativas); aceites antigos ajustados à regra nova.

---

## [3.x] — 2026-12-11 · porte, camada 2: comportamento (#50 AU-c, AU-d, AU-e, AU-f; autor 11/12)

- **AU-c, uma mensagem por causa:** permissão negada (`audio.micDenied`), sem microfone (`audio.micNotFound`),
  gravação não suportada no navegador (`audio.recorderUnsupported`), erro ao parar (`audio.stopError`); o resto
  (microfone em uso por outro programa etc.) mostra `audio.micUnavailable`. `ozi:audio-record-error` ganha
  `reason` ('denied' | 'not-found' | 'unsupported' | 'unavailable' | 'stop' | 'pause' | 'resume'). Falha depois do
  microfone aberto (o `MediaRecorder` recusou o formato) fecha o microfone. Fora de HTTPS, um aviso de dev explica.
- **AU-d, envio só pelo `OZI.modules.load`:** sem ele, "Erro ao salvar" + `ozi:audio-save-error` + aviso de dev
  apontando o ozi-load. Saem o texto "ZLD indisponível" e a chave `audio.senderError` (ruptura).
- **AU-e, `data-ozi-audio-max-duration`** (segundos, inteiro ≥ 1): no limite a gravação para sozinha
  (`source: 'api'`) e o status diz `audio.maxReached` ("Limite de tempo atingido"). Sem o atributo, sem limite.
- **AU-f, Descartar** (`.ozi-audio__discard`, ícone `trash`): aparece na revisão de recorder e full, com ou sem
  save-url. Volta ao início (no full, ao áudio de `data-ozi-audio-url`, se houver), emite `ozi:audio-discard` e
  `ozi:change` com valor null. API `discard(ref)`; durante a gravação não faz nada. Log `audio:discard` (e
  `audio:record-error`, `audio:max-duration`).
- **Skin clarity:** a lixeira descarta pela API (antes a gravação ficava na instância e o valor também); parada sem
  pedido do skin (limite, `stopRecord` de fora) volta ao ocioso; o Descartar nativo fica escondido.
- Aceite `aceite-audio-comportamento.html` (31 verificações; 12 provas negativas).

---

## [3.x] — 2026-12-11 · porte, camada 1: estrutura e nomes (#50; #41; #40 B25, B37; B9; D10)

- **Manifesto formato 2** embutido no JS (`api` com 12 funções, `slots`, `value: "string | null"`, eventos com o tipo
  de cada campo). A configuração vem do core: atributo → `pluginConf.audio[nome do atributo]` → padrão do manifesto;
  valor inválido avisa. Sem o core, os mesmos padrões lidos do manifesto embutido.
- **B25:** volume e velocidade ligados por padrão; `="false"` desliga (`0`, `no` e `off` seguem valendo).
- **Modo:** `"Player"` com maiúscula continua valendo (como na 2.x); modo fora de `player`/`recorder`/`full` avisa
  pelo core e não monta controles. Player sem `data-ozi-audio-url` avisa pelo core.
- **Registro do core (B9, autor 11/12):** instância por elemento (`OZI.helpers.registry`). `get()` aceita o `id`, o
  elemento ou um seletor; `getAll()` na ordem do documento; o init destrói antes a instância cujo elemento saiu do DOM
  sem destroy.
- **Ícones só pelo `OZI.helpers.icon`** (D10, autor 11/12): saiu a busca própria do SVG por `fetch`. Sem o helper
  (carga avulsa), o botão mostra o caractere de reserva. `setIconBase()` avisa e sai na 4.0 (use o
  `oziConf({ core: { urlBase } })`).
- **Um log só:** `data-ozi-audio-log` grava no histórico do `OZI.inspect` (`audio:init`, `:record-start`,
  `:record-pause`, `:record-resume`, `:recorded`, `:reset`, `:save`, `:save-skip`, `:save-done`, `:save-error` e
  `:destroy` com quem chamou). Sai o `console.log`/`console.trace` da 2.x.
- **Avisos pelo core** (modo inválido, player sem url, erro ao tocar, erro de init), uma vez, só em desenvolvimento.
- **B37:** `window.OziAudio` vira apelido com aviso (sai na 4.0); `OZI.components.audio` existe já no carregamento.
  `refresh()` (só existia no global) avisa e chama o `init()`.
- O skin `clarity` passa a usar o `OZI.components.audio`. O `pluginConf.audio.autoObserve` (nunca lido) saiu do
  `ozi-conf`. O adapter do validate perde o `nativeElement` (o adapter recebe sempre o `Element`).
- Aceite `aceite-audio-estrutura.html`; o `aceite-inspect` usa o editor como exemplo de manifesto pela rede (o do audio
  agora vem embutido).
