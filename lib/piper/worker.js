// Worker syntezy mowy Piper (VITS, ONNX Runtime Web + fonemizator eSpeak-ng).
// Źródła: @diffusionstudio/vits-web (MIT), onnxruntime-web 1.18.0 (MIT), piper-wasm (GPL). Modele głosów: Hugging Face (rhasspy/piper-voices).
importScripts('ort.min.js', 'piper-glue.js');
const HF = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main';
const base = self.location.href.replace(/[^/]*$/, '');
ort.env.wasm.wasmPaths = base;
ort.env.wasm.numThreads = 1;      // bez COOP/COEP (GitHub Pages) wątki są niedostępne
ort.env.wasm.proxy = false;

const sessions = {};
const post = (m) => self.postMessage(m);

async function cachedFetch(url, id, progressKey) {
    const cache = await caches.open('css-piper-models');
    let res = await cache.match(url);
    if (res) return res;
    res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + url);
    const total = +(res.headers.get('Content-Length') || 0);
    const reader = res.body.getReader(); const chunks = []; let loaded = 0;
    for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value); loaded += value.length;
        if (progressKey) post({ type: 'progress', id, loaded, total });
    }
    const out = new Response(new Blob(chunks), { headers: { 'Content-Type': res.headers.get('Content-Type') || 'application/octet-stream' } });
    await cache.put(url, out.clone());
    return out;
}

function getVoice(voiceId, path, id) {
    // jedna obietnica na głos: równoczesne „load” i „synth” nie ładują modelu dwa razy
    if (!sessions[voiceId]) {
        sessions[voiceId] = (async () => {
            const cfg = await (await cachedFetch(`${HF}/${path}.json`, id)).json();
            const model = await (await cachedFetch(`${HF}/${path}`, id, true)).arrayBuffer();
            return { cfg, session: await ort.InferenceSession.create(model) };
        })().catch((e) => { delete sessions[voiceId]; throw e; });
    }
    return sessions[voiceId];
}

function phonemize(text, espeakVoice) {
    return new Promise(async (resolve, reject) => {
        try {
            const mod = await self.createPiperPhonemize({
                print: (l) => resolve(JSON.parse(l).phoneme_ids),
                printErr: (l) => { if (!/^\s*$/.test(l)) console.warn('phonemize', l); },
                locateFile: (f) => base + (f.endsWith('.wasm') ? 'piper_phonemize.wasm' : f.endsWith('.data') ? 'piper_phonemize.data' : f)
            });
            mod.callMain(['-l', espeakVoice, '--input', JSON.stringify([{ text: text.trim() }]), '--espeak_data', '/espeak-ng-data']);
        } catch (e) { reject(e); }
    });
}

async function synth({ id, text, voiceId, path, rate }) {
    const { cfg, session } = await getVoice(voiceId, path, id);
    const ids = await phonemize(text, cfg.espeak.voice);
    const feeds = {
        input: new ort.Tensor('int64', ids, [1, ids.length]),
        input_lengths: new ort.Tensor('int64', [ids.length]),
        scales: new ort.Tensor('float32', [cfg.inference.noise_scale, cfg.inference.length_scale / rate, cfg.inference.noise_w])
    };
    if (Object.keys(cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', [0]);
    const { output } = await session.run(feeds);
    const data = new Float32Array(output.data);
    post({ type: 'done', id, samples: data, sampleRate: cfg.audio.sample_rate });
}

self.onmessage = (e) => {
    const m = e.data;
    if (m.cmd === 'synth') synth(m).catch((err) => post({ type: 'error', id: m.id, message: String(err && err.message || err) }));
    else if (m.cmd === 'load') getVoice(m.voiceId, m.path, m.id).then(() => post({ type: 'loaded', id: m.id })).catch((err) => post({ type: 'error', id: m.id, message: String(err && err.message || err) }));
};
