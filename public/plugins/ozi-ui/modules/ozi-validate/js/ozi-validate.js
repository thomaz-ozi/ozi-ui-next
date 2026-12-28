/**
 * ------------------------------------------
 * ozi-validate
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (tag, #56/#57).
 *
 * 3.x (2026-12-28) — o data-ozi-validate no botão basta (autor): segura o balão do navegador só nesse botão, mostra a
 *   mensagem no campo e a acompanha enquanto a pessoa corrige. O que o navegador ainda recusar continua barrado.
 *
 * 3.x (2026-12-28) — rádio e caixa: a mensagem criada pelo validate vai depois do grupo (ou do <label>); antes entrava
 *   entre a bolinha e o texto da primeira opção.
 *
 * 3.x (2026-12-24) — o erro mostrado sobrevive ao redesenho do Livewire (bancada do ozi-time): o HTML do servidor não traz
 *   as marcas do navegador, e um wire:model.live apagava o erro logo depois de ele aparecer. Com o mesmo valor, o campo
 *   é conferido de novo; com outro valor, ou se o erro era do servidor e ele não o repetiu, fica limpo.
 *
 * 3.x (2026-12-24) — o clique não se perde (autor, achado da demo do ozi-time): com o botão do mouse apertado, a marcação
 *   de quem perdeu o foco espera soltar. Antes a mensagem aparecia entre o apertar e o soltar, empurrava o botão de
 *   enviar e o navegador não disparava o clique. Vale para qualquer alvo; com Tab, nada muda.
 *
 * 3.x (2026-12-09) — porte, camada 1: estrutura (#46, #40 B25/B26/B37, #42 B18):
 *   - manifesto formato 2 embutido (fatia abaixo): W001, valor inválido e o histórico do OZI.inspect.
 *   - API nova: OZI.modules.validate.isRequired(el).
 *   - "obrigatório" numa regra só: `isRequired(el)` do adapter (B26); sem ele, `required` nativo ou
 *     `data-ozi-required` pela PRESENÇA (B25: vazio liga; "false" desliga; valor inválido avisa e liga).
 *   - sai o `data-zld-required-message` (V4) e a ponte jQuery dos adapters (`_wrapLegacy`, `nativeElement`).
 *   - `window.OziValidate` e `window.oziValidateContainer` viram apelidos com aviso (B37; saem na 4.0).
 *   - eventos com o `detail` do contrato comum (`value: null`).
 *   - `oziConf({ modules: { validate: { interactiveValidation } } })`; a chave em `loaddata` avisa.
 *   - CSS carrega sempre com o validate (`css` no _pluginMap; classes da #42).
 *
 * 3.x (2026-12-09) — porte, camada 2: comportamento (#46 V3, V5, V6, V7, V9, V10, V12):
 *   - V3 formato sempre que preenchido (também no opcional), pelo el.validity; minlength/maxlength à mão;
 *     e-mail como o navegador (saiu a regex que exigia ponto). Opcional certo fica neutro (autor).
 *   - V5 aria-invalid + aria-describedby; sem feedback ao lado, o validate cria um (autor).
 *   - V6 data-ozi-error="msg": inválido com a mensagem do servidor até a pessoa mexer; não barra o gate (autor).
 *   - V7 o modo interativo escuta também o ozi:change dos componentes.
 *   - V9 mensagem por regra: data-ozi-{regra}-message → data-ozi-required-message → common.{regra} (autor).
 *   - V10 data-ozi-match="name|#id"; a confirmação é revista quando o campo de origem muda.
 *   - V12 OZI.modules.validate.reset(escopo).
 *
 * 3.x (2026-12-25, K5 camada 4) — o leitor de tela diz que o campo é obrigatório ANTES do erro: aria-required nos
 *   campos com data-ozi-required (ver _markRequired). Adapter: `control(el)` = o elemento que recebe o foco.
 *
 * 3.x (2026-12-09) — para o adapter do ozi-check (#47 C5), genérico (o validate não conhece o plugin):
 *   - adapter com `selector`: elementos que são campo dele sem ser input nem ter data-ozi-required entram na
 *     coleta (o container com -min/-max);
 *   - adapter com `key(el)`: dá o nome do campo no invalidFields (vence o id);
 *   - no modo interativo, o dono de adapter acima do campo mexido também é revalidado;
 *   - `_paint(el, state, mensagem)` interno: pinta como o campo nativo, com o feedback LOGO DEPOIS do
 *     elemento (dois containers no mesmo pai não dividem a mensagem).
 *
 * 3.x (2026-12-15) — para o limite do ozi-editor (#52 E11), genérico:
 *   - adapter com `optionalFormat: true`: o `isValid` dele vale também no campo opcional (no envio e no
 *     modo interativo). Sem a marca, componente opcional continua sem barrar (como antes).
 *
 * 3.x (2026-12-24) — para o ozi-time (K5 camada 1, ponto 6), genérico e aditivo:
 *   - adapter com `check(el)` → `{ valid, rule, params, lang? }`: o campo continua NATIVO para o validate
 *     (obrigatório, formato no opcional, feedback, ARIA, V6, V9, V12) e as regras do adapter entram depois das do
 *     navegador. O adapter não pinta nada. `lang` é a chave do texto do plugin, usada antes do `common.{regra}`.
 *   - regras novas: `format`, `range` e `step` (data-ozi-{regra}-message, common.{regra}); o `stepMismatch` do
 *     campo nativo (ex.: <input type="number" step>) passa a `step` (era `invalid`).
 *
 * 3.x (2026-12-24) — para o intervalo do ozi-time (K5 camada 3, ponto 4), genérico:
 *   - regra nova `after` (data-ozi-after-message, common.after): o fim tem de vir depois do início;
 *   - adapter com `dependents(el)` → elementos cuja validade depende de `el`: mexeu em `el`, os que já têm valor são
 *     conferidos de novo (como a confirmação do data-ozi-match).
 *
 * 3.x (2026-12-26) — moldura dos componentes Blade (B13 camada 1), genérico:
 *   - `data-ozi-field`: a moldura de um campo. O `data-ozi-error` pode ficar nela (fora do wire:ignore, onde o morph
 *     do Livewire o atualiza): o validate leva a mensagem ao campo de dentro, e ela sai quando a pessoa mexe nele;
 *   - `setState(el, 'invalid', mensagem)`: o adapter recebe a mensagem do servidor e a mostra no lugar da dele;
 *   - o servidor tirou o erro e ninguém mexeu no campo: o componente também é limpo (o nativo já era).
 *
 * Changelog (linha 2.x):
 *
 * Responsabilidade:
 *   - Motor generico de validacao de campos por container
 *   - Adapter pattern para componentes OZI registrarem como ler/setar estado
 *   - Aplicar classes valid/invalid via OZI.conf.classMap
 *   - Retornar formData, data, invalidFields, isValid
 *   - Gate de envio declarativo em botao de submit (v2.2.0)
 *
 * O que NAO faz:
 *   - Nao valida regras de negocio (senhas, etc.)
 *   - Nao conhece componentes especificos — adapters registram o contrato
 *   - Nao conhece zldCatchGroupId / zldCatchItemName — responsabilidade do collector
 *     (o gate usa seu proprio atributo, `data-ozi-validate-group`, sem acoplar
 *     ao vocabulario do ozi-loaddata)
 *
 * Dependencias: ozi.js (OZI.conf, OZI.helpers, OZI.lang) — zero jQuery (contrato de camadas v2).
 * Consumido por: ozi-loaddata-collector.js, qualquer plugin OZI
 * Expoe: OZI.modules.validate, window.oziValidateContainer (compat)
 *
 * Changelog:
 *   - v2.3.1: [FIX] Rádio procurado no document inteiro (`isValid`/`getValue` do adaptador nativo):
 *       dois forms na página com o mesmo `name` (status, ativo) se misturavam, e o rádio marcado num
 *       form validava o outro. Agora o grupo é o do navegador: `form.elements` do próprio form (acha
 *       também rádio com `form="id"`), ou, fora de form, só os rádios sem form. Achado da análise
 *       externa de 01/12, pacote 2.13.2.
 *   - v2.3.0: `inspect(el)` (gancho do OZI.inspect, N8, 2.13.0): no campo, adapter, obrigatório,
 *       válido, vazio (nunca o valor, e sem marcar o campo como o `field()` faz); no botão
 *       `data-ozi-validate`, o estado do form (container silencioso). Só leitura.
 *   - v2.2.3: [FIX] Mensagem pela causa: campo vazio → `common.required`; e-mail preenchido e mal
 *       formado → `common.email` ("Informe um e-mail válido."); outro valor preenchido fora da regra
 *       (`minlength`, `maxlength`, `min`, `max`) → `common.invalid` ("Valor inválido."). Antes, os
 *       três mostravam "Campo obrigatório". `data-ozi-required-message` do app continua vencendo em
 *       todos os casos. Achado do lançamento público, conferido no código em 26/11.
 *   - v2.2.2: [FIX] O gate focava a RAIZ do campo inválido, e a raiz de um componente é um
 *       <div> sem tabindex: `focus()` não fazia nada, e o usuário não era levado ao select vazio.
 *       Agora foca o primeiro elemento focável e visível dentro dela (o próprio campo, se ele
 *       já for focável). O aceite da 2.2.1 passava sem cobrir o atributo documentado: a fixture
 *       declarava `data-ozi-required` E `data-ozi-select-required`, e só o segundo funcionava
 *       (corrigido no ozi-select 6.5.1). Aceite novo: aceite-select-validate-required.
 *   - v2.2.1: [FIX] Componente obrigatório sem `name`/`id` não é mais pulado em silêncio.
 *       `_container()` resolvia o nome por `name || id` e descartava o campo sem nenhum dos
 *       dois — mas a raiz de um componente (`<div data-ozi-select="team" data-ozi-required="true">`)
 *       não tem `name`: a chave mora em `data-{adapter}`. O select obrigatório vazio passava
 *       pelo gate e o form era enviado. Agora o campo obrigatório sem nome é VALIDADO e
 *       identificado em `invalidFields` pela chave `data-{adapter.name}` (convenção de todo
 *       adapter: ozi-select, ozi-autocomplete, ozi-audio); sem nem isso, console.warn — nunca
 *       mais fail-open silencioso. A coleta (`data`/`formData`) NÃO muda: segue exigindo
 *       name/id (o valor do componente já vai pelos hidden dele). Achado no lançamento (F3).
 *   - v2.2.0: [FEAT] Gate de envio declarativo — reaproveita `data-ozi-validate`, agora
 *       também em `<button type="submit">`/`<input type="submit">` (o atributo já era usado
 *       em container para validação em tempo real; papel definido pelo elemento). No submit
 *       do form (capturado em fase de CAPTURA no `document`, cobre clique E Enter em campo de
 *       texto), revalida tudo, bloqueia (`preventDefault` + `stopImmediatePropagation`) se
 *       inválido e foca o 1º campo inválido; emite `ozi:validate-broken`/`ozi:validate-ready`
 *       via `OZI.helpers.emit` (contrato v2, R7). Alvo resolvido por `data-ozi-validate-group`
 *       (CSV de ids, prioridade — cobre campos fora do `<form>`) ou o `<form>` mais próximo;
 *       sem nenhum dos dois, ignora e loga um aviso (fail-open — nunca bloqueia a página
 *       inteira por engano). **Compatível com Livewire sem nenhum código específico dele**:
 *       confirmado lendo o bundle real (`vendor/livewire/livewire/dist/livewire.js`) que
 *       `wire:submit` é um `addEventListener('submit', ...)` na fase de BOLHA, direto no
 *       `<form>` (via `x-on:submit.prevent` do Alpine) — um listener em CAPTURA no `document`
 *       roda antes dele por definição do DOM (a ordem de fases > ordem de registro), então
 *       `stopImmediatePropagation()` barra o handler do Livewire sem precisar de um plugin de
 *       integração dedicado (dispensa o `integrations/.../validate-livewire` do roadmap
 *       original — ver nota no changelog do módulo/roadmap).
 *   - v2.2.0: [FIX] `container()` honra `config.container` (seletor string) e `config.groupId`
 *       (id de elemento, `document.getElementById`) além de `$container`/`$elements` — opções
 *       documentadas no README desde a v1.0.0 mas nunca lidas pelo código (Achado #1 do roadmap
 *       `ozi-validate-standalone-livewire.md`).
 *   - v2.2.0: [FEAT] `pluginConf.validate.interactiveValidation` — alias checado ANTES de
 *       `pluginConf.loaddata.interactiveValidation` (mantido como fallback de compat). Resolve
 *       o Achado #3 do roadmap (a chave só existir em `loaddata` era estranho para quem usa o
 *       validate sem o loaddata).
 *   - v2.1.0: [V2-F2] registerAdapter() aceita flag `nativeElement: true` —
 *     adapters que ja migraram (ex: ozi-select) recebem Element puro em vez
 *     de serem envelopados em jQuery por _wrapLegacy(). Adapters sem a flag
 *     (ainda-v1: autocomplete, editor, audio) continuam recebendo jQuery.
 *   - v2.0.0: [V2-F2] Migracao para JS puro (docs/ozi-ui-v2-contratos.md, dev-hard):
 *       - Motor interno (coleta, estado visual, validacao interativa) 100% nativo:
 *         querySelectorAll/closest/classList/addEventListener no lugar de jQuery.
 *       - Validacao interativa usa delegacao nativa em document (input/change/focusout —
 *         focusout no lugar de blur porque blur nao faz bubble).
 *       - Adapters registrados por componentes ainda v1 (ozi-select, ozi-autocomplete,
 *         ozi-editor, ozi-audio — pendentes na F2) continuam recebendo o elemento
 *         envelopado em jQuery: ponte de transicao via _wrapLegacy() (guard-ok),
 *         removida quando cada um desses componentes migrar. O adapter nativo passa
 *         a receber sempre Element puro.
 *       - `container()`/`field()` aceitam Element nativo, jQuery ou seletor via
 *         `OZI.helpers.toElement/toElements` (contrato de helpers de transicao).
 *       - `invalidFields[].el` substitui `invalidFields[].$el` (nao ha consumidor
 *         externo do campo — grep confirmou uso só de `.name`).
 *   - v1.0.3: [FIX-P3] Coleta passa a preservar hidden gerado por componentes OZI.
 *     Antes, _collectFields/$elements descartavam TODO [type="hidden"], jogando fora
 *     o valor de componentes que submetem via hidden (ex: ozi-select em form ZLD).
 *     Agora hidden so e descartado se NAO estiver dentro de [data-ozi-component-hidden],
 *     preservando _token/_method/flags de infraestrutura. Ver _isInfraHidden().
 *   - v1.0.2: [FIX-P2] Removido fallback Bootstrap5 hardcoded de _classMap().
 *     O fallback anterior ('is-invalid', 'is-valid', 'invalid-feedback') forcava
 *     classes BS5 em projetos com tema 'default' ou 'tailwind' quando OZI.conf
 *     ainda nao estava disponivel (race condition durante boot).
 *     Agora retorna fallback neutro — classMap do tema correto e aplicado
 *     assim que OZI.conf estiver pronto.
 *   - v1.0.1: guard singleton adicionado
 *   - v1.0.1: _applyState usa classMap do OZI.conf (nao hardcoded)
 *   - v1.0.1: adapter nativo — coleta de FileList alinhada com loadData v1.0.1
 *   - v1.0.1: registro no namespace dentro do DOMReady (garante OZI bootado)
 *   - v1.0.1: focusOnError suportado em _container
 *   - v1.0.1: hook OZI.hooks.afterRender registrado como 'module:validate'
 *   - v1.0.1: Removido acoplamento a Select2/CKEditor (adapter pattern resolve)
 */

(function (window, document) {
    'use strict';

    // ---------------------------------------------
    // [1] GUARD — singleton
    // ---------------------------------------------

    // [3.x] a trava não olha mais o window.OziValidate: ele virou apelido com aviso (B37)
    if (window.__oziValidateInited) return;
    window.__oziValidateInited = true;


    // ---------------------------------------------
    // [1b] MANIFESTO (formato 2) — fatia gerada pelo build
    // ---------------------------------------------

    // >>> manifest:runtime — fatia de execução de modules/ozi-validate/ozi-validate.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-validate",
        "namespace": "validate",
        "attributes": [
            {"name": "data-ozi-validate", "type": "flag"},
            {"name": "data-ozi-validate-group", "type": "list"}
        ],
        "events": [
            {"name": "ozi:validate-broken", "detail": {"component": "'ozi-validate'", "name": "string | null", "value": "null", "source": "'user'", "invalidFields": "string[]", "isValid": "false"}},
            {"name": "ozi:validate-ready", "detail": {"component": "'ozi-validate'", "name": "string | null", "value": "null", "source": "'user'", "invalidFields": "string[]", "isValid": "true"}}
        ],
        "api": ["container", "field", "reset", "isRequired", "applyState", "registerAdapter", "initInteractive", "getAdapters", "inspect"],
        "slots": [],
        "value": null,
        "internal": ["data-ozi-validate-feedback"]
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (MANIFEST && a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    function _helpers() {
        var h = (window.OZI && window.OZI.helpers && window.OZI.helpers._devWarn) ? window.OZI.helpers : window.OziHelpers;
        return h && typeof h._devWarn === 'function' ? h : null;
    }


    // ---------------------------------------------
    // [2] REGISTRY DE ADAPTERS
    // ---------------------------------------------

    var _adapters = [];


    // ---------------------------------------------
    // [3] HELPERS INTERNOS
    // ---------------------------------------------

    function _classMap(key, fallback) {
        var conf = window.OZI && window.OZI.conf;
        var mapped = conf && conf.classMap && conf.classMap[key];
        // [FIX-P2] Removido fallback Bootstrap5 hardcoded.
        // Retorna apenas o valor do classMap do tema ativo ou o fallback neutro.
        // O classMap correto e definido pelo tema em OZI.conf (bootstrap5, tailwind, default).
        return mapped || fallback || '';
    }

    function _t(key) {
        var lang = window.OZI && window.OZI.lang;
        return (lang && typeof lang.t === 'function') ? lang.t(key) : key;
    }


    function _isDisabled(el) {
        return el.disabled === true;
    }

    function _classListOp(el, classString, method) {
        if (!classString) return;
        classString.trim().split(/\s+/).forEach(function (c) {
            if (c) el.classList[method](c);
        });
    }

    function _findFeedbackSibling(el, classString) {
        if (!classString || !el.parentNode) return null;
        var selector = '.' + classString.trim().split(/\s+/).join('.');
        var siblings = el.parentNode.children;
        for (var i = 0; i < siblings.length; i++) {
            if (siblings[i] !== el && siblings[i].matches(selector)) return siblings[i];
        }
        return null;
    }

    // [3.x] "obrigatório" numa regra só (#40 B25/B26). `data-ozi-required` liga pela PRESENÇA:
    // vazio e "true/1/yes/on" ligam, "false/0/no/off" desligam; outro valor avisa (só em dev) e liga.
    var REQ_TRUE  = { 'true': 1, '1': 1, 'yes': 1, 'on': 1 };
    var REQ_FALSE = { 'false': 1, '0': 1, 'no': 1, 'off': 1 };

    function _requiredAttr(el) {
        if (!el.hasAttribute || !el.hasAttribute('data-ozi-required')) return false;
        var v = String(el.getAttribute('data-ozi-required') || '').trim().toLowerCase();
        if (v === '' || REQ_TRUE[v]) return true;
        if (REQ_FALSE[v]) return false;
        var h = _helpers();
        if (h) h._devWarn('invalid:data-ozi-required=' + v, {
            'pt-BR': 'data-ozi-required="' + v + '" não é um valor válido (use o atributo sem valor, ou "true"/"false"): vale como obrigatório.',
            en:      'data-ozi-required="' + v + '" is not a valid value (use the attribute with no value, or "true"/"false"): treated as required.',
            es:      'data-ozi-required="' + v + '" no es un valor válido (use el atributo sin valor, o "true"/"false"): vale como obligatorio.'
        }, 'validate');
        return true;
    }

    /** O campo é obrigatório? Pergunta ao adapter (B26); sem `isRequired`, `required` nativo ou `data-ozi-required`. */
    function _isRequired(el, adapter) {
        adapter = adapter || _getAdapter(el);
        if (adapter && adapter !== _nativeAdapter && typeof adapter.isRequired === 'function') {
            try { return !!adapter.isRequired(el); } catch (e) { /* adapter quebrado: cai na regra comum */ }
        }
        return el.required === true || _requiredAttr(el);
    }

    // [2.3.1] rádio marcado do MESMO grupo do navegador: dentro do form do campo (form.elements,
    // que também acha rádio ligado por `form="id"` e dispensa escapar o nome) ou, fora de form,
    // só entre os rádios sem form. Antes procurava no document inteiro: dois forms com o mesmo
    // `name` (status, ativo) se misturavam.
    function _checkedRadio(el) {
        var name = el.name;
        if (!name) return el.checked ? el : null;
        var i, list;
        if (el.form) {
            list = el.form.elements.namedItem(name);
            if (!list) return el.checked ? el : null;
            if (list.length === undefined) return list.checked ? list : null;
            for (i = 0; i < list.length; i++) {
                if (list[i].type === 'radio' && list[i].checked) return list[i];
            }
            return null;
        }
        list = document.getElementsByName(name);
        for (i = 0; i < list.length; i++) {
            if (list[i].type === 'radio' && !list[i].form && list[i].checked) return list[i];
        }
        return null;
    }

    // [3.x] todo adapter recebe o Element (a ponte jQuery da v2 saiu com a rampa, D1)
    function _call(adapter, method, el, extra, message) {
        if (message !== undefined) return adapter[method](el, extra, message);
        return extra === undefined ? adapter[method](el) : adapter[method](el, extra);
    }


    // ---------------------------------------------
    // [4] APLICACAO DE ESTADO VISUAL
    // Classes via classMap — sem Bootstrap hardcoded.
    // ---------------------------------------------

    // ── [3.x camada 2] conferência do campo nativo (#46 V3, V10) ──────────────────────────────
    // Obrigatório vazio → 'required'. Preenchido (obrigatório OU NÃO) → formato: minlength/maxlength à
    // mão (o validity.tooShort só dispara depois de edição do usuário; valor vindo do servidor passaria);
    // o resto pelo el.validity do navegador (e-mail como o navegador e a regra `email` do Laravel:
    // aceita joao@empresa); por fim o data-ozi-match. Devolve { valid, rule, params }.

    function _typeOf(el) { return (el.getAttribute('type') || 'text').toLowerCase(); }

    function _isFilled(el) {
        var type = _typeOf(el);
        if (type === 'checkbox') return el.checked;
        if (type === 'radio')    return _checkedRadio(el) !== null;
        if (type === 'file')     return !!(el.files && el.files.length > 0);
        if (el.tagName === 'SELECT' && el.multiple) {
            for (var i = 0; i < el.options.length; i++) if (el.options[i].selected && el.options[i].value !== '') return true;
            return false;
        }
        return String(el.value == null ? '' : el.value).trim() !== '';
    }

    /** [V10] o outro campo do data-ozi-match: `name` no mesmo form (fora de form, só entre os sem form) ou `#id`. */
    function _matchTarget(el) {
        var ref = String(el.getAttribute('data-ozi-match') || '').trim();
        if (!ref) return null;
        if (ref.charAt(0) === '#') return document.getElementById(ref.slice(1));
        if (el.form) {
            var n = el.form.elements.namedItem(ref);
            if (n && !n.tagName && n.length !== undefined) n = n[0];   // RadioNodeList: o 1º
            return n || null;
        }
        var list = document.getElementsByName(ref);
        for (var i = 0; i < list.length; i++) if (list[i] !== el && !list[i].form) return list[i];
        return null;
    }

    function _check(el) {
        if (_isDisabled(el)) return { valid: true, rule: null };
        var type     = _typeOf(el);
        var required = _isRequired(el, _nativeAdapter);
        var vs       = el.validity;

        // letras num type="number": o navegador deixa o value vazio e marca badInput
        if (vs && vs.badInput) return { valid: false, rule: 'number' };
        // setCustomValidity do app: a regra e o texto são dele
        if (vs && vs.customError) return { valid: false, rule: 'custom', text: el.validationMessage };

        if (!_isFilled(el)) return required ? { valid: false, rule: 'required' } : { valid: true, rule: null };
        if (type === 'checkbox' || type === 'radio' || type === 'file') return { valid: true, rule: null };

        var v    = String(el.value);
        var minL = parseInt(el.getAttribute('minlength') || '', 10);
        var maxL = parseInt(el.getAttribute('maxlength') || '', 10);
        if (minL > 0 && v.length < minL) return { valid: false, rule: 'minlength', params: { min: minL } };
        if (maxL > 0 && v.length > maxL) return { valid: false, rule: 'maxlength', params: { max: maxL } };

        if (vs) {
            if (vs.typeMismatch)    return { valid: false, rule: type === 'email' ? 'email' : (type === 'url' ? 'url' : 'invalid') };
            if (vs.patternMismatch) return { valid: false, rule: 'pattern' };
            if (vs.rangeUnderflow)  return { valid: false, rule: 'min', params: { min: el.getAttribute('min') } };
            if (vs.rangeOverflow)   return { valid: false, rule: 'max', params: { max: el.getAttribute('max') } };
            if (vs.stepMismatch)    return { valid: false, rule: 'step', params: { step: el.getAttribute('step') } };
        }

        // [3.x K5] regras do adapter de um campo nativo (o ozi-time): depois das do navegador
        var ra = _ruleAdapter(el);
        if (ra) {
            var rr = null;
            try { rr = ra.check(el); } catch (e) { rr = null; }
            if (rr && rr.valid === false) return rr;
        }

        if (el.hasAttribute('data-ozi-match')) {
            var other = _matchTarget(el);
            if (!other) {
                var h = _helpers();
                if (h) h._devWarn('match-sem-alvo:' + el.getAttribute('data-ozi-match'), {
                    'pt-BR': 'data-ozi-match="' + el.getAttribute('data-ozi-match') + '": campo não achado (use o name de um campo do mesmo form, ou #id). A regra fica sem efeito.',
                    en:      'data-ozi-match="' + el.getAttribute('data-ozi-match') + '": field not found (use the name of a field in the same form, or #id). The rule has no effect.',
                    es:      'data-ozi-match="' + el.getAttribute('data-ozi-match') + '": campo no encontrado (use el name de un campo del mismo form, o #id). La regla no tiene efecto.'
                }, 'validate');
            } else if (String(other.value == null ? '' : other.value) !== v) {
                return { valid: false, rule: 'match' };
            }
        }
        return { valid: true, rule: null };
    }

    // ── [3.x V9] mensagem por regra ───────────────────────────────────────────────────────────
    // Ordem: data-ozi-{regra}-message → data-ozi-required-message (vale para tudo que não tem a sua)
    // → chave common.{regra} com parâmetro. Nomes literais: o build confere o manifesto pelo código.
    var RULE_ATTR = {
        email:     'data-ozi-email-message',
        url:       'data-ozi-url-message',
        number:    'data-ozi-number-message',
        minlength: 'data-ozi-minlength-message',
        maxlength: 'data-ozi-maxlength-message',
        min:       'data-ozi-min-message',
        max:       'data-ozi-max-message',
        pattern:   'data-ozi-pattern-message',
        match:     'data-ozi-match-message',
        // [3.x K5]
        format:    'data-ozi-format-message',
        range:     'data-ozi-range-message',
        step:      'data-ozi-step-message',
        // [3.x K5 camada 2] faixa bloqueada (ozi-time `-exclude`)
        exclude:   'data-ozi-exclude-message',
        // [3.x K5 camada 3] fim depois do início (ozi-time `-start`)
        after:     'data-ozi-after-message'
    };
    var RULE_FALLBACK = {
        required:  'Campo obrigatório',
        email:     'Informe um e-mail válido.',
        url:       'Informe um endereço válido.',
        number:    'Informe um número.',
        minlength: 'Mínimo de {min} caracteres.',
        maxlength: 'Máximo de {max} caracteres.',
        min:       'O valor mínimo é {min}.',
        max:       'O valor máximo é {max}.',
        pattern:   'Formato inválido.',
        match:     'Os valores não conferem.',
        format:    'Use o formato {format}.',
        range:     'Use um valor entre {min} e {max}.',
        step:      'Use múltiplos de {step}.',
        exclude:   'Valor indisponível ({from}–{to}).',
        after:     'Use um valor depois de {start}.',
        invalid:   'Valor inválido.'
    };

    // `langKey` (K5): o texto do plugin para a regra (ex.: time.format), antes do common.{regra}
    function _ruleMessage(el, rule, params, langKey) {
        rule = rule || 'required';
        // [3.x V4] o apelido data-zld-required-message saiu (o W001 avisa)
        var own = RULE_ATTR[rule] ? el.getAttribute(RULE_ATTR[rule]) : null;
        if (own) return own;
        var general = el.getAttribute('data-ozi-required-message');
        if (general) return general;
        var lang = window.OZI && window.OZI.lang;
        if (langKey && lang && typeof lang.t === 'function') {
            var pv = lang.t(langKey, params);
            if (pv && pv !== langKey) return pv;
        }
        var key  = 'common.' + rule;
        var v    = (lang && typeof lang.t === 'function') ? lang.t(key, params) : '';
        if (v && v !== key) return v;
        return String(RULE_FALLBACK[rule] || RULE_FALLBACK.invalid).replace(/\{(\w+)\}/g, function (m, k) {
            return params && params[k] !== undefined ? params[k] : m;
        });
    }

    // ── [3.x V5] feedback e ARIA ──────────────────────────────────────────────────────────────
    // Sem feedback ao lado do campo, o validate cria um (classe 'feedback' do tema, marcado com
    // data-ozi-validate-feedback) logo depois dele: a mensagem sempre chega à tela e ao leitor de tela.
    var _fbSeq = 0;

    /** O <label> da opção: em volta dela ou logo depois (`<input id="a"><label for="a">`). */
    function _optionLabel(el) {
        var next = el.nextElementSibling;
        return el.closest('label') || (el.id && next && next.tagName === 'LABEL' && next.htmlFor === el.id ? next : null);
    }

    /**
     * [3.x] Rádio e caixa: a mensagem vai depois do grupo (ou do <label>), e não entre a bolinha e o texto dela. Devolve
     * o elemento antes da mensagem, ou null = logo depois do próprio campo.
     */
    function _feedbackAnchor(el) {
        if (el.type !== 'radio' && el.type !== 'checkbox') return null;
        var frame = el.closest('[data-ozi-field]');
        var group = [el];
        if (el.name && (el.type === 'radio' || frame)) {
            group = Array.prototype.filter.call((frame || el.form || document).querySelectorAll('input'), function (i) {
                return i.type === el.type && i.name === el.name && i.form === el.form;
            });
        }
        var last = group[group.length - 1] || el;
        if (last === el) return _optionLabel(el);
        var box = el.parentElement;
        while (box && !box.contains(last)) box = box.parentElement;
        if (!box) return null;
        // uma linha de tabela com uma opção por célula: a mensagem fica na primeira célula
        if (box.tagName === 'TR') return _optionLabel(el);
        if (/^(UL|OL|DL|TABLE|THEAD|TBODY)$/.test(box.tagName)) return box.closest('ul,ol,dl,table');
        last = _optionLabel(last) || last;
        while (last.parentElement !== box) last = last.parentElement;
        return last;
    }

    function _feedbackOf(el, create) {
        var cls = _classMap('feedback', 'ozi-feedback');
        var fb  = _findFeedbackSibling(el, cls);
        if (fb || !el.parentNode) return fb;
        var anchor = _feedbackAnchor(el);
        if (anchor) {
            var next = anchor.nextElementSibling;
            if (next && next.getAttribute('data-ozi-validate-feedback') === 'group') return next;
        }
        if (!create) return null;
        fb = document.createElement('div');
        _classListOp(fb, cls, 'add');
        fb.setAttribute('data-ozi-validate-feedback', anchor ? 'group' : '');
        (anchor || el).insertAdjacentElement('afterend', fb);
        return fb;
    }

    function _tokens(el, attr) {
        return String(el.getAttribute(attr) || '').split(/\s+/).filter(Boolean);
    }

    function _setAria(el, fb) {
        el.setAttribute('aria-invalid', 'true');
        if (!fb) return;
        if (!fb.id) fb.id = 'ozi-feedback-' + (++_fbSeq);
        var t = _tokens(el, 'aria-describedby');
        if (t.indexOf(fb.id) === -1) { t.push(fb.id); el.setAttribute('aria-describedby', t.join(' ')); }
    }

    function _clearAria(el, fb) {
        el.removeAttribute('aria-invalid');
        fb = fb || _feedbackOf(el, false);
        if (!fb || !fb.id) return;
        var t = _tokens(el, 'aria-describedby').filter(function (x) { return x !== fb.id; });
        if (t.length) el.setAttribute('aria-describedby', t.join(' '));
        else el.removeAttribute('aria-describedby');
    }

    var _shown = new WeakMap();   // [3.x] campo → { value, server } do erro na tela (ver _restoreMarks)

    /** Estado visual + ARIA de um campo nativo. `message` força o texto (erro do servidor, V6). */
    function _applyState(el, state, message) {
        if (state === 'invalid') _shown.set(el, { value: el.value, server: !!message }); else _shown.delete(el);
        var clsInvalid = _classMap('invalid', 'ozi-invalid');
        var clsValid   = _classMap('valid',   'ozi-valid');

        _classListOp(el, clsInvalid, 'remove');
        _classListOp(el, clsValid,   'remove');

        if (state === 'invalid') {
            _classListOp(el, clsInvalid, 'add');
            var r   = message ? null : _check(el);
            var msg = message || (r && r.text) || _ruleMessage(el, r && !r.valid ? r.rule : 'required', r && r.params, r && !r.valid ? r.lang : null);
            var fb  = _feedbackOf(el, true);
            if (fb) { fb.textContent = msg; fb.style.display = ''; }
            _setAria(el, fb);
            return;
        }

        if (state === 'valid') _classListOp(el, clsValid, 'add');
        var f = _feedbackOf(el, false);
        if (f) f.style.display = 'none';
        _clearAria(el, f);
    }

    /** Estado depois de validar: inválido; obrigatório válido = verde; opcional válido = neutro (autor, 09/12). */
    function _stateFor(valid, required) {
        return !valid ? 'invalid' : (required ? 'valid' : 'reset');
    }


    // ---------------------------------------------
    // [5] ADAPTER PADRAO — campos nativos HTML
    // ---------------------------------------------

    var _nativeAdapter = {
        name: 'native',

        match: function (el) {
            var tag = el.tagName;
            return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
        },

        // [3.x V3] obrigatório vazio OU formato errado (também em campo opcional preenchido); a regex
        // própria de e-mail (exigia ponto) saiu: vale o navegador. Detalhe em _check().
        isValid: function (el) {
            return _check(el).valid;
        },

        getValue: function (el) {
            var type = (el.getAttribute('type') || 'text').toLowerCase();

            if (type === 'checkbox') {
                return el.checked ? (el.value || '1') : null;
            }

            if (type === 'radio') {
                var checked = _checkedRadio(el);   // [2.3.1] escopo do form
                return checked ? checked.value : null;
            }

            if (type === 'file') {
                return (el.files && el.files.length) ? el.files : null;
            }

            if (el.tagName === 'SELECT' && el.multiple) {
                var selected = [];
                for (var i = 0; i < el.options.length; i++) {
                    if (el.options[i].selected) selected.push(el.options[i].value);
                }
                return selected.length ? selected : null;
            }

            return el.value;
        },

        setState: function (el, state) {
            _applyState(el, state);
        }
    };


    // ---------------------------------------------
    // [6] SELECAO DE ADAPTER PARA ELEMENTO
    // ---------------------------------------------

    // [3.x K5] adapter com `check(el)` não é de componente: o campo segue nativo e ele só acrescenta regras
    function _getAdapter(el) {
        for (var i = 0; i < _adapters.length; i++) {
            if (typeof _adapters[i].check === 'function') continue;
            try {
                if (_adapters[i].match(el)) return _adapters[i];
            } catch (e) {}
        }
        return _nativeAdapter;
    }

    function _ruleAdapter(el) {
        for (var i = 0; i < _adapters.length; i++) {
            if (typeof _adapters[i].check !== 'function') continue;
            try {
                if (_adapters[i].match(el)) return _adapters[i];
            } catch (e) {}
        }
        return null;
    }


    // ---------------------------------------------
    // [7] COLETA DE CAMPOS DO CONTAINER
    // ---------------------------------------------

    // hidden de infraestrutura (_token, _method, flags) deve ser descartado,
    // mas hidden gerado por um componente OZI (ex: ozi-select) carrega o valor
    // real da selecao — esse precisa ser coletado. O componente marca seu
    // container com [data-ozi-component-hidden].
    function _isInfraHidden(el) {
        return el.type === 'hidden' && !el.closest('[data-ozi-component-hidden]');
    }

    // [3.x #47 C5] um adapter pode declarar `selector`: elementos que são campo dele sem ser input nem ter
    // data-ozi-required (o container do ozi-check com -min/-max). O validate não conhece o plugin.
    function _adapterSelector() {
        return _adapters.map(function (a) { return typeof a.selector === 'string' ? a.selector : ''; })
                        .filter(Boolean).join(', ');
    }

    function _isCollectible(el) {
        var tag = el.tagName;
        if (tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA' && !el.hasAttribute('data-ozi-required')) {
            var sel = _adapterSelector();
            if (!sel || !el.matches(sel)) return false;
        }
        if (el.classList.contains('select2-search__field')) return false;
        if (_isInfraHidden(el)) return false;
        return true;
    }

    function _collectFields(scope) {
        var sel = _adapterSelector();
        var all = scope.querySelectorAll('input, select, textarea, [data-ozi-required]' + (sel ? ', ' + sel : ''));
        return Array.prototype.filter.call(all, _isCollectible);
    }


    // ---------------------------------------------
    // [8] VALIDACAO DE CONTAINER — funcao principal
    // ---------------------------------------------

    /**
     * Chave de um componente sem `name`/`id`, pela convenção de todo adapter:
     * ozi-select lê `data-ozi-select="team"`, ozi-autocomplete `data-ozi-autocomplete`,
     * ozi-audio `data-ozi-audio` — a raiz do componente é um <div>, sem `name`.
     * Usada SÓ para identificar o campo inválido (invalidFields/eventos): o valor do
     * componente já chega ao servidor pelos hidden dele (`[data-ozi-component-hidden]`,
     * mesmo nome), então coletá-lo aqui também duplicaria a entrada no formData.
     */
    function _componentKey(el, adapter) {
        if (!adapter || adapter === _nativeAdapter || !adapter.name) return '';
        // [3.x #47 C5] o adapter pode dar a chave (o container do ozi-check: o nome do grupo)
        if (typeof adapter.key === 'function') {
            try { return String(adapter.key(el) || '').trim(); } catch (e) { return ''; }
        }
        return (el.getAttribute('data-' + adapter.name) || '').trim();
    }

    var _noNameWarned = typeof WeakSet === 'function' ? new WeakSet() : null;

    function _warnNoName(el) {
        if (_noNameWarned) {
            if (_noNameWarned.has(el)) return;
            _noNameWarned.add(el);
        }
        console.warn('[OZI:validate] campo obrigatório sem name/id nem chave de componente: validado, mas sem nome em invalidFields.', el);
    }

    function _container(config) {
        config = config || {};

        var silent       = config.silent      === true;
        var focusOnError = config.focusOnError === true;

        var formData      = config.formData || new FormData();
        var data          = {};
        var invalidFields = [];
        var firstInvalid  = null;
        var _radioSeen    = {};
        var _selectSeen   = {};

        var helpers = window.OZI && window.OZI.helpers;

        var fields;
        if (config.$elements) {
            var rawEls = helpers.toElements(config.$elements);
            fields = rawEls.filter(_isCollectible);
        } else {
            // [FIX v2.2.0] `container` (seletor) e `groupId` (id) documentados no README
            // desde a v1.0.0, mas nunca lidos — só `$container` funcionava de fato.
            var containerArg = config.$container || config.container ||
                (config.groupId ? document.getElementById(config.groupId) : null);
            var scopeEl = containerArg ? helpers.toElement(containerArg) : document;
            fields = _collectFields(scopeEl);
        }
        _markRequired(fields);

        fields.forEach(function (el) {
            var adapter  = _getAdapter(el);
            var type     = (el.getAttribute('type') || '').toLowerCase();
            var name     = el.getAttribute('name') || el.id || '';
            var required = _isRequired(el, adapter);

            // [FIX v2.2.1] sem nome, um campo opcional não tem o que coletar — mas um
            // obrigatório PRECISA ser validado, senão o form passa com ele vazio.
            // A coleta (data/formData) segue exigindo name/id, como antes.
            // [3.x #47 C5] o adapter que dá a chave (key) nomeia o campo: o container do ozi-check é o grupo,
            // não o id dele
            var label = (typeof adapter.key === 'function' && _componentKey(el, adapter)) || name;
            if (!name) {
                if (!required) return;
                label = _componentKey(el, adapter);
                if (!label) _warnNoName(el);
            }

            if (name && type === 'radio') {
                if (_radioSeen[name]) return;
                _radioSeen[name] = true;
            }

            if (name && el.tagName === 'SELECT' && el.multiple) {
                if (_selectSeen[name]) return;
                _selectSeen[name] = true;
            }

            var valid = _call(adapter, 'isValid', el);
            var value = _call(adapter, 'getValue', el);

            if (!name) {
                // validado abaixo, mas sem name/id não entra em data/formData (ver _componentKey)
            } else if (value instanceof FileList) {
                Array.prototype.forEach.call(value, function (f) {
                    formData.append(name, f, f.name);
                });
                data[name] = value;

            } else if (Array.isArray(value)) {
                value.forEach(function (v) {
                    formData.append(name + '[]', v);
                });
                data[name] = value;

            } else if (value !== null && value !== undefined && value !== '') {
                formData.append(name, String(value));
                data[name] = value;
            }

            // [3.x V3] no campo nativo o formato vale também no opcional preenchido (isValid já confere);
            // nos componentes, como antes, só o obrigatório conta (o formato deles vem no porte de cada um)
            // [3.x] adapter com `optionalFormat: true` confere também o opcional (ex.: o limite do editor)
            var counts = adapter === _nativeAdapter ? !valid : ((required || adapter.optionalFormat === true) && !valid);

            if (!silent) _call(adapter, 'setState', el, _stateFor(!counts, required));

            if (counts) {
                invalidFields.push({ el: el, name: label, adapter: adapter.name });
                if (!firstInvalid) firstInvalid = el;
            }
        });

        if (focusOnError && firstInvalid) {
            try { firstInvalid.focus(); } catch (e) {}
        }

        return {
            formData:        formData,
            data:            data,
            isValid:         invalidFields.length === 0,
            invalidFields:   invalidFields,
            ldValidate:      invalidFields.length,
            zldValidateName: invalidFields.map(function (f) { return f.name; })
        };
    }


    // ---------------------------------------------
    // [8a] OBRIGATÓRIO ANUNCIADO — aria-required
    // ---------------------------------------------

    var _ariaReq = new WeakSet();   // onde o aria-required é nosso: o que o app escreveu não é tocado
    // sem papel que aceite aria-required (o rádio: quem aceita é o grupo, role="radiogroup")
    var NO_ARIA_REQ = { radio: 1, hidden: 1, button: 1, submit: 1, reset: 1, image: 1, range: 1, color: 1, file: 1 };

    /** Quem recebe o aria-required do campo; null = ninguém (o `required` nativo já é anunciado; o componente cuida do seu). */
    function _requiredTarget(el, adapter) {
        if (adapter !== _nativeAdapter) return typeof adapter.control === 'function' ? _call(adapter, 'control', el) || null : null;
        if (el.required || !_nativeAdapter.match(el)) return null;
        var type = el.tagName === 'INPUT' ? el.type : '';
        if (type === 'radio') return el.closest('[role="radiogroup"]');
        return NO_ARIA_REQ[type] ? null : el;
    }

    /** Põe e tira o aria-required conforme o data-ozi-required de agora (o redesenho do Livewire também o apaga). */
    function _markRequired(fields) {
        // antes do OZI de pé, o adapter de um componente pode não ter chegado e a marca cairia no elemento errado
        if (window.OZI && window.OZI.isReady === false) return;
        var on = [], off = [];
        fields.forEach(function (el) {
            var adapter = _getAdapter(el), t = _requiredTarget(el, adapter);
            if (t) (_isRequired(el, adapter) ? on : off).push(t);
        });
        off.forEach(function (t) {
            if (_ariaReq.has(t) && on.indexOf(t) === -1) { t.removeAttribute('aria-required'); _ariaReq.delete(t); }
        });
        on.forEach(function (t) {
            if (t.hasAttribute('aria-required')) return;
            t.setAttribute('aria-required', 'true');
            _ariaReq.add(t);
        });
    }


    // ---------------------------------------------
    // [9] VALIDACAO INTERATIVA
    // ---------------------------------------------

    var _interactiveBound = false;

    /** Valida um campo agora e marca o estado (nativo: obrigatório ou formato; componente: só obrigatório). */
    // `api` [3.x B13]: o valor mudou pela API (servidor, cascata). O obrigatório que ficou vazio não é acusado até a
    // pessoa mexer nele ou enviar (autor, 27/12)
    function _validateNow(el, api) {
        var adapter  = _getAdapter(el);
        var required = _isRequired(el, adapter);
        if (adapter !== _nativeAdapter && !required && adapter.optionalFormat !== true) return;
        var valid = _call(adapter, 'isValid', el);
        if (api && !valid) {
            var v = _call(adapter, 'getValue', el);
            if (v == null || v === '' || (Array.isArray(v) && !v.length)) { _call(adapter, 'setState', el, 'reset'); return; }
        }
        _call(adapter, 'setState', el, _stateFor(valid, required));
    }

    // [3.x] campos que o botão data-ozi-validate barrou: conferidos enquanto a pessoa corrige, até o envio passar
    var _gated = new WeakSet();

    function _isLive(el) { return !!el.closest('[data-ozi-validate]') || _gated.has(el); }

    /** Rádio: quem mostra o erro do grupo é um deles, e marcar qualquer outro vale para ele. */
    function _radioOwner(el) {
        if (el.type !== 'radio' || !el.name) return el;
        var list = Array.prototype.filter.call((el.form || document).querySelectorAll('input[type="radio"]'), function (r) {
            return r.name === el.name && r.form === el.form && (_shown.has(r) || _gated.has(r));
        });
        return list[0] || el;
    }

    /** [V10] mexeu no campo de origem: a confirmação (data-ozi-match) que já tem valor é conferida de novo. */
    function _revalidateMatches(el, onlyGated) {
        if (!el.name && !el.id) return;
        var scope = el.form || document;
        Array.prototype.forEach.call(scope.querySelectorAll('[data-ozi-match]'), function (d) {
            if (d === el || !_isFilled(d) || _matchTarget(d) !== el || (onlyGated && !_gated.has(d))) return;
            _validateNow(d);
        });
    }

    /** [K5 camada 3] mexeu em `el`: os campos que dependem dele (adapter com `dependents`) são conferidos de novo. */
    function _revalidateDependents(el, onlyGated) {
        _adapters.forEach(function (a) {
            if (typeof a.dependents !== 'function') return;
            var list = [];
            try { list = a.dependents(el) || []; } catch (e) { list = []; }
            list.forEach(function (d) {
                if (d !== el && _isFilled(d) && (onlyGated ? _gated.has(d) : _isLive(d))) _validateNow(d);
            });
        });
    }

    // [3.x] Com o mouse apertado FORA do campo, marcar já mudaria a altura da página e o soltar cairia em outro lugar
    // (o clique se perde). A marcação espera o `mouseup`: ali o alvo do clique já foi escolhido, e ela ainda sai antes
    // do `click`. No toque, o navegador manda mousedown/mouseup/click juntos depois do dedo sair: vale a mesma regra.
    var _pressEl = null;   // onde o mouse foi apertado (null: solto)
    var _held    = [];     // [{ type, target }] à espera do soltar

    function _onPress(e) {
        _release();        // o soltar anterior pode ter se perdido
        if (e.button === 0 && e.target && e.target.nodeType === 1) _pressEl = e.target;
    }

    function _release() {
        _pressEl = null;
        _held.splice(0).forEach(function (h) { if (h.target.isConnected) _handleInteractive(h.type, h.target, h.api); });
    }

    function _onInteractiveEvent(e) {
        var t = e.target;
        if (!t || t.nodeType !== 1) return;
        // apertado no próprio campo (range, setas do number, opção do componente): marca na hora
        if (_pressEl && !t.contains(_pressEl)) {
            if (!_held.some(function (h) { return h.type === e.type && h.target === t; })) _held.push({ type: e.type, target: t, api: _fromApi(e) });
            return;
        }
        _handleInteractive(e.type, t, _fromApi(e));
    }

    function _fromApi(e) { return e.type === 'ozi:change' && !!e.detail && e.detail.source === 'api'; }

    function _handleInteractive(type, t, api) {

        // [3.x V6] o erro do servidor fica até a pessoa mexer no campo, em QUALQUER campo (não só dentro de
        // um container data-ozi-validate: achado da demo do anel 1); sair do campo sem mexer não o apaga
        var holder = _errorHolder(t);
        if (holder) {
            if (type === 'focusout') return;
            holder.removeAttribute('data-ozi-error');
            var owner0 = holder === t ? t : _fieldOf(holder);
            _serverShown.delete(owner0);
            _call(_getAdapter(owner0), 'setState', owner0, 'reset');
        }

        // [3.x V7] o ozi:change sai da raiz do componente (select, autocomplete, editor…), que não é input
        var el = type === 'ozi:change' || _nativeAdapter.match(t) ? _radioOwner(t) : null;
        if (!el) return;

        var live = _isLive(el);
        if (live) _validateNow(el, api);
        _revalidateMatches(el, !live);
        _revalidateDependents(el, !live);

        // [3.x #47 C5] o campo pode ter um dono de adapter acima dele (o item dentro do container do
        // ozi-check): o dono também é revalidado
        var sel   = _adapterSelector();
        var owner = sel && el.parentElement ? el.parentElement.closest(sel) : null;
        if (owner && _isLive(owner)) _validateNow(owner);
    }

    function _initInteractive() {
        if (_interactiveBound) return;
        _interactiveBound = true;

        // 'focusout' no lugar de 'blur' — blur nao faz bubble, delegacao precisa de bubble
        document.addEventListener('input',      _onInteractiveEvent);
        document.addEventListener('change',     _onInteractiveEvent);
        document.addEventListener('focusout',   _onInteractiveEvent);
        document.addEventListener('ozi:change', _onInteractiveEvent);   // [3.x V7]

        // no window e na captura: um stopPropagation do app não prende a marcação
        window.addEventListener('mousedown', _onPress, true);
        // arrastar, menu de contexto e trocar de janela podem engolir o mouseup
        ['mouseup', 'dragend', 'contextmenu', 'blur'].forEach(function (n) {
            window.addEventListener(n, function (e) { if (n !== 'blur' || e.target === window) _release(); }, true);
        });
    }

    // ---------------------------------------------
    // [9a] ERRO DO SERVIDOR (V6) e RESET (V12)
    // ---------------------------------------------

    /**
     * [V6] campo com data-ozi-error="mensagem" (impresso pelo servidor, ex.: @error do Blade) aparece
     * inválido, com a mensagem do servidor, até a pessoa mexer nele. Não barra o gate (autor, 09/12): o
     * servidor confere de novo no reenvio. Componente: o adapter marca o estado (a mensagem do servidor
     * no componente vem no porte de cada um).
     */
    var _serverShown = new WeakMap();   // componente → mensagem do servidor na tela

    // [3.x B13] quem tem o data-ozi-error → o campo pintado como nativo por ele. O componente que registra o adapter
    // depois (a página já nasceu com o erro) assume: a pintura nativa sai e ele mostra a mensagem no lugar dele.
    var _nativePaint = new WeakMap();

    function _undoNative(holder, el) {
        _nativePaint.delete(holder);
        _applyState(el, 'reset');
        var fb = _feedbackOf(el, false);
        if (fb && fb.hasAttribute('data-ozi-validate-feedback')) fb.remove();
    }

    /** [3.x B13] o campo de uma moldura data-ozi-field: o 1º que o validate coleta dentro dela. */
    function _fieldOf(frame) { return _collectFields(frame)[0] || null; }

    /**
     * [3.x B13] quem guarda o data-ozi-error do campo `t`: ele mesmo ou a moldura dele. A busca interna de um
     * componente (o <input> dentro do select) não é o campo da moldura: digitar nela não tira o erro.
     */
    function _errorHolder(t) {
        if (t.hasAttribute('data-ozi-error')) return t;
        var frame = t.closest('[data-ozi-field][data-ozi-error]');
        if (!frame) return null;
        var field = _fieldOf(frame);
        if (!field) return null;
        if (t === field) return frame;
        // mais de um campo nativo na moldura (os rádios de um grupo): mexer em qualquer um conta
        return _getAdapter(field) === _nativeAdapter && _isCollectible(t) ? frame : null;
    }

    function _hasServerError(el) {
        if (el.hasAttribute('data-ozi-error')) return true;
        var frame = el.closest('[data-ozi-field][data-ozi-error]');
        return !!frame && _fieldOf(frame) === el;
    }

    function _applyServerErrors(root) {
        var scope = (root && root.querySelectorAll) ? root : document;
        var list = Array.prototype.slice.call(scope.querySelectorAll('[data-ozi-error]'));
        if (scope.nodeType === 1 && scope.hasAttribute('data-ozi-error')) list.unshift(scope);
        list.forEach(function (el) {
            var msg = String(el.getAttribute('data-ozi-error') || '').trim();
            if (!msg) return;
            var holder = el;
            if (el.hasAttribute('data-ozi-field')) el = _fieldOf(el);
            var adapter = el ? _getAdapter(el) : null;
            var painted = _nativePaint.get(holder);
            if (painted && (painted !== el || adapter !== _nativeAdapter)) _undoNative(holder, painted);
            if (!el) return;
            if (adapter === _nativeAdapter) {
                // raiz de um componente que ainda não registrou o adapter: espera por ele (registerAdapter)
                if (!_nativeAdapter.match(el)) return;
                _applyState(el, 'invalid', msg);
                _nativePaint.set(holder, el);
                return;
            }
            _serverShown.set(el, msg);
            _call(adapter, 'setState', el, 'invalid', msg);
        });
    }

    /** [3.x] depois de um redesenho: o campo que mostrava erro e perdeu as marcas (o HTML do servidor não as traz). */
    function _restoreMarks(root) {
        var scope = (root && root.querySelectorAll) ? root : document;
        _collectFields(scope).forEach(function (el) {
            // [3.x B13] componente com o erro do servidor na tela, e o servidor não o manda mais
            if (_serverShown.has(el) && !_hasServerError(el)) {
                _serverShown.delete(el);
                _call(_getAdapter(el), 'setState', el, 'reset');
                return;
            }
            var was = _shown.get(el);
            if (!was || _hasServerError(el) || el.getAttribute('aria-invalid') === 'true') return;
            if (!was.server && el.value === was.value) _validateNow(el);
            else _applyState(el, 'reset');
        });
    }

    /** [V12] limpa classes, feedback, ARIA e o erro do servidor de todos os campos do escopo. */
    function _reset(scopeArg) {
        var helpers = window.OZI && window.OZI.helpers;
        var scope = scopeArg ? (helpers ? helpers.toElement(scopeArg) : scopeArg) : document;
        if (!scope || !scope.querySelectorAll) return;
        var fields = _collectFields(scope);
        if (scope.nodeType === 1 && _isCollectible(scope) && fields.indexOf(scope) === -1) fields.unshift(scope);
        fields.forEach(function (el) {
            var holder = _errorHolder(el);
            if (holder) holder.removeAttribute('data-ozi-error');
            _serverShown.delete(el);
            _gated.delete(el);
            var adapter = _getAdapter(el);
            _call(adapter, 'setState', el, 'reset');
            if (adapter !== _nativeAdapter) _clearAria(el);
        });
        _classListOp(scope.nodeType === 1 ? scope : document.documentElement, _classMap('formValidated', 'ozi-validated'), 'remove');
    }


    // ---------------------------------------------
    // [9b] GATE DE ENVIO — data-ozi-validate no botao de submit (v2.2.0)
    // ---------------------------------------------
    // `<form> ... <button type="submit" data-ozi-validate>Enviar</button>`
    // Capturado em fase de CAPTURA no document (cobre clique E Enter em campo de texto,
    // e roda ANTES de qualquer listener em fase de bolha registrado no proprio <form> —
    // e' assim, sem nenhum codigo especifico de framework, que o gate tambem bloqueia o
    // wire:submit do Livewire quando invalido: vide changelog do arquivo.

    var _gateBound   = false;
    // <button> sem type também envia (é o padrão do HTML): conta igual (28/12)
    var GATE_SELECTOR = 'button[data-ozi-validate]:not([type="button"]):not([type="reset"]), input[type="submit"][data-ozi-validate]';

    // [3.x] O botão com data-ozi-validate segura o balão do navegador (formnovalidate), e só ele: outro botão do mesmo form
    // continua com o balão. É na hora do clique (o Enter também clica no botão), porque o redesenho do Livewire tiraria o
    // atributo; e sem JS o balão segue valendo. Com -group, o validate não confere o form inteiro: fica como está.
    var _silenced = new WeakSet();   // botões em que o formnovalidate é nosso

    function _onGateClick(e) {
        var btn = e.target && e.target.closest ? e.target.closest('button, input[type="submit"]') : null;
        if (!btn || btn.type !== 'submit') return;
        if (btn.matches(GATE_SELECTOR) && !btn.hasAttribute('data-ozi-validate-group')) {
            if (!btn.formNoValidate) { btn.formNoValidate = true; _silenced.add(btn); }
        } else if (_silenced.has(btn)) {
            btn.formNoValidate = false;
            _silenced.delete(btn);
        }
    }

    function _resolveGateTargets(trigger) {
        var groupAttr = trigger.getAttribute('data-ozi-validate-group');
        if (groupAttr) {
            var targets = groupAttr.split(',').map(function (raw) {
                return document.getElementById(raw.trim());
            }).filter(Boolean);
            if (targets.length) return targets;
            console.warn('[OZI:validate] gate: nenhum id de "data-ozi-validate-group" encontrado ("' + groupAttr + '").');
        }
        var form = trigger.closest('form');
        return form ? [form] : [];
    }

    // valida N containers e agrega o resultado num unico veredito —
    // silent:false (default de _container) mantem o feedback visual por campo.
    function _gateValidate(targets) {
        var data = {}, invalidFields = [], fields = [];
        targets.forEach(function (target) {
            fields = fields.concat(_collectFields(target));
            var partial = _container({ $container: target, focusOnError: false });
            Object.keys(partial.data).forEach(function (key) { data[key] = partial.data[key]; });
            invalidFields = invalidFields.concat(partial.invalidFields);
        });
        return { data: data, fields: fields, invalidFields: invalidFields, isValid: invalidFields.length === 0 };
    }

    function _emitGateEvent(trigger, name, result) {
        // [3.x] detail do contrato comum (#40): `value` é null (o gate não tem valor de formulário)
        var detail = {
            component:     'ozi-validate',
            name:          trigger.getAttribute('data-ozi-validate-group') || null,
            value:         null,
            invalidFields: result.invalidFields.map(function (f) { return f.name; }),
            isValid:       result.isValid,
            source:        'user'
        };
        var helpers = window.OZI && window.OZI.helpers;
        if (helpers && typeof helpers.emit === 'function') {
            helpers.emit(trigger, name, detail);
        } else if (typeof CustomEvent === 'function') {
            trigger.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: detail }));
        }
    }

    function _onGateSubmit(e) {
        var form = e.target;
        if (!form || form.tagName !== 'FORM') return;

        // e.submitter: o botão clicado (o Enter clica no primeiro botão do form). Só ele decide: "Salvar rascunho", sem o
        // atributo, passa (autor, 28/12). Sem submitter (form.requestSubmit() do app), vale o primeiro com o atributo.
        var trigger = e.submitter ? (e.submitter.matches(GATE_SELECTOR) ? e.submitter : null) : form.querySelector(GATE_SELECTOR);
        if (!trigger) return; // form ou botão sem gate — nao intercepta

        var targets = _resolveGateTargets(trigger);
        if (!targets.length) {
            console.warn('[OZI:validate] gate: nenhum alvo resolvido (sem "data-ozi-validate-group" e sem <form>) — ignorando.');
            return;
        }

        var result = _gateValidate(targets);
        result.fields.forEach(function (el) { _gated.delete(el); });
        result.invalidFields.forEach(function (f) { _gated.add(f.el); });
        // o balão que seguramos barraria mais alguma coisa (ex.: campo fora do form, ligado por form="id")? Então ele aparece
        if (result.isValid && e.submitter && _silenced.has(e.submitter) && !form.noValidate && !form.checkValidity()) {
            e.preventDefault();
            e.stopImmediatePropagation();
            form.reportValidity();
            _emitGateEvent(trigger, 'ozi:validate-broken', { invalidFields: [], isValid: false });
            return;
        }
        if (!result.isValid) {
            e.preventDefault();
            e.stopImmediatePropagation();
            if (result.invalidFields[0]) _focusField(result.invalidFields[0].el);
            _emitGateEvent(trigger, 'ozi:validate-broken', result);
        } else {
            _emitGateEvent(trigger, 'ozi:validate-ready', result);
        }
    }

    // [2.2.2] a raiz de um componente (<div data-ozi-select>) não recebe foco: desce até o
    // primeiro controle focável e visível (o botão do select, por exemplo)
    var FOCUSABLE = 'button:not([disabled]), input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    function _focusField(el) {
        var target = el;
        if (!el.matches(FOCUSABLE)) {
            target = Array.prototype.filter.call(el.querySelectorAll(FOCUSABLE), function (c) {
                return c.getClientRects().length > 0;
            })[0] || el;
        }
        try { target.focus(); } catch (err) {}
    }

    function _initGate() {
        if (_gateBound) return;
        _gateBound = true;
        document.addEventListener('submit', _onGateSubmit, true); // true = fase de captura
        document.addEventListener('click', _onGateClick, true);
    }


    // ---------------------------------------------
    // [10] API PUBLICA — OZI.modules.validate
    // ---------------------------------------------

    var validate = {

        registerAdapter: function (adapter) {
            if (!adapter || !adapter.name || typeof adapter.match !== 'function') {
                console.warn('[OZI:validate] registerAdapter: adapter invalido.');
                return;
            }
            for (var i = 0; i < _adapters.length; i++) {
                if (_adapters[i].name === adapter.name) {
                    _adapters[i] = adapter;
                    return;
                }
            }
            _adapters.push(adapter);
            _applyServerErrors(document);   // [3.x B13] o erro com que a página nasceu, agora no lugar do componente
        },

        container: _container,

        applyState: function (elArg, state) {
            var helpers = window.OZI && window.OZI.helpers;
            var el = helpers.toElement(elArg);
            if (!el) return;
            var adapter = _getAdapter(el);
            _call(adapter, 'setState', el, state);
        },

        initInteractive: _initInteractive,

        field: function (elArg) {
            var helpers = window.OZI && window.OZI.helpers;
            var el = helpers.toElement(elArg);
            if (!el) return { valid: true, value: null };

            var adapter  = _getAdapter(el);
            var required = _isRequired(el, adapter);
            var valid    = _call(adapter, 'isValid', el);
            var value    = _call(adapter, 'getValue', el);

            // [3.x V3] nativo: obrigatório ou formato (opcional válido fica neutro); componente: só obrigatório
            if (adapter === _nativeAdapter || required) {
                _call(adapter, 'setState', el, _stateFor(valid, required));
            }

            return { valid: valid, value: value };
        },

        /** [3.x V12] limpa classes, feedback, ARIA e o data-ozi-error de todos os campos do escopo (o form-clear do ozi-load chama). */
        reset: _reset,

        /** [3.x B26] o campo é obrigatório? (adapter.isRequired → required nativo → data-ozi-required pela presença) */
        isRequired: function (elArg) {
            var helpers = window.OZI && window.OZI.helpers;
            var el = helpers.toElement(elArg);
            return el ? _isRequired(el) : false;
        },

        /**
         * [3.x, interno] pinta um campo como o nativo (classes do tema, feedback ao lado, ARIA), com a
         * mensagem dada. Para adapters que não têm visual próprio (o container do ozi-check). Fora da doc.
         */
        _paint: function (el, state, message) {
            if (!el || el.nodeType !== 1) return;
            var clsInvalid = _classMap('invalid', 'ozi-invalid');
            var clsValid   = _classMap('valid',   'ozi-valid');
            var clsFb      = _classMap('feedback', 'ozi-feedback');
            // o feedback é o irmão LOGO DEPOIS do elemento: dois containers no mesmo pai não dividem
            // a mensagem (o _feedbackOf dos campos procura em todos os irmãos)
            var next = el.nextElementSibling;
            var fb   = next && next.matches('.' + clsFb.trim().split(/\s+/).join('.')) ? next : null;
            _classListOp(el, clsInvalid, 'remove');
            _classListOp(el, clsValid,   'remove');
            if (state === 'invalid') {
                _classListOp(el, clsInvalid, 'add');
                if (!fb) {
                    fb = document.createElement('div');
                    _classListOp(fb, clsFb, 'add');
                    fb.setAttribute('data-ozi-validate-feedback', '');
                    el.insertAdjacentElement('afterend', fb);
                }
                fb.textContent = message || _ruleMessage(el, 'required');
                fb.style.display = '';
                _setAria(el, fb);
                return;
            }
            if (state === 'valid') _classListOp(el, clsValid, 'add');
            if (fb) fb.style.display = 'none';
            _clearAria(el, fb);
        },

        getAdapters: function () {
            return _adapters.map(function (a) { return a.name; }).concat(['native']);
        },

        /* [2.3.0, N8] gancho do OZI.inspect (core/ozi-inspect.js): só leitura, sem marcar o
           campo (o `field()` marca). Nunca devolve o valor do campo: só vazio ou não. Num botão
           `data-ozi-validate`, o estado é o do formulário dele (container silencioso). */
        inspect: function (el) {
            if (!el || el.nodeType !== 1) return { mounted: false };
            if (el.hasAttribute('data-ozi-validate')) {
                var form = el.form || (el.closest ? el.closest('form') : null);
                if (!form) return { mounted: true, state: { role: 'gate', form: false } };
                var r = _container({ container: form, silent: true });
                return { mounted: true, state: { role: 'gate', form: true, valid: r.isValid,
                         invalid: r.invalidFields.map(function (f) { return f.name; }) } };
            }
            var adapter  = _getAdapter(el);
            var required = _isRequired(el, adapter);
            var value    = _call(adapter, 'getValue', el);
            var empty    = value === null || value === undefined || value === '' ||
                           (Array.isArray(value) && value.length === 0);
            return { mounted: true, state: { role: 'field', adapter: adapter.name, required: required,
                     valid: !!_call(adapter, 'isValid', el), empty: empty } };
        }
    };


    // ---------------------------------------------
    // [11] INICIALIZACAO
    // ---------------------------------------------

    var _interactiveConf = (function () {
        var conf = window.OZI && window.OZI.conf;
        var pc   = conf && conf.pluginConf;
        // oziConf({ modules: { validate: { interactiveValidation } } }). [3.x] a chave antiga em
        // loaddata (o módulo virou ozi-load) ainda vale, com aviso; sai na 4.0.
        if (pc && pc.validate && pc.validate.interactiveValidation !== undefined) {
            return pc.validate.interactiveValidation !== false;
        }
        var old = pc && (pc.loaddata || pc.load);
        if (old && old.interactiveValidation !== undefined) {
            var h = _helpers();
            if (h) h._renamed('oziConf ' + (pc.loaddata ? 'loaddata' : 'load') + '.interactiveValidation',
                              'modules.validate.interactiveValidation', 'validate');
            return old.interactiveValidation !== false;
        }
        return true;
    })();

    if (_interactiveConf) {
        _initInteractive();
    }

    // gate de envio (v2.2.0): sempre ativo, independente de interactiveValidation —
    // sao dois recursos distintos (feedback em tempo real vs. bloqueio no envio).
    _initGate();


    // ---------------------------------------------
    // [12] EXPOSICAO
    // ---------------------------------------------

    // [3.x B37] contrato público = OZI.modules.validate. Os globais antigos viram apelidos com aviso
    // (uma vez por nome, só em desenvolvimento) e saem na 4.0. O oziValidateContainer aceita também a
    // config do loaddata da 2.x (zldCatchGroupId/zldCatchItemName): essa vai para o collector do ozi-load.
    function _legacyContainer(config) {
        config = config || {};
        var zld = config.zldCatchGroupId !== undefined || config.zldCatchItemName !== undefined;
        if (zld && window.OziCollector && typeof window.OziCollector.collect === 'function') {
            return window.OziCollector.collect({
                catchGroupId:  config.zldCatchGroupId || [],
                catchItemName: config.zldCatchItemName || [],
                formData:      config.formData,
                silent:        config.applyUi === false
            });
        }
        return _container(config);
    }

    (function () {
        var h = _helpers();
        var defs = [
            ['OziValidate',          'OZI.modules.validate',             function () { return validate; }],
            ['oziValidateContainer', 'OZI.modules.validate.container()', function () { return _legacyContainer; }]
        ];
        defs.forEach(function (d) {
            try { if (Object.prototype.hasOwnProperty.call(window, d[0])) delete window[d[0]]; } catch (e) {}
            if (h && typeof h._aliasProp === 'function') {
                h._aliasProp(window, d[0], 'window.' + d[0], d[1], d[2], 'validate');
            } else if (!Object.prototype.hasOwnProperty.call(window, d[0])) {
                Object.defineProperty(window, d[0], { get: d[2], enumerable: false, configurable: true });
            }
        });
    })();

    function _expose() {
        if (window.OZI && window.OZI.modules) {
            window.OZI.modules.validate = validate;
        }

        // [3.x V6] o erro do servidor (data-ozi-error) aparece na página e em todo conteúdo novo (morph do
        // Livewire, resposta do ozi-load); o replay do ozi-hooks cobre a 1ª passada
        if (window.OZI && window.OZI.hooks) {
            if (typeof window.OZI.ready === 'function') window.OZI.ready(function () { _markRequired(_collectFields(document)); });
            window.OZI.hooks.afterRender.register('module:validate', function (root) {
                _initInteractive();
                Promise.resolve().then(function () {
                    // [3.x B13] de novo, com os componentes montados: num modal, este gancho roda antes do deles, e o erro se perdia
                    _applyServerErrors(root);
                    _restoreMarks(root);
                    _markRequired(_collectFields(root && root.querySelectorAll ? root : document));
                });   // depois dos componentes relerem os atributos
                _applyServerErrors(root);
            });
        } else {
            _applyServerErrors(document);
        }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', _expose);
    } else {
        _expose();
    }

})(window, document);
