// Szybkie menu przy przyciskach sterowania: rozwija się w górę, same ikony (nazwa w podpowiedzi).
import { el } from '../core/util.js';
import { settings } from '../core/settings.js';
import { timeline } from '../app/session.js';
import { icon } from './icons.js';
import { openSheet } from './sheet.js';
import { classicsPanel } from './classics-panel.js';
import { openTrainSheet } from './train-sheet.js';
import { openSettings } from './settings-sheet.js';
import { openGameVideoSheet } from './video-sheet.js';

function openClassics() {
    const panel = classicsPanel();
    openSheet({ title: 'Słynne partie', content: [panel] });
    panel.querySelector('button.block').click();   // od razu rozwinięta lista
}

const ITEMS = [
    { id: 'classics', icon: 'trophy', label: 'Słynne partie', run: openClassics },
    { id: 'train', icon: 'target', label: 'Trening i zadania', run: () => openTrainSheet() },
    { id: 'fx', icon: 'sparkle', label: 'Efekty', run: () => openSettings('fx') },
    { id: 'video', icon: 'movie', label: 'Film z tej partii', run: () => openGameVideoSheet(), show: () => timeline.length > 0 },
    { id: 'notes', icon: 'info', label: 'Ocena i komentarze', run: () => settings.set('infoPanel', !settings.get('infoPanel')), on: () => settings.get('infoPanel') }
];

export function initQuickMenu(button) {
    let menu = null;
    const close = () => {
        if (!menu) return;
        menu.remove(); menu = null;
        button.setAttribute('aria-expanded', 'false');
        document.removeEventListener('pointerdown', outside, true);
        document.removeEventListener('keydown', escape, true);
        window.removeEventListener('resize', close);
    };
    const outside = (e) => { if (!menu.contains(e.target) && !button.contains(e.target)) close(); };
    const escape = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); button.focus(); } };

    const open = () => {
        menu = el('div', { class: 'quick-menu', role: 'menu' });
        for (const item of ITEMS) {
            if (item.show && !item.show()) continue;
            menu.append(el('button', { class: item.on?.() ? 'icon-btn active' : 'icon-btn', role: 'menuitem', dataset: { id: item.id }, title: item.label, 'aria-label': item.label,
                onclick: () => { close(); item.run(); } }, icon(item.icon)));
        }
        document.body.append(menu);
        const r = button.getBoundingClientRect();
        menu.style.right = `${Math.max(4, document.documentElement.clientWidth - r.right)}px`;
        menu.style.bottom = `${window.innerHeight - r.top + 8}px`;
        button.setAttribute('aria-expanded', 'true');
        document.addEventListener('pointerdown', outside, true);
        document.addEventListener('keydown', escape, true);
        window.addEventListener('resize', close);
    };

    button.setAttribute('aria-haspopup', 'menu');
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => (menu ? close() : open()));
}
