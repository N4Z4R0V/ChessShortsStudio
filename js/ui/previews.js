// Podglądy w ustawieniach: mała plansza z figurami, kafelki wyboru planszy i figur, pokaz efektów.
import { settings } from '../core/settings.js';
import { BOARD_THEMES, PIECE_SETS } from '../core/config.js';
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { pieceUrl, badgeNode } from './board.js';
import { playFx, setAmbient, playKingFx, KING_CLASSES, annotationFx, trail } from './fx.js';
import { cinemaImage, introSlots } from '../media/cinematic.js';
import { posterUrl, POSTER_STYLES } from '../media/posters.js';
import { bus } from '../core/bus.js';
import { drawArrow } from './arrows.js';
import { colorPicker } from './color-picker.js';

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
    live(wrap, ['pieceSet', 'showCoords', 'orientation'], () => {
        const flip = settings.get('orientation') === 'black';
        const rows = [back('b'), Array(8).fill('bP'), Array(8).fill('wP'), back('w')];
        const board = miniBoard(flip ? rows.reverse().map(r => r.slice().reverse()) : rows);
        if (settings.get('showCoords')) board.querySelectorAll('.sq').forEach((cell, i) => {
            const x = i % 8, y = Math.floor(i / 8);
            if (x === 0) cell.append(el('i', { class: 'coord rank' }, String(flip ? y + 1 : 4 - y)));
            if (y === 3) cell.append(el('i', { class: 'coord file' }, 'abcdefgh'[flip ? 7 - x : x]));
        });
        wrap.replaceChildren(board);
    });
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
        if (o.theme?.textured && !grid.querySelector('.swatch-title')) grid.append(el('div', { class: 'swatch-title' }, 'Tekstury'));
        grid.append(el('button', { class: 'swatch', dataset: { value: o.value }, onclick: () => settings.set(key, o.value) }, art, el('span', {}, o.label)));
    }
    live(grid, [key], () => grid.querySelectorAll('.swatch').forEach(b => {
        const on = b.dataset.value === settings.get(key);
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on);
    }));
    return el('div', { class: 'set-row' }, el('span', {}, item.label), grid);
}

// ------------------------------------------------------------ plansza pokazowa efektów i wskazówek
// Zbudowana z tych samych klas co prawdziwa plansza, więc każdy styl działa tu tak jak w grze.

const FILES = 'abcdefgh';
const FROM = { x: 2, y: 3 }, TO = { x: 4, y: 1 }, KING = { x: 7, y: 1 }, HINTS = [{ x: 3, y: 2 }, { x: 5, y: 0 }, { x: 4, y: 2 }];
const at = ({ x, y }) => ({ x: x * 12.5 + 6.25, y: y * 25 + 12.5 });   // środek pola w % planszy 8×4

export function fxDemo() {
    const squares = el('div', { class: 'squares' });
    for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) {
        const cell = el('div', { class: 'sq ' + ((x + y) % 2 ? 'dark' : 'light') });
        if (x === 0) cell.append(el('i', { class: 'coord rank' }, String(4 - y)));
        if (y === 3) cell.append(el('i', { class: 'coord file' }, FILES[x]));
        squares.append(cell);
    }
    const sqEl = ({ x, y }) => squares.children[y * 8 + x];
    const arrows = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    arrows.setAttribute('class', 'arrows');
    arrows.setAttribute('viewBox', '0 0 100 50');
    const pieces = el('div', { class: 'pieces' }), badges = el('div', { class: 'badges' }), layer = el('div', { class: 'fx' });
    const board = el('div', { class: 'board demo' }, squares, arrows, pieces, badges, layer);

    const piece = (code) => el('div', { class: 'piece', dataset: { code } });
    const hero = piece('wQ'), victim = piece('bR'), king = piece('bK');
    pieces.append(victim, king, hero);
    const place = (node, p) => { node.style.translate = `${p.x * 100}% ${p.y * 100}%`; };
    const image = (node) => `url(${pieceUrl(node.dataset.code)})`;

    let timers = [];
    const later = (ms, fn) => timers.push(setTimeout(() => { if (board.isConnected) fn(); }, ms));

    function decorate(moved) {
        for (const c of squares.children) { c.classList.remove('last', 'hint', 'check'); c.removeAttribute('data-ann'); }
        if (moved && settings.get('showLastMove')) { sqEl(FROM).classList.add('last'); sqEl(TO).classList.add('last'); }
        if (settings.get('showLegal')) HINTS.forEach(p => sqEl(p).classList.add('hint'));
        const show = moved && settings.get('showArrow');
        const point = (p) => ({ x: p.x * 12.5 + 6.25, y: p.y * 12.5 + 6.25 });
        drawArrow(arrows, show ? point(FROM) : null, show ? point(TO) : null, settings.get('arrowStyle'));
    }

    // układ spoczynkowy: po ruchu (moved) albo przed nim
    function reset(moved = true) {
        timers.forEach(clearTimeout); timers = [];
        layer.querySelectorAll('.fxp:not(.amb), .banner').forEach(n => n.remove());
        badges.replaceChildren();
        board.classList.remove('shake', 'in-check', 'fx-zoom', 'fx-quake');
        board.classList.toggle('no-coords', !settings.get('showCoords'));
        board.classList.toggle('piece-glow', settings.get('pieceGlow'));
        board.dataset.hl = settings.get('highlightStyle');
        board.dataset.anim = settings.get('moveAnim');
        pieces.classList.add('no-anim');
        hero.classList.remove('hop', 'moved'); king.classList.remove(...KING_CLASSES);
        for (const node of [hero, victim, king]) node.style.backgroundImage = image(node);
        place(hero, moved ? TO : FROM); place(victim, TO); place(king, KING);
        victim.hidden = moved;
        decorate(moved);
        void board.offsetWidth;
        pieces.classList.remove('no-anim');
    }

    const fx = (key, p, extra) => playFx(layer, settings.get(key), at(p).x, at(p).y, extra);
    const shout = (text, kind) => { if (settings.get('banners')) layer.append(el('div', { class: 'banner show ' + kind }, text)); };

    function move(capture) {
        reset(false);
        victim.hidden = !capture;
        later(250, () => {
            hero.classList.add('hop', 'moved');
            place(hero, TO);
            decorate(true);
            if (settings.get('trail')) trail(layer, image(hero), at(FROM), at(TO));
            const taken = capture ? image(victim) : '';
            later(200, () => {
                victim.hidden = true;
                fx(capture && settings.get('captureFx') !== 'none' ? 'captureFx' : 'landFx', TO, { image: taken });
                if (capture && settings.get('shake')) board.classList.add('shake');
            });
        });
    }

    function rate() {
        reset();
        if (settings.get('moveBadges')) {
            badges.append(badgeNode(TO, '!!', 'brilliant', settings.get('badgeStyle'), t('Genialny ruch'), 4));
            sqEl(TO).setAttribute('data-ann', 'brilliant');
        }
        if (settings.get('annotationFx')) annotationFx(layer, '!!', at(TO).x, at(TO).y);
    }

    function check() {
        reset();
        sqEl(KING).classList.add('check');
        board.classList.toggle('in-check', settings.get('vignette'));
        shout(t('SZACH'), 'check');
        fx('checkFx', KING);
        later(1600, () => layer.querySelectorAll('.banner').forEach(n => n.remove()));
    }

    function mate() {
        reset();
        sqEl(KING).classList.add('check');
        shout(t('MAT'), 'mate');
        playKingFx(layer, king, settings.get('kingFx'), at(KING).x, at(KING).y);
        fx('mateFx', KING);
        later(2200, () => layer.querySelectorAll('.banner').forEach(n => n.remove()));
    }

    function run() {
        move(true);
        const rest = timers.length;
        const then = (ms, fn) => setTimeout(() => { if (board.isConnected) fn(); }, ms);
        sequence.forEach(clearTimeout);
        sequence = [then(1300, rate), then(2900, check), then(4600, mate)];
        return rest;
    }
    let sequence = [];

    // zmiana ustawienia pokazuje od razu to, czego dotyczy
    const DEMOS = {
        moveAnim: () => move(false), trail: () => move(false), pieceGlow: () => move(false), landFx: () => move(false),
        captureFx: () => move(true), shake: () => move(true),
        moveBadges: rate, badgeStyle: rate, annotationFx: rate,
        checkFx: check, vignette: check, banners: check,
        mateFx: mate, kingFx: mate
    };
    const STILL = ['showLastMove', 'highlightStyle', 'showArrow', 'arrowStyle', 'showLegal', 'showCoords', 'pieceSet'];

    const wrap = el('div', { class: 'fx-demo' }, board, el('button', { class: 'btn small', onclick: run }, '▶ Pokaż efekt'));
    setAmbient(layer, settings.get('ambientFx'));
    reset();
    settings.onAny((key) => {
        if (!wrap.isConnected) return;
        if (key === 'ambientFx') setAmbient(layer, settings.get(key));
        else if (DEMOS[key] || STILL.includes(key)) {
            sequence.forEach(clearTimeout);
            if (DEMOS[key]) DEMOS[key](); else reset();
        }
    });
    return wrap;
}

// ------------------------------------------------------------ napisy oraz intro i outro

// nagłówek w wybranym stylu (styl działa przez atrybut na <body>)
export function captionPreview(text = () => t('Znajdź mata w {n}!', { n: 2 })) {
    const title = el('div', { class: 'pz-title' });
    const node = el('div', { class: 'cap-demo' }, title);
    node.update = () => { title.textContent = text(); };
    node.update();
    return node;
}

export function cinemaPreview(kind) {
    const node = el('div', { class: 'cine-demo ' + kind });
    let turn = 0;
    const render = async () => {
        const mine = ++turn;
        const slots = kind === 'outro' ? ['outro'] : introSlots();
        const urls = await Promise.all(slots.map(cinemaImage));
        if (mine !== turn) return;   // w międzyczasie wybrano coś innego
        const panel = (url) => { const d = el('i', { class: 'cine-pic' }); if (url) d.style.backgroundImage = `url(${url})`; return d; };
        const text = settings.get(kind === 'outro' ? 'outroText' : 'introText') || t('Tu pojawi się napis');
        node.replaceChildren(...urls.map(panel), el('b', { class: 'cine-title' }, text));
    };
    render();
    const refresh = () => { if (node.isConnected) render(); };
    const KEYS = ['introText', 'outroText', 'introMode', 'introWhiteImg', 'introBlackImg', 'introSingleImg', 'outroImg', 'pieceSet', 'orientation'];
    settings.onAny((key) => { if (KEYS.includes(key)) refresh(); });
    bus.on('cinema:images', refresh);
    return node;
}

const ACCENTS = ['#3ddc97', '#4fc3f7', '#5b8cff', '#b388ff', '#ff5c8a', '#ff6b5e', '#ff9100', '#ffd54f'];

export function accentPicker(item) {
    const key = item.key;
    const custom = el('button', { class: 'accent-dot accent-custom', 'aria-label': 'Własny kolor', title: 'Własny kolor', 'aria-expanded': 'false' });
    const dots = ACCENTS.map(c => {
        const b = el('button', { class: 'accent-dot', 'aria-label': c, onclick: () => settings.set(key, c) });
        b.style.background = c;
        b.dataset.value = c;
        return b;
    });
    const row = el('div', { class: 'accent-row' }, ...dots, custom);
    const node = el('div', { class: 'set-row' }, el('span', {}, item.label), row);
    let picker = null;
    custom.addEventListener('click', () => {
        if (picker) { picker.remove(); picker = null; }
        else {
            picker = colorPicker(settings.get(key), (v) => settings.set(key, v));
            node.append(picker);
            picker.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        custom.setAttribute('aria-expanded', String(!!picker));
    });
    live(row, [key], () => {
        const v = settings.get(key);
        dots.forEach(b => b.classList.toggle('active', b.dataset.value === v));
        custom.classList.toggle('active', !ACCENTS.includes(v));
        custom.style.setProperty('--own', ACCENTS.includes(v) ? 'transparent' : v);
        picker?.sync(v);
    });
    return node;
}



// wybór obrazu: brak, gotowe style (miniatury) albo własny plik
export function gallery(item) {
    const row = el('div', { class: 'gallery' });
    const mark = () => [...row.children].forEach(b => b.classList.toggle('active', b.dataset.v === settings.get(item.key)));
    const add = (value, label, onclick) => {
        const b = el('button', { class: 'pick ' + value, dataset: { v: value }, title: label, 'aria-label': label, onclick },
            value === 'none' || value === 'custom' ? el('span', {}, label) : '');
        row.append(b);
        return b;
    };
    add('none', 'Brak', () => settings.set(item.key, 'none'));
    for (const [value, label] of POSTER_STYLES) {
        const b = add(value, label, () => settings.set(item.key, value));
        posterUrl(value, item.slot).then(url => { b.style.backgroundImage = `url(${url})`; });
    }
    add('custom', 'Własny', () => bus.emit('action:pick-' + item.slot));
    mark();
    settings.on(item.key, () => { if (row.isConnected) mark(); });
    return el('div', { class: 'set-row' }, el('span', {}, item.label), row);
}
