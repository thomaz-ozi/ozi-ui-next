/**
 * ------------------------------------------
 * ozi-select
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-27) — B13 camada 2 (autor 27/12): valor (do wire:model, da API ou do <x-ozi-select>) que não está nas
 *   opções avisa em desenvolvimento.
 *
 * 3.x (2026-12-24) — K5 camada 2, ponto 5e (autor 24/12): o posicionamento da lista (popover, abrir para cima, fechar
 *   quando o campo sai da vista, acompanhar resize/rolagem) passa a ser o `OZI.helpers.popover` do core, o mesmo do
 *   autocomplete e do ozi-time. Era código copiado; o comportamento não muda.
 *
 * 3.x (2026-12-17) — K1 camada 4 / S8 (autor 16/12):
 *   - com a Popover API, a lista (.ozi-select-dropdown) vira `popover="manual"` no mesmo lugar do DOM: sai do corte
 *     do que rola (modal, sidebar, card, tabela) e fica por cima de tudo, com posição fixa calculada pelo campo.
 *     Vale em qualquer lugar da página; sem a API fica como antes. O S7 (abrir para cima) continua.
 *   - a lista fecha quando o campo sai da área visível (rolagem da página ou do que o contém), como o <select>.
 *
 * 3.x (2026-12-11) — rodada transversal da B9: instância por elemento (decidido 01/12; autor 11/12):
 *   - o mapa por chave saiu: a instância fica no registro do core (`OZI.helpers.registry`, WeakMap por elemento).
 *     A chave pode repetir na página: todos montam (antes o 2º não montava e só avisava).
 *   - `get(el)` = a do elemento; `get('chave')` = a 1ª da página; `getAll('chave')` = todas dessa chave;
 *     `getAll()` = todas as montadas. Tudo na ordem do documento.
 *   - chave repetida no MESMO <form> avisa (desenvolvimento) e o OZI.inspect aponta `duplicate-key-form`.
 *   - o init destrói antes a instância cujo elemento saiu do DOM sem destroy (solta os ouvintes do document).
 *   - o inspect do plugin perde `stale-instance`/`duplicate-key` (não existem mais por elemento).
 *   - script de opções: a escrita (setOptions) vai para o script que a leitura achou; se outro select da mesma
 *     chave também o usa, este cria o próprio ao lado (e a busca pula o script que outro criou para si).
 *     Rodapé `<template>`: o 1º da chave move o conteúdo (como antes), os outros copiam o rodapé do 1º.
 *
 * 3.x (2026-12-10) — porte, camada 1: estrutura e nomes (#48 S1/S4/S5, #40 B25/B26/B37, #41, #35 item 9):
 *   - manifesto formato 2 embutido (fatia abaixo); a configuração vem do core (atributo → pluginConf.select →
 *     padrão do manifesto; valor inválido avisa e usa o padrão). Sem o core, os mesmos padrões lidos daqui.
 *   - B25: os atributos de ligar e desligar valem pela presença (`="false"` desliga).
 *   - S5: `-zld-*` → `-load-*` (url, method, param, item-name, min, delay). Os antigos avisam e valem.
 *   - obrigatório pelo vocabulário comum do validate (autor 10/12): `data-ozi-required` e
 *     `data-ozi-required-message`; `data-ozi-select-required` e `-required-message` avisam e valem. O adapter
 *     ganha `isRequired` e `selector` (B26) e o select para de copiar o `data-ozi-required` na raiz.
 *   - S4: sem `submit-mode`, envia só o valor. O modo `legacy` e o `data-ozi-select-submit-fields` saíram
 *     (autor 10/12): o W001 avisa o atributo, e `submit-mode="legacy"` avisa como valor inválido.
 *   - S1: o campo de busca interno não tem mais `name` (não vai no envio do formulário).
 *   - um log só (autor 10/12): `data-ozi-select-log` grava init, destroy (com quem chamou) e a busca no histórico
 *     do OZI.inspect (sai o console); `-zld-log` avisa e vale.
 *   - B37: `window.OziSelect` vira apelido com aviso (sai na 4.0); `OZI.components.select` no carregamento.
 *   - sai o MutationObserver próprio (o OZI.hooks faz o re-init, com replay); `observe()` avisa e não faz nada.
 *   - `pluginConf.select.imageDimension` (2.x) avisa e vale; o nome novo é `image-dimension` (o do atributo).
 *   - avisos pelo core (`_devWarn`/`_renamed`), em pt-BR/en/es, só em desenvolvimento.
 *
 * 3.x (2026-12-10) — porte, camada 4: interface e acessibilidade (#48 S7/S9/S12/S15; #43 B22; D13; autor):
 *   - S7: abre para cima quando falta espaço embaixo e sobra em cima (.is-drop-up), recalculado em resize/rolagem.
 *   - S9: no múltiplo com etiquetas, Backspace com a busca vazia (ou no controle) tira a última escolhida.
 *   - S15: `data-ozi-select-template="#tpl"` desenha a linha da lista (só a lista); `[data-field]` por textContent,
 *     `[data-field-attr="src:image"]` só src/href/title/alt, URL relativa, http(s) ou data:image (o esquema é
 *     conferido sem tab/quebra de linha). O optionHtml da própria opção vence.
 *   - D13: aria-multiselectable, aria-describedby (mensagem), aria-required, nome pelo <label for> (que passa a
 *     focar o controle) ou aria-label da raiz, busca com o mesmo nome, grupo role="group", "nenhuma opção"
 *     role="status", aria-busy na busca.
 *   - B22: 8 partes públicas no manifesto (root, control, dropdown, search, option, tag, footer, feedback).
 *
 * 3.x (2026-12-10) — porte, camada 3: controle de formulário e Livewire (#48 S2; #29 B5/B6/B7; #41 B34b; autor):
 *   - a raiz vira campo pelo core (`OZI.integrations.control(raiz, 'select')`, chamado depois que a instância entra
 *     no registro): `el.value` get/set e `input`/`change` com `detail` na mudança do usuário. `wire:model` direto.
 *   - sai a ficha integrations/plugins/ozi-select.plugin.js; a lista pelo Livewire, o modo C e o aviso dos modos A/B
 *     ficam no adapter (`control`).
 *
 * 3.x (2026-12-10) — porte, camada 2: busca pelo ozi-suggest (#48 S3/S6/S16/S17; escolhas do autor):
 *   - S17: a busca remota vai pelo `OZI.modules.suggest` (sobre o ozi-load): saem o fetch, o CSRF e as `actions`
 *     próprios. Os ozi:load-* saem da raiz do select; erro do servidor deixa a lista como estava.
 *   - S6: rolar até o fim da lista com mais páginas pede a próxima (`more()`), com "Carregando mais..."
 *     (`select.loadingMore`); página curta (sem barra de rolagem) pede a seguinte sozinha.
 *     `data-ozi-select-load-page-param` (padrão `page`) e `data-ozi-select-load-cache` (`="false"` desliga).
 *   - o servidor manda: o resultado do termo aparece como veio, sem o filtro de texto local (só no debounce).
 *   - `data-ozi-select-load-item-name` passa a funcionar (nunca teve efeito): `name` de campo do form ou
 *     `chave:valor`, lidos a cada busca e enviados com o termo; os valores entram na chave do cache do suggest.
 *   - S3/S16: setOptions tira da seleção o que saiu da lista nova (ozi:change com source 'api' se mudou) e
 *     esvazia o cache da busca. O resultado de uma busca continua sem mexer na seleção.
 *
 * Changelog (linha 2.x):
 *   - v6.7.1: [FIX] `pluginConf.select.imageDimension` (oziConf({ pluginConf: { select: { imageDimension } } }))
 *       passa a valer quando o select não tem `data-ozi-select-image-dimension`. O padrão existia no
 *       ozi-conf desde a v1 e nunca era lido (achado 2 do OZI.inspect). O padrão do ozi-conf é `24px`, o
 *       mesmo de antes: quem não configura não vê diferença. O `inspect(el)` diz a origem do valor
 *       (`attribute`, `pluginConf` ou `default`).
 *   - v6.7.0: `inspect(el)` na API (gancho do OZI.inspect, N8, pacote 2.13.0): modo, valor,
 *       rótulos, aberto, nº de opções, desabilitado, obrigatório; `stale-instance` (instância da
 *       chave presa a elemento fora do DOM) e `duplicate-key`. Só leitura.
 *   - v6.6.6: [I18N/A11Y] Os `aria-label` do botão limpar ("Limpar seleção"), do botão abrir
 *       ("Abrir opções") e do × de cada etiqueta ("Remover {label}") eram fixos em português: o
 *       leitor de tela anunciava em português num site em inglês (regra R11). Agora vêm de
 *       `select.clearSelection`, `select.openOptions` e `select.removeItem` (pt-BR/en/es), com o
 *       texto antigo como fallback. `{label}` trocado por split/join (lição da 6.6.3). Achado do
 *       lançamento público, conferido no código em 26/11.
 *   - v6.6.5: [FIX] No `data-ozi-select-multiple-group`, o cabeçalho do grupo nunca ganhava
 *       `is-group-selected`/`is-group-partial` (o CSS existe desde sempre): o estado era calculado
 *       procurando o grupo em this.list, esvaziada pelo renderOptions() e ainda sem ele. Agora vem
 *       de block.options (as opções do grupo que passaram na busca). Achado numa revisão externa.
 *       [A11Y] `aria-activedescendant` no combobox e no campo de busca aponta para a opção
 *       destacada pelas setas (cada opção ganha `id`); o campo de busca ganha `aria-controls` e
 *       `aria-autocomplete="list"`. Antes o leitor de tela não anunciava a navegação.
 *       [PERF] renderOptions() monta a lista num DocumentFragment e insere uma vez só.
 *       [FIX] `data-ozi-select-submit-mode="value"` passa a enviar só o valor, e o
 *       `data-ozi-select-submit-extra` acrescenta os campos pedidos (sem diferença de maiúscula).
 *       Os dois eram lidos e ignorados desde a v1.0.0. O padrão (`value-label`) NÃO muda: segue
 *       enviando todo campo escalar da opção (`nome`, `nome_label`, `nome_<campo>`), porque apps
 *       leem esses campos hoje. Eventos e API iguais.
 *   - v6.6.4: [SEGURANCA] busca remota: o token CSRF da sessão (header X-CSRF-TOKEN e _token
 *       no corpo) ia para QUALQUER `zld-url`, inclusive outro domínio ou `//host`. Agora só
 *       para a mesma origem da página (mesmo critério do ozi-loaddata 5.0.2). Busca para a
 *       própria aplicação não muda. Caso novo na aceite-select-ataques.html (falha na 6.6.3).
 *   - v6.6.3: [FIX] "criar opção": `$'`, `$&` e `$\`` digitados viravam padrões do
 *       String.replace e o rótulo mostrava pedaços do modelo; agora split/join (e troca todas as
 *       ocorrências de {query}). Achado na auditoria de injeção (aceite-select-ataques.html), que
 *       confirmou o resto: dado de opção, resposta remota e texto digitado nunca viram HTML.
 *   - v6.6.2: [FIX] só CSS (ozi-select.css v1.6.2): o mínimo do rótulo estreito dependia da
 *       fonte (contador cortado no Linux); o vão do ícone encolhe junto.
 *   - v6.6.1: [FIX] só CSS (ozi-select.css v1.6.1), este arquivo não mudou de lógica: rótulo
 *       fixo do multiple sumia em coluna estreita; barra de rolagem da lista branca no escuro.
 *   - v6.6.0: [FEAT] Caixinha de marcar no multiple — [OZI-12] do SNDESK, nome e desenho
 *       aprovados pelo usuário em 13/11. `data-ozi-select-check` desenha `.ozi-select-check`
 *       (1º filho da opção, classe `has-check`); só desenha — o clique segue o toggleItem.
 *       `data-ozi-select-check="all"`: a opção sem `selected` nasce marcada (`selected:false`
 *       explícito, desmarcada) no init e no reset; o × vira "Marcar todos" (some com todas
 *       marcadas); com `multiple-count`, todas marcadas = "Todos". No single, ignorado.
 *       getValue/hidden inputs/submit/ozi:change iguais — adapter Livewire intocado.
 *       i18n novas: select.selectAll, select.allCount, select.allSelected.
 *       [FIX] [OZI-14]: chave repetida na página fazia o 2º select não iniciar em SILÊNCIO.
 *       Agora `console.warn` (uma vez por elemento). A mudança de modelo (instância por
 *       elemento) segue em aberto, decisão de API.
 *   - v6.5.2: [FIX] [OZI-08] do SNDESK — um select aberto NÃO fechava ao clicar no botão de
 *       outro select (o .ozi-select-toggle chama stopPropagation) nem dentro de modal com
 *       `wire:click.stop`: o listener de clique-fora era de bolha e o click nunca chegava ao
 *       document. Agora em CAPTURA (passa pelo document antes de qualquer stopPropagation).
 *       `click` mantido em vez do pointerdown sugerido, para não mudar o gesto que fecha.
 *       `destroy()` remove com o mesmo `capture` — sem ele o remove não casa. O composedPath()
 *       da 6.5.1 continua (é ele que resolve o [OZI-07], o multiple fechando a cada opção).
 *   - v6.5.1: [FIX] `data-ozi-required` passa a tornar o select obrigatório. O select só lia
 *       `data-ozi-select-required`, mas o atributo genérico é o que o ozi-validate e a doc dele
 *       ensinam (`<div data-ozi-select="team" data-ozi-required="true">`): o validate visitava o
 *       campo, perguntava ao adapter, e o select respondia "válido" — form enviado vazio, sem
 *       erro. Os dois atributos agora valem, e um select obrigatório espelha
 *       `data-ozi-required="true"` na raiz para o gate do validate enxergá-lo também quando só
 *       `data-ozi-select-required` foi declarado (antes o envio era barrado pelo listener do
 *       próprio select e o gate emitia `ozi:validate-ready`, a resposta errada).
 *       [FIX] Multiple: o dropdown fechava a cada clique numa opção. `toggleItem` re-renderiza
 *       a lista, o elemento clicado sai do DOM antes do listener de clique-fora do `document`, e
 *       `ui.contains(e.target)` dava false. Agora o teste usa `e.composedPath()`, fixado no
 *       despacho do evento. Achados no teste visual ao vivo de 2026-11-03.
 *   - v6.5.0: [FEAT] Rótulo fixo + contador no modo multiple (`data-ozi-select-multiple-label`
 *       + `data-ozi-select-multiple-count`) — pedido [OZI-06] do SNDESK, pensado p/ barra de
 *       filtros (👤 Vendedor `3` no lugar de 3 chips cortados). A PRESENÇA de `multiple-label`
 *       liga o modo: o botão mostra sempre esse texto (via textContent, nunca HTML) e não desenha
 *       `.ozi-select-tag`; sem seleção usa a cor de placeholder (`is-placeholder`) e o
 *       `value-placeholder` é ignorado. `multiple-count` (independente) acrescenta
 *       `.ozi-select-multiple-count` com o total, só com 1+ escolhidos, `aria-label` via
 *       `select.selectedCount`. O × segue a regra de sempre. Só o desenho do botão muda —
 *       menu, getValue(), hidden inputs, submit e `ozi:change` idênticos, por isso adapter
 *       Livewire/plugin/API ficam intocados. No modo single os 2 atributos são ignorados.
 *       Desvio no começo de `updateUI()` → `renderMultipleLabel()`. Aditivo → MINOR do pacote.
 *   - v6.4.0: [FEAT] Action buttons nativos por opção — novo campo `actions: [{ name, icon,
 *       ariaLabel }]` no objeto de opção. Renderiza um botão por ação (ícone via `<i class="...">`,
 *       fallback pro próprio `name` como texto se não houver ícone) dentro de
 *       `.ozi-select-option-actions`, tanto no caminho padrão (image+label+subLabel) quanto dentro
 *       de opções `optionHtml` (100% custom) — helper único `_buildOptionActions()` reaproveitado
 *       nos dois branches de `buildOption()`. O clique é reconhecido pelo listener delegado ANTES
 *       do branch de seleção (`.ozi-select-option-action` checado antes de `.ozi-select-option`,
 *       mesmo padrão que `.ozi-select-tag-remove` já usava) — não seleciona/desseleciona a opção,
 *       emite **`ozi:option-action`** com `{ action, item }` no `detail` (além dos campos-base do
 *       contrato). `emit()` ganha 3º parâmetro opcional `extra` (mesclado no `detail` via
 *       `Object.assign`) pra viabilizar esse payload — as 5 chamadas existentes
 *       (`ozi:change`/`open`/`close`/`select-footer`/`select-create`) continuam idênticas, nenhuma
 *       passa 3º argumento. `ariaLabel`/`name` nunca passam por `innerHTML` (setAttribute/
 *       textContent). Aditivo → MINOR do pacote.
 *   - v6.4.0: [FEAT] Campo `labelHtml: true` por opção — opt-in que restaura o `innerHTML` que a
 *       v6.3.1 tornou padrão-escapado em `label`/`subLabel` (3 pontos: `buildOption()`,
 *       `updateUI()`, `buildSelectedPreview()`). Flag único cobrindo label+subLabel juntos, mesmo
 *       padrão de `optionClass`/`optionHtml` (flags de opção inteira, não por sub-campo). Entra em
 *       `shouldSkipAutoSubmitKey()` — não vaza pro submit automático como hidden input.
 *   - v6.3.1: [FIX/SECURITY] `label`/`subLabel` de cada opção passam a ser renderizados via
 *       `textContent` (antes: `innerHTML` sem nenhum escape) em buildOption() (lista), updateUI()
 *       (tags do modo multiple) e buildSelectedPreview() (preview do modo single) — um `label`
 *       vindo de dado não confiável (ex.: cadastro de usuário) podia injetar HTML/script
 *       arbitrário no dropdown. Sem opt-in nesta versão: nenhum consumidor atual depende de HTML
 *       em label/subLabel (verificado — não há highlight de busca nem uso de `<mark>` no
 *       codebase); um flag de exceção explícita (`labelHtml`) fica para a v6.4.0, que já é
 *       aditiva. `buildCreatableOption()` (template confiável, não dado de opção) e a
 *       renderização de `optionHtml` (100% custom, já documentado como tal) ficam de fora — não
 *       são a mesma classe de problema. Correção compatível → PATCH do pacote.
 *   - v6.3.0: [FEAT] Modo "creatable" (`data-ozi-select-creatable`). Quando a busca não
 *       encontra nenhuma opção e o texto digitado não está vazio, o próprio dropdown mostra
 *       uma opção "Adicionar «texto»" no lugar da mensagem de vazio; selecioná-la (clique ou
 *       Enter) cria a opção a partir do texto digitado (`{ value: texto, label: texto }`),
 *       empurra em `this.options` e segue o fluxo normal de seleção (single fecha o dropdown,
 *       multiple adiciona a tag) — emite `ozi:change` como qualquer seleção, mais um
 *       `ozi:select-create` dedicado (mesmo padrão do `ozi:select-footer`, sem payload extra).
 *       Não oferece opção já selecionada de novo. Texto do label/sublabel customizável por
 *       `data-ozi-select-creatable-label`/`-creatable-sublabel` (placeholder `{query}`; default
 *       via `select.creatableLabel`, `Adicionar "{query}"`); o texto digitado é escapado antes
 *       de entrar no template (o template em si aceita HTML, como os demais labels do plugin).
 *       Resolve a lacuna registrada em `sndesk-docs/04-pendencias/ozi-ui/creatable-opcao-nao-encontrada.md`
 *       (workaround que acessava `normalizeOptions`/`renderOptions`/`inst.list` por fora).
 *       **[FIX colateral]** busca remota (`zldUrl`): `setRemoteLoading(false)` passa a rodar
 *       ANTES de `applyRemoteOptions()`/`renderOptions()` (era só no `.finally()`, depois do
 *       render) — sem isso, um resultado remoto genuinamente vazio renderizava sempre a
 *       mensagem de "Carregando..." (a classe `is-loading` ainda estava ativa no momento do
 *       render) e o modo creatable nunca aparecia nesse caminho. Aditivo → MINOR do pacote.
 *   - v6.2.0: [FEAT] Rodapé de ação no dropdown (`data-ozi-select-footer`). Um botão
 *       persistente no pé do dropdown (ex.: "Gerenciar contas de e-mail"), fora da lista de
 *       opções — sobrevive à busca, é pulado pela navegação por seta, e NÃO é valor p/ o
 *       ozi-validate. Dois modos de autoria:
 *         • SLOT: <template data-ozi-select-footer="<key>"> declarado FORA do root (o root é
 *           limpo por innerHTML='' no buildUI/destroy); o conteúdo do template é movido p/ o
 *           rodapé. O host coloca a ação no próprio markup (wire:click/wire:ignore/@click);
 *           o componente só reposiciona e fecha o dropdown no clique.
 *         • DECLARATIVO: `data-ozi-select-footer-label` (+ `-footer-icon`) gera o botão.
 *       Em ambos os modos o clique FECHA o dropdown e emite `ozi:select-footer` (contrato v2,
 *       source:'user') — SEM preventDefault/stopPropagation (senão mataria o wire:click do
 *       host). A ação declarativa é amarrada pelo host (x-on:ozi:select-footer) ou pelo
 *       adapter Livewire via `data-ozi-select-footer-call` (component.call). O componente
 *       nunca conhece framework (R6). Aditivo → MINOR (pacote 2.2.0).
 *   - v6.1.0: [DEBUG] Flag local `data-ozi-select-log` (convenção `data-ozi-{plugin}-log`,
 *       espelha o zldLog do ozi-loaddata): método _dbg loga init()/destroy() deste widget
 *       com prefixo [OZI:select#<uid>]; destroy() sai com console.trace p/ apontar quem
 *       chamou. Zero custo/ruído quando ausente/false; por instância. Atributo novo →
 *       no pacote entra numa MINOR (entra junto do rodapé na 2.2.0).
 *   - v6.0.1: [V2-F5B] Fix: init()/get() aceitam Document/DocumentFragment.
 *       O OZI.hooks.afterRender chama init(root) com `document` (ozi-hooks.js
 *       converte root null -> document). Como document.nodeType === 9 (e nao 1),
 *       o argumento caia no ramo de seletor e estourava
 *       "DOMException: document.querySelector('[object HTMLDocument]')".
 *       Agora a resolucao e por tipo: string -> querySelector; no com
 *       querySelectorAll (Element/Document/Fragment) -> escopo direto; senao null.
 *       get() retorna null p/ nao-Element (precisa de getAttribute).
 *   - v6.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Zero jQuery: DOM via document.createElement/querySelector/classList;
 *         Element.after()/before() nativos no lugar de .after()/.before() jQuery.
 *       - Delegacao de eventos nativa (addEventListener + closest()) no lugar de
 *         $ui.on(evento, seletor, fn); um unico listener de click por instancia,
 *         checagem em ordem do mais especifico (clear/toggle/tag-remove/option/
 *         group-label) para o mais geral (control) — substitui o guard manual
 *         que a v1 fazia dentro do handler do control.
 *       - ':visible' do jQuery substituido por isVisible() (offsetWidth/Height/
 *         getClientRects), mesma heuristica usada no ozi-toggle.
 *       - Fim do dual-dispatch: emit() usa somente OZI.helpers.emit() (CustomEvent
 *         nativo, bubbles+detail no contrato). O payload posicional jQuery
 *         '(event, items)' que 2 arquivos do Central RH ainda consomem
 *         (candidate-list.blade.php:754, profile/edit.blade.php:388) passa a
 *         ser responsabilidade de um shim em integrations/ (nunca do
 *         componente) — ver integrations/adapters/ozi-change-v1-compat.shim.js.
 *       - emit()/emitChange() ganham parametro `source` ('user'|'api') —
 *         setValue() (API programatica) emite com source:'api'; interacoes
 *         do usuario continuam 'user'. Novo no contrato v2 (nao existia payload
 *         posicional equivalente na v1).
 *       - _registerAdapter() marca `nativeElement: true` no ozi-validate —
 *         adapter agora recebe Element nativo (antes: jQuery $el/$el[0]).
 *         selectAPI.get() passa a aceitar Element nativo alem de string/seletor.
 *       - init idempotente via marker `el.__oziSelectInitialized` (era
 *         $root.data('ozi-select-initialized') — cache interno do jQuery).
 *       - API publica inalterada: OZI.components.select.{init,observe,get,
 *         getAll,destroy,reload,value,items,clear,open,close,disable,enable,
 *         required,setOptions}; window.OziSelect mantido.
 *   - v5.0.2: [FIX-C] Container de hidden marcado com [data-ozi-component-hidden].
 *     Permite que o coletor do ozi-validate (v1.0.3+) preserve o valor da selecao
 *     em forms ZLD (que antes descartavam todo [type="hidden"]). Sem isso, o valor
 *     do select nao chegava ao backend via catch-group.
 *   - v5.0.1: [FIX-A] Fallbacks de _classMap corrigidos de BS5 para classes neutras OZI.
 *     Antes: 'invalid-feedback', 'is-invalid', 'is-valid', 'was-validated'
 *     Depois: 'ozi-feedback', 'ozi-invalid', 'ozi-valid', 'ozi-validated'
 *     O dev tem visual funcional por padrão via CSS do tema 'default'.
 *     Para personalizar, basta configurar oziConf({ classMap: { ... } }).
 *   - v5.0.0: Boot seguro — não depende de OZI.isReady/OZI.ready
 *   - v5.0.0: Namespace defensivo — OZI.components criado se não existir
 *   - v5.0.0: observe() exposto na API pública para re-init manual
 *   - v5.0.0: selectAPI.init() — escopo corrigido para aceitar elemento DOM
 */

(function () {
    'use strict';

    // [3.x] hasOwnProperty, não window.OziSelect: o apelido é getter e avisaria
    if (Object.prototype.hasOwnProperty.call(window, 'OziSelect')) return;

    var instanceCounter = 0;

    // [3.x B9] registro do core: instância por elemento (criado na 1ª vez que o helper existe)
    var _registry = null;
    function _reg() {
        if (_registry) return _registry;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        if (h && typeof h.registry === 'function') _registry = h.registry('data-ozi-select', 'select');
        return _registry;
    }

    // >>> manifest:runtime — fatia de execução de components/ozi-select/ozi-select.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-select",
        "namespace": "select",
        "attributes": [
            {"name": "data-ozi-select", "type": "string"},
            {"name": "data-ozi-select-options", "type": "string", "on": "script"},
            {"name": "data-ozi-select-as", "type": "map"},
            {"name": "data-ozi-select-multiple", "type": "bool", "default": false},
            {"name": "data-ozi-select-multiple-group", "type": "bool", "default": false},
            {"name": "data-ozi-select-multiple-label", "type": "string"},
            {"name": "data-ozi-select-multiple-count", "type": "bool", "default": false},
            {"name": "data-ozi-select-check", "type": "flag", "values": ["all"]},
            {"name": "data-ozi-select-value-placeholder", "type": "string", "default": "lang:select.valuePlaceholder"},
            {"name": "data-ozi-select-value-icon", "type": "string"},
            {"name": "data-ozi-select-search-placeholder", "type": "string", "default": "lang:select.searchPlaceholder"},
            {"name": "data-ozi-select-search-icon", "type": "string"},
            {"name": "data-ozi-select-list", "type": "string"},
            {"name": "data-ozi-select-image-dimension", "type": "string", "default": "24px"},
            {"name": "data-ozi-select-template", "type": "string"},
            {"name": "data-ozi-select-submit-name", "type": "string"},
            {"name": "data-ozi-select-submit-mode", "type": "enum", "default": "value", "values": ["value", "value-label"]},
            {"name": "data-ozi-select-submit-extra", "type": "list"},
            {"name": "data-ozi-select-disabled", "type": "bool", "default": false},
            {"name": "data-ozi-select-required", "type": "bool"},
            {"name": "data-ozi-select-required-message", "type": "string"},
            {"name": "data-ozi-select-load-url", "type": "url"},
            {"name": "data-ozi-select-load-method", "type": "enum", "default": "POST", "values": ["GET", "POST"]},
            {"name": "data-ozi-select-load-param", "type": "string", "default": "search"},
            {"name": "data-ozi-select-load-item-name", "type": "list"},
            {"name": "data-ozi-select-load-min", "type": "int", "default": 1, "min": 0},
            {"name": "data-ozi-select-load-delay", "type": "int", "default": 300, "min": 0},
            {"name": "data-ozi-select-load-page-param", "type": "string", "default": "page"},
            {"name": "data-ozi-select-load-cache", "type": "bool", "default": true},
            {"name": "data-ozi-select-zld-url", "type": "url"},
            {"name": "data-ozi-select-zld-method", "type": "enum", "values": ["GET", "POST"]},
            {"name": "data-ozi-select-zld-param", "type": "string"},
            {"name": "data-ozi-select-zld-item-name", "type": "string"},
            {"name": "data-ozi-select-zld-min", "type": "int", "min": 0},
            {"name": "data-ozi-select-zld-delay", "type": "int", "min": 0},
            {"name": "data-ozi-select-zld-log", "type": "bool"},
            {"name": "data-ozi-select-creatable", "type": "bool", "default": false},
            {"name": "data-ozi-select-creatable-label", "type": "string", "default": "lang:select.creatableLabel"},
            {"name": "data-ozi-select-creatable-sublabel", "type": "string"},
            {"name": "data-ozi-select-footer", "type": "string", "on": "template"},
            {"name": "data-ozi-select-footer-label", "type": "string"},
            {"name": "data-ozi-select-footer-icon", "type": "string"},
            {"name": "data-ozi-select-footer-call", "type": "string"},
            {"name": "data-ozi-select-log", "type": "bool", "default": false},
            {"name": "data-ozi-select-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:change", "detail": {"component": "'ozi-select'", "name": "string", "value": "string | null | string[]", "items": "object[]", "source": "'user' | 'api'"}},
            {"name": "ozi:open", "detail": {"component": "'ozi-select'", "name": "string", "value": "string | null | string[]", "items": "object[]", "source": "'user' | 'api'"}},
            {"name": "ozi:close", "detail": {"component": "'ozi-select'", "name": "string", "value": "string | null | string[]", "items": "object[]", "source": "'user' | 'api'"}},
            {"name": "ozi:select-create", "detail": {"component": "'ozi-select'", "name": "string", "value": "string | null | string[]", "items": "object[]", "source": "'user' | 'api'"}},
            {"name": "ozi:select-footer", "detail": {"component": "'ozi-select'", "name": "string", "value": "string | null | string[]", "items": "object[]", "source": "'user' | 'api'"}},
            {"name": "ozi:option-action", "detail": {"component": "'ozi-select'", "name": "string", "value": "string | null | string[]", "items": "object[]", "source": "'user' | 'api'", "action": "string", "item": "object"}}
        ],
        "api": ["init", "get", "getAll", "value", "items", "clear", "open", "close", "disable", "enable", "required", "setOptions", "reload", "destroy", "inspect"],
        "slots": ["footer"],
        "value": {"single": "string | null", "multiple": "string[]"},
        "internal": ["data-ozi-select-action", "data-ozi-select-creatable-option", "data-ozi-select-generated-hidden"]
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
        if (h) h._devWarn('select:' + key, text, 'select');
    }

    function _renamed(oldName, newName) {
        var h = _helpers();
        if (h) h._renamed(oldName, newName, 'select');
    }

    /* ─── configuração (lista de porte, item 2) ─────────────────────── */

    var BASE = 'data-ozi-select';

    // [3.x] nomes antigos: [antigo, chave nova na config, nome novo]. Valem quando o novo não está no elemento.
    var LEGACY = [
        ['data-ozi-select-zld-url',       'load-url',       'data-ozi-select-load-url'],
        ['data-ozi-select-zld-method',    'load-method',    'data-ozi-select-load-method'],
        ['data-ozi-select-zld-param',     'load-param',     'data-ozi-select-load-param'],
        ['data-ozi-select-zld-item-name', 'load-item-name', 'data-ozi-select-load-item-name'],
        ['data-ozi-select-zld-min',       'load-min',       'data-ozi-select-load-min'],
        ['data-ozi-select-zld-delay',     'load-delay',     'data-ozi-select-load-delay'],
        ['data-ozi-select-zld-log',       'log',            'data-ozi-select-log']
    ];

    var FALSE_WORDS = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    function _attrDef(name) {
        for (var i = 0; i < MANIFEST.attributes.length; i++) if (MANIFEST.attributes[i].name === name) return MANIFEST.attributes[i];
        return null;
    }

    function _keyOf(name) { return name === BASE ? 'select' : name.slice(BASE.length + 1); }

    /** Valor de um atributo pelo tipo do manifesto (sem o core, ou para os nomes antigos). */
    function _typedLocal(a, raw) {
        var v = String(raw == null ? '' : raw).trim();
        var fb = a['default'] === undefined ? null : a['default'];
        switch (a.type) {
            case 'bool': return !FALSE_WORDS[v.toLowerCase()];
            case 'flag': return true;
            case 'int':
                if (!/^-?\d+$/.test(v)) return fb;
                var n = parseInt(v, 10);
                return (a.min !== undefined && n < a.min) ? fb : n;
            case 'enum': return (a.values || []).indexOf(v) > -1 ? v : fb;
            default:     return v;
        }
    }

    /**
     * Configuração do select: core (atributo → pluginConf.select[nome do atributo] → padrão; inválido avisa).
     * Sem o core (carga avulsa), lê os atributos com os mesmos padrões. Depois, os nomes antigos.
     * @returns {{ values: object, origin: object }}
     */
    function _config(root) {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        var c = (a && typeof a.config === 'function') ? a.config(root, 'select', true) : null;
        if (!c) {
            c = { values: {}, origin: {} };
            MANIFEST.attributes.forEach(function (d) {
                var key = _keyOf(d.name);
                if (root.hasAttribute(d.name)) { c.values[key] = _typedLocal(d, root.getAttribute(d.name)); c.origin[key] = 'attribute'; return; }
                c.values[key] = d['default'] === undefined ? (d.type === 'bool' ? false : null) : d['default'];
                c.origin[key] = 'default';
            });
        }
        // [3.x] pluginConf.select.imageDimension (nome da 2.x) avisa e vale quando o nome novo não foi dado
        var pc = window.OZI && window.OZI.conf && window.OZI.conf.pluginConf && window.OZI.conf.pluginConf.select;
        if (pc && pc.imageDimension != null && pc.imageDimension !== '' && c.origin['image-dimension'] === 'default') {
            _renamed('pluginConf.select.imageDimension', "components.select['image-dimension']");
            c.values['image-dimension'] = String(pc.imageDimension);
            c.origin['image-dimension'] = 'pluginConf';
            c.path = { 'image-dimension': 'select.imageDimension' };   // o inspect mostra onde o app escreveu
        }
        LEGACY.forEach(function (l) {
            if (!root.hasAttribute(l[0])) return;
            _renamed(l[0], l[2]);
            if (root.hasAttribute(l[2])) return;
            var raw = root.getAttribute(l[0]);
            if (l[1] === 'load-method') raw = String(raw || '').toUpperCase();   // a 2.x aceitava "get"
            c.values[l[1]] = _typedLocal(_attrDef(l[2]), raw);
            c.origin[l[1]] = 'attribute';
        });
        return c;
    }

    /** Padrão "lang:chave" do manifesto → texto do dicionário (a chave vem literal: o build-manifest confere). */
    function _text(value, key, fallback) {
        var v = value == null ? '' : String(value);
        if (!v || v.indexOf('lang:') === 0) return _t(key, fallback);
        return v;
    }

    /** Atributo de ligar pela presença (B25): sem valor liga, `="false"` desliga. */
    function _on(el, name) {
        if (!el.hasAttribute(name)) return false;
        return !FALSE_WORDS[String(el.getAttribute(name) || '').trim().toLowerCase()];
    }

    /** Obrigatório (B26): `data-ozi-required`; o nome antigo `data-ozi-select-required` avisa e vale. */
    function _requiredOf(el) {
        if (el.hasAttribute('data-ozi-required')) return _on(el, 'data-ozi-required');
        if (el.hasAttribute('data-ozi-select-required')) {
            _renamed('data-ozi-select-required', 'data-ozi-required');
            return _on(el, 'data-ozi-select-required');
        }
        return false;
    }

    /** Mensagem do obrigatório: `data-ozi-required-message` → nome antigo (avisa) → `select.requiredMessage`. */
    function _requiredMessageOf(el) {
        var m = el.getAttribute('data-ozi-required-message');
        if (m) return m;
        m = el.getAttribute('data-ozi-select-required-message');
        if (m) { _renamed('data-ozi-select-required-message', 'data-ozi-required-message'); return m; }
        return _t('select.requiredMessage', 'Selecione uma opção.');
    }

    /* ─── helpers de lang / classMap com fallback ──────────────────── */

    function _t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback || key;
    }

    function _classMap(key, fallback) {
        var conf = window.OZI && window.OZI.conf;
        return (conf && conf.classMap && conf.classMap[key]) || fallback || '';
    }

    /* ─── helpers de DOM nativo ─────────────────────────────────────── */

    // equivalente a $('<tag>', { attrs }) — so atributos HTML, sem 'css'/'text'/'html'
    function _make(tag, attrs) {
        var el = document.createElement(tag);
        if (attrs) {
            Object.keys(attrs).forEach(function (k) {
                if (attrs[k] !== undefined && attrs[k] !== null) el.setAttribute(k, attrs[k]);
            });
        }
        return el;
    }

    // [3.x B13] class:parte: classes do app numa parte (data-ozi-select-class-{parte})
    function _part(node, owner, part) {
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        return h && h._partClass ? h._partClass(node, owner, 'data-ozi-select-class-' + part) : node;
    }

    function _classListOp(el, classString, method) {
        if (!el || !classString) return;
        String(classString).trim().split(/\s+/).forEach(function (c) {
            if (c) el.classList[method](c);
        });
    }

    // heuristica equivalente ao jQuery :visible
    function _isVisible(el) {
        return !!(el.offsetWidth || el.offsetHeight || (el.getClientRects && el.getClientRects().length));
    }

    var _htmlEscapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    // escapa só o TEXTO digitado antes de entrar num template que aceita HTML (creatable) —
    // o template em si segue livre, como os demais labels/subLabels do componente.
    function _escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return _htmlEscapeMap[c]; });
    }

    // [3.x] o _sameOrigin (CSRF só na mesma origem, 6.6.4) saiu: a busca vai pelo ozi-load, que tem a mesma regra

    /* ─── construtor ───────────────────────────────────────────────── */

    function OziSelect(element) {
        this.root = element;
        this.key  = String(this.root.getAttribute('data-ozi-select') || '').trim();
        if (!this.key) throw new Error('[OZI:select] data-ozi-select é obrigatório.');

        this.uid = 'ozi-select-' + (++instanceCounter);

        // [3.x] tudo pela configuração resolvida (manifesto); `configOrigin` vai para o inspect
        var conf = _config(this.root);
        var c    = conf.values;
        this.configOrigin = conf.origin;
        this.configPath   = conf.path || {};
        var str  = function (v) { return v == null ? '' : String(v).trim(); };

        this.isMultiple      = !!c['multiple'];
        this.isMultipleGroup = !!c['multiple-group'];

        if (this.isMultipleGroup)  { this.mode = 'multiple'; this.groupToggleEnabled = true; }
        else if (this.isMultiple)  { this.mode = 'multiple'; this.groupToggleEnabled = false; }
        else                       { this.mode = 'single';   this.groupToggleEnabled = false; }

        this.submitName        = str(c['submit-name']) || this.key;
        this.valuePlaceholder  = _text(c['value-placeholder'], 'select.valuePlaceholder', 'Selecione...');
        this.searchPlaceholder = _text(c['search-placeholder'], 'select.searchPlaceholder', 'Pesquisar...');
        this.listHeight        = str(c['list']);
        this.imageDimension    = str(c['image-dimension']);
        this.valueIcon         = str(c['value-icon']);
        this.searchIcon        = str(c['search-icon']);

        // rótulo fixo + contador (v6.5.0) — só no modo multiple; a PRESENÇA do atributo liga
        this.hasMultipleLabel = this.mode === 'multiple' && this.root.hasAttribute('data-ozi-select-multiple-label');
        this.multipleLabel    = c['multiple-label'] == null ? '' : String(c['multiple-label']);
        this.multipleCount    = !!c['multiple-count'];

        // caixinha de marcar (v6.6.0, [OZI-12]) — só no multiple; a PRESENÇA liga a caixinha e
        // o valor "all" faz nascer tudo marcado (o × passa a "marcar todos"). [3.x B25] `="false"` desliga.
        this.hasCheck = this.mode === 'multiple' && _on(this.root, 'data-ozi-select-check');
        this.checkAll = this.hasCheck && String(this.root.getAttribute('data-ozi-select-check') || '').trim().toLowerCase() === 'all';

        // rodapé de ação (v6.2.0) — slot (<template data-ozi-select-footer="<key>">) ou
        // botão gerado por label. O slot vive FORA do root (o buildUI/destroy limpam o root).
        this.footerLabel = str(c['footer-label']);
        this.footerIcon  = str(c['footer-icon']);
        this.footer      = null;   // região do rodapé no dropdown
        this.footerSlot  = null;   // <template> de origem (modo slot)

        // modo creatable (v6.3.0) — busca sem resultado oferece "Adicionar «texto»"
        this.creatable         = !!c['creatable'];
        this.creatableLabel    = _text(c['creatable-label'], 'select.creatableLabel', 'Adicionar "{query}"');
        this.creatableSubLabel = str(c['creatable-sublabel']);

        // [3.x S15] linha da opção por <template> do app (só a lista; autor 10/12)
        this.templateSel = str(c['template']);
        this.template    = null;

        this.isDisabledConfig = !!c['disabled'];
        // [3.x B26] obrigatório e mensagem são lidos na hora (_requiredOf/_requiredMessageOf): o atributo
        // comum `data-ozi-required` é a fonte, e o select não o copia mais na raiz
        // [3.x] `data-ozi-select-log`: histórico do OZI.inspect (init, destroy, busca)
        this.debug = !!c['log'];

        this.loadUrl      = str(c['load-url']);
        this.loadMethod   = c['load-method'] === 'GET' ? 'GET' : 'POST';
        this.loadParam    = c['load-param'] == null ? 'search' : str(c['load-param']);
        this.loadItemName = str(c['load-item-name']);
        this.loadMin      = typeof c['load-min'] === 'number' ? c['load-min'] : 1;
        this.loadDelay    = typeof c['load-delay'] === 'number' ? c['load-delay'] : 300;
        this.loadPageParam = str(c['load-page-param']) || 'page';
        this.loadCache     = c['load-cache'] !== false;

        this.submitMode        = c['submit-mode'] === 'value-label' ? 'value-label' : 'value';
        this.submitExtraFields = this.parseSubmitExtraFields(c['submit-extra'] || '');

        this.imageWidth  = '24px';
        this.imageHeight = '24px';

        this.options        = [];
        this.initialOptions = [];
        this.selectedItems  = [];
        this.isOpen         = false;
        this.lastSearchQuery = '';

        this._searcher       = null;    // buscador do ozi-suggest (3.x), criado na 1ª busca
        this.remoteResultFor = null;    // termo cujo resultado remoto está na lista (aparece sem refiltro)
        this.remoteHasMore   = false;   // o servidor tem mais páginas para esse termo
        this.loadingMore     = false;

        this.form            = null;
        this.ui              = null;
        this.control         = null;
        this.valueEl         = null;
        this.clearBtn        = null;
        this.toggleBtn       = null;
        this.dropdown        = null;
        this.search          = null;
        this.list            = null;
        this.hiddenContainer = null;
        this.feedback        = null;

        this._onDocumentClick = null;
        this._onFormSubmit    = null;
        this._onFormReset     = null;

        this.init();
    }

    /* ─── histórico (lista de porte, item 9) ───────────────────────── */

    // [3.x] `data-ozi-select-log` grava no histórico único do OZI.inspect (OziInspect._record, só em
    // desenvolvimento), no lugar do console da 2.x. `withCaller` guarda quem chamou (o destroy vindo do host).
    OziSelect.prototype._log = function (name, data, withCaller) {
        if (!this.debug) return;
        var ins = (window.OZI && window.OZI.inspect) || window.OziInspect;
        if (!ins || typeof ins._record !== 'function') return;
        var entry = { name: name };
        if (data) Object.keys(data).forEach(function (k) { entry[k] = data[k]; });
        if (withCaller) {
            var stack = String((new Error()).stack || '').split('\n').slice(2, 5).map(function (l) { return l.trim(); });
            entry.caller = stack.join(' | ');
        }
        ins._record(this.root, entry);
    };

    /* ─── alias map ────────────────────────────────────────────────── */

    OziSelect.prototype.parseAliasMap = function () {
        var raw = String(this.root.getAttribute('data-ozi-select-as') || '').trim();
        var map = {};
        if (!raw) return map;
        raw.split(',').forEach(function (chunk) {
            var parts     = chunk.split('=');
            var canonical = String(parts[0] || '').trim();
            var alias     = String(parts[1] || '').trim();
            if (canonical && alias && canonical !== alias) map[canonical] = alias;
        });
        return map;
    };

    OziSelect.prototype.normalizeOptions = function (options) {
        var map = this.aliasMap;
        if (!map || !Object.keys(map).length) return options;
        return (Array.isArray(options) ? options : []).map(function (item) {
            if (!item || typeof item !== 'object') return item;
            var normalized = {};
            Object.keys(item).forEach(function (key) { normalized[key] = item[key]; });
            Object.keys(map).forEach(function (canonical) {
                var alias = map[canonical];
                if (Object.prototype.hasOwnProperty.call(item, alias)) {
                    normalized[canonical] = item[alias];
                    delete normalized[alias];
                }
            });
            return normalized;
        });
    };

    /* ─── estado ───────────────────────────────────────────────────── */

    OziSelect.prototype.isDisabled            = function () { return !!this.isDisabledConfig; };
    // [3.x B26] lido na hora do atributo comum (o Livewire e a API mudam a raiz; não há cópia para sincronizar)
    OziSelect.prototype.isRequired            = function () { return !this.isDisabled() && _requiredOf(this.root); };
    OziSelect.prototype.isSelectionValid      = function () { return this.selectedItems.length > 0; };
    OziSelect.prototype.isRemoteSearchEnabled = function () { return !!this.loadUrl; };

    /* ─── init ─────────────────────────────────────────────────────── */

    OziSelect.prototype.init = function () {
        if (this.root.__oziSelectInitialized) return;
        this.root.__oziSelectInitialized = true;

        this._log('select:init', { key: this.key, mode: this.mode });
        this.parseImageDimension();

        this.aliasMap          = this.parseAliasMap();
        this.template          = this.resolveTemplate();
        this.options           = this.normalizeOptions(this.loadOptions());
        this.initialOptions    = this.cloneOptions(this.options);

        this.hiddenContainer = this.resolveHiddenContainer();
        this.form            = this.root.closest('form');

        this.buildUI();
        this.writeOptionsScript(this.options);
        this.loadInitialSelection();
        this.syncHiddenInputs();
        this.applyStateStyles();
        this.updateUI();
        this.renderOptions('');
        this.bindEvents();
        this.bindFormEvents();
        // [3.x B13] fora do Livewire, é o <x-ozi-select> que sabe que o valor não veio na lista
        var frame = this.root.closest('[data-ozi-field]');
        if (frame && frame.hasAttribute('data-ozi-missing')) this._warnMissing([frame.getAttribute('data-ozi-missing')]);
    };

    // [3.x S2/B5] a raiz vira controle de formulário (el.value + input/change) pelo core, genérico (#29, #41
    // B34b): é o que liga o wire:model direto no <div>, sem ficha ozi-select.plugin.js. Chamado depois que a
    // instância entra no registro (o valor gravado antes de montar é aplicado pela API, que a procura lá).
    function _control(root) {
        var integ = window.OZI && window.OZI.integrations;
        if (integ && typeof integ.control === 'function') integ.control(root, 'select');
    }

    OziSelect.prototype.parseImageDimension = function () {
        if (!this.imageDimension) return;
        var dims        = this.imageDimension.split(',');
        this.imageWidth  = (dims[0] || '').trim() || '24px';
        this.imageHeight = (dims[1] || dims[0] || '').trim() || '24px';
    };

    /* ─── opções ───────────────────────────────────────────────────── */

    OziSelect.prototype.loadOptions = function () {
        var key      = this.key;
        var selector = 'script[data-ozi-select-options="' + key + '"]';

        var script = this._findOptionsScript(selector);
        this._optionsScript = script;   // [3.x B9] a escrita volta para o mesmo script
        if (!script) return [];

        try {
            var parsed = JSON.parse((script.textContent || '').trim() || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (e) {
            _devWarn('options-json:' + key, {
                'pt-BR': 'o JSON de opções do select "' + key + '" é inválido (' + e.message + '): a lista fica vazia.',
                en:      'the options JSON of select "' + key + '" is invalid (' + e.message + '): the list stays empty.',
                es:      'el JSON de opciones del select "' + key + '" no es válido (' + e.message + '): la lista queda vacía.'
            });
            return [];
        }
    };

    /**
     * [3.x B9] Script de opções da chave: o irmão seguinte, depois o do pai, depois o da página (como antes),
     * pulando o que outro select CRIOU para si (marcado com a raiz dona, enquanto ela estiver na página).
     */
    OziSelect.prototype._findOptionsScript = function (selector) {
        var root = this.root;
        function free(s) { var o = s.__oziSelectOwnerRoot; return !o || o === root || !o.isConnected; }
        for (var sib = root.nextElementSibling; sib; sib = sib.nextElementSibling) {
            if (sib.matches(selector) && free(sib)) return sib;
        }
        // [3.x B13] a moldura dos componentes Blade: a lista fica nela, fora do wire:ignore do select
        var frame  = root.closest('[data-ozi-field]');
        var scopes = [root.parentElement, frame, document].filter(Boolean);
        for (var i = 0; i < scopes.length; i++) {
            var list = scopes[i].querySelectorAll(selector);
            for (var j = 0; j < list.length; j++) if (free(list[j])) return list[j];
        }
        return null;
    };

    OziSelect.prototype.ensureOptionsScript = function () {
        // [3.x B9] o script que a leitura achou; se outro select da mesma chave também o usa, este cria o seu
        // ao lado (escrever no compartilhado mudaria a lista dos outros no próximo reload)
        var self = this, reg = _reg();
        var script = this._optionsScript && this._optionsScript.isConnected ? this._optionsScript : null;
        if (script && reg && reg.getAll(this.key).some(function (o) { return o !== self && o._optionsScript === script; })) {
            script = null;
        }
        if (!script) {
            script = document.createElement('script');
            script.type = 'application/json';
            script.setAttribute('data-ozi-select-options', this.key);
            script.__oziSelectOwnerRoot = this.root;
            this.root.after(script);
        }
        this._optionsScript = script;
        return script;
    };

    OziSelect.prototype.writeOptionsScript = function (options) {
        // [3.x B13] a lista na moldura é do servidor (o morph a compara): o select só lê
        var s = this._optionsScript, holder = s && s.isConnected ? s.parentElement : null;
        if (holder && holder.hasAttribute('data-ozi-field') && holder !== this.root.parentElement) return;
        this.ensureOptionsScript().textContent = JSON.stringify(Array.isArray(options) ? options : [], null, 2);
    };

    OziSelect.prototype.resolveHiddenContainer = function () {
        var c = _make('div', {
            id: this.uid + '-hidden',
            class: 'ozi-select-hidden-container',
            'data-ozi-select-generated-hidden': this.key,
            // marcador generico: sinaliza ao coletor (ozi-validate) que os hidden
            // aqui dentro carregam valor real e nao devem ser descartados
            'data-ozi-component-hidden': this.key,
            'aria-hidden': 'true'
        });
        this.root.after(c);
        return c;
    };

    /* ─── build UI ─────────────────────────────────────────────────── */

    OziSelect.prototype.buildUI = function () {
        var listId = this.uid + '-list';
        this.root.innerHTML = '';
        this.root.classList.add('ozi-select-root');

        this.ui = _make('div', { class: 'ozi-select-ui ozi-select-ui-v400' });

        this.control = _make('div', {
            class:            'ozi-select-control',
            tabindex:         this.isDisabled() ? '-1' : '0',
            role:             'combobox',
            'aria-haspopup': 'listbox',
            'aria-expanded': 'false',
            'aria-controls':  listId,
            'aria-invalid':  'false'
        });

        _part(this.control, this.root, 'control');

        this.valueEl = _make('div', { class: 'ozi-select-value' });
        var actions  = _make('div', { class: 'ozi-select-actions' });
        this.clearBtn  = _make('button', { type: 'button', class: 'ozi-select-clear',  'aria-label': _t('select.clearSelection', 'Limpar seleção') });
        this.clearBtn.innerHTML = '&times;';
        this.toggleBtn = _make('button', { type: 'button', class: 'ozi-select-toggle', 'aria-label': _t('select.openOptions', 'Abrir opções') });
        this.toggleBtn.innerHTML = '&#9662;';
        actions.appendChild(this.clearBtn);
        actions.appendChild(this.toggleBtn);

        if (this.valueIcon) {
            var valueIconWrap = _make('span', { class: 'ozi-select-value-icon', 'aria-hidden': 'true' });
            valueIconWrap.appendChild(_make('i', { class: this.valueIcon }));
            this.control.appendChild(valueIconWrap);
        }
        this.control.appendChild(this.valueEl);
        this.control.appendChild(actions);

        this.dropdown = _part(_make('div', { class: 'ozi-select-dropdown' }), this.root, 'dropdown');
        this._makePopover();   // [3.x S8; K5 camada 2: pelo OZI.helpers.popover]
        var searchWrap = _make('div', { class: 'ozi-select-search-wrap' });
        // [3.x S1] sem `name`: o texto da busca não vai no envio do formulário (na 2.x ia como <chave>_select_search)
        this.search = _make('input', {
            type:         'text',
            class:        'ozi-select-search',
            placeholder:  this.searchPlaceholder,
            autocomplete: 'off',
            // v6.6.5: é aqui que fica o foco ao navegar; aponta para a mesma lista do combobox
            'aria-controls':     listId,
            'aria-autocomplete': 'list'
        });

        _part(this.search, this.root, 'search');

        if (this.searchIcon) {
            var searchIconWrap = _make('span', { class: 'ozi-select-search-icon', 'aria-hidden': 'true' });
            searchIconWrap.appendChild(_make('i', { class: this.searchIcon }));
            searchWrap.appendChild(searchIconWrap);
        }
        searchWrap.appendChild(this.search);

        this.list = _make('div', { class: 'ozi-select-list', id: listId, role: 'listbox' });
        if (this.listHeight) this.list.style.maxHeight = this.listHeight;
        // [3.x D13] o leitor de tela diz que dá para escolher vários
        if (this.mode === 'multiple') this.list.setAttribute('aria-multiselectable', 'true');

        // [FIX-A] fallback neutro OZI em vez de 'invalid-feedback' (BS5)
        var feedbackClass = _classMap('feedback', 'ozi-feedback');
        this.feedback = _part(_make('div', { class: feedbackClass + ' ozi-select-feedback', id: this.uid + '-feedback' }), this.root, 'feedback');
        this.feedback.textContent = _requiredMessageOf(this.root);
        // [3.x D13, #46 V5] a mensagem de erro é a descrição do campo
        // [3.x B13] a dica do campo (aria-describedby da raiz) vem antes
        var hint = String(this.root.getAttribute('aria-describedby') || '').trim();
        this.control.setAttribute('aria-describedby', (hint ? hint + ' ' : '') + this.feedback.id);

        this.dropdown.appendChild(searchWrap);
        this.dropdown.appendChild(this.list);
        this.buildFooter();   // rodapé de ação (v6.2.0) — 3º filho, fora da lista
        this.ui.appendChild(this.control);
        this.ui.appendChild(this.dropdown);
        this.root.appendChild(this.ui);
        this.root.appendChild(this.feedback);
        this.applyLabel();
    };

    /**
     * [3.x D13] Nome acessível do combobox: `aria-label` da raiz, senão o `<label for="id-da-raiz">` (que passa a
     * focar o controle no clique, como faz com um campo). O campo de busca recebe o mesmo nome.
     */
    OziSelect.prototype.applyLabel = function () {
        var self = this, name = '';
        var aria = String(this.root.getAttribute('aria-label') || '').trim();
        if (aria) {
            this.control.setAttribute('aria-label', aria);
            name = aria;
        } else if (this.root.id) {
            var id = this.root.id;
            var label = document.querySelector('label[for="' + ((window.CSS && CSS.escape) ? CSS.escape(id) : id) + '"]');
            if (label) {
                if (!label.id) label.id = this.uid + '-label';
                this.control.setAttribute('aria-labelledby', label.id);
                name = String(label.textContent || '').trim();
                this._label = label;
                this._onLabelClick = function (e) { e.preventDefault(); self.focusControl(); };
                label.addEventListener('click', this._onLabelClick);
            }
        }
        this.search.setAttribute('aria-label', name || this.searchPlaceholder);
    };


    /* ─── lista como popover (3.x, K1 camada 4 / S8; abrir para cima, S7) ── */

    /**
     * [3.x K5 camada 2, 5e] O posicionamento é o `OZI.helpers.popover` do core (era código copiado aqui e no
     * autocomplete): com a Popover API a lista vai para o top layer no mesmo lugar do DOM, abre para cima sem espaço
     * embaixo (.is-drop-up no `ui`) e fecha quando o campo sai da vista. Sem a API, fica como antes (absolute).
     */
    OziSelect.prototype._makePopover = function () {
        var self = this;
        var h = window.OziHelpers || (window.OZI && window.OZI.helpers);
        this._pop = h.popover(this.dropdown, {
            field:    this.control,
            box:      this.ui,
            upEl:     this.ui,
            onLost:   function () { self.closeLost(); },
            // fechada de fora (a camada em volta fechou, o app chamou hidePopover): o select fecha junto
            onClosed: function () { if (self.isOpen) self.close(false); }
        });
    };

    /** Reposiciona a lista aberta (ao abrir; o helper acompanha resize e rolagem enquanto ela está aberta). */
    OziSelect.prototype.placeDropdown = function () {
        if (!this.isOpen || !this.ui || !this._pop) return;
        this._pop.place();
    };

    /** [3.x S8] Fecha porque o campo sumiu; o foco que estava na lista volta ao controle sem rolar a página. */
    OziSelect.prototype.closeLost = function () {
        var had = this.ui.contains(document.activeElement);
        this.close(false);
        if (had && !this.isDisabled()) { try { this.control.focus({ preventScroll: true }); } catch (e) { this.control.focus(); } }
    };

    /* ─── template da opção (3.x, S15) ─────────────────────────────── */

    /** `data-ozi-select-template="#tpl"` → o <template> (seletor que não acha um <template> avisa e é ignorado). */
    OziSelect.prototype.resolveTemplate = function () {
        if (!this.templateSel) return null;
        var t = null;
        try { t = document.querySelector(this.templateSel); } catch (e) { t = null; }
        if (t && t.tagName === 'TEMPLATE') return t;
        _devWarn('template:' + this.templateSel, {
            'pt-BR': 'data-ozi-select-template="' + this.templateSel + '" não acha um <template> na página: a opção usa a linha padrão.',
            en:      'data-ozi-select-template="' + this.templateSel + '" does not match a <template> on the page: the option uses the default row.',
            es:      'data-ozi-select-template="' + this.templateSel + '" no encuentra un <template> en la página: la opción usa la fila predeterminada.'
        });
        return null;
    };

    var TEMPLATE_ATTRS = { src: 1, href: 1, title: 1, alt: 1 };

    /** URL segura para src/href: relativa, http(s), ou data:image (nada de javascript:, vbscript:…). */
    function _safeUrl(v) {
        var s = String(v == null ? '' : v).trim();
        // o navegador ignora tab, quebra de linha e controles dentro do esquema ("java<TAB>script:"): o esquema
        // é conferido sem eles (montado por código de caractere, sem escape no regex)
        var t = '';
        for (var i = 0; i < s.length; i++) if (s.charCodeAt(i) > 32) t += s.charAt(i);
        if (/^data:image\//i.test(t)) return s;
        var m = /^([a-z][a-z0-9+.-]*):/i.exec(t);
        if (!m) return s;                                   // relativa (sem esquema)
        return /^https?$/i.test(m[1]) ? s : '';
    }

    /**
     * Linha da opção pelo template do app (confiável). Os dados entram sem virar HTML: `[data-field="campo"]`
     * recebe `textContent`; `[data-field-attr="src:image, title:label"]` põe só src/href/title/alt (URL segura).
     */
    OziSelect.prototype.renderTemplate = function (item) {
        var frag = this.template.content.cloneNode(true);
        Array.prototype.forEach.call(frag.querySelectorAll('[data-field]'), function (el) {
            var v = item[el.getAttribute('data-field')];
            el.textContent = (v == null || typeof v === 'object') ? '' : String(v);
        });
        Array.prototype.forEach.call(frag.querySelectorAll('[data-field-attr]'), function (el) {
            String(el.getAttribute('data-field-attr') || '').split(',').forEach(function (pair) {
                var i = pair.indexOf(':');
                if (i < 1) return;
                var attr = pair.slice(0, i).trim().toLowerCase(), field = pair.slice(i + 1).trim();
                if (!TEMPLATE_ATTRS[attr]) return;
                var v = item[field];
                if (v == null || typeof v === 'object') { el.removeAttribute(attr); return; }
                v = (attr === 'src' || attr === 'href') ? _safeUrl(v) : String(v);
                if (v) el.setAttribute(attr, v); else el.removeAttribute(attr);
            });
            el.removeAttribute('data-field-attr');
        });
        var wrap = _make('div', { class: 'ozi-select-option-custom ozi-select-option-template' });
        wrap.appendChild(frag);
        return wrap;
    };

    /* ─── rodapé de ação (v6.2.0) ──────────────────────────────────── */
    // Fica em .ozi-select-dropdown DEPOIS de .ozi-select-list — fora do listbox, então
    // renderOptions() não o toca (sobrevive à busca) e a navegação por seta o ignora.
    OziSelect.prototype.buildFooter = function () {
        this.footerSlot = document.querySelector('template[data-ozi-select-footer="' + this.key + '"]');
        if (!this.footerSlot && !this.footerLabel) return;   // sem rodapé configurado

        this.footer = _part(_make('div', { class: 'ozi-select-footer' }), this.root, 'footer');

        if (this.footerSlot) {
            // modo SLOT: move o conteúdo (nós reais) do <template> p/ o rodapé. Conteúdo de
            // <template> é inerte; ao entrar no DOM vivo o wire:click do host passa a valer
            // (o Livewire delega o clique no document). O <template> fica FORA do root, então
            // sobrevive ao root.innerHTML='' — no destroy devolvemos o conteúdo p/ ele.
            // [3.x B9] chave repetida: só o 1º da chave move; os outros copiam o rodapé dele (nós novos, o
            // wire:click delegado vale igual) e não devolvem nada ao <template> no destroy
            var owner = this.footerSlot.__oziSelectFooterOwner;
            if (owner && owner !== this && owner.footer && owner.root && owner.root.isConnected) {
                for (var n = owner.footer.firstChild; n; n = n.nextSibling) this.footer.appendChild(n.cloneNode(true));
                this._footerCopy = true;
            } else {
                this.footer.appendChild(this.footerSlot.content);
                this.footerSlot.__oziSelectFooterOwner = this;
            }
        } else {
            // modo DECLARATIVO: botão gerado a partir de label + ícone opcional.
            var btn = _make('button', { type: 'button', class: 'ozi-select-footer-btn' });
            if (this.footerIcon) {
                var ic = _make('span', { class: 'ozi-select-footer-icon', 'aria-hidden': 'true' });
                ic.appendChild(_make('i', { class: this.footerIcon }));
                btn.appendChild(ic);
            }
            btn.appendChild(document.createTextNode(this.footerLabel));
            this.footer.appendChild(btn);
        }

        this.dropdown.appendChild(this.footer);
    };

    OziSelect.prototype.applyStateStyles = function () {
        var disabled = this.isDisabled();
        this.control.classList.toggle('is-disabled', disabled);
        this.control.setAttribute('aria-disabled', disabled ? 'true' : 'false');
        this.control.setAttribute('aria-required', this.isRequired() ? 'true' : 'false');   // [3.x D13]
        this.control.setAttribute('tabindex', disabled ? '-1' : '0');
        this.search.disabled    = disabled;
        this.clearBtn.disabled  = disabled;
        this.toggleBtn.disabled = disabled;
        if (disabled) { this.clearInvalid(); this.close(); }
    };

    /* ─── eventos ──────────────────────────────────────────────────── */

    OziSelect.prototype.bindEvents = function () {
        var self = this;

        this.ui.addEventListener('click', function (e) {
            var target = e.target;
            var match;

            match = target.closest('.ozi-select-group-label[data-ozi-group-toggle]');
            if (match) {
                e.preventDefault(); e.stopPropagation();
                if (!self.isDisabled() && self.mode === 'multiple') {
                    self.toggleGroup(match.getAttribute('data-ozi-group-toggle'), true);
                }
                return;
            }

            match = target.closest('.ozi-select-toggle');
            if (match) {
                e.preventDefault(); e.stopPropagation();
                if (!self.isDisabled()) self.toggle();
                return;
            }

            match = target.closest('.ozi-select-clear');
            if (match) {
                e.preventDefault(); e.stopPropagation();
                if (!self.isDisabled()) self.clearSelection();
                return;
            }

            match = target.closest('.ozi-select-tag-remove');
            if (match) {
                e.preventDefault(); e.stopPropagation();
                if (!self.isDisabled()) self.unselectItem(match.getAttribute('data-value'));
                return;
            }

            // action button por opção (v6.4.0): tem que vir ANTES de '.ozi-select-option'
            // (o botão é filho da opção — se checássemos a opção primeiro, o clique cairia
            // sempre em toggleItem/createFromQuery em vez da ação).
            match = target.closest('.ozi-select-option-action');
            if (match) {
                e.preventDefault(); e.stopPropagation();
                if (self.isDisabled()) return;
                var actionOptionEl = match.closest('.ozi-select-option');
                var actionItem = actionOptionEl ? self.findOptionByValue(actionOptionEl.getAttribute('data-value')) : null;
                if (actionItem) self.emit('ozi:option-action', 'user', { action: match.getAttribute('data-ozi-select-action'), item: actionItem });
                return;
            }

            match = target.closest('.ozi-select-option');
            if (match) {
                e.preventDefault();
                if (self.isDisabled()) return;
                if (match.hasAttribute('data-ozi-select-creatable-option')) {
                    self.createFromQuery(match.getAttribute('data-value'));
                    return;
                }
                var item = self.findOptionByValue(match.getAttribute('data-value'));
                if (item) self.toggleItem(item);
                return;
            }

            // rodapé de ação (v6.2.0): fecha o dropdown e emite ozi:select-footer.
            // NÃO preventDefault / NÃO stopPropagation — deixa o wire:click/@click do host
            // (modo slot) e o adapter Livewire (data-ozi-select-footer-call) dispararem.
            match = target.closest('.ozi-select-footer');
            if (match) {
                self.close(true);
                self.emit('ozi:select-footer', 'user');
                return;
            }

            // catch-all: clique no control (fora dos alvos especificos acima)
            if (target.closest('.ozi-select-control')) {
                if (self.isDisabled()) return;
                self.toggle();
            }
        });

        this.search.addEventListener('input', function () {
            if (self.isDisabled()) return;
            self.handleSearchInput(self.search.value || '');
        });

        // [3.x S6] fim da lista com mais páginas no servidor: a próxima
        this.list.addEventListener('scroll', function () { self.onListScroll(); });

        function onKeydown(e) {
            if (self.isDisabled()) return;
            self.handleKeydown(e);
        }
        this.control.addEventListener('keydown', onKeydown);
        this.search.addEventListener('keydown', onKeydown);

        // Clique-fora. Os dois detalhes são necessários:
        //  - [6.5.2] CAPTURA: passa pelo document ANTES de qualquer stopPropagation() — o do
        //    .ozi-select-toggle de OUTRO select (que deixava os dois abertos) e o de modais do
        //    host (`wire:click.stop`), que impediam o fechamento. [OZI-08]
        //  - [6.5.1] composedPath(): fixado no despacho. A opção clicada sai do DOM no re-render
        //    do toggleItem antes deste listener, e contains() a daria como "fora". [OZI-07]
        // `click` (não pointerdown) de propósito: mantém o gesto que fecha igual ao de sempre.
        this._onDocumentClick = function (e) {
            var path = typeof e.composedPath === 'function' ? e.composedPath() : null;
            var inside = path && path.length ? path.indexOf(self.ui) !== -1 : self.ui.contains(e.target);
            if (!inside) self.close();
        };
        document.addEventListener('click', this._onDocumentClick, true);
    };

    OziSelect.prototype.bindFormEvents = function () {
        var self = this;
        if (!this.form) return;

        this._onFormSubmit = function (e) {
            if (!self.validate()) {
                e.preventDefault();
                // [FIX-A] fallback neutro OZI em vez de 'was-validated' (BS5)
                _classListOp(self.form, _classMap('formValidated', 'ozi-validated'), 'add');
            }
        };
        this._onFormReset = function () {
            setTimeout(function () { self.resetToInitial(); }, 0);
        };

        this.form.addEventListener('submit', this._onFormSubmit);
        this.form.addEventListener('reset',  this._onFormReset);
    };

    OziSelect.prototype.handleKeydown = function (e) {
        // [3.x S9] múltiplo com etiquetas: Backspace com a busca vazia (ou no controle) tira a última escolhida
        if (e.key === 'Backspace' && this.mode === 'multiple' && !this.hasMultipleLabel && this.selectedItems.length &&
            (e.target === this.control || (e.target === this.search && !this.search.value))) {
            e.preventDefault();
            this.unselectItem(this.selectedItems[this.selectedItems.length - 1].value);
            return;
        }
        if (!this.isOpen) {
            if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.open(false); }
            else if (e.key === 'ArrowUp') { e.preventDefault(); this.open(true); }
            return;
        }
        switch (e.key) {
            case 'ArrowDown': e.preventDefault(); this.highlightNext(); break;
            case 'ArrowUp':   e.preventDefault(); this.highlightPrev(); break;
            case 'Enter':
                e.preventDefault();
                var h = this.getHighlightedOption();
                if (h) {
                    if (h.hasAttribute('data-ozi-select-creatable-option')) { this.createFromQuery(h.getAttribute('data-value')); break; }
                    var item = this.findOptionByValue(h.getAttribute('data-value'));
                    if (item) this.toggleItem(item);
                }
                break;
            case 'Escape': e.preventDefault(); this.close(true); break;
            case 'Tab':    this.close(); break;
            case 'Home':   e.preventDefault(); this.highlightFirstVisible(); break;
            case 'End':    e.preventDefault(); this.highlightLastVisible(); break;
        }
    };

    /* ─── open / close / toggle ────────────────────────────────────── */

    OziSelect.prototype.open = function (preferLast) {
        if (this.isDisabled() || this.isOpen) return;
        this.isOpen = true;
        this.ui.classList.add('is-open');
        this._pop.open();                // [3.x S8] antes de medir; acompanha resize e rolagem
        this.control.setAttribute('aria-expanded', 'true');
        this.renderOptions(this.search.value || '');
        this.syncHighlightAfterRender(!!preferLast);
        this.placeDropdown();          // [3.x S7]
        // [3.x S8] a busca está no top layer, mas no DOM fica dentro do que rola: o foco não deve rolar o corpo da
        // camada para "mostrá-la" (o Chrome já não rola; preventScroll é a garantia nos outros navegadores)
        if (this.dropdown.popover) { try { this.search.focus({ preventScroll: true }); } catch (e) { this.search.focus(); } }
        else this.search.focus();
        this.emit('ozi:open');
    };

    OziSelect.prototype.close = function (focusControl) {
        if (!this.isOpen) return;
        this.isOpen = false;
        this.ui.classList.remove('is-open');
        this.ui.classList.remove('is-drop-up');
        this._pop.close();               // [3.x S8]
        this.control.setAttribute('aria-expanded', 'false');
        this.search.value = '';
        this.lastSearchQuery = '';
        this.renderOptions('');
        Array.prototype.forEach.call(this.list.querySelectorAll('.ozi-select-option'), function (o) { o.classList.remove('is-highlighted'); });
        this.setActiveDescendant(null);
        if (focusControl && !this.isDisabled()) this.control.focus();
        this.emit('ozi:close');
    };

    OziSelect.prototype.toggle = function () {
        if (this.isDisabled()) return;
        this.isOpen ? this.close() : this.open(false);
    };

    /* ─── seleção ──────────────────────────────────────────────────── */

    OziSelect.prototype.findOptionInList = function (list, value) {
        var found = null;
        (Array.isArray(list) ? list : []).some(function (item) {
            if (String(item.value) === String(value)) { found = item; return true; }
            return false;
        });
        return found;
    };

    OziSelect.prototype.findOptionByValue = function (value) { return this.findOptionInList(this.options, value); };
    OziSelect.prototype.isSelected        = function (value) { return this.selectedItems.some(function (item) { return String(item.value) === String(value); }); };

    OziSelect.prototype.toggleItem = function (item) {
        var exists = this.isSelected(item.value);
        if (this.mode === 'single') {
            this.selectedItems = [item];
            this.syncHiddenInputs(); this.updateUI(); this.close(true); this.clearInvalid(); this.emitChange();
            return;
        }
        if (exists) { this.unselectItem(item.value); return; }
        this.selectedItems.push(item);
        this.syncHiddenInputs(); this.updateUI();
        this.renderOptions(this.search.value || '');
        this.syncHighlightAfterRender(false); this.clearInvalid(); this.emitChange();
    };

    OziSelect.prototype.unselectItem = function (value) {
        var before = this.selectedItems.length;
        this.selectedItems = this.selectedItems.filter(function (item) { return String(item.value) !== String(value); });
        if (this.selectedItems.length !== before) {
            this.syncHiddenInputs(); this.updateUI();
            this.renderOptions(this.search.value || '');
            this.syncHighlightAfterRender(false); this.validate(false); this.emitChange();
        }
    };

    OziSelect.prototype.clearSelection = function () {
        // check="all" (v6.6.0): o × volta ao padrão, que é tudo marcado — limpar quer dizer
        // "ninguém" numa lista do tipo "quem pode ver"; desmarcar tudo segue possível, um a um
        if (this.checkAll) {
            if (this.isDisabled() || this.allSelected()) return;
            this.selectedItems = this.options.slice();
            this.syncHiddenInputs(); this.updateUI();
            this.renderOptions(this.search.value || '');
            this.clearInvalid(); this.emitChange();
            return;
        }
        if (this.isDisabled() || !this.selectedItems.length) return;
        this.selectedItems = [];
        this.syncHiddenInputs(); this.updateUI();
        this.renderOptions(this.search.value || '');
        this.clearInvalid(); this.emitChange();
    };

    OziSelect.prototype.allSelected = function () {
        var self = this;
        return this.options.length > 0 && this.options.every(function (o) { return self.isSelected(o.value); });
    };

    OziSelect.prototype.loadInitialSelection = function () {
        // check="all" (v6.6.0): a opção SEM `selected` nasce marcada; `selected: false` explícito,
        // desmarcada. Assim o servidor manda uma lista parcial sem atributo novo. Só aqui (init e
        // reset): o applySelectedDefaultsFromOptions roda a cada busca remota e, se marcasse tudo,
        // desfaria um "desmarcar todos" do usuário.
        if (this.checkAll) {
            this.selectedItems = this.options.filter(function (item) { return item && item.selected !== false; });
            return;
        }
        var defaults = this.options.filter(function (item) { return item && item.selected === true; });
        this.selectedItems = this.mode === 'single' ? (defaults[0] ? [defaults[0]] : []) : defaults;
    };

    OziSelect.prototype.applySelectedDefaultsFromOptions = function () {
        if (this.selectedItems.length > 0) return;
        var defaults = this.options.filter(function (item) { return item && item.selected === true; });
        if (!defaults.length) return;
        this.selectedItems = this.mode === 'single' ? [defaults[0]] : defaults.slice();
    };

    OziSelect.prototype.resetToInitial = function () {
        this.abortRemoteRequest(); this.lastSearchQuery = '';
        this.remoteResultFor = null; this.remoteHasMore = false;
        this.options = this.cloneOptions(this.initialOptions);
        this.writeOptionsScript(this.options);
        this.loadInitialSelection();
        this.syncHiddenInputs(); this.updateUI(); this.renderOptions(''); this.clearInvalid();
    };

    /* ─── hidden inputs ────────────────────────────────────────────── */

    OziSelect.prototype.appendHiddenInput = function (name, value) {
        var input = _make('input', { type: 'hidden', name: name, value: value == null ? '' : String(value) });
        input.disabled = this.isDisabled();
        this.hiddenContainer.appendChild(input);
    };

    OziSelect.prototype.shouldSkipAutoSubmitKey = function (key) {
        key = String(key || '');
        if (!key || key.charAt(0) === '_') return true;
        return ['selected', 'optionHtml', 'optionClass', 'labelHtml'].indexOf(key) !== -1;
    };

    OziSelect.prototype.parseSubmitExtraFields = function (raw) {
        return this.parseListString(raw)
            .map(function (i) { return String(i || '').trim().toLowerCase(); })
            .filter(Boolean)
            .filter(function (i, idx, arr) { return arr.indexOf(i) === idx && i !== 'value'; });
    };

    OziSelect.prototype.appendStructuredHiddenInputs = function (item) {
        if (!item || typeof item !== 'object') return;
        var self = this;
        // submit-mode="value" envia só o value + os campos do submit-extra (que vêm em minúsculas do
        // parseSubmitExtraFields: casa sem diferença de maiúscula, `sublabel` → `subLabel`). [3.x S4] é o
        // padrão; `value-label` envia todo campo escalar da opção (o padrão da 2.x).
        var only = null;
        if (this.submitMode === 'value') {
            only = { value: true };
            this.submitExtraFields.forEach(function (f) { only[f] = true; });
        }
        Object.keys(item).forEach(function (key) {
            if (only && !only[String(key).toLowerCase()]) return;
            if (self.shouldSkipAutoSubmitKey(key)) return;
            var value = item[key];
            if (value !== null && typeof value === 'object') return;
            var inputName = key === 'value' ? self.submitName : self.submitName + '_' + key;
            if (self.mode === 'multiple') inputName += '[]';
            self.appendHiddenInput(inputName, value == null ? '' : String(value));
        });
    };

    OziSelect.prototype.syncHiddenInputs = function () {
        var self = this;
        this.hiddenContainer.innerHTML = '';
        // [3.x] o modo legacy (data-ozi-select-submit-fields → nome[i][campo]) saiu (autor 10/12)
        this.selectedItems.forEach(function (item) { self.appendStructuredHiddenInputs(item); });
    };

    /* ─── render ───────────────────────────────────────────────────── */

    OziSelect.prototype.stripHtml          = function (v) { return String(v || '').replace(/<[^>]*>/g, ' '); };
    OziSelect.prototype.normalize          = function (v) { return String(v || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); };
    OziSelect.prototype.cloneOptions       = function (o) { try { return JSON.parse(JSON.stringify(Array.isArray(o) ? o : [])); } catch (e) { return Array.isArray(o) ? o.slice() : []; } };
    OziSelect.prototype.parseListString    = function (raw) { if (!raw) return []; if (Array.isArray(raw)) return raw; var s = String(raw).trim(); if (!s) return []; return s.split(',').map(function (i) { return String(i || '').trim(); }).filter(Boolean); };
    OziSelect.prototype.renderOptionalHtml = function (el, html) { if (!html) return false; el.innerHTML = String(html); return true; };

    OziSelect.prototype.flattenSearchText = function (obj) {
        var parts = []; var self = this;
        function walk(value, keyName) {
            if (value == null) return;
            if (Array.isArray(value)) { value.forEach(function (i) { walk(i, keyName); }); return; }
            if (typeof value === 'object') { Object.keys(value).forEach(function (k) { if (k !== 'selected') walk(value[k], k); }); return; }
            if (typeof value === 'string' || typeof value === 'number') {
                var text = String(value);
                if (keyName === 'optionHtml') text = self.stripHtml(text);
                parts.push(text);
            }
        }
        walk(obj, ''); return parts.join(' ');
    };

    OziSelect.prototype.buildRenderBlocks = function (items) {
        var blocks = []; var groupMap = Object.create(null);
        items.forEach(function (item) {
            var groupName = item && item.group != null ? String(item.group).trim() : '';
            if (!groupName) { blocks.push({ type: 'option', item: item }); return; }
            if (!groupMap[groupName]) { groupMap[groupName] = { type: 'group', group: groupName, options: [] }; blocks.push(groupMap[groupName]); }
            groupMap[groupName].options.push(item);
        });
        return blocks;
    };

    OziSelect.prototype.renderGroupBlock = function (block) {
        // v6.6.5: o estado vem de block.options (as opções do grupo que passaram na busca). Antes
        // era isGroupFullySelected(grupo, true), que procura o grupo em this.list — esvaziada pelo
        // renderOptions() e ainda sem este grupo — e respondia sempre "nenhum".
        var self = this, groupSelected = false, groupPartial = false;
        if (this.groupToggleEnabled && this.mode === 'multiple' && block.options.length) {
            var marked = block.options.filter(function (item) { return self.isSelected(item.value); }).length;
            groupSelected = marked === block.options.length;
            groupPartial  = marked > 0 && marked < block.options.length;
        }
        // [3.x D13] grupo do listbox: role="group" nomeado pelo título
        var labelId = this.nextOptionId() + '-group';
        var group = _make('div', { class: 'ozi-select-group', 'data-ozi-group': block.group, role: 'group', 'aria-labelledby': labelId });
        var label = _make('div', {
            class: 'ozi-select-group-label' + (groupSelected ? ' is-group-selected' : '') + (groupPartial ? ' is-group-partial' : ''),
            id: labelId,
            role: 'presentation'
        });
        label.textContent = block.group;
        if (this.groupToggleEnabled && this.mode === 'multiple' && !this.isDisabled()) label.setAttribute('data-ozi-group-toggle', block.group);
        group.appendChild(label);
        block.options.forEach(function (item) { group.appendChild(self.buildOption(item)); });
        return group;
    };

    OziSelect.prototype.getGroupVisibleOptions = function (groupName) {
        var g = this.list.querySelector('.ozi-select-group[data-ozi-group="' + String(groupName).replace(/"/g, '\\"') + '"]');
        if (!g) return [];
        return Array.prototype.filter.call(g.querySelectorAll('.ozi-select-option'), _isVisible);
    };

    OziSelect.prototype.getItemsByGroup = function (groupName, onlyVisible) {
        var group  = String(groupName || '');
        var values = onlyVisible ? this.getGroupVisibleOptions(group).map(function (o) { return String(o.getAttribute('data-value')); }) : null;
        return this.options.filter(function (item) {
            var same = String(item.group || '') === group;
            if (!same) return false;
            if (!onlyVisible) return true;
            return values.indexOf(String(item.value)) !== -1;
        });
    };

    OziSelect.prototype.isGroupFullySelected     = function (groupName, onlyVisible) { var items = this.getItemsByGroup(groupName, onlyVisible); if (!items.length) return false; var self = this; return items.every(function (item) { return self.isSelected(item.value); }); };
    OziSelect.prototype.isGroupPartiallySelected = function (groupName, onlyVisible) { var items = this.getItemsByGroup(groupName, onlyVisible); if (!items.length) return false; var self = this; var count = items.filter(function (item) { return self.isSelected(item.value); }).length; return count > 0 && count < items.length; };

    OziSelect.prototype.toggleGroup = function (groupName, onlyVisible) {
        if (this.isDisabled() || this.mode !== 'multiple' || !this.groupToggleEnabled) return;
        var items = this.getItemsByGroup(groupName, onlyVisible); if (!items.length) return;
        var shouldSelectAll = !this.isGroupFullySelected(groupName, onlyVisible); var self = this;
        if (shouldSelectAll) { items.forEach(function (item) { if (!self.isSelected(item.value)) self.selectedItems.push(item); }); }
        else { var toRemove = items.map(function (item) { return String(item.value); }); this.selectedItems = this.selectedItems.filter(function (s) { return toRemove.indexOf(String(s.value)) === -1; }); }
        this.syncHiddenInputs(); this.updateUI();
        this.renderOptions(this.search.value || '');
        this.syncHighlightAfterRender(false); this.validate(false); this.emitChange();
    };

    OziSelect.prototype.renderOptions = function (query) {
        var self = this; var rawQuery = String(query || '').trim(); var normalizedQuery = this.normalize(query || '');
        this.list.innerHTML = '';
        this.setActiveDescendant(null);   // as opções antigas (e os ids delas) acabaram de sair
        // [3.x] resultado remoto deste termo: o servidor já filtrou (CPF, código…), aparece como veio (autor 10/12).
        // No debounce de um termo novo, filtra a lista que está na tela, como antes.
        var fromServer = this.remoteResultFor !== null && rawQuery === this.remoteResultFor;
        var filtered = this.options.filter(function (item) {
            if (!normalizedQuery || fromServer) return true;
            return self.normalize(self.flattenSearchText(item)).indexOf(normalizedQuery) !== -1;
        });
        if (!filtered.length) {
            var isLoading = this.ui.classList.contains('is-loading');
            if (this.creatable && rawQuery && !isLoading && !this.isSelected(rawQuery)) {
                this.list.appendChild(this.buildCreatableOption(rawQuery));
                return;
            }
            var msg = isLoading
                ? _t('common.loading', 'Carregando...')
                : _t('select.empty', 'Nenhum resultado encontrado');
            var empty = _make('div', { class: 'ozi-select-empty', role: 'status' });   // [3.x D13] o leitor anuncia
            empty.textContent = msg;
            this.list.appendChild(empty);
            return;
        }
        // v6.6.5: monta tudo fora do DOM e insere uma vez só (lista longa = um reflow, não um por opção)
        var frag   = document.createDocumentFragment();
        var blocks = this.buildRenderBlocks(filtered);
        blocks.forEach(function (block) {
            if (block.type === 'option') { frag.appendChild(self.buildOption(block.item)); return; }
            if (block.type === 'group')  { frag.appendChild(self.renderGroupBlock(block)); }
        });
        this.list.appendChild(frag);
    };

    /* ─── creatable (v6.3.0) ────────────────────────────────────────── */

    OziSelect.prototype.buildCreatableOption = function (rawQuery) {
        var text     = String(rawQuery || '').trim();
        var labelTpl = this.creatableLabel    || _t('select.creatableLabel', 'Adicionar "{query}"');
        var subTpl   = this.creatableSubLabel || '';
        var safe     = _escapeHtml(text);

        var option = _make('div', {
            class:        'ozi-select-option ozi-select-option-creatable',
            id:           this.nextOptionId(),
            'data-value': text,
            'data-ozi-select-creatable-option': 'true',
            role:         'option',
            'aria-selected': 'false'
        });
        _part(option, this.root, 'option');
        var content = _make('div', { class: 'ozi-select-option-content' });
        var ph = _make('div', { class: 'ozi-select-option-image is-no-image' });
        ph.style.width = this.imageWidth; ph.style.height = this.imageHeight;
        content.appendChild(ph);

        var texts = _make('div', { class: 'ozi-select-option-texts' });
        var label = _make('div', { class: 'ozi-select-option-label' });
        /* [6.6.3] split/join e não String.replace(str, str): com replace, `$'`, `$&` e `$\``
           digitados viravam padrões especiais e o rótulo mostrava pedaços do modelo
           ("a$&b" → "a{query}amp;b"). Também troca TODAS as ocorrências de {query}. */
        label.innerHTML = labelTpl.split('{query}').join(safe);
        texts.appendChild(label);
        if (subTpl) {
            var sub = _make('div', { class: 'ozi-select-option-sublabel' });
            sub.innerHTML = subTpl.split('{query}').join(safe);
            texts.appendChild(sub);
        }
        content.appendChild(texts); option.appendChild(content);
        return option;
    };

    OziSelect.prototype.createFromQuery = function (rawText) {
        if (this.isDisabled()) return;
        var text = String(rawText || '').trim();
        if (!text || this.isSelected(text)) return;

        var item = { value: text, label: text, __oziCreated: true };
        this.options.push(item);
        this.writeOptionsScript(this.options);

        this.toggleItem(item);              // fluxo normal de seleção (emite ozi:change)
        this.emit('ozi:select-create', 'user');
    };

    // action buttons por opção (v6.4.0) — renderiza em qualquer branch (padrão ou optionHtml),
    // um único helper reaproveitado pelos dois pra não duplicar o loop.
    OziSelect.prototype._buildOptionActions = function (item) {
        var list = Array.isArray(item.actions) ? item.actions : [];
        if (!list.length) return null;
        var wrap = _make('div', { class: 'ozi-select-option-actions' });
        list.forEach(function (a) {
            if (!a || !a.name) return;
            var btn = _make('button', {
                type:  'button',
                class: 'ozi-select-option-action',
                'data-ozi-select-action': a.name
            });
            btn.setAttribute('aria-label', String(a.ariaLabel || a.name));
            if (a.icon) { btn.appendChild(_make('i', { class: a.icon, 'aria-hidden': 'true' })); }
            else        { btn.textContent = String(a.name); }
            wrap.appendChild(btn);
        });
        return wrap;
    };

    OziSelect.prototype.buildOption = function (item) {
        var selected = this.isSelected(item.value);
        var option = _make('div', {
            class:         'ozi-select-option' + (selected ? ' is-selected' : ''),
            id:            this.nextOptionId(),   // v6.6.5: alvo do aria-activedescendant
            'data-value':  item.value,
            role:          'option',
            'aria-selected': selected ? 'true' : 'false'
        });
        _part(option, this.root, 'option');
        if (item.optionClass && String(item.optionClass).trim()) {
            _classListOp(option, String(item.optionClass).trim(), 'add');
        }
        // caixinha (v6.6.0): só desenha — o clique segue o toggleItem de sempre (o span é filho
        // da opção, então o closest('.ozi-select-option') do listener o pega)
        if (this.hasCheck) {
            option.classList.add('has-check');
            option.appendChild(_make('span', { class: 'ozi-select-check', 'aria-hidden': 'true' }));
        }
        // [3.x S15] template do app (o optionHtml da própria opção, se houver, vence: é o mais específico)
        if (this.template && !(item.optionHtml && String(item.optionHtml).trim())) {
            option.appendChild(this.renderTemplate(item));
            var actionsT = this._buildOptionActions(item);
            if (actionsT) { option.classList.add('is-with-actions'); option.appendChild(actionsT); }
            return option;
        }
        if (item.optionHtml && String(item.optionHtml).trim()) {
            var custom = _make('div', { class: 'ozi-select-option-custom' });
            this.renderOptionalHtml(custom, item.optionHtml);
            option.appendChild(custom);
            var actionsA = this._buildOptionActions(item);
            if (actionsA) { option.classList.add('is-with-actions'); option.appendChild(actionsA); }
            return option;
        }
        var content = _make('div', { class: 'ozi-select-option-content' });
        if (item.image) {
            var img = _make('img', { class: 'ozi-select-option-image', src: item.image, alt: item.label || '' });
            img.style.width = this.imageWidth; img.style.height = this.imageHeight;
            content.appendChild(img);
        } else {
            var ph = _make('div', { class: 'ozi-select-option-image is-no-image' });
            ph.style.width = this.imageWidth; ph.style.height = this.imageHeight;
            content.appendChild(ph);
        }
        var texts = _make('div', { class: 'ozi-select-option-texts' });
        var label = _make('div', { class: 'ozi-select-option-label' });
        if (item.label && String(item.label).trim()) {
            if (item.labelHtml) { label.innerHTML = String(item.label); } else { label.textContent = String(item.label); }
        } else {
            label.textContent = String(item.value || '');
        }
        texts.appendChild(label);
        if (item.subLabel && String(item.subLabel).trim()) {
            var sub = _make('div', { class: 'ozi-select-option-sublabel' });
            if (item.labelHtml) { sub.innerHTML = String(item.subLabel); } else { sub.textContent = String(item.subLabel); }
            texts.appendChild(sub);
        }
        content.appendChild(texts); option.appendChild(content);
        var actionsB = this._buildOptionActions(item);
        if (actionsB) { option.classList.add('is-with-actions'); option.appendChild(actionsB); }
        return option;
    };

    /* ─── updateUI ─────────────────────────────────────────────────── */

    OziSelect.prototype.updateUI = function () {
        if (this.hasMultipleLabel) { this.renderMultipleLabel(); this.applyCheckAllClear(); return; }
        this.valueEl.innerHTML = '';
        if (!this.selectedItems.length) {
            this.valueEl.classList.add('is-placeholder');
            var wrap = _make('div', { class: 'ozi-select-value-content' });
            wrap.appendChild(_make('div', { class: 'ozi-select-value-image is-no-image' }));
            var span = _make('span', { class: 'ozi-select-value-label' });
            span.textContent = this.valuePlaceholder;
            wrap.appendChild(span);
            this.valueEl.appendChild(wrap);
            this.clearBtn.style.display = 'none';
            this.applyCheckAllClear();
            return;
        }
        this.valueEl.classList.remove('is-placeholder');
        if (this.mode === 'single') {
            this.valueEl.appendChild(this.buildSelectedPreview(this.selectedItems[0]));
        } else {
            var tagsWrap = _make('div', { class: 'ozi-select-tags' }); var self = this;
            this.selectedItems.forEach(function (item) {
                var tag = _part(_make('span', { class: 'ozi-select-tag' }), self.root, 'tag');
                if (item.image) {
                    var img = _make('img', { class: 'ozi-select-tag-image', src: item.image, alt: item.label || '' });
                    img.style.width = self.imageWidth; img.style.height = self.imageHeight;
                    tag.appendChild(img);
                }
                var tagLabel = _make('span', { class: 'ozi-select-tag-label' });
                if (item.label && String(item.label).trim()) {
                    if (item.labelHtml) { tagLabel.innerHTML = String(item.label); } else { tagLabel.textContent = String(item.label); }
                } else {
                    tagLabel.textContent = String(item.value || '');
                }
                tag.appendChild(tagLabel);
                var removeBtn = _make('button', { type: 'button', class: 'ozi-select-tag-remove', 'data-value': item.value, 'aria-label': _t('select.removeItem', 'Remover {label}').split('{label}').join(String(item.label || item.value || '')) });
                removeBtn.innerHTML = '&times;';
                tag.appendChild(removeBtn);
                tagsWrap.appendChild(tag);
            });
            this.valueEl.appendChild(tagsWrap);
        }
        this.clearBtn.style.display = this.isDisabled() ? 'none' : '';
        this.applyCheckAllClear();
    };

    // check="all" (v6.6.0): o × vira "Marcar todos" e some com todas marcadas — inclusive com
    // nada marcado, quando é justamente o caso de mostrá-lo
    OziSelect.prototype.applyCheckAllClear = function () {
        if (!this.checkAll) return;
        var label = _t('select.selectAll', 'Marcar todos');
        this.clearBtn.setAttribute('aria-label', label);
        this.clearBtn.setAttribute('title', label);
        this.clearBtn.style.display = (!this.options.length || this.allSelected() || this.isDisabled()) ? 'none' : '';
    };

    // modo rótulo fixo (v6.5.0): o texto nunca some; sem chips; contador só com 1+ escolhidos
    OziSelect.prototype.renderMultipleLabel = function () {
        var total = this.selectedItems.length;
        this.valueEl.innerHTML = '';
        this.valueEl.classList.add('is-multiple-label');
        this.valueEl.classList.toggle('is-placeholder', total === 0);

        var wrap = _make('div', { class: 'ozi-select-value-content' });
        var label = _make('span', { class: 'ozi-select-value-label' });
        label.textContent = this.multipleLabel;
        wrap.appendChild(label);

        if (this.multipleCount && total > 0) {
            // com a caixinha (v6.6.0) e todas marcadas, o contador diz "Todos", não o número
            var todas = this.hasCheck && this.allSelected();
            var count = _make('span', {
                class: 'ozi-select-multiple-count',
                'aria-label': todas
                    ? _t('select.allSelected', 'Todos selecionados')
                    : _t('select.selectedCount', '{count} selecionado(s)').replace('{count}', total)
            });
            count.textContent = todas ? _t('select.allCount', 'Todos') : String(total);
            wrap.appendChild(count);
        }

        this.valueEl.appendChild(wrap);
        this.clearBtn.style.display = (total && !this.isDisabled()) ? '' : 'none';
    };

    OziSelect.prototype.buildSelectedPreview = function (item) {
        var content = _make('div', { class: 'ozi-select-value-content' });
        if (item.image) {
            var img = _make('img', { class: 'ozi-select-value-image', src: item.image, alt: item.label || '' });
            img.style.width = this.imageWidth; img.style.height = this.imageHeight;
            content.appendChild(img);
        } else {
            var ph = _make('div', { class: 'ozi-select-value-image is-no-image' });
            ph.style.width = this.imageWidth; ph.style.height = this.imageHeight;
            content.appendChild(ph);
        }
        var texts = _make('div', { class: 'ozi-select-value-texts' });
        var label = _make('div', { class: 'ozi-select-value-label' });
        if (item.label && String(item.label).trim()) {
            if (item.labelHtml) { label.innerHTML = String(item.label); } else { label.textContent = String(item.label); }
        } else {
            label.textContent = String(item.value || '');
        }
        texts.appendChild(label);
        if (item.subLabel && String(item.subLabel).trim()) {
            var sub = _make('div', { class: 'ozi-select-value-sublabel' });
            if (item.labelHtml) { sub.innerHTML = String(item.subLabel); } else { sub.textContent = String(item.subLabel); }
            texts.appendChild(sub);
        }
        content.appendChild(texts); return content;
    };

    /* ─── highlight / teclado ──────────────────────────────────────── */

    OziSelect.prototype.getVisibleOptions = function () {
        return Array.prototype.filter.call(this.list.querySelectorAll('.ozi-select-option'), _isVisible);
    };

    OziSelect.prototype.getHighlightedOption = function () {
        return this.list.querySelector('.ozi-select-option.is-highlighted');
    };

    OziSelect.prototype.getSelectedVisibleOption = function () {
        if (!this.selectedItems.length) return null;
        var self = this;
        var visible = this.getVisibleOptions();
        for (var i = 0; i < visible.length; i++) {
            var v = visible[i].getAttribute('data-value');
            if (self.selectedItems.some(function (item) { return String(item.value) === String(v); })) return visible[i];
        }
        return null;
    };

    OziSelect.prototype.highlightOption = function (opt) {
        Array.prototype.forEach.call(this.list.querySelectorAll('.ozi-select-option'), function (o) { o.classList.remove('is-highlighted'); });
        if (opt) { opt.classList.add('is-highlighted'); this.ensureOptionVisible(opt); }
        this.setActiveDescendant(opt && opt.id ? opt.id : null);
    };

    // v6.6.5: o leitor de tela anuncia a opção destacada pelas setas. Vai no combobox e no campo de
    // busca (é nele que o foco fica com a lista aberta); sem destaque, o atributo sai.
    OziSelect.prototype.setActiveDescendant = function (id) {
        [this.control, this.search].forEach(function (el) {
            if (!el) return;
            if (id) el.setAttribute('aria-activedescendant', id);
            else    el.removeAttribute('aria-activedescendant');
        });
    };

    OziSelect.prototype.nextOptionId = function () {
        this._optionSeq = (this._optionSeq || 0) + 1;
        return this.uid + '-opt-' + this._optionSeq;
    };

    OziSelect.prototype.highlightFirstVisible = function () { var v = this.getVisibleOptions(); this.highlightOption(v[0] || null); };
    OziSelect.prototype.highlightLastVisible  = function () { var v = this.getVisibleOptions(); this.highlightOption(v[v.length - 1] || null); };

    OziSelect.prototype.highlightNext = function () {
        var v = this.getVisibleOptions(); var c = this.getHighlightedOption();
        var i = c ? v.indexOf(c) : -1; var n = v[i + 1];
        if (n) this.highlightOption(n); else if (!c && v.length) this.highlightFirstVisible();
    };

    OziSelect.prototype.highlightPrev = function () {
        var v = this.getVisibleOptions(); var c = this.getHighlightedOption();
        var i = c ? v.indexOf(c) : v.length; var p = v[i - 1];
        if (p) this.highlightOption(p); else if (!c && v.length) this.highlightLastVisible();
    };

    OziSelect.prototype.ensureOptionVisible = function (opt) {
        if (!opt) return;
        var list = this.list;
        var oT = opt.offsetTop;
        var oB = oT + opt.offsetHeight;
        var lT = list.scrollTop;
        var lB = lT + list.clientHeight;
        if (oT < lT) list.scrollTop = oT;
        else if (oB > lB) list.scrollTop = oB - list.clientHeight;
    };

    OziSelect.prototype.syncHighlightAfterRender = function (preferLast) {
        var v = this.getVisibleOptions(); var s = this.getSelectedVisibleOption();
        if (!v.length) {
            Array.prototype.forEach.call(this.list.querySelectorAll('.ozi-select-option'), function (o) { o.classList.remove('is-highlighted'); });
            return;
        }
        if (s) this.highlightOption(s);
        else if (preferLast) this.highlightLastVisible();
        else this.highlightFirstVisible();
    };

    /* ─── validação ────────────────────────────────────────────────── */

    OziSelect.prototype.focusControl = function () { if (!this.isDisabled()) this.control.focus(); };

    // [3.x B13] `message`: o texto do servidor (data-ozi-error), no lugar do obrigatório
    OziSelect.prototype.markInvalid = function (focusControl, message) {
        // [FIX-A] fallback neutro OZI em vez de 'is-invalid' (BS5)
        var cls = _classMap('invalid', 'ozi-invalid');
        _classListOp(this.control, cls, 'add');
        this.control.setAttribute('aria-invalid', 'true');
        this.feedback.textContent = message || _requiredMessageOf(this.root);
        this.feedback.classList.add('is-visible');
        if (focusControl !== false) this.focusControl();
    };

    OziSelect.prototype.clearInvalid = function () {
        // [FIX-A] fallback neutro OZI em vez de 'is-invalid' (BS5)
        var cls = _classMap('invalid', 'ozi-invalid');
        _classListOp(this.control, cls, 'remove');
        this.control.setAttribute('aria-invalid', 'false');
        this.feedback.classList.remove('is-visible');
    };

    /**
     * [3.x B13] Mudança pela API (servidor, cascata): o obrigatório que ficou vazio não é acusado, porque ninguém
     * mexeu nele ainda; o erro aparece ao mexer ou ao enviar (autor, 27/12).
     */
    OziSelect.prototype._validateApi = function () {
        if (this.isRequired() && !this.isSelectionValid()) this.clearInvalid();
        else this.validate(false);
    };

    OziSelect.prototype.validate = function (focusControl) {
        if (this.control) this.control.setAttribute('aria-required', this.isRequired() ? 'true' : 'false');   // [3.x D13] lido na hora
        if (!this.isRequired()) { this.clearInvalid(); return true; }
        if (this.isSelectionValid()) { this.clearInvalid(); return true; }
        this.markInvalid(focusControl !== false); return false;
    };

    /* ─── emit — contrato v2, sem dual-dispatch ────────────────────── */
    // O formato antigo do jQuery (event, items) saiu na 3.x com a ponte da v1 (B2): os dados vêm em event.detail.

    OziSelect.prototype.emit = function (eventName, source, extra) {
        var detail = {
            component: 'ozi-select',
            name:      this.key,
            value:     this.getValue(),
            items:     this.getSelectedItems(),
            source:    source || 'user'
        };
        if (extra && typeof extra === 'object') Object.assign(detail, extra);
        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(this.root, eventName, detail);
        } else if (typeof CustomEvent === 'function') {
            this.root.dispatchEvent(new CustomEvent(eventName, { bubbles: true, detail: detail }));
        }
    };

    OziSelect.prototype.emitChange = function (source) { this.emit('ozi:change', source); };

    /* ─── API de leitura / escrita ─────────────────────────────────── */

    OziSelect.prototype.getSelectedItems = function () { return this.selectedItems.slice(); };
    OziSelect.prototype.getValue         = function () { if (this.mode === 'single') return this.selectedItems[0] ? this.selectedItems[0].value : null; return this.selectedItems.map(function (i) { return i.value; }); };

    OziSelect.prototype.setValue = function (value) {
        var self = this;
        if (this.mode === 'single') {
            var item = this.findOptionByValue(value);
            this.selectedItems = item ? [item] : [];
        } else {
            var values = Array.isArray(value) ? value : [value];
            this.selectedItems = values.map(function (v) { return self.findOptionByValue(v); }).filter(Boolean);
        }
        this._warnMissing([].concat(value));
        this.syncHiddenInputs(); this.updateUI();
        this.renderOptions(this.search ? (this.search.value || '') : '');
        this._validateApi(); this.emitChange('api');
    };

    /**
     * [3.x B13, camada 2] Valor que não está nas opções: o campo fica vazio e o envio também. Avisa em desenvolvimento,
     * um instante depois (a lista pode chegar na sequência). `values` vazio cancela o aviso pendente.
     */
    OziSelect.prototype._warnMissing = function (values) {
        var self = this;
        clearTimeout(this._missingTimer);
        values = (values || []).filter(function (v) { return v != null && String(v).trim() !== ''; });
        if (!values.length) return;
        this._missingTimer = setTimeout(function () {
            var gone = values.filter(function (v) { return !self.options.some(function (o) { return o && String(o.value) === String(v); }); }).join(', ');
            if (!gone) return;
            _devWarn('missing:' + self.key + ':' + gone, {
                'pt-BR': self.key + ': o valor ' + gone + ' não está nas opções: o campo fica sem escolha e é enviado vazio. Passe o registro atual em :options (ou no <script data-ozi-select-options>).',
                en:      self.key + ': value ' + gone + ' is not in the options: nothing is selected and the field is sent empty. Pass the current record in :options (or in <script data-ozi-select-options>).',
                es:      self.key + ': el valor ' + gone + ' no está en las opciones: el campo queda sin elección y se envía vacío. Pase el registro actual en :options (o en <script data-ozi-select-options>).'
            });
        }, 300);
    };

    OziSelect.prototype.setDisabled = function (state) {
        this.isDisabledConfig = !!state;
        if (this.isDisabledConfig) { this.root.setAttribute('data-ozi-select-disabled', 'disabled'); }
        else                       { this.root.removeAttribute('data-ozi-select-disabled'); }
        this.applyStateStyles(); this.syncHiddenInputs(); this.updateUI();
        // [3.x B13] habilitar não acusa o obrigatório vazio antes de a pessoa mexer (cascata: a cidade abre limpa)
        if (this.isDisabledConfig || this.control.getAttribute('aria-invalid') === 'true') this.validate(false);
    };

    // [3.x B26] a API escreve o atributo comum (fonte única); o nome antigo sai junto, para não contradizer
    OziSelect.prototype.setRequired = function (state) {
        this.root.removeAttribute('data-ozi-select-required');
        if (state) this.root.setAttribute('data-ozi-required', '');
        else       this.root.removeAttribute('data-ozi-required');
        this.validate(false);
    };

    /* ─── busca remota (3.x: pelo ozi-suggest, #48 S17) ─────────────── */
    // Um fetch só na biblioteca: o suggest busca pelo ozi-load (CSRF só na mesma origem, timeout, X-OZI-Load,
    // `actions` da resposta, ozi:load-* saindo da raiz do select). O select cuida só da tela: lista, rolagem
    // (S6, `more()`), carregando. Cache por termo no suggest (S16), esvaziado no setOptions.

    /** Buscador do suggest, criado na 1ª busca (o suggest é dependência: carrega antes). */
    OziSelect.prototype.searcher = function () {
        if (this._searcher) return this._searcher;
        var sg = window.OZI && window.OZI.modules && window.OZI.modules.suggest;
        if (!sg || typeof sg.createRemoteSearcher !== 'function') {
            _devWarn('no-suggest', {
                'pt-BR': 'busca remota sem o ozi-suggest carregado: a busca não roda (o select depende dele).',
                en:      'remote search without ozi-suggest loaded: the search does not run (the select depends on it).',
                es:      'búsqueda remota sin ozi-suggest cargado: la búsqueda no se ejecuta (el select depende de él).'
            });
            return null;
        }
        var self = this;
        this._searcher = sg.createRemoteSearcher({
            url:       this.loadUrl,
            method:    this.loadMethod,
            param:     this.loadParam,
            pageParam: this.loadPageParam,
            min:       this.loadMin,
            delay:     this.loadDelay,
            cache:     this.loadCache,
            trigger:   this.root,
            fields:    function () { return self.extraFields(); }
        });
        this._searcher.onLoadingChange(function (state) { self.setRemoteLoading(state); });
        return this._searcher;
    };

    /**
     * Campos extras da busca (`data-ozi-select-load-item-name`, autor 10/12): `chave:valor` fixo, ou o `name` de um
     * campo do form (o valor dele agora; outro select também serve, pelos campos ocultos dele). Lido a cada busca.
     */
    OziSelect.prototype.extraFields = function () {
        var out = {}, self = this;
        this.parseListString(this.loadItemName).forEach(function (entry) {
            var i = entry.indexOf(':');
            if (i > 0) { out[entry.slice(0, i).trim()] = entry.slice(i + 1).trim(); return; }
            var v = self.fieldValue(entry);
            if (v !== null) out[entry] = v;
        });
        return out;
    };

    /** Valor atual de um campo pelo `name` (no form do select, senão na página); lista para `name[]` e múltiplos. */
    OziSelect.prototype.fieldValue = function (name) {
        var scope = this.form || document;
        var sel = function (n) { return scope.querySelectorAll('[name="' + String(n).replace(/"/g, '\\"') + '"]'); };
        var els = Array.prototype.slice.call(sel(name));
        var list = !els.length;
        if (list) els = Array.prototype.slice.call(sel(name + '[]'));
        if (!els.length) return null;
        var vals = [];
        els.forEach(function (el) {
            if (el.disabled) return;
            var t = (el.type || '').toLowerCase();
            if ((t === 'checkbox' || t === 'radio') && !el.checked) return;
            if (el.tagName === 'SELECT' && el.multiple) {
                Array.prototype.forEach.call(el.selectedOptions, function (o) { vals.push(o.value); });
                list = true;
                return;
            }
            vals.push(el.value);
        });
        if (list || vals.length > 1) return vals;
        return vals.length ? vals[0] : '';
    };

    OziSelect.prototype.abortRemoteRequest = function () {
        if (this._searcher) this._searcher.abort();
        this.loadingMore = false;
        this.setMoreIndicator(false);
    };

    /**
     * Resultado remoto (ou volta à lista inicial): o item escolhido que não veio fica escolhido (a busca não
     * mexe na seleção). Só o setOptions limpa o que saiu (S3, applyNewList).
     */
    OziSelect.prototype.reconcileSelectedItems = function () {
        var self = this; var next = [];
        this.selectedItems.forEach(function (old) { var fresh = self.findOptionInList(self.options, old.value); next.push(fresh ? fresh : old); });
        var unique = []; var seen = {};
        next.forEach(function (item) { var k = String(item.value); if (seen[k]) return; seen[k] = true; unique.push(item); });
        this.selectedItems = unique;
        this.applySelectedDefaultsFromOptions();
    };

    /**
     * [3.x S3/B7] Lista nova (setOptions, cascata): o item que continua fica escolhido, com o objeto novo; o que
     * saiu é tirado da seleção. Mudou o valor → ozi:change com source 'api' (autor 10/12). O cache da busca esvazia.
     */
    OziSelect.prototype.applyNewList = function (options) {
        var before = JSON.stringify(this.getValue());
        this.abortRemoteRequest();
        if (this._searcher) this._searcher.clear();
        this.remoteResultFor = null;
        this.remoteHasMore   = false;
        this.options        = this.normalizeOptions(Array.isArray(options) ? options : []);
        this.initialOptions = this.cloneOptions(this.options);
        this.writeOptionsScript(this.options);
        var self = this, kept = [];
        this.selectedItems.forEach(function (old) {
            var fresh = self.findOptionInList(self.options, old.value);
            if (fresh && kept.indexOf(fresh) === -1) kept.push(fresh);
        });
        this.selectedItems = kept;
        this.applySelectedDefaultsFromOptions();
        this.syncHiddenInputs(); this.updateUI(); this.renderOptions(this.search ? (this.search.value || '') : '');
        if (JSON.stringify(this.getValue()) !== before) { this._validateApi(); this.emitChange('api'); }
    };

    OziSelect.prototype.resetRemoteOptionsToInitial = function () {
        this.remoteResultFor = null;
        this.remoteHasMore   = false;
        this.options = this.cloneOptions(this.initialOptions);
        this.writeOptionsScript(this.options); this.reconcileSelectedItems(); this.updateUI();
        this.renderOptions(this.lastSearchQuery || ''); this.syncHighlightAfterRender(false);
    };

    OziSelect.prototype.applyRemoteOptions = function (options, query) {
        this.options = this.cloneOptions(this.normalizeOptions(options));
        // [3.x] o servidor manda (autor 10/12): o resultado deste termo aparece como veio, sem o filtro de texto
        this.remoteResultFor = String(query || '').trim();
        this.writeOptionsScript(this.options); this.reconcileSelectedItems(); this.updateUI();
        this.renderOptions(query || ''); this.syncHighlightAfterRender(false);
    };

    OziSelect.prototype.setRemoteLoading = function (state) {
        this.ui.classList.toggle('is-loading', !!state);
        if (this.list) this.list.setAttribute('aria-busy', state ? 'true' : 'false');   // [3.x D13]
    };

    OziSelect.prototype.handleSearchInput = function (query) {
        var self = this; var text = String(query || '').trim();
        this.lastSearchQuery = text;
        this.renderOptions(text); this.syncHighlightAfterRender(false);
        if (!this.isRemoteSearchEnabled()) return;
        if (!text.length || text.length < this.loadMin) { this.abortRemoteRequest(); this.resetRemoteOptionsToInitial(); return; }
        var sr = this.searcher();
        if (!sr) return;
        this.loadingMore = false;
        this.setMoreIndicator(false);
        this._log('select:search', { query: text, method: this.loadMethod });
        sr.fetch(text).then(function (res) {
            if (!res || !self.ui) return;                                 // substituída por outra busca, ou desmontado
            if (res.error) { self._log('select:search-error', { query: text, error: String(res.error) }); return; }
            self.remoteHasMore = !!res.hasMore;
            var live = self.search ? (self.search.value || '') : text;
            self.applyRemoteOptions(res.options, live);
            self._log('select:search-done', { query: text, options: res.options.length, hasMore: !!res.hasMore });
            self.fillIfShort();
        });
    };

    /* ─── rolagem: página seguinte (S6) ─────────────────────────────── */

    /** Perto do fim da lista (ou lista sem barra de rolagem) e com mais páginas: pede a próxima. */
    OziSelect.prototype.onListScroll = function () {
        if (!this.remoteHasMore || this.loadingMore || !this.remoteResultFor) return;
        var l = this.list;
        if (l.scrollTop + l.clientHeight >= l.scrollHeight - 24) this.loadMore();
    };

    /** A página chegou e a lista ainda não rola: sem rolagem não haveria como pedir a próxima. */
    OziSelect.prototype.fillIfShort = function () {
        if (!this.isOpen || !this.remoteHasMore || this.loadingMore) return;
        if (this.list.scrollHeight <= this.list.clientHeight) this.loadMore();
    };

    OziSelect.prototype.setMoreIndicator = function (on) {
        if (!this.list) return;
        var old = this.list.querySelector('.ozi-select-more');
        if (old) old.remove();
        if (!on) return;
        var el = _make('div', { class: 'ozi-select-more', role: 'status' });
        el.textContent = _t('select.loadingMore', 'Carregando mais...');
        this.list.appendChild(el);
    };

    OziSelect.prototype.loadMore = function () {
        var self = this, sr = this._searcher, query = this.remoteResultFor;
        if (!sr || this.loadingMore) return;
        this.loadingMore = true;
        this.setMoreIndicator(true);
        this._log('select:more', { query: query });
        sr.more().then(function (res) {
            self.loadingMore = false;
            self.setMoreIndicator(false);
            if (!res || !self.ui || self.remoteResultFor !== query) return;   // outro termo assumiu
            if (res.error) { self._log('select:more-error', { query: query, error: String(res.error) }); return; }
            var seen = {};
            self.options.forEach(function (o) { seen[String(o.value)] = true; });
            var add = self.cloneOptions(self.normalizeOptions(res.options)).filter(function (o) {
                if (!o || seen[String(o.value)]) return false;
                seen[String(o.value)] = true;
                return true;
            });
            self.remoteHasMore = !!res.hasMore;
            var top = self.list.scrollTop;
            self.options = self.options.concat(add);
            self.writeOptionsScript(self.options);
            self.renderOptions(self.search ? (self.search.value || '') : '');
            self.list.scrollTop = top;
            self._log('select:more-done', { query: query, options: add.length, hasMore: self.remoteHasMore });
            self.fillIfShort();
        });
    };

    /* ─── destroy / reload ─────────────────────────────────────────── */

    OziSelect.prototype.destroy = function () {
        this._log('select:destroy', { key: this.key }, true);
        this.abortRemoteRequest();
        clearTimeout(this._missingTimer);
        if (this._pop) this._pop.destroy();   // [3.x S7/S8] para de acompanhar e solta o `toggle`
        if (this._label && this._onLabelClick) this._label.removeEventListener('click', this._onLabelClick);
        // capture faz parte da identidade do listener: sem o `true` o remove não casa (v6.5.2)
        if (this._onDocumentClick) document.removeEventListener('click', this._onDocumentClick, true);
        if (this.form) {
            if (this._onFormSubmit) this.form.removeEventListener('submit', this._onFormSubmit);
            if (this._onFormReset)  this.form.removeEventListener('reset',  this._onFormReset);
        }
        // rodapé slot (v6.2.0): devolve o conteúdo ao <template> antes de limpar o root,
        // p/ reload() reencontrar (no re-render do Livewire o template já vem recriado).
        if (this.footerSlot && this.footer && !this._footerCopy) {
            while (this.footer.firstChild) this.footerSlot.content.appendChild(this.footer.firstChild);
            if (this.footerSlot.__oziSelectFooterOwner === this) delete this.footerSlot.__oziSelectFooterOwner;
        }
        if (this.ui)              this.ui.remove();
        if (this.feedback)        this.feedback.remove();
        if (this.hiddenContainer) this.hiddenContainer.remove();
        delete this.root.__oziSelectInitialized;
        this.root.classList.remove('ozi-select-root');
        this.root.innerHTML = '';
        var reg = _reg();
        if (reg) reg.remove(this.root, this);
    };

    OziSelect.prototype.reload = function () {
        var root = this.root;
        this.destroy();
        var fresh = new OziSelect(root);
        _reg().set(root, fresh);
        _control(root);
        return fresh;
    };

    /* ─── API pública ──────────────────────────────────────────────── */

    var selectAPI = {

        init: function (scope) {
            var targets;

            if (!scope) {
                targets = Array.prototype.slice.call(document.querySelectorAll('[data-ozi-select]'));
            } else {
                var root = (typeof scope === 'string') ? document.querySelector(scope)
                         : (scope.querySelectorAll ? scope : null);
                if (!root) return this;
                targets = root.matches && root.matches('[data-ozi-select]') ? [root] : [];
                targets = targets.concat(Array.prototype.slice.call(root.querySelectorAll('[data-ozi-select]')));
            }

            // [3.x B9] instância por elemento: a chave pode repetir na página (todos montam)
            var reg = _reg();
            if (!reg) return this;
            // quem saiu do DOM sem destroy (re-render, wire:navigate) é destruído antes
            reg.sweep(function (inst) { inst.destroy(); });

            targets.forEach(function (el) {
                var key = reg.keyOf(el);
                if (!key) return;
                if (reg.of(el) && el.__oziSelectInitialized) return;

                try {
                    reg.set(el, new OziSelect(el));
                    _control(el);
                    reg.warnSameForm(el);   // mesma chave no mesmo <form>: monta, mas avisa
                } catch (e) {
                    _devWarn('init:' + key, {
                        'pt-BR': 'o select "' + key + '" não iniciou: ' + e.message,
                        en:      'select "' + key + '" did not start: ' + e.message,
                        es:      'el select "' + key + '" no se inició: ' + e.message
                    });
                }
            });

            return this;
        },

        // [3.x] o MutationObserver próprio saiu: o OZI.hooks.afterRender faz o re-init (com replay, #44 T-a)
        observe: function () {
            _devWarn('observe', {
                'pt-BR': 'OZI.components.select.observe() saiu na 3.0 e não faz nada: o OZI.hooks.afterRender já monta o conteúdo novo.',
                en:      'OZI.components.select.observe() was removed in 3.0 and does nothing: OZI.hooks.afterRender already mounts new content.',
                es:      'OZI.components.select.observe() se eliminó en la 3.0 y no hace nada: OZI.hooks.afterRender ya monta el contenido nuevo.'
            });
            return this;
        },

        // [3.x B9] elemento → a dele; 'chave' → a 1ª da página; senão seletor CSS
        get: function (s) { var reg = _reg(); return reg ? reg.get(s) : null; },

        /* [6.7.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura, dado serializável */
        inspect: function (el) {
            // [3.x B9] a instância é a do próprio elemento (chave repetida no mesmo form: a parte genérica aponta)
            var reg = _reg(), i = reg ? reg.of(el) : null;
            if (!i) return { mounted: false, problems: [] };
            var items = i.getSelectedItems();
            // origem da dimensão das imagens quando não há atributo (D9: o gancho confirma o pluginConf).
            // [3.x] a origem vem da configuração resolvida (pluginConf.select['image-dimension'] ou o nome da 2.x)
            var config = null, dimFrom = i.configOrigin && i.configOrigin['image-dimension'];
            if (dimFrom && dimFrom !== 'attribute') {
                config = { 'image-dimension': { value: i.imageDimension, from: dimFrom } };
                if (dimFrom === 'pluginConf') config['image-dimension'].path = i.configPath['image-dimension'] || 'select.image-dimension';
            }
            return {
                mounted: true,
                config:  config || undefined,
                state: {
                    mode:     i.mode,
                    value:    i.getValue(),
                    labels:   items.map(function (it) { return it && it.label != null ? String(it.label) : null; }),
                    open:     !!i.isOpen,
                    options:  (i.options || []).length,
                    disabled: !!i.isDisabledConfig,
                    required: i.isRequired()
                }
            };
        },

        getAll:  function (key) { var reg = _reg(); return reg ? reg.getAll(key) : []; },
        destroy: function (s) { var i = this.get(s); if (i) i.destroy(); },
        reload:  function (s) { var i = this.get(s); return i ? i.reload() : null; },
        value:   function (s, v) { var i = this.get(s); if (!i) return null; if (v === undefined) return i.getValue(); i.setValue(v); return i.getValue(); },
        items:   function (s) { var i = this.get(s); return i ? i.getSelectedItems() : []; },
        clear:   function (s) { var i = this.get(s); if (i) i.clearSelection(); },
        open:    function (s) { var i = this.get(s); if (i) i.open(false); },
        close:   function (s) { var i = this.get(s); if (i) i.close(); },
        disable: function (s) { var i = this.get(s); if (i) i.setDisabled(true); },
        enable:  function (s) { var i = this.get(s); if (i) i.setDisabled(false); },
        required: function (s, state) { var i = this.get(s); if (!i) return; if (state === undefined) return i.isRequired(); i.setRequired(!!state); },
        // [3.x S3/S16] o que saiu da lista sai da seleção (ozi:change 'api' se mudou); o cache da busca esvazia
        setOptions: function (s, options) {
            var i = this.get(s); if (!i) return;
            i.applyNewList(options);
        }
    };

    /* ─── adapter de validação ─────────────────────────────────────── */

    // [3.x B26] `isRequired` (o validate pergunta ao adapter) e `selector` (a raiz entra na coleta do gate sem
    // precisar do data-ozi-required copiado). O adapter recebe sempre o Element (sem `nativeElement`).
    function _registerAdapter() {
        var validate = window.OZI && window.OZI.modules && window.OZI.modules.validate;
        if (!validate || typeof validate.registerAdapter !== 'function') return;
        validate.registerAdapter({
            name:       'ozi-select',
            selector:   '[data-ozi-select]',
            match:      function (el) { return el.hasAttribute('data-ozi-select'); },
            isRequired: function (el) { var inst = selectAPI.get(el); return inst ? inst.isRequired() : _requiredOf(el); },
            isValid:    function (el) { var inst = selectAPI.get(el); return inst ? inst.validate(false) : true; },
            getValue:   function (el) { var inst = selectAPI.get(el); return inst ? inst.getValue() : null; },
            setState:   function (el, state, message) { var inst = selectAPI.get(el); if (!inst) return; if (state === 'invalid') inst.markInvalid(false, message); else inst.clearInvalid(); }
        });
    }

    /* ─── boot seguro ──────────────────────────────────────────────── */

    function _boot() {
        selectAPI.init();
        _registerAdapter();

        var OZI = window.OZI;

        if (OZI) {
            if (!OZI.components) OZI.components = {};
            OZI.components.select = selectAPI;
        }

        // re-init do conteúdo novo (Livewire, ozi-load): o OZI.hooks, com replay no core (#44 T-a).
        // [3.x] sem MutationObserver próprio (R5)
        if (OZI && OZI.hooks && OZI.hooks.afterRender && typeof OZI.hooks.afterRender.register === 'function') {
            OZI.hooks.afterRender.register('component:select', function (root) {
                selectAPI.init(root);
            });
        }
    }

    // [3.x] atribuído já no carregamento (a ficha ozi-select.plugin.js e o OZI.inspect não caem mais no
    // window.OziSelect); o _boot repete por segurança
    if (window.OZI && window.OZI.components) window.OZI.components.select = selectAPI;

    // [3.x B37] apelido com aviso (uma vez, só em desenvolvimento); sai na 4.0
    (function () {
        var h = _helpers();
        var get = function () { return selectAPI; };
        if (h && typeof h._aliasProp === 'function') {
            h._aliasProp(window, 'OziSelect', 'window.OziSelect', 'OZI.components.select', get, 'select');
        } else if (!Object.prototype.hasOwnProperty.call(window, 'OziSelect')) {
            Object.defineProperty(window, 'OziSelect', { get: get, enumerable: false, configurable: true });
        }
    })();

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _boot);
    } else {
        _boot();
    }

})();
