/**
 * shared/lang/pt-BR.js
 *
 * Dicionário global pt-BR do OZI-UI.
 * Contém apenas strings genuinamente compartilhadas por 3+ plugins.
 * Strings específicas de cada plugin ficam em component/lang/pt-BR.js.
 */

(function (window) {
    'use strict';

    function _register() {
        var lang = window.OZI && window.OZI.lang;
        if (!lang || !lang.register) return;

        lang.register('pt-BR', {
            common: {
                loading:  'Carregando...',
                saving:   'Salvando...',
                save:     'Salvar',
                cancel:   'Cancelar',
                confirm:  'Confirmar',
                close:    'Fechar',
                clear:    'Limpar',
                search:   'Pesquisar',
                add:      'Adicionar',
                remove:   'Remover',
                edit:     'Editar',
                back:     'Voltar',
                send:     'Enviar',
                apply:    'Aplicar',
                reset:    'Redefinir',
                empty:    'Nenhum resultado',
                error:    'Erro',
                success:  'Concluído',
                required: 'Campo obrigatório',
                email:    'Informe um e-mail válido.',
                invalid:  'Valor inválido.',
                url:      'Informe um endereço válido.',
                number:   'Informe um número.',
                minlength: 'Mínimo de {min} caracteres.',
                maxlength: 'Máximo de {max} caracteres.',
                min:      'O valor mínimo é {min}.',
                max:      'O valor máximo é {max}.',
                pattern:  'Formato inválido.',
                match:    'Os valores não conferem.',
                format:   'Use o formato {format}.',
                range:    'Use um valor entre {min} e {max}.',
                step:     'Use múltiplos de {step}.',
                exclude:  'Valor indisponível ({from}–{to}).',
                after:    'Use um valor depois de {start}.',
                checkMin: 'Marque ao menos {min}.',
                checkMax: 'Marque no máximo {max}.',
                optional: 'Opcional',
                yes:      'Sim',
                no:       'Não',
                ok:       'OK'
            }
        });
    }

    // aguarda OZI.ready() — garante que lang já existe
    if (window.OZI && window.OZI.isReady) {
        _register();
    } else if (window.OZI && window.OZI.ready) {
        window.OZI.ready(_register);
    } else {
        document.addEventListener('DOMContentLoaded', _register);
    }

})(window);