// Arkusz „Moje partie”: otwieranie, analiza i usuwanie zapisanych gier.
import { el } from '../core/util.js';
import { t, lang } from '../core/i18n.js';
import { loadPGN } from '../app/session.js';
import { list, remove } from '../app/history.js';
import { openSheet, closeSheet } from './sheet.js';
import { openReview } from './review-sheet.js';
import { icon } from './icons.js';

const when = (iso) => new Date(iso).toLocaleString(lang === 'pl' ? 'pl-PL' : 'en-GB', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export function openHistorySheet() {
    const box = el('div', { class: 'game-list' });
    const show = () => {
        const entries = list();
        box.replaceChildren(...entries.map(e => {
            const name = [e.white, e.black].filter(Boolean).join(' – ') || t('Partia');
            const result = e.result && e.result !== '*' ? e.result : t('niedokończona');
            const open = el('button', { class: 'game-item', onclick: () => { if (loadPGN(e.pgn)) closeSheet(); } },
                el('b', {}, name, e.analyzed ? el('span', { class: 'mark' }, '🔍') : ''), el('small', {}, `${when(e.date)} · ${t('ruchów: {n}', { n: e.moves })} · ${result}`));
            const check = el('button', { class: 'game-film', title: 'Analiza całej partii', 'aria-label': 'Analiza całej partii', onclick: () => { if (loadPGN(e.pgn)) openReview(); } }, '🔍');
            // usuwanie wymaga drugiego dotknięcia
            const del = el('button', { class: 'game-film', title: 'Usuń', 'aria-label': 'Usuń', onclick: () => {
                if (del.classList.contains('arm')) { remove(e.id); show(); return; }
                del.classList.add('arm'); del.replaceChildren(icon('check'));
                setTimeout(() => { del.classList.remove('arm'); del.replaceChildren(icon('trash')); }, 3000);
            } }, '🗑');
            return el('div', { class: 'game-row' }, open, check, del);
        }));
        if (!entries.length) box.append(el('div', { class: 'info' }, 'Nie ma jeszcze zapisanych partii. Zagraj z kolegą lub komputerem, a partia zapisze się sama.'));
    };
    show();
    openSheet({ title: 'Moje partie', content: [box] });
}
