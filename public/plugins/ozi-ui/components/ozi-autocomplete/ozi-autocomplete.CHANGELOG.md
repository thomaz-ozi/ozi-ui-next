# ozi-autocomplete.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

## [3.x] — 2026-12-11 · porte, camada 1: estrutura e nomes (#49 A2; #40 B25, B26, B37; #41)

- **`-zld-*` → `-load-*` (A2):** `-url`, `-method`, `-param`, `-min`, `-delay`. Os antigos valem e avisam; com os dois
  no mesmo campo, vale o novo.
- **Obrigatório pelo vocabulário comum** (como o select): `data-ozi-required` e `data-ozi-required-message`.
  `data-ozi-autocomplete-required` e `-required-message` valem e avisam. O adapter do validate ganhou `isRequired` e
  `selector`; o autocomplete não copia mais o `data-ozi-required` no `<input>`.
- **Booleanos pela presença (B25):** `="false"` desliga. Configuração pelo manifesto (valor inválido avisa e usa o
  padrão; padrão do site por `oziConf({ components: { autocomplete: {…} } })`). Saiu o `pluginConf.autocomplete`
  padrão do `ozi-conf` (`autoObserve`, nunca lido).
- **Um log só:** `data-ozi-autocomplete-log` grava init, destroy (com quem chamou) e a busca no histórico do
  `OZI.inspect()`, no lugar do console; `-zld-log` avisa e vale.
- **Avisos pelo core**, uma vez e só em desenvolvimento: JSON de opções inválido, erro de init e **chave repetida**
  (na 2.x o segundo campo com a mesma chave não montava, sem aviso).
- `window.OziAutocomplete` avisa (sai na 4.0) e passa a ser a API inteira (`OZI.components.autocomplete`).
- **Saiu `window.oziAutocompleteInitFetched`** (depreciado na 2.x; autor 11/12): use `OZI.components.autocomplete.init(raiz)`,
  ou nada, porque o `OZI.hooks.afterRender` já monta o conteúdo novo.
- Manifesto formato 2 embutido no JS.

## Linha 2.x

O histórico da 2.x (até a 4.2.1) está no cabeçalho do `js/ozi-autocomplete.js`, em "Changelog (linha 2.x)".
