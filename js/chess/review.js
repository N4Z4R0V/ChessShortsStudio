// Analiza całej partii: ocena każdej pozycji, oznaczenie błędów i lepsze ruchy.
import { analyze } from './analysis.js';
import * as engine from './engine.js';

export const MARK = '⚙ ';   // komentarze dodane przez analizę (można je bezpiecznie nadpisać)

// szansa białych na wygraną (0..1); błędy liczymy jako jej spadek, więc w wygranej pozycji drobiazgi nie liczą się
const chance = (e) => e.mate !== undefined ? (e.mate > 0 ? 1 : 0) : 1 / (1 + Math.exp(-e.cp / 250));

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

// plies: ruchy z timeline; zwraca listę błędów albo null po przerwaniu
export async function review(startFen, plies, { onProgress = () => {}, stopped = () => false } = {}) {
    const fens = [startFen, ...plies.map(p => p.fen)];
    const evals = [];
    for (let i = 0; i < fens.length; i++) {
        if (stopped()) return null;
        let e = terminal(fens[i]);
        // silnik bywa zajęty paskiem oceny: ponawiamy kilka razy
        for (let tries = 0; !e && tries < 4; tries++) {
            try { e = await analyze(fens[i], stopped); } catch (err) { if (engine.isFailed()) throw err; }
        }
        if (stopped()) return null;
        evals.push(e);
        onProgress(i + 1, fens.length);
    }

    const mistakes = [];
    plies.forEach((ply, i) => {
        const before = evals[i], after = evals[i + 1];
        if (!before || !after) return;
        const sign = ply.color === 'w' ? 1 : -1;
        const loss = (chance(before) - chance(after)) * sign;
        if (loss < 0.1) return;
        const best = bestMoveAt(fens[i], before.pv?.[0]);
        if (!best || (best.from === ply.from && best.to === ply.to)) return;
        const symbol = loss >= 0.3 ? '??' : loss >= 0.18 ? '?' : '?!';
        const mate = before.mate !== undefined && before.mate * sign > 0 && Math.abs(before.mate) <= 3 ? Math.abs(before.mate) : 0;
        mistakes.push({ i, symbol, color: ply.color, san: ply.san, fen: fens[i], best: { from: best.from, to: best.to, promotion: best.promotion, san: best.san }, before, after, mate });
    });
    return mistakes;
}
