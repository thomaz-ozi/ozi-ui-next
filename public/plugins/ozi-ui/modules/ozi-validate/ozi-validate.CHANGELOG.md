# ozi-validate.js — CHANGELOG

---

## [3.x] — 2026-12-28 · o `data-ozi-validate` no botão basta
- O botão segura o balão do navegador e a mensagem sai no campo; antes pedia também `novalidate` no `<form>`. Vale só para esse
  botão (os outros do form seguem com o balão) e só com o JS no ar. Com `data-ozi-validate-group`, continua como era.
- O campo barrado é conferido enquanto a pessoa corrige, e a mensagem some quando ele fica certo. Os outros não são acusados.
- O validate só age no botão que tem o atributo: outro botão de envio do mesmo form ("Salvar rascunho") não é mais barrado.
  Sem botão (`form.requestSubmit()`), continua valendo o primeiro com o atributo.
- `<button data-ozi-validate>` sem `type` também vale (no HTML ele envia); antes era ignorado, sem aviso.
- `setCustomValidity` do app barra o envio e mostra o texto dele no campo; antes, com `novalidate`, era ignorado.
- Campo que o validate não alcança (fora do form, ligado por `form="id"`) continua barrado, com o balão.
- Rádio: marcar outra opção do grupo tira o erro da primeira também com `data-ozi-validate` no form.

## [3.x] — 2026-12-28 · mensagem de rádio e caixa
- Rádio e caixa dentro de `<label>`: a mensagem entrava entre a bolinha e o texto da primeira opção. Agora fica depois do
  grupo de rádios, ou do `<label>` da caixa. Quem escreve o próprio elemento de mensagem não muda nada.

## [3.x] — 2026-12-26 · moldura dos componentes Blade (B13)
- `data-ozi-field`: a moldura de um campo. O `data-ozi-error` posto nela vale para o campo de dentro.
- O componente mostra o **texto do servidor** (select, autocomplete, editor, check e audio); antes o select e o
  autocomplete mostravam o do obrigatório. O adapter recebe a mensagem em `setState(el, 'invalid', mensagem)`.
- Página que já nasce com erro: a raiz do componente era pintada como campo nativo antes de ele registrar o adapter.
- A mensagem do `ozi-check` (`-min`) e a do audio não apareciam no tema `default` (`display: none`).

## [3.x] — 2026-12-24 · o erro sobrevive ao redesenho do Livewire
- O HTML do servidor não traz as marcas do navegador: com `wire:model.live`, o erro sumia na resposta logo depois de
  aparecer. Agora, com o mesmo valor, o campo é conferido de novo; com outro valor, ou quando o erro era do servidor e
  ele não o repetiu, o campo fica limpo.

## [3.x] — 2026-12-24 · o clique não se perde
- Com `data-ozi-validate` no form e o foco num campo inválido, clicar em Enviar podia não enviar nem mostrar os outros
  erros: a mensagem aparecia entre o apertar e o soltar, empurrava o botão e o navegador não disparava o clique.
- Com o botão do mouse apertado fora do campo, a marcação agora espera soltar e sai antes do `click`. Vale para qualquer
  alvo (Cancelar, link) e para o toque. Com Tab, no próprio campo ou com o botão direito, continua na hora.

## [3.x] — 2026-12-24 · regra `exclude` (faixa bloqueada do ozi-time, K5 camada 2)

- Regra nova `exclude`: o valor caiu numa faixa bloqueada (`data-ozi-time-exclude`). Mensagem pelo
  `data-ozi-exclude-message` (formato de hoje, V9), senão o texto do plugin (`time.exclude`, "Horário indisponível
  (12:00–13:00).") e, por último, `common.exclude` nos três idiomas.
- Observação (de antes do K5, vale para todas as regras): a mensagem escrita no atributo é usada como está, sem trocar
  `{min}`, `{from}` e afins; só os textos dos dicionários recebem os valores.

## [3.x] — 2026-12-24 · `check` no adapter e regras `format`/`range`/`step` (para o ozi-time, K5)

- Adapter com `check(el)` → `{ valid, rule, params, lang }`: o campo segue **nativo** para o validate (required,
  formato no opcional, feedback, ARIA, mensagens) e as regras do adapter vêm depois das do navegador. `lang` é a
  chave de texto do plugin, tentada antes de `common.{regra}`. Primeiro uso: o `ozi-time`.
- Regras novas `format`, `range`, `step`, com `data-ozi-format-message`, `data-ozi-range-message`,
  `data-ozi-step-message` (formato de hoje, V9) e as chaves `common.*` nos três idiomas.
- O `stepMismatch` nativo (`<input type="number" step="5">`) passa a ser a regra `step`, "Use múltiplos de 5.",
  em vez do genérico "Valor inválido.".

## [3.x] — 2026-12-15 · `optionalFormat` no adapter (para o limite do ozi-editor, #52 E11)

- Adapter com `optionalFormat: true`: o `isValid` dele vale também no campo **opcional**, no envio e no modo
  interativo. Sem a marca, componente opcional continua sem barrar (como antes). Primeiro uso: o `ozi-editor` com
  `data-ozi-editor-maxlength`.

## [3.x] — 2026-12-09 · porte, camada 3: demo e bancadas

- **Correção (achado da demo do anel 1):** o `data-ozi-error` só saía ao mexer se o campo estivesse dentro de um
  container `data-ozi-validate`; fora dele ficava para sempre. Agora sai em qualquer campo.
- Demo do `-hard` (`ozi-validate.php`, 6 cenários) e `/tools/validate` nas bancadas (Livewire + regras do Laravel).

## [3.x] — 2026-12-09 · porte, camada 2: comportamento (#46 V3, V5, V6, V7, V9, V10, V12)

- **Formato conferido sempre que o campo está preenchido, também no opcional** (V3), pelo `el.validity` do
  navegador: `type="email"`/`url`/`number`, `pattern`, `min`/`max`, `step`. `minlength`/`maxlength` à mão (valem
  também para valor vindo do servidor). E-mail como o navegador e o Laravel (`joao@empresa` passa; a regex própria
  exigia ponto). **Formulário que passava pode ser barrado.** Opcional preenchido e certo fica **neutro**; verde só
  no obrigatório.
- **Mensagem por regra** (V9): `common.email`, `url`, `number`, `minlength` ({min}), `maxlength` ({max}), `min`,
  `max`, `pattern`, `match`, `invalid`, nas 3 línguas. Ordem: `data-ozi-{regra}-message` → `data-ozi-required-message`
  → chave da regra.
- **ARIA** (V5): `aria-invalid="true"` e `aria-describedby` para o feedback (id gerado), preservando os ids do app.
  **Sem feedback ao lado do campo, o validate cria um** (classe `feedback` do tema, `data-ozi-validate-feedback`).
- **Erro do servidor** (V6): `data-ozi-error="mensagem"` mostra o campo inválido na carga e em todo conteúdo novo
  (afterRender), até a pessoa mexer nele. Não barra o gate. (No componente, por ora, só o estado; a parte do
  `<x-ozi-*>` vem com os componentes Blade, B13.)
- **Modo interativo** escuta também o `ozi:change` dos componentes (V7).
- **`data-ozi-match`** (V10): `name` no mesmo form, ou `#id`; mudar o campo de origem revê a confirmação já
  preenchida; alvo inexistente avisa em desenvolvimento.
- **`OZI.modules.validate.reset(escopo)`** (V12): classes, feedback, ARIA e `data-ozi-error`. O
  `data-ozi-load-form-clear` chama depois de uma resposta ok.
- `min`/`max` agora só valem onde o HTML os aplica (`number`, `date`…); antes eram comparados à mão em qualquer
  `input`.

## [3.x] — 2026-12-09 · porte, camada 1: estrutura (#46, #40 B25/B26/B37, #42 B18) · versão = a do pacote (#57)

- **"Obrigatório" numa regra só:** o adapter responde (`isRequired(el)`, B26); sem ele, `required` nativo ou
  `data-ozi-required`. **A presença liga** (B25): `data-ozi-required` sem valor torna obrigatório em todo campo
  (na 2.x, no `ozi-editor` e no campo comum, o vazio não ligava). `="false"` desliga; outro valor avisa em
  desenvolvimento e liga. API nova: `OZI.modules.validate.isRequired(el)`.
- **Sai o `data-zld-required-message`** (V4); use `data-ozi-required-message`.
- **Adapters recebem sempre o `Element`:** saiu a ponte jQuery (`_wrapLegacy`); a flag `nativeElement` não faz mais
  diferença.
- `window.OziValidate` e `window.oziValidateContainer` viram apelidos com aviso (B37; saem na 4.0). O
  `oziValidateContainer` mora só aqui; com a config da 2.x (`zldCatchGroupId`) ele usa o collector do `ozi-load`.
- Eventos `ozi:validate-broken`/`-ready` com o `detail` do contrato (`value: null`); entram no histórico do
  `OZI.inspect`.
- Manifesto formato 2 embutido no JS.
- CSS: carrega sempre com o validate (`_pluginMap`; o `@oziStyles` segue as dependências). `.ozi-validated` veio do
  `ozi-utilities.css`.
- `oziConf({ modules: { validate: { interactiveValidation } } })`; a chave em `loaddata`/`load` avisa.

As entradas abaixo são da linha 2.x.

---

## [2.2.3] — 2026-11-26 (fix — mensagem pela causa)

### Corrigido
- Campo preenchido e inválido não diz mais "Campo obrigatório". E-mail mal formado (`joao@`) mostra
  `common.email` ("Informe um e-mail válido."); outro valor fora da regra (`minlength`, `maxlength`,
  `min`, `max`) mostra `common.invalid` ("Valor inválido."). Vazio segue com `common.required`.
- `data-ozi-required-message` do app continua vencendo em todos os casos.
- Chaves novas nas 3 línguas (`shared/lang/*.js` e o dicionário embutido do `ozi-lang.js`).
  `aceite-i18n-mensagens.html`; na 2.2.2 caem 2.

---

## [2.2.2] — 2026-11-15 (fix — foco do gate em componente)

### Corrigido
- O gate de envio leva o foco ao primeiro controle focável dentro do componente inválido. Antes
  focava a raiz (um `<div>` sem `tabindex`), e nada acontecia.
- Com o ozi-select 6.5.1, `<div data-ozi-select="team" data-ozi-required="true">` é de fato
  validado. Até a 2.7.1 só `data-ozi-select-required` funcionava.

## [2.2.1] — 2026-10-01 (fix — componente obrigatório sem `id`)

### Corrigido
- **Componente obrigatório sem `name`/`id` não é mais pulado em silêncio.** A raiz de um
  componente (`<div data-ozi-select="team" data-ozi-required="true">`) não tem `name`, e
  `container()` descartava o campo: o select obrigatório vazio passava pelo gate e o form era
  enviado. Agora ele é validado e identificado em `invalidFields` pela chave `data-{adapter}`
  (convenção de todos os adapters). Sem nem isso, `console.warn`.
- A coleta (`data`/`formData`) **não muda**: segue exigindo `name`/`id`, porque o valor do
  componente já vai pelos `hidden` dele (coletar de novo duplicaria a entrada).
- Aceite: `aceite-validate-componente-sem-id.html` (falha na 2.2.0, passa na 2.2.1).

## [2.2.0] — 2026-08-24 (feat — gate de envio + fixes do standalone)

### Adicionado
- **Gate de envio declarativo** — `data-ozi-validate` reaproveitado em `<button
  type="submit">`/`<input type="submit">`. Capturado em fase de **captura** no `document` no
  evento `submit` (cobre clique e Enter); revalida tudo, bloqueia (`preventDefault` +
  `stopImmediatePropagation`) se inválido e foca o 1º campo inválido; deixa passar se válido.
  Sempre ativo, independente de `initInteractive()`/`interactiveValidation`.
- `data-ozi-validate-group` (CSV de ids) — alvo do gate fora do `<form>`; sem ele, cai no
  `<form>` mais próximo; sem nenhum dos dois, loga aviso e não intercepta (fail-open).
- Eventos `ozi:validate-broken`/`ozi:validate-ready` via `OZI.helpers.emit` (contrato v2, R7).
- `container()` passa a honrar `config.container` (seletor CSS) e `config.groupId` (id via
  `document.getElementById`) — documentados no README desde a v1.0.0, nunca lidos pelo código
  (só `$container`/`$elements` funcionavam). **Achado #1** do roadmap
  `ozi-validate-standalone-livewire.md`.
- `pluginConf.validate.interactiveValidation` — alias checado antes de
  `pluginConf.loaddata.interactiveValidation` (mantido como fallback). **Achado #3** do roadmap.

### Decisão de arquitetura — sem plugin de integração Livewire dedicado
O roadmap original previa um novo plugin exposto em `integrations/.../validate-livewire` para
"interceptar o `wire:submit` na ordem certa". Investigação nesta versão (lendo
`vendor/livewire/livewire/dist/livewire.js` real, disponível no bench `ozi-ui-dev-tw`) mostrou
que `wire:submit` é implementado como um `addEventListener('submit', ...)` em **fase de bolha**
direto no `<form>` (via `x-on:submit.prevent` do Alpine, que é o motor de diretivas do
Livewire). Um listener em **fase de captura** no `document` — que é exatamente o que o gate já
precisava para cobrir Enter além de clique — **sempre** roda antes de qualquer listener de
bolha no `<form>`, por ordem de fase do DOM (não por ordem de registro). Logo
`stopImmediatePropagation()` no gate já barra o `wire:submit` quando inválido, **sem** nenhum
código específico de Livewire. O plugin de integração deixou de ser necessário — validado por
página de aceite que reproduz fielmente o padrão real (listener de bolha direto no `<form>`).

### Corrigido (achados do roadmap, não implementados)
- **Achado #2 (CSS do standalone) — não era bug.** O roadmap presumia que `_pluginMap['validate'].css
  = null` deixava o modo standalone sem visual. Na verdade o tema **`default`**
  (`themes/default/overrides.css`) já estiliza `.ozi-invalid`/`.ozi-valid`/`.ozi-feedback` —
  qualquer app que já linka o tema (passo obrigatório, decisão #19) tem o visual básico de
  graça. `modules/ozi-validate/css/ozi-validate.css` é uma casca **opcional** mais rica (ícones
  SVG, dark mode, input-group) — o `css: null` é intencional, documentado em
  `OziCheckCommand.php` ("o css é visual do tema `default`, opt-in via `@oziStyles`"). Nada
  alterado; a divergência era do roadmap contra uma decisão já tomada em outro arquivo.
- **Achado #4 (README/CHANGELOG desalinhados)** — `runAdapters()` documentado mas inexistente
  (removido da doc); `field()` existente mas não documentado (adicionado); `ldValidate`
  documentado como `boolean` mas é `number` (contagem de `invalidFields`) desde a v1.0.0
  (corrigido); versão do README presa em `2.0.0` (código já estava em `2.1.0`).

### Validado
- Página de aceite dedicada: `public/teste-v2/aceite-validate-gate.html` — **15/15** em Edge
  headless (bloqueio por clique, libera quando válido, `data-ozi-validate-group` fora do
  `<form>`, submit implícito sem `submitter`, bloqueio do listener "Livewire" em fase de bolha,
  `container({ container })`/`container({ groupId })`).
- Regressão: `aceite-validate.html` (20/20), `aceite-select*.html`, `aceite-autocomplete.html`,
  `aceite-check-shim.html` — todos PASSARAM sem alteração de resultado.

---

## [2.0.0] — 2026-07-03 (v2 F2 #1 — primeiro componente migrado)

### Alterado
- Motor interno 100% JS puro — zero jQuery (contrato de camadas v2,
  `dev-hard/docs/ozi-ui-v2-contratos.md`). Coleta/estado via `querySelectorAll`,
  `closest`, `classList`; sem `$()`/`.is()`/`.val()`/`.attr()` internos.
- Validação interativa passa a usar delegação nativa em `document`
  (`input`/`change`/`focusout` — `focusout` no lugar de `blur`, que não faz bubble).
- `container()`/`field()`/`applyState()` aceitam Element nativo, jQuery ou
  seletor via `OZI.helpers.toElement`/`toElements` (helpers de transição v1.1.0).
- `invalidFields[].el` substitui `invalidFields[].$el` — nenhum consumidor
  externo lia esse campo além de `.name` (confirmado por grep no plugin inteiro).

### Mantido (sem regressão)
- API pública inalterada: `registerAdapter`, `container`, `applyState`,
  `initInteractive`, `field`, `getAdapters`.
- Compat retroativa `window.oziValidateContainer` com warn.
- Adapters ainda-v1 registrados por `ozi-select`, `ozi-autocomplete`,
  `ozi-editor` e `ozi-audio` (pendentes na F2) continuam funcionando sem
  alteração — recebem o elemento envelopado em jQuery via ponte de transição
  `_wrapLegacy()` (`guard-ok`, documentada no arquivo), removida quando cada
  um desses componentes migrar.
- Validado por página de aceite dedicada:
  `public/teste-v2/aceite-validate.html` (20 checks, PASSOU em Edge headless).

### Nota
- Retirado do `PENDING_V1` do guard `tools/check-camadas.sh` — primeiro
  componente do escopo v2 a zerar a própria pendência.

---

## [1.0.0] — 2025 (v1.0.0 release)

### Adicionado
- `OZI.modules.validate.registerAdapter()` — adapter pattern para componentes OZI
- `OZI.modules.validate.container(config)` — validação por container/groupId
- `OZI.modules.validate.runAdapters(scope?)` — valida só componentes OZI
- `OZI.modules.validate.applyState($el, state)` — estado visual manual
- `OZI.modules.validate.initInteractive()` — validação em tempo real opt-in
- `OZI.modules.validate.getAdapters()` — lista adapters registrados (debug)
- Adapter nativo HTML: input, select, textarea, radio, checkbox, file, email
- Suporte a `data-ozi-required` além de `required` nativo
- Suporte a `data-ozi-required-message` para mensagem customizada
- Classes visual via `OZI.conf.classMap.invalid/valid` — sem hardcode
- Validação interativa opt-in via `[data-ozi-validate]` no container
- Compat retroativa: `window.oziValidateContainer` com warn
- Retorno inclui compat v0.x: `ldValidate`, `zldValidateName`

### Resolve (dívidas técnicas da v0.x)
- Acoplamento a Select2 e CKEditor → adapter pattern (dívida #6)
- Classes `is-invalid`, `was-validated` hardcoded → `OZI.conf.classMap` (dívida #8)
- Delegação global em todos input/select/textarea → opt-in via `[data-ozi-validate]` (dívida #11)
- Bloco duplicado de validação → `_container()` unificado (dívida #9)

### Decisões de design
- Adapters OZI têm prioridade sobre adapter nativo — mais específico primeiro
- Deduplicação por nome no `registerAdapter()` — registrar duas vezes substitui
- `focusOnError` tenta `$el.focus()` com try/catch — safe para elementos não focáveis
- `silent: true` coleta dados sem aplicar classes — útil para validação silenciosa

---

## Versões anteriores

### oziValidateContainer (dentro de oziLoadData v3.9.4)

- Misturado com o transport no mesmo arquivo
- Acoplado a Select2 (`$(el).select2('data')`) e CKEditor (`CKEDITOR.instances`)
- Classes `is-invalid`, `was-validated` hardcoded
- Delegação global em todos input/select/textarea da página (sem opt-out)
- Retorno: `{ formData, data, ldValidate, invalidFields, zldValidateName }`
- Exposto como `window.oziValidateContainer`

### Migração
- `oziValidateContainer(container)` → `OZI.modules.validate.container({ container })`
- `oziValidateContainer({ groupId })` → `OZI.modules.validate.container({ groupId })`
- Retorno mantém `ldValidate` e `zldValidateName` para compat
