// Sekcja „Słynne partie” w arkuszu partii: wbudowana kolekcja z assets/games/classics.json.
import { el } from '../core/util.js';
import { lang } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { loadPGN } from '../app/session.js';
import { closeSheet, choiceRow } from './sheet.js';
import { settings } from '../core/settings.js';
import { Timeline } from '../chess/timeline.js';

let cache = null, notes = {}, stories = {};
async function classics() {
    if (cache) return cache;
    const res = await fetch('assets/games/classics.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    stories = await fetch('assets/games/stories.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    // zbiór po stuleciach jest dodatkiem do listy najpopularniejszych
    const more = await fetch('assets/games/centuries.json').then(r => r.ok ? r.json() : []).catch(() => []);
    // opisy są dodatkiem: bez nich lista nadal działa
    notes = await fetch('assets/games/notes.json').then(r => r.ok ? r.json() : {}).catch(() => ({}));
    return (cache = [...data, ...more]);
}

const tag = (pgn, name) => new RegExp(`\\[${name} "([^"]*)"\\]`).exec(pgn)?.[1] || '';
// bez znaków diakrytycznych, żeby „spasski” i „Spasski” oraz „mysłow” i „myslow” pasowały
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');

// PGN z wplecionymi komentarzami i symbolami; klucz opisu to "18w Bd6" (numer, kolor, ruch) albo "0"
export function withNotes(pgn, list, language, story) {
    const tl = new Timeline();
    if ((!list && !story) || !tl.loadPGN(pgn)) return pgn;
    for (const [key, [symbol, pl, en]] of Object.entries(list || {})) {
        const i = key === '0' ? -1 : (parseInt(key, 10) - 1) * 2 + (/^\d+b/.test(key) ? 1 : 0);
        tl.comments[i] = language === 'pl' ? pl : en;
        if (symbol && i >= 0) tl.annotations[i] = symbol;
    }
    if (story) tl.comments[-1] = story[language === 'pl' ? 0 : 1];
    return tl.toPGN();
}

function load(g) {
    if (!loadPGN(withNotes(g.pgn, notes[g.id], lang, stories[g.id]))) return false;
    if (notes[g.id] || stories[g.id]) settings.set('infoPanel', true);   // żeby opisy było widać od razu
    closeSheet();
    return true;
}

function gameButton(g) {
    const title = lang === 'pl' ? g.pl : g.en;
    const players = `${tag(g.pgn, 'White')} – ${tag(g.pgn, 'Black')}`;
    const button = el('button', { class: 'game-item', onclick: () => load(g) },
        el('b', {}, title, notes[g.id] ? el('span', { class: 'mark' }, '💬') : ''),
        el('small', {}, `${players} · ${g.year} · ${g.century ? tag(g.pgn, 'Event') + ' · ' : ''}${tag(g.pgn, 'Result')}`));
    button.dataset.tab = g.century ? String(g.century) : 'top';
    button.dataset.find = plain(`${g.pl} ${g.en} ${players} ${g.year}`);
    return button;
}

const TABS = [['top', 'Najpopularniejsze'], ['19', 'XIX w.'], ['20', 'XX w.'], ['21', 'XXI w.']];

export function classicsPanel() {
    const query = el('input', { type: 'text', placeholder: 'Szukaj: gracz, rok lub nazwa', autocomplete: 'off', spellcheck: 'false' });
    const list = el('div', { class: 'game-list scroll' });
    const open = el('button', { class: 'btn block' }, '🏆 Pokaż słynne partie');
    let tab = 'top';
    const show = () => {
        const words = plain(query.value).split(/\s+/).filter(Boolean);
        // bez wpisanego tekstu widać wybraną zakładkę, a szukanie obejmuje wszystkie partie
        for (const b of list.children) b.hidden = words.length ? !words.every(w => b.dataset.find.includes(w)) : b.dataset.tab !== tab;
    };
    const tabs = choiceRow(TABS, tab, (v) => { tab = v; query.value = ''; show(); list.scrollTop = 0; });
    tabs.classList.add('small');
    const box = el('div', { hidden: true, class: 'classics' }, tabs, query, list);

    open.addEventListener('click', async () => {
        if (!box.hidden) { box.hidden = true; return; }
        try {
            if (!list.children.length) (await classics()).forEach(g => list.append(gameButton(g)));
            show();
            box.hidden = false;
        } catch (e) {
            console.warn(e);
            toast('Nie udało się wczytać listy partii', { error: true });
        }
    });
    query.addEventListener('input', show);

    return el('div', { class: 'group' }, el('h3', {}, 'Słynne partie'), open, box);
}
