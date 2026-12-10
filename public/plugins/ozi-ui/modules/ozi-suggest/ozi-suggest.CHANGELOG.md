# ozi-suggest.js — CHANGELOG

A partir da 3.x o módulo não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

## [3.x] — 2026-12-10 · para o ozi-select, camada 2: campos extras

- **`config.fields`** (objeto, ou função lida a cada busca): campos enviados junto do termo, para a busca remota em
  cascata (o `data-ozi-select-load-item-name`). Os valores entram na chave do cache: trocar o estado faz outra busca, e
  não devolve as cidades guardadas do estado anterior. O `more()` usa os extras da busca que ele continua.

## [3.x] — 2026-12-10 · porte, camada 2: paginação e cache (#48 S6 e S16)

- **Paginação (S6):** todo pedido leva `page` (`config.pageParam` troca o nome). A resposta pode ser
  `{ options, hasMore }`, o `->paginate()`/`->simplePaginate()` do Laravel (lista em `data`, tem mais com
  `next_page_url`) ou o mesmo paginado num API Resource (`links.next`); `hasMore` booleano vence; array puro = sem
  paginação.
- **`more()`:** a página seguinte do último termo que respondeu, sem debounce, devolvendo **só a página nova**. Chamada
  repetida antes da resposta recebe a mesma promessa; busca nova no meio vence (o `more()` resolve `null`); falha não
  avança a página e deixa `hasMore: true`.
- **Cache por termo (S16):** em memória, por buscador, termo + página, 50 termos mais recentes. Termo guardado sai na
  hora, sem debounce nem pedido (os `ozi:load-*` não saem). Erro não entra. `clear()` esvazia (o select e o
  autocomplete chamam no `setOptions`/`reload` e na cascata); `config.cache: false` desliga.

## [3.x] — 2026-12-10 · porte, camada 1: estrutura e transporte (#48 S17; #40 B37; #41)

- **A busca remota passa pelo `ozi-load`** (`OZI.modules.load.send()`): um `fetch` só na biblioteca. CSRF só na mesma
  origem, timeout, `X-OZI-Load`, `actions` da resposta e os eventos `ozi:load-*` saindo do `config.trigger`, sem a
  barra global (`progress: false`). Saíram o `fetch` e o CSRF próprios.
- **`fetch(termo)` devolve `{ options, hasMore, page }`** (antes, o array), ou `null` quando outra busca a substituiu;
  `abort()` resolve a pendente com `null`.
- `window.OziSuggest` avisa (sai na 4.0). Manifesto formato 2 (só `api`), `deps: ['load']`.
- Correção no core achada aqui: `OZI.helpers.normalize()` apagava `0`, `3`, `6` e `f` em vez dos acentos.

---

# Linha 2.x

- **v2.0.1** — [SEGURANÇA] o `X-CSRF-TOKEN` do `RemoteSearcher` ia para qualquer `url`; agora só para a mesma origem.
- **v2.0.0** — [V2-F2] zero jQuery (`loadFromScriptTag` por `querySelector`, CSRF por `getAttribute`, boot nativo).
- **v1.0.1** — guarda singleton; merge ES5; `isLoading()` ES5; hook `module:suggest`; apelido `window.OziSuggest`.
