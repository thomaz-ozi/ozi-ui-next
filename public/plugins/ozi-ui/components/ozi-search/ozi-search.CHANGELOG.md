# ozi-search.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

## [3.x] — 2026-12-11 · destaque pelo helper comum do core (#49 A9)

- O destaque passa a ser o `OZI.helpers.highlight` (core), o mesmo do autocomplete: o TreeWalker e o mapa sem acento
  saíram do search. **A marca vira `<mark data-ozi-mark class="ozi-search-highlight">`** (antes
  `<span __oziSearchMark>`, autor 11/12); a classe é a mesma e o CSS zera o amarelo do `<mark>` sem peso de seletor,
  então nada muda na tela, inclusive com classe própria sem fundo. Texto dentro de um `<mark>` do app não é marcado.

---

## [3.x] — 2026-12-10 · porte, camada 3: demo e bancadas

- **Correção (achado do anel 2):** depois do morph do Livewire (ou do HTML novo do `ozi-load`) a lista voltava inteira,
  sem o filtro nem o destaque. Agora o `afterRender` filtra de novo todo campo com termo digitado.
- Demo do `-hard` (`ozi-search.php`, 7 cenários) e `/tools/search` nas bancadas (Livewire).

## [3.x] — 2026-12-09 · porte, camada 2: comportamento (#47 S-a, S-c, S-d, S-e, S-f)

- **Com `-words`, todas as palavras (E)**, em qualquer ordem; `data-ozi-search-match="any"` volta ao OU da 2.x.
- **Sem acento e sem caixa:** `sao` acha "São Paulo"; o destaque marca o texto original.
- **`data-ozi-search-container`** (seletor) limita itens, grupos e `setItems()`; que não existe avisa e a busca fica
  sem efeito.
- **`data-ozi-search-status="nome"`** no elemento da mensagem: "Digite ao menos {min} caracteres." e "Nenhum
  resultado.", com `role="status"` e `aria-live="polite"`.
- **`setItems()` com colunas** (array ou `{ cols }`, `-row-class`, `-col-class`); seletor que não é classe simples avisa.

## [3.x] — 2026-12-09 · porte, camada 1: estrutura (#47 S-b; #40 B25, B37)

- `-words` e `-no-filter` ligam pela presença; `data-ozi-search-multi` saiu (o W001 sugere `-words`).
- `-min` e `-pagination` pela configuração resolvida do core (valor inválido avisa e usa o padrão).
- `ozi:search-filtered` sem o `detail.query` (o termo é o `value`).
- `window.OziSearch` avisa (sai na 4.0); a API não aceita mais objeto jQuery.
- Manifesto formato 2 embutido no JS.

---

# Linha 2.x

## v4.1.0 — 2026-11-30 · gancho do `OZI.inspect` (N8, pacote 2.13.0)

- `inspect(el)`, gancho do `OZI.inspect` (N8): busca, itens, visíveis, paginação; `no-items`.

## v4.0.1 — 2026-11-27 (pacote 2.11.5) · [SEGURANÇA] achados do manifesto, sem mudar a API

Achados ao escrever o `ozi-search.manifest.json`, provados no navegador. Aceite novo
`aceite-search-correcoes.html`: 11 quedas contra a 4.0.0.

- **[SECURITY] Highlight lia o texto do item como HTML.** O termo destacado era montado em string e
  posto por `innerHTML`: um item com texto escapado (`{{ $nome }}` no Blade) contendo
  `<img src=x onerror=...>` virava elemento e executava o script ao destacar. Também a classe do
  `data-ozi-search-highlight` entrava crua no HTML (aspas abriam atributo). Agora nós de texto +
  `<span>` com `textContent` e `className`. Afeta quem usa `data-ozi-search-highlight` sobre texto que
  veio do usuário.
- **[FIX] O item era recriado a cada tecla, mesmo sem highlight.** A limpeza regravava o `innerHTML`
  guardado na 1ª busca: checkbox desmarcava, texto digitado num input sumia, listener de botão morria.
  Agora desembrulha só as marcas do highlight.
- **[FIX] Conteúdo trocado depois da 1ª busca voltava ao antigo** (mesma causa: o HTML guardado era o
  da 1ª busca; Livewire atualiza o item, a próxima tecla desfazia).
- **[FIX] `setItems()` depois de uma lista vazia não preenchia mais** (sem item, não achava o
  container). O container fica lembrado por input.
- **[LANG]** Saem `search.minCharsMessage` e `search.noResultsMessage` dos 3 dicionários e do
  `lang-template.js`: nenhuma tela os mostrava (o `build-manifest` acusa chave não lida). O modelo de
  tradução ganha as 4 chaves reais (`pagination`, `prev`, `next`, `page`).
- **Doc:** a busca por palavras é **OU** (`rio sul` mostra Rio de Janeiro); a doc dizia "cada termo
  filtrado separadamente". Fica assim na 2.x; E vira proposta S-a da v3.

## v4.0.0 — 2026-07-04 · [V2-F2] Migração para JS puro

Migração dirigida da v2 (jQuery → JS puro), branch `v2` do dev-hard. Ver
`docs/ozi-ui-v2-contratos.md`. Aceite: `public/teste-v2/aceite-search.html` (29/29).

### ozi-search.js

- **[BREAKING-INTERNO]** Zero jQuery (contrato de camadas v2 §2). Delegação de
  `input` nativa no `document` (`e.target.closest('[data-ozi-search]')`).
  TreeWalker, regex e resolução de seletor já eram nativos.
- **[CHANGE]** Estado por-elemento migrado de `$.data()` para `WeakMap`/`WeakSet`
  (HTML/visibilidade original por item; estado de paginação e flag "ready" por
  input). Benefício: itens removidos pelo `setItems()` são coletados sem deixar
  estado órfão.
- **[CHANGE]** `:visible` → `_isVisible()` (offsetWidth/Height/getClientRects,
  mesma heurística do `ozi-select`/`ozi-toggle`). `$.contains` → `Node.contains`;
  `$group.toggle()`/`$item.show()`/`.hide()` → manipulação de `style.display`
  respeitando o display inline original memorizado.
- **[BREAKING]** Fim do dual-dispatch: `ozi:search-filtered` emitido **somente**
  como `CustomEvent` via `OZI.helpers.emit()` (payload em `detail`). **Sem shim** —
  o evento não é consumido no Central RH (inventário F0). Consumidores devem migrar
  de `$(el).on('ozi:search-filtered', (e, payload) => …)` para
  `el.addEventListener('ozi:search-filtered', e => e.detail)`.
- **[CHANGE]** Payload adere ao contrato v2:
  `{ component: 'ozi-search', name, value: query, query, matched, total, source }`.
  `source: 'user'` na digitação; `'api'` via `trigger`/`reset`/`setItems`.
- **[FIX]** Bug latente da v1: um grupo (`data-ozi-search-group`) ocultado numa
  busca **não reaparecia** ao ampliar/alterar o termo. `_updateGroups` media a
  visibilidade do item por `:visible`, que é `false` quando o ancestral (o próprio
  grupo) ainda está em `display:none` — chicken-egg. Agora decide pelo
  `style.display` do próprio item.
- **[ADD]** i18n das aria-labels do nav de paginação (antes PT hardcoded) via
  `_t()` com fallback PT — chaves `search.pagination`/`prev`/`next`/`page`.
- **[NOTA]** Atributos booleanos de opt-in (`data-ozi-search-words`,
  `-multi`, `-no-filter`) exigem **valor explícito** (`="true"`) — a forma
  "só presença" (`data-ozi-search-words` sem valor) avalia como `false`
  (comportamento idêntico à v1, `_isTrue('')` === false).
- **[SAME]** API pública inalterada: `init`, `trigger`, `reset`, `goToPage`,
  `getState`, `setItems`. `window.OziSearch` mantido.

## v3.1.0 — 2026-06-14

### ozi-search.js

- **[ADD]** `setItems(selectorOrEl, items)` adicionado à API pública `searchAPI`:
  - Recebe um input (`#id`, seletor CSS, ou elemento DOM) e um array de items.
  - Remove todos os elementos DOM existentes com a classe resolvida do `data-ozi-search`.
  - Recria os elementos no mesmo container pai, com a mesma classe.
  - Itens podem ser `string` ou objetos `{ label, text }` — prioridade: `label > text > String(item)`.
  - Reseta o estado de paginação (`removeData('__oziSearchPaginationReady')`) e reinicia a paginação no novo conjunto.
  - Dispara `searchAPI.trigger()` com o valor atual do input para reaplicar o filtro/highlight imediatamente.
  - **Uso:** necessário para integração Livewire (e qualquer cenário de substituição dinâmica do conjunto de itens).

### ozi-search.plugin.js

- **[ADD]** `setOptions(el, items)` adicionado ao plugin registrado em `OZI.integrations`:
  - Delega para `search.setItems(el, items)`.
  - Chamado pelo `ozi-livewire.adapter.js` quando o evento de `data-ozi-livewire-options-event` é disparado.

---

## ozi-search.plugin.js — 2026-06-13

- **[FIX-PLUGIN-FALLBACK]** Adicionado fallback `|| window.OziSearch` na resolução da API do componente.
  - **Causa raiz:** `OZI.components.search` é setado dentro de `$(fn)` (async jQuery 3.x) e não está disponível quando `OZI.ready()` dispara no registration do plugin.
  - **Fix:** `window.OziSearch` é atribuído sincronamente no módulo de `ozi-search.js` e serve como fallback garantido.
- **[FIX-CONF]** Entrada `'search-plugin'` adicionada ao `_pluginMap` e `_allPlugins` em `ozi-conf.js` (v2.0.3).

## v3.0.1 — 2026-05-27

- **[ADD]** Boot via `$(function(){})` — init no DOMContentLoaded.
- **[ADD]** Namespace defensivo `OZI.components.search`.
- **[ADD]** Hook `OZI.hooks.afterRender` registrado como `'component:search'` para paginação em conteúdo dinâmico.
- **[ADD]** Bridge `zldConf.zldHooks.afterRender` mantido para compat com `oziLoadData`.
- **[ADD]** `window.OziSearch` exposto para compat v0.x.
- **[ADD]** API pública: `trigger()`, `reset()`, `goToPage()`, `getState()`.

## v3.0.0 (baseado em v2.0.0 original)

- Lógica preservada do `oziSearch v2.0.0`:
  - **TreeWalker** para highlight robusto (sem quebrar eventos DOM).
  - `_resolveElements` — resolve seletor como classe automaticamente.
  - Paginação com reticências (`_buildPageWindows`).
  - Visibilidade original preservada por `$.data()`.
- Migração para ecossistema OZI-UI v1.0.0.

## v2.0.0 (legado)

- Refatoração completa: TreeWalker em vez de substituição de HTML direto.
- Paginação com window de páginas.
- Preservação de visibilidade original via `$.data`.
- `_resolveElements` com fallback para nome de classe.

## v1.x e anteriores

- Filtro simples por `$el.text()` e `$el.toggle()`.
- Highlight via `.html(text.replace(...))` — quebrava event handlers.
- Sem paginação, sem grupos, sem modo no-filter.
