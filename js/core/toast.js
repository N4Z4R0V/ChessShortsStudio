import { el } from './util.js';

let node = null, timer = null;

export function toast(message, { error = false, ms = 2200 } = {}) {
    if (!node) {
        node = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' });
        document.body.append(node);
    }
    node.textContent = message;
    node.classList.toggle('error', error);
    node.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => node.classList.remove('show'), ms);
}
