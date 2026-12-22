// Sekcja „Słynne partie” w arkuszu partii: wbudowana kolekcja z assets/games/classics.json.
import { el } from '../core/util.js';
import { lang } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { loadPGN } from '../app/session.js';
import { closeSheet } from './sheet.js';

let cache = null;
async function classics() {
    if (cache) return cache;
    const res = await fetch('assets/games/classics.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return (cache = await res.json());
}

const tag = (pgn, name) => new RegExp(`\\[${name} "([^"]*)"\\]`).exec(pgn)?.[1] || '';
// bez znaków diakrytycznych, żeby „spasski” i „Spasski” oraz „mysłow” i „myslow” pasowały
const plain = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');

function gameButton(g) {
    const title = lang === 'pl' ? g.pl : g.en;
    const players = `${tag(g.pgn, 'White')} – ${tag(g.pgn, 'Black')}`;
    const button = el('button', { class: 'game-item', onclick: () => { if (loadPGN(g.pgn)) closeSheet(); } },
        el('b', {}, title),
        el('small', {}, `${players} · ${g.year} · ${tag(g.pgn, 'Result')}`));
    button.dataset.find = plain(`${g.pl} ${g.en} ${players} ${g.year}`);
    return button;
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
