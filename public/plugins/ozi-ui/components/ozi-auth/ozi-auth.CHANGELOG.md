# ozi-auth.js — CHANGELOG

A partir da 3.x o plugin não tem número próprio: a versão é a do pacote (tag, #56/#57). O histórico da linha 2.x
(até a 4.2.0) fica no cabeçalho do `ozi-auth.js` e na documentação da 2.x.

---

## [3.x] — 2026-12-28 · envio barrado leva ao campo

- Form sem `data-ozi-auth-submit`: o envio com regra faltando era barrado sem nada mudar na tela. Agora o foco vai ao 1º campo
  com problema, na ordem do form; na senha, as regras abrem. Se outro já impediu o envio (Livewire, ozi-validate, o app), o
  foco não é mexido.
- Os eventos ganharam descrição no manifesto.
- Aceite `aceite-auth-envio-barrado.html`.

## [3.x] — 2026-12-12 · porte, camada 4: demo e bancadas; porte concluído (#51; autor 11/12)

- **Livewire sem `wire:ignore` (autor):** depois de cada resposta, o morph deixava o form como o servidor mandou, sem
  nada do que o auth monta (botões, lista, dropdowns, medidor, avisos, ARIA), com o campo sem foco e o **botão de
  envio liberado**. Vinha da 2.x (as bancadas usavam `wire:ignore`). Agora o auth percebe, no `OZI.hooks.afterRender`
  do commit, que o form perdeu as peças e **remonta em silêncio**: sem `ozi:init`/`ozi:destroy` e sem
  `ready`/`broken` repetidos, com o foco e o cursor de volta ao campo, o mostrar/ocultar mantido e o botão travado de
  novo. Vale com `wire:model` deferido e `.live`, com `@error` e `reset()`, e para campo que o servidor (ou o app, com
  `init(form)`) acrescenta.
- **Sem campo de e-mail, sem regra de e-mail (autor):** um form sem `data-ozi-auth-mail` (troca de senha, redefinição
  por link) nunca liberava. Agora a regra não aparece e não barra, como o usuário desde a 4.1.2. Com o campo, segue
  obrigatória e não desliga. No motor: `run()` sem `mail` = sem regra; `mail: ''` segue barrando.
- **API com texto:** `init`/`destroy`/`evaluate`/`generate` aceitam o `id` (senão seletor CSS), como o audio (B9). Um
  escopo que não existe **não faz nada**: antes, `destroy('x')` desligava todos os forms da página.
- **CSS:** campo com dropdown e botões fora do Bootstrap: o campo ficava na largura natural e os botões soltos na ponta
  do grupo. Saíram do tema `default` as regras `.ozi-auth-rules`, `.ozi-auth-rule(--*)` e `.ozi-auth-dropdown`, que o
  plugin nunca usou.
- **Demo do `-hard` refeita** (Exemplos com 8 cenários, Informações pelo manifesto, changeLog do plugin, tema escuro no
  menu) e `tools/demo-auth.mjs` com prints claro/escuro para conferência a olho. Bancadas `/tools/auth` (`-bs`, `-tw`)
  sem `wire:ignore`: cadastro deferido com erro do servidor e `reset()`, `.live`, perfil `-optional`, campo que o
  servidor acrescenta, `wire:navigate`; `tools/anel2-auth.mjs`.
- Aceite `aceite-auth-interface.html` +5 (6b–6f: grupo com dropdown, API com texto, sem e-mail, campo novo por JS,
  morph simulado).

## [3.x] — 2026-12-11 · porte, camada 3: interface e acessibilidade (#51 AT-h, AT-i; autor 11/12)

- **Mostrar/ocultar sempre (quebra):** todo campo de senha ganha o botão, mesmo sem `data-ozi-auth-class`;
  `data-ozi-auth-toggle="false"` desliga. O botão entra no Tab (sai o `tabindex="-1"`), tem `aria-controls` (o campo
  ganha um id se não tiver) e o rótulo alterna "Mostrar senha"/"Ocultar senha". No clique de mouse o foco volta ao campo;
  no teclado fica no botão. Sem classes de ícone, SVG `eye`/`eye-off`; com uma classe só, ela vale para os dois estados.
- **Gerar só com ícone (quebra):** o botão de gerar é o SVG `dice-multiple` com `aria-label`/`title` "Gerar senha".
- **Ícones SVG do plugin** em `svg/` (`eye`, `eye-off`, `dice-multiple`, do MDI) e `svg/icons.json` pelo
  `build-icons.mjs`; `OZI.helpers.icon` com `plugin: 'auth'`. Todo ícone tem `aria-hidden`.
- **AT-h, Caps Lock:** com o foco na senha ou na confirmação e o Caps Lock ligado, aviso "Caps Lock ativado" abaixo do
  campo (`.ozi-auth-caps`, `aria-live="polite"`); some ao sair do campo.
- **AT-i, ARIA:** os campos ganham `aria-describedby` para a lista/dropdown, o resumo, o medidor e o aviso de Caps Lock.
  Cada item diz o estado a leitores de tela ("(cumprida)", "(não cumprida)", "(não exigida)"). Uma região oculta
  (`aria-live="polite"`, `aria-atomic`) fala o resumo curto ("Faltam 3 regras", "Todas as regras cumpridas" e o nível,
  se houver medidor) 1 s depois da última tecla; o init e a API não falam. A barra do medidor é `aria-hidden`.
- **Contador do dropdown:** classe `ozi-auth-count` junto de `ozi-badge-count`; a `ozi-badge-count` sai na 4.0.
- **CSS:** medidas em `calc(N * var(--ozi-rem, 1rem))`; foco visível no botão; `prefers-reduced-motion` desliga as
  transições. **11 partes públicas** no manifesto (`input-group`, `toggle`, `generate`, `caps`, `meter`, `list`,
  `item`, `summary`, `dropdown`, `dropdown-item`, `count`).
- O `destroy` devolve os atributos ARIA que o plugin pôs (o id gerado fica) e apaga o aviso de Caps Lock.
- Chaves novas: `auth.capsLock`, `auth.ruleMet/Unmet/Kept`, `auth.srMissing/MissingOne/AllMet/Kept`,
  `auth.srWeak/Medium/Strong` (pt-BR/en/es).
- Aceite `aceite-auth-interface.html` (28 verificações; negativa com o código da camada 2 e 11 negativas finas).

## [3.x] — 2026-12-11 · porte, camada 2: comportamento (#51 AT-b, AT-d, AT-g, AT-e, AT-f; autor 11/12)

- **AT-b, regra de usuário visível:** com o campo `data-ozi-auth-user`, "Usuário: mínimo N caracteres" é o 1º item da
  lista e, no modo dropdown, o campo usuário ganha o dropdown dele. O campo ganha valid/invalid como o e-mail.
- **AT-d (quebra):** `ozi:auth-ready` só na virada inválido → válido (e uma vez no init, se o form já nasce válido),
  não mais a cada tecla. `ozi:auth-broken` também na virada válido → inválido; `detail.submit` diferencia (`false` na
  virada, `true` no envio barrado, como antes).
- **AT-g, `data-ozi-auth-optional`** no campo senha (modo perfil): senha e confirmação vazias = manter a atual; as regras
  delas não barram, os itens ficam neutros (`--neutral`) e o resumo diz `auth.summaryKept`; `result.passKept`.
- **AT-e, `data-ozi-auth-generate[="N"]`** no campo senha: botão "Gerar senha" (`crypto.getRandomValues`, tamanho N ou
  16 dentro de min/max, cumpre as regras, sem os parecidos l/I/O/0/1); preenche senha e confirmação, mostra as duas,
  `input`/`change` nativos e `ozi:auth-generate` (`detail.length`; a senha nunca vai no evento). Campos sem
  `autocomplete` recebem `new-password`. API `generate(form)` (devolve `true`/`false`) e
  `OZI.modules.passwordRules.generate(params)`.
- **AT-f, medidor:** `result.strength` (`null` | `'weak'` | `'medium'` | `'strong'`; forte = todas as regras e tamanho
  ≥ mínimo + 4), sempre no `ozi:auth-change`; a barra só com `data-ozi-auth-meter`. Sem dicionário. O `OZI.inspect` mostra
  `generate`/`meter`/`optional` e não mostra o nível (diria algo do tamanho da senha).
- Chaves novas: `auth.summaryKept`, `auth.generate`, `auth.strengthWeak/Medium/Strong` (pt-BR/en/es).
- Aceite `aceite-auth-comportamento.html` (36 verificações; negativa com o código da camada 1 e 7 negativas finas).

## [3.x] — 2026-12-11 · porte, camada 1: estrutura, nomes e motor único (#51 AT-a, AT-c; #41; #40 B37; autor 11/12)

- **Manifesto formato 2** embutido no JS (fatia de execução): `api` (init, evaluate, destroy, inspect), `value: null`
  (o auth não tem valor de formulário: os campos são inputs nativos), eventos com tipos.
- **Configuração pelo core:** atributo no campo → `oziConf({ components: { auth: { 'pass-min': …, 'pass-max': …,
  'user-min': … } } })` → padrão do manifesto (**12 / 64 / 4**, autor: o que já valia com o `ozi-conf`). Sai o bloco
  `pluginConf.auth` do `ozi-conf` do core. `pluginConf.auth.passMin/passMax/userCaracter` avisam e valem.
- **`data-ozi-auth-user-min`** no lugar de `data-ozi-auth-user-caracter` (autor): o antigo avisa e vale; sai na 4.0.
- **AT-c, um motor só:** sai o motor embutido (`_oziAuth`); as regras são as do `ozi-password-rules`
  (`OZI.modules.passwordRules`, em `deps`). Diferença visível: com a senha vazia, "Sem espaços" não aparece como
  cumprida (igual ao módulo). O módulo lê os padrões do manifesto do auth, aceita `userMin` (`userCaracter` avisa) e
  devolve `userMin` no resultado (sai `userCaracter`).
- **AT-a:** sai a ficha `integrations/plugins/ozi-auth.plugin.js` (chamava `auth.get()`, que não existe). A chave
  `auth-plugin` do `@oziScripts` avisa (OZI-W002, removida na 3.0); o grupo `livewire` traz o `auth`.
- **Nomes globais da 2.x com aviso (B37), saem na 4.0:** `window.OziAuth`, `window.oziAuth` (agora apelido de
  `OZI.modules.passwordRules.run`), `window.oziAuthInit`, `window.oziAuthInitFetched`, `window.OziPasswordRules`,
  `window.oziPasswordRules`.
- **Avisos pelo core (D8):** `mail` ou regra desconhecida em `data-ozi-auth-disable` avisam uma vez, só em
  desenvolvimento (eram `console.warn` soltos). Sem o `ozi-password-rules` carregado, um aviso e o form não é barrado.
- `evaluate()` devolve o resultado das regras.
- Aceite `aceite-auth-estrutura.html` (19 verificações; 9 provas negativas).
