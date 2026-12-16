# ozi-assets.js (ex-`ozi-loader.js`)

**Linha:** 3.x (versão = a do pacote `ozi-ui/core`, #57)
**Camada:** `core/`
**Caminho:** modo manual (`<script src=".../ozi.js">`). O caminho Laravel (`@oziScripts`) não usa este arquivo:
lá o `OziAssets.php` escreve as tags no servidor.
**Público:** `OZI.assets` · **Interno:** `window.OziAssets`

> **3.0:** `ozi-loader` → `ozi-assets` (#35 item 1). A família `ozi-assets` cuida dos **arquivos da biblioteca**
> (JS, CSS e idiomas); o `ozi-load` cuida dos **dados do app** (requisições). O arquivo `core/ozi-loader.js` não
> existe mais. `OZI.loader` e `window.OziLoader` continuam como **apelidos** que devolvem a mesma API e avisam no
> console uma vez por nome, só em desenvolvimento (mesma regra do OZI-W001). Eles saem na 4.0.

---

## O que faz

- Carrega arquivos `.js` em sequência (`async = false`, um depois do outro: dependência primeiro).
- Injeta `.css` com `<link>` sem bloquear a sequência JS, **antes** da primeira folha de tema já linkada
  (`…/themes/<tema>/*.css`), para manter a ordem framework → componentes → tema.
- Nunca carrega o mesmo URL duas vezes (nem o que já está na página com o mesmo `src`/`href`).
- Antes dos plugins, carrega o CSS compartilhado (`shared/css/ozi-reset.css` e `ozi-utilities.css`).
- Detecta o `urlBase` pelo `src` do `ozi.js` na página.

## O que não faz

- Não inicializa plugins nem resolve dependências entre eles: a lista em ordem vem do
  `OziConf.getLoadList()` (o `_pluginMap` do `ozi-conf.js`).
- Não faz requisição de dados (isso é o `ozi-load`).

---

## API (`OZI.assets`)

| Função | O que faz |
|---|---|
| `loadJS(url, optional?)` | Carrega um script. `Promise`; com `optional`, falha resolve em vez de rejeitar |
| `loadCSS(url)` | Injeta uma folha antes do tema. `Promise` que sempre resolve |
| `loadPlugins(loadList, log?, urlBase?)` | CSS compartilhado + cada plugin da lista (`{ name, js, css, lang }`) em sequência. Usado pelo boot do `ozi.js` |
| `loadSharedCSS(urlBase, log?)` | Só o CSS compartilhado |
| `loadCore(urlBase, log?)` | Lista antiga de subsistemas (o `ozi.js` tem a própria; sem uso no boot atual) |
| `detectUrlBase()` | Base pelo `src` do `ozi.js`; sem ele, `./plugins/ozi-ui/` |
| `getLoaded()` | URLs já carregados (debug) |

```js
// carregar um plugin sob demanda, depois do boot
OZI.ready(function () {
    var base = OZI.conf.core.urlBase;
    OZI.assets.loadCSS(base + 'components/ozi-search/css/ozi-search.css');
    OZI.assets.loadJS(base + 'components/ozi-search/js/ozi-search.js').then(function () {
        OZI.components.search.init(document);
    });
});
```

## Migração da 2.x

| 2.x | 3.x |
|---|---|
| `core/ozi-loader.js` | `core/ozi-assets.js` (o `ozi.js` já carrega; não inclua à mão) |
| `OZI.loader.loadJS(…)` | `OZI.assets.loadJS(…)` |
| `window.OziLoader` | não use (interno); `OZI.assets` |
| Logs `[OZI:loader]` | `[OZI:assets]` |

---

## Arquivos relacionados

| Arquivo | Relação |
|---|---|
| `ozi.js` | Carrega este arquivo na lista do core e chama `OZI.assets.loadPlugins()` |
| `ozi-conf.js` | `_pluginMap` e `getLoadList()`: a lista em ordem |
| `ozi-attrs.js` | `enabled()` decide se o aviso dos apelidos aparece (desenvolvimento) |
| `src/OziAssets.php` + `ozi-assets-boot.js` + `ozi-assets-ready.js` | O mesmo papel no caminho Laravel |
