// Trening: powtarzanie zapisanej partii (wybraną stroną) i zadania szachowe.
// Aplikacja gra ruchy przeciwnika, a zły ruch gracza cofa.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { Timeline } from '../chess/timeline.js';
import { hasMate, forcedAfter, mateKeys, mateLine } from '../chess/mate.js';
import { timeline, session, enterTraining, leaveTraining, playScripted, revertMove, loadPGN } from './session.js';
import { failed, solvedClean, dailySolved } from './progress.js';
import { openingTree, bare } from '../chess/opening.js';

const SOLVED_KEY = 'css.solved.v1';
const DELAY = 650;

let run = null;          // bieżący trening
let timers = [];
let savedOrientation = null;

export const training = () => run;

const later = (fn, ms) => timers.push(setTimeout(fn, ms));
const stopTimers = () => { timers.forEach(clearTimeout); timers = []; };

export function solvedSet() {
    try { return new Set(JSON.parse(localStorage.getItem(SOLVED_KEY) || '[]')); } catch { return new Set(); }
}
function markSolved(id) {
    const set = solvedSet().add(id);
    try { localStorage.setItem(SOLVED_KEY, JSON.stringify([...set])); } catch { /* pełny magazyn */ }
}
export const puzzleId = (p) => `${p.fen.split(' ').slice(0, 2).join(' ')} ${p.line[0]?.san || ''}`;

// ---------------------------------------------------------------- zadania z .json

const toChess = (fen) => { const g = new window.Chess(); return g.load(fen) ? g : null; };

// ruch zapisany jako SAN („Qg7#”) albo UCI („g6g7”)
function playAny(game, text) {
    const uci = /^([a-h][1-8])-?([a-h][1-8])=?([qrbnQRBN])?$/.exec(text);
    return (uci && game.move({ from: uci[1], to: uci[2], promotion: uci[3]?.toLowerCase() })) || game.move(text, { sloppy: true });
}

const toLine = (fen, sans) => {
    const game = toChess(fen), line = [];
    for (const san of sans) {
        const m = playAny(game, san);
        if (!m) return null;
        line.push({ from: m.from, to: m.to, promotion: m.promotion, san: m.san });
    }
    return line;
};

export function parsePuzzle(raw, index = 0) {
    if (!raw || typeof raw.fen !== 'string') return null;
    let fen = raw.fen.trim();
    if (fen.split(/\s+/).length === 4) fen += ' 0 1';
    const game = toChess(fen);
    if (!game) return null;

    const mate = [1, 2, 3].includes(+raw.mate) ? +raw.mate : 0;
    let sans = Array.isArray(raw.solution) ? raw.solution.map(String)
        : String(raw.solution || '').split(/\s+/);
    sans = sans.map(s => s.replace(/^\d+\.(\.\.)?/, '').replace(/[!?]+$/, '')).filter(s => s && !/^(\.+|1-0|0-1|1\/2-1\/2|\*)$/.test(s));
    // sam numer mata wystarczy: rozwiązanie znajdzie program
    if (!sans.length && mate && mate <= 2 && hasMate(game, mate)) sans = mateLine(game, mateKeys(game, mate)[0], mate);
    const line = sans.length ? toLine(fen, sans) : null;
    if (!line) return null;
    return { fen, line, mate, variation: !!raw.variation, title: String(raw.title || ''), note: String(raw.note || ''), number: index + 1 };
}

export function parsePuzzles(data) {
    const list = Array.isArray(data) ? data : data?.puzzles;
    if (!Array.isArray(list)) return { puzzles: [], bad: 0 };
    const puzzles = [];
    list.forEach((raw, i) => { const p = parsePuzzle(raw, i); if (p) puzzles.push(p); });
    return { puzzles, bad: list.length - puzzles.length };
}

// ---------------------------------------------------------------- start

function begin(next) {
    stopTimers();
    if (savedOrientation === null) savedOrientation = settings.get('orientation');
    run = { at: 0, mistakes: 0, hints: 0, busy: false, done: false, ...next };
    enterTraining(run.startFen, run.headers);
    if (run.kind === 'opening') plan();
    settings.set('orientation', run.side === 'w' ? 'white' : 'black');
    say('turn');
    reply(900);
}

// pgn: tekst partii; side: 'w' | 'b'
export function startGame(pgn, side, title = '') {
    const t = new Timeline();
    if (!t.loadPGN(pgn) || !t.length) return false;
    const line = t.plies.map(p => ({ from: p.from, to: p.to, promotion: p.promotion, san: p.san, color: p.color }));
    if (!line.some(m => m.color === side)) return false;
    const headers = { ...t.headers };
    delete headers.Result;
    begin({ kind: 'game', side, line, pgn, startFen: t.startFen, headers, title: title || [t.headers.White, t.headers.Black].filter(n => n && n !== '?').join(' – ') });
    return true;
}

// opts: daily (zadanie dnia), review (powtórka błędów)
export function startPuzzle(list, index, opts = {}) {
    const p = list[index];
    if (!p) return false;
    const side = p.fen.split(/\s+/)[1] === 'b' ? 'b' : 'w';
    begin({ kind: 'puzzle', side, line: [...p.line], puzzle: p, list, index, daily: !!opts.daily, review: !!opts.review, startFen: p.fen, headers: {}, title: p.title });
    return true;
}

// ---------------------------------------------------------------- debiuty

// ruch, którego teraz oczekujemy: gracz — najczęstszy z teorii, przeciwnik — losowy (częstsze częściej)
function plan() {
    run.line.length = run.at;
    const entries = Object.entries(run.node.next);
    if (!entries.length) return;
    let pick = entries.reduce((a, b) => (b[1].weight > a[1].weight ? b : a));
    if (timeline.chess.turn() !== run.side) {
        let r = Math.random() * entries.reduce((sum, e) => sum + e[1].weight, 0);
        pick = entries.find(e => (r -= e[1].weight) < 0) || pick;
    }
    const m = timeline.chess.moves({ verbose: true }).find(x => bare(x.san) === pick[0]);
    if (m) run.line.push({ from: m.from, to: m.to, promotion: m.promotion, san: m.san, color: m.color });
}

// po każdym przyjętym ruchu schodzimy w drzewie
function advance(san) {
    run.at++;
    if (run.kind !== 'opening') return;
    run.node = run.node.next[bare(san)];
    if (run.node.name) run.variation = run.node.name;
    plan();
}

// base: ruchy SAN wybranego debiutu; side: 'w' | 'b'
export async function startOpening(base, side, title) {
    const tree = await openingTree(base);
    if (!tree) return false;
    begin({ kind: 'opening', side, base, title, tree, node: tree, line: [], variation: '', startFen: new window.Chess().fen(), headers: {} });
    return true;
}

export const restart = () => {
    if (!run) return;
    if (run.kind === 'game') startGame(run.pgn, run.side, run.title);
    else if (run.kind === 'opening') startOpening(run.base, run.side, run.title);
    else startPuzzle(run.list, run.index, run);
};
export const nextPuzzle = () => run?.kind === 'puzzle' && startPuzzle(run.list, (run.index + 1) % run.list.length, { review: run.review });

// wyjście: powtarzana partia ląduje w analizie, po zadaniu wraca to, co było otwarte wcześniej
export function exitTraining() {
    if (!run) return;
    const { kind, pgn } = run;
    if (kind === 'game') loadPGN(pgn);
    else leaveTraining();
}

// ---------------------------------------------------------------- przebieg

function say(state, extra = {}) { bus.emit('train', { state, ...extra }); }

function finish() {
    run.done = true; run.busy = false;
    if (run.kind === 'puzzle') {
        markSolved(puzzleId(run.puzzle));
        if (!run.mistakes && !run.hints) solvedClean(puzzleId(run.puzzle));
        if (run.daily && !run.shown) dailySolved();
    }
    say('done');
}

// błąd albo podpowiedź: zadanie do powtórki
const stumble = () => { if (run.kind === 'puzzle') failed(puzzleId(run.puzzle), run.puzzle); };

// ruch przeciwnika (jeśli teraz jego kolej)
function reply(delay = DELAY) {
    if (!run || run.done) return;
    const move = run.line[run.at];
    if (!move) return finish();
    if (timeline.chess.turn() === run.side) { run.busy = false; return; }
    run.busy = true;
    later(() => {
        playScripted(move);
        advance(move.san);
        run.busy = false;
        if (run.at >= run.line.length) finish(); else say('turn', { reply: move.san });
    }, delay);
}

// zadanie na mata: inny ruch, który też wymusza mata, jest dobry
function alternative(fenBefore, san) {
    const left = Math.ceil((run.line.length - run.at) / 2);
    if (run.kind !== 'puzzle' || left > 2) return false;
    if (timeline.status().checkmate) return true;
    if (!run.puzzle.mate || !forcedAfter(timeline.chess, left)) return false;
    const rest = toLine(fenBefore, mateLine(toChess(fenBefore), san, left));
    if (rest) run.line.splice(run.at, run.line.length - run.at, ...rest);
    return !!rest;
}

function attempt({ from, to, promotion }) {
    if (!run || run.busy || run.done) return null;
    const expected = run.line[run.at];
    const fenBefore = timeline.fen;
    const ply = playScripted({ from, to, promotion });
    if (!ply) return null;
    const exact = ply.from === expected.from && ply.to === expected.to && (ply.promotion || '') === (expected.promotion || '');
    const theory = run.kind === 'opening' && !!run.node.next[bare(ply.san)];
    if (exact || theory || alternative(fenBefore, ply.san)) {
        advance(ply.san);
        if (run.at >= run.line.length || timeline.status().checkmate) finish();
        else { say('good', { san: ply.san }); reply(); }
    } else {
        run.mistakes++;
        stumble();
        run.busy = true;
        say('bad', { san: ply.san, square: ply.to });
        later(() => { revertMove(); run.busy = false; }, 750);
    }
    return ply;
}

// film z zadania sam gra ruchy, gracz nie może wtedy ruszać
export const hold = () => { stopTimers(); if (run) run.busy = true; };

// pierwsza podpowiedź: figura; druga: pole docelowe
export function hint() {
    if (!run || run.busy || run.done) return;
    const move = run.line[run.at];
    run.hintStep = run.hintAt === run.at ? 2 : 1;
    if (run.hintAt !== run.at) { run.hints++; stumble(); }
    run.hintAt = run.at;
    say('hint', { from: move.from, to: run.hintStep === 2 ? move.to : null });
}

export function showMove() {
    if (!run || run.busy || run.done) return;
    const move = run.line[run.at];
    run.hints++;
    run.shown = true;
    stumble();
    playScripted(move);
    advance(move.san);
    if (run.at >= run.line.length) finish(); else { say('shown', { san: move.san }); reply(); }
}

session.trainer = { canMove: () => !!run && !run.busy && !run.done && timeline.chess.turn() === run.side, attempt };

bus.on('mode', (mode) => {
    if (mode === 'train' || !run) return;
    stopTimers();
    run = null;
    if (savedOrientation !== null) { const o = savedOrientation; savedOrientation = null; settings.set('orientation', o); }
    say('off');
});
