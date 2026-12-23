// Intro i outro: panele nad planszą, napisy i obrazy (wgrywane lokalnie, tylko na czas sesji).
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { sleep } from '../core/util.js';
import { toast } from '../core/toast.js';
import { player } from '../app/player.js';
import { closeSheet } from '../ui/sheet.js';
import { playSwoosh, playImpact, playIntroChord } from "./audio.js";
import { stopVoice } from "./voice.js";
import { posterUrl } from './posters.js';

const images = { white: null, black: null, single: null, outro: null };
let endPromise = Promise.resolve();

const $id = (id) => document.getElementById(id);


// miejsce obrazu -> ustawienie z wyborem: brak, gotowy styl albo własny plik
const CHOICE = { white: 'introWhiteImg', black: 'introBlackImg', single: 'introSingleImg', outro: 'outroImg' };

// kolejność portretów od góry: jak na planszy (domyślnie czarne u góry, białe na dole)
export const introSlots = () => settings.get('introMode') === 'single' ? ['single']
    : settings.get('orientation') === 'black' ? ['white', 'black'] : ['black', 'white'];

export async function cinemaImage(slot) {
    const choice = settings.get(CHOICE[slot]);
    if (choice === 'none') return null;
    if (choice === 'custom') return images[slot];
    return posterUrl(choice, slot);
}

function pickImage(slot) {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'image/*';
    input.onchange = () => {
        const f = input.files[0]; if (!f) return;
        if (images[slot]) URL.revokeObjectURL(images[slot]);
        images[slot] = URL.createObjectURL(f);
        settings.set(CHOICE[slot], 'custom');
        bus.emit('cinema:images');
        toast('Obraz wczytany');
    };
    input.click();
}

export async function runIntro() {
    const cin = $id('cinema'), top = $id('cin-top'), bottom = $id('cin-bottom'), text = $id('cin-text');
    const single = settings.get('introMode') === 'single';
    cin.classList.toggle('single', single);
    const bg = (u) => (u ? `url(${u})` : 'none');
    const [first, second] = await Promise.all(introSlots().map(cinemaImage));
    top.style.backgroundImage = bg(first);
    bottom.style.backgroundImage = bg(second);
    text.textContent = settings.get('introText');
    cin.getBoundingClientRect();
    cin.classList.add('intro-in');
    playSwoosh(); setTimeout(playImpact, 700); setTimeout(playIntroChord, 700);
    await sleep(3600);
    cin.classList.remove('intro-in');
    await sleep(1000);
}

export async function runOutro({ keep = false } = {}) {
    const out = $id('cin-outro');
    const img = $id('cin-img');
    const picture = await cinemaImage('outro');
    if (picture) img.src = picture; else img.removeAttribute('src');
    $id('cin-msg').textContent = settings.get('outroText');
    out.getBoundingClientRect();
    out.classList.add('show');
    playSwoosh();
    await sleep(3800);
    if (!keep) { out.classList.remove('show'); await sleep(900); }
}

export const whenEnded = () => endPromise;

export function initCinematic() {
    player.hooks.beforeStart = () => (settings.get('introEnabled') ? runIntro() : null);
    bus.on('player', ({ playing, reason }) => {
        endPromise = Promise.resolve();
        if (!playing && reason === "end") {
            // chwila na ostatni ruch (muzyka cichnie 2 s), potem lektor się urywa i wchodzi outro
            endPromise = (async () => {
                await sleep(2000);
                stopVoice();
                if (settings.get("outroEnabled")) await runOutro({ keep: false });
            })();
        }
    });
    bus.on('action:pick-white', () => pickImage('white'));
    bus.on('action:pick-black', () => pickImage('black'));
    bus.on('action:pick-single', () => pickImage('single'));
    bus.on('action:pick-outro', () => pickImage('outro'));
    bus.on('action:preview-intro', async () => { closeSheet(); await sleep(350); await runIntro(); });
    bus.on('action:preview-outro', async () => { closeSheet(); await sleep(350); await runOutro(); });
}
