# ozi-audio.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.4.1) fica no cabeçalho do `ozi-audio.js` e na documentação da 2.x.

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
