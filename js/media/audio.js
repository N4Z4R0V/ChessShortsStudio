// Dźwięk: zestawy dźwięków ruchów (Tone.js lub pliki), atmosfera, muzyka w tle, efekty intro/outro.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { MUSIC_LIBRARY } from '../core/config.js';
import { toast } from '../core/toast.js';
import { timeline } from '../app/session.js';
import { tapElement } from './mixbus.js';
import { clipUrl } from './clips.js';
import { playSoundSet, FILE_SETS } from './soundsets.js';
import { startAmbience } from './ambience.js';
import { createSynthTrack } from './synthmusic.js';

const SFX_VOL = { move: 'sfxVolMove', capture: 'sfxVolCapture', check: 'sfxVolCheck', mate: 'sfxVolMate' };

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
    ambient?.setVolume(ambientLevel());
    eng.swoosh.volume.value = -8; eng.impact.volume.value = -4; eng.chord.volume.value = -14;
}

// ---------------------------------------------------------------- dźwięki ruchów

const fileCache = {};
function playFile(url, volume) {
    let base = fileCache[url];
    if (!base) { base = fileCache[url] = new Audio(url); base.preload = 'auto'; }
    const a = base.cloneNode();
    a.volume = Math.min(1, volume);
    tapElement(a);
    a.play().catch(() => {});
}

function classic(kind) {
    const url = clipUrl('sfx-' + kind) || CLASSIC[kind];   // własny plik użytkownika albo domyślny
    playFile(url, settings.get('soundVolume') * settings.get(SFX_VOL[kind]));
}

export function playMoveSound(ply, status) {
    const vol = settings.get('soundVolume');
    if (vol <= 0) return;
    const kind = status.checkmate ? 'mate' : status.check ? 'check' : ply.captured ? 'capture' : 'move';
    const theme = settings.get('soundTheme');
    if (theme === 'classic' || !Tone) return classic(kind);
    const files = FILE_SETS[theme];
    if (files) {
        const special = ply.flags?.includes('e') ? files.enpassant : /[kq]/.test(ply.flags || '') ? files.castle : null;
        return playFile((kind === 'move' || kind === 'capture') && special ? special : files[kind], vol);
    }
    if (!eng) { unlockAudio().then(() => eng && playMoveSound(ply, status)); return; }

    if (playSoundSet(theme, kind, ply.to.charCodeAt(0) - 97, db(vol))) return;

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

let ambientOn = false, ambient = null;

async function startAmbient() {
    const theme = settings.get('ambientTheme');
    if (theme === 'none' || !Tone) return;
    await unlockAudio();
    stopAmbient();
    ambientOn = true;
    ambient = startAmbience(theme, ambientLevel());
}
function stopAmbient() {
    ambientOn = false;
    ambient?.stop();
    ambient = null;
}

// ---------------------------------------------------------------- muzyka w tle

let music = null, customUrl = null, ducked = false;
const musicLevel = () => settings.get('musicVolume') * (ducked ? .3 : 1);
const ambientLevel = () => db(settings.get('ambientVolume')) - (ducked ? 12 : 0);
const fading = new Set();    // utwory w trakcie wyciszania (do natychmiastowego zatrzymania)

export function musicSource() {
    const t = settings.get('musicTrack');
    if (t === 'custom') return customUrl;
    if (t === 'none') return null;
    if (t.startsWith('synth:')) return t;
    return t.startsWith('assets/') ? t : `assets/music/${encodeURIComponent(t)}`;
}

function fadeTo(a, target, ms, done) {
    clearInterval(a._fade);
    const from = a.volume, steps = Math.max(1, Math.round(ms / 50));
    let i = 0;
    a._fade = setInterval(() => {
        i++;
        a.volume = Math.min(1, Math.max(0, from + (target - from) * (i / steps)));
        if (i >= steps) { clearInterval(a._fade); done?.(); }
    }, 50);
}

// Nowy start od początku utworu, z narastaniem głośności
function startMusic() {
    stopMusic(true);
    if (!settings.get('musicEnabled')) return;
    const src = musicSource();
    if (!src) return;
    music = src.startsWith('synth:') ? createSynthTrack(src) : new Audio(src);
    if (!music) return;
    music.loop = true;
    music.volume = 0;
    tapElement(music);
    music.play().catch(() => toast('Nie można odtworzyć muzyki', { error: true }));
    fadeTo(music, musicLevel(), 1500);
}

// Wstrzymanie (pauza) zachowuje miejsce w utworze; wznowienie gra dalej
function pauseMusic() {
    const m = music; if (!m) return;
    fadeTo(m, 0, 400, () => m.pause());
}
function resumeMusic() {
    if (!music) return startMusic();
    if (!music.paused && !music._fade) return;
    music.play().catch(() => {});
    fadeTo(music, musicLevel(), 600);
}

// Koniec partii: wyciszenie i zakończenie utworu
function endMusic(ms = 2000) {
    const m = music; music = null;
    if (!m) return;
    const f = { audio: m };
    fading.add(f);
    fadeTo(m, 0, ms, () => { m.pause(); m.dispose?.(); fading.delete(f); });
    f.stop = () => { clearInterval(m._fade); m.pause(); m.dispose?.(); };
}

function stopMusic(immediate = true) {
    if (!immediate) return endMusic();
    if (music) { clearInterval(music._fade); music.pause(); music.dispose?.(); music = null; }
    for (const f of fading) f.stop?.();
    fading.clear();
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

// ---------------------------------------------------------------- odsłuch w ustawieniach

let trial = [];   // zatrzymanie trwających odsłuchów

export function stopListening() {
    trial.splice(0).forEach(stop => stop());
}

// po ilu ms odsłuch kończy się sam; drugie naciśnięcie tego samego przycisku też go kończy
let trialKind = '';
function listen(kind, ms, begin) {
    const again = trialKind === kind && trial.length;
    stopListening();
    trialKind = kind;
    if (again) return;
    const stop = begin();
    const timer = setTimeout(stopListening, ms);
    trial.push(() => { clearTimeout(timer); stop?.(); });
}

async function listenSounds() {
    if (settings.get('soundVolume') <= 0) return toast('Głośność jest ustawiona na zero');
    await unlockAudio();
    listen('sfx', 3600, () => {
        const demo = [['e4', false, false, false], ['d5', true, false, false], ['b5', false, true, false], ['e8', false, true, true]];
        const timers = demo.map(([to, captured, check, checkmate], i) =>
            setTimeout(() => playMoveSound({ to, captured }, { check, checkmate }), i * 800));
        return () => timers.forEach(clearTimeout);
    });
}

async function listenAmbient() {
    const theme = settings.get('ambientTheme');
    if (theme === 'none') return toast('Najpierw wybierz tło');
    if (!Tone) return;
    await unlockAudio();
    listen('ambient:' + theme, 8000, () => {
        const sound = startAmbience(theme, db(settings.get('ambientVolume')));
        return () => sound?.stop();
    });
}

async function listenMusic() {
    const src = musicSource();
    if (!src) return toast('Najpierw wybierz utwór');
    await unlockAudio();
    listen('music:' + src, 12000, () => {
        const track = src.startsWith('synth:') ? createSynthTrack(src) : new Audio(src);
        if (!track) return null;
        track.volume = settings.get('musicVolume');
        track.play().catch(() => toast('Nie można odtworzyć muzyki', { error: true }));
        return () => { track.pause(); track.dispose?.(); };
    });
}

// ---------------------------------------------------------------- spięcie z resztą

export function initAudio() {
    // pierwszy gest użytkownika odblokowuje dźwięk
    const once = () => { unlockAudio(); window.removeEventListener('pointerdown', once); };
    window.addEventListener('pointerdown', once);

    bus.on('position', ({ reason, ply }) => {
        if (ply && (reason === 'step' || reason === 'move')) playMoveSound(ply, timeline.status());
    });

    // 'player:go' pojawia się dopiero po intro; wtedy startuje muzyka i atmosfera
    bus.on('player:go', ({ resume }) => {
        startAmbient();
        resume ? resumeMusic() : startMusic();
    });
    bus.on('player', ({ playing, reason }) => {
        if (playing) return;
        stopAmbient();
        if (reason === 'end') endMusic(2000);
        else if (reason === 'manual') pauseMusic();
        else stopMusic(true);
    });
    bus.on('voice:speaking', (on) => {
        if (on === ducked) return;
        ducked = on;
        ambient?.setVolume(ambientLevel());
        if (music && !music.paused) fadeTo(music, musicLevel(), on ? 250 : 800);
    });
    bus.on('action:pick-music', pickMusicFile);
    bus.on('action:listen-sfx', listenSounds);
    bus.on('action:listen-ambient', listenAmbient);
    bus.on('action:listen-music', listenMusic);
    bus.on('sheet:closed', stopListening);
    bus.on('player:go', stopListening);
    settings.on(['musicTrack', 'ambientTheme', 'soundTheme'], stopListening);
    settings.on(['soundVolume', 'ambientVolume'], applyVolumes);
    settings.on('ambientTheme', () => { if (ambientOn) startAmbient(); });
    settings.on('musicVolume', (v) => { if (music && !music._fade && !music.paused) music.volume = musicLevel(); });
    settings.on(['musicTrack', 'musicEnabled'], () => { if (music) { stopMusic(true); startMusic(); } });
}

export const stopAllAudio = () => { stopAmbient(); stopMusic(true); };
export const startBackground = () => { startAmbient(); startMusic(); };
export const endBackground = () => { stopAmbient(); endMusic(2000); };

// tyknięcie odliczania (ostatnie sekundy wyżej)
export async function playTick(high) {
    await unlockAudio();
    if (eng && settings.get('soundVolume') > 0) eng.piano.triggerAttackRelease(high ? 'A5' : 'A4', '32n', Tone.now());
}
export const MUSIC_TRACKS = MUSIC_LIBRARY;
