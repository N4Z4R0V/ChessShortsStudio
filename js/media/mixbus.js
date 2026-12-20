// Własny miks dźwięku aplikacji na potrzeby nagrania.
// Zamiast polegać na dźwięku karty z getDisplayMedia (który w wielu przeglądarkach bywa niedostępny lub cichy),
// kierujemy cały dźwięk aplikacji (Tone: ruchy/ambient/efekty, muzykę, dźwięki klasyczne, lektora eSpeak)
// także do węzła MediaStreamDestination, a jego ścieżkę dodajemy do nagrania.
let rec = null;   // { ctx, dest, master }

export const toneContext = () => window.Tone.getContext().rawContext;
export const isMixing = () => !!rec;

export async function beginMix(mic) {
    await window.Tone.start();
    const ctx = toneContext();
    if (ctx.state !== 'running') await ctx.resume();
    const dest = ctx.createMediaStreamDestination();
    const master = ctx.createGain(); master.gain.value = 0.85; master.connect(dest);
    window.Tone.getDestination().connect(master);
    if (mic) ctx.createMediaStreamSource(mic).connect(master);
    rec = { ctx, dest, master };
    return dest.stream.getAudioTracks();
}

export function endMix() {
    if (!rec) return;
    const r = rec; rec = null;
    try { window.Tone.getDestination().disconnect(r.master); } catch { /* już odłączony */ }
    try { r.master.disconnect(); } catch { /* już odłączony */ }
}

// element <audio>: podczas nagrywania gra przez miks (nadal słychać go normalnie)
export function tapElement(el) {
    if (!rec || el._tapped) return;
    el._tapped = true;
    const s = rec.ctx.createMediaElementSource(el);
    s.connect(rec.ctx.destination);
    s.connect(rec.master);
}

// węzeł Web Audio: wyjście do głośników i (w trakcie nagrywania) do miksu
export function outputNode(node) {
    const ctx = toneContext();
    node.connect(ctx.destination);
    if (rec) node.connect(rec.master);
}
