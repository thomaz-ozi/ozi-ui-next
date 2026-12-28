/**
 * ------------------------------------------
 * ozi-modal
 * ------------------------------------------
 * Pacote ozi-ui/core 3.x — sem número próprio: a versão é a do pacote (#57).
 *
 * 3.0 (2026-12-16) — K1, camada 1: novo. Casca fina sobre o motor modules/ozi-layer (<dialog>.showModal(), pilha,
 * Esc, foco, destruir por padrão / `keep` oculta). Conteúdo por `#template` ou URL (camada 2: o motor busca pelo ozi-load). Vocabulário
 * (K1-c) provisório; eventos (K1-d) no padrão do ozi-alert: -open, -close (cancelável), -closed (autor, 16/12);
 * camada 2: -error (cancelável) no conteúdo por URL que falhou.
 *
 * 3.0 (2026-12-17) — K2, camada 1 (ozi-modal-dialogos.md §6, 6 pontos decididos com o autor): confirm(msg, o) →
 * Promise<boolean> e alert(msg, o) → Promise<void>. Botões pelo classMap do tema; foco no OK (no Cancelar com
 * variant 'danger'); Esc/X/fundo/close() = false; resolve na escolha; mensagem só como texto; role="alertdialog";
 * eventos do modal com content 'confirm'|'alert' e a escolha em value; empilham sem fila; size 'sm'.
 *
 * 3.0 (2026-12-22) — K3, camada 2 (ozi-notify.md §8 ponto 3, A2; #68, autor): os diálogos mudam de dono. O alert é
 * do ozi-alert (OZI.behaviors.alert.open) e o confirm do ozi-confirm (OZI.behaviors.confirm.ask); aqui fica só o
 * construtor, interno (`_dialog`, não enumerável). Saem `confirm` e `alert` da API do modal, sem apelido. A cara do
 * diálogo não muda (autor, 22/12: "fica como está, janela neutra").
 *
 * Dependências: ozi.js, modules/ozi-layer. Expõe: OZI.components.modal (open, close, destroy, inspect).
 */

(function (window, document) {
    'use strict';

    if (Object.prototype.hasOwnProperty.call(window, 'OziModal')) return;

    // >>> manifest:runtime — fatia de execução de components/ozi-modal/ozi-modal.manifest.json, gerada por tools/build-manifest.mjs; não editar à mão
    var MANIFEST = {
        "format": 2,
        "plugin": "ozi-modal",
        "namespace": "modal",
        "attributes": [
            {"name": "data-ozi-modal", "type": "string"},
            {"name": "data-ozi-modal-open", "type": "bool", "default": false},
            {"name": "data-ozi-modal-title", "type": "string"},
            {"name": "data-ozi-modal-icon", "type": "string"},
            {"name": "data-ozi-modal-size", "type": "enum", "default": "md", "values": ["sm", "md", "lg", "xl", "fullscreen"]},
            {"name": "data-ozi-modal-scroll", "type": "flag"},
            {"name": "data-ozi-modal-static", "type": "flag"},
            {"name": "data-ozi-modal-keep", "type": "flag"},
            {"name": "data-ozi-modal-id", "type": "string"},
            {"name": "data-ozi-modal-close", "type": "flag"},
            {"name": "data-ozi-modal-class-{part}", "type": "string"}
        ],
        "events": [
            {"name": "ozi:modal-open", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null | boolean", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element' | 'confirm' | 'alert'", "kept": "boolean"}},
            {"name": "ozi:modal-close", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null | boolean", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element' | 'confirm' | 'alert'", "kept": "boolean"}},
            {"name": "ozi:modal-closed", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null | boolean", "source": "'user' | 'api'", "content": "'template' | 'url' | 'element' | 'confirm' | 'alert'", "kept": "boolean"}},
            {"name": "ozi:modal-error", "detail": {"component": "'ozi-modal'", "name": "string", "value": "null", "source": "'user' | 'api'", "content": "'url'", "kept": "boolean", "reason": "'http' | 'network' | 'timeout' | 'parse'", "status": "number", "url": "string"}}
        ],
        "api": ["open", "close", "destroy", "inspect"],
        "slots": [],
        "value": null
    };
    // <<< manifest:runtime

    (function () {
        var a = window.OziAttrs || (window.OZI && window.OZI.attrs);
        if (a && typeof a._registerManifest === 'function') a._registerManifest(MANIFEST);
    })();

    // os atributos que a casca do motor lê pelo OZI.attrs.config (lista aqui para o inspect e para a conferência do manifesto)
    var ATTRS = {
        root:   'data-ozi-modal',
        title:  'data-ozi-modal-title',
        icon:   'data-ozi-modal-icon',
        size:   'data-ozi-modal-size',
        scroll: 'data-ozi-modal-scroll',
        stat:   'data-ozi-modal-static',
        keep:   'data-ozi-modal-keep',
        open:   'data-ozi-modal-open',   // no <template> (B13)
        id:     'data-ozi-modal-id',
        close:  'data-ozi-modal-close'
    };

    var SIZES = { sm: 1, md: 1, lg: 1, xl: 1, fullscreen: 1 };

    function _emit(el, name, detail, cancelable) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h.emit === 'function') return h.emit(el, name, detail, { cancelable: !!cancelable });
        return el.dispatchEvent(new CustomEvent(name, { bubbles: true, cancelable: !!cancelable, detail: detail }));
    }

    // [K2] diálogos prontos abertos: id → { kind, choice, settle } (a Promise resolve no -close que não foi cancelado)
    var _pending = {};

    var spec = {
        ns: 'modal',
        partAttr: function (part) { return 'data-ozi-modal-class-' + part; },   // class:parte (B13)
        options: function (o) {
            var size = SIZES[o.size] ? o.size : 'md';
            var classes = ['ozi-modal--' + size];
            if (o.scroll) classes.push('ozi-modal--scroll');
            return { backdrop: true, classes: classes };
        },
        emit: function (kind, el, detail) {
            var dlg = _pending[detail.name];
            // [K2] o `value` do -close/-closed é a escolha (true/false no confirm; undefined no alert)
            if (dlg && kind !== 'open') detail.value = dlg.kind === 'confirm' ? dlg.choice : undefined;
            if (kind === 'open')         return _emit(el, 'ozi:modal-open', detail, false);
            if (kind === 'close') {
                var ok = _emit(el, 'ozi:modal-close', detail, true);   // cancelável
                if (ok && dlg) dlg.settle();   // a escolha valeu: resolve já, sem esperar a animação (autor, 17/12)
                return ok;
            }
            if (kind === 'error') return _emit(el, 'ozi:modal-error', detail, true);   // cancelável (camada 2)
            if (dlg) delete _pending[detail.name];
            return _emit(el, 'ozi:modal-closed', detail, false);
        }
    };


    // ---------------------------------------------
    // [K2] confirm() / alert() — os diálogos prontos (ozi-modal-dialogos.md §6, os 6 pontos decididos com o autor, 17/12)
    // ---------------------------------------------

    // opções aceitas (ponto 6); o resto: aviso de desenvolvimento e ignorada
    var DIALOG_OPTS = { title: 1, icon: 1, variant: 1, okText: 1, cancelText: 1, 'static': 1, size: 1, id: 1 };
    var VARIANTS    = { primary: 1, danger: 1, success: 1, warning: 1, info: 1 };

    // ícones do MDI (pictogrammers.com/library/mdi), um por variante; no `primary`, a pergunta (confirm) ou o "i" (alert)
    var ICON_PATHS = {
        question: 'M11,18H13V16H11V18M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,6A4,4 0 0,0 8,10H10A2,2 0 0,1 12,8A2,2 0 0,1 14,10C14,12 11,11.75 11,15H13C13,12.75 16,12.5 16,10A4,4 0 0,0 12,6Z',
        info:     'M11,9H13V7H11M12,20C7.59,20 4,16.41 4,12C4,7.59 7.59,4 12,4C16.41,4 20,7.59 20,12C20,16.41 16.41,20 12,20M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M11,17H13V11H11V17Z',
        success:  'M12 2C6.5 2 2 6.5 2 12S6.5 22 12 22 22 17.5 22 12 17.5 2 12 2M12 20C7.59 20 4 16.41 4 12S7.59 4 12 4 20 7.59 20 12 16.41 20 12 20M16.59 7.58L10 14.17L7.41 11.59L6 13L10 17L18 9L16.59 7.58Z',
        warning:  'M12,2L1,21H23M12,6L19.53,19H4.47M11,10V14H13V10M11,16V18H13V16',
        danger:   'M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z'
    };

    var _dseq = 0;

    function _t(key, fallback) {
        var lang = window.OZI && window.OZI.lang;
        if (lang && typeof lang.t === 'function') {
            var v = lang.t(key);
            if (v && v !== key) return v;
        }
        return fallback;
    }

    // os botões vêm do classMap do tema (ponto 2): bootstrap5 → .btn, tailwind → utilitários, default → .ozi-btn-*
    function _cls(key, fallback) {
        var conf = window.OZI && window.OZI.conf;
        return (conf && conf.classMap && conf.classMap[key]) || fallback;
    }

    function _devWarn(key, text) {
        var h = window.OZI && window.OZI.helpers;
        if (h && typeof h._devWarn === 'function') h._devWarn(key, text, 'modal');
    }

    function _button(kind, text, classes) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = ('ozi-modal-btn ozi-modal-' + kind + ' ' + classes).trim();
        b.textContent = text;
        return b;
    }

    function _icon(variant, kind) {
        var name = variant === 'primary' ? (kind === 'confirm' ? 'question' : 'info') : variant;
        var s = document.createElement('span');
        s.className = 'ozi-modal-icon ozi-modal-icon--' + variant;
        s.setAttribute('aria-hidden', 'true');
        s.innerHTML = '<svg viewBox="0 0 24 24" width="1em" height="1em" focusable="false"><path fill="currentColor" d="' + ICON_PATHS[name] + '"/></svg>';
        return s;
    }

    /**
     * O diálogo pronto. `caller` é a API pública que chamou ('OZI.behaviors.alert.open' ou 'OZI.behaviors.confirm.ask'),
     * para os avisos de desenvolvimento dizerem o nome que o dev escreveu.
     */
    function dialog(api, kind, message, opts, caller) {
        var layers = window.OZI.modules.layer;
        caller = caller || (kind === 'confirm' ? 'OZI.behaviors.confirm.ask' : 'OZI.behaviors.alert.open');
        opts = opts && typeof opts === 'object' ? opts : {};
        Object.keys(opts).forEach(function (k) {
            if (DIALOG_OPTS[k]) return;
            _devWarn('modal:' + kind + ':opt:' + k, {
                'pt-BR': caller + '(): a opção "' + k + '" não existe e foi ignorada (aceitas: ' + Object.keys(DIALOG_OPTS).join(', ') + ')',
                en:      caller + '(): option "' + k + '" does not exist and was ignored (accepted: ' + Object.keys(DIALOG_OPTS).join(', ') + ')',
                es:      caller + '(): la opción "' + k + '" no existe y fue ignorada (aceptadas: ' + Object.keys(DIALOG_OPTS).join(', ') + ')'
            });
        });
        var variant = opts.variant == null ? 'primary' : String(opts.variant);
        if (!VARIANTS[variant]) {
            _devWarn('modal:' + kind + ':variant:' + variant, {
                'pt-BR': caller + '(): variant "' + variant + '" não existe; ficou "primary"',
                en:      caller + '(): variant "' + variant + '" does not exist; using "primary"',
                es:      caller + '(): variant "' + variant + '" no existe; quedó "primary"'
            });
            variant = 'primary';
        }
        // id das opções, se livre; senão, um gerado (ponto 5: nunca reabre nem guarda uma camada existente)
        var id = opts.id ? String(opts.id) : '';
        if (id && (layers.get(id) || document.getElementById(id))) {
            _devWarn('modal:' + kind + ':id:' + id, {
                'pt-BR': caller + '(): o id "' + id + '" já está em uso; foi gerado outro',
                en:      caller + '(): id "' + id + '" is already in use; another one was generated',
                es:      caller + '(): el id "' + id + '" ya está en uso; se generó otro'
            });
            id = '';
        }
        while (!id || layers.get(id) || document.getElementById(id)) id = 'ozi-' + kind + '-' + (++_dseq);

        return new Promise(function (resolve) {
            var dlg = { kind: kind, choice: kind === 'confirm' ? false : undefined, done: false };
            dlg.settle = function () {
                if (dlg.done) return;
                dlg.done = true;
                resolve(kind === 'confirm' ? dlg.choice : undefined);
            };

            // a mensagem só como texto (ponto 4); o \n vira linha pelo CSS (white-space: pre-line)
            var msg = document.createElement('p');
            msg.className = 'ozi-modal-message';
            msg.id = id + '-message';
            msg.textContent = message == null ? '' : String(message);

            var footer = document.createDocumentFragment();
            var danger = kind === 'confirm' && variant === 'danger';
            if (kind === 'confirm') {
                var cancel = _button('cancel', opts.cancelText != null ? String(opts.cancelText) : _t('common.cancel', 'Cancelar'), _cls('buttonSecondary', 'ozi-btn-secondary'));
                cancel.setAttribute(ATTRS.close, '');   // o fechar do modal: Cancelar = false
                footer.appendChild(cancel);
            }
            var ok = _button('ok', opts.okText != null ? String(opts.okText) : (kind === 'confirm' ? _t('common.confirm', 'Confirmar') : _t('common.ok', 'OK')),
                danger ? _cls('buttonDanger', 'ozi-btn-danger') : _cls('buttonPrimary', 'ozi-btn-primary'));
            // foco (ponto 3): no OK; no danger, no Cancelar (o 1º do rodapé, pela regra do K1)
            if (!danger) ok.setAttribute('autofocus', '');
            if (kind === 'confirm') {
                ok.addEventListener('click', function () {
                    var layer = layers.get(id);
                    if (!layer) return;
                    dlg.choice = true;
                    if (!layers.close(layer, 'user')) dlg.choice = false;   // -close cancelado: a escolha não valeu
                });
            } else {
                ok.setAttribute(ATTRS.close, '');
            }
            footer.appendChild(ok);

            _pending[id] = dlg;
            var el = api.open({
                element: msg, footer: footer, kind: kind, id: id,
                role: 'alertdialog', labelledBy: msg.id, describedBy: msg.id,
                title: opts.title != null ? String(opts.title) : '', icon: opts.icon ? String(opts.icon) : '',
                size: SIZES[opts.size] ? opts.size : 'sm', scroll: true, 'static': !!opts['static'],
                escStatic: true   // ponto 3: static segura só o clique fora; o Esc continua cancelando
            });
            if (!el) { delete _pending[id]; dlg.settle(); return; }
            el.classList.add('ozi-modal--dialog', 'ozi-modal--' + variant);
            if (!opts.icon) {
                var header = el.querySelector('.ozi-modal-header');
                if (header) header.insertBefore(_icon(variant, kind), header.firstChild);
            }
        });
    }

    function start() {
        var layer = window.OZI && window.OZI.modules && window.OZI.modules.layer;
        if (!layer || typeof layer.shell !== 'function') {
            if (window.console) console.warn('[OZI:modal] falta o modules/ozi-layer (deps do manifesto)');
            return;
        }
        var api = layer.shell(spec);
        api.attrs = ATTRS;
        // [K3 camada 2, #68] o construtor dos diálogos prontos, interno (não enumerável, fora do contrato): o alert é do
        // ozi-alert (OZI.behaviors.alert.open) e o confirm do ozi-confirm (OZI.behaviors.confirm.ask); o modal fica com
        // a janela genérica e o motor. Sem apelido modal.alert()/confirm(): nunca saíram numa versão (autor, 22/12).
        Object.defineProperty(api, '_dialog', {
            value: function (kind, message, opts, caller) {
                return dialog(api, kind === 'confirm' ? 'confirm' : 'alert', message, opts, caller);
            },
            enumerable: false, configurable: true
        });
        Object.defineProperty(window, 'OziModal', { value: api, enumerable: false, configurable: true });
        window.OZI.components.modal = api;
    }

    if (window.OZI && window.OZI.modules && window.OZI.modules.layer) start();
    else document.addEventListener('DOMContentLoaded', start);

})(window, document);
