// Szkielet interfejsu budowany raz przy starcie. Zwraca referencje do kluczowych elementów.
import { el } from '../core/util.js';
import { ICONS } from './icons.js';

const MODE_LABELS = [['analyze', 'Analiza'], ['friend', 'Kolega'], ['computer', 'Komputer'], ['editor', 'Edytor']];

const iconBtn = (id, icon, label, cls = '') =>
    el('button', { id, class: 'icon-btn ' + cls, 'aria-label': label, title: label, html: ICONS[icon] });

const playerCard = (side) => el('div', { class: `player ${side}`, dataset: { side } },
    el('span', { class: 'dot' }),
    el('span', { class: 'p-name' }),
    el('span', { class: 'p-rating' }),
    el('span', { class: 'p-caps' }),
    el('span', { class: 'p-diff' }));

export function buildShell(root) {
    const modes = el('nav', { class: 'modes', role: 'tablist', 'aria-label': 'Tryb' },
        MODE_LABELS.map(([id, label]) => el('button', { class: 'mode-btn', role: 'tab', dataset: { mode: id } }, label)));

    const topbar = el('header', { class: 'topbar chrome' },
        iconBtn('btn-game', 'game', 'Partia: wczytaj, zapisz'),
        modes,
        iconBtn('btn-settings', 'settings', 'Ustawienia'));

    const meta = el('section', { class: 'meta' },
        el('div', { class: 'meta-line' }, el('span', { id: 'meta-date' }), el('span', { id: 'meta-event', class: 'meta-event' }), el('span', { id: 'meta-site' })),
        el('div', { class: 'meta-line meta-sub' }, el('span', { id: 'meta-round' }), el('span', { id: 'meta-result' })),
        el('div', { class: 'meta-opening' }, el('span', { id: 'meta-eco' }), el('span', { id: 'meta-opening' })));

    const board = el('div', { class: 'board', id: 'board', role: 'application', 'aria-label': 'Szachownica' });
    const evalBar = el('div', { class: 'eval', id: 'eval' }, el('i', { class: 'eval-fill', id: 'eval-fill' }), el('span', { class: 'eval-label', id: 'eval-label' }));

    const controls = el('div', { class: 'controls chrome' },
        iconBtn('btn-first', 'first', 'Na początek'),
        iconBtn('btn-prev', 'prev', 'Cofnij'),
        el('button', { class: 'btn new-game', id: 'btn-new', hidden: true }, '🔄 Nowa gra'),
        iconBtn('btn-play', 'play', 'Odtwarzaj / pauza', 'primary'),
        iconBtn('btn-next', 'next', 'Dalej'),
        iconBtn('btn-last', 'last', 'Na koniec'),
        iconBtn('btn-flip', 'flip', 'Obróć planszę'),
        iconBtn('btn-info', 'info', 'Ocena i komentarze'));

    const stage = el('main', { class: 'stage' },
        meta,
        playerCard('top'),
        el('div', { class: 'board-row' }, el('div', { class: 'board-wrap' }, board), evalBar),
        playerCard('bottom'),
        el('div', { class: 'progress', id: 'progress' }, el('i', { id: 'progress-fill' })),
        controls,
        el('div', { class: 'editor-panel chrome', id: 'editor-panel', hidden: true }),
        el('div', { class: 'train-panel', id: 'train-panel', hidden: true }),
        el('div', { id: 'subtitle', class: 'subtitle', 'aria-live': 'polite' }),
        el('div', { id: 'info-panel', class: 'info-panel', hidden: true }),
        el('section', { class: 'moves', id: 'moves', 'aria-label': 'Lista ruchów' }));

    const extras = [
                el('div', { id: 'countdown', class: 'countdown' }),
        el('div', { id: 'rec-dot', class: 'rec-dot' }),
        el('div', { id: 'cinema', class: 'cinema' },
            el('div', { id: 'cin-top', class: 'cin-panel top' }),
            el('div', { id: 'cin-bottom', class: 'cin-panel bottom' }),
            el('div', { id: 'cin-text', class: 'cin-text' }),
            el('div', { id: 'cin-outro', class: 'cin-outro' },
                el('img', { id: 'cin-img', alt: '' }),
                el('h2', { id: 'cin-msg' })))
    ];

    root.append(topbar, stage, ...extras);
    return { board, evalBar, controls, stage, modes };
}
