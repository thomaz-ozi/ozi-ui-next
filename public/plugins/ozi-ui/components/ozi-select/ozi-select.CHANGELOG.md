# ozi-select.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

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
