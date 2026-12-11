# ozi-auth.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.2.0) fica no cabeçalho do `ozi-auth.js` e na documentação da 2.x.

---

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
