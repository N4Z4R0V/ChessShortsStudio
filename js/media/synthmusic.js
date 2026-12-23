// Muzyka generowana w Tone.js. createSynthTrack() udaje element <audio> (volume, play, pause, paused),
// więc wyciszanie, pauza i wznawianie w audio.js działają tak samo jak dla plików.
const Tone = window.Tone;

const midi = (n) => Tone.Frequency(n, 'midi').toFrequency();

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

export function createSynthTrack(id) {
    const def = TRACKS[id.replace('synth:', '')];
    if (!def || !Tone) return null;

    const master = new Tone.Gain(0).toDestination();
    const reverb = new Tone.Freeverb({ roomSize: 0.7, dampening: 3000, wet: 0.25 }).connect(master);
    const tone = new Tone.Filter(def.wave === 'square' || def.wave === 'sawtooth' ? 2200 : 6000, 'lowpass').connect(reverb);
    const poly = (type, envelope, volume) => new Tone.PolySynth(Tone.Synth, { oscillator: { type }, envelope, volume }).connect(tone);
    const lead = poly(def.wave, { attack: 0.005, decay: 0.3, sustain: 0.08, release: 0.6 }, def.wave === 'triangle' || def.wave === 'sine' ? -12 : -20);
    const pad = def.pad && poly(def.pad, { attack: 0.6, decay: 0.5, sustain: 0.6, release: 1.2 }, def.pad === 'sawtooth' ? -28 : -20);
    const bass = poly('triangle', { attack: 0.01, decay: 0.4, sustain: 0.3, release: 0.3 }, -10);
    const kick = new Tone.MembraneSynth({ envelope: { attack: 0.001, decay: 0.3, sustain: 0, release: 0.1 }, volume: -10 }).connect(master);
    // perkusja wyłącznie z tonów: próbki z szumu brzmiały jak syczenie pod muzyką
    const snare = new Tone.MembraneSynth({ pitchDecay: 0.01, octaves: 1.5, envelope: { attack: 0.001, decay: 0.09, sustain: 0, release: 0.05 }, volume: -18 }).connect(master);
    const hat = new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.001, decay: 0.025, sustain: 0, release: 0.02 }, volume: -30 }).connect(master);

    let step = 0, next = 0, timer = null, volume = 0, disposed = false;
    const barsPerChord = def.barsPerChord || 1;

    function scheduleStep(at, sixteenth) {
        const s = step % 16;
        const chord = def.chords[Math.floor(step / 16 / barsPerChord) % def.chords.length];
        const newChord = step % (16 * barsPerChord) === 0;
        if (newChord && pad) pad.triggerAttackRelease(chord.map(midi), sixteenth * 16 * barsPerChord * 0.95, at);
        if (def.bass === 'walk') { if (s % 4 === 0) bass.triggerAttackRelease(midi(chord[(s / 4) % chord.length] - 12), sixteenth * 3, at); }
        else if (def.bass === 'pulse') { if (s % 2 === 0) bass.triggerAttackRelease(midi(chord[0] - 12), sixteenth, at); }
        else if (s === 0) bass.triggerAttackRelease(midi(chord[0] - 12), sixteenth * 10, at);
        const m = def.melody[s];
        if (m !== null) lead.triggerAttackRelease(midi(chord[m % chord.length] + 12 * (1 + Math.floor(m / chord.length))), sixteenth * 2, at, 0.8);
        if (def.kick?.includes(s)) kick.triggerAttackRelease('C1', '8n', at);
        if (def.snare?.includes(s)) snare.triggerAttackRelease('G3', '16n', at);
        if (def.hat?.includes(s)) hat.triggerAttackRelease('C7', '32n', at);
    }
    // planujemy z zapasem, bo karta w tle budzi timery co ok. 1 s
    function pump() {
        const sixteenth = 60 / def.bpm / 4;
        if (next < Tone.now()) next = Tone.now() + 0.05;
        while (next < Tone.now() + 1.3) {
            try { scheduleStep(next, sixteenth); } catch { /* pojedynczą nutę można pominąć */ }
            next += sixteenth;
            step++;
        }
    }

    return {
        synth: true,
        get volume() { return volume; },
        set volume(v) { volume = v; if (!disposed) master.gain.rampTo(timer ? v : 0, 0.05); },
        get paused() { return !timer; },
        play() {
            if (!timer && !disposed) { next = 0; timer = setInterval(pump, 250); pump(); master.gain.rampTo(volume, 0.05); }
            return Promise.resolve();
        },
        pause() {
            clearInterval(timer);
            timer = null;
            if (!disposed) master.gain.rampTo(0, 0.03);
        },
        dispose() {
            this.pause();
            disposed = true;
            // chwila na wybrzmienie rampy, potem zwalniamy węzły
            setTimeout(() => [lead, pad, bass, kick, snare, hat, tone, reverb, master].forEach(n => n?.dispose()), 100);
        }
    };
}
