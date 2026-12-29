/**
 * ------------------------------------------
 * ozi-editor
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-28) — editor vazio = campo vazio: apagar tudo deixava `<br>` no campo, e o `required` do Laravel aceitava.
 *
 * 3.x (2026-12-27) — B13 camada 2 (<x-ozi-editor>; autor 27/12), para todo editor:
 *   - o <label for> do textarea vale para a área de edição: clicar nele põe o cursor nela, e o leitor de tela ouve o
 *     nome, a dica (`aria-describedby` do textarea) e a mensagem de erro.
 *   - o `disabled` nativo (e o do <fieldset>) bloqueia o editor; mudar `disabled` ou `data-ozi-editor-disabled` com a
 *     página aberta (servidor, Alpine, JS) bloqueia e libera na hora. Bloqueado, não é cobrado no envio (obrigatório,
 *     limite), como no select.
 *
 * Editor WYSIWYG (contenteditable) com toolbar declarativa, modos html/md,
 * dropdowns de heading/classes, source view, sanitizacao e validacao.
 * Instância por elemento (registro do core). Conversores MD via ozi-editor-md.js.
 * Sanitizador via modules/ozi-editor-sanitize.js (OZI.modules.editorSanitize).
 *
 * Dependencias: ozi.js (OZI.helpers, OZI.lang, OZI.hooks, OZI.attrs, OZI.integrations,
 *   OZI.modules.validate), OZI.modules.editorSanitize. O motor de comandos é o nativo
 *   (document.execCommand), trocável por registerCommandEngine (3.x E5).
 * Expoe: OZI.components.editor (window.OziEditor: apelido com aviso, sai na 4.0)
 * Eventos: ozi:init, ozi:change, ozi:destroy, ozi:editor-sanitized
 *
 * 3.x (2026-12-12) — porte, camada 1: estrutura e nomes (#52, #40 B25/B26/B37, #41, #29 B5, #44; autor 12/12):
 *   - manifesto formato 2 embutido (fatia abaixo; `api`, `slots`, `value`, eventos com tipos); a configuração vem
 *     do core (atributo → pluginConf.editor → padrão do manifesto; valor inválido avisa, inclusive o
 *     `data-ozi-editor-sanitize`). Sem o core, os mesmos padrões lidos daqui.
 *   - B25: `-counter`, `-disabled`, `-required` e `-log` ligam pela presença; `="false"` desliga.
 *   - configuração do site em `oziConf({ components: { editor: { … } } })` (= pluginConf.editor, #41 B27): `theme`,
 *     `tools`, `uicolor` e os temas próprios em `themes`. `defaultTheme`/`defaultTools` da 2.x valem e avisam. O
 *     `OZI.conf.components.editor` que a 2.x lia não existe mais no 3.x (o oziConf manda tudo ao pluginConf).
 *   - E3 (B9): instância por elemento pelo registro do core (chave em `-html` ou `-md`); a chave repetida monta em
 *     todos, e no mesmo <form> avisa (`duplicate-key-form` no OZI.inspect); o init varre quem saiu do DOM sem
 *     destroy. `get('chave')` = a 1ª da página, `getAll('chave')` = todas.
 *   - E1 (B5): o <textarea> vira campo pelo core (`OZI.integrations.control`): `el.value` lê e troca o conteúdo, e
 *     `input`/`change` saem nele a cada mudança do usuário (o `wire:model` vai direto no textarea). Sai a ficha
 *     `integrations/plugins/ozi-editor.plugin.js`. Por dentro, o editor lê e grava o textarea pelo acessor nativo.
 *   - obrigatório: `isRequired` no adapter do validate (B26), sem espelhar `data-ozi-required` no textarea; o
 *     adapter recebe sempre o Element (sem `nativeElement`, D9).
 *   - `ozi:editor-sanitized`: `value` passa a ser o valor do campo (contrato comum, autor 12/12); o HTML que entrou
 *     no sanitizador vai em `input`; ganha `type`. `ozi:destroy` leva o valor (era null).
 *   - um log só: `data-ozi-editor-log` grava no histórico do OZI.inspect (sai o console).
 *   - B37: `window.OziEditor` vira apelido com aviso (sai na 4.0). O conversor Markdown fica em
 *     `OZI.components.editor.md.toHtml()`/`.fromHtml()` (autor 12/12; `window.OziEditorMd` avisa).
 *
 * 3.x (2026-12-12) — porte, camada 2: motor e API (#52 E5/E6; autor 12/12):
 *   - E5: toda formatação passa por `_exec(cmd, value)`/`_state(cmd)` (seção [5c]); `document.execCommand` e
 *     `queryCommandState` só no motor nativo. `registerCommandEngine({ exec, state })` vale para todos os editores e
 *     pode ser parcial (`undefined` cai no nativo); motor que lança avisa e cai no nativo; `null` volta ao nativo.
 *     A escolha hiliteColor/backColor foi para dentro do motor nativo.
 *   - E6: `insert(ref, html)` — no cursor; sem cursor, no fim; com seleção, depois dela; pelo sanitizador; no undo
 *     nativo; `ozi:change` com source 'api'; devolve o foco a quem chamou. No modo código entra como texto
 *     convertido (md/html). `getSelection(ref)` → `{ text, html, collapsed }` ou null (a última seleção guardada
 *     vale com o foco fora; o editor passa a guardá-la também no focusout).
 *
 * 3.x (2026-12-15) — porte, camada 4: interface e acessibilidade (#52 E4, E10–E14; #43 B22/B23/B40; D13; autor 15/12):
 *   - E10: toolbar padrão com `[undo,redo]` no início e `link` depois da formatação (html e md).
 *   - E11: `data-ozi-editor-maxlength` — conta o texto visível, não trava; contador liga sozinho ("120/500",
 *     vermelho acima); inválido na hora; o adapter tem `optionalFormat: true` e o validate barra o envio
 *     também no opcional. Mensagem: `data-ozi-maxlength-message` → `common.maxlength`.
 *   - E12: `role="toolbar"` com rótulo; uma parada de Tab (tabindex móvel), setas/Home/End; `aria-pressed`
 *     nos botões de estado; `aria-invalid` no conteúdo. Achado: os botões só agiam no mousedown, e pelo
 *     teclado nada funcionava; o clique de teclado (`detail === 0`) passa pelo mesmo caminho.
 *   - E13: `data-ozi-editor-ctrl-enter` — Ctrl/⌘+Enter envia o form por `requestSubmit()` (texto e código);
 *     sem form, aviso na montagem.
 *   - E14: ferramenta `expand` (fora do padrão) e API `expand()`/`collapse()`; cobre a janela por CSS e trava a
 *     rolagem da página; Esc fecha primeiro o popover aberto, depois sai; `ozi:editor-expand` (`expanded`).
 *   - E4/B22/B40/D13 no CSS e no manifesto (10 partes públicas).
 *
 * Changelog (linha 2.x):
 *   - v4.11.1 (2026-11-30): ver abaixo.
 *   - v4.11.1: [FIX] `pluginConf.editor.uicolor` (oziConf({ pluginConf: { editor: { uicolor } } })) passa a
 *       valer. O padrão existia no ozi-conf desde a v1 e nunca era lido: o editor só olhava
 *       `OZI.conf.components.editor.uicolor`, que continua valendo e vence (achado 2 do OZI.inspect).
 *       Ordem: atributo → `components.editor.uicolor` → `pluginConf.editor.uicolor` → fallback. O padrão
 *       do ozi-conf 3.2.1 é `var(--ozi-color-primary, #3b82f6)`, igual ao fallback da 4.8.0 (quem não
 *       configura não vê diferença); o padrão antigo sem `#3b82f6` (ozi-conf ≤ 3.2.0 numa cópia
 *       publicada velha) é tratado como "não configurado". O `inspect(el)` diz de onde veio a cor.
 *   - v4.11.0: `inspect(el)` e `inspectRoot(el)` (gancho do OZI.inspect, N8, 2.13.0): tipo, modo
 *       código, vazio, classes do dropdown, perda do sanitizador; origem real da cor da UI
 *       (`OZI.conf.components.editor.uicolor`; o `pluginConf.editor.uicolor` dos padrões NÃO é
 *       lido); da UI gerada a raiz é o textarea; `stale-instance`/`duplicate-key`. Só leitura.
 *   - v4.10.4: [SEGURANCA] o sanitizador (ozi-editor-sanitize 1.3.0) so mantem as classes
 *       que este editor grava: as do `data-ozi-editor-class` (dropdown "Classes"). Passadas
 *       nos 3 pontos que sanitizam (carregar/setValue/sair do codigo, colar, colar formatado)
 *       por `_sanitizeClasses()`. Antes qualquer classe passava, e HTML de terceiro num host
 *       Bootstrap/Tailwind podia cobrir a pagina (`position-fixed w-100 h-100`). Sem
 *       `data-ozi-editor-class`, nenhuma classe fica no conteudo.
 *   - v4.10.3: [FIX] Editor obrigatório não barrava o envio: o adapter só lia
 *       `data-ozi-editor-required` (o genérico `data-ozi-required="true"`, que a doc do validate
 *       ensina, era ignorado), e o gate do validate só enxerga campo marcado com
 *       `data-ozi-required` — nem o atributo próprio barrava o submit. Agora os dois valem e o
 *       textarea obrigatório espelha `data-ozi-required="true"` (select 6.5.1, autocomplete 4.1.2).
 *       Aceite `aceite-editor-required.html` (negativo: 3 caem na 4.10.2). Achado ao montar o
 *       manifesto (26/11).
 *   - v4.10.2: [FIX] chave i18n `editor.source.md` → `editor.sourceMd`. O resolvedor do ozi-lang anda
 *       por caminho pontilhado, e `editor.source` é texto, então `.md` nunca resolvia: aviso
 *       `t("editor.source.md"): chave nao encontrada` no console de toda página com editor Markdown
 *       e o botão de código-fonte em inglês ("Markdown source") em pt-BR/es. Pendência registrada
 *       na v4.4.x. Chave nova nos dicionários pt-BR/en/es.
 *   - v4.10.1: [SEGURANCA] upload de imagem: o header X-CSRF-TOKEN ia para QUALQUER
 *       `data-ozi-editor-upload-url`, inclusive outro domínio (o arquivo e o token da sessão
 *       juntos). Agora o token só vai para a mesma origem da página (mesmo critério do
 *       ozi-select 6.6.4 e do ozi-loaddata 5.0.2). Upload para a própria aplicação não muda.
 *   - v4.10.0: [FEAT] ([OZI-16] do SNDESK) `data-ozi-editor-sanitize="email"`: perfil do
 *       sanitizador (ozi-editor-sanitize 1.2.0) que mantém DIV e o estilo inline de e-mail
 *       (faixa, botão com padding/radius, tabela de layout). Padrão `"default"` sem mudança.
 *       Valor desconhecido avisa no console e cai no padrão.
 *       [FEAT] Perda de formatação no carregamento deixa de ser silenciosa: init, `setValue()`
 *       e a saída do modo código emitem `ozi:editor-sanitized` (detail: `value` cru,
 *       `sanitized`, `removed[]`, `renamed[]`, `profile`, `source`) quando o sanitizador
 *       removeu algo; com `data-ozi-editor-log` também avisa no console. O último relatório
 *       fica em `inst.lastSanitize`. Colar não emite (limpar o que vem de fora é o esperado).
 *   - v4.9.2: [FIX] O `max-height` do popover que não cabe na viewport ignorava padding e
 *       borda quando o popover é content-box (Blade sem o ozi-reset.css): a caixa ficava ~22px maior que o espaço medido e passava da
 *       borda da tela, escondendo Aplicar/Remover até rolar. Agora desconta os dois. Junto,
 *       ozi-editor.css 2.8.1 dá tamanho aos ícones do alinhamento de imagem, que desde a 4.7.0
 *       mediam 0×0 (botões vazios). Achados no teste visual ao vivo de 2026-11-03.
 *   - v4.9.1: [FIX] Popover nao abria com o trigger da toolbar fora da viewport
 *       (documento longo, toolbar acima da dobra — ex.: clique numa imagem la
 *       embaixo). Abria ancorado no trigger invisivel e a primeira rolagem (o foco
 *       automatico no input dispara uma) caia na regra da v4.7.1 "trigger fora da
 *       viewport → fecha": fechava no mesmo instante. Agora, ao abrir, o trigger e
 *       trazido pra vista (`scrollIntoView({block:'nearest'})`); rolar a pagina pra
 *       longe DEPOIS continua fechando. E scroll com alvo DENTRO do popover (texto de
 *       um input de URL longo) deixa de disparar o reposicionamento. Achado no CI
 *       (Chrome/Linux: fonte mais alta empurrava a toolbar do aceite pra baixo da
 *       dobra — aceite-editor-imagem-alinhamento 37/38). Aceite proprio:
 *       aceite-editor-popover-scroll-interno.
 *   - v4.9.0: [FEAT] `indent`/`outdent` — sublista por botao e por Tab/Shift+Tab.
 *       Ate aqui NAO havia como criar sublista: a tecla Tab nao era tratada
 *       (o foco saia do campo, comportamento padrao do browser), nao existia
 *       ferramenta de indentacao no TOOL_META, e o conversor MD nao sabia
 *       representar nivel. As tres camadas precisavam andar juntas — um
 *       botao sozinho produziria um <ul> aninhado que o `htmlToMd`
 *       descartaria em silencio.
 *       **Por que nao `execCommand('indent')` puro** (os dois medidos em
 *       probe antes de decidir): (1) dentro de lista, o Chromium produz
 *       markup INVALIDO — `<ul><li>um</li><ul><li>dois</li></ul></ul>`, com
 *       o `<ul>` aninhado como IRMAO do `<li>` em vez de filho dele. O
 *       `_listToMd` itera filhos diretos e ignora o que nao e `<li>`, entao
 *       o item indentado **sumia** na conversao pra MD (medido: vira
 *       `"- um"`, o "dois" desaparece) — mesma familia do bug do <thead> da
 *       4.8.0; (2) FORA de lista, `indent` vira
 *       `<blockquote style="margin-left:40px">` — e o sanitizador apaga o
 *       style, deixando uma CITACAO de verdade: a semantica do texto mudava
 *       sem o usuario pedir.
 *       **A solucao mantem o undo nativo:** `execCommand` primeiro (que
 *       entra na pilha) e `_normalizeNestedLists` logo depois, movendo o
 *       `<ul>`/`<ol>` solto pra dentro do `<li>` anterior. Medido em probe:
 *       um UNICO Ctrl+Z desfaz os dois e volta ao estado original — a
 *       normalizacao nao quebra a pilha, ao contrario do que a licao da
 *       4.8.0 (tabela via Range) fazia temer. Sem isso seria preciso pilha
 *       de undo propria, que e cara.
 *       **Decisoes de produto (via AskUserQuestion, antes de codar):**
 *       Tab so indenta DENTRO de lista — fora dela o Tab segue levando o
 *       foco pro proximo campo, senao quem navega por teclado ficaria preso
 *       no editor; e os botoes aparecem DESABILITADOS fora de lista (mesmo
 *       tratamento visual de ferramenta inativa), em vez de deixar virar
 *       citacao.
 *       `ozi-editor-md` 2.4.0 acompanha: `_listToMd` emite 2 espacos por
 *       nivel e `_parseList` reconhece a indentacao — sem os dois, a
 *       sublista nao sobrevive ao round-trip.
 *   - v4.8.0: [FEAT] Criacao e edicao de tabela. Ate aqui `table` era uma
 *       acao direta no dispatcher generico (`_runTool`), no mesmo nivel de
 *       `hr`: 5 linhas de `execCommand('insertHTML')` com uma tabela 2x2
 *       FIXA, sem UI, sem cabecalho e sem edicao depois de inserida. Era a
 *       unica ferramenta estrutural do editor que nunca ganhou interface —
 *       as Fases 1/2/3 cobriram strike/quote/hr/undo/redo, link/color/
 *       highlight/paste e image, e a tabela ficou para tras. O desenho ja
 *       existia: o mockup do designer (ozi-ui-designer/OZI-UI/demo/
 *       ozi-editor.html) traz o CSS do seletor em dois blocos comentados
 *       desde 2026-08-27, nunca implementados.
 *       `table` passa a ser popover, pelo MESMO caminho de link/color/
 *       highlight/image (`_buildPopoverButton`) — entra na linha de guarda
 *       do `_runTool` e no seletor delegado de abertura, e o `case 'table'`
 *       do switch sai. Um unico popover com DOIS paineis, alternados pelo
 *       `onOpen` conforme o caret: fora de tabela mostra o painel de
 *       INSERCAO (grade 10x8 com highlight de hover/teclado, label vivo
 *       "N x M celulas", checkbox de cabecalho, campos colunas/linhas e
 *       botao Inserir); com o caret dentro de um TD/TH mostra o painel de
 *       EDICAO (linha acima/abaixo, coluna antes/depois, remover linha/
 *       coluna/tabela). Reaproveita o precedente do popover de imagem, que
 *       ja reabria sobre um elemento existente — zero UI nova na toolbar.
 *       O painel de edicao e lista de TEXTO (padrao heading/classes), nao
 *       botoes com icone: evitou 7 SVGs novos para acoes que so fazem
 *       sentido lidas.
 *       `_insertTable(cols, rows, withHeader)` substitui a versao fixa.
 *       `rows` e o TOTAL de linhas visiveis (o que o usuario conta na
 *       grade): com cabecalho, 1 vai pro `<thead>` e o resto pro `<tbody>`
 *       — `rows:1` + cabecalho gera tabela so com `<thead>` (HTML e GFM
 *       validos) em vez de um `<tbody>` vazio.
 *       [FIX] de carona, no modo md: GFM EXIGE linha de cabecalho, e o
 *       `_tableToMd` tem o fallback "sem <thead> promove a primeira linha"
 *       (correto pra HTML vindo de fora). Como o `_insertTable` nunca
 *       gerava `<thead>`, a primeira linha que o usuario digitou virava
 *       cabecalho no round-trip, em silencio. Agora o checkbox nasce ligado
 *       e no modo md fica forcado ligado + desabilitado — o dado nao muda
 *       mais de papel sozinho.
 *       Celulas da grade sao `<span>` num container `[role=grid]` com
 *       `tabindex=0`, nao 80 botoes: 80 elementos focaveis destruiriam o
 *       tab-order do popover, e o highlight ja e delegado por `mousemove`
 *       no container. Nenhum elemento do popover leva `.ozi-editor-btn` nem
 *       `data-ozi-editor-tool` (mesmo cuidado dos botoes de alinhamento de
 *       imagem na 4.7.0) — os dois fariam o dispatcher generico de
 *       mousedown trata-los como ferramenta.
 *       Sem `colspan`/`rowspan` de proposito: o `_cleanNode` do sanitizador
 *       apaga os dois (restaura so class/href/src/alt/width/height), entao
 *       mesclar celula exigiria abrir o modulo de sanitizacao — feature
 *       propria, fora do escopo desta. Modulo `ozi-editor-sanitize`
 *       INTOCADO nesta versao (TABLE/THEAD/TBODY/TR/TD/TH ja estavam na
 *       ALLOWED_TAGS desde a Fase 3).
 *   - v4.7.1: [FIX] Popover/dropdown cortado pela moldura do editor. Ate aqui
 *       todo popover era `position:absolute` ancorado no wrap do proprio
 *       botao — vivia DENTRO da caixa do editor e obedecia a qualquer
 *       `overflow` de ancestral. Dois cortes reais, ambos medidos:
 *       (1) `.ozi-editor-wrap{overflow:hidden}` (o clip do border-radius) —
 *       o popover de imagem tem ~260px e um editor com o `min-height`
 *       padrao tem ~257px: estourava ~50px e o `Aplicar`/`Remover` ficava
 *       NAO-CLICAVEL (elementFromPoint no centro do botao devolvia <html>),
 *       que foi o sintoma reportado pelo usuario; (2)
 *       `.ozi-editor-toolbar-scroll-track{overflow-x:auto}` (modo Scroll da
 *       toolbar, 4.6.0) — a track tem ~44px, entao o corte era de ~236px e
 *       abrir o popover ainda dava scroll VERTICAL na barra de ferramentas
 *       (scrollHeight 298 x clientHeight 34). Os paineis de `{}` ja tinham
 *       sido tirados da track pelo mesmo motivo (ver _buildScrollToolbarInto);
 *       os popovers tinham ficado de fora daquele cuidado.
 *       `overflow:visible` no wrap so resolveria (1) — e ainda perderia o
 *       clip do radius. A correcao tira o popover do fluxo clipado:
 *       `position:fixed` + coordenadas calculadas contra o rect do TRIGGER
 *       (`_positionFloating`, secao [11c]), aplicadas no ponto unico que ja
 *       abria/fechava tudo (`_setPopoverOpen`) — entao vale para os popovers
 *       de link/color/highlight/image E para os dropdowns de heading/classes
 *       de uma vez. O DOM NAO muda: o popover continua filho do seu
 *       `.ozi-editor-popover-wrap`, preservando `_popoverIdFromElement`/
 *       `_closeOutsidePopovers` (delegacao por `closest`) e o `destroy()`.
 *       Com as coordenadas na mao vem o que o absolute nunca cobriu: VIRA
 *       PRA CIMA quando nao cabe embaixo (editor no rodape da tela), clamp
 *       lateral, e `max-height` + scroll proprio quando nao cabe dos dois
 *       lados. `_repositionOpenPopovers` religa o popover ao trigger em
 *       `scroll`/`resize` — o `scroll` precisa de CAPTURE (o evento nao
 *       borbulha: sem isso, rolar o proprio `.ozi-editor-content` deixaria o
 *       popover parado na tela), por isso `_on` ganhou o 4o parametro
 *       `opts`, devolvido ao `removeEventListener` no `destroy()` (capture
 *       faz parte da identidade do listener). Trigger inteiro fora da
 *       viewport fecha o popover em vez de deixa-lo orfao sobre outra parte
 *       da pagina. **Nota pra quem for testar:** `offsetParent` e sempre
 *       `null` em elemento `fixed` — use `style.display !== 'none'`
 *       (o `_isShown` do arquivo) pra saber se um popover esta aberto.
 *       Ressalva conhecida (custo de qualquer UI flutuante, Bootstrap/Popper
 *       inclusive): ancestral com `transform`/`filter`/`contain` vira
 *       containing block do `fixed` e desloca as coordenadas — nao ocorre
 *       nos temas do plugin.
 *   - v4.7.0: [FEAT] Alinhamento de imagem — linha "Alinhamento" nova dentro
 *       do popover de imagem (ao lado de Largura/Altura), com 4 modos:
 *       `left`/`right` (float, texto corre ao lado), `center` (bloco
 *       centrado) e `free` (posicao livre por ARRASTO, por cima do texto).
 *       Antes desta versao o alinhamento era impossivel por CSS, nao por
 *       falta de botao: `.ozi-editor-content img` fixava `display:block`,
 *       e os tools `left/center/right` da toolbar so aplicam `text-align`
 *       no paragrafo — nunca tiveram efeito sobre a imagem.
 *       **Estado gravado como INLINE STYLE na propria `<img>`** (nao classe):
 *       o HTML salvo e renderizado na pagina do host, que pode nao ter o CSS
 *       do plugin. Mesmo precedente do alinhamento de texto (`style.textAlign`
 *       ja preservado pelo sanitizador). Os modos de alinhamento levam junto
 *       `max-width:100%` inline (a regra do CSS do editor nao viaja pro
 *       host), mas imagem SEM alinhamento continua saindo sem `style` nenhum
 *       — a v4.7.0 nao muda a saida de quem nao pediu alinhamento.
 *       `_applyImageUrl` ganha 5o parametro `align`; novos `_getImageAlign`/
 *       `_applyImageAlign` (string canonica por modo, sem residuo do modo
 *       anterior). Clique num botao de alinhamento com imagem selecionada
 *       aplica na hora (precedente dos swatches de cor); sem imagem, fica
 *       pendente no proprio popover ate o Aplicar.
 *       **Arrasto (modo `free`):** reaproveita o handler de `mousedown` que
 *       ja abria o popover ao clicar numa `<img>`; imagem NAO-livre mantem o
 *       comportamento anterior byte a byte (abre no mousedown — o aceite da
 *       Fase 3 depende disso), imagem livre arma `_imgDrag` e so decide no
 *       mouseup: sem movimento (< 4px) = clique, abre o popover; com
 *       movimento = arrasto, nao abre. `mousemove`/`mouseup` sao registrados
 *       UMA VEZ no `document` via `_on` (rastreado pelo `destroy()`) e
 *       gateados por `this._imgDrag` — registrar por gesto vazaria listener,
 *       ja que nao existe `_off` no arquivo. Escrita de `style` SINCRONA,
 *       sem requestAnimationFrame (rAF nao dispara de forma confiavel sob
 *       `--virtual-time-budget`, ver lessons-learned — com rAF a feature
 *       ficaria intestavel). Guardas: limiar de 4px, `e.buttons === 0`
 *       aborta (drag grudado por Alt+Tab/menu de contexto/soltar fora da
 *       janela), compensacao de `scrollTop`, `content.contains(img)` no
 *       mouseup (setValue/source mode podem trocar o DOM no meio) e CLAMP
 *       obrigatorio nos 4 limites (`overflow-x:hidden` do content corta sem
 *       dar scroll — imagem arrastada pra fora ficaria inalcancavel).
 *       `_syncToTextarea()`/`emitChange()` so no mouseup, nunca por move.
 *       Coordenadas: `left` em % (o host renderiza noutra largura) e `top`
 *       em px (altura e dirigida pelo conteudo, % vertical derivaria).
 *       **Modo md:** a linha de alinhamento NAO e construida (mesma regra da
 *       secao de upload: controle funcionalmente morto nao deveria estar no
 *       DOM) — `htmlToMd` serializa `![alt](src)` e descarta style, e
 *       `left/center/right` de texto ja sao BLOCKED_IN_MD.
 *       Sanitizador: `ozi-editor-sanitize` 1.1.0 ganha a whitelist de estilo
 *       inline de `<img>` (sem isso o alinhamento se perde no round-trip).
 *       4 SVGs novos (`icon-img-left/right/center/free`) — os `icon-left/
 *       center/right` existentes sao de alinhamento de TEXTO e ja estao em
 *       uso pelos tools da toolbar. Botao dentro de popover nao e alcancado
 *       pelo laco de `_loadIcons` (que varre `[data-ozi-editor-tool]`), entao
 *       ganham passada manual (mesmo padrao do chrome estrutural).
 *       [FIX] As 9 chaves `editor.image*` (Fase 3) nunca entraram na tabela
 *       `fb` de `_t` — sem dicionario carregado o popover mostrava
 *       literalmente `editor.imageUrl`/`editor.imageAlt`. Mesma classe de bug
 *       da v4.1.1. Corrigidas junto com as 5 chaves novas de alinhamento.
 *   - v4.6.0: [FEAT] Toolbar responsiva — modo Scroll (retomado da secao 3c
 *       do roadmap, adiado em 2026-08-31): `data-ozi-editor-tools-scroll` /
 *       `-scroll-{sm,md,lg,xl,xxl}` — a toolbar vira UMA linha com overflow-x
 *       nativo + 2 setas fixas (sempre visiveis, `disabled` nativo no fim de
 *       curso). Combinavel com os breakpoints existentes: cada nivel (base +
 *       sm/md/lg/xl/xxl) escolhe independentemente entre modo wrap (atual) e
 *       scroll; conflito no mesmo nivel (`-md` + `-scroll-md` juntos) resolve
 *       com scroll vencendo (opt-in explicito). `;` no valor e FLATTENED —
 *       vira uma unica linha/track, nao multiplos scrollers empilhados.
 *       `_appendToolItemsInto` extraido de `_buildToolbarButtonsInto` (puro
 *       refactor, reusado pelo builder novo `_buildScrollToolbarInto`). Setas
 *       nao tem guard proprio de `isDisabled` no handler (`_setDisabled()` ja
 *       marca TODO `.ozi-editor-btn` como `disabled=true`, inclusive setas e
 *       collapse-toggle — uniforme com o resto da toolbar). 1 SVG novo
 *       `icon-chevron-left.svg`
 *       (botao `--scroll-next` reusa o mesmo arquivo via `rotate(180deg)`,
 *       mesmo padrao do chevron do colapso).
 *   - v4.5.0: [FEAT] Toolbar responsiva — modo Colapso (ver
 *       ozi-ui-docs/v2/roadmap/ozi-editor-toolbar-responsiva.md):
 *       atributos `data-ozi-editor-tools-{sm,md,lg,xl,xxl}` (string de layout
 *       COMPLETA e independente por breakpoint, min-width estilo Bootstrap —
 *       `-sm` vale da largura sm pra cima). Sintaxe nova `{-,...}`/`{+,...}`
 *       dentro de qualquer string de tools (base ou breakpoint): grupo
 *       colapsavel atras de um chevron (▼ fechado / ▲ aberto) que abre uma
 *       2a linha INLINE (nao popover flutuante), primeiro token = estado
 *       padrao (`-` fechado/`+` aberto, sem marcador = fechado). Parser:
 *       `_splitTopLevel` local virou `_splitToolsToken` (soma profundidade
 *       de `[]` E `{}` num unico contador — nao da pra chamar o
 *       `h.splitTopLevel` do core duas vezes); `_parseCollapseItem` novo,
 *       recursivo (aceita `[grupo]`/`,`/`;` dentro do `{}`). Arquitetura de
 *       DOM: cada breakpoint declarado vira uma SUBARVORE independente
 *       (`.ozi-editor-toolbar-variant`, `data-ozi-editor-toolbar-bp`/`-until`),
 *       nao uma lista plana com marcador por botao — evita quebrar
 *       `:first-child`/`:last-child` dos grupos e permite o mesmo tool estar
 *       solto num breakpoint e dentro do `{}` em outro sem reparenting;
 *       CSS (`display:contents`/`none` por media query) decide qual mostrar,
 *       zero JS no resize. Instancia sem nenhum atributo `-sm/-md/...` gera
 *       DOM identico a antes desta versao (zero regressao). [FIX] Pre-
 *       requisito antes da feature: `_registerPopover`/`_popoverEntry`/
 *       `data-ozi-editor-popover-wrap` trocam a chave de "nome bruto do
 *       tool" pra um ID UNICO por instancia de popover (`heading-3`,
 *       `link-7`) — com a toolbar responsiva o mesmo tool (heading/classes/
 *       link/color/highlight/image) pode aparecer em mais de uma variante
 *       de breakpoint simultaneamente no DOM, e a chave por nome bruto fazia
 *       o popover errado abrir silenciosamente (por vezes escondido numa
 *       variante inativa — nem aparecia na tela); bug latente, nunca
 *       acontecia antes por nao existir duplicata. Campos singulares por
 *       instancia (`self._linkInput`, `self._imageUrlInput`, etc.,
 *       `self.headingDropdown`/`classDropdown`) removidos — cada handler
 *       agora resolve os campos a partir do popover/elemento efetivamente
 *       clicado (`_popoverIdFromElement`/`_toolFromPopoverId`/
 *       `_visibleToolTrigger`). Zero mudanca de comportamento com 1
 *       instancia de cada tool (cenario de hoje) — validado sem regressao
 *       nos aceites existentes antes de introduzir a feature nova.
 *   - v4.4.0: [FEAT] Fase 3 da nova leva de ferramentas (ver
 *       ozi-ui-docs/v2/roadmap/ozi-editor-nova-leva-ferramentas.md):
 *       sanitizador HTML extraido para modules/ozi-editor-sanitize.js (modulo
 *       puro, mesmo perfil de ozi-password-rules — ver
 *       ozi-ui-docs/v3/roadmap/ozi-editor-subdivisao.md). `_sanitizeHtml`/
 *       `_isSafeUrl` viram wrappers finos que delegam a `window.OziEditorSanitize`
 *       e falham alto (throw) se o modulo nao carregou — nenhum call-site interno
 *       mudou. `editor` passa a depender de `editor-sanitize` no `_pluginMap`
 *       (ozi-conf 3.0.1). `_isSafeColorValue` local removida (orfa apos a
 *       extracao, so tinha uso dentro do `_cleanNode` que migrou). Ferramenta
 *       `image` nova: popover com URL + upload real de arquivo
 *       (`data-ozi-editor-upload-url`, contrato `{status:'ok',url}`/
 *       `{status:'error',message}`, sem base64 inline). Sanitizador ganha `IMG`
 *       em ALLOWED_TAGS + remocao total do no quando `src` ausente/inseguro
 *       (elemento vazio, sem filhos pra "unwrap"); `alt` preservado sem
 *       validacao de conteudo. `_showClipboardWarning` generalizado para
 *       `_showWarning` (mesmo widget visual, reusado por erro de clipboard e
 *       de imagem/upload). MD: `image` ganha conversor real
 *       (`![alt](url)`) em ozi-editor-md.js 2.3.0. Tema `full` (html e md)
 *       ganha `image` no grupo `[link,unlink]`. Aceites dedicados:
 *       aceite-editor-sanitize.html (modulo isolado) + aceite-editor-fase3.html.
 *       [ajuste pos-revisao do usuario, mesma v4.4.0 — validado ao vivo antes
 *       do fechamento da fase] Popover `image` ganha campos `Largura`/`Altura`
 *       (px, atributos HTML nativos `width`/`height`, unitless — vazio deixa
 *       "auto", a regra CSS `height:auto` ja existente cobre). `_applyImageUrl`
 *       ganha params `width`/`height`; `onOpen` pre-popula os 4 campos
 *       (URL/Alt/Largura/Altura) ao reabrir sobre imagem existente. Sanitizador
 *       ganha `isSafeDimension()` (inteiro 1-5 digitos, sem `%`/unidade CSS).
 *       Clicar diretamente numa `<img>` do content agora abre o popover de
 *       edicao automaticamente (novo `_openPopover`, versao nao-toggle de
 *       `_togglePopover` — reclicar numa 2a imagem com o popover ja aberto
 *       ATUALIZA o conteudo pra ela em vez de fechar); `stopPropagation()`
 *       no handler evita que o "clique fora" do document feche o popover no
 *       mesmo evento (a `<img>` clicada nao esta dentro do wrap do trigger
 *       da toolbar).
 *   - v4.3.0: [FEAT] Fase 2 da nova leva de ferramentas (ver
 *       ozi-ui-docs/v2/roadmap/ozi-editor-nova-leva-ferramentas.md):
 *       Passo 0 — mecanica de popover (wrap+trigger+outside-click+aria-expanded,
 *       mutuamente exclusivo entre popovers abertos) extraida dos dropdowns de
 *       heading/classes para `_registerPopover`/`_togglePopover`/
 *       `_buildPopoverButton` (conteudo de heading/classes NAO mudou, so a
 *       camada de abrir/fechar/registro). 6 ferramentas novas:
 *       `unlink` (execCmd generico, mesmo caminho de strike/undo/redo);
 *       `link` (popover com campo de URL — `_isSafeUrl()` bloqueia esquemas
 *       fora de http/https/mailto/tel/relativo, em particular `javascript:`);
 *       `color`/`highlight` (popover com grade de swatches fixos —
 *       `document.execCommand('styleWithCSS', false, true)` antes de
 *       foreColor/hiliteColor, forcando `<span style>` em vez do `<font color>`
 *       legado que o Chromium produz sem isso — verificado empiricamente no
 *       Edge headless antes de implementar); `paste`/`pasteFmt` (acao imediata
 *       via Clipboard API — `navigator.clipboard.readText()`/`.read()` no
 *       proprio gesto de clique, plain-text ou HTML sanitizado; falha de
 *       permissao/API ausente e fail-open silencioso, so loga via `_dbg`).
 *       Sanitizador: `ALLOWED_TAGS` ganha `A`; `<a>` com `href` fora da
 *       whitelist de esquemas vira texto simples (unwrap, mesmo caminho de tag
 *       nao permitida); `style.color`/`backgroundColor` so sao preservados se
 *       baterem com a paleta fixa (`SWATCH_PALETTE`, comparados em hex E em
 *       rgb() normalizado, ja que e assim que o browser serializa o inline
 *       style) — defesa em profundidade, o sanitizador nao confia na UI (vale
 *       tambem para `setValue()`/paste nativo). Tema `full` (html) ganha
 *       `[link,unlink]`, `[color,highlight]`, `[paste,pasteFmt]`; tema `full`
 *       (md) ganha `link`/`unlink` (color/highlight seguem BLOCKED_IN_MD, sem
 *       sintaxe nativa). MD: `link` ganha conversor real em ozi-editor-md.js
 *       2.2.0 (`[texto](url)`). Aceite dedicado: aceite-editor-fase2.html.
 *       Fora de escopo desta fase (roadmap): skin `clarity` do editor, `image`
 *       e subdivisao do sanitizador (Fase 3).
 *   - v4.2.0: [FEAT] Fase 1 da nova leva de ferramentas (ver
 *       ozi-ui-docs/v2/roadmap — plano de 3 fases simples/media/pesada):
 *       6 ferramentas simples + contador. `strike` (execCmd generico
 *       strikeThrough), `justify` (via _applyTextAlign, mesmo padrao de
 *       left/center/right — sanitizador ja tinha 'justify' na lista de aligns
 *       permitidos, so nunca tinha tool pra usar), `quote` (_toggleQuote,
 *       mesmo padrao do _toggleHeading: troca p<->blockquote), `hr`
 *       (_insertHr, mesmo padrao do _insertTable), `undo`/`redo` (execCmd
 *       generico, tipo acao sem estado). Sanitizador: ALLOWED_TAGS ganha
 *       BLOCKQUOTE/HR/S; STRIKE (legado do execCommand em alguns navegadores)
 *       normalizado pra S via TAG_REPLACE, mesmo tratamento que B/I ja tinham.
 *       Contador de palavras/caracteres opt-in via `data-ozi-editor-counter`
 *       (greenfield, sem tocar execCommand/sanitizer). MD: strike/quote/hr
 *       ganham conversor real em ozi-editor-md.js 2.1.0 (~~/> /---, sintaxe
 *       nativa do Markdown); color/highlight (fase 2) ficam BLOCKED_IN_MD de
 *       proposito. Tema `full` (html e md) atualizado com as 6 ferramentas
 *       novas; demais temas (minimal/standard/blog/code) inalterados.
 *       6 icones SVG novos (strike/justify/quote/hr/undo/redo), extraidos
 *       do mockup Claude Design aprovado (ozi-ui-designer/OZI-UI/demo/
 *       ozi-editor.html) — mesmo padrao MDI ja usado nos icones existentes.
 *       Aceite dedicado: aceite-editor-fase1.html (zero falhas, regressao
 *       dos aceites pre-existentes tambem zero falhas).
 *       [ACHADO, nao corrigido — pre-existente, nao e regressao desta fase]
 *       getValue() logo apos um execCommand reflete o HTML BRUTO do
 *       contenteditable (ex.: <b>/<strike> em vez de <strong>/<s>) ate o
 *       proximo _sanitizeHtml (paste/setValue) — mesmo comportamento que
 *       bold/italic ja tinham antes desta fase; strike so herdou o padrao
 *       existente, nao introduziu uma inconsistencia nova.
 *   - v4.1.1: [FIX-I18N] 8 chaves de lang faltando nos dicionarios externos
 *       (editor.heading, editor.h1..h6, editor.classes, editor.clear, editor.unknown,
 *       editor.incompatible) — caiam no fallback interno em ingles hardcoded; pt-BR/es
 *       mostravam texto errado nesses botoes. Adicionadas em pt-BR/en/es. Removida a
 *       chave morta `editor.clearFormat` (nunca lida pelo codigo — o codigo le
 *       `editor.clear`). Achado original registrado no changelog da v4.1.0 (2026-08-20),
 *       corrigido agora. NAO corrigido: `editor.source.md` — o resolvedor de chaves do
 *       ozi-lang.js (`_resolve`, caminho pontilhado) exige que `editor.source` seja
 *       objeto para ter filho `.md`, mas `editor.source` e string (usada sozinha em
 *       modo html) — colisao estrutural, so resolve com mudanca de chave no codigo
 *       (ex.: `editor.sourceMd`), fora do escopo desta correcao de dicionario.
 *       Sem mudanca de logica/API.
 *   - v4.1.0: [DEBUG] Flag local `data-ozi-editor-log` (convenção `data-ozi-{plugin}-log`,
 *       espelha o zldLog do ozi-loaddata): método _dbg loga init()/destroy() deste widget
 *       com prefixo [OZI:editor#<uid>]; destroy() com console.trace p/ apontar quem chamou.
 *       Zero custo/ruído quando ausente/false; por instância. Atributo novo → MINOR (staged 2.3.0).
 *   - v4.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Zero jQuery. Build de UI via createElement; delegacao de eventos nativa
 *         em cada wrap (addEventListener + e.target.closest), rastreada por
 *         instancia para o destroy(). ':visible' -> checagem de style.display.
 *       - `.closest(sel, context)` 2-arg do jQuery -> Element.closest() nativo +
 *         guard content.contains() + normalizacao de text-node (nodeType 3).
 *       - Estado de init por-elemento migrado de $.data() para WeakMap (por type).
 *       - Fim do dual-dispatch: emitChange() emite SOMENTE CustomEvent via
 *         OZI.helpers.emit(). Payload passa a aderir ao contrato:
 *         { component:'ozi-editor', name:key, value, type, source }. Sem shim —
 *         nenhum consumidor jQuery-posicional de ozi:change do editor no Central RH
 *         (verificado: unico listener generico e nativo e filtra o editor fora).
 *       - Adicionados ozi:init (pos-init da instancia) e ozi:destroy (no destroy()).
 *         source: 'user' na interacao, 'api' em setValue/destroy.
 *       - Adapter ozi-validate: declara nativeElement:true e recebe Element nativo
 *         (padrao do ozi-select F2#4). registerConverters/init(md) deferido via
 *         flag _booted (sem a fila $(fn)); ozi-editor-md.js migrado em separado.
 *
 *   Historico anterior (jQuery):
 *   - v3.1.1 FIX-MD-BOOT; v3.1.0 FEAT-7 (data-ozi-editor-html/md); v2.5.x timing;
 *     v2.4 type html|md; v2.3 themes; v2.1 headings/classes/tools; v2.0.2 fixes.
 */

(function (window, document) {
    'use strict';

    // ─────────────────────────────────────────────
    // [0] GUARD — singleton
    // ─────────────────────────────────────────────

    // [3.x] hasOwnProperty, não window.OziEditor: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziEditor')) return;

    /* ─────────────────────────────────────────────
     * [1] REGISTRY E CONTADOR
     * ───────────────────────────────────────────── */

    var _counter = 0;

    // [3.x E3/B9] registro do core: instância por elemento; a chave vem do -html ou do -md
    var KEY_ATTRS = ['data-ozi-editor-html', 'data-ozi-editor-md'];
    var _registry = null;
    function _reg() {
        if (_registry) return _registry;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (h && typeof h.registry === 'function') _registry = h.registry(KEY_ATTRS, 'editor');
        return _registry;
    }

    var _booted       = false;
    var _pendingMdInit = false;

    // >>> manifest:runtime — fatia de execução de components/ozi-editor/ozi-editor.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-editor",
        "namespace": "editor",
        "attributes": [
            {"name": "data-ozi-editor-html", "type": "string"},
            {"name": "data-ozi-editor-md", "type": "string"},
            {"name": "data-ozi-editor-theme", "type": "string"},
            {"name": "data-ozi-editor-tools", "type": "string"},
            {"name": "data-ozi-editor-tools-{bp}", "type": "string"},
            {"name": "data-ozi-editor-tools-scroll", "type": "string"},
            {"name": "data-ozi-editor-tools-scroll-{bp}", "type": "string"},
            {"name": "data-ozi-editor-class", "type": "map"},
            {"name": "data-ozi-editor-upload-url", "type": "url"},
            {"name": "data-ozi-editor-uicolor", "type": "string", "default": "var(--ozi-color-primary, #3b82f6)"},
            {"name": "data-ozi-editor-placeholder", "type": "string", "default": "lang:editor.placeholder"},
            {"name": "data-ozi-editor-height", "type": "string", "default": "200px"},
            {"name": "data-ozi-editor-counter", "type": "bool", "default": false},
            {"name": "data-ozi-editor-maxlength", "type": "int", "min": 1},
            {"name": "data-ozi-editor-disabled", "type": "bool", "default": false},
            {"name": "data-ozi-editor-required", "type": "bool"},
            {"name": "data-ozi-editor-required-message", "type": "string", "default": "lang:common.required"},
            {"name": "data-ozi-editor-ctrl-enter", "type": "bool", "default": false},
            {"name": "data-ozi-editor-sanitize", "type": "enum", "default": "default", "values": ["default", "email"]},
            {"name": "data-ozi-editor-log", "type": "bool", "default": false},
            {"name": "data-ozi-editor-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:init", "detail": {"component": "'ozi-editor'", "name": "string", "value": "string", "type": "'html' | 'md'", "source": "'user' | 'api'"}},
            {"name": "ozi:change", "detail": {"component": "'ozi-editor'", "name": "string", "value": "string", "type": "'html' | 'md'", "source": "'user' | 'api'"}},
            {"name": "ozi:editor-sanitized", "detail": {"component": "'ozi-editor'", "name": "string", "value": "string", "type": "'html' | 'md'", "source": "'user' | 'api'", "input": "string", "sanitized": "string", "removed": "string[]", "renamed": "string[]", "profile": "'default' | 'email'"}},
            {"name": "ozi:editor-expand", "detail": {"component": "'ozi-editor'", "name": "string", "value": "string", "type": "'html' | 'md'", "source": "'user' | 'api'", "expanded": "boolean"}},
            {"name": "ozi:destroy", "detail": {"component": "'ozi-editor'", "name": "string", "value": "string", "type": "'html' | 'md'", "source": "'user' | 'api'"}}
        ],
        "api": ["init", "get", "getAll", "value", "disable", "enable", "expand", "collapse", "reload", "destroy", "insert", "getSelection", "registerCommandEngine", "registerConverters", "md", "inspect"],
        "slots": [],
        "value": "string",
        "internal": ["data-ozi-editor-collapse-id", "data-ozi-editor-collapse-panel", "data-ozi-editor-image-align", "data-ozi-editor-image-align-icon", "data-ozi-editor-image-align-pending", "data-ozi-editor-image-alt-input", "data-ozi-editor-image-apply", "data-ozi-editor-image-file-input", "data-ozi-editor-image-filename", "data-ozi-editor-image-height-input", "data-ozi-editor-image-remove", "data-ozi-editor-image-url-input", "data-ozi-editor-image-width-input", "data-ozi-editor-link-apply", "data-ozi-editor-link-input", "data-ozi-editor-link-remove", "data-ozi-editor-popover-id", "data-ozi-editor-popover-wrap", "data-ozi-editor-scroll-dir", "data-ozi-editor-swatch", "data-ozi-editor-swatch-custom", "data-ozi-editor-swatch-none", "data-ozi-editor-table-action", "data-ozi-editor-table-apply", "data-ozi-editor-table-col", "data-ozi-editor-table-cols", "data-ozi-editor-table-grid", "data-ozi-editor-table-header", "data-ozi-editor-table-panel", "data-ozi-editor-table-row", "data-ozi-editor-table-rows", "data-ozi-editor-table-size-label", "data-ozi-editor-tool", "data-ozi-editor-tool-blocked", "data-ozi-editor-tool-pending", "data-ozi-editor-toolbar-bp", "data-ozi-editor-toolbar-bp-until", "data-ozi-editor-type"]
    };
    // <<< manifest:runtime

    // registra a fatia no core: config resolvida, W001, inspect e OZI.manifest
    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    /* ─── avisos pelo core (D8): uma vez por chave, só em desenvolvimento ── */

    function _helpers() {
        return (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers
             : (window.OziHelpers && window.OziHelpers._devWarn ? window.OziHelpers : null);
    }

    function _devWarn(key, text) {
        var h = _helpers();
        if (h) h._devWarn('editor:' + key, text, 'editor');
    }

    function _renamed(oldName, newName) {
        var h = _helpers();
        if (h) h._renamed(oldName, newName, 'editor');
    }

    /* ─── configuração (lista de porte, item 2) ─────────────────────── */

    var TRUE_WORDS  = { 'true': 1, '1': 1, 'yes': 1, 'on': 1 };
    var FALSE_WORDS = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    // chave da config = nome do atributo sem o prefixo do plugin (como no core)
    function _keyOf(name) { return name.replace(/^data-ozi-[a-z]+-/, ''); }

    /** Valor de um atributo pelo tipo do manifesto (sem o core). */
    function _typedLocal(a, raw) {
        var v = String(raw == null ? '' : raw).trim();
        var fb = a['default'] === undefined ? null : a['default'];
        switch (a.type) {
            case 'bool':
                if (v === '' || TRUE_WORDS[v.toLowerCase()]) return true;
                return FALSE_WORDS[v.toLowerCase()] ? false : fb;
            case 'enum': return (a.values || []).indexOf(v) > -1 ? v : fb;
            default:     return v;
        }
    }

    /** Padrão `lang:chave` do manifesto vira o texto (o core faz o mesmo). */
    function _langDefault(v) {
        return (typeof v === 'string' && v.indexOf('lang:') === 0) ? _t(v.slice(5)) : v;
    }

    /**
     * Configuração do editor: core (atributo → pluginConf.editor[nome do atributo] → padrão; inválido avisa).
     * Sem o core (carga avulsa), lê os atributos com os mesmos padrões.
     * @returns {{ values: object, origin: object }}
     */
    function _config(el) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(el, 'editor', true) : null;
        if (!c) {
            c = { values: {}, origin: {} };
            (MANIFEST.attributes || []).forEach(function (d) {
                if (d.name.indexOf('{') > -1) return;
                var key = _keyOf(d.name);
                if (el.hasAttribute(d.name)) { c.values[key] = _typedLocal(d, el.getAttribute(d.name)); c.origin[key] = 'attribute'; return; }
                c.values[key] = d['default'] === undefined ? (d.type === 'bool' ? false : null) : d['default'];
                c.origin[key] = 'default';
            });
        }
        Object.keys(c.values).forEach(function (k) { c.values[k] = _langDefault(c.values[k]); });
        return c;
    }

    /** pluginConf.editor (oziConf({ components: { editor } })): opções que não são atributo (themes). */
    function _siteConf() {
        var c = window.OZI && window.OZI.conf;
        return (c && c.pluginConf && c.pluginConf.editor) || {};
    }

    /* ─── o <textarea> pelo acessor nativo ─────────────────────────────
       [3.x E1] com o controle do core, `textarea.value` passa pela API do editor (get = valor atual, set =
       setValue). Por dentro, o editor lê e grava o campo pelo acessor do protótipo, sem passar por ela. */
    var _taValue = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value');
    function _getRaw(ta) { return String(_taValue.get.call(ta) || ''); }
    function _setRaw(ta, v) { _taValue.set.call(ta, v == null ? '' : String(v)); }

    /* ─────────────────────────────────────────────
     * [2] HELPERS INTERNOS
     * ───────────────────────────────────────────── */

    function _h() { return (window.OZI && window.OZI.helpers) || {}; }

    function _trim(s) { return String(s || '').replace(/^\s+|\s+$/g, ''); }

    // [4.10.1, SEGURANCA] mesma origem da pagina? URL invalida = outra origem: sem token.
    function _sameOrigin(url) {
        try { return new URL(String(url || ''), window.location.href).origin === window.location.origin; }
        catch (e) { return false; }
    }

    function _t(key) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && lang.t) { var v = lang.t(key); if (v && v !== key) return v; }
        var fb = {
            'editor.bold':           'Bold',
            'editor.italic':         'Italic',
            'editor.underline':      'Underline',
            'editor.strike':         'Strikethrough',
            'editor.ul':             'List',
            'editor.ol':             'Numbered list',
            'editor.indent':         'Indent (Tab)',
            'editor.outdent':        'Outdent (Shift+Tab)',
            'editor.codeblock':      'Code',
            'editor.source':         'HTML source',
            'editor.sourceMd':       'Markdown source',
            'editor.table':          'Table',
            'editor.clear':          'Clear format',
            'editor.alignLeft':      'Align left',
            'editor.alignCenter':    'Center',
            'editor.alignRight':     'Align right',
            'editor.justify':        'Justify',
            'editor.quote':          'Quote',
            'editor.hr':             'Horizontal line',
            'editor.undo':           'Undo',
            'editor.redo':           'Redo',
            'editor.link':           'Link',
            'editor.unlink':         'Remove link',
            'editor.linkUrl':        'URL',
            'editor.color':          'Text color',
            'editor.highlight':      'Highlight color',
            'editor.paste':          'Paste',
            'editor.pasteFmt':       'Paste with formatting',
            /* as 9 chaves de imagem abaixo existem desde a Fase 3 (v4.4.0) mas
               nunca tinham entrado aqui — sem dicionario carregado o popover
               mostrava a propria chave. Corrigido na v4.7.0. */
            'editor.image':          'Image',
            'editor.imageUrl':       'URL',
            'editor.imageAlt':       'Alt text',
            'editor.imageWidth':     'Width',
            'editor.imageHeight':    'Height',
            'editor.imageUpload':    'Upload',
            'editor.imageUploading': 'Uploading…',
            'editor.imageUploadFailed': 'Could not upload the image.',
            'editor.imageInvalidUrl':   'Invalid image URL.',
            'editor.imageAlign':       'Alignment',
            'editor.imageAlignLeft':   'Left (text wraps)',
            'editor.imageAlignRight':  'Right (text wraps)',
            'editor.imageAlignCenter': 'Centered',
            'editor.imageAlignFree':   'Free position (drag)',
            /* tabela (v4.8.0) — a lição das 9 chaves de imagem acima: chave
               que não entra AQUI aparece literal quando não há dicionário */
            'editor.tableCols':      'Columns',
            'editor.tableRows':      'Rows',
            'editor.tableHeader':    'Header row',
            'editor.tableInsert':    'Insert',
            'editor.tableSize':      'cells',
            'editor.tableGrid':      'Table size',
            'editor.tableEdit':      'Edit table',
            'editor.tableRowAbove':  'Insert row above',
            'editor.tableRowBelow':  'Insert row below',
            'editor.tableColBefore': 'Insert column before',
            'editor.tableColAfter':  'Insert column after',
            'editor.tableRowRemove': 'Delete row',
            'editor.tableColRemove': 'Delete column',
            'editor.tableRemove':    'Delete table',
            'editor.apply':          'Apply',
            'editor.remove':         'Remove',
            'editor.none':           'None',
            'editor.customize':      'Customize',
            'editor.clipboardBlocked': 'Could not read the clipboard. Check the browser permission (address bar / site settings).',
            'editor.words':          'words',
            'editor.chars':          'characters',
            'editor.toolbar':        'Formatting',
            'editor.expand':         'Full screen',
            'editor.h1':             'Heading 1',
            'editor.h2':             'Heading 2',
            'editor.h3':             'Heading 3',
            'editor.h4':             'Heading 4',
            'editor.h5':             'Heading 5',
            'editor.h6':             'Heading 6',
            'editor.heading':        'Heading',
            'editor.classes':        'Styles',
            'editor.placeholder':    'Type here...',
            'editor.incompatible':   'Not available in this mode',
            'editor.unknown':        'Unknown tool',
            'editor.moreTools':      'More tools',
            'editor.fewerTools':     'Fewer tools',
            'editor.scrollPrev':     'Scroll back',
            'editor.scrollNext':     'Scroll forward',
            'common.required':       'Required field'
        };
        return fb[key] || key;
    }

    function _classMap(key, fallback) {
        var conf = window.OZI && window.OZI.conf;
        return (conf && conf.classMap && conf.classMap[key]) || fallback || '';
    }

    /* classList.add/remove aceitando string com multiplas classes (ex.: tailwind) */
    function _classListOp(el, classString, method) {
        if (!el || !classString) return;
        String(classString).trim().split(/\s+/).forEach(function (c) { if (c) el.classList[method](c); });
    }

    // [3.x B13] class:parte: classes do app numa parte (data-ozi-editor-class-{parte})
    function _part(node, owner, part) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        return h && h._partClass ? h._partClass(node, owner, 'data-ozi-editor-class-' + part) : node;
    }

    /* equivalente a $('<tag class>').attr({...}) */
    function _el(tag, className, attrs) {
        var e = document.createElement(tag);
        if (className) e.className = className;
        if (attrs) Object.keys(attrs).forEach(function (k) {
            if (attrs[k] !== undefined && attrs[k] !== null && attrs[k] !== false) e.setAttribute(k, attrs[k]);
        });
        return e;
    }

    /* jQuery :visible dos dropdowns — controlados por style.display inline */
    function _isShown(el) { return !!el && el.style.display !== 'none'; }

    function _emitEvent(el, name, detail) {
        var h = _h();
        if (h && typeof h.emit === 'function') { h.emit(el, name, detail); return; }
        if (typeof CustomEvent === 'function') el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail }));
    }

    /* [3.x] cor da UI: atributo → pluginConf.editor.uicolor → padrão do manifesto
       (`var(--ozi-color-primary, #3b82f6)`), pelo _config. O fallback `#3b82f6` não é enfeite: o valor é
       escrito INLINE no wrap (ver v4.8.0). O padrão saiu do ozi-conf e mora no manifesto. */

    /* soma profundidade de [ ] E { } num unico contador — nao da pra
       reaproveitar h.splitTopLevel do core aqui (so rastreia um par de
       delimitadores por chamada; uma virgula dentro de {...} precisa ficar
       protegida mesmo sem nenhum [ aberto). Local ao parser de toolbar,
       nao delega ao helper generico do core. */
    function _splitToolsToken(raw, sep) {
        var results = [], depth = 0, current = '';
        for (var i = 0; i < raw.length; i++) {
            var ch = raw[i];
            if (ch === '[' || ch === '{') depth++;
            if (ch === ']' || ch === '}') depth--;
            if (ch === sep && depth === 0) {
                if (current.trim()) results.push(current.trim());
                current = '';
            } else { current += ch; }
        }
        if (current.trim()) results.push(current.trim());
        return results;
    }

    /* ─────────────────────────────────────────────
     * [3] DEFAULT_TOOLS — padrao do autor por type
     * ───────────────────────────────────────────── */

    // [3.x E10] o padrão ganha desfazer/refazer (no início) e link (depois da formatação)
    var DEFAULT_TOOLS_HTML = '[undo,redo], [bold,italic,underline], link, [ul,ol], [left,center,right]; [heading,classes], table, clear, codeblock, source';
    var DEFAULT_TOOLS_MD   = '[undo,redo], [bold,italic], link, [ul,ol]; heading; codeblock, table; source';

    /* [v4.8.0 FIX] `justify` entrou aqui — tinha ficado de fora desde a Fase 1
       (v4.2.0), que o adicionou ao TOOL_META sem lembrar desta lista. Os
       irmaos left/center/right ja estavam bloqueados pelo mesmo motivo: sao
       alinhamento de PARAGRAFO, e o `htmlToMd` serializa <p> como texto puro,
       descartando o `text-align`. Sem o bloqueio, o botao aparecia habilitado
       no type md, aplicava o estilo no contenteditable e a conversao jogava
       fora — no-op silencioso, exatamente o que esta lista existe pra evitar. */
    var BLOCKED_IN_MD = { left: true, center: true, right: true, justify: true, clear: true, color: true, highlight: true };

    /* toolbar responsiva — min-width estilo Bootstrap (mesma tabela numerica,
       consistente com a direcao de breakpoint ja fechada com o usuario).
       Valores tambem documentados em --ozi-editor-bp-* no CSS (so como fonte
       citavel — @media nao aceita var() na condicao, os literais no CSS sao
       a fonte real, mantidos em sincronia manualmente). Ordem ascendente:
       usada tal qual pra computar "proximo breakpoint declarado". */
    var TOOLBAR_BREAKPOINTS = [
        { name: 'sm',  px: 576 },
        { name: 'md',  px: 768 },
        { name: 'lg',  px: 992 },
        { name: 'xl',  px: 1200 },
        { name: 'xxl', px: 1400 }
    ];

    var BUILT_IN_THEMES_HTML = {
        minimal:  '[bold,italic,underline]; source',
        standard: '[bold,italic,underline]; heading; [ul,ol]; codeblock,clear; source',
        full:     '[bold,italic,underline,strike], [ul,ol], [left,center,right,justify]; [heading,classes], [quote,hr], table, clear, [undo,redo], codeblock, source; [link,unlink,image], [color,highlight], [paste,pasteFmt]',
        blog:     '[bold,italic,underline]; heading; [ul,ol]; table,clear; classes,source',
        code:     '[bold,italic,underline]; codeblock,source'
    };

    var BUILT_IN_THEMES_MD = {
        minimal:  '[bold,italic]; source',
        standard: '[bold,italic], [ul,ol]; heading; codeblock; source',
        /* [v4.9.0] reorganizado a pedido do autor. Eram 5 linhas de toolbar
           (`;` = nova linha) pra 14 ferramentas — muita altura de barra pra
           pouca ferramenta por faixa. Agora sao 2 linhas agrupadas por
           familia, e o tema ganha 4 tokens que ja funcionavam no md mas
           estavam de fora do `full`: `undo`/`redo` e `paste`/`pasteFmt`.
           Nada foi removido. Como isto e tema BUILT-IN, quem usa
           `data-ozi-editor-theme="full"` num editor md ve a barra mudar —
           aditivo (so ganha botao), mas e mudanca visivel. */
        full:     '[undo,redo],[bold,italic,strike],[paste,pasteFmt],[ol,ul],[link,unlink];heading,table,image,[quote,hr],codeblock,source'
    };

    function _resolveTheme(name, devThemes, builtIn) {
        if (!name) return null;
        name = _trim(String(name));
        if (devThemes && devThemes[name]) return String(devThemes[name]);
        if (builtIn && builtIn[name])     return String(builtIn[name]);
        return null;
    }

    /* CONTRATO DE CONVERSORES — preenchido por ozi-editor-md.js */
    var _converters = { mdToHtml: null, htmlToMd: null };

    var SELECTOR = '[data-ozi-editor-html], [data-ozi-editor-md]';

    /* ─────────────────────────────────────────────
     * [4] METADADOS DAS FERRAMENTAS
     * ───────────────────────────────────────────── */

    var TOOL_META = {
        bold:      { labelKey: 'editor.bold',        icon: 'bold',      execCmd: 'bold' },
        italic:    { labelKey: 'editor.italic',       icon: 'italic',    execCmd: 'italic' },
        underline: { labelKey: 'editor.underline',    icon: 'underline', execCmd: 'underline' },
        strike:    { labelKey: 'editor.strike',       icon: 'strike',    execCmd: 'strikeThrough' },
        ul:        { labelKey: 'editor.ul',           icon: 'ul',        execCmd: 'insertUnorderedList' },
        ol:        { labelKey: 'editor.ol',           icon: 'ol',        execCmd: 'insertOrderedList' },
        indent:    { labelKey: 'editor.indent',       icon: 'indent',    execCmd: null },
        outdent:   { labelKey: 'editor.outdent',      icon: 'outdent',   execCmd: null },
        codeblock: { labelKey: 'editor.codeblock',    icon: 'codeblock', execCmd: null },
        source:    { labelKey: 'editor.source',       icon: 'source',    execCmd: null },
        table:     { labelKey: 'editor.table',        icon: 'table',     execCmd: null },
        clear:     { labelKey: 'editor.clear',        icon: 'clear',     execCmd: null },
        left:      { labelKey: 'editor.alignLeft',    icon: 'left',      execCmd: null },
        center:    { labelKey: 'editor.alignCenter',  icon: 'center',    execCmd: null },
        right:     { labelKey: 'editor.alignRight',   icon: 'right',     execCmd: null },
        justify:   { labelKey: 'editor.justify',      icon: 'justify',   execCmd: null },
        quote:     { labelKey: 'editor.quote',        icon: 'quote',     execCmd: null },
        hr:        { labelKey: 'editor.hr',           icon: 'hr',        execCmd: null },
        undo:      { labelKey: 'editor.undo',         icon: 'undo',      execCmd: 'undo' },
        redo:      { labelKey: 'editor.redo',         icon: 'redo',      execCmd: 'redo' },
        link:      { labelKey: 'editor.link',         icon: 'link',      execCmd: null },
        unlink:    { labelKey: 'editor.unlink',       icon: 'unlink',    execCmd: 'unlink' },
        color:     { labelKey: 'editor.color',        icon: 'color',     execCmd: null },
        highlight: { labelKey: 'editor.highlight',    icon: 'highlight', execCmd: null },
        image:     { labelKey: 'editor.image',        icon: 'image',     execCmd: null },
        paste:     { labelKey: 'editor.paste',        icon: 'paste',     execCmd: null },
        pasteFmt:  { labelKey: 'editor.pasteFmt',     icon: 'pastefmt',  execCmd: null },
        h1:        { labelKey: 'editor.h1',           icon: 'h1',        execCmd: null },
        h2:        { labelKey: 'editor.h2',           icon: 'h2',        execCmd: null },
        h3:        { labelKey: 'editor.h3',           icon: 'h3',        execCmd: null },
        h4:        { labelKey: 'editor.h4',           icon: 'h4',        execCmd: null },
        h5:        { labelKey: 'editor.h5',           icon: 'h5',        execCmd: null },
        h6:        { labelKey: 'editor.h6',           icon: 'h6',        execCmd: null },
        heading:   { labelKey: 'editor.heading',      icon: 'heading',   execCmd: null },
        classes:   { labelKey: 'editor.classes',      icon: 'classes',   execCmd: null },
        expand:    { labelKey: 'editor.expand',       icon: 'fullscreen', execCmd: null }   // [3.x E14]
    };

    /* [3.x E12] botões de estado (liga/desliga): levam aria-pressed. Os de menu (heading, classes) e de
       popover levam aria-haspopup/aria-expanded. */
    var PRESSABLE = { bold: 1, italic: 1, underline: 1, strike: 1, codeblock: 1, source: 1, quote: 1,
                      left: 1, center: 1, right: 1, justify: 1, expand: 1 };

    /* ─────────────────────────────────────────────
     * [5] PARSER DE LAYOUT DA TOOLBAR
     * ───────────────────────────────────────────── */

    function _parseToolsLayout(raw) {
        if (!raw) return [];
        return _splitToolsToken(raw, ';').map(function (row) {
            return { type: 'row', items: _parseToolsRow(row.trim()) };
        });
    }

    function _parseToolsRow(raw) {
        return _splitToolsToken(raw, ',').map(function (item) {
            item = item.trim();
            if (item.charAt(0) === '[' && item.charAt(item.length - 1) === ']') {
                var tools = item.slice(1, -1).split(',').map(function (t) { return t.trim(); }).filter(Boolean);
                return { type: 'group', tools: tools };
            }
            if (item.charAt(0) === '{' && item.charAt(item.length - 1) === '}') {
                return _parseCollapseItem(item.slice(1, -1));
            }
            return { type: 'tool', tool: item };
        });
    }

    /* grupo colapsavel { -,tool1,[grupo],tool2 } / { +,... } — primeiro
       token e o estado padrao (- fechado, + aberto; sem marcador = fechado,
       default mais seguro), o resto e uma sub-estrutura de layout completa e
       RECURSIVA (aceita [grupo]/,/; como qualquer string de toolbar normal).
       {} dentro de [grupo] nao e suportado (grupo continua parser plano) —
       cai no fallback de "tool desconhecido" (botao "?" desabilitado),
       comportamento seguro e consistente com qualquer token nao reconhecido
       hoje. {} aninhado dentro de outro {} nao quebra tecnicamente (a
       recursao permite), mas nao e um caso testado/suportado nesta rodada. */
    function _parseCollapseItem(inner) {
        var m = /^\s*([+-])\s*[,;]?\s*([\s\S]*)$/.exec(inner);
        var defaultOpen = m ? (m[1] === '+') : false;
        var rest        = m ? m[2] : inner;
        return { type: 'collapse', defaultOpen: defaultOpen, layout: _parseToolsLayout(rest) };
    }

    /* ─────────────────────────────────────────────
     * [6] PARSER DE CLASSES CUSTOMIZADAS
     * ───────────────────────────────────────────── */

    function _parseClassDefs(raw) {
        if (!raw) return [];
        return String(raw).split(',').map(function (part) {
            part = part.trim();
            if (!part) return null;
            var idx = part.indexOf(':');
            if (idx > -1) return { cls: part.slice(0, idx).trim(), label: part.slice(idx + 1).trim() };
            return { cls: part, label: part };
        }).filter(Boolean);
    }

    /* ─────────────────────────────────────────────
     * [7] SANITIZACAO DE HTML — delegado a ozi-editor-sanitize.js (Fase 3,
     * extracao do sanitizador como modulo isolado testavel; ver
     * ozi-ui-docs/v3/roadmap/ozi-editor-subdivisao.md). Wrappers finos
     * mantem os mesmos nomes/chamadas internas de antes da extracao — nenhum
     * call-site precisou mudar. Falha ALTO (throw) se o modulo nao carregou:
     * sanitizacao e codigo de seguranca, preferivel quebrar visivel a rodar
     * sem sanitizar.
     * ───────────────────────────────────────────── */

    function _sanitizerModule() {
        // [3.x B37] pelo OZI.modules (o window.OziEditorSanitize virou apelido com aviso)
        var mod = window.OZI && window.OZI.modules && window.OZI.modules.editorSanitize;
        if (!mod) {
            throw new Error('[OZI:editor] ozi-editor-sanitize.js nao carregado. ' +
                'Declare deps:["editor-sanitize"] no ozi-conf ou carregue o script antes do ozi-editor.js.');
        }
        return mod;
    }

    /* ─────────────────────────────────────────────
     * [5c] MOTOR DE COMANDOS (3.x, #52 E5; autor 12/12)
     * Toda formatação passa por aqui: `exec(cmd, value)` e `state(cmd)`. O motor da 3.0 é o nativo
     * (`document.execCommand`/`queryCommandState`). Um motor registrado por
     * `OZI.components.editor.registerCommandEngine({ exec, state })` vale para todos os editores e pode ser
     * PARCIAL: quando devolve `undefined`, o comando cai no nativo (troca por partes, ex.: Selection/Range).
     * `ctx` = { editor, content } (a instância e a área editável).
     * ───────────────────────────────────────────── */

    var _nativeEngine = {
        exec: function (cmd, value) {
            // highlight: o Chromium/Safari têm hiliteColor; quem não tem usa backColor
            if (cmd === 'hiliteColor') {
                var ok = false;
                try { ok = document.queryCommandSupported('hiliteColor'); } catch (e) {}
                if (!ok) cmd = 'backColor';
            }
            return document.execCommand(cmd, false, value === undefined ? null : value);
        },
        state: function (cmd) {
            try { return document.queryCommandState(cmd); } catch (e) { return false; }
        }
    };
    var _engine = null;

    function _engineCall(kind, cmd, value, ctx) {
        if (_engine && typeof _engine[kind] === 'function') {
            var r;
            try { r = kind === 'exec' ? _engine.exec(cmd, value, ctx) : _engine.state(cmd, ctx); }
            catch (e) {
                _devWarn('engine:' + kind + ':' + cmd, {
                    'pt-BR': 'o motor de comandos registrado falhou em ' + kind + '("' + cmd + '"): ' + e.message + '. Usando o nativo.',
                    en:      'the registered command engine failed on ' + kind + '("' + cmd + '"): ' + e.message + '. Using the native one.',
                    es:      'el motor de comandos registrado falló en ' + kind + '("' + cmd + '"): ' + e.message + '. Usando el nativo.'
                });
                r = undefined;
            }
            if (r !== undefined) return !!r;
        }
        return kind === 'exec' ? !!_nativeEngine.exec(cmd, value) : !!_nativeEngine.state(cmd);
    }

    function _sanitizeHtml(html, profile, classes) { return _sanitizerModule().sanitizeHtml(html, { profile: profile, classes: classes }); }
    function _isSafeUrl(url)     { return _sanitizerModule().isSafeUrl(url); }

    /* ─────────────────────────────────────────────
     * [7b] SEGURANCA — paleta de cor (grade de swatches, UI)
     * (validacao de FORMA de cor tambem foi pro modulo do sanitizador —
     * _isSafeColorValue nao tem mais uso aqui, so dentro dele)
     * ───────────────────────────────────────────── */

    /* paleta fixa — grade 10x6 (60 cores): 10 matizes x 6 tons (claro->escuro),
       a pedido do usuario (revisao pos-Fase 2, referencia visual trazida por
       ele). Escala nos mesmos moldes dos tokens --ozi-color-gray-* ja usados
       no projeto (Tailwind-like: 100/200/400/600/800/900). Ordem do array e
       "linha a linha" (10 matizes por linha, 6 linhas) de proposito — o CSS
       grid de 10 colunas preenche nessa ordem, formando 1 coluna por matiz
       (mais clara em cima, mais escura embaixo), igual a referencia. */
    var SWATCH_PALETTE = [
        // tom 100 (mais claro)
        { hex: '#f3f4f6', labelKey: 'gray-100' },   { hex: '#fee2e2', labelKey: 'red-100' },
        { hex: '#ffedd5', labelKey: 'orange-100' }, { hex: '#fef3c7', labelKey: 'amber-100' },
        { hex: '#dcfce7', labelKey: 'green-100' },  { hex: '#ccfbf1', labelKey: 'teal-100' },
        { hex: '#dbeafe', labelKey: 'blue-100' },   { hex: '#e0e7ff', labelKey: 'indigo-100' },
        { hex: '#f3e8ff', labelKey: 'purple-100' }, { hex: '#fce7f3', labelKey: 'pink-100' },
        // tom 200
        { hex: '#e5e7eb', labelKey: 'gray-200' },   { hex: '#fecaca', labelKey: 'red-200' },
        { hex: '#fed7aa', labelKey: 'orange-200' }, { hex: '#fde68a', labelKey: 'amber-200' },
        { hex: '#bbf7d0', labelKey: 'green-200' },  { hex: '#99f6e4', labelKey: 'teal-200' },
        { hex: '#bfdbfe', labelKey: 'blue-200' },   { hex: '#c7d2fe', labelKey: 'indigo-200' },
        { hex: '#e9d5ff', labelKey: 'purple-200' }, { hex: '#fbcfe8', labelKey: 'pink-200' },
        // tom 400
        { hex: '#9ca3af', labelKey: 'gray-400' },   { hex: '#f87171', labelKey: 'red-400' },
        { hex: '#fb923c', labelKey: 'orange-400' }, { hex: '#fbbf24', labelKey: 'amber-400' },
        { hex: '#4ade80', labelKey: 'green-400' },  { hex: '#2dd4bf', labelKey: 'teal-400' },
        { hex: '#60a5fa', labelKey: 'blue-400' },   { hex: '#818cf8', labelKey: 'indigo-400' },
        { hex: '#c084fc', labelKey: 'purple-400' }, { hex: '#f472b6', labelKey: 'pink-400' },
        // tom 600
        { hex: '#4b5563', labelKey: 'gray-600' },   { hex: '#dc2626', labelKey: 'red-600' },
        { hex: '#ea580c', labelKey: 'orange-600' }, { hex: '#d97706', labelKey: 'amber-600' },
        { hex: '#16a34a', labelKey: 'green-600' },  { hex: '#0d9488', labelKey: 'teal-600' },
        { hex: '#2563eb', labelKey: 'blue-600' },   { hex: '#4f46e5', labelKey: 'indigo-600' },
        { hex: '#9333ea', labelKey: 'purple-600' }, { hex: '#db2777', labelKey: 'pink-600' },
        // tom 800
        { hex: '#1f2937', labelKey: 'gray-800' },   { hex: '#991b1b', labelKey: 'red-800' },
        { hex: '#9a3412', labelKey: 'orange-800' }, { hex: '#92400e', labelKey: 'amber-800' },
        { hex: '#166534', labelKey: 'green-800' },  { hex: '#115e59', labelKey: 'teal-800' },
        { hex: '#1e40af', labelKey: 'blue-800' },   { hex: '#3730a3', labelKey: 'indigo-800' },
        { hex: '#6b21a8', labelKey: 'purple-800' }, { hex: '#9d174d', labelKey: 'pink-800' },
        // tom 900 (mais escuro)
        { hex: '#111827', labelKey: 'gray-900' },   { hex: '#7f1d1d', labelKey: 'red-900' },
        { hex: '#7c2d12', labelKey: 'orange-900' }, { hex: '#78350f', labelKey: 'amber-900' },
        { hex: '#14532d', labelKey: 'green-900' },  { hex: '#134e4a', labelKey: 'teal-900' },
        { hex: '#1e3a8a', labelKey: 'blue-900' },   { hex: '#312e81', labelKey: 'indigo-900' },
        { hex: '#581c87', labelKey: 'purple-900' }, { hex: '#831843', labelKey: 'pink-900' }
    ];

    /* ─────────────────────────────────────────────
     * [7c] FERRAMENTAS EM MÓDULO — table e image (3.x, #52 E8; autor 15/12)
     *
     * Cada uma mora num arquivo próprio (ozi-editor-table.js, ozi-editor-image.js), carregado só quando
     * uma toolbar a declara. Dois caminhos: a chave `editor-table`/`editor-image` no @oziScripts/oziConf
     * traz o arquivo já no carregamento; sem ela, o editor pede o arquivo na hora, na mesma pasta e com o
     * mesmo `?v=` do próprio <script> (sem o `?v=`, depois de uma atualização o navegador poderia juntar o
     * editor novo com o módulo velho do cache). Até o módulo chegar, o botão fica no lugar, desabilitado,
     * e liga sozinho. Textos e CSS continuam aqui (autor, 15/12).
     * O módulo se registra por `_registerTool(nome, factory)` (interno, fora da doc) e recebe o `kit` com
     * o protótipo e os helpers que usa. Tabela e imagem que já estão no conteúdo aparecem e saem iguais
     * sem o módulo: o sanitizador é do núcleo.
     * ───────────────────────────────────────────── */

    var TOOL_MODULES = { table: 'editor-table', image: 'editor-image' };   // ferramenta → chave do _pluginMap
    var _tools     = {};   // ferramenta → { build, bind, icons } do módulo carregado
    var _requested = {};   // ferramenta → já pedida

    // src do próprio ozi-editor.js como está escrito na tag (o carregador do ozi.js compara assim)
    var _selfSrc = (function () {
        var s = document.currentScript;
        return (s && s.getAttribute('src')) || null;
    })();

    function _toolKit() {
        return { proto: OziEditor.prototype, el: _el, t: _t, trim: _trim, h: _h,
                 isSafeUrl: _isSafeUrl, sameOrigin: _sameOrigin, isShown: _isShown };
    }

    /** URL do módulo: ao lado do ozi-editor.js (mesmo `?v=`); sem o src, pelo urlBase + _pluginMap. */
    function _toolUrl(tool) {
        var file = 'ozi-editor-' + tool + '.js';
        var re   = /ozi-editor\.js(?=[?#]|$)/;
        if (_selfSrc && re.test(_selfSrc)) return _selfSrc.replace(re, file);
        var c    = window.OziConf;
        var map  = (c && typeof c.getPluginMap === 'function') ? c.getPluginMap() : null;
        var def  = map && map[TOOL_MODULES[tool]];
        var oc   = window.OZI && window.OZI.conf;
        var base = oc && oc.core && oc.core.urlBase;
        if (!def || !def.js || !base) return null;
        return String(base).replace(/\/?$/, '/') + def.js;
    }

    function _toolMissing(tool, url, reason) {
        var key = TOOL_MODULES[tool], where = url ? ' (' + url + ')' : '', why = reason ? ': ' + reason : '';
        _devWarn('tool-module:' + tool, {
            'pt-BR': 'o módulo da ferramenta "' + tool + '" não carregou' + where + why + '. O botão fica desabilitado. ' +
                     'Inclua a chave "' + key + '" no @oziScripts/oziConf ou confira o caminho.',
            en:      'the module of the "' + tool + '" tool did not load' + where + why + '. The button stays disabled. ' +
                     'Add the "' + key + '" key to @oziScripts/oziConf or check the path.',
            es:      'el módulo de la herramienta "' + tool + '" no se cargó' + where + why + '. El botón queda deshabilitado. ' +
                     'Incluya la clave "' + key + '" en @oziScripts/oziConf o revise la ruta.'
        });
    }

    /** Pede o módulo uma vez. Se a tag dele já está na página (carregador, @oziScripts), espera por ela. */
    function _requireTool(tool) {
        if (_tools[tool] || _requested[tool]) return;
        _requested[tool] = true;

        var url = _toolUrl(tool);
        if (!url) { _toolMissing(tool, null); return; }

        var file = 'ozi-editor-' + tool + '.js';
        var tags = document.getElementsByTagName('script');
        for (var i = 0; i < tags.length; i++) {
            if ((tags[i].getAttribute('src') || '').indexOf(file) > -1) {
                tags[i].addEventListener('error', function () { _toolMissing(tool, url); });
                return;
            }
        }

        // D10: arquivo da biblioteca pelo OZI.assets quando ele existe (ozi.js); o @oziScripts não o carrega
        var assets = window.OZI && window.OZI.assets;
        if (assets && typeof assets.loadJS === 'function') {
            assets.loadJS(url, false).catch(function () { _toolMissing(tool, url); });
            return;
        }
        var sc = document.createElement('script');
        sc.src = url;
        sc.onerror = function () { _toolMissing(tool, url); };
        (document.head || document.documentElement).appendChild(sc);
    }

    /** Chamado pelo módulo ao rodar. Os editores já montados trocam o botão guardado pelo de verdade. */
    function _registerTool(tool, factory) {
        if (!TOOL_MODULES[tool] || _tools[tool] || typeof factory !== 'function') return;
        var def;
        try { def = factory(_toolKit()); }
        catch (e) { _toolMissing(tool, null, e.message); return; }
        if (!def || typeof def.build !== 'function' || typeof def.bind !== 'function') { _toolMissing(tool, null, 'build/bind'); return; }
        _tools[tool] = def;
        var reg = _reg();
        (reg ? reg.getAll() : []).forEach(function (inst) { inst._upgradeTool(tool); });
    }

    /* ─────────────────────────────────────────────
     * [8] CONSTRUCTOR
     * ───────────────────────────────────────────── */

    function OziEditor(element) {
        this.textarea = element;

        /* [FEAT-7] detecta type pelo atributo presente */
        var keyHtml = this.textarea.getAttribute('data-ozi-editor-html');
        var keyMd   = this.textarea.getAttribute('data-ozi-editor-md');

        if (keyHtml !== null) {
            this.editorType = 'html';
            this.key        = _trim(String(keyHtml));
        } else if (keyMd !== null) {
            this.editorType = 'md';
            this.key        = _trim(String(keyMd));
        } else {
            throw new Error(
                '[OZI:editor] Atributo obrigatório ausente.\n' +
                'Use data-ozi-editor-html="key" ou data-ozi-editor-md="key"'
            );
        }

        if (!this.key) {
            throw new Error('[OZI:editor] Chave obrigatória.\nExemplo: data-ozi-editor-html="descricao"');
        }

        this.uid = 'ozi-editor-' + (++_counter);

        // [3.x] configuração pelo core: atributo → pluginConf.editor → padrão do manifesto
        var cfg = _config(this.textarea), cv = cfg.values, co = cfg.origin;
        this.config = cfg;
        var site = _siteConf();

        // temas próprios: pluginConf.editor.themes = { html: { nome: 'layout' }, md: { … } }
        var _devThemesByType = site.themes;
        var _devThemes       = _devThemesByType && _devThemesByType[this.editorType];
        var _builtIn         = this.editorType === 'md' ? BUILT_IN_THEMES_MD : BUILT_IN_THEMES_HTML;

        // [3.x] defaultTheme/defaultTools da 2.x: valem como theme/tools do site, com aviso
        var _defTheme = co.theme === 'pluginConf' ? cv.theme : null;
        var _defTools = co.tools === 'pluginConf' ? cv.tools : null;
        if (site.defaultTheme != null) {
            _renamed("oziConf({ components: { editor: { defaultTheme } } })", "oziConf({ components: { editor: { theme } } })");
            if (_defTheme == null) _defTheme = site.defaultTheme;
        }
        if (site.defaultTools != null) {
            _renamed("oziConf({ components: { editor: { defaultTools } } })", "oziConf({ components: { editor: { tools } } })");
            if (_defTools == null) _defTools = site.defaultTools;
        }

        var _themeStr    = co.theme === 'attribute' ? _resolveTheme(cv.theme, _devThemes, _builtIn) : null;
        var _defThemeStr = _resolveTheme(_defTheme, _devThemes, _builtIn);
        var _defaultTools = this.editorType === 'md' ? DEFAULT_TOOLS_MD : DEFAULT_TOOLS_HTML;

        this.toolsRaw =
            _themeStr                                          ||  /* 1. theme no elemento */
            (co.tools === 'attribute' ? cv.tools : null)       ||  /* 2. tools direto */
            _defThemeStr                                       ||  /* 3. theme do site */
            _defTools                                          ||  /* 4. tools do site */
            _defaultTools;                                          /* 5. fallback por type */

        this.height      = cv.height || '200px';
        this.placeholder = cv.placeholder || _t('editor.placeholder');
        /* image: upload real so existe se o host declarar o endpoint — sem
           isso a secao de upload do popover nem e construida (ver
           _buildImageButton) */
        this.uploadUrl   = cv['upload-url'] || null;
        /* [v4.8.0 FIX] o fallback `#3b82f6` nao e enfeite: este valor e
           escrito INLINE no wrap (_buildUI), e estilo inline vence a regra do
           CSS — que ja declarava `var(--ozi-color-primary, #3b82f6)` com
           fallback justamente pra isso. Sem repeti-lo aqui, um host que nao
           linkou `themes/<tema>/tokens.css` deixava `--ozi-color-primary`
           indefinida, `--ozi-editor-uicolor` computava pra guaranteed-invalid
           e TODA regra que dependia dela sumia em silencio (o anel de foco do
           content, a borda do botao de alinhamento ativo). Passou despercebido
           enquanto so afetava detalhe de contorno; a grade do seletor de
           tabela usa essa cor como FUNDO e o botao Inserir a usa com texto
           branco — sem ela, o retangulo aceso nao acende e o botao fica branco
           no branco. Medido num probe headless antes de corrigir. */
        this.uicolor     = cv.uicolor || 'var(--ozi-color-primary, #3b82f6)';

        // [3.x B13] também o `disabled` nativo: sem isto a pessoa digitava num campo que o navegador não envia
        this.isDisabled      = !!cv.disabled || this.textarea.matches(':disabled');
        this._offSeen        = this.isDisabled;
        /* [3.x B26] obrigatório: o próprio atributo ou o genérico `data-ozi-required` (vazio liga, "false"
           desliga). O adapter do validate pergunta por `isRequired`; nada é espelhado no textarea. */
        this.required        = !!cv.required;
        // [3.x] `data-ozi-editor-log` grava no histórico do OZI.inspect (só em desenvolvimento)
        this.debug           = !!cv.log;
        /* [v4.10.0, OZI-16] perfil do sanitizador. Valor desconhecido: o core avisa (desenvolvimento) e
           o padrão do manifesto ("default") vale. */
        this.sanitizeProfile = cv.sanitize || 'default';
        this.lastSanitize    = null;
        this.requiredMessage = cv['required-message'] || _t('common.required');

        this.classDefs   = _parseClassDefs(cv['class'] || '');
        /* [3.x E11] limite do texto visível: não trava a digitação; o contador liga sozinho ("120/500") e o
           validate barra o envio. Com -counter também, as palavras vêm antes. */
        var _max = parseInt(cv.maxlength, 10);
        this.maxLength   = _max > 0 ? _max : null;
        this.showWords   = !!cv.counter;
        this.showCounter = this.showWords || !!this.maxLength;
        // [3.x E13] Ctrl+Enter (⌘+Enter no Mac) envia o <form> pelo requestSubmit (o validate roda)
        this.ctrlEnter   = !!cv['ctrl-enter'];
        this.isExpanded  = false;   // [3.x E14]

        /* toolbar responsiva — data-ozi-editor-tools-{sm,md,lg,xl,xxl}, cada
           uma uma string de layout COMPLETA e independente (nao um delta da
           base), min-width estilo Bootstrap: -sm vale da largura sm pra
           cima. So le atributo direto (nao passa pela prioridade de
           tema/conf do toolsRaw acima — breakpoint e sempre por atributo). */
        var _elRef = this.textarea;
        /* modo Scroll (retomado 2026-08-31) — data-ozi-editor-tools-scroll[-{bp}]
           e combinavel com os breakpoints normais: cada nivel escolhe wrap ou
           scroll independentemente. Filtro e OR (um nivel pode existir SO via
           -scroll-{bp}, sem o -{bp} wrap correspondente); conflito no mesmo
           nivel (os dois declarados) resolve com scroll vencendo (opt-in
           explicito > fallback implicito) — nao precisa validar/travar. */
        this.toolsScrollBase = _elRef.getAttribute('data-ozi-editor-tools-scroll') || null;
        this.toolsBreakpoints = TOOLBAR_BREAKPOINTS
            .map(function (bp) {
                var wrapRaw   = _elRef.getAttribute('data-ozi-editor-tools-' + bp.name);
                var scrollRaw = _elRef.getAttribute('data-ozi-editor-tools-scroll-' + bp.name);
                if (!wrapRaw && !scrollRaw) return null;
                return scrollRaw
                    ? { bp: bp.name, raw: scrollRaw, mode: 'scroll' }
                    : { bp: bp.name, raw: wrapRaw,   mode: 'wrap' };
            })
            .filter(Boolean);

        this.isSourceMode = false;
        this._savedRange  = null;
        this._listeners   = [];
        this._popovers    = [];
        /* seq. incremental de id de popover — cada tool com popover
           (heading/classes/link/color/highlight/image) pode aparecer em mais
           de uma variante de breakpoint simultaneamente no DOM (toolbar
           responsiva); id unico evita que _registerPopover/_popoverEntry
           colidam por nome bruto do tool (armadilha corrigida antes de
           introduzir a feature que a tornaria realista, ver
           _buildPopoverButton/_buildHeadingButton/_buildClassesButton) */
        this._popoverSeq  = 0;
        this._collapseSeq = 0;
        this._scrollTracks = [];   /* { track, prevBtn, nextBtn } por track em modo Scroll */

        this.wrap             = null;
        this.toolbar          = null;
        this.content          = null;
        this.source           = null;
        this.feedback         = null;
        this.counter          = null;
    }

    /* rastreia listeners para remocao no destroy */
    /* `opts` (v4.7.1) so e usado pelo reposicionamento de popover flutuante,
       que precisa de CAPTURE: o evento `scroll` nao borbulha, entao um
       listener normal no window nao enxerga o scroll do proprio
       `.ozi-editor-content` nem o de qualquer container do host. O mesmo
       valor e devolvido ao removeEventListener no destroy (capture faz parte
       da identidade do listener — sem isso ele nao seria removido). */
    OziEditor.prototype._on = function (target, type, handler, opts) {
        target.addEventListener(type, handler, opts);
        this._listeners.push({ target: target, type: type, handler: handler, opts: opts });
    };

    /* ─────────────────────────────────────────────
     * [9] LIFECYCLE
     * ───────────────────────────────────────────── */

    // [3.x] `data-ozi-editor-log` grava no histórico único do OZI.inspect (OziInspect._record, só em
    // desenvolvimento), no lugar do console da 2.x. `withCaller` guarda quem chamou (o destroy vindo do host).
    OziEditor.prototype._log = function (name, data, withCaller) {
        if (!this.debug) return;
        var ins = (window.OZI && window.OZI.inspect) || window.OziInspect;
        if (!ins || typeof ins._record !== 'function') return;
        var entry = { name: name };
        if (data) Object.keys(data).forEach(function (k) { entry[k] = data[k]; });
        if (withCaller) {
            var stack = String((new Error()).stack || '').split('\n').slice(2, 5).map(function (l) { return l.trim(); });
            entry.caller = stack.join(' | ');
        }
        ins._record(this.textarea, entry);
    };

    /** Valor do campo (o <textarea>, pelo acessor nativo). */
    OziEditor.prototype._raw = function () { return _getRaw(this.textarea); };

    /** detail do contrato comum (+ extra). */
    OziEditor.prototype._detail = function (source, extra) {
        var d = { component: 'ozi-editor', name: this.key, value: this._raw(), type: this.editorType, source: source || 'user' };
        if (extra) Object.keys(extra).forEach(function (k) { d[k] = extra[k]; });
        return d;
    };

    /** [3.x E5] Comando de formatação pelo motor (registrado → nativo). */
    OziEditor.prototype._exec = function (cmd, value) {
        return _engineCall('exec', cmd, value, { editor: this, content: this.content });
    };

    /** [3.x E5] Estado de um comando (negrito ativo etc.) pelo motor. */
    OziEditor.prototype._state = function (cmd) {
        return _engineCall('state', cmd, undefined, { editor: this, content: this.content });
    };

    // [3.x B13] bloqueado não é cobrado (como no select): a pessoa não teria como corrigir
    OziEditor.prototype.isRequired = function () {
        if (this.isDisabled) return false;
        if (this.required) return true;
        var g = this.textarea.getAttribute('data-ozi-required');
        return g !== null && !FALSE_WORDS[String(g).trim().toLowerCase()];
    };

    OziEditor.prototype.init = function () {
        if (this._mounted) return;
        this._mounted = true;
        this._boundTools = {};

        this._log('editor:init', { key: this.key, type: this.editorType });
        this._buildUI();
        this._loadIcons();
        this._syncFromTextarea();
        this._bindEvents();
        this._bindField();
        // [3.x E8] ferramentas em módulo que esta toolbar usa e que já chegaram
        var self = this;
        Object.keys(_tools).forEach(function (tool) {
            if (self.toolbar.querySelector('[data-ozi-editor-tool="' + tool + '"]:not([data-ozi-editor-tool-pending])')) self._bindTool(tool);
        });
        this._updateToolbarState();
        this._updateCounter();

        /* modo Scroll: so registra listener de scroll/resize se a instancia
           realmente usa o modo (zero overhead nas demais) */
        if (this._scrollTracks && this._scrollTracks.length) {
            this._bindScrollTrackEvents();
            this._updateScrollArrows();
        }

        if (this.isDisabled) this._setDisabled(true);
        this._rovingSync();   // [3.x E12] uma parada de Tab na toolbar

        // [3.x E13] o atalho envia o <form> do campo: sem form, avisa uma vez e fica sem efeito
        if (this.ctrlEnter && !(this.textarea.form || this.textarea.closest('form'))) {
            _devWarn('ctrl-enter:' + (this.key || ''), {
                'pt-BR': 'data-ozi-editor-ctrl-enter em "' + (this.key || '') + '", mas o campo não está dentro de um <form>: o Ctrl+Enter não faz nada.',
                en:      'data-ozi-editor-ctrl-enter on "' + (this.key || '') + '", but the field is not inside a <form>: Ctrl+Enter does nothing.',
                es:      'data-ozi-editor-ctrl-enter en "' + (this.key || '') + '", pero el campo no está dentro de un <form>: Ctrl+Enter no hace nada.'
            });
        }

        // [3.x E3] instância por elemento
        var reg = _reg();
        if (reg) {
            reg.set(this.textarea, this);
            reg.warnSameForm(this.textarea);   // mesma chave no mesmo <form>: monta, mas avisa
        }
        _control(this.textarea);
        _own(this, true);

        _emitEvent(this.textarea, 'ozi:init', this._detail('api'));
    };

    /**
     * [3.x B13] O que é do <textarea> e a área de edição tem que seguir: o clique no <label> (o navegador o repassa como
     * `click` no campo, que está escondido e não recebe foco), o nome e a dica, e o desabilitado.
     */
    OziEditor.prototype._bindField = function () {
        var self = this, ta = this.textarea;
        this._syncName();
        this._on(ta, 'click', function () {
            if (!self.isDisabled) (self.isSourceMode ? self.source : self.content).focus();
        });
        this._fieldObserver = new MutationObserver(function () {
            var off = !!_config(ta).values.disabled || ta.matches(':disabled');
            if (off === self._offSeen) return;   // só o que mudou no campo: o disable() da API continua valendo
            self._offSeen = off;
            self._setDisabled(off);
        });
        this._fieldObserver.observe(ta, { attributes: true, attributeFilter: ['disabled', 'data-ozi-editor-disabled'] });
    };

    /** [3.x B13] Nome e descrição do <textarea> na área de edição e no modo código. */
    OziEditor.prototype._syncName = function () {
        var ta = this.textarea, wrap = this.wrap, labels = Array.prototype.slice.call(ta.labels || []);
        var by = ta.getAttribute('aria-labelledby'), name = ta.getAttribute('aria-label');
        if (!by && !name && labels.length) {
            // label com id: referência viva; sem id (ou em volta do editor), o texto dele
            if (labels.every(function (l) { return l.id && !l.contains(wrap); })) by = labels.map(function (l) { return l.id; }).join(' ');
            else name = labels.map(function (l) {
                var c = l.cloneNode(true);
                Array.prototype.forEach.call(c.querySelectorAll('.ozi-editor-wrap, textarea, script'), function (n) { n.remove(); });
                return c.textContent.replace(/\s+/g, ' ').trim();
            }).filter(Boolean).join(' ');
        }
        var desc = [ta.getAttribute('aria-describedby'), this.content.hasAttribute('aria-invalid') ? this.feedback.id : null].filter(Boolean).join(' ');
        [this.content, this.source].forEach(function (el) {
            [['aria-labelledby', by], ['aria-label', by ? null : name], ['aria-describedby', desc]].forEach(function (a) {
                if (a[1]) el.setAttribute(a[0], a[1]); else el.removeAttribute(a[0]);
            });
        });
    };

    OziEditor.prototype.destroy = function () {
        if (!this._mounted) return;
        if (this._fieldObserver) { this._fieldObserver.disconnect(); this._fieldObserver = null; }
        if (this.isExpanded) this._toggleExpand(false, 'api');   // [3.x E14] destrava a rolagem da página
        this._mounted = false;
        this._log('editor:destroy', null, true);
        this._syncToTextarea();   // o textarea volta com o conteúdo
        (this._listeners || []).forEach(function (l) { l.target.removeEventListener(l.type, l.handler, l.opts); });
        this._listeners = [];
        clearTimeout(this._scrollResizeTimer);
        if (this._scrollObserver) { this._scrollObserver.disconnect(); this._scrollObserver = null; }
        _own(this, false);
        if (this.wrap && this.wrap.parentNode) this.wrap.parentNode.removeChild(this.wrap);
        this.textarea.style.display = '';
        var reg = _reg();
        if (reg) reg.remove(this.textarea, this);
        _emitEvent(this.textarea, 'ozi:destroy', this._detail('api'));
    };

    OziEditor.prototype.reload = function () {
        var el = this.textarea;
        this.destroy();
        var fresh = new OziEditor(el);
        fresh.init();
        return fresh;
    };

    /* ─────────────────────────────────────────────
     * [10] BUILD UI
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildUI = function () {
        var self = this;

        self.wrap = _el('div', 'ozi-editor-wrap', { 'data-ozi-editor-type': self.editorType });
        self.wrap.style.setProperty('--ozi-editor-uicolor', self.uicolor);

        // [3.x E12] uma parada de Tab: setas andam entre os botões (tabindex móvel, ver [21b])
        self.toolbar = _el('div', 'ozi-editor-toolbar', { role: 'toolbar', 'aria-label': _t('editor.toolbar') });
        self._buildToolbarButtons();

        self.content = _el('div', 'ozi-editor-content', {
            contenteditable: 'true', role: 'textbox', 'aria-multiline': 'true',
            'data-placeholder': self.placeholder
        });
        self.content.style.minHeight = self.height;

        var sourcePlaceholder = self.editorType === 'md' ? _t('editor.sourceMd') : _t('editor.source');
        self.source = _el('textarea', 'ozi-editor-source', { placeholder: sourcePlaceholder });
        self.source.style.minHeight = self.height;
        self.source.style.display = 'none';

        var feedbackClass = _classMap('feedback', 'ozi-feedback');
        self.feedback = _el('div', feedbackClass + ' ozi-editor-feedback', { id: self.uid + '-feedback' });
        self.feedback.style.display = 'none';

        self.wrap.appendChild(self.toolbar);
        self.wrap.appendChild(self.content);
        self.wrap.appendChild(self.source);

        if (self.showCounter) {
            var footer = _el('div', 'ozi-editor-footer');
            self.counter = _el('span', 'ozi-editor-counter');
            footer.appendChild(self.counter);
            self.wrap.appendChild(footer);
        }

        self.wrap.appendChild(self.feedback);

        self._applyParts();

        self.textarea.style.display = 'none';
        self.textarea.insertAdjacentElement('afterend', self.wrap);
    };

    /* [3.x B13] class:parte. Depois de montar, e de novo quando uma ferramenta em módulo chega (os botões e o painel
       dela são criados lá); classList não repete classe */
    OziEditor.prototype._applyParts = function () {
        var self = this;
        [['toolbar', '.ozi-editor-toolbar'], ['group', '.ozi-editor-toolbar-group'], ['button', '.ozi-editor-btn'],
         ['content', '.ozi-editor-content'], ['source', '.ozi-editor-source'], ['popover', '.ozi-editor-popover'],
         ['footer', '.ozi-editor-footer'], ['counter', '.ozi-editor-counter'], ['feedback', '.ozi-editor-feedback']].forEach(function (p) {
            Array.prototype.forEach.call(self.wrap.querySelectorAll(p[1]), function (n) { _part(n, self.textarea, p[0]); });
        });
    };

    /* ─────────────────────────────────────────────
     * [11] TOOLBAR BUTTONS
     * ───────────────────────────────────────────── */

    /* sem breakpoints declarados no elemento (e sem modo Scroll na base):
       caminho identico a antes da feature de toolbar responsiva —
       self.toolbar recebe as linhas direto, nenhum wrapper novo, DOM
       byte-a-byte igual ao de hoje (criterio de aceite explicito de zero
       regressao nas instancias existentes). Com breakpoints OU modo Scroll:
       cada variante (base + cada -sm/-md/... declarado) vira uma subarvore
       DOM independente e completa (nao uma lista plana com marcador por
       botao — ver ozi-editor-toolbar-responsiva.md, decisao tomada em
       2026-08-31): evita quebrar :first-child/:last-child dos grupos
       (usados pro arredondamento de borda) e permite o mesmo tool estar
       solto num breakpoint e dentro de {} em outro sem reparenting. CSS
       decide qual variante mostrar por largura — zero JS no resize (o modo
       Scroll reage so ao PROPRIO scroll da track / resize da janela pra
       habilitar/desabilitar seta, nunca reconstroi DOM). */
    OziEditor.prototype._buildToolbarButtons = function () {
        var self = this;
        var variants = self._resolveToolsVariants();
        self.toolsVariants = variants;

        if (variants.length === 1 && variants[0].mode !== 'scroll') {
            self._buildToolbarButtonsInto(self.toolbar, variants[0].layout);
            return;
        }

        variants.forEach(function (v, i) {
            var attrs = {};
            if (v.bp) attrs['data-ozi-editor-toolbar-bp'] = v.bp;
            var next = variants[i + 1];
            if (next) attrs['data-ozi-editor-toolbar-bp-until'] = next.bp;
            var container = _el('div', 'ozi-editor-toolbar-variant', attrs);
            if (v.mode === 'scroll') self._buildScrollToolbarInto(container, v.layout);
            else                     self._buildToolbarButtonsInto(container, v.layout);
            self.toolbar.appendChild(container);
        });
    };

    /* base (bp:null) + cada -sm/-md/-lg/-xl/-xxl realmente declarado no
       elemento, ja em ordem ascendente (TOOLBAR_BREAKPOINTS e ascendente e a
       base sempre entra primeiro). Cada string e parseada isoladamente —
       nenhuma "reducao"/delta entre variantes. Base usa toolsScrollBase
       quando presente (modo Scroll vence sobre o toolsRaw/wrap de sempre). */
    OziEditor.prototype._resolveToolsVariants = function () {
        var self = this;
        var baseMode = self.toolsScrollBase ? 'scroll' : 'wrap';
        var variants = [{ bp: null, raw: self.toolsScrollBase || self.toolsRaw, mode: baseMode }];
        (self.toolsBreakpoints || []).forEach(function (v) { variants.push(v); });
        variants.forEach(function (v) { v.layout = _parseToolsLayout(v.raw); });
        return variants;
    };

    /* corpo comum de group/tool/collapse — extraido pra ser reusado tanto
       pelo modo wrap (uma linha .ozi-editor-toolbar-row por vez) quanto pelo
       modo Scroll (todos os items numa unica track, ver
       _buildScrollToolbarInto). `panels` e a lista de paineis de {} que o
       CHAMADOR decide onde anexar (irmao da row no modo wrap; irmao de toda
       a .ozi-editor-toolbar-scroll no modo scroll — nunca dentro da area
       com overflow-x, senao ficaria cortado). */
    OziEditor.prototype._appendToolItemsInto = function (rowTarget, items, panels) {
        var self = this;
        items.forEach(function (item) {
            if (item.type === 'group') {
                var groupEl = _el('div', 'ozi-editor-toolbar-group');
                item.tools.forEach(function (tool) {
                    var btn = self._buildToolButton(tool);
                    if (btn) groupEl.appendChild(btn);
                });
                if (groupEl.children.length) rowTarget.appendChild(groupEl);
            } else if (item.type === 'tool') {
                var btn = self._buildToolButton(item.tool);
                if (btn) rowTarget.appendChild(btn);
            } else if (item.type === 'collapse') {
                var id = 'c' + (++self._collapseSeq);
                var trigger = self._buildCollapseTrigger(id, item.defaultOpen);
                if (trigger) {
                    rowTarget.appendChild(trigger);
                    panels.push(self._buildCollapsePanel(id, item));
                }
            }
        });
    };

    OziEditor.prototype._buildToolbarButtonsInto = function (target, layout) {
        var self = this;

        layout.forEach(function (row) {
            var rowEl = _el('div', 'ozi-editor-toolbar-row');
            var panels = [];   /* paineis de {} desta linha — inseridos DEPOIS da rowEl, como irmaos */

            self._appendToolItemsInto(rowEl, row.items, panels);

            if (rowEl.children.length) {
                target.appendChild(rowEl);
                panels.forEach(function (p) { target.appendChild(p); });
            }
        });
    };

    /* ─────────────────────────────────────────────
     * [11a] TOOLBAR — MODO SCROLL (retomado 2026-08-31, secao 3c do roadmap)
     * Toolbar vira UMA linha com overflow-x nativo + 2 setas fixas que fazem
     * scrollBy() na track. `;` no valor do atributo -scroll[-{bp}] e
     * FLATTENED aqui (todas as rows viram uma lista unica de items, ordem
     * preservada) — decisao confirmada com o usuario: "unica linha", nao
     * multiplos scrollers empilhados. Paineis de {} (caso de borda aceito,
     * nao bloqueado) vao pro `target` EXTERNO — fora da track, senao
     * ficariam cortados dentro do scroller horizontal.
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildScrollToolbarInto = function (target, layout) {
        var self = this;
        var flatItems = [];
        layout.forEach(function (row) { flatItems = flatItems.concat(row.items); });

        var track  = _el('div', 'ozi-editor-toolbar-scroll-track');
        var panels = [];
        self._appendToolItemsInto(track, flatItems, panels);
        if (!track.children.length) return;   /* nada pra rolar, nao gera UI vazia */

        var prevBtn = self._buildScrollArrow('prev');
        var nextBtn = self._buildScrollArrow('next');
        var wrap = _el('div', 'ozi-editor-toolbar-scroll');
        wrap.appendChild(prevBtn);
        wrap.appendChild(track);
        wrap.appendChild(nextBtn);

        target.appendChild(wrap);
        panels.forEach(function (p) { target.appendChild(p); });

        self._scrollTracks.push({ track: track, prevBtn: prevBtn, nextBtn: nextBtn });
    };

    OziEditor.prototype._buildScrollArrow = function (dir) {
        var label = _t(dir === 'prev' ? 'editor.scrollPrev' : 'editor.scrollNext');
        var btn = _el('button', 'ozi-editor-btn ozi-editor-btn--scroll-' + dir, {
            type: 'button', 'data-ozi-editor-scroll-dir': dir, title: label, 'aria-label': label
        });
        btn.appendChild(_el('span', 'ozi-editor-btn-icon ozi-editor-scroll-arrow-icon', { 'aria-hidden': 'true' }));
        return btn;
    };

    /* habilita/desabilita as setas conforme a posicao real de scroll de cada
       track — chamada 1x no init (apos o wrap ja estar no DOM real) e depois
       reage a 'scroll' da propria track, 'resize' da janela (debounced) e a
       mudanca de tamanho da track ou dos botoes (CSS, fonte ou icone que chega
       depois da montagem), nunca reconstroi DOM. Editor desabilitado: as duas
       ficam desligadas. */
    OziEditor.prototype._updateScrollArrows = function () {
        var off = this.isDisabled;
        (this._scrollTracks || []).forEach(function (entry) {
            var track = entry.track;
            var max = track.scrollWidth - track.clientWidth;
            entry.prevBtn.disabled = off || track.scrollLeft <= 0;
            entry.nextBtn.disabled = off || max <= 0 || track.scrollLeft >= max - 1;
        });
    };

    OziEditor.prototype._bindScrollTrackEvents = function () {
        var self = this;
        self._scrollTracks.forEach(function (entry) {
            self._on(entry.track, 'scroll', function () { self._updateScrollArrows(); });
        });
        self._on(window, 'resize', function () {
            clearTimeout(self._scrollResizeTimer);
            self._scrollResizeTimer = setTimeout(function () { self._updateScrollArrows(); }, 150);
        });
        if (typeof ResizeObserver !== 'function') return;
        self._scrollObserver = new ResizeObserver(function () { self._updateScrollArrows(); });
        self._scrollTracks.forEach(function (entry) {
            self._scrollObserver.observe(entry.track);
            Array.prototype.forEach.call(entry.track.children, function (b) { self._scrollObserver.observe(b); });
        });
    };

    OziEditor.prototype._buildToolButton = function (tool) {
        var self = this;

        if (!TOOL_META[tool]) {
            return self._buildIncompatibleButton(tool, _t('editor.unknown') + ': ' + tool);
        }
        if (self.editorType === 'md' && BLOCKED_IN_MD[tool]) {
            return self._buildIncompatibleButton(tool, _t('editor.incompatible') + ': ' + tool);
        }

        var meta  = TOOL_META[tool];
        var label = _t(meta.labelKey);
        if (tool === 'source' && self.editorType === 'md') label = _t('editor.sourceMd');

        if (tool === 'heading')   return self._buildHeadingButton(label);
        if (tool === 'classes')   return self._buildClassesButton(label);
        if (tool === 'link')      return self._buildLinkButton(label);
        if (tool === 'color')     return self._buildColorButton('color', label);
        if (tool === 'highlight') return self._buildColorButton('highlight', label);
        // [3.x E8] table/image moram em módulos: com o módulo, o botão dele; sem, o lugar guardado e o pedido
        if (TOOL_MODULES[tool]) {
            if (_tools[tool]) return _tools[tool].build(self, label);
            _requireTool(tool);
            return self._buildPendingButton(tool, label);
        }

        var btn = _el('button', 'ozi-editor-btn', {
            type: 'button', 'data-ozi-editor-tool': tool, title: label, 'aria-label': label
        });
        if (PRESSABLE[tool]) btn.setAttribute('aria-pressed', tool === 'expand' && self.isExpanded ? 'true' : 'false');
        btn.appendChild(_el('span', 'ozi-editor-btn-icon', { 'aria-hidden': 'true' }));
        return btn;
    };

    OziEditor.prototype._buildIncompatibleButton = function (tool, titleMsg) {
        var btn = _el('button', 'ozi-editor-btn ozi-editor-btn--incompatible', {
            type: 'button', 'data-ozi-editor-tool-blocked': tool,
            title: titleMsg, 'aria-label': titleMsg, 'aria-disabled': 'true'
        });
        btn.disabled = true;
        var span = _el('span', 'ozi-editor-btn-icon', { 'aria-hidden': 'true' });
        span.textContent = '?';
        btn.appendChild(span);
        return btn;
    };

    /* [3.x E8] lugar de uma ferramenta em módulo que ainda não chegou: o botão dela (ícone e rótulo),
       desabilitado. Não abre nada (sem popover-id) e o _setDisabled(false) não o liga; o _upgradeTool
       troca pelo de verdade quando o módulo registra. */
    OziEditor.prototype._buildPendingButton = function (tool, label) {
        var btn = _el('button', 'ozi-editor-btn ozi-editor-btn--pending', {
            type: 'button', 'data-ozi-editor-tool': tool, 'data-ozi-editor-tool-pending': tool,
            title: label, 'aria-label': label, 'aria-disabled': 'true', 'aria-busy': 'true'
        });
        btn.disabled = true;
        btn.appendChild(_el('span', 'ozi-editor-btn-icon', { 'aria-hidden': 'true' }));
        return btn;
    };

    /* [3.x E8] o módulo chegou: cada botão guardado (um por variante de breakpoint) vira o do módulo, com
       ícones e ouvintes; o estado da instância (desabilitada, toolbar) é reaplicado */
    OziEditor.prototype._upgradeTool = function (tool) {
        var self = this, def = _tools[tool];
        if (!self._mounted || !def || !self.toolbar) return;
        var pending = self.toolbar.querySelectorAll('[data-ozi-editor-tool-pending="' + tool + '"]');
        if (!pending.length) return;
        var label = _t(TOOL_META[tool].labelKey);
        Array.prototype.forEach.call(pending, function (old) {
            var fresh = def.build(self, label);
            old.parentNode.replaceChild(fresh, old);
            self._loadIcons(fresh);
        });
        self._applyParts();
        self._bindTool(tool);
        if (self.isDisabled) self._setDisabled(true);
        self._updateToolbarState();
    };

    /* ouvintes de um módulo, uma vez por montagem (pelo _on: o destroy remove) */
    OziEditor.prototype._bindTool = function (tool) {
        if (!_tools[tool] || this._boundTools[tool]) return;
        this._boundTools[tool] = true;
        _tools[tool].bind(this);
    };

    /* ─────────────────────────────────────────────
     * [11b] GRUPO COLAPSAVEL { -/+ , ... } — toolbar responsiva (2026-08-31).
     * Chrome estrutural, NAO uma ferramenta do TOOL_META: deliberadamente
     * sem data-ozi-editor-tool (nao deve cair no dispatcher generico
     * _runTool, ver seletor em _bindEvents). Trigger+painel ligados por
     * data-ozi-editor-collapse-id (nao por adjacencia de DOM — cobre o caso
     * de duas {} na mesma linha sem ambiguidade). Painel e IRMAO da row (nao
     * filho) — 2a linha inline empurrando o conteudo, NAO popover flutuante
     * (sem position:absolute, ao contrario de link/color/image).
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildCollapseTrigger = function (id, defaultOpen) {
        var label = _t(defaultOpen ? 'editor.fewerTools' : 'editor.moreTools');
        var btn = _el('button', 'ozi-editor-btn ozi-editor-btn--collapse-toggle' + (defaultOpen ? ' is-open' : ''), {
            type: 'button', 'data-ozi-editor-collapse-id': id,
            title: label, 'aria-label': label, 'aria-expanded': defaultOpen ? 'true' : 'false'
        });
        btn.appendChild(_el('span', 'ozi-editor-btn-icon ozi-editor-collapse-chevron', { 'aria-hidden': 'true' }));
        return btn;
    };

    OziEditor.prototype._buildCollapsePanel = function (id, collapseNode) {
        var panel = _el('div', 'ozi-editor-toolbar-collapse', {
            'data-ozi-editor-collapse-panel': '', 'data-ozi-editor-collapse-id': id
        });
        panel.style.display = collapseNode.defaultOpen ? '' : 'none';
        this._buildToolbarButtonsInto(panel, collapseNode.layout);
        return panel;
    };

    /* ─────────────────────────────────────────────
     * [11b] POPOVER GENERICO — mecanica compartilhada
     * (abrir/fechar, fechar ao clicar fora, fechar os
     * outros ao abrir um, aria-expanded). Extraida do
     * padrao que heading/classes ja usavam (Fase 2,
     * passo 0 do roadmap) — o CONTEUDO de cada popover
     * continua especifico (lista de itens vs. formulario).
     *
     * `name` e um ID UNICO por instancia de popover (ex. 'heading-3',
     * 'link-7'), nao o nome bruto do tool — desde a toolbar responsiva
     * (2026-08-31) o mesmo tool pode aparecer em mais de uma variante de
     * breakpoint simultaneamente no DOM (heading no base E dentro do {} do
     * -sm, por exemplo); chave por nome bruto faria _popoverEntry sempre
     * devolver a ULTIMA instancia registrada, abrindo o popover errado (as
     * vezes escondido dentro de uma variante de breakpoint inativa — nem
     * aparece na tela). Ver _buildPopoverButton/_buildHeadingButton/
     * _buildClassesButton (geram o id) e _popoverIdFromElement/
     * _toolFromPopoverId (resolvem id/tool a partir do elemento clicado).
     * ───────────────────────────────────────────── */

    OziEditor.prototype._registerPopover = function (name, popoverEl, triggerSelector, onOpen) {
        this._popovers.push({ name: name, el: popoverEl, triggerSelector: triggerSelector, onOpen: onOpen || null });
    };

    OziEditor.prototype._popoverEntry = function (name) {
        var found = null;
        (this._popovers || []).forEach(function (p) { if (p.name === name) found = p; });
        return found;
    };

    /* resolve o id unico do popover a partir de QUALQUER elemento dentro do
       seu wrap (o proprio trigger, um item de dentro do popover, etc.) —
       usado por todo handler delegado que precisa saber "de qual instancia
       de popover veio este clique" sem depender de campo singular na
       instancia do editor. */
    OziEditor.prototype._popoverIdFromElement = function (el) {
        var wrap = this._closestIn(el, '[data-ozi-editor-popover-wrap]');
        return wrap ? wrap.getAttribute('data-ozi-editor-popover-wrap') : null;
    };

    /* nome semantico do tool ('color'/'highlight'/'heading'/...) a partir de
       um id unico ('color-5') — convencao id = tool + '-' + sequencial;
       nenhum tool do TOOL_META tem hifen no nome, entao o 1o segmento e
       sempre o tool. Usado onde o comportamento depende do TOOL (ex.:
       foreColor vs hiliteColor), nao da instancia especifica. */
    OziEditor.prototype._toolFromPopoverId = function (id) {
        return id ? id.split('-')[0] : null;
    };

    /* acha o trigger VISIVEL de um tool (offsetParent null = dentro de
       ancestral display:none, caso das variantes de breakpoint inativas) —
       usado só onde nao ha elemento clicado pra derivar o id (ex.: clique
       numa <img> do content, que nao e um clique no trigger da toolbar). */
    OziEditor.prototype._visibleToolTrigger = function (tool) {
        var candidates = this.wrap.querySelectorAll('.ozi-editor-btn[data-ozi-editor-tool="' + tool + '"]');
        for (var i = 0; i < candidates.length; i++) {
            if (candidates[i].offsetParent !== null) return candidates[i];
        }
        return candidates[0] || null;
    };

    /* ─────────────────────────────────────────────
     * [11c] POSICIONAMENTO FLUTUANTE  (v4.7.1)
     *
     * Ate a 4.7.0 todo popover/dropdown era `position:absolute` ancorado no
     * proprio wrap do botao — ou seja, vivia DENTRO da caixa do editor e
     * obedecia a qualquer `overflow` de ancestral. Isso cortava a ferramenta
     * em dois lugares reais, medidos:
     *
     *   1. `.ozi-editor-wrap { overflow:hidden }` (o radius da moldura) — o
     *      popover de imagem tem ~260px e um editor com o `min-height`
     *      padrao tem ~257px: estourava ~50px e o `Aplicar`/`Remover` ficava
     *      NAO-CLICAVEL (elementFromPoint no centro do botao devolvia <html>).
     *   2. `.ozi-editor-toolbar-scroll-track { overflow-x:auto }` (modo Scroll
     *      da toolbar responsiva, 4.6.0) — a track tem ~44px de altura, entao
     *      o popover estourava ~236px E ainda dava scroll VERTICAL na barra
     *      de ferramentas (scrollHeight 298 x clientHeight 34).
     *
     * `overflow:visible` no wrap so resolveria (1). A correcao e tirar o
     * popover do fluxo clipado: ele passa a `position:fixed` (viewport) e
     * recebe coordenadas calculadas contra o rect do TRIGGER. O DOM nao muda
     * — o popover continua sendo filho do seu `.ozi-editor-popover-wrap`, o
     * que preserva toda a delegacao por `closest()`
     * (`_popoverIdFromElement`/`_closeOutsidePopovers`) e o `destroy()`.
     *
     * De brinde, ter as coordenadas na mao resolve o que o absolute nunca
     * cobriu: VIRAR PRA CIMA quando nao cabe embaixo (editor no rodape da
     * tela) e clamp lateral. Quando nao cabe dos dois lados, o lado mais
     * folgado ganha `max-height` + scroll proprio (ver o CSS) em vez de
     * vazar pra fora da tela.
     *
     * Ressalva conhecida: um ancestral com `transform`/`filter`/`perspective`/
     * `contain` vira containing block do `fixed` e as coordenadas de viewport
     * ficariam deslocadas. E o mesmo custo que qualquer UI flutuante paga
     * (Bootstrap/Popper incluidos) e nao ocorre nos temas do plugin.
     * ───────────────────────────────────────────── */

    var FLOAT_GAP  = 4;    /* px entre o trigger e o popover */
    var FLOAT_EDGE = 8;    /* px de respiro minimo ate a borda da viewport */
    var FLOAT_MIN  = 96;   /* px — altura util minima antes de desistir do lado */

    /* `inside` (3.x E7): a âncora é um elemento do conteúdo (a imagem), que pode ser maior que a tela. Sem
       lado com espaço, o popover fica por cima dela, dentro da tela, em vez de sair pela borda. */
    OziEditor.prototype._positionFloating = function (el, trigger, inside) {
        if (!el || !trigger) return;

        /* a medicao precisa do elemento sem limite do posicionamento
           anterior, senao o max-height de uma abertura passada encolheria a
           altura natural e o lado escolhido agora sairia errado */
        el.style.maxHeight = '';

        var r  = trigger.getBoundingClientRect();
        var vw = document.documentElement.clientWidth;
        var vh = document.documentElement.clientHeight;
        if (inside) {
            // só a parte da âncora que está na tela conta (a imagem pode ser maior que ela)
            r = { left: r.left, right: r.right, top: Math.max(r.top, 0), bottom: Math.min(r.bottom, vh) };
        }
        var w  = el.offsetWidth;
        var h  = el.offsetHeight;
        /* [4.9.2] em content-box o max-height vale so para o conteudo: sem descontar
           padding e borda, a caixa sairia maior que o espaco medido. O standalone
           carrega o ozi-reset.css (border-box); o @oziStyles com chaves nao */
        var cs     = window.getComputedStyle(el);
        var chrome = cs.boxSizing === "border-box" ? 0 :
                     (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0) +
                     (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);

        var left = r.left;
        if (left + w > vw - FLOAT_EDGE) left = vw - FLOAT_EDGE - w;
        if (left < FLOAT_EDGE)          left = FLOAT_EDGE;

        var below = vh - r.bottom - FLOAT_GAP - FLOAT_EDGE;   /* espaco abaixo do trigger */
        var above = r.top - FLOAT_GAP - FLOAT_EDGE;           /* espaco acima do trigger   */
        var top;

        /* preferencia por abrir pra baixo (o comportamento historico); so
           vira pra cima quando NAO cabe embaixo e cabe melhor em cima */
        if (h <= below || below >= above) {
            top = r.bottom + FLOAT_GAP;
            if (h > below) el.style.maxHeight = (Math.max(below, FLOAT_MIN) - chrome) + 'px';
        } else {
            top = r.top - FLOAT_GAP - Math.min(h, above);
            if (h > above) {
                el.style.maxHeight = (Math.max(above, FLOAT_MIN) - chrome) + 'px';
                top = r.top - FLOAT_GAP - Math.max(above, FLOAT_MIN);
            }
        }
        if (inside) {
            // sem lado com espaço, fica por cima da âncora, dentro da tela (altura efetiva: com o max-height)
            var mh     = parseFloat(el.style.maxHeight);
            var effH   = isNaN(mh) ? h : Math.min(h, mh + chrome);
            var maxTop = vh - FLOAT_EDGE - effH;
            if (top > maxTop) top = maxTop;
        }
        if (top < FLOAT_EDGE) top = FLOAT_EDGE;

        el.style.left = Math.round(left) + 'px';
        el.style.top  = Math.round(top)  + 'px';
    };

    /* reposiciona o que estiver aberto — ligado a scroll (em CAPTURE, o
       evento nao borbulha) e resize. Um popover `fixed` nao acompanha o
       trigger sozinho: sem isso ele ficaria parado na tela enquanto a pagina
       rola por baixo. Se o trigger saiu inteiro da viewport nao ha o que
       ancorar, entao fecha (o popover flutuando sozinho sobre outra parte da
       pagina seria pior que fechar). */
    /* trigger inteiro fora da viewport (mesma regra do fechamento abaixo) */
    function _isOutOfViewport(el) {
        var r  = el.getBoundingClientRect();
        var vh = document.documentElement.clientHeight;
        var vw = document.documentElement.clientWidth;
        return r.bottom < 0 || r.top > vh || r.right < 0 || r.left > vw;
    }

    /* [3.x E7] âncora do popover: o elemento do conteúdo que o abriu (a imagem clicada), enquanto ele
       continuar no conteúdo; senão, o botão da toolbar. `entry.anchor` é gravado por quem abre e sai no
       fechamento, então abrir pelo botão depois volta a ancorar no botão. */
    OziEditor.prototype._popoverAnchor = function (entry) {
        var a = entry && entry.anchor;
        if (a && this.content && this.content.contains(a)) return a;
        return null;
    };

    OziEditor.prototype._repositionOpenPopovers = function () {
        var self = this;
        (self._popovers || []).forEach(function (p) {
            if (!_isShown(p.el)) return;
            var anchor = self._popoverAnchor(p);
            var trig = anchor || self.wrap.querySelector(p.triggerSelector);
            if (!trig) return;
            if (_isOutOfViewport(trig)) {
                self._setPopoverOpen(p, false);
                return;
            }
            self._positionFloating(p.el, trig, !!anchor);
        });
    };

    OziEditor.prototype._setPopoverOpen = function (entry, open) {
        if (!entry) return;
        var trig   = this.wrap.querySelector(entry.triggerSelector);
        var anchor = open ? this._popoverAnchor(entry) : null;

        if (open && anchor) {
            // [3.x E7] junto do elemento clicado, sem rolar a página até a toolbar. Fora da tela (aberto
            // por código ou depois de um arrasto), traz ele para a vista com o mínimo de rolagem
            if (_isOutOfViewport(anchor)) {
                try { anchor.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { anchor.scrollIntoView(false); }
            }
            entry.el.style.visibility = 'hidden';
            entry.el.style.display    = '';
            this._positionFloating(entry.el, anchor, true);
            entry.el.style.visibility = '';
        } else if (open) {
            /* [v4.9.1] o popover e ancorado no trigger da toolbar. Com o trigger
               fora da viewport (documento longo, toolbar acima da dobra — ex.:
               clique numa imagem la embaixo), ele abria ancorado no nada e a
               primeira rolagem (o proprio foco no input dispara uma) caia na
               regra do _repositionOpenPopovers e fechava na hora: o popover
               simplesmente nao abria. Traz o trigger pra vista antes, com o
               minimo de rolagem ('nearest'). */
            if (trig && _isOutOfViewport(trig)) {
                try { trig.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { trig.scrollIntoView(false); }
            }

            /* medir exige estar renderizado, mas mostrar ANTES de posicionar
               deixaria um frame na coordenada antiga — `visibility` esconde
               sem tirar do layout, que e exatamente o que a medicao precisa */
            entry.el.style.visibility = 'hidden';
            entry.el.style.display    = '';
            this._positionFloating(entry.el, trig);
            entry.el.style.visibility = '';
        } else {
            entry.el.style.display = 'none';
            entry.anchor = null;   // [3.x E7] a próxima abertura pelo botão volta ao botão
        }

        if (trig) trig.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    OziEditor.prototype._togglePopover = function (name, forceClose) {
        var self  = this;
        if (!name) return;
        var entry = self._popoverEntry(name);
        if (!entry) return;

        var wasOpen = _isShown(entry.el);

        (self._popovers || []).forEach(function (p) {
            if (p.name !== name && _isShown(p.el)) self._setPopoverOpen(p, false);
        });

        if (forceClose || wasOpen) { self._setPopoverOpen(entry, false); return; }

        if (entry.onOpen) entry.onOpen(entry.el);
        self._setPopoverOpen(entry, true);
    };

    /* abre o popover incondicionalmente (nao alterna) — usado pelo clique
       direto numa imagem do content (Fase 3, ajuste pos-revisao): clicar
       numa 2a imagem enquanto o popover ja esta aberto precisa ATUALIZAR o
       conteudo pra ela, nao fechar. _togglePopover fecharia nesse caso
       (wasOpen=true); esta variante nao olha o estado atual. */
    OziEditor.prototype._openPopover = function (name) {
        var self  = this;
        if (!name) return;
        var entry = self._popoverEntry(name);
        if (!entry) return;

        (self._popovers || []).forEach(function (p) {
            if (p.name !== name && _isShown(p.el)) self._setPopoverOpen(p, false);
        });

        if (entry.onOpen) entry.onOpen(entry.el);
        self._setPopoverOpen(entry, true);
    };

    /* fecha qualquer popover aberto cujo wrap nao contenha o alvo do clique —
       cada wrap (heading/classes/link/color/highlight/image) carrega
       data-ozi-editor-popover-wrap="<id>" pra permitir este loop generico */
    OziEditor.prototype._closeOutsidePopovers = function (target) {
        var self = this;
        (self._popovers || []).forEach(function (p) {
            if (!_isShown(p.el)) return;
            var wrapSel = '[data-ozi-editor-popover-wrap="' + p.name + '"]';
            if (!(target.closest && target.closest(wrapSel))) self._setPopoverOpen(p, false);
        });
    };

    /* fecha todos, sem alvo de referencia (v4.7.0 — usado ao iniciar o
       arrasto de uma imagem livre: o popover flutua logo abaixo da toolbar,
       em cima da area onde o arrasto acontece) */
    OziEditor.prototype._closeAllPopovers = function () {
        var self = this;
        (self._popovers || []).forEach(function (p) {
            if (_isShown(p.el)) self._setPopoverOpen(p, false);
        });
    };

    /* esqueleto wrap+botao+popover reutilizado por link/color/highlight/
       image — heading/classes mantem construcao propria (lista de itens,
       nao form), mas seguem a MESMA convencao de id unico. */
    OziEditor.prototype._buildPopoverButton = function (tool, label, buildContentFn, onOpen) {
        var self = this;
        var id = tool + '-' + (++self._popoverSeq);

        var wrap = _el('div', 'ozi-editor-popover-wrap', { 'data-ozi-editor-popover-wrap': id });
        var btn  = _el('button', 'ozi-editor-btn', {
            type: 'button', 'data-ozi-editor-tool': tool, 'data-ozi-editor-popover-id': id,
            title: label, 'aria-label': label, 'aria-haspopup': 'true', 'aria-expanded': 'false'
        });
        btn.appendChild(_el('span', 'ozi-editor-btn-icon', { 'aria-hidden': 'true' }));

        var popover = _el('div', 'ozi-editor-popover', { role: 'dialog' });
        popover.style.display = 'none';
        buildContentFn(popover);

        self._registerPopover(id, popover, '[data-ozi-editor-popover-id="' + id + '"]', onOpen);

        wrap.appendChild(btn); wrap.appendChild(popover);
        return wrap;
    };

    /* ─────────────────────────────────────────────
     * [12] DROPDOWN DE HEADINGS
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildHeadingButton = function (label) {
        var self = this;
        var id = 'heading-' + (++self._popoverSeq);

        var wrap = _el('div', 'ozi-editor-heading-wrap', { 'data-ozi-editor-popover-wrap': id });
        var btn  = _el('button', 'ozi-editor-btn ozi-editor-btn--heading', {
            type: 'button', 'data-ozi-editor-tool': 'heading', 'data-ozi-editor-popover-id': id,
            title: label, 'aria-label': label, 'aria-haspopup': 'true', 'aria-expanded': 'false'
        });
        btn.appendChild(_el('span', 'ozi-editor-btn-icon', { 'aria-hidden': 'true' }));

        var dropdown = _el('div', 'ozi-editor-heading-dropdown', { role: 'menu' });
        dropdown.style.display = 'none';

        ['h1','h2','h3','h4','h5','h6'].forEach(function (level) {
            var item  = _el('button', 'ozi-editor-heading-item', { type: 'button', 'data-ozi-heading': level, role: 'menuitem' });
            var check = _el('span', 'ozi-editor-heading-check', { 'aria-hidden': 'true' });
            check.innerHTML = '&#10003;';
            var tagEl = _el('span', 'ozi-editor-heading-tag');   tagEl.textContent = level.toUpperCase();
            var lblEl = _el('span', 'ozi-editor-heading-label'); lblEl.textContent = _t('editor.' + level);
            item.appendChild(check); item.appendChild(tagEl); item.appendChild(lblEl);
            dropdown.appendChild(item);
        });

        self._registerPopover(id, dropdown, '[data-ozi-editor-popover-id="' + id + '"]', function (dropdownEl) {
            self._updateHeadingDropdownChecks(dropdownEl);
        });
        wrap.appendChild(btn); wrap.appendChild(dropdown);
        return wrap;
    };

    OziEditor.prototype._updateHeadingDropdownChecks = function (dropdown) {
        var self = this;
        if (!dropdown) return;

        var block      = self._getClosestBlockElement();
        var currentTag = block ? String(block.tagName || '').toLowerCase() : '';

        Array.prototype.forEach.call(dropdown.querySelectorAll('[data-ozi-heading]'), function (it) {
            it.classList.toggle('ozi-editor-heading-item--active', it.getAttribute('data-ozi-heading') === currentTag);
        });
    };

    /* ─────────────────────────────────────────────
     * [13] DROPDOWN DE CLASSES CUSTOMIZADAS
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildClassesButton = function (label) {
        var self = this;
        if (!self.classDefs || !self.classDefs.length) return null;
        var id = 'classes-' + (++self._popoverSeq);

        var wrap = _el('div', 'ozi-editor-classes-wrap', { 'data-ozi-editor-popover-wrap': id });
        var btn  = _el('button', 'ozi-editor-btn ozi-editor-btn--classes', {
            type: 'button', 'data-ozi-editor-tool': 'classes', 'data-ozi-editor-popover-id': id,
            title: label, 'aria-label': label, 'aria-haspopup': 'true', 'aria-expanded': 'false'
        });
        btn.appendChild(_el('span', 'ozi-editor-btn-icon', { 'aria-hidden': 'true' }));

        var dropdown = _el('div', 'ozi-editor-classes-dropdown', { role: 'menu' });
        dropdown.style.display = 'none';

        self.classDefs.forEach(function (def) {
            var item = _el('button', 'ozi-editor-classes-item', { type: 'button', 'data-ozi-class': def.cls, role: 'menuitem' });
            item.appendChild(_el('span', 'ozi-editor-classes-check', { 'aria-hidden': 'true' }));
            var lblEl = _el('span', 'ozi-editor-classes-label'); lblEl.textContent = def.label;
            item.appendChild(lblEl);
            dropdown.appendChild(item);
        });

        self._registerPopover(id, dropdown, '[data-ozi-editor-popover-id="' + id + '"]', function (dropdownEl) {
            self._updateClassDropdownChecks(dropdownEl);
        });
        wrap.appendChild(btn); wrap.appendChild(dropdown);
        return wrap;
    };

    OziEditor.prototype._updateClassDropdownChecks = function (dropdown) {
        var self = this;
        if (!dropdown) return;

        var activeClasses = self._getActiveClasses();

        Array.prototype.forEach.call(dropdown.querySelectorAll('[data-ozi-class]'), function (it) {
            it.classList.toggle('ozi-editor-classes-item--active', activeClasses.indexOf(it.getAttribute('data-ozi-class')) > -1);
        });
    };

    OziEditor.prototype._getActiveClasses = function () {
        var self   = this;
        var active = [];
        var allCls = self.classDefs.map(function (d) { return d.cls; });

        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return active;

        var node = sel.getRangeAt(0).commonAncestorContainer;
        if (node.nodeType === 3) node = node.parentNode;

        while (node && node !== self.content) {
            String(node.className || '').split(/\s+/).forEach(function (c) {
                c = c.trim();
                if (c && allCls.indexOf(c) > -1 && active.indexOf(c) === -1) active.push(c);
            });
            node = node.parentNode;
        }

        return active;
    };

    OziEditor.prototype._applyClass = function (cls) {
        var self = this;
        var sel  = window.getSelection();
        if (!sel || !sel.rangeCount) return;

        var range = sel.getRangeAt(0);

        if (range.collapsed) {
            var block = self._getClosestBlockElement();
            if (!block) return;
            self._toggleClassOnElement(block, cls);
            self._saveSelection();
            self._syncToTextarea();
            self.emitChange();
            return;
        }

        var blocks = self._getBlocksInRange(range);

        if (blocks.length > 1) {
            blocks.forEach(function (b) { self._toggleClassOnElement(b, cls); });
            self._syncToTextarea();
            self.emitChange();
            return;
        }

        var ancestor = range.commonAncestorContainer;
        if (ancestor.nodeType === 3) ancestor = ancestor.parentNode;
        var existingSpan = (ancestor && ancestor.closest) ? ancestor.closest('span.' + cls) : null;

        if (existingSpan && self.content.contains(existingSpan)) {
            var parent = existingSpan.parentNode;
            while (existingSpan.firstChild) parent.insertBefore(existingSpan.firstChild, existingSpan);
            parent.removeChild(existingSpan);
            if (parent) parent.normalize();
        } else {
            try {
                var span = document.createElement('span');
                span.className = cls;
                range.surroundContents(span);
            } catch (e) {
                var frag   = range.extractContents();
                var spanFb = document.createElement('span');
                spanFb.className = cls;
                spanFb.appendChild(frag);
                range.insertNode(spanFb);
            }
        }

        self._saveSelection();
        self._syncToTextarea();
        self.emitChange();
    };

    OziEditor.prototype._toggleClassOnElement = function (el, cls) {
        var classes = String(el.className || '').split(/\s+/).filter(Boolean);
        var idx = classes.indexOf(cls);
        if (idx > -1) { classes.splice(idx, 1); } else { classes.push(cls); }
        el.className = classes.join(' ').trim();
    };

    OziEditor.prototype._getBlocksInRange = function (range) {
        var self    = this;
        var results = [];
        var BLOCK   = ['P','H1','H2','H3','H4','H5','H6','LI','TD','TH','PRE','BLOCKQUOTE'];

        Array.prototype.forEach.call(self.content.querySelectorAll(BLOCK.join(',').toLowerCase()), function (node) {
            var nodeRange = document.createRange();
            nodeRange.selectNode(node);
            if (range.compareBoundaryPoints(Range.END_TO_START, nodeRange) < 1 &&
                range.compareBoundaryPoints(Range.START_TO_END, nodeRange) > -1) {
                results.push(node);
            }
        });

        return results;
    };

    /* ─────────────────────────────────────────────
     * [13b] POPOVER DE LINK
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildLinkButton = function (label) {
        var self = this;

        return self._buildPopoverButton('link', label, function (popover) {
            var field = _el('div', 'ozi-editor-popover-field');
            var lbl   = _el('span', 'ozi-editor-popover-label'); lbl.textContent = _t('editor.linkUrl');
            var input = _el('input', 'ozi-editor-popover-input', {
                type: 'text', placeholder: 'https://…', 'data-ozi-editor-link-input': 'true'
            });
            field.appendChild(lbl); field.appendChild(input);

            var actions = _el('div', 'ozi-editor-popover-actions');
            var apply   = _el('button', 'ozi-editor-popover-apply', { type: 'button', 'data-ozi-editor-link-apply': 'true' });
            apply.textContent = _t('editor.apply');
            var remove  = _el('button', 'ozi-editor-popover-remove', { type: 'button', 'data-ozi-editor-link-remove': 'true' });
            remove.textContent = _t('editor.remove');
            actions.appendChild(apply); actions.appendChild(remove);

            popover.appendChild(field);
            popover.appendChild(actions);
        }, function (popoverEl) {
            /* le os campos do PROPRIO popover que esta abrindo (nao um
               campo singular na instancia) — necessario desde que a
               toolbar responsiva permite mais de um popover "link" no DOM */
            var input     = popoverEl.querySelector('[data-ozi-editor-link-input]');
            var removeBtn = popoverEl.querySelector('[data-ozi-editor-link-remove]');
            var existing  = self._getClosestSelectionNode(['A']);
            input.value = existing ? (existing.getAttribute('href') || '') : '';
            removeBtn.disabled = !existing;
            setTimeout(function () { input.focus(); }, 0);
        });
    };

    OziEditor.prototype._applyLink = function (url) {
        url = _trim(url);
        if (!_isSafeUrl(url)) return;
        this.content.focus();
        if (!url) this._exec('unlink', null);
        else      this._exec('createLink', url);
        this._saveSelection();
        this._syncToTextarea();
        this._updateToolbarState();
        this.emitChange();
    };

    OziEditor.prototype._removeLink = function () {
        this.content.focus();
        /* execCommand('unlink') com selecao colapsada (cursor dentro do link,
           sem texto selecionado) nao remove o link em boa parte dos browsers —
           seleciona o <a> inteiro antes de chamar, mesmo se o usuario so tinha
           o cursor nele (verificado empiricamente: sem isso o comando e um no-op) */
        var existing = this._getClosestSelectionNode(['A']);
        if (existing) {
            var range = document.createRange();
            range.selectNodeContents(existing);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
        }
        this._exec('unlink', null);
        this._saveSelection();
        this._syncToTextarea();
        this._updateToolbarState();
        this.emitChange();
    };

    /* ─────────────────────────────────────────────
     * [13c] POPOVER DE COR (color/highlight — grade
     * de swatches fixos, compartilhado pelos dois)
     * ───────────────────────────────────────────── */

    OziEditor.prototype._buildColorButton = function (tool, label) {
        var self = this;

        return self._buildPopoverButton(tool, label, function (popover) {
            popover.classList.add('ozi-editor-popover--color');

            var grid = _el('div', 'ozi-editor-swatch-grid');
            SWATCH_PALETTE.forEach(function (sw) {
                var swatch = _el('button', 'ozi-editor-swatch', {
                    type: 'button', 'data-ozi-editor-swatch': sw.hex,
                    title: sw.labelKey, 'aria-label': sw.labelKey
                });
                swatch.style.background = sw.hex;
                grid.appendChild(swatch);
            });
            popover.appendChild(grid);

            /* customizar — input nativo type=color, sempre #rrggbb (sem
               digitacao livre, sem superficie de injecao nova); aplica no
               'change' (usuario fechou o seletor nativo do SO/navegador) */
            var customRow = _el('label', 'ozi-editor-swatch-custom');
            var customInput = _el('input', null, {
                type: 'color', 'data-ozi-editor-swatch-custom': tool, value: '#000000'
            });
            var customLabel = _el('span', 'ozi-editor-swatch-custom-label');
            customLabel.textContent = _t('editor.customize');
            customRow.appendChild(customInput);
            customRow.appendChild(customLabel);
            popover.appendChild(customRow);

            var none = _el('button', 'ozi-editor-swatch-none', {
                type: 'button', 'data-ozi-editor-swatch-none': tool
            });
            none.textContent = _t('editor.none');
            popover.appendChild(none);
        });
    };

    OziEditor.prototype._applySwatchColor = function (tool, value) {
        this.content.focus();
        /* sem isso o Chromium produz <font color> (fora do ALLOWED_TAGS) em
           vez de <span style>, verificado empiricamente antes de implementar */
        this._exec('styleWithCSS', true);

        if (tool === 'color') {
            this._exec('foreColor', value);
        } else if (tool === 'highlight') {
            // [3.x E5] o motor nativo cai no backColor quando o navegador não tem o hiliteColor
            this._exec('hiliteColor', value);
        }

        this._saveSelection();
        this._syncToTextarea();
        this._updateToolbarState();
        this.emitChange();
    };

    /* ─────────────────────────────────────────────
     * [13d] PASTE / PASTEFMT — acao imediata via
     * Clipboard API (nao e flag pro proximo Ctrl+V)
     * ───────────────────────────────────────────── */

    /* aviso visivel de erro (substitui o fail-open silencioso — achado do
       usuario na Fase 2: falha de permissao de clipboard passava
       despercebida, editor so continuava mostrando o que ja tinha, parecendo
       que "so cola o texto interno"). Elemento lazy, inserido entre toolbar
       e content. Generalizado na Fase 3 pra tambem cobrir erro de URL de
       imagem invalida e falha de upload — mesmo widget, mais de uma causa. */
    OziEditor.prototype._showWarning = function (msg) {
        var self = this;
        if (!self._warningEl) {
            self._warningEl = _el('div', 'ozi-editor-clipboard-warning');
            self._warningEl.style.display = 'none';
            self.wrap.insertBefore(self._warningEl, self.content);
        }
        self._warningEl.textContent = msg;
        self._warningEl.style.display = '';
        clearTimeout(self._warningTimer);
        self._warningTimer = setTimeout(function () {
            self._warningEl.style.display = 'none';
        }, 5000);
    };

    OziEditor.prototype._pasteFromClipboard = function (allowHtml) {
        var self = this;
        self.content.focus();

        if (!(window.navigator && navigator.clipboard &&
              (navigator.clipboard.readText || navigator.clipboard.read))) {
            self._log('editor:clipboard-unavailable');
            self._showWarning(_t('editor.clipboardBlocked'));
            return;
        }

        var afterInsert = function () {
            self._saveSelection();
            self._syncToTextarea();
            self._updateToolbarState();
            self.emitChange();
        };

        var insertPlain = function (text) {
            if (!text) return;
            self._exec('insertText', text);
            afterInsert();
        };

        var onClipboardError = function (err) {
            self._log('editor:clipboard-error', { error: String(err && err.message || err) });
            self._showWarning(_t('editor.clipboardBlocked'));
        };

        var doRead = function () {
            if (!allowHtml || !navigator.clipboard.read) {
                navigator.clipboard.readText().then(insertPlain, onClipboardError);
                return;
            }

            navigator.clipboard.read().then(function (items) {
                var htmlItem = null;
                items.forEach(function (item) {
                    if (!htmlItem && item.types.indexOf('text/html') > -1) htmlItem = item;
                });
                if (!htmlItem) return navigator.clipboard.readText().then(insertPlain, onClipboardError);

                return htmlItem.getType('text/html').then(function (blob) { return blob.text(); }).then(function (html) {
                    self._exec('insertHTML', _sanitizeHtml(html, self.sanitizeProfile, self._sanitizeClasses()));
                    afterInsert();
                });
            }).catch(onClipboardError);
        };

        /* checagem de permissao ANTES de tentar ler — 'clipboard-read' nao e
           reconhecido pelo Permissions API em todo browser (ex.: Firefox),
           entao query() pode lancar sincrono OU nao existir; nesses casos
           cai direto pro doRead(), que e quem realmente dispara o prompt
           nativo do navegador na 1a vez (ou falha, capturado acima) */
        var permQuery = null;
        try {
            permQuery = (navigator.permissions && navigator.permissions.query)
                ? navigator.permissions.query({ name: 'clipboard-read' })
                : null;
        } catch (e) { permQuery = null; }

        if (permQuery && typeof permQuery.then === 'function') {
            permQuery.then(function (status) {
                if (status.state === 'denied') { self._showWarning(_t('editor.clipboardBlocked')); return; }
                doRead();
            }, doRead);
        } else {
            doRead();
        }
    };

    /* ─────────────────────────────────────────────
     * [14] CARREGAMENTO DE ICONES SVG
     * ───────────────────────────────────────────── */

    OziEditor.prototype._loadIcons = function (root) {
        var self = this;
        root = root || self.toolbar;   // [3.x E8] o botão que um módulo acabou de montar
        var h    = _h();

        var _textFallback = function (iconEl, tool) {
            if (/^h[1-6]$/.test(tool))    { iconEl.innerHTML = '<strong>' + tool.toUpperCase() + '</strong>'; }
            else if (tool === 'heading')  { iconEl.innerHTML = 'H'; }
            else if (tool === 'classes')  { iconEl.innerHTML = '&#127991;'; }
            else                          { iconEl.textContent = tool; }
        };

        Array.prototype.forEach.call(root.querySelectorAll('[data-ozi-editor-tool]'), function (btn) {
            var tool = btn.getAttribute('data-ozi-editor-tool');
            var meta = TOOL_META[tool];
            if (!meta) return;

            var iconEl = btn.querySelector('.ozi-editor-btn-icon');
            if (!iconEl) return;

            if (!h.icon) { _textFallback(iconEl, tool); return; }

            h.icon(iconEl, meta.icon, { plugin: 'editor', fallback: meta.labelKey.split('.').pop() });
        });

        /* chevron do grupo colapsavel (toolbar responsiva) — chrome
           estrutural sem data-ozi-editor-tool (nao e um TOOL_META), o laco
           acima nao alcanca; um unico icon-chevron-down.svg serve ▼/▲ via
           rotate(180deg) em CSS (.is-open), nao precisa de 2o arquivo */
        Array.prototype.forEach.call(root.querySelectorAll('.ozi-editor-collapse-chevron'), function (iconEl) {
            if (!h.icon) { iconEl.innerHTML = '&#9660;'; return; }
            h.icon(iconEl, 'chevron-down', { plugin: 'editor', fallback: 'moreTools' });
        });

        /* setas do modo Scroll — mesmo chrome estrutural, tambem nao alcancado
           pelo laco de [data-ozi-editor-tool] acima. 1 unico icon-chevron-
           left.svg serve prev/next via rotate(180deg) em CSS, mesmo padrao
           do chevron do colapso. */
        Array.prototype.forEach.call(root.querySelectorAll('.ozi-editor-scroll-arrow-icon'), function (iconEl) {
            var isPrev = !!iconEl.closest('.ozi-editor-btn--scroll-prev');
            if (!h.icon) { iconEl.innerHTML = isPrev ? '&#9664;' : '&#9654;'; return; }
            h.icon(iconEl, 'chevron-left', { plugin: 'editor', fallback: isPrev ? 'scrollPrev' : 'scrollNext' });
        });

        /* [3.x E8] ícones que não são de ferramenta e moram num módulo (ex.: alinhamento da imagem) */
        Object.keys(_tools).forEach(function (tool) {
            if (typeof _tools[tool].icons === 'function') _tools[tool].icons(self, root);
        });
    };

    /* ─────────────────────────────────────────────
     * [15] CONVERSORES — hooks para ozi-editor-md.js
     * ───────────────────────────────────────────── */

    OziEditor.prototype._convertIn = function (raw) {
        if (this.editorType === 'md' && _converters.mdToHtml) return _converters.mdToHtml(raw);
        return raw;
    };

    OziEditor.prototype._convertOut = function (html) {
        if (this.editorType === 'md' && _converters.htmlToMd) return _converters.htmlToMd(html);
        return html;
    };

    /* ─────────────────────────────────────────────
     * [16] SINCRONIZACAO TEXTAREA <-> CONTENT
     * ───────────────────────────────────────────── */

    OziEditor.prototype._syncFromTextarea = function () {
        var raw  = this._raw();
        var html = this._convertIn(raw);
        this.content.innerHTML = this._sanitizeLoad(html, 'api');
        this._afterLoad();
    };

    /* [v4.10.0, OZI-16] sanitiza conteudo que ENTRA no editor (init,
       setValue, saida do modo codigo) e avisa quando algo se perdeu. Antes a
       perda era silenciosa: o textarea seguia com o HTML cru e a primeira
       tecla gravava a versao limpa no banco. Colar NAO passa por aqui — limpar
       o que vem do Word e o esperado, avisar seria ruido. */
    /* [v4.10.4, SEGURANCA] classes que o sanitizador deixa passar: so as do dropdown
       "Classes" (data-ozi-editor-class), unicas que o editor grava no conteudo. */
    OziEditor.prototype._sanitizeClasses = function () {
        return (this.classDefs || []).map(function (d) { return d.cls; });
    };

    OziEditor.prototype._sanitizeLoad = function (html, source) {
        var res = _sanitizerModule().sanitize(html, { profile: this.sanitizeProfile, classes: this._sanitizeClasses() });
        this.lastSanitize = { removed: res.removed, renamed: res.renamed, profile: res.profile };
        // [3.x] o evento sai em _afterLoad, depois que o campo recebe o conteúdo limpo: `value` = o valor do campo
        // (contrato comum, autor 12/12); o HTML que entrou no sanitizador vai em `input`
        this._sanPending = res.removed.length ? {
            source: source || 'api',
            extra: { input: html, sanitized: res.html, removed: res.removed, renamed: res.renamed, profile: res.profile }
        } : null;
        if (res.removed.length) this._log('editor:sanitized', { removed: res.removed, profile: res.profile });
        return res.html;
    };

    /** Depois de carregar o conteúdo: o campo passa a ter o que o editor mostra; avisa se o sanitizador tirou algo. */
    OziEditor.prototype._afterLoad = function () {
        this._syncToTextarea();
        var p = this._sanPending;
        this._sanPending = null;
        if (p) _emitEvent(this.textarea, 'ozi:editor-sanitized', this._detail(p.source, p.extra));
    };

    OziEditor.prototype._syncToTextarea = function () {
        if (this.isSourceMode) { _setRaw(this.textarea, this.source.value); return; }
        _setRaw(this.textarea, this._isBlank() ? '' : this._convertOut(this.content.innerHTML));
    };

    /** Nada para ver: só o <br> ou o <p> que o navegador deixa quando a pessoa apaga tudo (3.x, 28/12). */
    OziEditor.prototype._isBlank = function () {
        return !this.content.textContent.replace(/[\s\u200B\uFEFF]/g, '') &&
            !this.content.querySelector('img, table, hr, video, audio, iframe');
    };

    /* ─────────────────────────────────────────────
     * [17] HELPERS DE SELECAO E PARAGRAFO
     * ───────────────────────────────────────────── */

    OziEditor.prototype._saveSelection = function () {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var range = sel.getRangeAt(0);
        if (!this.content.contains(range.commonAncestorContainer)) return;
        this._savedRange = range.cloneRange();
    };

    OziEditor.prototype._restoreSelection = function () {
        if (!this._savedRange) return;
        var sel = window.getSelection();
        if (!sel) return;
        sel.removeAllRanges();
        sel.addRange(this._savedRange);
    };

    OziEditor.prototype._getClosestSelectionNode = function (tagNames) {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return null;
        var node = sel.anchorNode;
        if (!node) return null;
        if (node.nodeType === 3) node = node.parentNode;
        tagNames = tagNames.map(function (t) { return t.toUpperCase(); });
        while (node && node !== this.content) {
            if (tagNames.indexOf(String(node.tagName || '').toUpperCase()) !== -1) return node;
            node = node.parentNode;
        }
        return null;
    };

    OziEditor.prototype._getClosestBlockElement = function () {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return null;
        var node = sel.anchorNode;
        if (!node) return null;
        if (node.nodeType === 3) node = node.parentNode;
        var blockTags = ['P','H1','H2','H3','H4','H5','H6','DIV','LI','TD','TH','PRE','BLOCKQUOTE'];
        while (node && node !== this.content) {
            if (blockTags.indexOf(String(node.tagName || '').toUpperCase()) !== -1) return node;
            node = node.parentNode;
        }
        return null;
    };

    OziEditor.prototype._getRootInlineNodes = function () {
        var result    = [];
        var root      = this.content;
        if (!root) return result;
        var blockTags = ['P','H1','H2','H3','H4','H5','H6','DIV','UL','OL','LI','PRE','TABLE','TBODY','THEAD','TR','TD','TH','BLOCKQUOTE'];
        Array.prototype.slice.call(root.childNodes || []).forEach(function (node) {
            if (node.nodeType === 3) {
                if (String(node.nodeValue || '').trim() !== '') result.push(node);
                return;
            }
            if (node.nodeType !== 1) return;
            if (blockTags.indexOf(String(node.tagName || '').toUpperCase()) !== -1) return;
            result.push(node);
        });
        return result;
    };

    OziEditor.prototype._wrapRootInlineContentInParagraph = function () {
        var root = this.content;
        if (!root) return null;
        var inlineNodes = this._getRootInlineNodes();
        if (!inlineNodes.length) return null;
        var p = document.createElement('p');
        inlineNodes.forEach(function (node) { p.appendChild(node); });
        root.insertBefore(p, root.firstChild);
        return p;
    };

    OziEditor.prototype._insertHtmlAtCursor = function (html) {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) { this.content.insertAdjacentHTML('beforeend', html); return; }
        var range = sel.getRangeAt(0);
        range.deleteContents();
        var temp = document.createElement('div');
        temp.innerHTML = html;
        var frag = document.createDocumentFragment();
        var lastNode = null, node;
        while ((node = temp.firstChild)) { lastNode = frag.appendChild(node); }
        range.insertNode(frag);
        if (lastNode) {
            range = range.cloneRange();
            range.setStartAfter(lastNode);
            range.collapse(true);
            sel.removeAllRanges();
            sel.addRange(range);
        }
    };

    OziEditor.prototype._ensureBlockForAlignment = function () {
        var block = this._getClosestBlockElement();
        if (block) return block;
        block = this._wrapRootInlineContentInParagraph();
        if (block) return block;
        this._insertHtmlAtCursor('<p><br></p>');
        return this._getClosestBlockElement();
    };

    /* ─────────────────────────────────────────────
     * [18] EXECUCAO DE FERRAMENTAS
     * ───────────────────────────────────────────── */

    OziEditor.prototype._runTool = function (tool) {
        var meta = TOOL_META[tool];
        if (!meta) return;
        if (tool === 'classes') return;
        if (tool === 'heading') return;
        /* abertura de popover ja tratada por handler dedicado em _bindEvents —
           aqui e so o no-op do dispatch generico (mesmo padrao de heading/classes) */
        if (tool === 'link' || tool === 'color' || tool === 'highlight' ||
            tool === 'image' || tool === 'table') return;
        if (tool === 'expand') { this._toggleExpand(undefined, 'user'); return; }   // [3.x E14]

        this.content.focus();

        if (meta.execCmd) {
            this._exec(meta.execCmd, null);
            this._saveSelection();
            this._syncToTextarea();
            this._updateToolbarState();
            this.emitChange();
            return;
        }

        switch (tool) {
            case 'codeblock': this._toggleCodeBlock();        break;
            case 'source':    this._toggleSourceMode();       break;
            /* [v4.8.0] `table` saiu daqui: virou popover (ver [13e]) e ja
               retorna na guarda no topo deste metodo, junto de link/color/
               highlight/image */
            case 'clear':     this._clearFormat();            break;
            case 'left':      this._applyTextAlign('left');    break;
            case 'center':    this._applyTextAlign('center');  break;
            case 'right':     this._applyTextAlign('right');   break;
            case 'justify':   this._applyTextAlign('justify'); break;
            case 'quote':     this._toggleQuote();             break;
            case 'hr':        this._insertHr();                break;
            /* [v4.9.0] fora de lista nao fazem nada (o botao ja aparece
               desabilitado por _updateToolbarState) — `return` pula a cauda
               sincrona, que emitiria ozi:change sem nada ter mudado */
            case 'indent':    if (!this._applyListIndent(true))  return; break;
            case 'outdent':   if (!this._applyListIndent(false)) return; break;
            /* assincronas — cuidam do proprio sync/emit ao resolver, por
               isso `return` em vez de `break` (pulam a cauda sincrona abaixo) */
            case 'paste':     this._pasteFromClipboard(false); return;
            case 'pasteFmt':  this._pasteFromClipboard(true);  return;
            case 'h1': case 'h2': case 'h3':
            case 'h4': case 'h5': case 'h6':
                this._toggleHeading(tool); break;
        }

        this._syncToTextarea();
        this._updateToolbarState();
        this.emitChange();
    };

    /* ─────────────────────────────────────────────
     * [19] HEADING / CODEBLOCK / TABLE / CLEAR / ALIGN
     * ───────────────────────────────────────────── */

    OziEditor.prototype._toggleHeading = function (level) {
        var block = this._getClosestBlockElement();
        if (!block) {
            block = this._wrapRootInlineContentInParagraph();
            if (!block) { this._insertHtmlAtCursor('<p><br></p>'); block = this._getClosestBlockElement(); }
        }
        if (!block) return;

        var currentTag = String(block.tagName || '').toLowerCase();
        var targetTag  = currentTag === level ? 'p' : level;
        var newBlock   = document.createElement(targetTag);

        if (block.className)                      newBlock.className = block.className;
        if (block.style && block.style.textAlign) newBlock.style.textAlign = block.style.textAlign;

        while (block.firstChild) newBlock.appendChild(block.firstChild);
        block.parentNode.replaceChild(newBlock, block);

        var sel = window.getSelection();
        if (sel) {
            var range = document.createRange();
            range.selectNodeContents(newBlock);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        this._saveSelection();
    };

    /* mesmo padrao do _toggleHeading (troca a tag do bloco), so que entre
       p<->blockquote em vez de p<->hX */
    OziEditor.prototype._toggleQuote = function () {
        var block = this._getClosestBlockElement();
        if (!block) {
            block = this._wrapRootInlineContentInParagraph();
            if (!block) { this._insertHtmlAtCursor('<p><br></p>'); block = this._getClosestBlockElement(); }
        }
        if (!block) return;

        var currentTag = String(block.tagName || '').toLowerCase();
        var targetTag  = currentTag === 'blockquote' ? 'p' : 'blockquote';
        var newBlock   = document.createElement(targetTag);

        if (block.className)                      newBlock.className = block.className;
        if (block.style && block.style.textAlign) newBlock.style.textAlign = block.style.textAlign;

        while (block.firstChild) newBlock.appendChild(block.firstChild);
        block.parentNode.replaceChild(newBlock, block);

        var sel = window.getSelection();
        if (sel) {
            var range = document.createRange();
            range.selectNodeContents(newBlock);
            range.collapse(false);
            sel.removeAllRanges();
            sel.addRange(range);
        }
        this._saveSelection();
    };

    OziEditor.prototype._insertHr = function () {
        this._exec('insertHTML', '<hr><p><br></p>');
    };

    OziEditor.prototype._toggleCodeBlock = function () {
        var sel = window.getSelection();
        if (!sel || !sel.rangeCount) return;
        var node  = sel.getRangeAt(0).commonAncestorContainer;
        var start = node.nodeType === 3 ? node.parentElement : node;
        var pre   = (start && start.closest) ? start.closest('pre') : null;

        if (pre && this.content.contains(pre)) {
            var parent = pre.parentNode;
            while (pre.firstChild) parent.insertBefore(pre.firstChild, pre);
            parent.removeChild(pre);
        } else {
            var range = sel.getRangeAt(0);
            var preEl = document.createElement('pre');
            var code  = document.createElement('code');
            try { code.appendChild(range.extractContents()); }
            catch (e) { code.textContent = sel.toString(); }
            preEl.appendChild(code);
            range.insertNode(preEl);
        }
    };

    /* ─────────────────────────────────────────────
     * [19b] INDENTACAO DE LISTA — v4.9.0
     * ───────────────────────────────────────────── */

    /* true = o caret esta dentro de um item de lista. E a UNICA condicao em
       que indent/outdent agem: fora de lista o `indent` nativo vira
       <blockquote style="margin-left:40px"> e, como o sanitizador apaga o
       style, o texto viraria uma CITACAO de verdade (medido em probe). */
    OziEditor.prototype._inListItem = function () {
        return !!this._getClosestSelectionNode(['LI']);
    };

    /* O `indent` do Chromium produz markup INVALIDO dentro de lista:
           <ul><li>um</li><ul><li>dois</li></ul></ul>
       com o <ul> aninhado como IRMAO do <li>, nao filho dele. Alem de
       invalido, isso APAGA o item na conversao pra MD (o _listToMd itera
       filhos diretos e ignora o que nao e <li>).
       Esta funcao move cada lista solta pra dentro do <li> imediatamente
       anterior — a forma valida, que sobrevive ao round-trip. Roda logo
       depois do execCommand: medido que o undo nativo continua desfazendo
       os dois passos de uma vez (ver changelog da 4.9.0). */
    OziEditor.prototype._normalizeNestedLists = function () {
        var soltas = this.content.querySelectorAll('ul > ul, ul > ol, ol > ul, ol > ol');
        Array.prototype.forEach.call(soltas, function (lista) {
            var anterior = lista.previousElementSibling;

            /* sem <li> antes (lista aninhada logo na 1a posicao) nao ha onde
               encaixar sem inventar conteudo — cria um <li> vazio pra
               segurar o nivel, que e o que o browser renderiza de todo jeito */
            if (!anterior || anterior.tagName !== 'LI') {
                anterior = document.createElement('li');
                lista.parentNode.insertBefore(anterior, lista);
            }
            anterior.appendChild(lista);
        });
    };

    /* `indent` true / `outdent` false. Devolve se algo foi aplicado — o
       chamador so sincroniza/emite quando houve mudanca de verdade. */
    OziEditor.prototype._applyListIndent = function (isIndent) {
        if (!this._inListItem()) return false;

        this.content.focus();
        try {
            this._exec(isIndent ? 'indent' : 'outdent', null);
        } catch (err) {
            return false;
        }

        /* so o indent cria lista solta; o outdent devolve markup valido
           (medido) — mas normalizar nos dois e barato e cobre o caso de a
           arvore ja estar torta de um paste ou de um setValue do host */
        this._normalizeNestedLists();
        this._saveSelection();
        return true;
    };

    OziEditor.prototype._clearFormat = function () {
        this._exec('removeFormat', null);
        this._exec('unlink', null);
        var sel = window.getSelection();
        if (sel && sel.rangeCount) {
            var node = sel.getRangeAt(0).commonAncestorContainer;
            if (node.nodeType === 3) node = node.parentNode;
            if (node && node.removeAttribute) node.removeAttribute('style');
        }
    };

    OziEditor.prototype._applyTextAlign = function (align) {
        this._restoreSelection();
        var block = this._ensureBlockForAlignment();
        if (!block) return;
        block.style.textAlign = align;
        this._saveSelection();
    };

    /* ─────────────────────────────────────────────
     * [20] MODO SOURCE
     * ───────────────────────────────────────────── */

    OziEditor.prototype._toggleSourceMode = function () {
        this.isSourceMode ? this._exitSourceMode() : this._enterSourceMode();
    };

    OziEditor.prototype._enterSourceMode = function () {
        this._syncToTextarea();
        this.source.value = this._raw();
        this.source.style.display = 'block';
        this.content.style.display = 'none';
        this._setToolActive('source', true);
        this.isSourceMode = true;
    };

    OziEditor.prototype._exitSourceMode = function () {
        var raw  = this.source.value;
        var html = this._convertIn(raw);
        this.content.innerHTML = this._sanitizeLoad(html, 'user');
        this.content.style.display = '';
        this.source.style.display = 'none';
        this._setToolActive('source', false);
        this.isSourceMode = false;
        this._afterLoad();
    };

    /* ─────────────────────────────────────────────
     * [21] ESTADO DA TOOLBAR
     * ───────────────────────────────────────────── */

    OziEditor.prototype._setToolActive = function (tool, active) {
        Array.prototype.forEach.call(this.toolbar.querySelectorAll('[data-ozi-editor-tool="' + tool + '"]'), function (b) {
            b.classList.toggle('ozi-editor-btn--active', !!active);
            if (PRESSABLE[tool]) b.setAttribute('aria-pressed', active ? 'true' : 'false');   // [3.x E12]
        });
    };

    OziEditor.prototype._updateToolbarState = function () {
        var self = this;

        ['bold', 'italic', 'underline'].forEach(function (cmd) {
            var active = false;
            active = self._state(cmd);
            self._setToolActive(cmd, active);
        });

        /* strike: nome do tool difere do nome do comando nativo (strikeThrough) */
        var strikeActive = false;
        strikeActive = self._state('strikeThrough');
        self._setToolActive('strike', strikeActive);

        var inCode = false;
        var sel = window.getSelection();
        if (sel && sel.rangeCount) {
            var node  = sel.getRangeAt(0).commonAncestorContainer;
            var start = node.nodeType === 3 ? node.parentElement : node;
            var pc    = (start && start.closest) ? start.closest('pre, code') : null;
            inCode = !!(pc && self.content.contains(pc));
        }
        self._setToolActive('codeblock', inCode);

        ['left', 'center', 'right'].forEach(function (align) {
            var active = false;
            active = self._state('justify' + align.charAt(0).toUpperCase() + align.slice(1));
            self._setToolActive(align, active);
        });

        /* justifyFull e o nome nativo do "justificado completo" (diferente do
           padrao 'justify'+Cap dos 3 acima) */
        var justifyActive = false;
        justifyActive = self._state('justifyFull');
        self._setToolActive('justify', justifyActive);

        /* [v4.9.0] indent/outdent só se aplicam dentro de lista — fora dela
           o botão fica DESABILITADO em vez de virar citação (o `indent`
           nativo produz <blockquote> num parágrafo). `disabled` real, não só
           classe: assim o botão também para de receber o clique.
           Guardado por self.isDisabled pra não reabilitar botão de um editor
           inteiro desabilitado (_setDisabled marca todos). */
        var emLista = self._inListItem();
        ['indent', 'outdent'].forEach(function (tool) {
            Array.prototype.forEach.call(
                self.toolbar.querySelectorAll('.ozi-editor-btn[data-ozi-editor-tool="' + tool + '"]'),
                function (b) { b.disabled = self.isDisabled ? true : !emLista; }
            );
        });

        var block      = self._getClosestBlockElement();
        var currentTag = block ? String(block.tagName || '').toLowerCase() : '';
        Array.prototype.forEach.call(self.toolbar.querySelectorAll('.ozi-editor-btn--heading'), function (b) {
            b.classList.toggle('ozi-editor-btn--active', /^h[1-6]$/.test(currentTag));
        });
        self._setToolActive('quote', currentTag === 'blockquote');

        /* varre TODOS os popovers de heading/classes abertos (nao so "o
           ultimo" — a toolbar responsiva pode ter mais de uma instancia
           simultanea no DOM, uma por variante de breakpoint); id sempre
           comeca com "heading-"/"classes-" (ver _buildHeadingButton/
           _buildClassesButton) */
        (self._popovers || []).forEach(function (p) {
            if (!_isShown(p.el)) return;
            if (/^heading-/.test(p.name)) self._updateHeadingDropdownChecks(p.el);
            else if (/^classes-/.test(p.name)) self._updateClassDropdownChecks(p.el);
        });

        self._rovingSync();   // [3.x E12] indent/outdent mudam de habilitado aqui
    };

    /* ─────────────────────────────────────────────
     * [21b] TECLADO NA TOOLBAR (3.x E12)
     * Padrão WAI-ARIA de toolbar: uma parada de Tab (o botão "atual" tem tabindex 0, os outros -1),
     * setas ←/→ andam entre os botões que dá para usar (com volta), Home/End nas pontas. Cada variante
     * de breakpoint tem o seu atual (a escondida não pega foco). Um atual que ficou desabilitado ou
     * dentro de um painel {} fechado passa para o primeiro que dá para usar: sem isso o Tab pularia a
     * toolbar inteira.
     * ───────────────────────────────────────────── */

    var NAV_SKIP = '[role="dialog"], [role="menu"], .ozi-editor-popover';

    OziEditor.prototype._navRoots = function () {
        var vs = this.toolbar ? this.toolbar.querySelectorAll('.ozi-editor-toolbar-variant') : [];
        return vs.length ? Array.prototype.slice.call(vs) : (this.toolbar ? [this.toolbar] : []);
    };

    OziEditor.prototype._navItems = function (root) {
        return Array.prototype.filter.call(root.querySelectorAll('button.ozi-editor-btn'), function (b) {
            if (b.closest(NAV_SKIP)) return false;
            // setas do modo Scroll: só para o mouse (o foco já rola a faixa até o botão)
            if (b.matches('.ozi-editor-btn--scroll-prev, .ozi-editor-btn--scroll-next')) { b.tabIndex = -1; return false; }
            return true;
        });
    };

    function _navUsable(b) {
        if (b.disabled) return false;
        var panel = b.closest('[data-ozi-editor-collapse-panel]');
        return !(panel && panel.style.display === 'none');
    }

    OziEditor.prototype._rovingSync = function () {
        var self = this;
        self._navRoots().forEach(function (root) {
            var items = self._navItems(root);
            var cur = null;
            items.forEach(function (b) { if (!cur && b.tabIndex === 0 && b.hasAttribute('tabindex') && _navUsable(b)) cur = b; });
            if (!cur) items.forEach(function (b) { if (!cur && _navUsable(b)) cur = b; });
            items.forEach(function (b) { b.tabIndex = b === cur ? 0 : -1; });
        });
    };

    OziEditor.prototype._rovingSet = function (btn) {
        var root = btn.closest('.ozi-editor-toolbar-variant') || this.toolbar;
        this._navItems(root).forEach(function (b) { b.tabIndex = b === btn ? 0 : -1; });
    };

    OziEditor.prototype._onToolbarKey = function (e) {
        var k = e.key;
        if (k !== 'ArrowRight' && k !== 'ArrowLeft' && k !== 'Home' && k !== 'End') return;
        var btn = e.target && e.target.closest ? e.target.closest('button.ozi-editor-btn') : null;
        if (!btn || !this.toolbar.contains(btn) || btn.closest(NAV_SKIP)) return;
        var root  = btn.closest('.ozi-editor-toolbar-variant') || this.toolbar;
        var items = this._navItems(root).filter(function (b) { return _navUsable(b) && _isShown(b); });
        var i = items.indexOf(btn);
        if (i < 0 || !items.length) return;
        var n = items.length;
        var next = k === 'Home' ? 0 : k === 'End' ? n - 1 : (i + (k === 'ArrowRight' ? 1 : -1) + n) % n;
        e.preventDefault();
        this._rovingSet(items[next]);
        items[next].focus();
    };

    /* ─────────────────────────────────────────────
     * [22] EVENTOS — delegacao nativa por wrap (rastreada p/ destroy)
     * ───────────────────────────────────────────── */

    OziEditor.prototype._closestIn = function (target, selector) {
        var found = target && target.closest ? target.closest(selector) : null;
        return (found && this.wrap.contains(found)) ? found : null;
    };

    OziEditor.prototype._bindEvents = function () {
        var self = this;

        /* [3.x E12] teclado na toolbar: setas/Home/End (ver [21b]); o botão que recebe foco vira o atual */
        self._on(self.toolbar, 'keydown', function (e) { self._onToolbarKey(e); });
        self._on(self.toolbar, 'focusin', function (e) {
            var b = e.target && e.target.closest ? e.target.closest('button.ozi-editor-btn') : null;
            if (b && !b.closest(NAV_SKIP) && _navUsable(b)) self._rovingSet(b);
        });

        /* [3.x E12] achado: todo botão do editor age no `mousedown` (guarda a seleção do texto), e Enter/
           Espaço num botão só geram `click` — pelo teclado nada funcionava. O clique de teclado
           (`detail === 0`) passa pelo mesmo caminho do mouse; o do mouse (detail ≥ 1) já agiu no mousedown. */
        self._on(self.wrap, 'click', function (e) {
            if (e.detail !== 0) return;
            var b = e.target && e.target.closest ? e.target.closest('button') : null;
            if (!b || b.disabled || !self.wrap.contains(b) || self.content.contains(b)) return;
            var md;
            try { md = new MouseEvent('mousedown', { bubbles: true, cancelable: true, button: 0, view: window }); }
            catch (err) { md = document.createEvent('MouseEvents'); md.initEvent('mousedown', true, true); }
            b.dispatchEvent(md);
        });

        /* [3.x E14] Esc: fecha primeiro o popover aberto (o foco volta ao botão dele); sem popover, sai da
           tela cheia */
        self._on(self.wrap, 'keydown', function (e) {
            if (e.key !== 'Escape' && e.key !== 'Esc') return;
            var open = (self._popovers || []).filter(function (p) { return _isShown(p.el); });
            if (open.length) {
                e.preventDefault();
                var inside = null;
                open.forEach(function (p) { if (p.el.contains(document.activeElement)) inside = p; });
                self._closeAllPopovers();
                if (inside) {
                    var trig = self.wrap.querySelector(inside.triggerSelector);
                    if (trig) trig.focus();
                }
                return;
            }
            if (self.isExpanded) { e.preventDefault(); self._toggleExpand(false, 'user'); }
        });

        /* [3.x E13] Ctrl+Enter / ⌘+Enter envia o form (texto e modo código). Sem <form>, o aviso saiu na
           montagem e o atalho não faz nada. */
        self._on(self.wrap, 'keydown', function (e) {
            if (!self.ctrlEnter || e.key !== 'Enter' || !(e.ctrlKey || e.metaKey)) return;
            if (!self._closestIn(e.target, '.ozi-editor-content, .ozi-editor-source')) return;
            e.preventDefault();
            if (self.isDisabled) return;
            var form = self.textarea.form || self.textarea.closest('form');
            if (!form) return;
            self._syncToTextarea();
            if (typeof form.requestSubmit === 'function') form.requestSubmit();
        });

        /* botao de ferramenta (exclui classes, incompativel, o chevron de
           colapso e as setas de scroll — chrome estrutural da toolbar
           responsiva, nao ferramenta do TOOL_META) */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '.ozi-editor-btn:not(.ozi-editor-btn--classes):not(.ozi-editor-btn--incompatible):not(.ozi-editor-btn--pending):not(.ozi-editor-btn--collapse-toggle):not(.ozi-editor-btn--scroll-prev):not(.ozi-editor-btn--scroll-next)');
            if (!btn) return;
            e.preventDefault();
            if (!self.isDisabled) {
                self._restoreSelection();
                self._runTool(btn.getAttribute('data-ozi-editor-tool'));
            }
        });

        /* setas de scroll horizontal (modo Scroll) — chrome estrutural, sem
           data-ozi-editor-tool (excluido acima). Track e sempre irma direta
           da seta dentro do mesmo .ozi-editor-toolbar-scroll, nao precisa de
           id de correlacao como o colapso. Sem checagem propria de
           self.isDisabled aqui (diferente do dispatcher generico de tool,
           que executa execCommand no conteudo) — _setDisabled() ja marca
           TODO .ozi-editor-btn (inclusive estas setas e o collapse-toggle)
           como disabled=true quando o editor esta desabilitado, entao o
           guard de btn.disabled abaixo ja cobre o caso, uniforme com o
           resto da toolbar. */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '.ozi-editor-btn--scroll-prev, .ozi-editor-btn--scroll-next');
            if (!btn || btn.disabled) return;
            e.preventDefault();
            var track = btn.parentNode.querySelector('.ozi-editor-toolbar-scroll-track');
            if (!track) return;
            var dir = btn.getAttribute('data-ozi-editor-scroll-dir') === 'prev' ? -1 : 1;
            /* sem behavior:'smooth' de proposito — mesmo precedente do modo
               Colapso ("display puro, sem animacao, acabamento fica pra
               depois"); smooth-scroll tambem nao avanca em Chromium headless
               sob virtual-time-budget (achado empirico rodando o aceite),
               instantaneo e testavel deterministicamente. */
            track.scrollBy({ left: dir * Math.max(track.clientWidth * 0.8, 40) });
        });

        /* botao heading — abre/fecha dropdown. _togglePopover ja fecha
           qualquer outro popover aberto sozinho (inclusive um classes de
           outra variante de breakpoint) — nao precisa mais de force-close
           manual do dropdown irmao. */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '.ozi-editor-btn--heading');
            if (!btn) return;
            e.preventDefault();
            if (!self.isDisabled) self._togglePopover(btn.getAttribute('data-ozi-editor-popover-id'));
        });

        /* item de heading */
        self._on(self.wrap, 'mousedown', function (e) {
            var it = self._closestIn(e.target, '.ozi-editor-heading-item');
            if (!it) return;
            e.preventDefault();
            if (self.isDisabled) return;
            var level = it.getAttribute('data-ozi-heading');
            self._togglePopover(self._popoverIdFromElement(it), true);
            self._restoreSelection();
            self._toggleHeading(level);
            self._syncToTextarea();
            self._updateToolbarState();
            self.emitChange();
        });

        /* botao classes — abre/fecha dropdown */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '.ozi-editor-btn--classes');
            if (!btn) return;
            e.preventDefault();
            if (!self.isDisabled) self._togglePopover(btn.getAttribute('data-ozi-editor-popover-id'));
        });

        /* item de classe */
        self._on(self.wrap, 'mousedown', function (e) {
            var it = self._closestIn(e.target, '.ozi-editor-classes-item');
            if (!it) return;
            e.preventDefault();
            if (self.isDisabled) return;
            var cls = it.getAttribute('data-ozi-class');
            self._togglePopover(self._popoverIdFromElement(it), true);
            self._restoreSelection();
            self._applyClass(cls);
            self._updateToolbarState();
        });

        /* botoes de popover (link/color/highlight/image/table) — abrem seu
           proprio popover. `table` entrou na v4.8.0: ate a 4.7.1 era acao
           direta do dispatcher generico (inseria uma 2x2 fixa). */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target,
                '.ozi-editor-btn[data-ozi-editor-tool="link"], ' +
                '.ozi-editor-btn[data-ozi-editor-tool="color"], ' +
                '.ozi-editor-btn[data-ozi-editor-tool="highlight"], ' +
                '.ozi-editor-btn[data-ozi-editor-tool="image"], ' +
                '.ozi-editor-btn[data-ozi-editor-tool="table"]');
            if (!btn) return;
            e.preventDefault();
            if (!self.isDisabled) self._togglePopover(btn.getAttribute('data-ozi-editor-popover-id'));
        });

        /* popover flutuante (v4.7.1) — `position:fixed` nao acompanha o
           trigger sozinho. CAPTURE no `scroll` porque o evento nao borbulha:
           sem capture, rolar o proprio `.ozi-editor-content` (ou qualquer
           container do host) deixaria o popover parado na tela. Gateado por
           "tem popover aberto?" dentro do _repositionOpenPopovers, entao o
           custo e um `forEach` vazio enquanto nada esta aberto. Registrado
           pelo `_on` = removido pelo `destroy()`. */
        var onReposition = function (e) {
            /* [v4.9.1] rolagem DENTRO do popover (o texto de um input de URL
               longo rola ao focar/digitar) nao move o trigger: ignorar. Antes,
               com o trigger fora da viewport, ela fechava o popover na cara do
               usuario — inclusive enquanto ele digitava a URL. */
            var t = e && e.target;
            if (t && t.closest && t.closest('.ozi-editor-popover')) return;
            self._repositionOpenPopovers();
        };
        self._on(window, 'scroll', onReposition, true);
        self._on(window, 'resize', onReposition);

        /* chevron de colapso (toolbar responsiva) — abre/fecha a 2a linha
           inline irma da row (data-ozi-editor-collapse-id liga trigger e
           painel, nao adjacencia de DOM — cobre 2 {} na mesma linha).
           display puro, sem animacao de altura (acabamento fica pra depois,
           a pedido do usuario). */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '.ozi-editor-btn--collapse-toggle');
            if (!btn) return;
            e.preventDefault();
            var id = btn.getAttribute('data-ozi-editor-collapse-id');
            var panel = self.wrap.querySelector('[data-ozi-editor-collapse-panel][data-ozi-editor-collapse-id="' + id + '"]');
            if (!panel) return;
            var open = panel.style.display === 'none';
            panel.style.display = open ? '' : 'none';
            btn.classList.toggle('is-open', open);
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
            var label = _t(open ? 'editor.fewerTools' : 'editor.moreTools');
            btn.title = label; btn.setAttribute('aria-label', label);
            self._rovingSync();   // [3.x E12] o atual pode ter ficado no painel fechado
        });

        /* popover de link — aplicar (le o input a partir do popover do
           proprio botao clicado, nao de um campo singular na instancia —
           necessario desde que a toolbar responsiva permite mais de um
           popover "link" simultaneo no DOM) */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '[data-ozi-editor-link-apply]');
            if (!btn) return;
            e.preventDefault();
            if (self.isDisabled) return;
            var input = btn.closest('.ozi-editor-popover').querySelector('[data-ozi-editor-link-input]');
            self._restoreSelection();
            self._applyLink(input.value);
            self._togglePopover(self._popoverIdFromElement(btn), true);
        });

        /* popover de link — remover */
        self._on(self.wrap, 'mousedown', function (e) {
            var btn = self._closestIn(e.target, '[data-ozi-editor-link-remove]');
            if (!btn || btn.disabled) return;
            e.preventDefault();
            if (self.isDisabled) return;
            self._restoreSelection();
            self._removeLink();
            self._togglePopover(self._popoverIdFromElement(btn), true);
        });

        /* popover de link — Enter no campo de URL aplica */
        self._on(self.wrap, 'keydown', function (e) {
            var input = self._closestIn(e.target, '[data-ozi-editor-link-input]');
            if (!input) return;
            if (e.key !== 'Enter') return;
            e.preventDefault();
            self._restoreSelection();
            self._applyLink(input.value);
            self._togglePopover(self._popoverIdFromElement(input), true);
        });

        /* popover de cor/realce — clique num swatch aplica. `data-ozi-editor-
           popover-wrap` agora carrega o ID UNICO do popover (nao mais o
           nome bruto do tool, ver secao [11b]) — o nome semantico
           ('color'/'highlight', que _applySwatchColor precisa pra saber
           foreColor vs hiliteColor) e derivado do id via
           _toolFromPopoverId; fechar o popover certo usa o id direto. */
        self._on(self.wrap, 'mousedown', function (e) {
            var sw = self._closestIn(e.target, '[data-ozi-editor-swatch]');
            if (!sw) return;
            e.preventDefault();
            if (self.isDisabled) return;
            var id = self._popoverIdFromElement(sw);
            if (!id) return;
            self._restoreSelection();
            self._applySwatchColor(self._toolFromPopoverId(id), sw.getAttribute('data-ozi-editor-swatch'));
            self._togglePopover(id, true);
        });

        /* popover de cor/realce — "nenhuma" remove a cor. `data-ozi-editor-
           swatch-none` continua guardando o nome SEMANTICO do tool (setado
           direto em _buildColorButton, nao afetado pelo refactor de id) —
           so o fechamento do popover precisa do id, resolvido pelo elemento
           clicado. */
        self._on(self.wrap, 'mousedown', function (e) {
            var none = self._closestIn(e.target, '[data-ozi-editor-swatch-none]');
            if (!none) return;
            e.preventDefault();
            if (self.isDisabled) return;
            var tool = none.getAttribute('data-ozi-editor-swatch-none');
            self._restoreSelection();
            self._applySwatchColor(tool, 'inherit');
            self._togglePopover(self._popoverIdFromElement(none), true);
        });

        /* popover de cor/realce — "customizar" (input nativo type=color),
           aplica no 'change' (usuario fechou o seletor do SO/navegador) */
        self._on(self.wrap, 'change', function (e) {
            var input = self._closestIn(e.target, '[data-ozi-editor-swatch-custom]');
            if (!input) return;
            if (self.isDisabled) return;
            var tool = input.getAttribute('data-ozi-editor-swatch-custom');
            self._restoreSelection();
            self._applySwatchColor(tool, input.value);
            self._togglePopover(self._popoverIdFromElement(input), true);
        });

        /* clique fora — fecha qualquer popover aberto (heading/classes/link/color/highlight) */
        self._on(document, 'mousedown', function (e) {
            self._closeOutsidePopovers(e.target);
        });

        /* selecao no content */
        var onContentSel = function (e) {
            if (!self._closestIn(e.target, '.ozi-editor-content')) return;
            self._saveSelection();
            self._updateToolbarState();
        };
        self._on(self.wrap, 'keyup', onContentSel);
        self._on(self.wrap, 'mouseup', onContentSel);

        /* focus (delegado via focusin, que borbulha) */
        self._on(self.wrap, 'focusin', function (e) {
            if (!self._closestIn(e.target, '.ozi-editor-content')) return;
            self._saveSelection();
        });
        /* [3.x E6] ao sair (ex.: clique num botão de fora que chama insert), a seleção ainda está no conteúdo */
        self._on(self.wrap, 'focusout', function (e) {
            if (!self._closestIn(e.target, '.ozi-editor-content')) return;
            self._saveSelection();
        });

        /* input — content ou source */
        self._on(self.wrap, 'input', function (e) {
            if (self._closestIn(e.target, '.ozi-editor-content')) {
                self._saveSelection();
                self._syncToTextarea();
                self.emitChange();
            } else if (self._closestIn(e.target, '.ozi-editor-source')) {
                self._syncToTextarea();
                self.emitChange();
            }
        });

        /* [v4.9.0] Tab / Shift+Tab — indenta SO dentro de item de lista.
           Fora de lista o evento passa direto e o Tab segue levando o foco
           pro proximo campo: capturar sempre prenderia quem navega por
           teclado dentro do editor, sem saida (decisao do usuario). Por isso
           o preventDefault fica DEPOIS do guard de lista, nao antes. */
        self._on(self.wrap, 'keydown', function (e) {
            if (e.key !== 'Tab') return;
            if (!self._closestIn(e.target, '.ozi-editor-content')) return;
            if (self.isDisabled || self.isSourceMode) return;
            if (!self._inListItem()) return;   /* deixa o foco sair */

            e.preventDefault();
            if (self._applyListIndent(!e.shiftKey)) {
                self._syncToTextarea();
                self._updateToolbarState();
                self.emitChange();
            }
        });

        /* Enter no content — insere paragrafo fora de code/list/table */
        self._on(self.wrap, 'keydown', function (e) {
            if (!self._closestIn(e.target, '.ozi-editor-content')) return;
            if (self.isDisabled || self.isSourceMode) return;
            if (self.ctrlEnter && (e.ctrlKey || e.metaKey)) return;   // [3.x E13] é o envio, não parágrafo
            if (e.key === 'Enter' && !e.shiftKey) {
                var inCode  = self._getClosestSelectionNode(['PRE', 'CODE']);
                var inList  = self._getClosestSelectionNode(['UL', 'OL', 'LI']);
                var inTable = self._getClosestSelectionNode(['TD', 'TH']);
                if (!inCode && !inList && !inTable) {
                    e.preventDefault();
                    try { self._exec('insertParagraph', null); }
                    catch (err) { self._insertHtmlAtCursor('<p><br></p>'); }
                    setTimeout(function () {
                        self._saveSelection();
                        self._syncToTextarea();
                        self._updateToolbarState();
                    }, 0);
                }
            }
        });

        /* paste — sanitiza */
        self._on(self.wrap, 'paste', function (e) {
            if (!self._closestIn(e.target, '.ozi-editor-content')) return;
            e.preventDefault();
            var clip = e.clipboardData || window.clipboardData;
            var html = clip ? clip.getData('text/html') : '';
            var text = clip ? clip.getData('text/plain') : '';
            if (html)      { self._exec('insertHTML', _sanitizeHtml(html, self.sanitizeProfile, self._sanitizeClasses())); }
            else if (text) { self._exec('insertText', text); }
            self._saveSelection();
            self._syncToTextarea();
            self.emitChange();
        });

        /* submit do form — garante sync final */
        var form = self.textarea.closest('form');
        if (form) self._on(form, 'submit', function () { self._syncToTextarea(); });
    };

    /* ─────────────────────────────────────────────
     * [23] VALIDACAO
     * ───────────────────────────────────────────── */

    OziEditor.prototype.isValid = function () {
        if (this.isDisabled) return true;
        if (this._tooLong()) return false;   // [3.x E11] o limite vale também no opcional
        if (!this.isRequired()) return true;
        var tmp = document.createElement('div');
        tmp.innerHTML = this.getValue();
        return (tmp.textContent || '').trim().length > 0;
    };

    OziEditor.prototype._markInvalid = function (message) {
        _classListOp(this.wrap, _classMap('invalid', 'ozi-invalid'), 'add');
        // [3.x V6, camada 5] erro do servidor no textarea (data-ozi-error="{{ $message }}"): a mensagem dele vence;
        // sai quando a pessoa mexe (o ozi-validate tira o atributo no input do campo)
        // [3.x B13] `message`: o mesmo erro, vindo da moldura (data-ozi-field)
        var server = message || String(this.textarea.getAttribute('data-ozi-error') || '').trim();
        this.feedback.textContent = server || (this._tooLong() ? this._maxMessage() : this.requiredMessage);
        this.feedback.style.display = 'block';
        this.content.setAttribute('aria-invalid', 'true');   // [3.x E12]
        this._syncName();   // [3.x B13] a mensagem entra na descrição
    };

    OziEditor.prototype._clearInvalid = function () {
        _classListOp(this.wrap, _classMap('invalid', 'ozi-invalid'), 'remove');
        _classListOp(this.wrap, _classMap('valid',   'ozi-valid'),   'remove');
        this.feedback.style.display = 'none';
        this.content.removeAttribute('aria-invalid');
        this._syncName();
    };

    OziEditor.prototype.validate = function (focusOnError) {
        var valid = this.isValid();
        if (!valid) {
            this._markInvalid();
            if (focusOnError) this.content.focus();
        } else {
            this._clearInvalid();
            if (this.isRequired()) _classListOp(this.wrap, _classMap('valid', 'ozi-valid'), 'add');
        }
        return valid;
    };

    OziEditor.prototype.setState = function (state, message) {
        this._clearInvalid();
        if (state === 'invalid') this._markInvalid(message);
        if (state === 'valid')   _classListOp(this.wrap, _classMap('valid', 'ozi-valid'), 'add');
    };

    /* ─────────────────────────────────────────────
     * [24] DISABLED
     * ───────────────────────────────────────────── */

    OziEditor.prototype._setDisabled = function (state) {
        this.isDisabled = !!state;
        this.content.setAttribute('contenteditable', state ? 'false' : 'true');
        // [3.x E8] o lugar de um módulo que não chegou continua desabilitado
        Array.prototype.forEach.call(this.toolbar.querySelectorAll('.ozi-editor-btn'), function (b) {
            b.disabled = !!state || b.hasAttribute('data-ozi-editor-tool-pending');
        });
        this._updateScrollArrows();   // as setas da barra que rola seguem a posição, não a varredura acima
        this.wrap.classList.toggle('ozi-editor--disabled', !!state);
        this._rovingSync();   // [3.x E12]
    };

    /* ─────────────────────────────────────────────
     * [25] I/O PUBLICO
     * ───────────────────────────────────────────── */

    OziEditor.prototype.getValue = function () {
        if (this._mounted) this._syncToTextarea();
        return this._raw();
    };

    /** Troca o conteúdo (API, el.value, wire:model). Passa pelo sanitizador; emite ozi:change com source 'api'. */
    OziEditor.prototype.setValue = function (v) {
        v = v == null ? '' : String(v);
        var html      = this._convertIn(v);
        var sanitized = this._sanitizeLoad(html, 'api');
        this.content.innerHTML = sanitized;
        if (this.isSourceMode) {
            // no modo código o campo é o texto do código
            this.source.value = v;
        }
        this._afterLoad();   // o campo fica com o que o editor mostra (limpo); ozi:editor-sanitized, se tirou algo
        this._log('editor:value', { length: v.length });
        this.emitChange('api');
    };

    /** A seleção dentro da área editável agora, ou a última salva; null se não há. */
    OziEditor.prototype._currentRange = function () {
        var sel = window.getSelection();
        if (sel && sel.rangeCount) {
            var r = sel.getRangeAt(0);
            if (this.content.contains(r.commonAncestorContainer)) return r.cloneRange();
        }
        if (this._savedRange && this.content.contains(this._savedRange.commonAncestorContainer)) return this._savedRange.cloneRange();
        return null;
    };

    /**
     * [3.x E6, autor 12/12] Insere HTML onde está o cursor. Sem cursor: no fim do conteúdo. Com seleção: DEPOIS
     * dela (não apaga o que o usuário selecionou). Passa pelo sanitizador (perfil do editor); entra no undo
     * nativo (insertHTML pelo motor); emite ozi:change com source 'api'. No modo código, entra como texto no
     * código, convertido para o formato do campo (md/html).
     */
    OziEditor.prototype.insert = function (html) {
        if (!this._mounted || this.isDisabled) return false;
        var clean = _sanitizeHtml(html == null ? '' : String(html), this.sanitizeProfile, this._sanitizeClasses());
        if (!clean) return false;

        if (this.isSourceMode) {
            var src = this.source, text = this._convertOut(clean);
            var at  = typeof src.selectionEnd === 'number' ? src.selectionEnd : src.value.length;
            src.value = src.value.slice(0, at) + text + src.value.slice(at);
            try { src.setSelectionRange(at + text.length, at + text.length); } catch (e) {}
            this._log('editor:insert', { length: clean.length, mode: 'source' });
            this.emitChange('api');
            return true;
        }

        var range = this._currentRange();
        if (!range) {
            range = document.createRange();
            range.selectNodeContents(this.content);
        }
        range.collapse(false);

        var prev = document.activeElement;
        try { this.content.focus({ preventScroll: true }); } catch (e) { this.content.focus(); }
        var sel = window.getSelection();
        sel.removeAllRanges();
        sel.addRange(range);

        var before = this.content.innerHTML;
        var ok = false;
        try { ok = this._exec('insertHTML', clean); } catch (e) { ok = false; }
        if (!ok && this.content.innerHTML === before) this._insertHtmlAtCursor(clean);

        this._saveSelection();
        // quem chamou (um botão fora do editor) recebe o foco de volta
        if (prev && prev !== document.body && !this.wrap.contains(prev) && typeof prev.focus === 'function') {
            try { prev.focus({ preventScroll: true }); } catch (e) { prev.focus(); }
        }
        this._syncToTextarea();
        this._updateToolbarState();
        this._log('editor:insert', { length: clean.length, mode: 'visual' });
        this.emitChange('api');
        return true;
    };

    /**
     * [3.x E6, autor 12/12] { text, html, collapsed } da seleção dentro do editor (ou da última salva); null se
     * não há. `html` sai pelo sanitizador. No modo código, text = html = o trecho selecionado do código.
     */
    OziEditor.prototype.getSelection = function () {
        if (!this._mounted) return null;
        if (this.isSourceMode) {
            var s = this.source, a = s.selectionStart, b = s.selectionEnd;
            if (typeof a !== 'number') return null;
            var part = s.value.slice(a, b);
            return { text: part, html: part, collapsed: a === b };
        }
        var range = this._currentRange();
        if (!range) return null;
        var box = document.createElement('div');
        box.appendChild(range.cloneContents());
        return {
            text:      range.toString(),
            html:      _sanitizeHtml(box.innerHTML, this.sanitizeProfile, this._sanitizeClasses()),
            collapsed: range.collapsed
        };
    };

    /* opt-in via data-ozi-editor-counter="true" — conta a partir do texto
       renderado (content.textContent), nao do HTML/markdown bruto */
    OziEditor.prototype._updateCounter = function () {
        if (!this.showCounter || !this.counter) return;
        var text  = this._plainText();   // [3.x E11] no modo código, o texto que o código vai mostrar
        var chars = text.length;
        var words = _trim(text) ? _trim(text).split(/\s+/).length : 0;
        var wordsTxt = words + ' ' + _t('editor.words');
        if (this.maxLength) {
            var lim = chars + '/' + this.maxLength;
            this.counter.textContent = this.showWords ? wordsTxt + ' · ' + lim : lim;
            this.counter.classList.toggle('ozi-editor-counter--over', chars > this.maxLength);
            return;
        }
        this.counter.textContent = wordsTxt + ' · ' + chars + ' ' + _t('editor.chars');
    };

    /** [3.x E11] O texto visível (o que o contador e o limite contam). No modo código, o código convertido
        num documento à parte (nada do que está nele carrega ou executa). */
    OziEditor.prototype._plainText = function () {
        if (!this.isSourceMode || !this.source) return (this.content && this.content.textContent) || '';
        var doc = document.implementation.createHTMLDocument('');
        doc.body.innerHTML = this._convertIn(this.source.value || '');
        return doc.body.textContent || '';
    };

    OziEditor.prototype._tooLong = function () {
        return !!this.maxLength && this._plainText().length > this.maxLength;
    };

    /** [3.x E11] Mensagem do limite: data-ozi-maxlength-message (o vocabulário do validate) → common.maxlength. */
    OziEditor.prototype._maxMessage = function () {
        var own = this.textarea.getAttribute('data-ozi-maxlength-message');
        if (own) return own;
        var max  = this.maxLength;
        var lang = window.OZI && window.OZI.lang;
        var v    = (lang && typeof lang.t === 'function') ? lang.t('common.maxlength', { max: max }) : '';
        if (v && v !== 'common.maxlength') return String(v).replace(/\{max\}/g, max);
        return 'Máximo de ' + max + ' caracteres.';
    };

    /** [3.x E11] Ao digitar: acima do limite fica inválido na hora; voltou ao limite, sai a marca que ele pôs. */
    OziEditor.prototype._checkLength = function () {
        if (!this.maxLength || !this.wrap) return;
        if (this._tooLong()) { this._lenMarked = true; this._markInvalid(); }
        else if (this._lenMarked) { this._lenMarked = false; this._clearInvalid(); }
    };

    OziEditor.prototype.emitChange = function (source) {
        this._updateCounter();
        this._checkLength();
        _emitEvent(this.textarea, 'ozi:change', this._detail(source || 'user'));
    };

    /* ─────────────────────────────────────────────
     * [25b] TELA CHEIA (3.x E14)
     * Cobre a janela por CSS (position: fixed), sem a Fullscreen API; a página por trás para de rolar
     * (classe no <html>, contada: dois editores em tela cheia não destravam um ao outro).
     * ───────────────────────────────────────────── */

    var _expandedCount = 0;

    OziEditor.prototype._toggleExpand = function (force, source) {
        var on = force === undefined ? !this.isExpanded : !!force;
        if (on === this.isExpanded || !this.wrap) return false;
        this.isExpanded = on;
        this._closeAllPopovers();
        this.wrap.classList.toggle('ozi-editor--expanded', on);
        var root = document.documentElement;
        if (on) { _expandedCount++; root.classList.add('ozi-editor-expanded-lock'); }
        else if (--_expandedCount <= 0) { _expandedCount = 0; root.classList.remove('ozi-editor-expanded-lock'); }
        this._setToolActive('expand', on);
        // [3.x E14] a tela cheia cobre a página: o foco tem que estar dentro dela, senão o Esc (ouvido no wrap) não
        // chega e o teclado fica preso atrás. O clique do mouse no botão não move o foco (mousedown com
        // preventDefault), então leva-se o foco à área de edição (ou ao código) quando ele está fora.
        if (on && !this.wrap.contains(document.activeElement)) {
            var alvo = this.isSourceMode ? this.source : this.content;
            if (alvo && typeof alvo.focus === 'function') alvo.focus({ preventScroll: true });
        }
        var h = _h();
        Array.prototype.forEach.call(this.toolbar.querySelectorAll('[data-ozi-editor-tool="expand"] .ozi-editor-btn-icon'), function (icon) {
            if (h.icon) h.icon(icon, on ? 'fullscreen-exit' : 'fullscreen', { plugin: 'editor', fallback: 'expand' });
        });
        this._log('editor:expand', { expanded: on });
        _emitEvent(this.textarea, 'ozi:editor-expand', this._detail(source || 'api', { expanded: on }));
        return true;
    };

    /* ─────────────────────────────────────────────
     * [26] API ESTATICA — OZI.components.editor
     * ───────────────────────────────────────────── */

    // [3.x B9] elemento → a dele; texto → a 1ª instância da chave na página, senão seletor CSS
    function _resolve(ref) {
        var reg = _reg();
        if (!ref || !reg) return null;
        if (ref.jquery) ref = ref[0];
        return reg.get(ref);
    }

    function _targets(root) {
        if (!root || root === document) {
            return Array.prototype.slice.call((document.body || document).querySelectorAll(SELECTOR));
        }
        var rootEl = (root && root.jquery) ? root[0] : root;
        if (typeof rootEl === 'string') {
            var byId = document.getElementById(rootEl);
            if (!byId) { try { byId = document.querySelector(rootEl); } catch (e) { byId = null; } }
            rootEl = byId;
        }
        if (!rootEl || !rootEl.querySelectorAll) return [];
        var list = Array.prototype.slice.call(rootEl.querySelectorAll(SELECTOR));
        if (rootEl.matches && rootEl.matches(SELECTOR) && list.indexOf(rootEl) === -1) list.unshift(rootEl);
        return list;
    }

    var editorAPI = {

        init: function (root, type) {
            var reg = _reg();
            if (!reg) return;
            // [3.x B9] quem saiu do DOM sem destroy é destruído antes
            reg.sweep(function (inst) { inst.destroy(); });

            _targets(root).forEach(function (el) {
                var elType = el.getAttribute('data-ozi-editor-md') !== null && el.getAttribute('data-ozi-editor-html') === null ? 'md' : 'html';

                if (reg.of(el)) return;
                if (type && elType !== type) return;
                if (elType === 'md' && !_converters.mdToHtml) return;

                try {
                    var inst = new OziEditor(el);
                    inst.init();
                } catch (e) {
                    _devWarn('init:' + (el.id || el.name || ''), {
                        'pt-BR': 'o editor ' + (el.id ? '#' + el.id + ' ' : '') + 'não iniciou: ' + e.message,
                        en:      'editor ' + (el.id ? '#' + el.id + ' ' : '') + 'did not start: ' + e.message,
                        es:      'el editor ' + (el.id ? '#' + el.id + ' ' : '') + 'no se inició: ' + e.message
                    });
                }
            });
        },

        get:     function (k) { return _resolve(k); },
        getAll:  function (key) { var reg = _reg(); return reg ? reg.getAll(key) : []; },

        /* [4.11.0, N8] ganchos do OZI.inspect (core/ozi-inspect.js): só leitura */
        inspect: function (el) {
            // [3.x B9] a instância é a do próprio elemento (a chave repetida no <form> sai da parte genérica)
            var reg = _reg(), i = reg ? reg.of(el) : null;
            if (!i) return { mounted: false, problems: [] };
            var html = String(i.getValue() || '');
            return { mounted: true, state: {
                type:       i.editorType,
                sourceMode: !!i.isSourceMode,
                disabled:   !!i.isDisabled,
                required:   i.isRequired(),
                length:     html.length,
                empty:      !String(i.content ? i.content.textContent : html).replace(/\s+/g, '').length,
                toolbar:    i.toolsRaw,
                classes:    i._sanitizeClasses(),
                sanitizedLoss: i.lastSanitize ? (i.lastSanitize.removed || []).length : 0
            } };
        },
        /* a UI é gerada ao lado do <textarea>: dela, a raiz é o textarea da instância */
        inspectRoot: function (el) {
            var wrap = el && el.closest ? el.closest('.ozi-editor-wrap') : null;
            if (!wrap) return null;
            var all = editorAPI.getAll();
            for (var k = 0; k < all.length; k++) {
                if (all[k] && all[k].wrap === wrap) return all[k].textarea;
            }
            return null;
        },
        destroy: function (k) { var i = _resolve(k); if (i) i.destroy(); },
        reload:  function (k) { var i = _resolve(k); return i ? i.reload() : null; },

        // [3.x E1] lê o conteúdo; com v, troca (ozi:change com source 'api'). Sem instância: undefined (o core
        // devolve o valor nativo do textarea)
        value: function (k, v) {
            var i = _resolve(k);
            if (!i) return undefined;
            if (v === undefined) return i.getValue();
            i.setValue(v);
        },

        disable: function (k) { var i = _resolve(k); if (i) i._setDisabled(true); },
        enable:  function (k) { var i = _resolve(k); if (i) i._setDisabled(false); },
        // [3.x E14] tela cheia pela API (sem a ferramenta na toolbar também funciona); true se mudou
        expand:   function (k) { var i = _resolve(k); return i ? i._toggleExpand(true, 'api')  : false; },
        collapse: function (k) { var i = _resolve(k); return i ? i._toggleExpand(false, 'api') : false; },

        // [3.x E6] HTML onde está o cursor (sem cursor: no fim; com seleção: depois dela). false sem instância
        insert: function (k, html) { var i = _resolve(k); return i ? i.insert(html) : false; },
        // [3.x E6] { text, html, collapsed } ou null
        getSelection: function (k) { var i = _resolve(k); return i ? i.getSelection() : null; },

        // [3.x E5] motor de comandos de todos os editores: { exec(cmd, value, ctx), state(cmd, ctx) }; pode ser
        // parcial (undefined = cai no nativo). null volta ao nativo. Devolve o motor anterior.
        registerCommandEngine: function (engine) {
            if (engine != null && (typeof engine !== 'object' ||
                (typeof engine.exec !== 'function' && typeof engine.state !== 'function'))) {
                _devWarn('engine:invalid', {
                    'pt-BR': 'registerCommandEngine espera { exec, state } (ao menos um) ou null. Ignorado.',
                    en:      'registerCommandEngine expects { exec, state } (at least one) or null. Ignored.',
                    es:      'registerCommandEngine espera { exec, state } (al menos uno) o null. Ignorado.'
                });
                return _engine;
            }
            var prev = _engine;
            _engine = engine || null;
            return prev;
        },

        registerConverters: function (converters) {
            if (typeof converters.mdToHtml === 'function') _converters.mdToHtml = converters.mdToHtml;
            if (typeof converters.htmlToMd === 'function') _converters.htmlToMd = converters.htmlToMd;
            // [3.x B37] o conversor público mora aqui (autor 12/12): OZI.components.editor.md
            if (_converters.mdToHtml && _converters.htmlToMd) {
                editorAPI.md = { toHtml: _converters.mdToHtml, fromHtml: _converters.htmlToMd };
            }
            /* garante init(md) APOS o _boot() */
            if (_booted) editorAPI.init(null, 'md');
            else _pendingMdInit = true;
        },

        // conversor Markdown (com o editor-md carregado): { toHtml(md), fromHtml(html) }
        md: null
    };

    // constantes da 2.x, fora da doc: seguem legíveis, sem aparecer na API (não enumeráveis)
    [['DEFAULT_TOOLS_HTML', DEFAULT_TOOLS_HTML], ['DEFAULT_TOOLS_MD', DEFAULT_TOOLS_MD],
     ['BUILT_IN_THEMES_HTML', BUILT_IN_THEMES_HTML], ['BUILT_IN_THEMES_MD', BUILT_IN_THEMES_MD],
     ['BLOCKED_IN_MD', BLOCKED_IN_MD]].forEach(function (p) {
        Object.defineProperty(editorAPI, p[0], { value: p[1], enumerable: false, configurable: true, writable: false });
    });

    // [3.x E8] porta dos módulos table/image (interna, fora da doc e da api do manifesto)
    Object.defineProperty(editorAPI, '_registerTool', { value: _registerTool, enumerable: false, configurable: true, writable: false });
    // módulo que rodou antes do editor (ordem trocada na página) deixou o registro na fila
    (function () {
        var q = window.__oziEditorTools;
        if (!q || !q.length) return;
        window.__oziEditorTools = [];
        q.forEach(function (item) { _registerTool(item[0], item[1]); });
    })();

    /* ─────────────────────────────────────────────
     * [27] BOOT
     * ───────────────────────────────────────────── */

    // [3.x E1, B5/B34b] o <textarea> vira campo pelo core: el.value e input/change (wire:model, Alpine), sem ficha
    function _control(el) {
        var integ = window.OZI && window.OZI.integrations;
        if (integ && typeof integ.control === 'function') integ.control(el, 'editor');
    }

    /* [3.x camada 5] o wrap mora fora do <textarea> do servidor: registrado no core, um redesenho do
       framework (morph do Livewire) o estaciona e devolve em vez de apagar; o textarea volta escondido */
    function _own(editor, on) {
        var integ = window.OZI && window.OZI.integrations;
        if (!integ || typeof integ._own !== 'function') return;
        if (!on) { integ._disown(editor.wrap); return; }
        var pos = null;
        integ._own(editor.wrap, editor.textarea, {
            keys: KEY_ATTRS,   // a chave do editor identifica o textarea no HTML novo (mesmo sem id)
            // a seleção salva (a dos botões e do insert pela API) é um Range vivo: colapsaria para fora do wrap
            park: function () {
                pos = editor._savedRange && typeof integ._rangePos === 'function' ? integ._rangePos(editor._savedRange) : null;
            },
            restore: function (host) {
                host.style.display = 'none';
                editor._syncName();   // o servidor pode ter trocado o label ou a dica
                if (pos && typeof integ._posRange === 'function') editor._savedRange = integ._posRange(pos) || editor._savedRange;
                pos = null;
            }
        });
    }

    function _registerAdapter() {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.registerAdapter !== 'function') return;

        validate.registerAdapter({
            name:  'ozi-editor',
            match: function (el) { return !!(el && el.matches && el.matches(SELECTOR)); },
            // [3.x E11] o limite (data-ozi-editor-maxlength) barra também o editor opcional
            optionalFormat: true,
            // [3.x B26] o validate pergunta aqui; sem instância, os atributos (vazio liga, "false" desliga)
            isRequired: function (el) {
                var i = _resolve(el);
                if (i) return i.isRequired();
                var r = el.getAttribute('data-ozi-editor-required'), g = el.getAttribute('data-ozi-required');
                var on = function (x) { return x !== null && !FALSE_WORDS[String(x).trim().toLowerCase()]; };
                return on(r) || on(g);
            },
            isValid:  function (el) { var i = _resolve(el); return i ? i.isValid()  : true; },
            getValue: function (el) { var i = _resolve(el); return i ? i.getValue() : _getRaw(el); },
            setState: function (el, state, message) { var i = _resolve(el); if (i) i.setState(state, message); },
            // [3.x K5] quem recebe o foco: o validate põe o aria-required aqui, e não no textarea escondido
            control:  function (el) { var i = _resolve(el); return i ? i.content : null; }
        });
    }

    function _boot() {
        editorAPI.init(null, 'html');
        _registerAdapter();

        var OZI = window.OZI;
        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.editor = editorAPI;
        }

        if (OZI && OZI.hooks && OZI.hooks.afterRender &&
            typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:editor', function (root) {
                editorAPI.init(root);
            });
        }

        _booted = true;
        if (_pendingMdInit) editorAPI.init(null, 'md');
    }

    /* expõe a API sincronamente — ozi-editor-md.js encontra OZI.components.editor
     * imediatamente, independente de quando OZI.ready dispara. */
    if (window.OZI) {
        if (!window.OZI.components) window.OZI.components = {};
        window.OZI.components.editor = editorAPI;
    }

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0
    (function () {
        var h = _helpers();
        var get = function () { return editorAPI; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziEditor', 'window.OziEditor', 'OZI.components.editor', get, 'editor');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziEditor')) {
            Object.defineProperty(window, 'OziEditor', { get: get, enumerable: false, configurable: true });
        }
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})(window, document);
