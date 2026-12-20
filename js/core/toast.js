import { el } from './util.js';
import { t } from './i18n.js';

let node = null, timer = null;

export function toast(message, { error = false, ms = 2200, vars = null } = {}) {
    if (!node) {
        node = el('div', { id: 'toast', role: 'status', 'aria-live': 'polite' });
        document.body.append(node);
    }
    node.textContent = t(message, vars);
    node.classList.toggle('error', error);
    node.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => node.classList.remove('show'), ms);
}
