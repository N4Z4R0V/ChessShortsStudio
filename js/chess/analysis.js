// Wspólna analiza dla paska oceny i panelu pod planszą: jedno zapytanie na pozycję, wyniki w pamięci.
import * as engine from './engine.js';

const cache = new Map();   // fen -> wynik
let chain = Promise.resolve();

export const cached = (fen) => cache.get(fen) || null;

// stale(): true, gdy wynik nie jest już nikomu potrzebny (użytkownik poszedł dalej)
export function analyze(fen, stale = () => false) {
    const run = chain.then(async () => {
        if (cache.has(fen)) return cache.get(fen);
        if (stale()) return null;
        const result = await engine.evaluate(fen);
        if (result) {
            if (cache.size > 600) cache.delete(cache.keys().next().value);
            cache.set(fen, result);
        }
        return result;
    });
    chain = run.catch(() => {});
    return run;
}
