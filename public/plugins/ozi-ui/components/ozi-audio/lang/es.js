/* ───────────────────────────────────────────── */

/**
 * components/ozi-audio/lang/es.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('es', {
        audio: {
            play:           'Reproducir',
            pause:          'Pausar',
            record:         'Grabar',
            stopRecord:     'Detener grabación',
            save:           'Guardar',
            volume:         'Volumen',
            speed:          'Velocidad',
            ready:          'Listo',
            stopped:        'Detenido',
            recording:      'Grabando...',
            paused:         'En pausa',
            resume:         'Continuar',
            conclude:       'Finalizar',
            discard:        'Descartar',
            processing:     'Procesando...',
            sending:        'Enviando...',
            saved:          'Guardado',
            saveError:      'Error al guardar',
            noRecording:    'Sin grabación',
            noDestiny:      'Sin destino',
            micUnavailable: 'Micrófono no disponible',
            micDenied:      'Permiso del micrófono denegado',
            micNotFound:    'No se encontró ningún micrófono',
            recorderUnsupported: 'Grabación no soportada en este navegador',
            stopError:      'Error al detener la grabación',
            maxReached:     'Límite de tiempo alcanzado',
            stopBeforeSubmit: 'Detenga la grabación antes de enviar',
            seek:           'Posición del audio',
            volumeLevel:    'Nivel del volumen',
            mute:           'Silenciar',
            timeOf:         '{current} de {total}',
            player:         'Reproductor de audio',
            recorder:       'Grabador de audio'
        }
    });
})(window);