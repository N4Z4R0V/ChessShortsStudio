// Ekran nie gaśnie, gdy partia się toczy: odtwarzanie, nagrywanie albo gra.
// Poza tym telefon wygasza ekran według własnych ustawień.
import { bus } from './bus.js';
import { settings } from './settings.js';
import { timeline, session } from '../app/session.js';
import { player } from '../app/player.js';
import { clock } from '../app/clock.js';

const IDLE_LIMIT = 10 * 60 * 1000;   // porzucona gra nie trzyma ekranu bez końca
const LINGER = 20 * 1000;            // po końcu odtwarzania (mat, outro)

export function initWakeLock() {
    if (!navigator.wakeLock) return;
    let lock = null, busy = false, lastActivity = Date.now(), lingerUntil = 0, wasPlaying = false;

    const wanted = () => {
        if (!settings.get('keepAwake') || document.visibilityState !== 'visible') return false;
        if (player.playing || document.body.classList.contains('is-recording') || Date.now() < lingerUntil) return true;
        const gaming = (session.mode === 'computer' || session.mode === 'friend') && !timeline.status().over;
        return clock.running || (gaming && Date.now() - lastActivity < IDLE_LIMIT);
    };

    async function update() {
        if (busy) return;
        const on = wanted();
        if (on && !lock) {
            busy = true;
            try {
                lock = await navigator.wakeLock.request('screen');
                lock.addEventListener('release', () => { lock = null; });
            } catch { /* np. tryb oszczędzania baterii: zostaje ustawienie telefonu */ }
            busy = false;
            if (!wanted()) update();
        } else if (!on && lock) {
            const l = lock; lock = null;
            l.release().catch(() => {});
        }
    }

    bus.on('player', ({ playing, reason }) => {
        if (wasPlaying && !playing && reason === 'end') { lingerUntil = Date.now() + LINGER; setTimeout(update, LINGER + 200); }
        wasPlaying = playing;
        update();
    });
    bus.on('position', () => { lastActivity = Date.now(); update(); });
    bus.on('mode', () => { lastActivity = Date.now(); update(); });
    document.addEventListener('pointerdown', () => { lastActivity = Date.now(); update(); }, true);
    document.addEventListener('visibilitychange', update);
    settings.on('keepAwake', update);
    new MutationObserver(update).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    setInterval(update, 30000);
    update();
}
