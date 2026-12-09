# ozi-load.js (ex-ozi-loaddata.js)

**Versão:** a do pacote (3.x, #57) · **Camada:** `modules/ozi-load/` · **API:** `OZI.modules.load`

> **3.x — nome e vocabulário (#35, #45, camada 1 do porte).** O texto abaixo ainda descreve a 2.x; vale a tabela.
> Todo nome antigo continua funcionando e avisa no console uma vez (só em desenvolvimento); saem na 4.0.
>
> | 2.x | 3.x |
> |---|---|
> | `ozi-loaddata` · chave `'loaddata'` | `ozi-load` · chave `'load'` |
> | `window.oziLoadData(opções)` | `OZI.modules.load.send(opções)` |
> | `data-zld-*` (e `data-ld-*`); liga com `="true"` | `data-ozi-load-*`; **a presença liga** (B25) |
> | Opções `zldUrl`, `zldDestinyId`, `zldMode`… | `url`, `destinyId`, `mode`, `modeMethod`, `json`, `files`… |
> | `zldConf` / `pluginConf.loaddata` (chaves `zld*`) | `oziConf({ modules: { load: { … } } })` (chaves sem `zld`) |
> | Estado `data-zld-busy/-valid/-disabled/-show-errors` | `data-ozi-load-busy/-valid/-disabled/-show-errors` |
> | Classes `.ozi-alert*`, `.ozi-progress*`, `.ozi-form-busy` | `.ozi-load-alert*`, `.ozi-load-progress*`, `.ozi-load-busy` |
> | Ação `{ type: 'zld-load' }` | `{ type: 'load' }` |
> | Cabeçalho `X-ZLD: true` | `X-OZI-Load: true` (só ele; o PHP do app precisa trocar) |
> | Campo `zldJson[i]` | `ozi_json[i]` (`modules.load.legacyNames: true` manda o antigo na transição) |
> | Dicionário `loadData.*` | `load.*` |
> | `data-zld-reload-script`, `data-zld-checkbox` | Saíram (nunca tiveram efeito) |
> | Collector injetado pelo próprio script | `deps` do manifesto (`load-collector`) |
> | Sem eventos próprios | `ozi:load-start` (cancelável, `e.detail.wait()`), `ozi:load-done`, `ozi:load-error`, `ozi:load-cancel` |
> | `send()` às vezes objeto, às vezes Promise | Sempre `Promise`; cancelado resolve `canceled: true` (`cancelReject` rejeita) |
> | GET no `fetch` descartava os campos | Campos na query string |
> | Sem timeout | `data-ozi-load-timeout` (30 s; `0` desliga) |
> | `#logErrorLaravelOzi` (iframe do host) | `detail.html` do `ozi:load-error` |

Transport central do OZI-UI — toda comunicação front → back passa por aqui, com feedback de UI
(busy, clear, destino de render).

---

## Documentação

A referência completa — atributos `data-ozi-*`, eventos, API pública e exemplos — está em:

**[oziui.com/docs](https://oziui.com/pt-br/docs/introduction)**

O changelog de cada versão acompanha a documentação do plugin no site.

---

> **Por que este arquivo é só um ponteiro.**
> Ele já foi uma cópia da referência completa, e virou uma **terceira fonte de verdade** ao lado
> da documentação oficial e do site — sem nada que forçasse sua atualização a cada release.
> Em 2026-09 a conferência contra o código encontrou 10 dos 12 READMEs distribuídos com a versão
> defasada, exemplos em jQuery (removido na v2) e atributos que o componente não lê mais.
> Um exemplo errado ensina o erro ativamente, o que é pior que exemplo nenhum — daí a troca por
> um ponteiro curto, que não tem como envelhecer sozinho.
