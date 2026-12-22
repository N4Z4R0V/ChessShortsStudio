// Zegary na kartach graczy. Dotknięcie zegara zatrzymuje i wznawia czas.
import { bus } from '../core/bus.js';
import { withIcon } from './icons.js';
import { el, $$ } from '../core/util.js';
import { clock } from '../app/clock.js';
import { session, toggleClock } from '../app/session.js';

function format(ms) {
    if (ms < 10000) return (ms / 1000).toFixed(1);
    const s = Math.ceil(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function initClockView() {
    const cards = $$('.player');
    const nodes = cards.map(card => {
        const node = el('button', { class: 'p-clock', hidden: true, 'aria-label': 'Zatrzymaj lub wznów zegar', onclick: () => toggleClock() });
        card.append(node);
        return node;
    });

    const render = () => {
        const show = clock.active && (session.mode === 'computer' || session.mode === 'friend');
        cards.forEach((card, i) => {
            const node = nodes[i], color = card.dataset.color;
            node.hidden = !show;
            if (!show || !color) return;
            const ms = clock.left(color);
            node.replaceChildren(...withIcon((clock.paused ? '⏸ ' : '') + format(ms)));
            node.classList.toggle('low', ms < 20000);
            node.classList.toggle('flag', clock.flagged === color);
        });
    };
    bus.on('clock', render);
    bus.on('position', render);
    bus.on('mode', render);
    bus.on('orientation', () => setTimeout(render, 0));
    render();
}
