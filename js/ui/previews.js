// Podglądy w ustawieniach: mała plansza z figurami, kafelki wyboru planszy i figur, pokaz efektów.
import { settings } from '../core/settings.js';
import { BOARD_THEMES, PIECE_SETS } from '../core/config.js';
import { el } from '../core/util.js';
import { pieceUrl } from './board.js';
import { playFx } from './fx.js';

const sq = (dark, piece) => el('div', { class: 'sq ' + (dark ? 'dark' : 'light') }, ...(piece ? [piece] : []));

function pieceNode(code, set) {
    const b = el('b');
    b.style.backgroundImage = `url(${set ? `assets/pieces/${set}/${code}.svg` : pieceUrl(code)})`;
    return b;
}

function miniBoard(rows) {
    const board = el('div', { class: 'mini-board' });
    rows.forEach((row, y) => row.forEach((code, x) => board.append(sq((x + y) % 2 === 1, code ? pieceNode(code) : null))));
    return board;
}

// odświeża węzeł po zmianie ustawienia, dopóki jest widoczny w arkuszu
function live(node, keys, update) {
    update();
    settings.onAny((key) => { if (node.isConnected && keys.includes(key)) update(); });
}

export function boardPreview() {
    const wrap = el('div', { class: 'preview-wrap' });
    const back = (c) => ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'].map(p => c + p);
    live(wrap, ['pieceSet'], () => wrap.replaceChildren(miniBoard([back('b'), Array(8).fill('bP'), Array(8).fill('wP'), back('w')])));
    return wrap;
}

export function swatches(item) {
    const key = item.key;
    const list = item.kind === 'board'
        ? Object.entries(BOARD_THEMES).map(([value, t]) => ({ value, label: t.label, theme: t }))
        : PIECE_SETS.map(([value, label]) => ({ value, label }));
    const grid = el('div', { class: 'swatches' });
    for (const o of list) {
        const art = el('div', { class: 'swatch-art' });
        if (o.theme) {
            for (const dark of [false, true, true, false]) {
                const s = sq(dark);
                // własne kolory kafelka zamiast wybranego motywu
                s.style.background = dark
                    ? `${o.theme.darkImg || 'none'}, ${o.theme.dark}`
                    : `${o.theme.lightImg || 'none'}, ${o.theme.light}`;
                art.append(s);
            }
        } else {
            art.append(sq(false, pieceNode('wN', o.value)), sq(true, pieceNode('bQ', o.value)), sq(true, pieceNode('wK', o.value)), sq(false, pieceNode('bN', o.value)));
        }
        grid.append(el('button', { class: 'swatch', dataset: { value: o.value }, onclick: () => settings.set(key, o.value) }, art, el('span', {}, o.label)));
    }
    live(grid, [key], () => grid.querySelectorAll('.swatch').forEach(b => {
        const on = b.dataset.value === settings.get(key);
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on);
    }));
    return el('div', { class: 'set-row' }, el('span', {}, item.label), grid);
}

export function fxDemo() {
    const board = miniBoard([[], [], [], []].map(() => Array(8).fill(null)));
    const layer = el('div', { class: 'fx' });
    const hero = pieceNode('wQ'), victim = pieceNode('bR');
    const cells = board.querySelectorAll('.sq');
    board.append(layer);
    const reset = () => { cells[10].append(hero); cells[13].append(victim); victim.hidden = false; };
    reset();
    // bicie na polu obok, a po chwili efekt mata
    const run = () => {
        reset();
        layer.replaceChildren();
        setTimeout(() => {
            victim.hidden = true; cells[13].append(hero);
            const x = 68.75, y = 37.5;
            playFx(layer, settings.get('captureFx') !== 'none' ? settings.get('captureFx') : settings.get('landFx'), x, y);
        }, 250);
        setTimeout(() => playFx(layer, settings.get('mateFx')), 1100);
    };
    const wrap = el('div', { class: 'preview-wrap' }, board, el('button', { class: 'btn small', onclick: run }, '▶ Pokaż efekt'));
    settings.onAny((key) => { if (wrap.isConnected && ['captureFx', 'mateFx', 'landFx'].includes(key)) run(); });
    return wrap;
}
