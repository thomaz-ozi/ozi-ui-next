# ozi-audio.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.4.1) fica no cabeçalho do `ozi-audio.js` e na documentação da 2.x.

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
