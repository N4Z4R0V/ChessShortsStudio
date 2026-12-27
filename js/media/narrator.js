// Narracja partii: przy odtwarzaniu lektor czyta historię partii (komentarz przed pierwszym ruchem)
// i komentarze do ruchów. Odtwarzacz czeka, aż skończy.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { timeline } from '../app/session.js';
import { player } from '../app/player.js';
import { MARK } from '../chess/review.js';
import { sayOnce, stopVoice, prepareSpeech, showSubtitle } from './voice.js';
import { speakable } from './speakable.js';

// własny tekst lektora ma pierwszeństwo przed komentarzami z partii
export const narrationActive = () => settings.get('narrateComments')
    && !(settings.get('voiceEnabled') && settings.get('voiceText').trim())
    && Object.keys(timeline.comments).length > 0;

const parts = (i) => {
    const text = String(timeline.comments[i] || '').replace(MARK, '').trim();
    return text ? speakable(text).split(/(?<=[.!?…])\s+/).filter(Boolean) : [];
};

let cancel = null;   // przerwanie bieżącego czytania
let finished = null;   // komentarz przeczytany do końca (po pauzie go nie powtarzamy)

async function narrate(i) {
    if (i === finished || !narrationActive()) return;
    const list = parts(i);
    if (!list.length) return;
    let stopped = false;
    const halted = new Promise((resolve) => { cancel = () => { stopped = true; resolve(); }; });
    for (const sentence of list) {
        if (stopped) break;
        showSubtitle(sentence);
        await Promise.race([sayOnce(sentence, { force: true }), halted]);
    }
    if (!stopped) { finished = i; showSubtitle(''); }
    cancel = null;
}

export function initNarrator() {
    player.hooks.narrate = narrate;
    bus.on('player', ({ playing }) => {
        if (playing || !cancel) return;
        cancel(); cancel = null;
        stopVoice();
    });
    bus.on('player:go', ({ resume }) => {
        if (!resume) finished = null;
        // głos neuronowy przygotowujemy z wyprzedzeniem
        if (!resume && narrationActive()) prepareSpeech(Object.keys(timeline.comments).map(Number).sort((a, b) => a - b).flatMap(parts));
    });
}
