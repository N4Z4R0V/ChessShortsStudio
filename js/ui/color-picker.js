// Wybierak dowolnego koloru w stylu aplikacji (zamiast systemowego okna): pole nasycenia i jasności, pasek odcienia, kod HEX.
import { el, clamp } from '../core/util.js';

function toHsv(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: h * 60, s: max ? d / max : 0, v: max };
}

function toHex({ h, s, v }) {
    const part = (n) => {
        const k = (n + h / 60) % 6;
        return Math.round((v - v * s * clamp(Math.min(k, 4 - k), 0, 1)) * 255).toString(16).padStart(2, '0');
    };
    return '#' + part(5) + part(3) + part(1);
}

// przeciąganie palcem lub myszą: move dostaje położenie 0..1 w poziomie i w pionie
function drag(node, move) {
    const at = (e) => {
        const r = node.getBoundingClientRect();
        move(clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1));
    };
    node.addEventListener('pointerdown', (e) => { e.preventDefault(); node.setPointerCapture(e.pointerId); at(e); });
    node.addEventListener('pointermove', (e) => { if (node.hasPointerCapture(e.pointerId)) at(e); });
}

const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
function keys(node, step) {
    node.tabIndex = 0;
    node.addEventListener('keydown', (e) => {
        if (!STEPS[e.key]) return;
        e.preventDefault();
        step(...STEPS[e.key]);
    });
}

export function colorPicker(initial, onPick) {
    let hsv = toHsv(initial), hex = initial.toLowerCase();

    const dot = el('i', { class: 'cp-dot' }), knob = el('i', { class: 'cp-dot' });
    const area = el('div', { class: 'cp-area', 'aria-label': 'Nasycenie i jasność' }, dot);
    const hue = el('div', { class: 'cp-hue', role: 'slider', 'aria-label': 'Odcień' }, knob);
    const preview = el('i', { class: 'cp-preview' });
    const code = el('input', { type: 'text', class: 'cp-hex', maxlength: 7, spellcheck: 'false', autocomplete: 'off', 'aria-label': 'Kod koloru' });

    const paint = () => {
        area.style.setProperty('--hue', `hsl(${hsv.h} 100% 50%)`);
        dot.style.left = `${hsv.s * 100}%`; dot.style.top = `${(1 - hsv.v) * 100}%`;
        knob.style.left = `${hsv.h / 3.6}%`;
        knob.style.background = `hsl(${hsv.h} 100% 50%)`;
        dot.style.background = preview.style.background = hex;
        if (document.activeElement !== code) code.value = hex.toUpperCase();
        hue.setAttribute('aria-valuenow', Math.round(hsv.h));
    };
    const change = (next) => { hsv = { ...hsv, ...next }; hex = toHex(hsv); paint(); onPick(hex); };

    drag(area, (x, y) => change({ s: x, v: 1 - y }));
    drag(hue, (x) => change({ h: Math.min(x * 360, 359.9) }));
    keys(area, (dx, dy) => change({ s: clamp(hsv.s + dx * .02, 0, 1), v: clamp(hsv.v - dy * .02, 0, 1) }));
    keys(hue, (dx, dy) => change({ h: (hsv.h + (dx - dy) * 3 + 360) % 360 }));
    code.addEventListener('input', () => {
        const m = code.value.trim().match(/^#?([0-9a-f]{6})$/i);
        if (!m) return;
        hex = '#' + m[1].toLowerCase(); hsv = toHsv(hex);
        paint(); onPick(hex);
    });
    code.addEventListener('blur', paint);

    const node = el('div', { class: 'color-picker' }, area, hue, el('div', { class: 'cp-row' }, preview, code));
    // kolor zmieniony z zewnątrz (kółka z gotowymi kolorami); własnych zmian nie przeliczamy, żeby nie gubić odcienia
    node.sync = (value) => { if (value.toLowerCase() === hex) return; hex = value.toLowerCase(); hsv = toHsv(hex); paint(); };
    paint();
    return node;
}
