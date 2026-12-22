// Efekty cząsteczkowe na planszy (i w podglądzie w ustawieniach). Czysty DOM + CSS,
// więc nagrywają się razem z kartą. Współrzędne x, y to środek pola w procentach warstwy.
import { el } from '../core/util.js';

const rnd = (a, b) => a + Math.random() * (b - a);
const COLORS = ['#3ddc97', '#ff9100', '#ffd54f', '#4fc3f7', '#ff5c8a', '#b388ff'];

function add(layer, cls, x, y, size, vars = {}, ms = 700) {
    const n = el('i', { class: 'fxp ' + cls });
    Object.assign(n.style, { left: x + '%', top: y + '%', width: size + 'px', height: size + 'px' });
    for (const [k, v] of Object.entries(vars)) n.style.setProperty('--' + k, v);
    layer.append(n);
    setTimeout(() => n.remove(), ms + 80);
    return n;
}

// count cząsteczek rozlatujących się z punktu
function scatter(layer, cls, x, y, count, radius, size, colors, ms) {
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + rnd(-.3, .3), r = radius * rnd(.55, 1.15);
        add(layer, cls, x, y, size * rnd(.6, 1.3), {
            dx: `${Math.cos(a) * r}px`, dy: `${Math.sin(a) * r}px`, rot: `${rnd(-360, 360)}deg`,
            c: colors[i % colors.length], t: `${ms}ms`
        }, ms);
    }
}

export function playFx(layer, kind, x = 50, y = 50) {
    const cell = (layer.clientWidth || 320) / 8;
    switch (kind) {
        // bicie
        case 'flash': add(layer, 'fx-flash', x, y, cell * 2.2, { t: '450ms' }, 450); break;
        case 'shards': scatter(layer, 'fx-shard', x, y, 16, cell * 1.3, cell * .2, ['#fff3d6', '#ffb74d', '#ff7043', '#e0e0e0'], 620); break;
        case 'ring': add(layer, 'fx-ring', x, y, cell, { t: '550ms', c: '#ff5252' }, 550); add(layer, 'fx-ring', x, y, cell * .6, { t: '700ms', c: '#ffd54f' }, 700); break;
        case 'smoke': scatter(layer, 'fx-smoke', x, y, 9, cell * .7, cell * .8, ['#cfd3dc', '#9aa0ad'], 800); break;
        // lądowanie figury
        case 'ripple': add(layer, 'fx-ring', x, y, cell, { t: '500ms', c: '#ffffff' }, 500); break;
        case 'sparks': scatter(layer, 'fx-spark', x, y, 10, cell * .95, cell * .12, ['#fff59d', '#ffffff', '#ffca28'], 500); break;
        case 'dust': scatter(layer, 'fx-smoke', x, y + 4, 7, cell * .55, cell * .38, ['#d7c3a0', '#bfa880'], 550); break;
        // mat
        case 'confetti': {
            const w = layer.clientWidth || 320;
            for (let i = 0; i < 90; i++) {
                const ms = rnd(1500, 2600);
                add(layer, 'fx-confetti', rnd(0, 100), -4, rnd(6, 11), {
                    dx: `${rnd(-40, 40)}px`, dy: `${w * rnd(.8, 1.2)}px`, rot: `${rnd(-720, 720)}deg`,
                    c: COLORS[i % COLORS.length], t: `${ms}ms`, delay: `${rnd(0, 500)}ms`
                }, ms + 500);
            }
            break;
        }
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
