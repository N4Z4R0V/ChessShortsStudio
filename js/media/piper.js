// Neuralny lektor Piper: synteza w Web Workerze (lib/piper/worker.js), żeby nie blokować interfejsu i nagrywania.
// Modele głosów (ok. 60 MB) pobierane są raz z Hugging Face i zapisywane w pamięci przeglądarki (Cache API).
import { audioContext } from './espeak.js';
import { toast } from '../core/toast.js';
import { PIPER_VOICES } from '../core/config.js';


let worker = null, seq = 0;
const pending = new Map();
const lastPct = new Map();

function getWorker() {
    if (worker) return worker;
    worker = new Worker('lib/piper/worker.js');
    worker.onmessage = (e) => {
        const m = e.data, p = pending.get(m.id);
        if (m.type === 'progress') {
            const pct = m.total ? Math.floor(m.loaded / m.total * 10) * 10 : 0;   // co 10%
            if (pct !== lastPct.get(m.id) && pct < 100) { lastPct.set(m.id, pct); toast('Pobieranie głosu: {p}% (jednorazowo)', { vars: { p: pct } }); }
            return;
        }
        if (!p) return;
        pending.delete(m.id);
        if (m.type === 'error') p.reject(new Error(m.message)); else p.resolve(m);
    };
    worker.onerror = (e) => { console.warn('Piper worker', e.message); for (const [, p] of pending) p.reject(new Error(e.message)); pending.clear(); };
    return worker;
}

function call(msg) {
    const id = ++seq;
    return new Promise((resolve, reject) => { pending.set(id, { resolve, reject }); getWorker().postMessage({ ...msg, id }); });
}

const voiceInfo = (voiceId) => PIPER_VOICES[voiceId] || PIPER_VOICES['pl_PL-gosia-medium'];

export const loadPiper = (voiceId) => call({ cmd: 'load', voiceId, path: voiceInfo(voiceId).path });

export async function synthesizePiper(text, voiceId, rate) {
    const r = await call({ cmd: 'synth', text, voiceId, path: voiceInfo(voiceId).path, rate });
    const ctx = audioContext();
    const buf = ctx.createBuffer(1, r.samples.length, r.sampleRate);
    buf.copyToChannel(r.samples, 0);
    return buf;
}
