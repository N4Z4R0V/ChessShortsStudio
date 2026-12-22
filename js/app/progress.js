// Postępy w treningu: powtórki zadań z błędami i zadanie dnia z serią kolejnych dni.
export const REVIEW_KEY = 'css.review.v1';
export const DAILY_KEY = 'css.daily.v1';

// po czystym rozwiązaniu w powtórce zadanie wraca po tylu dniach, a potem znika z listy
const INTERVALS = [1, 3];

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* pełny magazyn */ } };

export const day = (offset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toLocaleDateString('sv');   // RRRR-MM-DD w czasie lokalnym
};

// błąd albo podpowiedź: zadanie trafia na listę i jest do powtórzenia od razu
export function failed(id, puzzle) {
    const deck = read(REVIEW_KEY, {});
    deck[id] = { puzzle, box: 0, due: day() };
    write(REVIEW_KEY, deck);
}

export function solvedClean(id) {
    const deck = read(REVIEW_KEY, {});
    const card = deck[id];
    if (!card || card.due > day()) return;   // przed terminem nie przesuwamy
    if (card.box >= INTERVALS.length) delete deck[id];
    else { card.due = day(INTERVALS[card.box]); card.box++; }
    write(REVIEW_KEY, deck);
}

export function reviewState() {
    const cards = Object.values(read(REVIEW_KEY, {})).filter(c => c?.puzzle?.fen && Array.isArray(c.puzzle.line));
    const today = day();
    const due = cards.filter(c => c.due <= today).sort((a, b) => a.due.localeCompare(b.due));
    return { due: due.map(c => c.puzzle), later: cards.length - due.length };
}

// codziennie inne zadanie, to samo na każdym urządzeniu
export function dailyIndex(count) {
    const [y, m, d] = day().split('-').map(Number);
    let step = 7;
    while (count > 1 && gcd(step, count) !== 1) step++;
    return count ? (Date.UTC(y, m - 1, d) / 86400000 * step) % count : 0;
}
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

export function dailyState() {
    const s = read(DAILY_KEY, {});
    const done = s.last === day();
    return { done, streak: done || s.last === day(-1) ? s.streak || 0 : 0 };
}

export function dailySolved() {
    const s = read(DAILY_KEY, {});
    if (s.last === day()) return;
    write(DAILY_KEY, { last: day(), streak: s.last === day(-1) ? (s.streak || 0) + 1 : 1 });
}
