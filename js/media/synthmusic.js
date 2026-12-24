// Muzyka generowana przez aplikację (bez plików): opis utworów i ich synteza.


// chords: akordy w numerach MIDI (jeden na takt); melody: indeksy dźwięków akordu na szesnastki (null = pauza, +3 = oktawa wyżej)
const _ = null;
const TRACKS = {
    lofi: {
        label: 'Lo-fi', bpm: 76, chords: [[50, 53, 57, 60], [43, 47, 50, 53], [48, 52, 55, 59], [45, 48, 52, 55]],
        melody: [3, _, _, 4, _, _, 5, _, _, _, 4, _, 3, _, _, _], kick: [0, 7, 8], snare: [4, 12], hat: [2, 6, 10, 14], wave: 'triangle', pad: 'sine'
    },
    calm: {
        label: 'Spokojne pianino', bpm: 66, chords: [[48, 52, 55, 60], [45, 48, 52, 57], [41, 45, 48, 53], [43, 47, 50, 55]],
        melody: [0, _, 1, _, 2, _, 3, _, 4, _, 3, _, 2, _, 1, _], wave: 'triangle', pad: 'sine'
    },
    classical: {
        label: 'Klasyczne arpeggia', bpm: 92, chords: [[48, 52, 55], [50, 53, 57], [47, 50, 55], [48, 52, 57], [45, 48, 52], [41, 45, 50], [43, 47, 53], [48, 52, 55]],
        melody: [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3], wave: 'triangle'
    },
    epic: {
        label: 'Epicka bitwa', bpm: 100, chords: [[38, 50, 53, 57], [34, 46, 50, 53], [41, 48, 53, 57], [36, 48, 52, 55]],
        melody: [3, _, 3, _, 4, _, 3, 3, 5, _, 4, _, 3, _, 4, _], kick: [0, 3, 6, 8, 11, 14], snare: [4, 12], hat: [], wave: 'sawtooth', pad: 'sawtooth'
    },
    suspense: {
        label: 'Napięcie', bpm: 84, chords: [[36, 48, 51, 55], [36, 49, 52, 55], [36, 48, 51, 56], [35, 47, 50, 55]],
        melody: [0, _, _, _, 0, _, _, _, 0, _, _, _, 0, _, 5, _], kick: [0, 2], wave: 'square', pad: 'sawtooth'
    },
    retro: {
        label: 'Retro 8-bit', bpm: 128, chords: [[48, 52, 55, 60], [53, 57, 60, 65], [55, 59, 62, 67], [53, 57, 60, 65]],
        melody: [3, _, 4, 5, _, 4, 3, _, 6, _, 5, 4, 3, 4, 5, _], kick: [0, 4, 8, 12], snare: [4, 12], hat: [2, 6, 10, 14], wave: 'square'
    },
    ambient: {
        label: 'Kosmiczny ambient', bpm: 50, chords: [[48, 55, 59, 64], [45, 52, 55, 60], [41, 48, 52, 57], [43, 50, 57, 59]],
        melody: [_, _, _, _, 6, _, _, _, _, _, 5, _, _, _, _, _], wave: 'sine', pad: 'sine', barsPerChord: 2
    },
    jazz: {
        label: 'Jazzowy klub', bpm: 112, chords: [[50, 53, 57, 60], [43, 53, 59, 62], [48, 52, 55, 59], [45, 49, 55, 58]],
        melody: [3, _, _, 4, 5, _, _, _, 6, _, 4, _, _, 3, _, _], kick: [0, 8], hat: [0, 4, 6, 8, 12, 14], bass: 'walk', wave: 'triangle', pad: 'triangle'
    },
    drive: {
        label: 'Elektroniczny rytm', bpm: 122, chords: [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]],
        melody: [3, _, 4, _, 5, _, 4, _, 3, _, 4, _, 6, _, 5, _], kick: [0, 4, 8, 12], hat: [2, 6, 10, 14], snare: [4, 12], bass: 'pulse', wave: 'sawtooth'
    }
};

export const SYNTH_TRACKS = Object.entries(TRACKS).map(([id, t]) => ({ id: `synth:${id}`, label: t.label }));

// Utwór jest liczony raz do bufora i odtwarzany jak zwykły plik. Synteza na żywo przeciążała telefon
// (trzaski i syczenie); tu nie ma żadnych próbek szumu ani pogłosu, a pętla zamyka się bez szwu.
const RATE = 32000, TABLE = 2048;

const wavetable = (harmonics) => {
    const table = Float32Array.from({ length: TABLE }, (_, i) =>
        harmonics.reduce((s, [n, a]) => s + a * Math.sin(2 * Math.PI * n * i / TABLE), 0));
    const peak = table.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    return table.map(v => v / peak);
};
let waves = null;
const buildWaves = () => ({
    sine: wavetable([[1, 1]]),
    triangle: wavetable([[1, 1], [3, -1 / 9], [5, 1 / 25]]),
    square: wavetable([[1, 1], [3, .28], [5, .12]]),
    sawtooth: wavetable([[1, 1], [2, .4], [3, .22], [4, .12], [5, .07]])
});

const freq = (n) => 440 * 2 ** ((n - 69) / 12);
const gain = (db) => 10 ** (db / 20);

// dodaje nutę do bufora; to, co wystaje poza koniec, wraca na początek pętli
function note(buf, table, at, hz, len, { a = .008, d = .3, s = .1, r = .3 }, level, hzEnd = hz, sweep = .03) {
    const start = Math.round(at * RATE), total = Math.round((len + r) * RATE);
    let phase = 0, env = 0, held = 0;
    for (let i = 0; i < total; i++) {
        const t = i / RATE;
        if (t < len) held = env = t < a ? t / a : s + (1 - s) * Math.exp(-3 * (t - a) / d);
        else env = held * (1 - (t - len) / r) ** 2;
        const f = hz === hzEnd ? hz : hzEnd + (hz - hzEnd) * Math.exp(-t / sweep);
        phase = (phase + f * TABLE / RATE) % TABLE;
        const k = phase | 0, x = phase - k;
        buf[(start + i) % buf.length] += (table[k] + (table[(k + 1) % TABLE] - table[k]) * x) * env * level;
    }
}

export function renderTrack(id) {
    const def = TRACKS[id.replace('synth:', '')];
    waves ||= buildWaves();
    const sixteenth = 60 / def.bpm / 4, barsPerChord = def.barsPerChord || 1;
    const steps = def.chords.length * barsPerChord * 16;
    const dry = new Float32Array(Math.round(steps * sixteenth * RATE));
    const soft = def.wave === 'triangle' || def.wave === 'sine';
    for (let step = 0; step < steps; step++) {
        const s = step % 16, at = step * sixteenth;
        const chord = def.chords[Math.floor(step / 16 / barsPerChord)];
        if (step % (16 * barsPerChord) === 0 && def.pad) {
            for (const n of chord) note(dry, waves[def.pad], at, freq(n), sixteenth * 16 * barsPerChord * .95,
                { a: .6, d: .5, s: .6, r: 1.2 }, gain(def.pad === 'sawtooth' ? -28 : -20));
        }
        const bass = (n, len) => note(dry, waves.triangle, at, freq(n - 12), len, { a: .01, d: .4, s: .3, r: .3 }, gain(-10));
        if (def.bass === 'walk') { if (s % 4 === 0) bass(chord[(s / 4) % chord.length], sixteenth * 3); }
        else if (def.bass === 'pulse') { if (s % 2 === 0) bass(chord[0], sixteenth); }
        else if (s === 0) bass(chord[0], sixteenth * 10);
        const m = def.melody[s];
        if (m !== null) note(dry, waves[def.wave], at, freq(chord[m % chord.length] + 12 * (1 + Math.floor(m / chord.length))), sixteenth * 2,
            { a: .008, d: .3, s: .08, r: .6 }, gain(soft ? -12 : -20) * .8);
        if (def.kick?.includes(s)) note(dry, waves.sine, at, 130, .25, { a: .003, d: .25, s: 0, r: .05 }, gain(-9), 45);
        if (def.snare?.includes(s)) note(dry, waves.sine, at, 280, .1, { a: .002, d: .09, s: 0, r: .03 }, gain(-18), 190, .01);
        if (def.hat?.includes(s)) note(dry, waves.sine, at, 2093, .025, { a: .002, d: .025, s: 0, r: .01 }, gain(-32));
    }
    // delikatne echo (dwa przebiegi, żeby ogon przechodził przez początek pętli)
    const out = Float32Array.from(dry), delay = Math.round(sixteenth * 3 * RATE);
    for (let pass = 0; pass < 2; pass++) {
        for (let i = 0; i < out.length; i++) out[i] = dry[i] + .2 * out[(i - delay + out.length) % out.length];
    }
    const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    const scale = peak > .8 ? .8 / peak : 1;
    return out.map(v => v * scale);
}

function toWav(samples) {
    const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
    const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF'); view.setUint32(4, 36 + samples.length * 2, true); text(8, 'WAVEfmt ');
    view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
    view.setUint32(24, RATE, true); view.setUint32(28, RATE * 2, true); view.setUint16(32, 2, true); view.setUint16(34, 16, true);
    text(36, 'data'); view.setUint32(40, samples.length * 2, true);
    samples.forEach((v, i) => view.setInt16(44 + i * 2, v * 32767, true));
    return new Blob([view], { type: 'audio/wav' });
}

const urls = new Map();

// zwraca element <audio>; play() czeka, aż utwór będzie policzony
export function createSynthTrack(id) {
    if (!TRACKS[id.replace('synth:', '')]) return null;
    const audio = new Audio();
    audio.loop = true;
    let wanted = false;
    const ready = new Promise((resolve) => setTimeout(() => {
        if (!urls.has(id)) urls.set(id, URL.createObjectURL(toWav(renderTrack(id))));
        audio.src = urls.get(id);
        resolve();
    }, 0));
    const play = audio.play.bind(audio), pause = audio.pause.bind(audio);
    audio.play = () => { wanted = true; return ready.then(() => (wanted ? play() : undefined)); };
    audio.pause = () => { wanted = false; pause(); };
    return audio;
}
