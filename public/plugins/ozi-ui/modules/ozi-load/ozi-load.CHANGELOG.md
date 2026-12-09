# ozi-load.js (ex-ozi-loaddata.js) — CHANGELOG

---

## [3.x] — 2026-12-09 · porte, camada 3: bancadas, demo e código do app

- **CSRF sem a meta (achado do anel 2):** sem `<meta name="csrf-token">`, o envio da mesma origem leva o cookie
  `XSRF-TOKEN` do Laravel no cabeçalho `X-XSRF-TOKEN` (como o axios). O valor é criptografado: nunca vai como `_token`
  no corpo. A meta continua valendo primeiro. Sem isso, no Laravel 10–12 todo POST de um layout sem a meta levava 419
  (o Laravel 13 aceita a mesma origem pelo `Sec-Fetch-Site`).
- `mode 'page'` com POST e sem token (sem meta nem `@csrf` no grupo) avisa em desenvolvimento: um `<form>` não leva
  cabeçalho.
- Manifesto: tipos de retorno da API corrigidos (`inspect` → `object`; `applyTriggerState`, `syncRelatedTriggers`,
  `initInteractiveValidation`, `evalAllTriggers`, `renderDependencies` → `void`).

## [3.x] — 2026-12-09 · porte, camada 2: comportamento (#35 itens 7/11/13, #45 L5/L6/L8/L10–L12)

- **Eventos (L5):** `ozi:load-start` (cancelável, depois da coleta e da validação; `e.detail.data` alterável ou
  trocável; `e.detail.wait(promessa)` segura o envio, `false`/rejeição cancela, sem limite de tempo),
  `ozi:load-done`, `ozi:load-error` (`reason`: `http`, `network`, `parse`, `timeout`; `status`, `html`, `data`) e
  `ozi:load-cancel` (`reason`: `start`, `abort`, `replaced`). Todo start termina em exatamente um. Detail com
  `component`, `name` (o `name` do gatilho), `value: null`, `source`, `url`, `method`, `mode`, `trigger`, `result`.
- **Sempre `Promise` (L6):** barrado antes de começar (validação → `invalid: true`; ocupado → `busy: true`; modo
  inválido → `error: 'mode'`) resolve `ok: false` sem evento. Cancelado resolve `{ ok: false, canceled: true, reason }`;
  com `cancelReject: true` (ou `oziConf({ modules: { load: { 'cancel-reject': true } } })`) rejeita com `AbortError`.
- **`signal`:** a chamada JS aceita um `AbortSignal` do app; abortou, termina em `ozi:load-cancel` com `reason: 'abort'`.
- **`data-ozi-load-cancel-message`:** mensagem no destino ao cancelar (`start`/`abort`, nunca `replaced`). Sem valor:
  `load.canceled`. Padrão: não mostra nada.
- **GET com os campos na query string (L8)** no modo `fetch`; arquivo avisa; `_token` nunca vai na URL.
- **Timeout (L12):** `data-ozi-load-timeout` (ms; padrão 30000 pelo manifesto; `0` desliga; `oziConf` `timeout`).
  Estourou: `ozi:load-error` com `reason: 'timeout'` e alerta no destino (`load.timeout`).
- **Sem `#logErrorLaravelOzi` (L10):** a página de erro vai no `detail.html` do `ozi:load-error`.
- **Estado por gatilho (L11):** debounce da validação interativa por campo; barra única com contador de envios.
- **Correção:** a configuração do core (`pluginConf.load`) agora vale também para as chaves de mais de uma palavra
  (`mode-method`, `destiny-id`, `form-busy`…); antes só `url`, `mode`, `json`, `api`, `log`.
- Mudança visível: o resultado de um envio substituído traz `canceled: true, reason: 'replaced'` além do `aborted: true`.

## [3.x] — 2026-12-08 · porte, camada 1: nome e vocabulário (#35, #45) · versão = a do pacote (#57)

- `ozi-loaddata` → `ozi-load` (`modules/ozi-load/`, `OZI.modules.load`, chave `'load'`; `'loaddata'` avisa).
- `data-zld-*`/`data-ld-*` → `data-ozi-load-*` (presença liga); antigos com aviso e leitura da 2.x.
- Opções JS sem `zld`; configuração em `oziConf({ modules: { load } })`; estado `data-ozi-load-*`.
- Classes `.ozi-load-alert*`, `.ozi-load-progress*`, `.ozi-load-busy`; dicionário `load.*`.
- `X-OZI-Load` (sai o `X-ZLD`); `ozi_json[i]` (com `legacyNames`); ação `'load'` (`'zld-load'` avisa).
- Collector pelo `deps` do manifesto; `data-zld-reload-script` e `data-zld-checkbox` saíram.
- Manifesto formato 2 embutido; `window.oziLoadData` e os `window.zld*` viram apelidos com aviso.

As entradas abaixo são da linha 2.x, como `ozi-loaddata.js`.

---

## [5.0.0] — 2026-07-03 (v2 F2 #3 — migrado para JS puro)

### Alterado
- Motor 100% JS puro (contrato `dev-hard/docs/ozi-ui-v2-contratos.md`) — zero
  jQuery em `ozi-loaddata.js` e `ozi-loaddata-collector.js`. AJAX já era via
  `fetch` (sem mudança). `querySelector`/`querySelectorAll`/`classList`/
  `insertAdjacentHTML`/`closest()` no lugar de `$()`.
- `zldGetProgressBar`, `zldApplyTriggerState`, `renderToDestiny`,
  `handleHttpErrorHtml` e a limpeza pós-envio (`zldFormClear`) reescritos sem jQuery.
- Delegação de clique/change/validação interativa via `addEventListener` +
  `closest()`. `blur` trocado por `focusout` (bubble nativo).
- `zldSafeById` passa a retornar `Element` nativo (era jQuery) — nenhum
  consumidor externo encontrado por grep no plugin inteiro; alinha com o
  alias de mesmo nome já exposto por `ozi-helpers` v1.1.0 (eliminava
  divergência entre os dois).
- `ozi-loaddata-collector.js`: removidos os dois únicos usos de jQuery — eram
  wrapping de passagem para `validate.container()`, que já aceita Element/
  NodeList nativos desde a migração do `ozi-validate` (F2 #1).

### Mantido (sem regressão)
- API pública inalterada: `window.oziLoadData`, `window.__zldConf`,
  `window.zldConf` (getter), aliases `zld*` e `oziLoaddata` (compat v0.x).
- Não emite `CustomEvent` próprio (nunca emitiu — só orquestra render/hooks);
  nenhuma mudança de contrato de eventos aqui.
- Validado por página de aceite dedicada:
  `public/teste-v2/aceite-loaddata.html` (18 checks, PASSOU em Edge headless).

### Nota de teste
- Sob `file://` + carregamento dinâmico de plugins (mecanismo do próprio
  `ozi.js`), o headless às vezes reporta um `"Script error."` opaco (sem
  filename/lineno) que **não é uma falha real** — reproduzido isoladamente
  carregando só o plugin `select` (nunca tocado nesta migração). A página de
  aceite filtra esse ruído conhecido e mantém a checagem de erros reais.
- Retirado do `PENDING_V1` do guard `check-camadas.sh` (15 → 13 arquivos).

## [1.0.0] — 2025 (v1.0.0 release)

### Adicionado
- `OZI.modules.loadData` como namespace v1.0.0
- `window.oziLoadData` (D maiúsculo) como alias público correto
- Suporte a chamada imperativa: `oziLoadData({ url, method, data, json })`
- Transport fetch com suporte a `GET`, `POST`, `PUT`, `DELETE`
- Progress bar via classes `ozi-progress-*` (tokens CSS, sem Bootstrap hardcoded)
- Busy state via `OZI.conf.classMap.disabled` (sem classe hardcoded)
- Validação pré-envio via `OZI.modules.validate` (opcional, adapter pattern)
- Ações pós-resposta via `OZI.modules.actions` (opcional)
- Hooks `beforeRender` / `afterRender` via `OZI.hooks` com fallback para `zldConf.zldHooks`
- CSRF token automático via `<meta name="csrf-token">`
- Log configurável via `OZI.conf.plugins.loadData.log`
- `progressBarGlobalClass` configurável via `OZI.conf.plugins.loadData`
- Alias depreciado `window.zldRenderDependencies` com warn

### Removido (migrado para outros arquivos)
- `oziConf` / `zldConf` → `ozi-conf.js`
- `oziValidateContainer` → `ozi-validate.js`
- `zldActions` → `ozi-actions.js`
- `zldParseBool`, `zldGenerateId`, `zldClassNames`... → `ozi-helpers.js`
- Sistema de hooks interno → `ozi-hooks.js`
- Acoplamento a Select2 e CKEditor → removido (sem substituição)
- `zldCkEditor` → removido (obsoleto)

### Decisões de design
- Bind declarativo via delegação `$(document).on('click.oziLoadData')` — cobre DOM dinâmico sem MutationObserver
- Progress bar inserida no `<body>` uma única vez (singleton lazy)
- Classes UI via `OZI.conf.classMap.*` — sem Bootstrap/Tailwind hardcoded
- `validate` e `actions` são opcionais — loadData funciona sem eles

---

## [3.9.4] — oziLoadData v0.x (código real anterior)

### Estado
- Monolito com ~1300 linhas e 17 exports globais
- Hospedava: oziConf, zldConf, oziValidateContainer, zldActions, helpers, hooks
- Classes Bootstrap hardcoded (`is-invalid`, `was-validated`, `btn`)
- Naming bug: exposto como `window.oziLoaddata` (d minúsculo)
- Acoplado a Select2 e CKEditor no motor de validação
- `zldCkEditor` com `console.log` infinito sem CKEditor presente

### Migração v3.9.4 → v1.0.0
- `window.oziLoaddata` → `window.oziLoadData` (D maiúsculo) — alias retroativo mantido
- `zldConf.zldProgressBarGlobalClass` → `OZI.conf.plugins.loadData.progressBarGlobalClass`
- `zldConf.zldHooks.afterRender` → `OZI.hooks.afterRender` (compat automática)
- `oziValidateContainer` → `OZI.modules.validate.container()`
- `zldActions` → `OZI.modules.actions.run()`
- `zldRenderDependencies` → `OZI.hooks.afterRender.run()` (alias com warn mantido)
