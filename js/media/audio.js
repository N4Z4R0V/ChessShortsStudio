// Dźwięk: zestawy dźwięków ruchów (Tone.js lub pliki), atmosfera, muzyka w tle, efekty intro/outro.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { MUSIC_LIBRARY } from '../core/config.js';
import { toast } from '../core/toast.js';
import { timeline } from '../app/session.js';

const Tone = window.Tone;
const NOTES = ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5'];
const CLASSIC = { move: 'assets/audio/move.mp3', capture: 'assets/audio/capture.mp3', check: 'assets/audio/check.mp3', mate: 'assets/audio/mate.mp3' };
const db = (vol) => (vol <= 0.001 ? -Infinity : -24 + vol * 24);

let eng = null, initP = null;

// Tone wymaga gestu użytkownika; wywołujemy przy pierwszym dotyku / kliknięciu
export function unlockAudio() {
    if (!Tone) return Promise.resolve(null);
    if (!initP) initP = (async () => {
        await Tone.start();
        const reverb = new Tone.Reverb({ decay: 2.2, wet: 0.25 }).toDestination();
        await reverb.generate();
        const delay = new Tone.PingPongDelay({ delayTime: '8n', feedback: 0.25, wet: 0.12 }).connect(reverb);
        const bus_ = new Tone.Filter(9000, 'lowpass').connect(delay);
        bus_.connect(reverb);
        eng = {
            piano: new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.3, sustain: 0.05, release: 0.8 } }).connect(bus_),
            wood: new Tone.MembraneSynth({ pitchDecay: 0.02, octaves: 2, envelope: { attack: 0.001, decay: 0.18, sustain: 0, release: 0.1 } }).connect(bus_),
            scifi: new Tone.FMSynth({ harmonicity: 3, modulationIndex: 8, envelope: { attack: 0.005, decay: 0.25, sustain: 0, release: 0.2 }, modulation: { type: 'square' } }).connect(bus_),
            bubble: new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.002, decay: 0.12, sustain: 0, release: 0.05 } }).connect(bus_),
            drone: new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 3, decay: 1, sustain: 1, release: 4 } }).connect(reverb),
            noise: null, noiseFilter: null,
            swoosh: new Tone.NoiseSynth({ noise: { type: 'pink' }, envelope: { attack: 0.5, decay: 0.4, sustain: 0, release: 0.3 } }).connect(new Tone.Filter(1800, 'bandpass').connect(reverb)),
            impact: new Tone.MembraneSynth({ pitchDecay: 0.08, octaves: 6, envelope: { attack: 0.001, decay: 0.9, sustain: 0, release: 0.6 } }).connect(reverb),
            chord: new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sawtooth' }, envelope: { attack: 0.4, decay: 0.5, sustain: 0.4, release: 1.8 } }).connect(new Tone.Filter(1400, 'lowpass').connect(reverb))
        };
        applyVolumes();
        return eng;
    })();
    return initP;
}

function applyVolumes() {
    if (!eng) return;
    const v = db(settings.get('soundVolume'));
    for (const k of ['piano', 'wood', 'scifi', 'bubble']) eng[k].volume.value = v;
    eng.drone.volume.value = db(settings.get('ambientVolume')) - 8;
    if (eng.noise) eng.noise.volume.value = db(settings.get('ambientVolume')) - 10;
    eng.swoosh.volume.value = -8; eng.impact.volume.value = -4; eng.chord.volume.value = -14;
}

// ---------------------------------------------------------------- dźwięki ruchów

const classicCache = {};
function classic(kind) {
    const url = CLASSIC[kind];
    let base = classicCache[url];
    if (!base) { base = classicCache[url] = new Audio(url); base.preload = 'auto'; }
    const a = base.cloneNode();
    a.volume = settings.get('soundVolume');
    a.play().catch(() => {});
}

export function playMoveSound(ply, status) {
    const vol = settings.get('soundVolume');
    if (vol <= 0) return;
    const kind = status.checkmate ? 'mate' : status.check ? 'check' : ply.captured ? 'capture' : 'move';
    const theme = settings.get('soundTheme');
    if (theme === 'classic' || !Tone) return classic(kind);
    if (!eng) { unlockAudio().then(() => eng && playMoveSound(ply, status)); return; }

    const col = ply.to.charCodeAt(0) - 97;
    const now = Tone.now();
    switch (theme) {
        case 'piano': {
            const n = NOTES[col];
            if (kind === 'mate') eng.piano.triggerAttackRelease(['C3', 'G3', 'C4', 'E4'], '2n', now);
            else if (kind === 'check') eng.piano.triggerAttackRelease([n, 'C6'], '8n', now);
            else if (kind === 'capture') eng.piano.triggerAttackRelease([n, NOTES[(col + 4) % 8]], '8n', now);
            else eng.piano.triggerAttackRelease(n, '8n', now);
            break;
        }
        case 'asmr':
            eng.wood.triggerAttackRelease(kind === 'capture' ? 'G1' : kind === 'mate' ? 'C1' : 'C2', '16n', now);
            if (kind === 'check') eng.wood.triggerAttackRelease('G2', '16n', now + 0.09);
            break;
        case 'scifi':
            eng.scifi.triggerAttackRelease(kind === 'capture' ? 'C3' : kind === 'check' ? 'A5' : kind === 'mate' ? 'C2' : NOTES[col].replace('4', '5'), '16n', now);
            break;
        case 'bubbles': {
            const f = 500 + col * 90 + (kind === 'capture' ? -200 : 0);
            eng.bubble.triggerAttackRelease(f, '32n', now);
            eng.bubble.frequency.exponentialRampTo(f * 2, 0.1, now);
            break;
        }
    }
}

// ---------------------------------------------------------------- efekty intro/outro

export async function playSwoosh() { await unlockAudio(); eng?.swoosh.triggerAttackRelease('1n', Tone.now()); }
export async function playImpact() { await unlockAudio(); eng?.impact.triggerAttackRelease('C1', '2n', Tone.now()); }
export async function playIntroChord() { await unlockAudio(); eng?.chord.triggerAttackRelease(['C3', 'G3', 'E4', 'B4'], '2n', Tone.now()); }

// ---------------------------------------------------------------- atmosfera

let ambientOn = false, ambientNodes = [];

async function startAmbient() {
    const theme = settings.get('ambientTheme');
    if (theme === 'none' || !Tone) return;
    await unlockAudio();
    stopAmbient();
    ambientOn = true;
    const vol = db(settings.get('ambientVolume'));
    if (theme === 'drone') {
        eng.drone.volume.value = vol - 8;
        eng.drone.triggerAttack(['C2', 'G2', 'D3']);
        ambientNodes.push(() => eng.drone.releaseAll());
    } else {
        const cfg = { rain: ['pink', 800], wind: ['brown', 400], vinyl: ['white', 3000] }[theme];
        const filter = new Tone.Filter(cfg[1], theme === 'vinyl' ? 'highpass' : 'lowpass').toDestination();
        const noise = new Tone.Noise(cfg[0]).connect(filter);
        noise.volume.value = vol - 10;
        eng.noise = noise;
        noise.start();
        ambientNodes.push(() => { noise.stop(); noise.dispose(); filter.dispose(); eng.noise = null; });
    }
}
function stopAmbient() {
    ambientOn = false;
    for (const fn of ambientNodes) { try { fn(); } catch { /* już zatrzymane */ } }
    ambientNodes = [];
}

// ---------------------------------------------------------------- muzyka w tle

let music = null, customUrl = null;

export function musicSource() {
    const t = settings.get('musicTrack');
    if (t === 'custom') return customUrl;
    if (t === 'none') return null;
    return `assets/music/${encodeURIComponent(t)}`;
}

function startMusic() {
    if (!settings.get('musicEnabled')) return;
    const src = musicSource();
    if (!src) return;
    stopMusic(true);
    music = new Audio(src);
    music.loop = true;
    music.volume = settings.get('musicVolume');
    music.play().catch(() => toast('Nie można odtworzyć muzyki', { error: true }));
}

const fading = new Set();

function stopMusic(immediate = false, fadeMs = 600) {
    const m = music; music = null;
    if (immediate) { for (const f of fading) { clearInterval(f.timer); f.audio.pause(); } fading.clear(); }
    if (!m) return;
    if (immediate) { m.pause(); return; }
    const start = m.volume, steps = Math.max(1, Math.round(fadeMs / 50));
    let i = 0;
    const f = { audio: m, timer: setInterval(() => {
        i++;
        if (i >= steps) { clearInterval(f.timer); m.pause(); fading.delete(f); } else m.volume = Math.max(0, start * (1 - i / steps));
    }, 50) };
    fading.add(f);
}

function pickMusicFile() {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'audio/*';
    input.onchange = () => {
        const f = input.files[0]; if (!f) return;
        if (customUrl) URL.revokeObjectURL(customUrl);
        customUrl = URL.createObjectURL(f);
        settings.set('musicTrack', 'custom');
        toast('Muzyka: {n}', { vars: { n: f.name } });
    };
    input.click();
}

// ---------------------------------------------------------------- spięcie z resztą

export function initAudio() {
    // pierwszy gest użytkownika odblokowuje dźwięk
    const once = () => { unlockAudio(); window.removeEventListener('pointerdown', once); };
    window.addEventListener('pointerdown', once);

    bus.on('position', ({ reason, ply }) => {
        if (ply && (reason === 'step' || reason === 'move')) playMoveSound(ply, timeline.status());
    });
    bus.on("player", ({ playing, reason }) => {
        if (playing) { startAmbient(); startMusic(); }
        else { stopAmbient(); stopMusic(false, reason === "end" ? 3000 : 600); }
    });
    bus.on('action:pick-music', pickMusicFile);
    settings.on(['soundVolume', 'ambientVolume'], applyVolumes);
    settings.on('ambientTheme', () => { if (ambientOn) startAmbient(); });
    settings.on('musicVolume', (v) => { if (music) music.volume = v; });
    settings.on(['musicTrack', 'musicEnabled'], () => { if (music) { stopMusic(true); startMusic(); } });
}

export const stopAllAudio = () => { stopAmbient(); stopMusic(true); };
export const MUSIC_TRACKS = MUSIC_LIBRARY;
