# ozi-suggest.js — CHANGELOG

A partir da 3.x o módulo não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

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
