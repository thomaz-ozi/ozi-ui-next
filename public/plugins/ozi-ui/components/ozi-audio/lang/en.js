/* ───────────────────────────────────────────── */

/**
 * components/ozi-audio/lang/en.js
 */
(function (window) {
    'use strict';
    var lang = window.OZI && window.OZI.lang;
    if (!lang || !lang.register) return;
    lang.register('en', {
        audio: {
            play:           'Play',
            pause:          'Pause',
            record:         'Record',
            stopRecord:     'Stop recording',
            save:           'Save',
            volume:         'Volume',
            speed:          'Speed',
            ready:          'Ready',
            stopped:        'Stopped',
            recording:      'Recording...',
            paused:         'Paused',
            resume:         'Resume',
            conclude:       'Finish',
            discard:        'Discard',
            processing:     'Processing...',
            sending:        'Sending...',
            saved:          'Saved',
            saveError:      'Save error',
            noRecording:    'No recording',
            noDestiny:      'No destination',
            micUnavailable: 'Microphone unavailable',
            micDenied:      'Microphone permission denied',
            micNotFound:    'No microphone found',
            recorderUnsupported: 'Recording not supported in this browser',
            stopError:      'Error stopping the recording',
            maxReached:     'Time limit reached',
            stopBeforeSubmit: 'Stop the recording before sending',
            seek:           'Audio position',
            volumeLevel:    'Volume level',
            mute:           'Mute',
            timeOf:         '{current} of {total}',
            player:         'Audio player',
            recorder:       'Audio recorder'
        }
    });
})(window);
