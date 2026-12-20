// Prosta szyna zdarzeń: moduły komunikują się przez nazwane zdarzenia zamiast bezpośrednich importów.
const handlers = new Map();

export const bus = {
    on(name, fn) {
        if (!handlers.has(name)) handlers.set(name, new Set());
        handlers.get(name).add(fn);
        return () => handlers.get(name).delete(fn);
    },
    emit(name, payload) {
        const set = handlers.get(name);
        if (set) for (const fn of [...set]) {
            try { fn(payload); } catch (e) { console.error(`[bus] handler for "${name}" failed`, e); }
        }
    }
};
