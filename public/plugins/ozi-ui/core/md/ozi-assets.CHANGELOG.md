# ozi-assets.js (ex-ozi-loader.js) — CHANGELOG

---

## [3.x] — 2026-12-08 (versão = a do pacote, #57)

### Mudou
- **`ozi-loader` → `ozi-assets`** (#35 item 1, B41): `core/ozi-assets.js`, `OZI.assets`, logs `[OZI:assets]`.
  O `core/ozi-loader.js` sai do pacote.
- **Apelidos com aviso:** `OZI.loader` e `window.OziLoader` devolvem a mesma API e avisam uma vez por nome, só em
  desenvolvimento (`OziAttrs.enabled()`, regra do OZI-W001). Não enumeráveis. Saem na 4.0.
- README reescrito a partir do código: o anterior descrevia uma API (`load`, `loadOne`, `resolve`, `isLoaded`,
  `getCache`, `clearCache`, retry, `failFast`) que nunca existiu neste arquivo.

As entradas abaixo são da linha 2.x, quando o arquivo se chamava `ozi-loader.js`.

## [1.0.2] — 2026-10-01

### Corrigido
- **CSS de plugin entra antes do tema.** Era anexado no fim do `<head>`, depois das folhas de
  tema que o dev linka estáticas; como `themes/<tema>/overrides.css` estiliza as mesmas classes
  `ozi-*` com a mesma especificidade, o componente vencia e o tema não aplicava (ex.: select com
  padding de 6px em vez dos 8px do tailwind). Agora o loader insere antes da primeira folha
  `…/themes/<tema>/*.css`, reproduzindo a ordem documentada (framework → componentes → tema).
  Sem tema linkado, nada muda. Aceite: `aceite-temas.html` (12/14 → 14/14).

## [1.0.0] — 2025 (v1.0.0 release)

### Adicionado
- Carregamento sequencial via Promise chain com ordem garantida
- Carregamento paralelo via `Promise.all` com opção `parallel: true`
- Cache por URL com estados `loading`, `loaded`, `error`
- Suporte a retry configurável por entrada ou globalmente
- Resolução de caminhos relativos via `OZI.conf.core.urlBase`
- Detecção automática de tipo por sufixo (`.js` vs `.css`)
- CSS falho não quebra o boot — `resolve()` sempre (sem rejeitar)
- `skip` condicional por entrada — carregamento opcional de plugins
- `OZI.loader.resolve(path)` para uso por plugins que montam URLs de assets
- `OZI.loader.isLoaded(url)` para verificação antes de carregar
- `OZI.loader.getCache()` para debug de estado de carregamento
- `OZI.loader.clearCache()` para reload em desenvolvimento
- `window.OziLoader` como contrato interno para `ozi-core.js`

### Decisões de design
- `async: false` nos scripts garante ordem de execução no browser
- Retry só para scripts (`.js`) — CSS não é crítico para execução
- `failFast` herdado de `OZI.conf.core.failFast` mas sobrescritível por chamada
- Arrays substituídos no merge (consistente com `ozi-conf.js`)
- Sem dependência de jQuery — funciona com DOM puro

---

## Versões anteriores

Não existia como arquivo separado na v0.x.  
Na v0.x o carregamento era feito pelo `oziCore` via lista hardcoded de scripts.  
Este arquivo substitui e generaliza esse mecanismo.