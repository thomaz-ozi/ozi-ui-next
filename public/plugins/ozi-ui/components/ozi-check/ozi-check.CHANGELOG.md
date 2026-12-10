# ozi-check.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

## [3.x] — 2026-12-10 · porte, camada 3: demo e bancadas

- **Erro do servidor no container:** `data-ozi-error="{{ $message }}"` no container do grupo (`@error` do Blade)
  mostra a mensagem do servidor (antes, a do próprio check) até a pessoa mexer num item do grupo.
- Demo do `-hard` (`ozi-check.php`, 5 cenários) e `/tools/check` nas bancadas (Livewire + regras do Laravel).

## [3.x] — 2026-12-09 · porte, camada 2: comportamento (#47 C1, C2, C3, C5, C6, C7, C8)

- **`detail.value` = lista dos `value` marcados e habilitados** do grupo (o que o formulário envia; grupo desligado
  pelo switch = `[]`). `checked`, `enabled` e `level` continuam.
- **O `ozi:change` sai do elemento que mudou**, um por clique (pela API, do `-group`, senão do 1º item).
- **Livewire:** `wire:model` nos próprios itens; todo checkbox que o check muda por JS recebe `input` e `change`.
- **Escopo:** `[data-ozi-check-scope]` → `<form>` → página. O mesmo nome de grupo em dois forms não se mistura.
- **Vários níveis:** o mesmo checkbox pode ser `-group` de um nível e `-item` do de cima.
- **`data-ozi-check-min` / `-max`** no container dos itens, com o `ozi-validate` (mensagem `-min-message` →
  `data-ozi-required-message` → `common.checkMin`). No máximo, os livres ficam desabilitados
  (`data-ozi-check-limited`); o "marcar todos" preenche até o limite e, cheio, desmarca todos.
- Sem switch, o check não mexe mais no `disabled` dos itens (o `refresh` reabilitava o que o app tinha desabilitado).

## [3.x] — 2026-12-09 · porte, camada 1: estrutura (#47 C4, C9, C10; #40 B37)

- **O evento é o `ozi:change`**; o `ozi:check-change` saiu (o `ozi:check --lint` aponta o nome antigo).
- `detail.group` saiu (o grupo é o `name`).
- Lista com vírgula só no `-switch`; em `-group`/`-item` avisa e o elemento fica fora dos grupos.
- `window.OziCheck` avisa (sai na 4.0); saíram o `window.oziCheckInitFetched` e a ficha `ozi-check.plugin.js`.
- Manifesto formato 2 embutido no JS.

---

# Linha 2.x

## v3.1.0 — 2026-11-30 · gancho do `OZI.inspect` (N8, pacote 2.13.0)

- `inspect(el)`, gancho do `OZI.inspect` (N8): papel, marcado/indeterminado/desabilitado e cada grupo (habilitado, itens, marcados).

## v3.0.1 — 2026-11-27 · achados do manifesto, sem mudar a API (pacote 2.11.4)

- Nome de grupo com aspas não derruba mais a sincronização da página (`CSS.escape`).
- `refresh()` com o switch desligado preserva o estado do `group`.
- A API pública emite `source: 'api'` (clique continua `'user'`); `detail.group` volta ao
  `ozi:check-change`.
- Manifesto novo: `ozi-check.manifest.json`; o W001 avisa `data-ozi-check-all`/`-enabled` (removidos na
  2.2.0) com o nome certo.
- A ficha Livewire (`ozi-check.plugin.js`) não sincroniza: use `wire:model` nos checkboxes (correção na v3).
- Histórico completo: `ozi-ui-docs/v2/referencia/components/ozi-check/changelog.md`.

## v3.0.0 — 2026-07-04 (v2 F2 #6 — migrado para JS puro)

- **[V2-F2]** Motor 100% JS puro (contrato `dev-hard/docs/ozi-ui-v2-contratos.md`) —
  zero jQuery. Coleta via `querySelectorAll`; estado via propriedades nativas
  (`checked`/`indeterminate`/`disabled`) e `classList`; delegação de `change`
  nativa em `document` (3 listeners independentes — switch/group/item — via
  `closest()`, mesma estrutura da v1).
- **[V2-F2]** Fim do dual-dispatch: `_emit()` usa somente `OZI.helpers.emit()`.
  A chave `source` do payload original (indicava o nível: `'switch'|'group'|
  'item'`) foi renomeada para `level` — evita colisão com o `source` do
  contrato (`'user'|'api'`). Demais chaves do payload preservadas no `detail`.
- **[V2-F2]** Removido do componente o listener do evento jQuery customizado
  `'oziCheck:initFetched'` (não é `CustomEvent` nativo — só pode ser escutado
  com jQuery, que não pode existir fora de `integrations/`). Disponível como
  shim opcional: `integrations/adapters/ozi-check-v1-events.shim.js`, para
  hosts que ainda disparam esse evento via jQuery. O alias por chamada direta
  `window.oziCheckInitFetched(root)` continua funcionando sem jQuery.
- **[MAINT]** API pública inalterada: `OZI.components.check.{init,refresh,
  getGroups,getGroupElements,isGroupEnabled,setGroupEnabledState,setAllItems,
  syncGroup,syncAllGroups}`; `window.OziCheck` mantido.
- Validado por 2 páginas de aceite dedicadas: `public/teste-v2/aceite-check.html`
  (17 checks: hierarquia switch/group/item, tristate, CSV multi-grupo, guard
  de grupo desabilitado, contrato de eventos) e `public/teste-v2/aceite-check-shim.html`
  (3 checks: compat do evento jQuery legado). Ambas PASSARAM de primeira em
  Edge headless.
- Retirado do `PENDING_V1` do guard `check-camadas.sh` (11 → 10 arquivos).

## ozi-check.plugin.js — 2026-06-13

- **[FIX-CONF]** Entrada `'check-plugin'` adicionada ao `_pluginMap` e `_allPlugins` em `ozi-conf.js` (v2.0.3) — o arquivo não era carregado pelo loader antes desta correção.
- **Nota:** `ozi-check.plugin.js` **não precisou** do fallback `|| window.OziCheck` — diferente dos outros plugins, `OZI.components.check` é atribuído em escopo de módulo (sincronamente) em `ozi-check.js`, não dentro de `$(fn)`, portanto está disponível quando `OZI.ready()` dispara.

## v2.2.0 — 2026-06-01

- **[BREAKING]** `data-ozi-check-enabled` renomeado para `data-ozi-check-switch`.
- **[BREAKING]** `data-ozi-check-all` renomeado para `data-ozi-check-group`.
- `data-ozi-check-item` permanece inalterado.
- **[ADD]** `data-ozi-check-switch` aceita lista CSV de grupos (`"nordeste,norte"`).
- **[ADD]** Switch com CSV controla múltiplos grupos simultaneamente.
- **[ADD]** `getGroups()` expande CSV — grupos individuais corretamente coletados.
- **[ADD]** `getGroupElements()` encontra switch multi-grupo via filter.
- **[ADD]** `_bindSwitch()` itera cada grupo do CSV ao mudar estado.

## v2.1.0

- **[BREAKING]** Switch não altera mais o estado de marcação (checked/unchecked dos items).
- Switch controla apenas interatividade (disabled/enabled visual).
- Preserva checked/indeterminate ao desabilitar e reabilitar grupo.
- `syncGroup` sempre reflete estado real dos items, independente do enabled.

## v2.0.0

- **[FIX]** Loop recursivo `syncGroup → setGroupEnabledState` corrigido (v0.x).
- **[FIX]** `syncAllGroups` chamava `syncGroup` duas vezes quando enabled (v0.x).
- **[FIX]** Scope mantido nos métodos de leitura/sync.
- **[FIX]** Binds sempre delegados no document.
- **[ADD]** Classe CSS `.ozi-check-disabled` aplicada nos elementos desabilitados.
- **[ADD]** `ozi:check-change` disparado em todos os pontos de mudança de estado.
- **[ADD]** Hook `OZI.hooks.afterRender` registrado como `'component:check'`.
- **[MANT]** Compatibilidade `oziCheckInitFetched` + `zldConf.zldHooks.afterRender`.

## v1.0.1 e anteriores

- Implementação inicial de checkboxes hierárquicos.
- Tristate no group.
- Singleton puro sem estado interno.
