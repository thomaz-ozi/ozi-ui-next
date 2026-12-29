# ozi-editor.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.11.1) fica no cabeçalho do `ozi-editor.js` e na documentação da 2.x.

---

## [3.x] — 2026-12-28 · editor vazio, campo vazio

- Apagar todo o texto deixava `<br>` (ou `<p><br></p>`) no campo: o `required` do servidor aceitava, e um conteúdo vazio era
  salvo como preenchido. Agora o campo fica vazio. Imagem, tabela e linha horizontal contam como conteúdo.
- Um registro antigo gravado só com `<br>` abre com o campo vazio.
- Os eventos ganharam descrição no manifesto.
- Upload de imagem recusado pelo `validate()` do Laravel (422): o aviso mostra o motivo que veio na resposta, e não o genérico.
- Aceite `aceite-editor-vazio.html`.

## [3.x] — 2026-12-26 · correção: setas da barra que rola (`-tools-scroll`)

- As setas acompanham o tamanho da barra e dos botões (`ResizeObserver`): com o CSS, a fonte ou os ícones chegando depois
  da montagem, a seta "próximo" ficava desligada até rolar a barra ou mudar o tamanho da janela.
- Editor desabilitado: as setas ficam desligadas também depois do `resize` (antes voltavam a ligar e a barra rolava).
- `enable()`: as setas voltam pela posição da barra (antes as duas ligavam).
- Aceite `aceite-editor-toolbar-setas.html` (falha no código anterior).

## [3.x] — 2026-12-15 · porte, camada 5: demo, bancadas e Livewire sem `wire:ignore` (#52 E9, E15; autor 15/12)

- **Livewire sem `wire:ignore`:** `wire:model` direto no `<textarea>` e nada mais. O redesenho (morph) do Livewire não
  apaga mais o editor: o wrap fica onde está, é o mesmo nó, com foco, cursor, Ctrl+Z, popover aberto e tela cheia; o
  textarea volta escondido. O editor registra o wrap no core (`OZI.integrations._own`, interno) com a chave
  (`data-ozi-editor-html`/`-md`) como identidade: sem `id` no campo, ele é achado pela chave e pelo `wire:model`.
- **Erro do servidor:** com `data-ozi-error="{{ $message }}"` no textarea (o `@error` do Blade), a mensagem do servidor
  aparece no editor, no lugar da mensagem própria; sai quando a pessoa mexe.
- **E9, tabela:** depois de inserir, o cursor vai para a **1ª célula** (autor, 15/12); antes ficava no parágrafo depois da
  tabela. A área de edição passa a `overflow-x: auto`: a tabela larga num editor estreito rola dentro dele (antes, era
  cortada).
- **E14:** ligar a tela cheia leva o foco para a área de edição (com o foco fora, o Esc não saía da tela cheia).
- Demo do anel 1 refeita (`ozi-editor.php`, 10 cenários, roteiro `tools/demo-editor.mjs`); bancadas `-bs`/`-tw` sem
  `wire:ignore` (roteiro `tools/anel2-editor.mjs`).

## [3.x] — 2026-12-15 · porte, camada 4: interface e acessibilidade (#52 E4, E10–E14; #43 B22/B23/B40; D13; autor 15/12)

- **E10, toolbar padrão:** `[undo,redo]` no início e `link` depois da formatação, no html e no md. Quem declara
  `data-ozi-editor-tools` não muda.
- **E11, limite:** `data-ozi-editor-maxlength="N"` conta o texto visível (no modo código, sem as tags) e **não trava a
  digitação nem corta o valor**. O contador liga sozinho (`"120/500"`; com `-counter`, as palavras antes) e fica vermelho
  acima (`ozi-editor-counter--over`); o campo fica inválido na hora (`aria-invalid` no conteúdo) e o validate barra o
  envio, **também no editor opcional**. Mensagem: `data-ozi-maxlength-message` → `common.maxlength`; obrigatório vazio
  mostra a do obrigatório.
- **E12, toolbar acessível:** `role="toolbar"` com rótulo (`editor.toolbar`); uma parada de Tab (tabindex móvel), setas,
  Home e End, pulando os desabilitados; `aria-pressed` nos botões de estado. **Achado:** os botões só agiam no
  `mousedown`, então pelo teclado (Enter/Espaço) nada funcionava; o clique de teclado passa pelo mesmo caminho, e o do
  mouse não repete a ação.
- **E13:** `data-ozi-editor-ctrl-enter` — Ctrl/⌘+Enter envia o `<form>` por `requestSubmit()` (o validate roda), no
  texto e no modo código, sem inserir parágrafo. Sem `<form>`, aviso na montagem.
- **E14, tela cheia:** ferramenta `expand` (fora do padrão; ícones `fullscreen`/`fullscreen-exit`) e API
  `expand(ref)`/`collapse(ref)` (`true` só se mudou). Cobre a janela por CSS (sem a Fullscreen API) e trava a rolagem da
  página (`html.ozi-editor-expanded-lock`, contada entre editores); Esc fecha primeiro o popover aberto, depois sai;
  `destroy()` destrava. Evento `ozi:editor-expand` com `expanded`. Chave nova `editor.expand`.
- **E4/B23, tokens do tema:** o nome que o tema define vem primeiro (`--ozi-editor-content-bg`, `-content-border`,
  `-placeholder-color`, `-btn-active-bg`, `-btn-active-color`); `-toolbar-bg`, `-toolbar-border` e `-btn-hover-bg` não são
  mais declarados pelo editor, então o tema vence em qualquer ordem de carga (até aqui o `:root` do editor vencia). Nenhum
  nome saiu.
- **B40:** medidas e todo `font-size` em `calc(N * var(--ozi-rem, 1rem))`; com a raiz em 16px, o mesmo tamanho.
  **D13:** sem transição com `prefers-reduced-motion`. **B22:** 10 partes públicas no manifesto (`root`, `toolbar`,
  `group`, `button`, `content`, `source`, `popover`, `footer`, `counter`, `feedback`); as outras classes são internas.
- No validate, genérico: adapter com `optionalFormat: true` barra também no opcional (ver o CHANGELOG do validate).
- Aceite: `aceite-editor-interface` (42 checagens), com negativa (o código da camada 3 cai no E10/E11) e 7 sabotagens
  finas (role, tabindex, `aria-pressed`, `requestSubmit`, trava da rolagem, limite, token da toolbar), todas pegas.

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
