// Klient Stockfisha 18 (WASM, lite, jeden wątek) działającego w Web Workerze, protokół UCI.
// Jedno zadanie naraz: ruch komputera ma pierwszeństwo przed analizą dla paska oceny.
import { LEVELS } from '../core/config.js';

const ENGINE_URL = new URL('../../lib/stockfish/stockfish-18-lite-single.js', import.meta.url).href;

let worker = null;
let readyPromise = null;
let ready = false;
let failed = false;
let current = null;   // zadanie, które liczy silnik
let queued = null;    // jedno oczekujące zadanie (nowsze zastępuje starsze)

const send = (cmd) => worker && worker.postMessage(cmd);

function failAll(err) {
    failed = true; ready = false; readyPromise = null;
    current?.reject(err); queued?.reject(err);
    current = queued = null;
    worker?.terminate(); worker = null;
}

function start() {
    if (failed) return Promise.reject(new Error('Silnik niedostępny'));
    if (readyPromise) return readyPromise;
    readyPromise = new Promise((resolve, reject) => {
        let stage = 'uci';
        try { worker = new Worker(ENGINE_URL); } catch (e) { failAll(e); reject(e); return; }
        const timeout = setTimeout(() => { const e = new Error('Przekroczono czas ładowania silnika'); failAll(e); reject(e); }, 30000);
        worker.onerror = (e) => { clearTimeout(timeout); const err = new Error(e.message || 'Błąd silnika'); failAll(err); reject(err); };
        worker.onmessage = (e) => {
            const line = typeof e.data === 'string' ? e.data : '';
            if (stage === 'uci' && line === 'uciok') {
                stage = 'ready';
                send('setoption name Threads value 1');
                send('setoption name Hash value 16');
                send('isready');
            } else if (stage === 'ready' && line === 'readyok') {
                clearTimeout(timeout);
                ready = true;
                worker.onmessage = onLine;
                resolve();
                pump();
            }
        };
        send('uci');
    });
    return readyPromise;
}

function parseScore(line) {
    const m = line.match(/score (cp|mate) (-?\d+)/);
    return m ? (m[1] === 'cp' ? { cp: +m[2] } : { mate: +m[2] }) : null;
}

function onLine(e) {
    const line = typeof e.data === 'string' ? e.data : '';
    if (!current) return;
    if (line.startsWith('info') && / multipv 2 /.test(line)) {
        const s = parseScore(line), pv = / pv (.+)$/.exec(line);
        if (s) current.second = { score: s, pv: pv ? pv[1].trim().split(' ') : [] };
    } else if (line.startsWith('info') && !/multipv [2-9]/.test(line)) {
        const s = parseScore(line);
        if (s) {
            current.score = s;
            const pv = / pv (.+)$/.exec(line);
            if (pv) current.pv = pv[1].trim().split(' ');
        }
    } else if (line.startsWith('bestmove')) {
        const job = current;
        current = null;
        const uci = line.split(' ')[1];
        job.bestmove = uci && uci !== '(none)'
            ? { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined }
            : null;
        job.cancelled ? job.reject(new Error('cancelled')) : job.resolve(job);
        pump();
    }
}

function pump() {
    if (!ready || current || !queued) return;
    current = queued; queued = null;
    const j = current;
    send(`setoption name Skill Level value ${j.skill}`);
    send(`setoption name MultiPV value ${j.multipv || 1}`);
    send(`position fen ${j.fen}`);
    send(j.depth ? `go depth ${j.depth} movetime ${j.movetime}` : `go movetime ${j.movetime}`);
}

function submit(job) {
    return start().then(() => new Promise((resolve, reject) => {
        job.resolve = resolve; job.reject = reject;
        queued?.reject(new Error('cancelled'));
        queued = job;
        if (current && !current.cancelled) {
            // trwającego ruchu komputera analiza nie przerywa
            if (current.kind === 'move' && job.kind === 'eval') { queued = null; reject(new Error('busy')); return; }
            current.cancelled = true;
            send('stop');
        }
        pump();
    }));
}

// ---- API ----

export async function bestMove(fen, level = 3, maxMs = Infinity) {
    const cfg = LEVELS.find(l => l.value === level) || LEVELS[2];
    const job = await submit({ kind: 'move', fen, skill: cfg.skill, movetime: Math.round(Math.min(cfg.movetime, maxMs)) });
    return job.bestmove;
}

// Ocena z punktu widzenia białych: { cp } albo { mate } (mate > 0: białe matują)
export async function evaluate(fen) {
    const job = await submit({ kind: 'eval', fen, skill: 20, movetime: 400, depth: 14 });
    if (!job.score) return null;
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
    const pv = job.pv || [];
    return job.score.mate !== undefined ? { mate: sign * job.score.mate, pv } : { cp: sign * job.score.cp, pv };
}

// dwa najlepsze warianty: [najlepszy, drugi]; drugi = null, gdy jest tylko jeden ruch
export async function evaluateLines(fen) {
    const job = await submit({ kind: 'eval', fen, skill: 20, movetime: 500, depth: 14, multipv: 2 });
    const sign = fen.split(' ')[1] === 'w' ? 1 : -1;
    const white = (score, pv = []) => score.mate !== undefined ? { mate: sign * score.mate, pv } : { cp: sign * score.cp, pv };
    return job.score ? [white(job.score, job.pv), job.second ? white(job.second.score, job.second.pv) : null] : null;
}

export function cancel() {
    queued?.reject(new Error('cancelled')); queued = null;
    if (current && !current.cancelled) { current.cancelled = true; send('stop'); }
}

export const isFailed = () => failed;

// Zapas na wypadek awarii silnika: losowy legalny ruch, z preferencją bić
export function fallbackMove(chess) {
    const moves = chess.moves({ verbose: true });
    if (!moves.length) return null;
    const caps = moves.filter(m => m.captured);
    const pool = caps.length && Math.random() < 0.7 ? caps : moves;
    const m = pool[Math.floor(Math.random() * pool.length)];
    return { from: m.from, to: m.to, promotion: m.promotion };
}
