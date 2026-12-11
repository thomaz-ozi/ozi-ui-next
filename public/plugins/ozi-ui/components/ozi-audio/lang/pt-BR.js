/* ───────────────────────────────────────────── */

/**
 * components/ozi-audio/lang/pt-BR.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('pt-BR', {
        audio: {
            play:           'Reproduzir',
            pause:          'Pausar',
            record:         'Gravar',
            stopRecord:     'Parar gravação',
            save:           'Salvar',
            volume:         'Volume',
            speed:          'Velocidade',
            ready:          'Pronto',
            stopped:        'Parado',
            recording:      'Gravando...',
            paused:         'Pausado',
            resume:         'Continuar',
            conclude:       'Concluir',
            discard:        'Descartar',
            processing:     'Processando...',
            sending:        'Enviando...',
            saved:          'Salvo',
            saveError:      'Erro ao salvar',
            noRecording:    'Sem gravação',
            noDestiny:      'Sem destino',
            micUnavailable: 'Microfone indisponível',
            micDenied:      'Permissão do microfone negada',
            micNotFound:    'Nenhum microfone encontrado',
            recorderUnsupported: 'Gravação não suportada neste navegador',
            stopError:      'Erro ao parar a gravação',
            maxReached:     'Limite de tempo atingido',
            stopBeforeSubmit: 'Pare a gravação antes de enviar',
            seek:           'Posição do áudio',
            volumeLevel:    'Nível do volume',
            mute:           'Silenciar',
            timeOf:         '{current} de {total}',
            player:         'Player de áudio',
            recorder:       'Gravador de áudio'
        }
    });
})(window);