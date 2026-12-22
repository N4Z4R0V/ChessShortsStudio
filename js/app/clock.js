// Zegar szachowy dla gier z kolegą i z komputerem. Czas liczony ze znaczników czasu,
// więc nie zależy od dokładności timerów. Rusza po pierwszym ruchu.
import { bus } from '../core/bus.js';

// [wartość, etykieta]; wartość "minuty+sekundy dodawane po ruchu"
export const TIME_CONTROLS = [
    ['none', 'Bez zegara'], ['1+0', '1 min'], ['2+1', '2 min + 1 s'], ['3+0', '3 min'], ['3+2', '3 min + 2 s'],
    ['5+0', '5 min'], ['5+3', '5 min + 3 s'], ['10+0', '10 min'], ['10+5', '10 min + 5 s'], ['15+10', '15 min + 10 s'],
    ['30+0', '30 min'], ['60+0', '60 min']
];

let state = null;        // { tc, inc, left: {w, b}, history: [left po n półruchach], flagged }
let side = null;         // czyj czas płynie
let since = 0;
let paused = false;
let timer = null;

const changed = () => bus.emit('clock');

function settle() {      // przenosi upływający czas do stanu
    if (!state || !side) return;
    const now = Date.now();
    state.left[side] = Math.max(0, state.left[side] - (now - since));
    since = now;
}

function tick() {
    if (!state || !side) return;
    settle();
    if (state.left[side] <= 0) {
        const loser = side;
        state.flagged = loser;
        stop();
        bus.emit('flag', loser);
    }
    changed();
}

function stop() {
    clearInterval(timer); timer = null;
    side = null;
}

export const clock = {
    newGame(tc) {
        stop(); paused = false;
        const m = /^(\d+)\+(\d+)$/.exec(tc);
        state = m ? { tc, inc: +m[2] * 1000, left: { w: +m[1] * 60000, b: +m[1] * 60000 }, history: [], flagged: null } : null;
        if (state) state.history[0] = { ...state.left };
        changed();
    },
    clear() { stop(); state = null; paused = false; changed(); },

    // po ruchu: dolicza premię i zapamiętuje czasy (potrzebne przy cofaniu)
    moved(color, plies) {
        if (!state || state.flagged) return;
        settle(); stop(); paused = false;
        if (plies > 1) state.left[color] += state.inc;
        state.history.length = plies;
        state.history[plies] = { ...state.left };
    },

    undo(plies) {
        if (!state) return;
        stop(); paused = false;
        const h = state.history[plies];
        if (h) state.left = { ...h };
        state.history.length = plies + 1;
        state.flagged = null;
    },

    // turn: czyj czas ma teraz płynąć (null = zegar stoi)
    sync(turn) {
        const next = state && !state.flagged && !paused ? turn : null;
        if (next !== side) {
            settle(); stop();
            if (next) { side = next; since = Date.now(); timer = setInterval(tick, 200); }
        }
        changed();
    },

    togglePause(turn) {
        if (!state || state.flagged || !turn) return;
        paused = !paused;
        this.sync(turn);
    },

    get active() { return !!state; },
    get running() { return !!side; },
    get paused() { return paused; },
    get flagged() { return state?.flagged || null; },
    left(color) {
        if (!state) return 0;
        return color === side ? Math.max(0, state.left[color] - (Date.now() - since)) : state.left[color];
    },

    save() {
        if (!state) return null;
        settle();
        return state;
    },
    restore(saved) {
        stop(); paused = false;
        state = saved && saved.left && Array.isArray(saved.history) ? saved : null;
        changed();
    }
};
