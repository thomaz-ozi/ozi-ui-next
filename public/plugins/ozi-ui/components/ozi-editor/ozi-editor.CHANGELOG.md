# ozi-editor.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.11.1) fica no cabeçalho do `ozi-editor.js` e na documentação da 2.x.

---

## [3.x] — 2026-12-15 · porte, camada 3: tabela e imagem em módulos (#52 E8) e popover junto da imagem (E7; autor 15/12)

- **E8, módulos sob demanda:** as ferramentas `table` e `image` saíram do `ozi-editor.js` (256 → 193 KB) para
  `js/ozi-editor-table.js` (31 KB) e `js/ozi-editor-image.js` (40 KB). Dois caminhos (escolha do autor):
  - **declarado:** a chave `editor-table`/`editor-image` no `@oziScripts`/`oziConf({ plugins })` traz o arquivo no
    carregamento (depois do editor, pelo `deps`); o botão já nasce pronto;
  - **na hora:** sem a chave, o editor pede o arquivo quando uma toolbar declara a ferramenta, **na pasta do próprio
    `ozi-editor.js` e com o mesmo `?v=`** (sem ele, depois de uma atualização o navegador poderia juntar o editor novo
    com o módulo velho do cache). Um pedido por módulo, por mais editores que haja; se a tag já está na página (o
    carregador do `ozi.js`), espera por ela. Com o `OZI.assets` (ozi.js), o pedido passa por ele.
  - Até o módulo chegar, o botão fica **no lugar, desabilitado** (`aria-disabled`, `aria-busy`) e liga sozinho; num
    editor desabilitado continua desabilitado, e o `enable()` não liga um botão que ainda espera. Falha ao carregar
    avisa em desenvolvimento e o botão segue desabilitado.
  - Editor sem `table`/`image` na toolbar não pede nada. Tabela e imagem que já estão no conteúdo aparecem e saem
    iguais sem os módulos (o sanitizador é do núcleo). **Mudança:** sem `image` na toolbar, o clique numa imagem do
    conteúdo não faz nada e a imagem livre não é arrastável (o arrasto é do módulo); na 2.x os ouvintes existiam
    sempre.
  - Textos (`editor.table*`, `editor.image*`) e CSS continuam no editor (escolha do autor: poucos KB, sem pedidos a
    mais). Os módulos rodam em qualquer ordem: um módulo que chega antes do editor espera numa fila.
  - Porta interna `OZI.components.editor._registerTool(nome, factory)` (não enumerável, fora da doc e da `api`).
  - O `_pluginMap` do core e o `OziAssets.php` ganharam as chaves `editor-table` e `editor-image` (`deps: ['editor']`;
    no `'all'`/`full`, depois do editor).
- **E7, popover de imagem junto da imagem:** clicar numa imagem abre o popover **colado a ela** (embaixo; em cima se
  não couber; por cima dela, dentro da tela, se ela for maior que a tela), sem rolar a página até a toolbar; ele
  acompanha a rolagem e fecha quando a imagem sai da tela. Pelo botão da toolbar (inserir nova) continua no botão.
  Arrastar a imagem livre esconde o popover, que **volta ao soltar** se estava aberto (antes, depois de um arrasto ele
  não voltava). O mecanismo é genérico do popover (`entry.anchor`), usado só pela imagem.
- Aceites: `aceite-editor-modulos` (pedido na hora pelo caminho do `@oziScripts`, com `?v=`) e
  `aceite-editor-modulos-declarado` (chaves declaradas, módulo antes do editor); `aceite-editor-popover-scroll-interno`
  e `aceite-editor-imagem-alinhamento` ajustados ao E7.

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
