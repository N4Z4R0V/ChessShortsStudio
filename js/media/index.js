import { initAudio } from './audio.js';
import { initVoice } from './voice.js';
import { initCinematic } from './cinematic.js';
import { initRecorder } from './recorder.js';

export function initMedia() {
    initAudio();
    initVoice();
    initCinematic();
    initRecorder();
}
