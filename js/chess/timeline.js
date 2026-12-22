// Model partii: lista półruchów z gotowym FEN po każdym z nich + wskaźnik bieżącej pozycji.
// Pozycję w dowolnym punkcie odczytujemy z FEN (bez cofania/ponawiania ruchów w chess.js),
// więc skoki, cofanie i nowe odgałęzienia nie mogą się rozjechać.
import { START_FEN } from '../core/config.js';
import { parseHeaders, parseMovetext, writeMovetext } from './pgn.js';

const Chess = window.Chess;

export class Timeline {
    constructor() { this.reset(); }

    reset(fen = START_FEN, headers = {}) {
        this.startFen = fen;
        this.headers = { ...headers };
        this.plies = [];          // { san, from, to, promotion, piece, captured, color, fen }
        this.index = -1;          // -1 = pozycja początkowa
        this.annotations = {};    // index -> '!!' | '!' | '!?' | '?!' | '?' | '??'
        this.comments = {};       // index -> tekst; -1 = komentarz przed pierwszym ruchem
        this._chessAt = null;
    }

    // ---- Wczytywanie ----

    // Zwraca true/false; przy błędzie stan nie jest zmieniany.
    loadPGN(text) {
        const first = splitGames(text)[0] || '';
        const headers = parseHeaders(first);
        const fen = headers.FEN && new Chess().validate_fen(headers.FEN).valid ? headers.FEN : START_FEN;
        const { moves, intro } = parseMovetext(first);
        if (!moves.length && fen === START_FEN) return false;

        const replay = new Chess(fen);
        const plies = [], annotations = {}, comments = {};
        if (intro) comments[-1] = intro;
        for (const { san, ann, comment } of moves) {
            const m = replay.move(san, { sloppy: true });
            if (!m) return false;
            if (ann) annotations[plies.length] = ann;
            if (comment) comments[plies.length] = comment;
            plies.push(toPly(m, replay.fen()));
        }
        this.reset(fen, headers);
        this.plies = plies;
        this.annotations = annotations;
        this.comments = comments;
        this.index = -1;
        return true;
    }

    loadFEN(fen, headers = {}) {
        fen = fen.trim();
        const v = new Chess().validate_fen(fen);
        if (!v.valid) return false;
        this.reset(fen, { ...headers, ...(fen !== START_FEN ? { SetUp: '1', FEN: fen } : {}) });
        return true;
    }

    // ---- Dostęp do pozycji ----

    get fen() { return this.index < 0 ? this.startFen : this.plies[this.index].fen; }
    get length() { return this.plies.length; }
    get atStart() { return this.index < 0; }
    get atEnd() { return this.index >= this.plies.length - 1; }
    get lastMove() { return this.index >= 0 ? this.plies[this.index] : null; }

    // Instancja chess.js dla bieżącej pozycji (cache do następnej zmiany)
    get chess() {
        if (!this._chessAt || this._chessAt.fen !== this.fen) this._chessAt = { fen: this.fen, game: new Chess(this.fen) };
        return this._chessAt.game;
    }

    fenAt(i) { return i < 0 ? this.startFen : this.plies[i].fen; }
    sans(upTo = this.plies.length - 1) { return this.plies.slice(0, upTo + 1).map(p => p.san); }

    // ---- Nawigacja i ruchy ----

    go(i) {
        i = Math.max(-1, Math.min(this.plies.length - 1, i));
        if (i === this.index) return false;
        this.index = i;
        return true;
    }

    // Wykonuje ruch z bieżącej pozycji; przyszłe półruchy są odcinane (nowe odgałęzienie)
    play({ from, to, promotion }) {
        const game = new Chess(this.fen);
        const m = game.move({ from, to, promotion });
        if (!m) return null;
        this.plies.length = this.index + 1;
        for (const k of Object.keys(this.annotations)) if (+k > this.index) delete this.annotations[k];
        for (const k of Object.keys(this.comments)) if (+k > this.index) delete this.comments[k];
        const ply = toPly(m, game.fen());
        this.plies.push(ply);
        this.index = this.plies.length - 1;
        return ply;
    }

    // Cofnięcie n półruchów z odcięciem przyszłości (tryby gry)
    takeBack(n = 1) {
        const target = Math.max(-1, this.index - n);
        this.plies.length = target + 1;
        for (const k of Object.keys(this.annotations)) if (+k > target) delete this.annotations[k];
        for (const k of Object.keys(this.comments)) if (+k > target) delete this.comments[k];
        this.index = target;
    }

    // ---- Stan partii w bieżącej pozycji ----

    status() {
        const g = this.chess;
        const turn = g.turn();
        const checkmate = g.in_checkmate();
        const stalemate = g.in_stalemate();
        const draw = !checkmate && g.in_draw();
        let reason = '';
        if (checkmate) reason = 'Mat';
        else if (stalemate) reason = 'Pat';
        else if (g.insufficient_material()) reason = 'Brak materiału';
        else if (g.in_threefold_repetition()) reason = 'Powtórzenie';
        else if (draw) reason = 'Remis';
        return { turn, check: g.in_check(), checkmate, stalemate, draw, over: checkmate || draw || stalemate, reason, winner: checkmate ? (turn === 'w' ? 'b' : 'w') : null };
    }

    // ---- Eksport ----

    toPGN() {
        const h = { Event: '?', Site: '?', Date: today(), Round: '-', White: '?', Black: '?', ...this.headers };
        if (this.startFen !== START_FEN) { h.SetUp = '1'; h.FEN = this.startFen; }
        const st = new Timeline(); st.startFen = this.startFen; st.plies = this.plies; st.index = this.plies.length - 1;
        const s = st.status();
        h.Result = h.Result && h.Result !== '*' ? h.Result : s.checkmate ? (s.winner === 'w' ? '1-0' : '0-1') : s.over ? '1/2-1/2' : '*';
        const tags = Object.entries(h).map(([k, v]) => `[${k} "${String(v).replace(/(["\\])/g, '\\$1')}"]`).join('\n');
        const fields = this.startFen.split(' ');
        return tags + '\n\n' + writeMovetext({
            sans: this.plies.map(p => p.san), annotations: this.annotations, comments: this.comments,
            firstNumber: +fields[5] || 1, blackStarts: fields[1] === 'b', result: h.Result
        });
    }
}

function toPly(m, fenAfter) {
    return { san: m.san, from: m.from, to: m.to, promotion: m.promotion, piece: m.piece, captured: m.captured, color: m.color, flags: m.flags, fen: fenAfter };
}

export function splitGames(text) {
    text = text.replace(/\r/g, '').trim();
    const parts = text.split(/\n\s*\n(?=\[Event )/);
    return parts;
}

const today = () => new Date().toISOString().slice(0, 10).replace(/-/g, '.');
