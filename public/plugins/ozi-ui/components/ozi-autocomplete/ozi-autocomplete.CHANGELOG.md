# ozi-autocomplete.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57).

---

## [3.x] — 2026-12-28 · texto que não está na lista é erro do campo

- **Sem `-free`:** a pessoa digita algo que não é de nenhuma opção e sai: o texto fica, e o campo mostra "Escolha um item da
  lista" (`autocomplete.notInList`, nos três idiomas). Antes, o texto ficava na tela e o valor ia vazio, sem aviso.
- Com `data-ozi-validate` no botão, o envio é barrado, também no campo opcional. Voltar a digitar tira o erro; escolher ou
  apagar resolve.
- Só depois que a pessoa digita: uma página aberta com valor fora da lista segue como antes (aviso no console).
- Busca no servidor: se a resposta chega depois da saída e traz o nome digitado, ele é escolhido e o erro some.
- Aceite `aceite-autocomplete-fora-da-lista.html`.

---

## [3.x] — 2026-12-11 · rodada transversal da B9: instância por elemento (B9, A3)

- **A chave pode repetir na página:** cada `<input>` tem a sua instância, no registro do core
  (`OZI.helpers.registry`, WeakMap por elemento). Antes o 2º da mesma chave não montava e só avisava.
- **API:** `get(el)` = a do elemento; `get('chave')` = a **1ª** da página (senão seletor CSS); `getAll('chave')` =
  todas dessa chave; `getAll()` = todas as montadas. Ordem do documento. **Quebra:** com chave repetida,
  `value('chave')` e as outras chamadas pela chave agem só no 1º.
- **A3 — `unique` por grupo:** os campos do grupo são procurados entre as instâncias montadas, inclusive os de mesma
  chave (antes a mesma chave era a mesma instância e ficava de fora da comparação).
- **Mesmo `<form>`:** a chave repetida monta, mas avisa uma vez (desenvolvimento) e o `OZI.inspect` aponta
  `duplicate-key-form`. Fora de form, ou em forms diferentes, não avisa (autor 11/12).
- **Varredura:** o init destrói antes a instância cujo campo saiu do DOM sem destroy (solta os ouvintes de
  `resize`/`scroll` da window). O destroy de um campo cujo invólucro já saiu da página não lança mais erro.
- O gancho do inspect perde `stale-instance` e `duplicate-key`.
- Aceite `aceite-b9-instancia.html`; `aceite-autocomplete-estrutura` passa a cobrir o comportamento novo.

---

## [3.x] — 2026-12-11 · porte, camada 5: demo e bancadas (fecha o porte)

- Demo do `-hard` reescrita (`ozi-autocomplete.php`, 8 cenários: simples com destaque, o input como campo, busca no
  servidor paginada, cascata remota com `-load-item-name`, cascata local com `setOptions`, `-free`, `unique` e
  obrigatório com o gate; roteiro `tools/demo-autocomplete.mjs`). Saíram as páginas da 2.x (`changelog.md`,
  `ozi-autocomplete01/02.md`); o changeLog da demo é este arquivo e as Informações vêm do manifesto.
- `/tools/autocomplete` nas bancadas com Livewire 4 (roteiro `tools/anel2-autocomplete.mjs`): `wire:model` direto
  (`.live` e deferido), nenhuma ida por tecla, `reset()` do servidor, cascata pela propriedade, `-free`, `unique` +
  obrigatório (gate e regra do servidor), busca remota com o `paginate()` do Laravel e `wire:navigate`.
- **Achado no anel 2 (core):** o `<mark data-ozi-mark>` do destaque dava OZI-W001 no scan do morph do Livewire; o
  atributo entrou nos internos do core. Sem mudança no plugin.

---

## [3.x] — 2026-12-11 · porte, camada 4: interface e acessibilidade (#49 A5, A7, A9; #43 B22, B40; D13)

- **ARIA de combobox (A5):** o `<input>` ganha `role="combobox"`, `aria-autocomplete="list"`, `aria-haspopup`,
  `aria-expanded`, `aria-controls` (a lista, `role="listbox"`), `aria-activedescendant` na opção das setas e
  `aria-required` (lido na hora). **As opções viram `<div role="option">`** com `id` e `aria-selected` (antes
  `<button>`, que entrava no Tab). "Buscando..." e "Nenhuma opção" com `role="status"`. `autocomplete="off"` quando
  o app não definiu. O `destroy()` devolve ao input os atributos que ele tinha.
- **Destaque do termo (A9, autor 11/12):** o trecho do rótulo igual ao digitado vira
  `<mark class="ozi-autocomplete-mark">` (negrito, sem fundo; tokens `--ozi-autocomplete-mark-bg`, `-color`,
  `-weight`), sem acento, por nós de texto (rótulo que parece HTML continua texto). Sempre ligado. Vem do
  `OZI.helpers.highlight` (core), o mesmo do search. O sub-rótulo não é marcado.
- **Abre para cima (A7):** sem espaço embaixo e com mais espaço em cima, `.is-drop-up` no dropdown (regra do select,
  S7); recalculado ao abrir, quando a lista muda e em resize/rolagem.
- **CSS:** medidas pelo `--ozi-rem` (B40); `prefers-reduced-motion` sem transição; 6 partes públicas no manifesto
  (B22, autor): `control`, `dropdown`, `option`, `empty`, `mark`, `feedback`. As outras classes são internas.

---

## [3.x] — 2026-12-11 · porte, camada 3: controle de formulário e Livewire (#49 A1, A4, A10; #29 B5; #41 B34b)

- **`wire:model` direto no `<input data-ozi-autocomplete>` (A1):** o core liga o controle de formulário
  (`OZI.integrations.control`). **`el.value` passa a ser o valor da opção** (`"2"`, não `"Dois"`), e `input`/`change`
  saem com ele quando muda. Para o texto digitado, use o `value` nativo (`HTMLInputElement.prototype`) ou o rótulo da
  opção (`OZI.components.autocomplete.item(k).label`). Valor gravado no input antes de montar (Alpine/Livewire) vale.
- **A digitação não chega a quem ouve no campo** (autor 11/12): os `input`/`change` nativos de cada tecla são segurados;
  o `wire:model` não recebe `null` a cada tecla. Apagar parte do rótulo de uma escolha tira a escolha **com aviso**
  (`ozi:change` + `input` com `null`; antes era calado).
- **`data-ozi-autocomplete-free` (A10):** sem opção que case, o texto é o valor (o `wire:model` recebe o texto), a
  digitação se comporta como um campo de texto comum e o campo não é limpo ao sair. Com opção escolhida, vale a dela.
- **`unique` pelo validate (A4, autor 11/12):** o valor repetido fica, o campo fica inválido com a mensagem no feedback
  (`aria-invalid` + `aria-describedby`) e o gate do validate barra o envio até corrigir; mudar o outro campo do grupo
  tira o erro. **Saíram o toast próprio e o evento `ozi:unique-invalid`.**
- `ozi:change` só quando o valor muda; `clear()` da API sai com `source: 'api'`.
- **Saiu a ficha `integrations/plugins/ozi-autocomplete.plugin.js`** (chave `autocomplete-plugin`, avisa no
  `@oziScripts`). Os modos A/B da 2.x (`data-ozi-livewire-model`, `-text-model`, `-value`, `-options-event`…) avisam;
  a lista pelo Livewire é `data-ozi-livewire-options="propriedade"`; `data-ozi-livewire-call` continua.
- Depois do `destroy()`, o `<input>` volta a ser um campo de texto comum (`el.value` = texto).

## [3.x] — 2026-12-11 · porte, camada 2: busca pelo ozi-suggest (#49 A6; #48 S3, S6, S16, S17)

- **A busca remota vai pelo `ozi-suggest`/`ozi-load`** (S17): saem o `fetch`, o CSRF e as `actions` próprios. CSRF só
  para a mesma origem, timeout, `X-OZI-Load`, `actions` da resposta e os `ozi:load-*` saindo do `<input>`. Erro do
  servidor deixa a lista como estava.
- **O servidor manda:** o resultado do termo aparece como veio, sem o filtro de texto local (quem foi achado pelo CPF
  aparece). Durante o debounce de um termo novo, a lista na tela continua filtrada como antes.
- **Páginas (S6/A6):** rolar até o fim da lista traz a próxima ("Carregando mais...", chave `autocomplete.loadingMore`);
  página curta pede a seguinte sozinha. Resposta `{ options, hasMore }`, `->paginate()`/`->simplePaginate()` ou API
  Resource paginado. Atributos novos, com os nomes do select: `data-ozi-autocomplete-load-page-param` (padrão `page`) e
  `data-ozi-autocomplete-load-cache` (ligado; `="false"` desliga o cache por termo, S16).
- **`data-ozi-autocomplete-load-item-name`** (novo, como o do select): `name` de um campo do form (outro autocomplete ou
  select também serve) ou `chave:valor` fixo, enviados com o termo; trocar o valor faz outra busca.
- **`setOptions()` (S3, autor 11/12, igual ao select):** a escolha que continua na lista nova fica (com o rótulo novo); a
  que saiu é limpa, com `ozi:change` `source: 'api'`. Esvazia o cache da busca. Na 2.x limpava sempre, sem evento.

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
