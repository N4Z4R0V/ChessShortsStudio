// Podglądy w ustawieniach: mała plansza z figurami, kafelki wyboru planszy i figur, pokaz efektów.
import { settings } from '../core/settings.js';
import { BOARD_THEMES, PIECE_SETS } from '../core/config.js';
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { pieceUrl, badgeNode } from './board.js';
import { playFx, setAmbient, playKingFx, KING_CLASSES, annotationFx } from './fx.js';
import { drawArrow } from './arrows.js';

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
    const hero = pieceNode('wQ'), victim = pieceNode('bR'), king = pieceNode('bK');
    const badges = el('div', { class: 'badges' });
    const cells = board.querySelectorAll('.sq');
    board.append(badges, layer);
    const reset = () => {
        cells[10].append(hero); cells[13].append(victim); cells[22].append(king); victim.hidden = false;
        king.classList.remove(...KING_CLASSES); badges.replaceChildren();
        layer.querySelectorAll('.keep').forEach(n => n.remove());
    };
    const mated = () => playKingFx(layer, king, settings.get('kingFx'), 81.25, 62.5);
    const rate = () => {
        badges.replaceChildren(badgeNode({ x: 5, y: 1 }, '!!', 'brilliant', settings.get('badgeStyle'), t('Genialny ruch')));
        if (settings.get('annotationFx')) annotationFx(layer, '!!', x, y);
    };
    reset();
    const x = 68.75, y = 37.5;   // środek pola bicia
    const show = (key, image) => playFx(layer, settings.get(key), x, y, { image });
    const run = () => {
        reset();
        layer.querySelectorAll('.fxp:not(.amb)').forEach(n => n.remove());
        setTimeout(() => {
            victim.hidden = true; cells[13].append(hero);
            show(settings.get('captureFx') !== 'none' ? 'captureFx' : 'landFx', victim.style.backgroundImage);
        }, 250);
        setTimeout(() => show('checkFx'), 1100);
        setTimeout(() => { show('mateFx'); mated(); }, 2000);
    };
    const wrap = el('div', { class: 'fx-demo' }, board, el('button', { class: 'btn small', onclick: run }, '▶ Pokaż efekt'));
    setAmbient(layer, settings.get('ambientFx'));
    settings.onAny((key) => {
        if (!wrap.isConnected) return;
        if (key === 'ambientFx') setAmbient(layer, settings.get(key));
        else if (key === 'badgeStyle' || key === 'kingFx') {
            reset();
            if (key === 'kingFx') mated(); else { victim.hidden = true; cells[13].append(hero); rate(); }
        } else if (['captureFx', 'landFx', 'checkFx', 'mateFx'].includes(key)) {
            reset();
            layer.querySelectorAll('.fxp:not(.amb)').forEach(n => n.remove());
            victim.hidden = key === 'captureFx';
            show(key, victim.style.backgroundImage);
        }
    });
    return wrap;
}

const ACCENTS = ['#3ddc97', '#4fc3f7', '#5b8cff', '#b388ff', '#ff5c8a', '#ff6b5e', '#ff9100', '#ffd54f'];

export function accentPicker(item) {
    const key = item.key;
    const custom = el('input', { type: 'color', class: 'accent-custom', 'aria-label': 'Własny kolor', title: 'Własny kolor', oninput: () => settings.set(key, custom.value) });
    const dots = ACCENTS.map(c => {
        const b = el('button', { class: 'accent-dot', 'aria-label': c, onclick: () => settings.set(key, c) });
        b.style.background = c;
        b.dataset.value = c;
        return b;
    });
    const row = el('div', { class: 'accent-row' }, ...dots, custom);
    live(row, [key], () => {
        const v = settings.get(key);
        dots.forEach(b => b.classList.toggle('active', b.dataset.value === v));
        custom.classList.toggle('active', !ACCENTS.includes(v));
        custom.value = v;
    });
    return el('div', { class: 'set-row' }, el('span', {}, item.label), row);
}

// podświetlenie pól i strzałka na małej planszy (ruch skoczka, żeby było widać też kąt)
export function hintPreview() {
    const board = miniBoard([[], [], [], []].map(() => Array(8).fill(null)));
    const cells = board.querySelectorAll('.sq');
    const from = cells[25], to = cells[19];      // ruch skoczka o dwa pola w bok i jedno w górę
    to.append(pieceNode('wN'));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'arrows');
    svg.setAttribute('viewBox', '0 0 100 50');
    board.append(svg);
    const wrap = el('div', { class: 'fx-demo' }, board);
    live(wrap, ['showLastMove', 'highlightStyle', 'showArrow', 'arrowStyle', 'pieceSet'], () => {
        board.dataset.hl = settings.get('highlightStyle');
        for (const c of [from, to]) c.classList.toggle('last', settings.get('showLastMove'));
        to.querySelector('b').style.backgroundImage = `url(${pieceUrl('wN')})`;
        const show = settings.get('showArrow');
        drawArrow(svg, show ? { x: 18.75, y: 43.75 } : null, show ? { x: 43.75, y: 31.25 } : null, settings.get('arrowStyle'));
    });
    return wrap;
}
