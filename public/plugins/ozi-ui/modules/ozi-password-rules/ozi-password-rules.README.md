# ozi-password-rules.js

**Versão:** a do pacote (3.x; 1.1.1 na 2.x) · **Camada:** `modules/ozi-password-rules/`

Motor puro de avaliação de regras de senha — sem DOM, sem estado, sem dependência. Conformidade
NIST SP 800-63B (padrão 12, do manifesto do `ozi-auth`). Na 3.x é o único motor de senha: o `ozi-auth` usa este
módulo (`OZI.modules.passwordRules`). Parâmetros `passMin`, `passMax`, `userMin` (`userCaracter` avisa);
`window.OziPasswordRules`/`window.oziPasswordRules` avisam e saem na 4.0.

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
