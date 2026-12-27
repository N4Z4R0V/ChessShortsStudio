// Lektor (Web Speech API): czyta tekst zdanie po zdaniu i pokazuje napisy; dopasowuje szybkość partii do długości tekstu.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { clamp, fmtDuration } from '../core/util.js';
import { toast } from '../core/toast.js';
import { t } from '../core/i18n.js';
import { timeline } from '../app/session.js';
import { BASE_DELAY_MS, player } from '../app/player.js';
import { dynamicOptions, infoProviders } from '../ui/settings-sheet.js';
import { loadEspeak, synthesize, playBuffer, pauseSpeech, resumeSpeech, stopSpeech } from './espeak.js';
import { loadPiper, synthesizePiper } from './piper.js';
import { clipUrl } from './clips.js';
import { tapElement } from './mixbus.js';

// wstawka audio (np. nagrany głos użytkownika), odtwarzana obok lektora lub przed nim
let clipEl = null, clipPaused = false;
function playClip() {
    const url = clipUrl('voice-clip');
    if (!url) return Promise.resolve();
    return new Promise((resolve) => {
        const a = new Audio(url);
        a.volume = settings.get('voiceClipVolume');
        a._done = resolve;
        a.onended = () => { if (clipEl === a) clipEl = null; resolve(); };
        a.onerror = () => { if (clipEl === a) clipEl = null; resolve(); };
        clipEl = a;
        tapElement(a);
        a.play().catch(() => { clipEl = null; resolve(); });
    });
}
function stopClip() {
    const a = clipEl; clipEl = null; clipPaused = false;
    if (a) { a.onended = null; a.pause(); a._done?.(); }
}
function pauseClip() { if (clipEl && !clipEl.paused) { clipEl.pause(); clipPaused = true; } }
function resumeClip() { if (clipEl && clipPaused) { clipPaused = false; clipEl.play().catch(() => {}); } }

const synth = window.speechSynthesis;
const useEspeak = () => settings.get('voiceEngine') !== 'browser';   // silnik wbudowany: eSpeak lub Piper
const isPiper = () => settings.get('voiceEngine') === 'piper';
// synteza z pamięcią podręczną (kolejne odtworzenie tego samego zdania startuje bez opóźnienia)
const synthCache = new Map();
function builtinSynth(text, rate) {
    const key = [settings.get('voiceEngine'), isPiper() ? settings.get('voicePiper') : settings.get('voiceEspeakLang'), rate, text].join('|');
    let p = synthCache.get(key);
    if (!p) {
        p = isPiper() ? synthesizePiper(text, settings.get('voicePiper'), rate) : synthesize(text, settings.get('voiceEspeakLang'), rate);
        p.catch(() => synthCache.delete(key));
        if (synthCache.size > 40) synthCache.delete(synthCache.keys().next().value);
        synthCache.set(key, p);
    }
    return p;
}
// po załadowaniu silnika od razu syntezujemy pierwsze zdanie, żeby lektor ruszył bez czekania
function prewarm() {
    const list = sentences(settings.get('voiceText'));
    if (list.length) builtinSynth(list[0], settings.get('voiceRate')).catch(() => {});
}
const builtinLoad = () => isPiper() ? loadPiper(settings.get('voicePiper')) : loadEspeak();
let espeakActive = false;   // czy bieżące czytanie idzie przez eSpeak (decyduje o pauzie/wznowieniu)
const START_DELAY_MS = 1500;     // pauza po starcie (i po intro), żeby widz zobaczył planszę
let token = 0, startTimer = null;
let state = "idle", paused = false;   // idle | waiting | speaking | done

function voices() {
    const all = synth ? synth.getVoices() : [];
    const rank = (v) => v.lang.startsWith('pl') ? 0 : v.lang.startsWith('en') ? 1 : 2;
    return [...all].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

const sentences = (text) => (text.match(/[^.!?…\n]+[.!?…]*/g) || []).map(s => s.trim()).filter(Boolean);
const wordCount = (text) => (text.trim().match(/\S+/g) || []).length;
export const voiceSeconds = () => (wordCount(settings.get('voiceText')) / settings.get('wpm')) * 60 / settings.get('voiceRate');

const subEl = () => document.getElementById('subtitle');
export function showSubtitle(text) {
    const n = subEl(); if (!n) return;
    let s = n.firstElementChild; if (!s) { s = document.createElement("span"); n.append(s); }
    if (text) s.textContent = text;
    n.classList.toggle('show', !!text && settings.get('subtitlesEnabled'));
}

// muzyka i tło cichną, gdy lektor mówi; wracają po chwili ciszy (nie między zdaniami)
let quietTimer = null;
function speaking(on) {
    clearTimeout(quietTimer);
    if (on) bus.emit("voice:speaking", true);
    else quietTimer = setTimeout(() => bus.emit("voice:speaking", false), 700);
}

export function stopVoice() {
    state = "idle"; paused = false;
    token++;
    clearTimeout(startTimer);
    synth?.cancel();
    synth?.resume();
    stopSpeech();
    stopClip();
    showSubtitle("");
    speaking(false);
}

// czytanie wbudowanym eSpeakiem: zdanie po zdaniu, następne syntezowane w trakcie odtwarzania poprzedniego
async function speakWithEspeak(my, list, first) {
    const rate = settings.get('voiceRate');
    try {
        let pending = first;
        for (let i = 0; i < list.length; i++) {
            const buf = await pending;
            if (my !== token) return;
            pending = i + 1 < list.length ? new Promise(r => setTimeout(r, 30)).then(() => builtinSynth(list[i + 1], rate)) : null;
            pending?.catch(() => {});
            showSubtitle(list[i]);
            speaking(true);
            await playBuffer(buf, settings.get('voiceVolume'));
            if (my !== token) return;
        }
        state = "done"; showSubtitle(""); speaking(false);
    } catch (e) {
        console.warn('eSpeak', e);
        if (my === token) { state = "done"; toast('Nie udało się uruchomić silnika eSpeak', { error: true }); }
    }
}

function startVoice() {
    stopVoice();
    const text = settings.get('voiceText');
    const eng = useEspeak();
    const narrator = settings.get('voiceEnabled') && text.trim() && (eng || synth);
    const hasClip = settings.get('voiceClipEnabled') && !!clipUrl('voice-clip');
    if (!narrator && !hasClip) return;
    const my = token;
    state = "waiting";
    espeakActive = eng;
    const list = narrator ? sentences(text) : [];
    const voice = voices().find(v => v.name === settings.get('voiceName'));
    // ładowanie silnika i synteza pierwszego zdania trwają w czasie pauzy startowej
    let first = null;
    if (narrator && eng) { first = builtinLoad().then(() => builtinSynth(list[0], settings.get('voiceRate'))); first.catch(() => {}); }

    startTimer = setTimeout(async () => {
        state = "speaking";
        if (hasClip) {
            const clipDone = playClip();
            if (!narrator) { await clipDone; if (my === token) state = "done"; return; }
            if (settings.get('voiceClipMode') === 'before') { await clipDone; if (my !== token) return; }
        }
        if (eng) { speakWithEspeak(my, list, first); return; }
        let i = 0;
        const next = () => {
            if (my !== token) return;
            if (i >= list.length) { state = "done"; showSubtitle(""); speaking(false); return; }
            const u = new SpeechSynthesisUtterance(list[i++]);
            if (voice) { u.voice = voice; u.lang = voice.lang; }
            u.rate = settings.get('voiceRate');
            u.volume = settings.get('voiceVolume');
            u.onstart = () => { showSubtitle(u.text); speaking(true); };
            u.onend = next;
            u.onerror = (e) => { if (e.error !== 'canceled' && e.error !== 'interrupted') console.warn('TTS', e.error); if (my === token && e.error !== 'canceled') next(); };
            synth.speak(u);
        };
        next();
    }, START_DELAY_MS);
}

function pauseVoice() {
    pauseClip();
    if (state === "waiting") { clearTimeout(startTimer); token++; state = "idle"; }
    else if (state === "speaking") {
        if (espeakActive) { pauseSpeech(); paused = true; }
        else if (synth) { synth.pause(); paused = true; }
    }
}
function resumeVoice() {
    resumeClip();
    if (paused) { espeakActive ? resumeSpeech() : synth.resume(); paused = false; }
    else if (state === "idle") startVoice();
}

function syncSpeed() {
    const sec = voiceSeconds();
    if (!sec || !timeline.length) { toast('Brak tekstu lektora lub partii', { error: true }); return; }
    const speed = clamp((timeline.length * BASE_DELAY_MS / 1000) / sec, 0.25, 5);
    settings.set('speed', Math.round(speed * 20) / 20);
    toast('Szybkość ustawiona na {s}×', { vars: { s: settings.get('speed').toFixed(2) } });
    bus.emit('info:refresh');
}

// odsłuch wybranego głosu: pierwsze zdanie tekstu lektora albo zdanie przykładowe w języku głosu
function sampleText() {
    const own = sentences(settings.get('voiceText'))[0];
    if (own) return own;
    const engine = settings.get('voiceEngine');
    const lang = engine === 'piper' ? settings.get('voicePiper') : engine === 'espeak' ? settings.get('voiceEspeakLang')
        : voices().find(v => v.name === settings.get('voiceName'))?.lang || 'pl';
    return lang.startsWith('pl') ? 'Białe dają mata w dwóch ruchach. Znajdziesz go?' : 'White mates in two moves. Can you find it?';
}
let listening = false;
async function listenVoice() {
    if (listening) { listening = false; stopVoice(); return; }
    if (!useEspeak() && !synth) return toast('Ta przeglądarka nie ma lektora', { error: true });
    listening = true;
    if (useEspeak()) toast('Przygotowuję głos…');
    await sayOnce(sampleText(), { force: true });
    listening = false;
}
function listenClip() {
    if (clipEl) return stopClip();
    if (!clipUrl('voice-clip')) return toast('Najpierw wybierz plik wstawki');
    stopVoice();
    playClip();
}

export function initVoice() {
    const refreshVoices = () => {
        dynamicOptions.voiceName = () => {
            const list = voices();
            if (!list.length) return [{ value: '', label: 'Głos domyślny przeglądarki' }];
            return list.map(v => ({ value: v.name, label: `${v.name} (${v.lang})` }));
        };
        if (!settings.get('voiceName')) { const first = voices()[0]; if (first) settings.set('voiceName', first.name); }
    };
    refreshVoices();
    synth?.addEventListener?.('voiceschanged', refreshVoices);

    infoProviders['voice-times'] = () => {
        const words = wordCount(settings.get('voiceText'));
        const v = voiceSeconds();
        const g = timeline.length * BASE_DELAY_MS / 1000 / settings.get('speed');
        return t('Tekst: {w} słów ≈ {v}. Partia: {p} półruchów ≈ {g} przy szybkości {s}×.', { w: words, v: fmtDuration(v), p: timeline.length, g: fmtDuration(g), s: settings.get('speed').toFixed(2) });
    };
    settings.on(['voiceText', 'wpm', 'voiceRate', 'speed'], () => bus.emit('info:refresh'));
    bus.on('action:sync-speed', syncSpeed);
    bus.on('action:listen-voice', listenVoice);
    bus.on('action:listen-clip', listenClip);
    bus.on('sheet:closed', () => { if (listening || (clipEl && !player.playing)) { listening = false; stopVoice(); } });

    // start po intro (player:go); pauza wstrzymuje lektora i wznawia od miejsca przerwania, koniec partii pozwala mu dokończyć
    bus.on("player:go", ({ resume }) => { resume ? resumeVoice() : startVoice(); });
    bus.on("player", ({ playing, reason }) => {
        if (playing) return;
        if (reason === "manual") pauseVoice();
        else if (reason !== "end") stopVoice();
    });
    // wstępne ładowanie silnika, gdy jest wybrany (ok. 5 MB, tylko raz)
    settings.on(['voiceEngine', 'voiceEnabled', 'voicePiper'], () => { if (useEspeak() && settings.get('voiceEnabled')) builtinLoad().then(prewarm).catch(() => {}); }, { run: true });
    settings.on('subtitlesEnabled', (on) => { document.body.classList.toggle('subs-on', on); if (!on) showSubtitle(''); }, { run: true });
    window.addEventListener('pagehide', stopVoice);
}

// synteza z wyprzedzeniem, żeby komentarz padał od razu po ruchu
export async function prepareSpeech(texts) {
    if (!useEspeak()) return;
    try {
        await builtinLoad();
        for (const text of new Set(texts)) await builtinSynth(text, settings.get('voiceRate'));
    } catch (e) { console.warn('lektor', e); }
}

// jedno zdanie poza partią (nagłówek filmu, komentator); czyta przy włączonym lektorze albo gdy force
export async function sayOnce(text, { force = false } = {}) {
    stopVoice();
    if ((!force && !settings.get('voiceEnabled')) || !text.trim()) return;
    const my = token;
    try {
        if (useEspeak()) {
            await builtinLoad();
            const buf = await builtinSynth(text, settings.get('voiceRate'));
            if (my === token) { speaking(true); await playBuffer(buf, settings.get('voiceVolume')); speaking(false); }
        } else if (synth) {
            await new Promise((resolve) => {
                const u = new SpeechSynthesisUtterance(text);
                const voice = voices().find(v => v.name === settings.get('voiceName'));
                if (voice) { u.voice = voice; u.lang = voice.lang; }
                u.rate = settings.get('voiceRate');
                u.volume = settings.get('voiceVolume');
                u.onstart = () => speaking(true);
                u.onend = u.onerror = () => { speaking(false); resolve(); };
                setTimeout(resolve, Math.max(8000, text.length * 150));
                synth.speak(u);
            });
        }
    } catch (e) { console.warn('lektor', e); }
}
