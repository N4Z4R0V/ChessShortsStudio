// Sesja: bieżąca partia, tryb gry, ruchy człowieka i komputera, zapis stanu.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { STORAGE, START_FEN } from '../core/config.js';
import { Timeline } from '../chess/timeline.js';
import * as engine from '../chess/engine.js';
import { toast } from '../core/toast.js';

export const MODES = ['analyze', 'friend', 'computer', 'editor'];

export const timeline = new Timeline();

export const session = {
    mode: 'analyze',
    humanColor: 'w',      // w trybie 'computer': kolor gracza
    thinking: false,
    version: 0            // numer zmiany pozycji; odrzuca spóźnione odpowiedzi silnika
};

let aiToken = 0;

// ---------------------------------------------------------------- tryby

export function setMode(mode, { fen = null, keepGame = false } = {}) {
    if (!MODES.includes(mode)) return;
    abortAI();
    session.mode = mode;
    if (mode === 'computer') session.humanColor = settings.get('aiColor');

    if (fen) timeline.loadFEN(fen);
    else if (!keepGame && (mode === 'friend' || mode === 'computer')) timeline.reset();
    else if (mode === 'editor' && !keepGame) timeline.reset();

    bus.emit('mode', mode);
    positionChanged('load');
    if (mode === 'computer') maybeAIMove();
}

// ---------------------------------------------------------------- wczytywanie

export function loadPGN(text) {
    abortAI();
    if (!timeline.loadPGN(text)) { toast('Nie udało się odczytać PGN', { error: true }); return false; }
    if (session.mode !== 'analyze') { session.mode = 'analyze'; bus.emit('mode', 'analyze'); }
    bus.emit('headers', timeline.headers);
    positionChanged('load');
    toast('Wczytano partię: {n} półruchów', { vars: { n: timeline.length } });
    return true;
}

export function loadFEN(fen) {
    if (!timeline.loadFEN(fen)) { toast('Nieprawidłowy FEN', { error: true }); return false; }
    bus.emit('headers', timeline.headers);
    positionChanged('load');
    return true;
}

// ---------------------------------------------------------------- nawigacja

export function go(index, { animate = true } = {}) {
    const prev = timeline.index;
    if (!timeline.go(index)) return false;
    positionChanged(animate && index === prev + 1 ? 'step' : 'jump');
    return true;
}
export const next = () => go(timeline.index + 1);
export const prev = () => { if (session.mode === 'analyze' || session.mode === 'editor') return go(timeline.index - 1, { animate: false }); return undo(); };

// Cofnięcie w trybach gry: z komputerem cofamy parę ruchów, żeby tura wróciła do gracza
export function undo() {
    if (timeline.atStart) return false;
    abortAI();
    timeline.takeBack(1);
    if (session.mode === 'computer' && !timeline.atStart && timeline.chess.turn() !== session.humanColor) timeline.takeBack(1);
    positionChanged('jump');
    maybeAIMove();
    return true;
}

// ---------------------------------------------------------------- ruchy

export function canHumanMove() {
    if (session.mode === 'friend') return true;
    if (session.mode === 'computer') return !session.thinking && timeline.chess.turn() === session.humanColor && !timeline.status().over;
    return false;
}

export function legalMovesFrom(square) {
    return timeline.chess.moves({ square, verbose: true });
}

export function needsPromotion(from, to) {
    const p = timeline.chess.get(from);
    if (!p || p.type !== 'p') return false;
    return (p.color === 'w' && to[1] === '8') || (p.color === 'b' && to[1] === '1');
}

// Ruch człowieka; zwraca ply albo null
export function humanMove(from, to, promotion) {
    if (!canHumanMove()) return null;
    return applyMove({ from, to, promotion });
}

function applyMove(move) {
    const ply = timeline.play(move);
    if (!ply) return null;
    positionChanged('move');
    maybeAIMove();
    return ply;
}

// ---------------------------------------------------------------- komputer

function abortAI() {
    aiToken++;
    engine.cancel();
    if (session.thinking) { session.thinking = false; bus.emit('thinking', false); }
}

export function maybeAIMove() {
    if (session.mode !== 'computer') return;
    const st = timeline.status();
    if (st.over || timeline.chess.turn() === session.humanColor) return;

    const token = ++aiToken;
    const fen = timeline.fen;
    session.thinking = true;
    bus.emit('thinking', true);

    // krótka pauza, żeby skończyła się animacja poprzedniego ruchu
    setTimeout(async () => {
        if (token !== aiToken) return;
        let move = null;
        try {
            move = await engine.bestMove(fen, settings.get('aiLevel'));
        } catch (e) {
            if (e?.message === 'cancelled') return;
            console.warn('Silnik niedostępny, losowy ruch:', e?.message);
            toast('Silnik niedostępny – gram losowo', { error: true });
            move = engine.fallbackMove(timeline.chess);
        }
        if (token !== aiToken) return;
        session.thinking = false;
        bus.emit('thinking', false);
        if (move && timeline.fen === fen) applyMove(move);
    }, 350);
}

// ---------------------------------------------------------------- zmiana pozycji + zapis

export function positionChanged(reason) {
    session.version++;
    bus.emit('position', { reason, ply: timeline.lastMove });
    bus.emit('status', timeline.status());
    save();
}

let saveTimer = null;
function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        try {
            localStorage.setItem(STORAGE.game, JSON.stringify({
                mode: session.mode === 'editor' ? 'analyze' : session.mode,
                humanColor: session.humanColor,
                startFen: timeline.startFen, headers: timeline.headers,
                moves: timeline.plies.map(p => p.from + p.to + (p.promotion || '')),
                index: timeline.index, annotations: timeline.annotations, comments: timeline.comments
            }));
        } catch { /* pełny magazyn */ }
    }, 300);
}

export function restore() {
    try {
        const s = JSON.parse(localStorage.getItem(STORAGE.game) || 'null');
        if (!s || !Array.isArray(s.moves)) return false;
        timeline.reset(s.startFen || START_FEN, s.headers || {});
        for (const uci of s.moves) {
            if (!timeline.play({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })) break;
        }
        timeline.go(Math.min(s.index ?? -1, timeline.length - 1));
        timeline.annotations = s.annotations || {};
        timeline.comments = s.comments || {};
        session.mode = ['analyze', 'friend', 'computer'].includes(s.mode) ? s.mode : 'analyze';
        session.humanColor = s.humanColor || 'w';
        return true;
    } catch { return false; }
}

export function annotate(index, symbol) {
    if (symbol) timeline.annotations[index] = symbol; else delete timeline.annotations[index];
    bus.emit('annotations');
    save();
}

settings.on('aiColor', (c) => { if (session.mode === 'computer') setMode('computer'); });

export function setComment(index, text) {
    const clean = text.trim();
    if (clean) timeline.comments[index] = clean; else delete timeline.comments[index];
    bus.emit('annotations');
    save();
}
