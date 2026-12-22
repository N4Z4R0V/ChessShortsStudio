// Sekcja „Słynne partie” w arkuszu partii: wbudowana kolekcja z assets/games/classics.json.
import { el } from '../core/util.js';
import { lang } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { loadPGN } from '../app/session.js';
import { closeSheet } from './sheet.js';
import { openGameVideoSheet } from './video-sheet.js';
import { settings } from '../core/settings.js';
import { Timeline } from '../chess/timeline.js';

let cache = null, notes = {};
async function classics() {
    if (cache) return cache;
    const res = await fetch('assets/games/classics.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // opisy są dodatkiem: bez nich lista nadal działa
    notes = await fetch('assets/games/notes.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    return (cache = data);
}

const tag = (pgn, name) => new RegExp(`\\[${name} "([^"]*)"\\]`).exec(pgn)?.[1] || '';
// bez znaków diakrytycznych, żeby „spasski” i „Spasski” oraz „mysłow” i „myslow” pasowały
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');

// PGN z wplecionymi komentarzami i symbolami; klucz opisu to "18w Bd6" (numer, kolor, ruch) albo "0"
export function withNotes(pgn, list, language) {
    const tl = new Timeline();
    if (!list || !tl.loadPGN(pgn)) return pgn;
    for (const [key, [symbol, pl, en]] of Object.entries(list)) {
        const i = key === '0' ? -1 : (parseInt(key, 10) - 1) * 2 + (/^\d+b/.test(key) ? 1 : 0);
        tl.comments[i] = language === 'pl' ? pl : en;
        if (symbol && i >= 0) tl.annotations[i] = symbol;
    }
    return tl.toPGN();
}

function load(g) {
    if (!loadPGN(withNotes(g.pgn, notes[g.id], lang))) return false;
    if (notes[g.id]) settings.set('infoPanel', true);   // żeby opisy było widać od razu
    closeSheet();
    return true;
}

function gameButton(g) {
    const title = lang === 'pl' ? g.pl : g.en;
    const players = `${tag(g.pgn, 'White')} – ${tag(g.pgn, 'Black')}`;
    const button = el('button', { class: 'game-item', onclick: () => load(g) },
        el('b', {}, notes[g.id] ? `${title} 💬` : title),
        el('small', {}, `${players} · ${g.year} · ${tag(g.pgn, 'Result')}`));
    // 🎬 obok partii: wczytaj i od razu przygotuj film
    const film = el('button', { class: 'game-film', 'aria-label': 'Film z partii', title: 'Film z partii', onclick: () => { if (load(g)) openGameVideoSheet(title); } }, '🎬');
    const row = el('div', { class: 'game-row' }, button, film);
    row.dataset.find = plain(`${g.pl} ${g.en} ${players} ${g.year}`);
    return row;
}

export function classicsPanel() {
    const query = el('input', { type: 'text', placeholder: 'Szukaj: gracz, rok lub nazwa', autocomplete: 'off', spellcheck: 'false' });
    const list = el('div', { class: 'game-list scroll' });
    const open = el('button', { class: 'btn block' }, '🏆 Pokaż słynne partie');
    const box = el('div', { hidden: true, class: 'classics' }, query, list);

    open.addEventListener('click', async () => {
        if (!box.hidden) { box.hidden = true; return; }
        try {
            if (!list.children.length) (await classics()).forEach(g => list.append(gameButton(g)));
            box.hidden = false;
        } catch (e) {
            console.warn(e);
            toast('Nie udało się wczytać listy partii', { error: true });
        }
    });
    query.addEventListener('input', () => {
        const words = plain(query.value).split(/\s+/).filter(Boolean);
        for (const b of list.children) b.hidden = !words.every(w => b.dataset.find.includes(w));
    });

    return el('div', { class: 'group' }, el('h3', {}, 'Słynne partie'), open, box);
}
