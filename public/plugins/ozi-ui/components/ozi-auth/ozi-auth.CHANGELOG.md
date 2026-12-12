# ozi-auth.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.2.0) fica no cabeçalho do `ozi-auth.js` e na documentação da 2.x.

---

## [3.x] — 2026-12-11 · porte, camada 2: comportamento (#51 AT-b, AT-d, AT-g, AT-e, AT-f; autor 11/12)

- **AT-b, regra de usuário visível:** com o campo `data-ozi-auth-user`, "Usuário: mínimo N caracteres" é o 1º item da
  lista e, no modo dropdown, o campo usuário ganha o dropdown dele. O campo ganha valid/invalid como o e-mail.
- **AT-d (quebra):** `ozi:auth-ready` só na virada inválido → válido (e uma vez no init, se o form já nasce válido),
  não mais a cada tecla. `ozi:auth-broken` também na virada válido → inválido; `detail.submit` diferencia (`false` na
  virada, `true` no envio barrado, como antes).
- **AT-g, `data-ozi-auth-optional`** no campo senha (modo perfil): senha e confirmação vazias = manter a atual; as regras
  delas não barram, os itens ficam neutros (`--neutral`) e o resumo diz `auth.summaryKept`; `result.passKept`.
- **AT-e, `data-ozi-auth-generate[="N"]`** no campo senha: botão "Gerar senha" (`crypto.getRandomValues`, tamanho N ou
  16 dentro de min/max, cumpre as regras, sem os parecidos l/I/O/0/1); preenche senha e confirmação, mostra as duas,
  `input`/`change` nativos e `ozi:auth-generate` (`detail.length`; a senha nunca vai no evento). Campos sem
  `autocomplete` recebem `new-password`. API `generate(form)` (devolve `true`/`false`) e
  `OZI.modules.passwordRules.generate(params)`.
- **AT-f, medidor:** `result.strength` (`null` | `'weak'` | `'medium'` | `'strong'`; forte = todas as regras e tamanho
  ≥ mínimo + 4), sempre no `ozi:auth-change`; a barra só com `data-ozi-auth-meter`. Sem dicionário. O `OZI.inspect` mostra
  `generate`/`meter`/`optional` e não mostra o nível (diria algo do tamanho da senha).
- Chaves novas: `auth.summaryKept`, `auth.generate`, `auth.strengthWeak/Medium/Strong` (pt-BR/en/es).
- Aceite `aceite-auth-comportamento.html` (36 verificações; negativa com o código da camada 1 e 7 negativas finas).

## [3.x] — 2026-12-11 · porte, camada 1: estrutura, nomes e motor único (#51 AT-a, AT-c; #41; #40 B37; autor 11/12)

- **Manifesto formato 2** embutido no JS (fatia de execução): `api` (init, evaluate, destroy, inspect), `value: null`
  (o auth não tem valor de formulário: os campos são inputs nativos), eventos com tipos.
- **Configuração pelo core:** atributo no campo → `oziConf({ components: { auth: { 'pass-min': …, 'pass-max': …,
  'user-min': … } } })` → padrão do manifesto (**12 / 64 / 4**, autor: o que já valia com o `ozi-conf`). Sai o bloco
  `pluginConf.auth` do `ozi-conf` do core. `pluginConf.auth.passMin/passMax/userCaracter` avisam e valem.
- **`data-ozi-auth-user-min`** no lugar de `data-ozi-auth-user-caracter` (autor): o antigo avisa e vale; sai na 4.0.
- **AT-c, um motor só:** sai o motor embutido (`_oziAuth`); as regras são as do `ozi-password-rules`
  (`OZI.modules.passwordRules`, em `deps`). Diferença visível: com a senha vazia, "Sem espaços" não aparece como
  cumprida (igual ao módulo). O módulo lê os padrões do manifesto do auth, aceita `userMin` (`userCaracter` avisa) e
  devolve `userMin` no resultado (sai `userCaracter`).
- **AT-a:** sai a ficha `integrations/plugins/ozi-auth.plugin.js` (chamava `auth.get()`, que não existe). A chave
  `auth-plugin` do `@oziScripts` avisa (OZI-W002, removida na 3.0); o grupo `livewire` traz o `auth`.
- **Nomes globais da 2.x com aviso (B37), saem na 4.0:** `window.OziAuth`, `window.oziAuth` (agora apelido de
  `OZI.modules.passwordRules.run`), `window.oziAuthInit`, `window.oziAuthInitFetched`, `window.OziPasswordRules`,
  `window.oziPasswordRules`.
- **Avisos pelo core (D8):** `mail` ou regra desconhecida em `data-ozi-auth-disable` avisam uma vez, só em
  desenvolvimento (eram `console.warn` soltos). Sem o `ozi-password-rules` carregado, um aviso e o form não é barrado.
- `evaluate()` devolve o resultado das regras.
- Aceite `aceite-auth-estrutura.html` (19 verificações; 9 provas negativas).
