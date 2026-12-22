// Nagrywanie wideo: getDisplayMedia (bieżąca karta) + opcjonalny mikrofon, miks w AudioContext, MediaRecorder.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { sleep, downloadBlob } from '../core/util.js';
import { toast } from '../core/toast.js';
import { t } from '../core/i18n.js';
import { timeline, go, session, setMode } from '../app/session.js';
import { player } from '../app/player.js';
import { closeSheet } from '../ui/sheet.js';
import { whenEnded } from './cinematic.js';
import { stopAllAudio } from "./audio.js";
import { stopVoice } from "./voice.js";
import { beginMix, endMix } from "./mixbus.js";

const BITRATES = { standard: 5e6, high: 8e6, veryhigh: 16e6, ultra: 25e6 };
const MIMES = ['video/mp4;codecs=avc1,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];

let active = null;    // { recorder, cleanup, cancelled }
let counting = null;  // { cancel }

export const isRecording = () => !!active || !!counting;

function release(res) {
    if (!res) return;
    res.recorder && res.recorder.state !== 'inactive' && (() => { try { res.recorder.stop(); } catch { /* już zatrzymany */ } })();
    res.streams?.forEach(s => s.getTracks().forEach(t => { t.onended = null; t.stop(); }));
    res.ctx?.close().catch(() => {});
    if (res.mixed) endMix();
    res.cleanup?.();
    document.body.classList.remove('is-recording');
    document.getElementById('rec-dot')?.classList.remove('show');
}

function countdown(seconds, abortSignal) {
    const box = document.getElementById('countdown');
    return new Promise((resolve) => {
        let n = seconds;
        const tick = () => {
            if (abortSignal.aborted) { box.classList.remove('show'); resolve(false); return; }
            if (n <= 0) { box.classList.remove('show'); resolve(true); return; }
            box.innerHTML = `${n}<small>${t('Nagrywanie rozpocznie się za chwilę · Esc anuluje')}</small>`;
            box.classList.add('show');
            n--; setTimeout(tick, 1000);
        };
        tick();
    });
}

// zwykłe nagranie partii; inne filmy (np. z zadania) podają własny przebieg
const gameJob = {
    check: () => { if (timeline.length) return true; toast('Najpierw wczytaj partię (PGN)', { error: true }); return false; },
    before: () => { if (session.mode !== 'analyze') setMode('analyze', { keepGame: true }); player.stop(); },
    prepare: () => { if (settings.get('recAutoRestart')) go(-1, { animate: false }); },
    // koniec: partia + outro + chwila ciszy
    play: () => new Promise((resolve) => {
        const off = bus.on('player', ({ playing, reason }) => {
            if (playing || reason !== 'end') return;
            off();
            whenEnded().then(resolve);
        });
        player.start();
    })
};

export async function startRecording(job = gameJob) {
    if (isRecording()) return;
    if (!navigator.mediaDevices?.getDisplayMedia || typeof MediaRecorder === 'undefined') { toast('Ta przeglądarka nie obsługuje nagrywania ekranu', { error: true }); return; }
    if (!job.check()) return;
    closeSheet();
    job.before();

    const abort = new AbortController();
    const res = { streams: [], ctx: null, recorder: null, cleanup: job.cleanup };
    counting = { cancel: () => abort.abort() };

    try {
        const screen = settings.get("recSource") === "screen";
        const display = await navigator.mediaDevices.getDisplayMedia(screen
            ? { video: { frameRate: 60, displaySurface: "monitor" }, audio: true, systemAudio: "include", preferCurrentTab: false }
            : { video: { frameRate: 60 }, audio: false, preferCurrentTab: true, selfBrowserSurface: "include" });
        res.streams.push(display);

        let mic = null;
        if (settings.get("recMic")) {
            const deviceId = settings.get("recMicDevice");
            try {
                mic = await navigator.mediaDevices.getUserMedia({ audio: { ...(deviceId ? { deviceId: { exact: deviceId } } : {}), echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
                res.streams.push(mic);
            } catch { toast("Nie można użyć wejścia audio", { error: true }); }
        }

        const stream = new MediaStream(display.getVideoTracks());
        if (!screen) {
            // tryb „karta”: własny miks dźwięku aplikacji (muzyka, ruchy, efekty, lektor eSpeak) + opcjonalne wejście audio
            const tracks = await beginMix(mic);
            res.mixed = true;
            tracks.forEach(tr => stream.addTrack(tr));
        } else {
            // tryb „cały ekran”: dźwięk systemu z przeglądarki (nagrywa też głosy systemowe)
            const tabAudio = display.getAudioTracks();
            const useTab = tabAudio.length && !settings.get('recPreventEcho');
            if (useTab && !mic) tabAudio.forEach(tr => stream.addTrack(tr));
            else if (useTab || mic) {
                res.ctx = new AudioContext();
                await res.ctx.resume().catch(() => {});
                const dest = res.ctx.createMediaStreamDestination();
                const master = res.ctx.createGain(); master.gain.value = 0.7; master.connect(dest);
                if (useTab) res.ctx.createMediaStreamSource(new MediaStream(tabAudio)).connect(master);
                if (mic) res.ctx.createMediaStreamSource(mic).connect(master);
                dest.stream.getAudioTracks().forEach(t => stream.addTrack(t));
            }
            if (!useTab && !mic) toast(tabAudio.length ? 'Nagrywam bez dźwięku (włączone: tylko wejście audio)' : 'Nagrywam bez dźwięku. W oknie wyboru zaznacz „Udostępnij dźwięk systemu”', { error: true });
        }

        display.getVideoTracks()[0].onended = () => { counting ? abort.abort() : finish(); };

        job.prepare();
        const proceed = await countdown(settings.get('recDelay'), abort.signal);
        counting = null;
        if (!proceed) { release(res); toast('Anulowano nagrywanie'); return; }

        const mime = MIMES.find(m => MediaRecorder.isTypeSupported(m)) || '';
        const recorder = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: BITRATES[settings.get('recQuality')] || BITRATES.standard });
        const chunks = [];
        recorder.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
        recorder.onstop = () => {
            const type = recorder.mimeType || mime || 'video/webm';
            const ext = type.includes('mp4') ? 'mp4' : 'webm';
            const blob = new Blob(chunks, { type });
            release(res); active = null;
            if (blob.size) { downloadBlob(blob, `chess_shorts_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.${ext}`); toast('Zapisano nagranie'); }
            else toast('Nagranie jest puste', { error: true });
        };
        res.recorder = recorder;
        const run = active = { res, cancelled: false };

        document.body.classList.add('is-recording');
        if (settings.get('recIndicator')) document.getElementById('rec-dot').classList.add('show');
        recorder.start(1000);
        await sleep(300);
        await job.play();
        if (active !== run) return;   // przerwane wcześniej
        await sleep(1500);
        if (active === run) finish();
    } catch (e) {
        counting = null;
        release(res);
        document.getElementById('countdown').classList.remove('show');
        if (e?.name === 'NotAllowedError') toast('Anulowano wybór ekranu');
        else { console.error(e); toast('Nie udało się rozpocząć nagrywania', { error: true }); }
    }
}

export function finish() {
    if (!active) return;
    const a = active;
    player.stop('manual');
    stopAllAudio();
    stopVoice();
    if (a.res.recorder && a.res.recorder.state !== 'inactive') a.res.recorder.stop();   // onstop zapisze plik i zwolni zasoby
    else { release(a.res); active = null; }
}

export function initRecorder() {
    initAudioInputs();
    bus.on('action:start-recording', () => startRecording());
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (counting) counting.cancel(); else if (active) finish();
    });
}

// ---------------------------------------------------------------- wejścia audio

import { dynamicOptions, infoProviders } from '../ui/settings-sheet.js';
let inputs = [];

async function listInputs() {
    try {
        const all = await navigator.mediaDevices.enumerateDevices();
        inputs = all.filter(d => d.kind === 'audioinput' && d.deviceId !== 'default' && d.deviceId !== 'communications');
    } catch { inputs = []; }
}

export function initAudioInputs() {
    listInputs();
    navigator.mediaDevices?.addEventListener?.('devicechange', listInputs);
    dynamicOptions.recMicDevice = () => [{ value: '', label: 'Domyślne wejście' }, ...inputs.map((d, i) => ({ value: d.deviceId, label: d.label || `Input ${i + 1}` }))];
    infoProviders['rec-audio-help'] = () => 'Tryb „Tylko ta karta” nagrywa dźwięk samej aplikacji: muzykę, ruchy, efekty i lektora eSpeak (bez zaznaczania czegokolwiek w oknie wyboru). Głosy systemowe Windows nie wchodzą do takiego nagrania: użyj lektora eSpeak albo wybierz „Cały ekran” i zaznacz „Udostępnij dźwięk systemu”.';
    bus.on('action:detect-inputs', async () => {
        try {
            const s = await navigator.mediaDevices.getUserMedia({ audio: true });
            s.getTracks().forEach(t => t.stop());
        } catch { toast('Nie można użyć wejścia audio', { error: true }); return; }
        await listInputs();
        bus.emit('settings:rerender');
        toast('Wykryto wejść: {n}', { vars: { n: inputs.length } });
    });
}
