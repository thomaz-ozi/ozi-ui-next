# ozi-editor.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.11.1) fica no cabeçalho do `ozi-editor.js` e na documentação da 2.x.

---

## [3.x] — 2026-12-12 · porte, camada 2: motor e API (#52 E5/E6; autor 12/12)

- **E5, motor de comandos trocável:** toda formatação (toolbar, colar, atalhos, `insert`) passa pelo motor; o fonte só
  chama `document.execCommand`/`queryCommandState` dentro do motor nativo. `OZI.components.editor.registerCommandEngine({ exec(cmd, value, ctx), state(cmd, ctx) })`
  vale para **todos** os editores e pode ser **parcial**: devolver `undefined` cai no nativo (troca por partes, ex.:
  Selection/Range). `ctx = { editor, content }`. Motor que lança avisa (`[OZI:editor]`) e cai no nativo; `null` volta ao
  nativo; argumento inválido avisa e não troca. Devolve o motor anterior. A 3.0 segue no nativo.
- **E6, `insert(ref, html)`:** insere onde está o cursor; **sem cursor, no fim** do conteúdo; **com seleção, depois
  dela** (não apaga o que o usuário selecionou). Passa pelo sanitizador do editor, entra no desfazer nativo, emite
  `ozi:change` com `source: 'api'` e devolve o foco a quem chamou (ex.: um botão fora do editor). No modo código entra
  como texto no cursor do código, já convertido para o formato do campo. `false` sem instância, desabilitado ou com
  HTML vazio depois de limpo.
- **E6, `getSelection(ref)`:** `{ text, html, collapsed }` da seleção no editor (o `html` sai pelo sanitizador), ou da
  última guardada quando o foco saiu (o editor passa a guardá-la também no `focusout`); `null` sem instância ou sem
  seleção. No modo código, o trecho selecionado do código.
- Manifesto: `insert`, `getSelection` e `registerCommandEngine` na `api` (14 entradas).

## [3.x] — 2026-12-12 · porte, camada 1: estrutura e nomes (#52 E1/E2/E3; #40 B25/B26/B37; #41; #29 B5; autor 12/12)

- **Manifesto formato 2** embutido no JS (`api`, `slots`, `value: "string"`, eventos com tipos). A configuração vem do
  core: atributo → `oziConf({ components: { editor } })` → padrão do manifesto. Valor inválido avisa pelo core (o
  `data-ozi-editor-sanitize` desconhecido também, e cai em `default`).
- **Configuração do site** em `oziConf({ components: { editor: { … } } })`, que é o `pluginConf.editor`: `theme`, `tools`,
  `uicolor` e os temas próprios em `themes: { html: {…}, md: {…} }`. `defaultTheme`/`defaultTools` da 2.x seguem
  valendo e avisam (nome antigo). O `OZI.conf.components.editor` que a 2.x lia não existe no 3.x (o `oziConf` manda
  tudo ao `pluginConf`), então temas próprios e tema padrão não chegavam ao editor desde o corte. O padrão do
  `uicolor` saiu do `ozi-conf` e mora no manifesto; o tratamento do padrão antigo do `ozi-conf` ≤ 3.2.0 saiu.
- **E2 (B25), presença liga:** `data-ozi-editor-counter`, `-disabled`, `-required` e `-log` sem valor ligam; `="false"`
  desliga. Na 2.x, escritos vazios eram ignorados.
- **E3 (B9), instância por elemento:** pelo registro do core, com a chave em `-html` ou `-md` (o `OZI.helpers.registry`
  passou a aceitar uma lista de atributos). A chave repetida monta em todos (na 2.x o 2º não montava); no mesmo
  `<form>` avisa e o `OZI.inspect` aponta `duplicate-key-form`. O init varre quem saiu do DOM sem destroy (saíram
  `stale-instance` e `duplicate-key` do inspect). `get('chave')` = a 1ª da página, `getAll('chave')` = todas.
- **E1 (B5), o `<textarea>` é o campo:** pelo controle de formulário do core, `el.value` lê e troca o conteúdo (trocar
  passa pelo sanitizador e emite `ozi:change` com `source: 'api'`), e cada mudança do usuário sai como `input`/`change`
  no textarea. O `wire:model` vai direto nele. **Saiu a ficha** `integrations/plugins/ozi-editor.plugin.js`
  (`editor-plugin` some do `ozi-conf` e vai para os nomes removidos do `@oziScripts`; o grupo `livewire` carrega o
  editor). Depois de carregar conteúdo (init, `value()`, sair do modo código), o campo passa a ter o que o editor
  mostra, já limpo; na 2.x o textarea ficava com o HTML cru até a primeira tecla.
- **Obrigatório:** `data-ozi-editor-required` ou o genérico `data-ozi-required` (vazio liga, `"false"` desliga); o
  adapter do validate responde `isRequired` (B26) e o editor não espelha mais `data-ozi-required="true"` no textarea.
  O adapter recebe sempre o Element (sem `nativeElement`).
- **Eventos:** `ozi:editor-sanitized` segue o contrato comum: `value` é o valor do campo (já limpo) e o HTML que
  entrou no sanitizador vai em `input` (autor 12/12); ganha `type`. Sai depois que o campo recebe o conteúdo.
  `ozi:destroy` leva o valor (era `null`).
- **Um log só:** `data-ozi-editor-log` grava no histórico do `OZI.inspect` (`editor:init`, `editor:destroy` com quem
  chamou, `editor:sanitized`, `editor:value`, falhas da área de transferência); sai o console.
- **B37:** `window.OziEditor` vira apelido com aviso (sai na 4.0). O conversor Markdown fica em
  `OZI.components.editor.md.toHtml(md)` e `.fromHtml(html)` (autor 12/12); `window.OziEditorMd` avisa.
  `window.OziEditorSanitize` avisa e aponta `OZI.modules.editorSanitize`, que o editor passa a usar. As constantes
  `DEFAULT_TOOLS_*`, `BUILT_IN_THEMES_*` e `BLOCKED_IN_MD` seguem legíveis na API, fora da lista (não enumeráveis).
- Aceite `aceite-editor-estrutura.html` (32 verificações; 18 caem com o código do `HEAD`; 13 sabotagens pontuais
  pegas, 12 por ele e 1 pelo `aceite-achados-inspect`). `aceite-inspect`, `aceite-achados-inspect` e `aceite-editor-sanitize-email` ajustados ao 3.x.
