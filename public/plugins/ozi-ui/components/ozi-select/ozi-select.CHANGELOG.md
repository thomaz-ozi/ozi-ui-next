# ozi-select.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

## [3.x] — 2026-12-26 · dentro da moldura (B13)
- O `data-ozi-error` mostra o texto do servidor, no lugar do obrigatório.
- A lista na moldura (`data-ozi-field`) é só lida; cada select procura a da sua moldura antes da página.
- O `aria-describedby` da raiz (a dica) vai para o controle.
- Obrigatório que fica vazio pela API (servidor, cascata, `enable()`) não é acusado: o erro aparece ao mexer ou enviar.

## [3.x] — 2026-12-11 · rodada transversal da B9: instância por elemento

- **A chave pode repetir na página:** cada elemento tem a sua instância, no registro do core
  (`OZI.helpers.registry`, WeakMap por elemento). Antes o 2º select da mesma chave não montava e só avisava ([OZI-14]).
- **API:** `get(el)` = a do elemento; `get('chave')` = a **1ª** da página (senão seletor CSS, como antes);
  `getAll('chave')` = todas dessa chave; `getAll()` = todas as montadas. Ordem do documento. **Quebra:** com chave
  repetida, `value('chave')` e as outras chamadas pela chave agem só no 1º.
- **Mesmo `<form>`:** a chave repetida monta, mas avisa uma vez (desenvolvimento) e o `OZI.inspect` aponta
  `duplicate-key-form`. Fora de form, ou em forms diferentes, não avisa (autor 11/12).
- **Varredura:** o init destrói antes a instância cujo elemento saiu do DOM sem destroy (re-render, `wire:navigate`),
  o que solta o ouvinte de clique do document.
- **Script de opções:** `setOptions` num select não reescreve o `<script>` que outro da mesma chave também usa (cria
  o próprio ao lado), e a leitura pula o script que outro select criou para si.
- **Rodapé `<template>`:** o 1º da chave move o conteúdo (como antes); os outros copiam o rodapé do 1º.
- O gancho do inspect perde `stale-instance` e `duplicate-key`.
- Aceite `aceite-b9-instancia.html` (com o autocomplete); `aceite-select-check`, `aceite-select-estrutura` e
  `aceite-inspect` passam a cobrir o comportamento novo.

---

## [3.x] — 2026-12-10 · porte, camada 5: demo e bancadas

- Demo do `-hard` (`ozi-select.php`, 12 cenários; roteiro `tools/demo-select.mjs`) e `/tools/select` nas bancadas com
  Livewire 4 (roteiro `tools/anel2-select.mjs`): `wire:model` direto (`.live` e deferido), `reset()` do servidor,
  cascata pela propriedade, rodapé (slot com `wire:click` e `data-ozi-load-url`, e o `-footer-call`), busca remota com o
  `paginate()` do Laravel e validação. Sem mudança no plugin.

## [3.x] — 2026-12-10 · porte, camada 4: interface e acessibilidade (#48 S7, S9, S10, S12, S15; #43 B22, B23, B40; D13)

- **Medidas pelo `--ozi-rem`** (B40): `calc(N * var(--ozi-rem))`; o token mora nos `tokens.css` dos temas (`1rem`).
  App com `html { font-size: 10px }` ajusta com `:root { --ozi-rem: 16px }`.
- **Tokens dos temas passam a valer** (B23): `--ozi-select-border`, `-border-focus`, `-padding`, `-dropdown-shadow`,
  `-option-selected-bg/-color`, `-option-hover-bg`, `-tag-color` (antes o select lia outros nomes). Os 8 usados sem
  definição estão nos temas. Tokens de tamanho novos: `--ozi-select-font-size`, `-control-padding`, `-option-padding`,
  `-dropdown-border`, `-tag-font-size`.
- **Abre para cima** quando falta espaço embaixo (S7). **`Backspace`** tira a última etiqueta (S9). **Rodapé com
  vários botões** lado a lado (S12).
- **`data-ozi-select-template="#tpl"`** (S15): linha da lista pelo `<template>` do app, com os dados só como texto
  (`data-field`) e atributos seguros (`data-field-attr`). O valor escolhido no controle não muda (autor 10/12).
- **Acessibilidade:** múltiplo anunciado, mensagem de erro como descrição, obrigatório, nome pelo `<label for>` ou
  `aria-label`, grupos nomeados, "nenhuma opção" anunciada; `prefers-reduced-motion` sem transição.
- **Partes públicas** (B22, autor 10/12): root, control, dropdown, search, option, tag, footer, feedback. O resto é
  interno. A regra morta `.ozi-select-option--disabled` saiu dos temas.

## [3.x] — 2026-12-10 · porte, camada 3: controle de formulário e Livewire (#48 S2; #29 B5, B6, B7; #41 B34b)

- **A raiz é um campo (S2/B5):** `el.value` lê e escreve o valor (simples: texto ou `null`; múltiplo: lista), e a
  escolha do usuário dispara `input` e `change` na própria raiz, com o valor no `detail`. Por isso o `wire:model` vai
  direto no `<div data-ozi-select>` (Livewire 3 e 4), e o `x-model` do Alpine e o JS puro também servem. Vem do core
  (`OZI.integrations.control`), genérico pelo manifesto; valor gravado antes de montar vira o inicial.
- **Lista pelo Livewire:** `data-ozi-livewire-options="propriedade"`; a cada lista nova, o valor do `wire:model` é
  aplicado de novo (o que saiu da lista é limpo), nas duas ordens em que o servidor manda valor e lista.
- **Saiu a ficha `ozi-select.plugin.js`** (`select-plugin` avisa no `@oziScripts`, W002). Os modos A/B da 2.x
  (`data-ozi-livewire-model`, `-native`, `-value`, `-options-event`, `-text-model`, `-defer`) não valem mais no
  select e avisam; o modo C (`data-ozi-livewire-call`) e o `data-ozi-select-footer-call` ficam.
- As ações `set-value`/`set-options` da resposta do servidor agem direto no select, também sem Livewire.

## [3.x] — 2026-12-10 · porte, camada 2: busca pelo ozi-suggest (#48 S3, S6, S16, S17)

- **Busca remota pelo `ozi-suggest`** (sobre o `ozi-load`): saem o `fetch`, o CSRF e as `actions` próprios. Os
  `ozi:load-*` saem da raiz do select; erro do servidor deixa a lista como estava.
- **O servidor manda** (autor 10/12): o resultado do termo aparece como veio, sem o filtro de texto local (achado pelo
  CPF aparece). No debounce de um termo novo, a lista da tela continua filtrada.
- **Páginas (S6):** rolar até o fim traz a próxima, com "Carregando mais..." (`select.loadingMore`); página curta
  pede a seguinte sozinha. `data-ozi-select-load-page-param` (padrão `page`) e `data-ozi-select-load-cache`
  (`="false"` desliga), autor 10/12.
- **`data-ozi-select-load-item-name` passa a funcionar** (autor 10/12; na 2.x era lido e não fazia nada): `name` de
  campo do form (outro select também) ou `chave:valor`, enviados com o termo; trocar o valor faz outra busca.
- **Trocar a lista (S3):** `setOptions` tira da seleção o que saiu da lista nova e emite `ozi:change` com
  `source: 'api'` quando o valor mudou (autor 10/12); o que continua fica escolhido com o objeto novo. Esvazia o cache
  da busca (S16). O resultado de uma busca continua sem mexer na seleção.

## [3.x] — 2026-12-10 · porte, camada 1: estrutura e nomes (#48 S1, S4, S5; #40 B25, B26, B37; #41)

- **Envio padrão só com o valor (S4):** sem `submit-mode`, vai só `cliente`. Na 2.x o padrão era `value-label`
  (`cliente`, `cliente_label`, `cliente_subLabel`…), que continua com `data-ozi-select-submit-mode="value-label"`.
- **O modo `legacy` saiu**, com o `data-ozi-select-submit-fields` (`cliente[0][id]`). O W001 diz que saiu, e
  `submit-mode="legacy"` avisa como valor inválido e envia só o valor (autor 10/12).
- **`-zld-*` → `-load-*` (S5):** `-url`, `-method`, `-param`, `-item-name`, `-min`, `-delay`. Os antigos valem e avisam.
- **Obrigatório pelo vocabulário comum** (autor 10/12): `data-ozi-required` e `data-ozi-required-message`.
  `data-ozi-select-required` e `-required-message` valem e avisam. O adapter do validate ganhou `isRequired` e
  `selector`; o select não copia mais o `data-ozi-required` na raiz.
- **Booleanos pela presença (B25):** `="false"` desliga. Configuração pelo manifesto (valor inválido avisa e usa o
  padrão; padrão do site por `oziConf({ components: { select: {…} } })`). `pluginConf.select.imageDimension` avisa e vale.
- **Busca sem `name` (S1):** o texto digitado não vai mais no envio.
- **Um log só** (autor 10/12): `data-ozi-select-log` grava init, destroy (com quem chamou) e a busca no histórico do
  `OZI.inspect()`; `-zld-log` avisa e vale.
- `window.OziSelect` avisa (sai na 4.0); `observe()` avisa e não faz nada (sem MutationObserver próprio).
- Manifesto formato 2 embutido no JS.

## Linha 2.x

O histórico da 2.x (até a 6.7.1) está no cabeçalho do `js/ozi-select.js`, em "Changelog (linha 2.x)".
