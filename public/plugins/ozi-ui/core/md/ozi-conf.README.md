# ozi-conf.js

**Versão:** a do pacote (3.x)  
**Camada:** `core/`  
**Dependências:** nenhuma  
**Consumido por:** `ozi.js` e `core/ozi-assets-boot.js` (o do `@oziScripts`)

---

## Descrição

Configuração global do OZI-UI: tema, idioma, quais plugins carregar e o padrão de cada um.

O dev usa só o `oziConf({...})`, sempre depois do `ozi.js` (ou do `@oziScripts`).
O `window.OziConf` é o contrato interno entre os arquivos do core.

---

## Uso

```js
oziConf({
    lang:      'app',
    theme:     'bootstrap5',
    themeMode: 'app',

    // quais plugins carregar (só com o ozi.js; no Laravel a lista é a do @oziScripts)
    plugins: ['select', 'editor', 'auth', 'load'],

    // o padrão de cada plugin, pelo tipo dele
    components: {
        select: { 'image-dimension': '32px' },
        editor: { uicolor: 'var(--bs-primary)' },
        auth:   { 'pass-min': 10 }
    },
    modules: {
        load:   { timeout: 15000, progressBarGlobalClass: 'progress-bar-striped' },
        notify: { position: 'bottom-end', duration: 4000 }
    }
});
```

> `plugins` é a **lista do que carregar**. A configuração de cada plugin vai em `components`, `modules`,
> `behaviors` ou `integrations`. Um objeto em `plugins` não carrega nenhum plugin; em
> desenvolvimento, o console avisa e mostra a forma certa.

---

## Opções globais

| Opção | Tipo | Default | Descrição |
|---|---|---|---|
| `lang` | string | `'app'` | Idioma: `'app'` segue o app (ver abaixo), ou `'en'`, `'pt-BR'`, `'es'` |
| `fallbackLang` | string | `'en'` | Idioma usado quando falta uma tradução |
| `theme` | string | `'default'` | `'default'`, `'bootstrap5'`, `'tailwind'` ou `'custom'` |
| `themeMode` | string | `'app'` | Modo de cor (ver abaixo) |
| `plugins` | string ou array | `'all'` | Plugins a carregar; as dependências vêm junto. Só com o `ozi.js` |
| `satellites` | array | nenhum | Endereço do `ozi-satellite.js` de cada pacote à parte. Só com o `ozi.js`, antes do boot |
| `warnUnknown` | boolean | `null` | Aviso de atributo `data-ozi-*` desconhecido. `null` = só em desenvolvimento |
| `classMap` | object | o do tema | Troca pontual de classes (ver abaixo) |

### `themeMode`

| Valor | Comportamento |
|---|---|
| `'auto'` | (padrão da 2.x) Não toca no `<html>`: os componentes seguem o tema do **sistema operacional** |
| `'light'` / `'dark'` | Força o tema (escreve `data-ozi-theme` no `<html>`) |
| `'app'` | **Padrão.** Segue o tema **do app**: `data-bs-theme` (Bootstrap) → brilho do fundo que aparece, na cor ou no degradê (a caixa que cobre a tela, o `<body>` ou o `<html>`) → sem cor para ler, a classe `dark` no `<html>` (Tailwind). Reavalia quando o app troca de tema. Com uma imagem de fundo, declare `'light'` ou `'dark'` |

Também dá para declarar no markup, sem JS: `<html data-ozi-theme-mode="app">`. Um
`oziConf({ themeMode })` vence o atributo. API: `OZI.theme.setMode()`, `.mode()`, `.current()`,
`.refresh()`.

Sem `themeMode`, um `data-ozi-theme="dark"` que o app escreve no `<html>` vence a leitura da página.

### `core`

| Opção | Tipo | Default | Descrição |
|---|---|---|---|
| `urlBase` | string | o endereço do `ozi.js` | Caminho base dos arquivos; normalmente não precisa informar |
| `log` | boolean | `false` | Mostra no console cada passo do carregamento |
| `failFast` | boolean | `false` | Repassa o erro do boot em vez de só registrá-lo no console |

---

## Padrão de cada plugin

A chave é o nome do atributo sem o prefixo: `data-ozi-auth-pass-min` vira `auth: { 'pass-min': 10 }`.
O atributo no elemento vence o `oziConf`, que vence o padrão do plugin.

Os padrões de cada atributo moram no manifesto do plugin (`ozi-<nome>.manifest.json`), não aqui. Para ver o
valor em uso num elemento e de onde ele veio: `await OZI.inspect(el)`.

Os módulos abaixo têm também opções sem atributo:

| Opção | Default | Descrição |
|---|---|---|
| `modules.notify.duration` | `5000` | Tempo do aviso na tela, em ms |
| `modules.notify.position` | `'top-end'` | Canto da tela |
| `modules.notify.max` | `5` | Máximo de avisos ao mesmo tempo |
| `modules.notify.duplicates` | `false` | Aceita avisos repetidos |
| `modules.load.progressBarGlobalClass` | `''` | Classe extra na barra de progresso global |
| `modules.load.legacyNames` | `false` | Envia o campo JSON com o nome da 2.x |

---

## Idioma

Com `lang: 'app'`, vale o primeiro que existir:

1. no Laravel, o locale do app;
2. o `<html lang>` da página;
3. os idiomas do navegador;
4. o `fallbackLang`.

`pt` e `pt-PT` usam `pt-BR`; `es-MX` usa `es`. Um `<html lang>` sem dicionário (`fr`) usa o `fallbackLang`, com um
aviso no console em desenvolvimento. O `OZI.inspect` mostra o idioma e o motivo.

Para fixar o idioma, use `oziConf({ lang: 'es' })`. Com região (`'en-GB'`), os textos vêm do `en` e a hora segue a região.

---

## classMap

Liga os nomes internos às classes do framework. O tema já preenche; use `classMap` só para trocar um ou outro.

| Token | `default` | `bootstrap5` | `tailwind` |
|---|---|---|---|
| `invalid` | `ozi-invalid` | `is-invalid` | `border-red-500 text-red-600` |
| `valid` | `ozi-valid` | `is-valid` | `border-green-500 text-green-600` |
| `formValidated` | `ozi-validated` | `was-validated` | `ozi-validated` |
| `feedback` | `ozi-feedback` | `invalid-feedback` | `text-red-600 text-sm mt-1` |
| `buttonPrimary` | `ozi-btn-primary` | `btn btn-primary` | `px-4 py-2 bg-blue-600…` |
| `buttonSecondary` | `ozi-btn-secondary` | `btn btn-secondary` | `px-4 py-2 bg-gray-200…` |
| `buttonDanger` | `ozi-btn-danger` | `btn btn-danger` | `px-4 py-2 bg-red-600…` |

```js
oziConf({
    theme: 'tailwind',
    classMap: { invalid: 'border-red-500 ring-1 ring-red-400' }
});
```

O tema `'custom'` parte das classes do `default`: declare no `classMap` as que quiser trocar.

---

## Ordem de precedência

1. Os padrões do `ozi-conf.js`
2. As classes do tema escolhido
3. O `oziConf({...})` do dev, com o `classMap` por último

Cada nível troca só o que declara.

---

## API interna: `window.OziConf`

> Uso do core. No projeto, use `oziConf()` para escrever e `OZI.conf` para ler.

| Método | Descrição |
|---|---|
| `init()` | Recomeça dos padrões e devolve a configuração |
| `apply(userConfig)` | Junta a configuração do dev |
| `get()` | A configuração ativa inteira |
| `getLoadList()` | Os arquivos a carregar, na ordem, com as dependências |
| `getPluginMap()` | O mapa de plugins (nome → arquivos) |
| `getAllPlugins()` | Os nomes de todos os plugins, em ordem |
| `hasPlugin(nome)` | Se o plugin está na lista de carregamento |

A configuração por plugin fica em `OZI.conf.pluginConf.<nome>`:

```js
OZI.conf.lang;                 // 'pt-BR'
OZI.conf.classMap.invalid;     // 'is-invalid'
OZI.conf.pluginConf.auth;      // { 'pass-min': 10 }
```
