// Atmosfera w tle, syntezowana w Tone.js. startAmbience() zwraca { setVolume(dB), stop() }.
const Tone = window.Tone;

export const AMBIENCE_OPTIONS = [
    ['drone', 'Drone (kosmos)'], ['rain', 'Deszcz'], ['storm', 'Burza'], ['wind', 'Wiatr'], ['ocean', 'Fale morskie'],
    ['fire', 'Kominek'], ['forest', 'Las z ptakami'], ['night', 'Noc ze świerszczami'], ['cafe', 'Kawiarnia'],
    ['clock', 'Zegar turniejowy'], ['heartbeat', 'Bicie serca'], ['vinyl', 'Winyl (lo-fi)']
];

const rnd = (a, b) => a + Math.random() * (b - a);

export function startAmbience(theme, volumeDb) {
    const out = new Tone.Volume(volumeDb - 8).toDestination();
    const nodes = [out], timers = [];
    let alive = true;
    const keep = (n) => { nodes.push(n); return n; };

    const bed = (color, type, freq, gainDb = 0) => {
        const filter = keep(new Tone.Filter(freq, type));
        const gain = keep(new Tone.Volume(gainDb));
        const noise = keep(new Tone.Noise(color));
        noise.chain(filter, gain, out);
        noise.start();
        return { filter, gain };
    };
    // powtarzaj fn w losowych odstępach (sekundy)
    const every = (min, max, fn) => {
        const i = timers.length;
        const tick = () => {
            if (!alive) return;
            try { fn(Tone.now() + 0.05); } catch { /* nakładające się zdarzenia pomijamy */ }
            timers[i] = setTimeout(tick, rnd(min, max) * 1000);
        };
        timers.push(setTimeout(tick, rnd(0, min) * 1000));
    };
    const blip = (type, envelope, gainDb = 0) => {
        const gain = keep(new Tone.Volume(gainDb));
        gain.connect(out);
        return keep(new Tone.Synth({ oscillator: { type }, envelope })).connect(gain);
    };
    const burst = (color, decay, type, freq, gainDb = 0, attack = 0.001) => {
        const filter = keep(new Tone.Filter(freq, type));
        const gain = keep(new Tone.Volume(gainDb));
        filter.chain(gain, out);
        return keep(new Tone.NoiseSynth({ noise: { type: color }, envelope: { attack, decay, sustain: 0, release: 0.05 } })).connect(filter);
    };
    // powolne falowanie głośności
    const swell = (target, period, low, high) => {
        const lfo = keep(new Tone.LFO(1 / period, low, high));
        lfo.connect(target.volume);
        lfo.start();
    };

    switch (theme) {
        case 'drone': {
            const s = keep(new Tone.PolySynth(Tone.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 3, decay: 1, sustain: 1, release: 4 } }));
            s.connect(out);
            s.triggerAttack(['C2', 'G2', 'D3']);
            break;
        }
        case 'rain': bed('pink', 'lowpass', 1800); break;
        case 'wind': swell(bed('brown', 'lowpass', 500, 4).gain, 9, -8, 6); break;
        case 'vinyl': {
            bed('white', 'highpass', 4000, -14);
            const crackle = burst('white', 0.006, 'highpass', 2000, 2);
            every(0.08, 0.6, (t) => crackle.triggerAttackRelease(0.005, t, rnd(0.2, 1)));
            break;
        }
        case 'storm': {
            bed('pink', 'lowpass', 2500);
            const thunder = burst('brown', 3.5, 'lowpass', 220, 14, 0.15);
            every(7, 18, (t) => thunder.triggerAttackRelease(3, t));
            break;
        }
        case 'ocean': swell(bed('pink', 'lowpass', 700, 0).gain, 8, -18, 4); break;
        case 'fire': {
            bed('brown', 'lowpass', 350, 2);
            const pop = burst('white', 0.015, 'bandpass', 1800, 4);
            every(0.05, 0.45, (t) => pop.triggerAttackRelease(0.01, t, rnd(0.2, 1)));
            break;
        }
        case 'forest': {
            bed('pink', 'lowpass', 500, -10);
            const bird = blip('sine', { attack: 0.01, decay: 0.08, sustain: 0.3, release: 0.05 }, -1);
            every(0.8, 3.5, (t) => {
                const base = rnd(2200, 4200), chirps = Math.round(rnd(2, 5));
                for (let i = 0; i < chirps; i++) {
                    const at = t + i * 0.13;
                    bird.triggerAttackRelease(base, 0.07, at, rnd(0.3, 0.8));
                    bird.frequency.setValueAtTime(base, at);
                    bird.frequency.exponentialRampToValueAtTime(base * rnd(0.75, 1.35), at + 0.07);
                }
            });
            break;
        }
        case 'night': {
            bed('brown', 'lowpass', 300, -4);
            const cricket = blip('triangle', { attack: 0.003, decay: 0.02, sustain: 0.4, release: 0.02 }, -10);
            every(0.5, 0.9, (t) => { for (let i = 0; i < 6; i++) cricket.triggerAttackRelease(4300, 0.02, t + i * 0.05); });
            break;
        }
        case 'cafe': {
            // gwar rozmów: kilka falujących pasm szumu i brzęk filiżanek
            [[350, 2.3], [700, 1.7], [1100, 3.1]].forEach(([f, p]) => swell(bed('pink', 'bandpass', f).gain, p, -10, 2));
            const cup = blip('sine', { attack: 0.001, decay: 0.25, sustain: 0, release: 0.2 }, -14);
            every(2, 7, (t) => cup.triggerAttackRelease(rnd(2000, 3200), 0.1, t));
            break;
        }
        case 'clock': {
            const tick = burst('white', 0.02, 'bandpass', 2600, 8);
            let n = 0;
            every(1, 1, (t) => tick.triggerAttackRelease(0.015, t, n++ % 2 ? 0.6 : 1));
            break;
        }
        case 'heartbeat': {
            const heart = keep(new Tone.MembraneSynth({ pitchDecay: 0.05, octaves: 3, envelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.1 } }));
            heart.connect(out);
            every(1, 1, (t) => { heart.triggerAttackRelease(55, '8n', t); heart.triggerAttackRelease(48, '8n', t + 0.28, 0.7); });
            break;
        }
    }

    return {
        setVolume(dbValue) { out.volume.value = dbValue - 8; },
        stop() {
            alive = false;
            timers.forEach(clearTimeout);
            for (const n of nodes.slice().reverse()) { try { n.dispose(); } catch { /* już zwolniony */ } }
        }
    };
}
