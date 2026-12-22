// Sprawdzanie wymuszonego mata (do zadań). Pełne przeszukanie, sensowne dla mata w 1–3.

// czy strona na ruchu ma mata w co najwyżej n ruchach
export function hasMate(game, n) {
    const moves = game.moves();
    if (moves.some(m => m.endsWith('#'))) return true;
    if (n < 2) return false;
    // szachy sprawdzamy najpierw: zwykle to one dają mata
    moves.sort((a, b) => b.includes('+') - a.includes('+'));
    for (const move of moves) {
        game.move(move);
        const forced = forcedAfter(game, n);
        game.undo();
        if (forced) return true;
    }
    return false;
}

// po naszym ruchu: czy na każdą odpowiedź zostaje mat w n-1
export function forcedAfter(game, n) {
    if (game.in_checkmate()) return true;
    if (n < 2) return false;
    const replies = game.moves();
    if (!replies.length) return false;
    return replies.every(reply => {
        game.move(reply);
        const mate = hasMate(game, n - 1);
        game.undo();
        return mate;
    });
}

// wszystkie pierwsze ruchy, które wymuszają mata w n
export function mateKeys(game, n) {
    const keys = [];
    for (const move of game.moves()) {
        game.move(move);
        if (forcedAfter(game, n)) keys.push(move);
        game.undo();
        if (keys.length > 1) break;
    }
    return keys;
}

// przykładowy przebieg: klucz, odpowiedź przeciwnika (możliwie najdłuższa obrona), ..., mat
export function mateLine(game, key, n) {
    const line = [key];
    game.move(key);
    if (n > 1 && !game.in_checkmate()) {
        const replies = game.moves();
        const reply = replies.find(r => { game.move(r); const quick = n > 2 && hasMate(game, n - 2); const fast = game.moves().some(m => m.endsWith('#')); game.undo(); return n > 2 ? !quick : fast; }) || replies[0];
        game.move(reply);
        const next = game.moves().find(m => m.endsWith('#')) || mateKeys(game, n - 1)[0];
        if (next) line.push(reply, ...mateLine(game, next, n - 1));
        game.undo();
    }
    game.undo();
    return line;
}
