// Dodatkowe zestawy dźwięków ruchów, w całości syntezowane w Tone.js (bez plików).
const Tone = window.Tone;
const SCALE = ['C', 'D', 'E', 'G', 'A', 'C', 'D', 'E'];
const note = (col, oct) => SCALE[col] + (oct + (col > 4 ? 1 : 0));
const synth = (envelope, type = 'sine') => new Tone.PolySynth(Tone.Synth, { oscillator: { type }, envelope });
const membrane = (decay, octaves) => new Tone.MembraneSynth({ pitchDecay: 0.03, octaves, envelope: { attack: 0.001, decay, sustain: 0, release: 0.1 } });
const noise = (decay, type = 'white') => new Tone.NoiseSynth({ noise: { type }, envelope: { attack: 0.001, decay, sustain: 0, release: 0.02 } });

// make(): instrumenty zestawu; play(): dźwięk dla rodzaju ruchu (move/capture/check/mate)
const SETS = {
    marimba: {
        make: () => ({ s: synth({ attack: 0.001, decay: 0.25, sustain: 0, release: 0.1 }) }),
        play({ s }, kind, col, at) {
            const notes = { move: [note(col, 4)], capture: [note(col, 3), note(col, 4)], check: [note(col, 4), 'E6'], mate: ['C4', 'E4', 'G4', 'C5'] }[kind];
            notes.forEach((n, i) => s.triggerAttackRelease(n, '8n', at + i * 0.07));
        }
    },
    bells: {
        make: () => ({ s: new Tone.PolySynth(Tone.FMSynth, { harmonicity: 3.01, modulationIndex: 10, envelope: { attack: 0.001, decay: 1.1, sustain: 0, release: 0.8 } }) }),
        play({ s }, kind, col, at) {
            const notes = { move: [note(col, 5)], capture: [note(col, 4), note(col, 5)], check: ['B5', 'F6'], mate: ['C5', 'G5', 'C6'] }[kind];
            notes.forEach((n, i) => s.triggerAttackRelease(n, '8n', at + i * 0.12, 1));
        }
    },
    retro: {
        make: () => ({ s: synth({ attack: 0.001, decay: 0.1, sustain: 0, release: 0.02 }, 'square') }),
        play({ s }, kind, col, at) {
            const notes = { move: [note(col, 4)], capture: ['G3', 'C3'], check: ['C5', 'C6', 'C5'], mate: ['G5', 'E5', 'C5', 'G4', 'C4'] }[kind];
            notes.forEach((n, i) => s.triggerAttackRelease(n, '32n', at + i * 0.08, 0.4));
        }
    },
    drums: {
        make: () => { const k = { kick: membrane(0.3, 6), snare: noise(0.14), hat: noise(0.04) }; k.kick.volume.value = -4; k.snare.volume.value = -3; return k; },
        play(k, kind, col, at) {
            if (kind === 'move') k.kick.triggerAttackRelease(100 + col * 12, '16n', at);
            else if (kind === 'capture') { k.kick.triggerAttackRelease(60, '16n', at); k.snare.triggerAttackRelease('16n', at); }
            else if (kind === 'check') [0, 0.08, 0.16].forEach(d => k.hat.triggerAttackRelease('32n', at + d));
            else { [0, 0.1, 0.2].forEach(d => k.snare.triggerAttackRelease('16n', at + d)); k.kick.triggerAttackRelease(45, '2n', at + 0.32); }
        }
    },
    harp: {
        make: () => ({ s: synth({ attack: 0.002, decay: 0.9, sustain: 0, release: 0.6 }, 'triangle') }),
        play({ s }, kind, col, at) {
            const notes = { move: [note(col, 4), note((col + 2) % 8, 4)], capture: ['A4', 'E4', 'C4'], check: ['E4', 'B4', 'E5', 'B5'], mate: ['C4', 'E4', 'G4', 'C5', 'E5', 'G5'] }[kind];
            notes.forEach((n, i) => s.triggerAttackRelease(n, '4n', at + i * 0.05, 0.7));
        }
    },
    wood: {
        make: () => ({ tap: noise(0.03, 'pink'), knock: membrane(0.08, 1.5) }),
        play({ tap, knock }, kind, col, at) {
            const hits = { move: 1, capture: 2, check: 3, mate: 4 }[kind];
            for (let i = 0; i < hits; i++) {
                tap.triggerAttackRelease('32n', at + i * 0.09);
                knock.triggerAttackRelease(kind === 'mate' && i === 3 ? 90 : 190 + col * 8, '32n', at + i * 0.09);
            }
        }
    },
    water: {
        make: () => ({ s: new Tone.Synth({ oscillator: { type: 'sine' }, envelope: { attack: 0.005, decay: 0.14, sustain: 0, release: 0.05 } }) }),
        play({ s }, kind, col, at) {
            const drops = { move: 1, capture: 2, check: 3, mate: 5 }[kind];
            for (let i = 0; i < drops; i++) {
                const t = at + i * 0.11, f = (kind === 'capture' ? 350 : 600) + col * 60 - i * 40;
                s.triggerAttackRelease(f, '32n', t);
                s.frequency.setValueAtTime(f, t);
                s.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.09);
            }
        }
    }
};

export const SOUND_SET_OPTIONS = [['marimba', 'Marimba'], ['bells', 'Dzwonki'], ['retro', 'Retro 8-bit'], ['drums', 'Perkusja'], ['harp', 'Harfa'], ['wood', 'Stukanie'], ['water', 'Krople wody']];

const built = {};
let output = null;

export function playSoundSet(name, kind, col, volumeDb) {
    const set = SETS[name];
    if (!set || !Tone) return false;
    if (!output) output = new Tone.Volume(volumeDb).toDestination();
    output.volume.value = volumeDb;
    if (!built[name]) {
        built[name] = set.make();
        Object.values(built[name]).forEach(i => i.connect(output));
    }
    try { set.play(built[name], kind, col, Tone.now()); } catch { /* dwa ruchy w tej samej chwili: pomijamy drugi dźwięk */ }
    return true;
}

// Zestawy z gotowych nagrań (sharechess.github.io); autorzy: assets/audio/sharechess/LICENSES.md
const dir = (name) => `assets/audio/sharechess/${name}.mp3`;
const themed = (move, capture, extra = {}) => ({ move: dir(move), capture: dir(capture), check: dir('hit'), mate: dir('checkmate'), enpassant: dir('en-passant'), ...extra });
export const FILE_SETS = {
    'sc-wood': { move: dir('move'), capture: dir('snap'), check: dir('swap'), mate: dir('rewind'), credit: 'egomassive, RonaldVanWonderen (freesound.org), CC BY 3.0' },
    'sc-toy': themed('toy-move', 'toy-take', { credit: 'kwahmah_02 (freesound.org), CC BY 3.0' }),
    'sc-brick': themed('brick-move', 'brick-take', { castle: dir('brick-castle'), credit: 'Benboncan (freesound.org), CC BY 3.0' }),
    'sc-horsy': themed('horsy-move', 'horsy-take'),
    'sc-cone': themed('cone-move', 'cone-take'),
    'sc-death': themed('death-move', 'death-take', { credit: 'Herkules92 (freesound.org), CC BY 4.0' }),
    'sc-pipi': themed('pipi-move', 'pipi-take')
};
export const FILE_SET_OPTIONS = [['sc-wood', 'ShareChess'], ['sc-toy', 'Zabawki'], ['sc-brick', 'Klocki'], ['sc-horsy', 'Konik'], ['sc-cone', 'Pachołek'], ['sc-death', 'Mroczny'], ['sc-pipi', 'Chlup']];
