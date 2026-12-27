// Analiza całej partii: ocena każdej pozycji, oznaczenie dobrych ruchów i błędów, dokładność.
import { analyze } from './analysis.js';
import * as engine from './engine.js';

export const MARK = '⚙ ';   // komentarze dodane przez analizę (można je bezpiecznie nadpisać)

// szansa białych na wygraną (0..1); błędy liczymy jako jej spadek, więc w wygranej pozycji drobiazgi nie liczą się
export const chance = (e) => e.mate !== undefined ? (e.mate > 0 ? 1 : 0) : 1 / (1 + Math.exp(-e.cp / 250));

const terminal = (fen) => {
    const g = new window.Chess(fen);
    if (g.in_checkmate()) return { mate: g.turn() === 'w' ? -0.5 : 0.5, pv: [] };
    if (g.in_stalemate() || g.insufficient_material()) return { cp: 0, pv: [] };
    return null;
};

export const evalText = (e) => e.mate !== undefined ? (e.mate < 0 ? '-' : '+') + 'M' + Math.abs(Math.round(e.mate)) : (e.cp >= 0 ? '+' : '') + (e.cp / 100).toFixed(1);

function bestMoveAt(fen, uci) {
    if (!uci) return null;
    const g = new window.Chess(fen);
    return g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
}

const VALUES = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

// przewaga materialna strony `color` w pionkach
const material = (game, color) => game.board().flat().reduce((sum, p) => sum + (p ? VALUES[p.type] * (p.color === color ? 1 : -1) : 0), 0);

// czy przy najlepszej grze przeciwnika strona, która ruszyła, zostaje bez co najmniej jakości (2 pionków)
export function isSacrifice(fenBefore, ply, reply) {
    if (!reply?.length || ply.promotion) return false;
    const game = new window.Chess(fenBefore);
    const start = material(game, ply.color);
    if (!game.move({ from: ply.from, to: ply.to })) return false;
    const after = [];
    for (const uci of reply.slice(0, 4)) {
        if (!game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })) break;
        after.push(material(game, ply.color) - start);
    }
    if (!after.length) return false;
    // patrzymy po naszej odpowiedzi (2 i 4 półruchy), żeby zwykła wymiana nie liczyła się jako ofiara
    const at = (n) => after[Math.min(n, after.length) - 1];
    return at(2) <= -2 && at(4) <= -2;
}

// dokładność ruchu w % (wzór Lichess od spadku szansy na wygraną w punktach procentowych)
export const moveAccuracy = (loss) => Math.min(100, Math.max(0, 103.1668 * Math.exp(-0.04354 * Math.max(0, loss) * 100) - 3.1669));

// ponawia, gdy silnik był zajęty paskiem oceny
async function retry(job, stopped) {
    for (let tries = 0; tries < 4 && !stopped(); tries++) {
        try { const result = await job(); if (result) return result; } catch (err) { if (engine.isFailed()) throw err; }
    }
    return null;
}

// plies: ruchy z timeline; zwraca { marks, accuracy: { w, b } } albo null po przerwaniu
export async function review(startFen, plies, { onProgress = () => {}, stopped = () => false } = {}) {
    const fens = [startFen, ...plies.map(p => p.fen)];
    const evals = [];
    for (let i = 0; i < fens.length; i++) {
        if (stopped()) return null;
        const e = terminal(fens[i]) || await retry(() => analyze(fens[i], stopped), stopped);
        if (stopped()) return null;
        evals.push(e);
        onProgress(i + 1, fens.length);
    }

    const marks = [];
    const scores = { w: [], b: [] };
    for (let i = 0; i < plies.length; i++) {
        const ply = plies[i], before = evals[i], after = evals[i + 1];
        if (!before || !after) continue;
        const sign = ply.color === 'w' ? 1 : -1;
        const mine = (e) => (ply.color === 'w' ? chance(e) : 1 - chance(e));
        const loss = (chance(before) - chance(after)) * sign;
        const best = bestMoveAt(fens[i], before.pv?.[0]);
        const isBest = !!best && best.from === ply.from && best.to === ply.to;
        scores[ply.color].push(isBest ? 100 : moveAccuracy(loss));
        const mark = (symbol, extra = {}) => marks.push({ i, symbol, color: ply.color, san: ply.san, fen: fens[i], before, after, ...extra });

        if (!isBest && loss >= 0.1) {
            if (!best) continue;
            const symbol = loss >= 0.3 ? '??' : loss >= 0.18 ? '?' : '?!';
            const mate = before.mate !== undefined && before.mate * sign > 0 && Math.abs(before.mate) <= 3 ? Math.abs(before.mate) : 0;
            mark(symbol, { best: { from: best.from, to: best.to, promotion: best.promotion, san: best.san }, mate });
            continue;
        }

        // dobre ruchy: poświęcenie albo jedyny ruch utrzymujący wynik
        const sacrifice = i >= 4 && isSacrifice(fens[i], ply, after.pv);
        if (!isBest && loss > 0.02) {
            if (sacrifice && mine(after) >= 0.35) mark('!?');
            continue;
        }
        if (mine(after) < 0.4) continue;                                   // w przegranej pozycji nie chwalimy
        const recapture = ply.captured && i > 0 && plies[i - 1].captured && plies[i - 1].to === ply.to;
        const onlyMove = i >= 6 && !recapture && isBest && new window.Chess(fens[i]).moves().length > 1;
        if (!sacrifice && !onlyMove) continue;
        const lines = await retry(() => engine.evaluateLines(fens[i]), stopped);
        if (stopped()) return null;
        const second = lines?.[1];
        if (!second) continue;
        if (sacrifice) { if (mine(second) < 0.97) mark('!!'); }            // wygrane i bez ofiary to żadna sztuka
        else if (mine(lines[0]) - mine(second) >= 0.2 && lines[0].pv[0]?.startsWith(ply.from + ply.to)) mark('!');
    }
    const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
    return { marks, accuracy: { w: average(scores.w), b: average(scores.b) } };
}
