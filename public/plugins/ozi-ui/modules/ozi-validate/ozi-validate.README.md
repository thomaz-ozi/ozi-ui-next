# ozi-validate.js

**Versão:** a do pacote (3.x, #57) · **Camada:** `modules/ozi-validate/` · **API:** `OZI.modules.validate`

> **3.x — estrutura (#46, camada 1 do porte).** O texto abaixo ainda descreve a 2.x; vale a tabela.
>
> | 2.x | 3.x |
> |---|---|
> | `data-ozi-required=""` não ligava no editor nem no campo comum | A presença liga em todo campo; `="false"` desliga |
> | Cada plugin lia "obrigatório" do seu jeito | `isRequired(el)` do adapter; `OZI.modules.validate.isRequired(el)` |
> | `data-zld-required-message` | Saiu: `data-ozi-required-message` |
> | Adapter sem `nativeElement` recebia jQuery | Todo adapter recebe o `Element` |
> | `window.OziValidate`, `window.oziValidateContainer` | `OZI.modules.validate` (os antigos avisam) |
> | CSS opcional (`css: null`) | Carrega sempre com o validate |
> | Formato só no obrigatório; `pattern` ignorado | Formato sempre que preenchido (`el.validity`); opcional certo fica neutro |
> | 3 mensagens (`required`, `email`, `invalid`) | Uma por regra + `data-ozi-{regra}-message` |
> | Sem ARIA; mensagem só se houver feedback no HTML | `aria-invalid` + `aria-describedby`; o feedback é criado quando falta |
> | Erro do servidor por conta do app | `data-ozi-error="…"` |
> | Interativo só em campo nativo | Também no `ozi:change` dos componentes |
> | — | `data-ozi-match`, `reset(escopo)` |

Motor genérico de validação de campos, com *adapter pattern* para componentes de terceiros e
próprios. Inclui o gate de envio declarativo (`data-ozi-validate` no botão de submit).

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
