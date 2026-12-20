// Wbudowany silnik mowy (eSpeak przez meSpeak, WASM/asm.js, offline).
// Dźwięk idzie przez Web Audio na stronie, więc nagranie karty (getDisplayMedia) go przechwytuje —
// w odróżnieniu od speechSynthesis, którego odtwarza system Windows poza przeglądarką.
let loading = null, me = null, ctx = null, src = null;

const BASE = 'lib/mespeak/';
const getText = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.text(); });
const getJson = (u) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); });
const VOICE_FILES = { 'pl': 'voices/pl.json', 'en/en-us': 'voices/en-us.json' };
const loadedVoices = new Set();

// moduły biblioteki są w formacie CommonJS — uruchamiamy je z minimalną atrapą require/module
function runModule(code, requireFn) {
    const m = { exports: {} };
    new Function('module', 'exports', 'require', code)(m, m.exports, requireFn);
    return m.exports;
}

export function loadEspeak() {
    if (!loading) {
        loading = (async () => {
            const [engineSrc, apiSrc, config] = await Promise.all([getText(BASE + 'ESpeak.js'), getText(BASE + 'index.js'), getJson(BASE + 'mespeak_config.json')]);
            const ESpeak = runModule(engineSrc, () => undefined);
            me = runModule(apiSrc, () => ESpeak);
            me.loadConfig(config);
        })().catch((e) => { loading = null; throw e; });
    }
    return loading;
}

async function ensureVoice(lang) {
    if (loadedVoices.has(lang)) return;
    const data = await getJson(BASE + (VOICE_FILES[lang] || VOICE_FILES.pl));
    me.loadVoice(data);
    loadedVoices.add(lang);
}

export function audioContext() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
}

// zamienia zdanie na AudioBuffer
export async function synthesize(text, lang, rate) {
    await loadEspeak();
    await ensureVoice(lang);
    const wav = me.speak(text, { rawdata: 'arraybuffer', voice: lang, speed: Math.round(175 * rate), pitch: 50, amplitude: 100, wordgap: 0 });
    if (!wav) throw new Error('eSpeak: brak danych');
    return audioContext().decodeAudioData(wav.slice(0));
}

// odtwarza bufor; Promise kończy się po zakończeniu lub po stopSpeech()
export function playBuffer(buffer, volume) {
    const c = audioContext();
    if (c.state === 'suspended') c.resume();
    return new Promise((resolve) => {
        const s = c.createBufferSource();
        const g = c.createGain(); g.gain.value = volume;
        s.buffer = buffer; s.connect(g); g.connect(c.destination);
        s.onended = () => { if (src === s) src = null; resolve(); };
        src = s;
        s.start();
    });
}

export const pauseSpeech = () => { ctx?.suspend(); };
export const resumeSpeech = () => { ctx?.resume(); };
export function stopSpeech() {
    const s = src; src = null;
    if (s) { try { s.stop(); } catch (_) { /* już zatrzymany */ } }
    ctx?.resume();
}
