// Efekty cząsteczkowe na planszy (i w podglądzie w ustawieniach). Czysty DOM + CSS,
// więc nagrywają się razem z kartą. Współrzędne x, y to środek pola w procentach warstwy.
import { el } from '../core/util.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const COLORS = ['#3ddc97', '#ff9100', '#ffd54f', '#4fc3f7', '#ff5c8a', '#b388ff'];
const TEXT = '\uFE0E';   // znaki jako tekst (kolorowany), nie emoji
const STAR = '★' + TEXT, HEART = '♥' + TEXT, FLAKE = '❄' + TEXT, SPARKLE = '✦' + TEXT;
const NOTE = '♪' + TEXT, SKULL = '☠' + TEXT, CROWN = '♛' + TEXT;

function add(layer, cls, x, y, size, vars = {}, ms = 700, glyph = '') {
    const n = el('i', { class: 'fxp ' + cls });
    Object.assign(n.style, { left: x + '%', top: y + '%' });
    if (glyph) { n.textContent = glyph; n.style.fontSize = size + 'px'; }
    else Object.assign(n.style, { width: size + 'px', height: size + 'px' });
    for (const [k, v] of Object.entries(vars)) n.style.setProperty('--' + k, v);
    layer.append(n);
    if (ms) setTimeout(() => n.remove(), ms + 80);
    return n;
}

// count cząsteczek rozlatujących się z punktu
function scatter(layer, cls, x, y, count, radius, size, colors, ms, glyph = '') {
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rnd(-.3, .3), r = radius * rnd(.55, 1.15);
        add(layer, cls, x, y, size * rnd(.6, 1.3), {
            dx: `${Math.cos(a) * r}px`, dy: `${Math.sin(a) * r}px`, rot: `${rnd(-360, 360)}deg`,
            c: colors[i % colors.length], t: `${ms}ms`
        }, ms, glyph);
    }
}

// deszcz (z góry) lub unoszenie (z dołu) przez całą planszę
function shower(layer, cls, count, size, colors, { up = false, glyph = '' } = {}) {
    const w = layer.clientWidth || 320;
    for (let i = 0; i < count; i++) {
        const ms = rnd(1500, 2600), delay = rnd(0, 600);
        const travel = w * (layer.clientHeight && layer.clientWidth ? layer.clientHeight / layer.clientWidth : 1);
        add(layer, cls, rnd(2, 98), up ? 106 : -6, size * rnd(.7, 1.3), {
            dx: `${rnd(-40, 40)}px`, dy: `${(up ? -1 : 1) * travel * rnd(.85, 1.25)}px`, rot: `${up ? rnd(-20, 20) : rnd(-720, 720)}deg`,
            c: pick(colors), t: `${ms}ms`, delay: `${delay}ms`
        }, ms + delay, glyph);
    }
}

function bolt(layer, x, y) {
    const n = add(layer, 'fx-bolt', x, 0, 0, {}, 450);
    n.style.width = (layer.clientWidth || 320) / 9 + 'px';
    n.style.height = Math.max(y, 12) + '%';
    add(layer, 'fx-flash', x, y, (layer.clientWidth || 320) / 4, { t: '450ms' }, 450);
}

export function playFx(layer, kind, x = 50, y = 50, { image = '' } = {}) {
    const cell = (layer.clientWidth || 320) / 8;
    switch (kind) {
        // bicie
        case 'flash': add(layer, 'fx-flash', x, y, cell * 2.2, { t: '450ms' }, 450); break;
        case 'shards': scatter(layer, 'fx-shard', x, y, 16, cell * 1.3, cell * .2, ['#fff3d6', '#ffb74d', '#ff7043', '#e0e0e0'], 620); break;
        case 'ring': add(layer, 'fx-ring', x, y, cell, { t: '550ms', c: '#ff5252' }, 550); add(layer, 'fx-ring', x, y, cell * .6, { t: '700ms', c: '#ffd54f' }, 700); break;
        case 'smoke': scatter(layer, 'fx-smoke', x, y, 9, cell * .7, cell * .8, ['#cfd3dc', '#9aa0ad'], 800); break;
        case 'explosion': playFx(layer, 'flash', x, y); playFx(layer, 'shards', x, y); playFx(layer, 'smoke', x, y); playFx(layer, 'ring', x, y); break;
        case 'stars': scatter(layer, 'fx-glyph', x, y, 12, cell * 1.2, cell * .42, ['#ffd54f', '#fff59d', '#ffffff'], 750, STAR); break;
        case 'hearts': scatter(layer, 'fx-glyph', x, y, 10, cell, cell * .4, ['#ff5c8a', '#ff1744', '#ff8a80'], 850, HEART); break;
        case 'splash': scatter(layer, 'fx-drop', x, y, 18, cell * 1.2, cell * .17, ['#4fc3f7', '#81d4fa', '#e1f5fe'], 650); add(layer, 'fx-ring', x, y, cell, { t: '550ms', c: '#4fc3f7' }, 550); break;
        case 'coins': scatter(layer, 'fx-coin', x, y, 12, cell * 1.2, cell * .28, ['#ffca28'], 750); break;
        case 'lightning': bolt(layer, x, y); break;
        case 'flyaway':
            if (image) {
                const n = add(layer, 'fx-fly-piece', x, y, cell, { dx: `${(x < 50 ? -1 : 1) * cell * rnd(3, 5)}px`, dy: `${-cell * rnd(2, 4)}px`, rot: `${(x < 50 ? -1 : 1) * 720}deg`, t: '900ms' }, 900);
                n.style.backgroundImage = image;
            }
            break;
        // lądowanie figury
        case 'ripple': add(layer, 'fx-ring', x, y, cell, { t: '500ms', c: '#ffffff' }, 500); break;
        case 'sparks': scatter(layer, 'fx-spark', x, y, 10, cell * .95, cell * .12, ['#fff59d', '#ffffff', '#ffca28'], 500); break;
        case 'dust': scatter(layer, 'fx-smoke', x, y + 4, 7, cell * .55, cell * .38, ['#d7c3a0', '#bfa880'], 550); break;
        case 'bubbles': scatter(layer, 'fx-bubble', x, y, 8, cell * .8, cell * .26, ['#b3e5fc'], 800); break;
        case 'petals': scatter(layer, 'fx-petal', x, y, 9, cell * .85, cell * .24, ['#f8bbd0', '#f48fb1', '#fce4ec'], 800); break;
        case 'twinkle': scatter(layer, 'fx-glyph', x, y, 7, cell * .75, cell * .34, ['#ffffff', '#b3e5fc', '#ffd54f'], 700, SPARKLE); break;
        case 'notes': scatter(layer, 'fx-glyph', x, y, 8, cell, cell * .4, COLORS, 850, NOTE); break;
        case 'leaves': scatter(layer, 'fx-petal', x, y, 10, cell * .9, cell * .26, ['#c0712b', '#e0a32e', '#8a9a2b'], 850); break;
        case 'frost': scatter(layer, 'fx-glyph', x, y, 9, cell * .85, cell * .34, ['#ffffff', '#b3e5fc'], 800, FLAKE); break;
        case 'magic': scatter(layer, 'fx-spark', x, y, 14, cell, cell * .1, ['#ce93d8', '#80deea', '#fff59d'], 800); add(layer, 'fx-flash', x, y, cell * 1.4, { t: '400ms' }, 400); break;
        // bicie (kolejne)
        case 'fire': scatter(layer, 'fx-smoke', x, y, 12, cell * .9, cell * .75, ['#ff6d00', '#ffab00', '#dd2c00'], 750); scatter(layer, 'fx-spark', x, y, 14, cell * 1.3, cell * .11, ['#ffd54f', '#ff6d00'], 700); break;
        case 'ice': scatter(layer, 'fx-shard', x, y, 14, cell * 1.2, cell * .24, ['#e1f5fe', '#81d4fa', '#ffffff'], 700); add(layer, 'fx-ring', x, y, cell, { t: '600ms', c: '#b3e5fc' }, 600); break;
        case 'vortex': [0, 120, 240].forEach((d, i) => add(layer, 'fx-swirl', x, y, cell * (1.8 - i * .4), { t: '600ms', delay: d + 'ms', c: ['#7c4dff', '#40c4ff', '#ffffff'][i] }, 600 + d)); break;
        case 'paint': scatter(layer, 'fx-blob', x, y, 16, cell * 1.3, cell * .3, COLORS, 750); break;
        case 'skull': scatter(layer, 'fx-glyph', x, y, 7, cell, cell * .48, ['#eceff1', '#b0bec5'], 850, SKULL); break;
        case 'pixels': scatter(layer, 'fx-pixel', x, y, 22, cell * 1.2, cell * .17, COLORS, 650); break;
        // szach (kolejne)
        case 'exclaim': scatter(layer, 'fx-glyph', x, y, 8, cell, cell * .46, ['#ff1744', '#ffd54f'], 800, '!'); break;
        case 'spotlight': add(layer, 'fx-spot', x, y, cell * 2.4, { t: '900ms' }, 900); break;
        case 'quake': { const host = layer.parentElement; host.classList.remove('fx-quake'); void host.offsetWidth; host.classList.add('fx-quake'); setTimeout(() => host.classList.remove('fx-quake'), 750); scatter(layer, 'fx-smoke', x, y + 4, 8, cell, cell * .4, ['#bfa880', '#8d7b5a'], 600); break; }
        // szach
        case 'alarm': [0, 180, 360].forEach(d => setTimeout(() => add(layer, 'fx-ring', x, y, cell, { t: '600ms', c: '#ff1744' }, 600), d)); break;
        case 'zap': bolt(layer, x, y); scatter(layer, 'fx-spark', x, y, 12, cell, cell * .12, ['#e1f5fe', '#4fc3f7'], 500); break;
        case 'zoom': {
            const host = layer.parentElement;
            host.classList.remove('fx-zoom'); void host.offsetWidth; host.classList.add('fx-zoom');
            setTimeout(() => host.classList.remove('fx-zoom'), 700);
            break;
        }
        // mat
        case 'confetti': shower(layer, 'fx-confetti', 90, 9, COLORS); break;
        case 'starfall': shower(layer, 'fx-fallglyph', 45, cell * .5, ['#ffd54f', '#fff59d', '#ffffff'], { glyph: STAR }); break;
        case 'lovefall': shower(layer, 'fx-fallglyph', 40, cell * .5, ['#ff5c8a', '#ff1744', '#ff8a80'], { up: true, glyph: HEART }); break;
        case 'balloons': shower(layer, 'fx-balloon', 18, cell * .6, COLORS, { up: true }); break;
        case 'coinfall': shower(layer, 'fx-coin fall', 45, cell * .32, ['#ffca28']); break;
        case 'storm': [0, 260, 620, 900].forEach(d => setTimeout(() => bolt(layer, rnd(12, 88), rnd(45, 95)), d)); break;
        case 'crowns': shower(layer, 'fx-fallglyph', 36, cell * .6, ['#ffd54f', '#ffb300', '#fff59d'], { glyph: CROWN }); break;
        case 'snowfall': shower(layer, 'fx-fallglyph', 70, cell * .42, ['#ffffff', '#e1f5fe'], { glyph: FLAKE }); break;
        case 'rainbow': ['#ff1744', '#ff9100', '#ffea00', '#00e676', '#2979ff', '#d500f9'].forEach((c, i) => add(layer, 'fx-ring', x, y, cell * 1.6, { t: '900ms', c, delay: i * 140 + 'ms' }, 900 + i * 140)); break;
        case 'sparklers': [0, 250, 500, 750, 1000].forEach(d => setTimeout(() => { for (const cx of [8, 92]) scatter(layer, 'fx-spark', cx, 92, 16, cell * 1.6, cell * .1, ['#fff59d', '#ffffff', '#ffab00'], 700); }, d)); break;
        case 'fireworks':
            [0, 350, 700, 1050].forEach((d, i) => setTimeout(() =>
                scatter(layer, 'fx-spark', rnd(20, 80), rnd(18, 60), 26, cell * 1.9, cell * .14, [COLORS[i], '#ffffff'], 900), d));
            break;
    }
}

// Smuga za figurą: kilka półprzezroczystych kopii między polem startowym a docelowym
export function trail(layer, image, from, to) {
    for (let i = 0; i < 4; i++) {
        const k = i / 4;
        const n = add(layer, 'fx-ghost', from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k, (layer.clientWidth || 320) / 8,
            { o: String(.18 + k * .35), t: '520ms', delay: `${i * 40}ms` }, 700);
        n.style.backgroundImage = image;
    }
}

// ------------------------------------------------------------ stałe tło nad planszą

const AMBIENT = {
    snow:      { every: 220, cls: 'amb-fall', glyph: FLAKE, size: .32, colors: ['#ffffff', '#e1f5fe'], ms: 6000 },
    petals:    { every: 420, cls: 'amb-fall amb-petal', size: .2, colors: ['#f8bbd0', '#f48fb1'], ms: 6500 },
    rain:      { every: 60, cls: 'amb-rain', size: .05, colors: ['#b3e5fc'], ms: 800 },
    fireflies: { every: 380, cls: 'amb-firefly', size: .1, colors: ['#eeff41', '#ffd54f'], ms: 3500, inside: true },
    twinkle:   { every: 300, cls: 'amb-twinkle', glyph: SPARKLE, size: .34, colors: ['#ffffff', '#ffd54f'], ms: 1600, inside: true },
    bubbles:   { every: 380, cls: 'amb-rise amb-bubble', size: .24, colors: ['#b3e5fc'], ms: 5000 },
    leaves:    { every: 450, cls: 'amb-fall amb-petal', size: .24, colors: ['#c0712b', '#e0a32e', '#8a9a2b'], ms: 6500 },
    hearts:    { every: 450, cls: 'amb-rise amb-twinkle-move', glyph: HEART, size: .36, colors: ['#ff5c8a', '#ff1744'], ms: 6000 },
    notes:     { every: 500, cls: 'amb-rise amb-twinkle-move', glyph: NOTE, size: .38, colors: COLORS, ms: 6000 },
    embers:    { every: 130, cls: 'amb-rise amb-ember', size: .08, colors: ['#ff6d00', '#ffab00'], ms: 3200 },
    stars:     { every: 420, cls: 'amb-fall amb-twinkle-move', glyph: STAR, size: .28, colors: ['#ffffff', '#ffd54f'], ms: 3500 }
};
const timers = new WeakMap();

export function setAmbient(layer, kind) {
    clearInterval(timers.get(layer));
    layer.querySelectorAll('.amb').forEach(n => n.remove());
    const a = AMBIENT[kind];
    if (!a) return;
    let attached = false;
    const timer = setInterval(() => {
        if (!layer.isConnected) { if (attached) clearInterval(timer); return; }
        attached = true;
        if (document.hidden || !layer.clientWidth) return;
        const w = layer.clientWidth, cell = w / 8, h = layer.clientHeight || w;
        const up = a.cls.includes('amb-rise');
        add(layer, 'amb ' + a.cls, rnd(0, 100), a.inside ? rnd(8, 92) : up ? 104 : -4, cell * a.size * rnd(.7, 1.3), {
            c: pick(a.colors), t: `${a.ms * rnd(.8, 1.2)}ms`, dx: `${rnd(-cell, cell)}px`,
            dy: `${a.inside ? rnd(-cell, cell) : (up ? -1 : 1) * h * 1.12}px`, rot: `${rnd(-360, 360)}deg`
        }, a.ms * 1.2, a.glyph);
    }, a.every);
    timers.set(layer, timer);
}

// ------------------------------------------------------------ oceny ruchów

export function annotationFx(layer, symbol, x, y) {
    const cell = (layer.clientWidth || 320) / 8;
    const ring = (c, delay = 0, size = 1) => setTimeout(() => add(layer, 'fx-ring', x, y, cell * size, { t: '620ms', c }, 620), delay);
    const glyphs = (glyph, colors, count, reach) => scatter(layer, 'fx-glyph', x, y, count, cell * reach, cell * .36, colors, 850, glyph);
    switch (symbol) {
        case '!!':
            add(layer, 'fx-flash', x, y, cell * 2.6, { t: '500ms' }, 500);
            ring('#1baaa6'); ring('#7ef2ee', 140, 1.4); ring('#1baaa6', 280, .8);
            glyphs(STAR, ['#1baaa6', '#7ef2ee', '#ffffff'], 14, 1.5);
            break;
        case '!': ring('#4caf50'); scatter(layer, 'fx-spark', x, y, 12, cell, cell * .13, ['#8bf08f', '#ffffff'], 600); break;
        case '!?': ring('#9b7bd6'); glyphs(SPARKLE, ['#9b7bd6', '#d9c8ff'], 9, 1); break;
        case '?!': ring('#e0a800'); glyphs('?', ['#ffd54f', '#e0a800'], 6, .9); break;
        case '?': ring('#ee7a1d'); ring('#ee7a1d', 180); glyphs('?', ['#ee7a1d', '#ffb366'], 8, 1.1); break;
        case '??':
            [0, 180, 360].forEach(d => ring('#e53935', d));
            scatter(layer, 'fx-smoke', x, y, 9, cell * .8, cell * .8, ['#e57373', '#8d2a2a'], 800);
            glyphs('?', ['#ff5252', '#ffffff'], 10, 1.4);
            break;
    }
}

// ------------------------------------------------------------ zamatowany król

export const KING_CLASSES = ['k-fall', 'k-shatter', 'k-launch', 'k-vortex', 'k-sink', 'k-ghost', 'k-burn', 'k-freeze', 'k-crown'];

// node: element figury króla (animuje go CSS), x, y: środek jego pola w warstwie efektów
export function playKingFx(layer, node, kind, x, y) {
    if (!node || kind === 'none') return;
    const cell = (layer.clientWidth || 320) / 8;
    node.classList.remove(...KING_CLASSES); void node.offsetWidth;
    node.classList.add('k-' + kind);
    const later = (delay, t = 700) => ({ t: t + 'ms', delay: delay + 'ms' });
    if (kind === 'shatter') {
        // dziewięć kawałków obrazka króla rozlatuje się na boki
        for (let i = 0; i < 9; i++) {
            const col = i % 3, row = Math.floor(i / 3);
            const step = cell / 3 * 100;
            const n = add(layer, 'fx-piece-bit', x + (col - 1) * step / (layer.clientWidth || 320), y + (row - 1) * step / (layer.clientHeight || 320), cell / 3, {
                dx: `${(col - 1) * cell * rnd(.7, 1.6) + rnd(-8, 8)}px`, dy: `${(row - 1) * cell * rnd(.5, 1.2) + cell * rnd(.3, 1)}px`,
                rot: `${rnd(-260, 260)}deg`, ...later(550, 900)
            }, 1500);
            Object.assign(n.style, { backgroundImage: node.style.backgroundImage, backgroundPosition: `${col * 50}% ${row * 50}%` });
        }
    } else if (kind === 'ghost') {
        const n = add(layer, 'fx-soul', x, y, cell, later(500, 1400), 1900);
        n.style.backgroundImage = node.style.backgroundImage;
    } else if (kind === 'burn') {
        for (let i = 0; i < 26; i++) add(layer, 'fx-flame', x + rnd(-4, 4), y + rnd(0, 5), cell * rnd(.25, .6), { dx: `${rnd(-12, 12)}px`, dy: `${-cell * rnd(.6, 1.5)}px`, c: pick(['#ff6d00', '#ffab00', '#dd2c00']), ...later(rnd(200, 1200), 800) }, 2000);
    } else if (kind === 'freeze') {
        add(layer, 'fx-ring', x, y, cell, { c: '#b3e5fc', ...later(300, 700) }, 1000);
        const n = add(layer, 'fx-ice', x, y, cell, later(350, 600), 0);
        n.classList.add('keep');
        scatter(layer, 'fx-glyph', x, y, 10, cell, cell * .34, ['#ffffff', '#b3e5fc'], 900, FLAKE);
    } else if (kind === 'crown') {
        add(layer, 'fx-crown', x, y - 4, cell * .7, { dx: `${(x < 50 ? 1 : -1) * cell * 1.6}px`, dy: `${cell * 1.4}px`, c: '#ffd54f', ...later(250, 1100) }, 1350, CROWN);
    } else if (kind === 'vortex') playFx(layer, 'vortex', x, y);
    else if (kind === 'launch') add(layer, 'fx-flash', x, y, cell * 1.8, later(250, 400), 650);
}
