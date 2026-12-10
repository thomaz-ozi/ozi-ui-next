# ozi-select.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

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
