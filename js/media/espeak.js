// Wbudowany silnik mowy (eSpeak przez meSpeak, WASM/asm.js, offline).
// Dźwięk idzie przez Web Audio na stronie, więc nagranie karty (getDisplayMedia) go przechwytuje —
// w odróżnieniu od speechSynthesis, którego odtwarza system Windows poza przeglądarką.
import { toneContext, outputNode } from './mixbus.js';

let loading = null, me = null, ctx = null;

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

// wspólny kontekst z Tone (dzięki temu lektor trafia do miksu nagrania razem z resztą dźwięku)
export function audioContext() {
    if (!ctx) ctx = toneContext();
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

// odtwarza bufor; Promise kończy się po zakończeniu lub po stopSpeech().
// Pauza zatrzymuje źródło i pamięta miejsce (kontekstu nie wstrzymujemy, bo gra w nim też muzyka).
let cur = null;   // { buffer, volume, source, startedAt, offset, resolve, paused }

// Silniki mowy dają cichy sygnał, więc nawet 100% ginęło pod muzyką. Podnosimy średni poziom,
// a szczyty łagodnie ograniczamy, żeby nic nie trzeszczało.
const boosted = new WeakMap();
export function loudBuffer(buffer) {
    if (boosted.has(buffer)) return boosted.get(buffer);
    const data = buffer.getChannelData(0);
    let sum = 0, n = 0;
    for (const v of data) if (Math.abs(v) > .01) { sum += v * v; n++; }   // pauzy nie liczą się do średniej
    const gain = n ? Math.min(8, Math.max(1, .25 / Math.sqrt(sum / n))) : 1;
    const out = audioContext().createBuffer(1, data.length, buffer.sampleRate);
    const to = out.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
        const v = data[i] * gain, a = Math.abs(v);
        to[i] = a <= .7 ? v : Math.sign(v) * (.7 + .28 * Math.tanh((a - .7) / .28));
    }
    boosted.set(buffer, out);
    return out;
}

function startSource(p) {
    const c = audioContext();
    const s = c.createBufferSource();
    const g = c.createGain(); g.gain.value = p.volume;
    s.buffer = p.buffer; s.connect(g); outputNode(g);
    s.onended = () => { if (p.source === s && !p.paused) { if (cur === p) cur = null; p.resolve(); } };
    p.source = s; p.startedAt = c.currentTime; s.start(0, p.offset);
}

export async function playBuffer(buffer, volume) {
    await window.Tone?.start();
    return new Promise((resolve) => {
        const p = cur = { buffer: loudBuffer(buffer), volume, source: null, startedAt: 0, offset: 0, resolve, paused: false };
        startSource(p);
    });
}

export function pauseSpeech() {
    const p = cur; if (!p || p.paused) return;
    p.paused = true;
    p.offset += audioContext().currentTime - p.startedAt;
    try { p.source.stop(); } catch (_) { /* już zatrzymany */ }
}
export function resumeSpeech() {
    const p = cur; if (!p || !p.paused) return;
    p.paused = false;
    startSource(p);
}
export function stopSpeech() {
    const p = cur; cur = null;
    if (!p) return;
    p.paused = false;
    try { p.source?.stop(); } catch (_) { /* już zatrzymany */ }
    p.resolve();
}
