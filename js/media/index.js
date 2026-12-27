import { initAudio } from './audio.js';
import { initVoice } from './voice.js';
import { initNarrator } from './narrator.js';
import { initCinematic } from './cinematic.js';
import { initClips } from './clips.js';
import { initRecorder } from './recorder.js';

export function initMedia() {
    initClips();
    initAudio();
    initVoice();
    initNarrator();
    initCinematic();
    initRecorder();
}
