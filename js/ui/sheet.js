// Dolny arkusz (bottom sheet): jeden na raz, zamykany przyciskiem, tłem lub klawiszem Esc.
import { bus } from '../core/bus.js';
import { el } from '../core/util.js';
import { ICONS } from './icons.js';

let scrim = null, sheet = null, onCloseCb = null, ignorePop = false;

// otwarty arkusz ma własny wpis w historii, więc „wstecz” w telefonie zamyka jego, a nie aplikację
if (history.state?.sheet) history.replaceState(null, '');
addEventListener('popstate', () => {
    if (ignorePop) { ignorePop = false; return; }
    closeSheet();
});
// po zamknięciu przyciskiem wpis trzeba zdjąć (chyba że zaraz otwiera się kolejny arkusz)
const dropEntry = () => setTimeout(() => {
    if (!sheet && history.state?.sheet) { ignorePop = true; history.back(); }
}, 0);

export function openSheet({ title, content, onClose = null, tabs = null }) {
    closeSheet();
    if (!scrim) {
        scrim = el('div', { class: 'scrim', onclick: () => closeSheet() });
        document.body.append(scrim);
        document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet) closeSheet(); });
    }
    const body = el('div', { class: 'sheet-body' }, content);
    sheet = el('section', { class: 'sheet' + (tabs ? ' tall' : ''), role: 'dialog', 'aria-label': title },
        el('div', { class: 'sheet-head' }, el('h2', {}, title),
            el('button', { class: 'icon-btn', 'aria-label': 'Zamknij', html: ICONS.close, onclick: () => closeSheet() })),
        tabs || '', body);
    if (tabs) wheelScroll(tabs);
    document.body.append(sheet);
    document.body.classList.add('sheet-open');
    if (!history.state?.sheet) history.pushState({ sheet: true }, '');
    onCloseCb = onClose;
    const s = sheet; setTimeout(() => { if (sheet === s) { scrim.classList.add('show'); s.classList.add('show'); } }, 20);
    return { sheet, body };
}

// pasek zakładek szerszy niż arkusz: na komputerze przewija się go kółkiem myszy
function wheelScroll(row) {
    row.addEventListener('wheel', (e) => {
        const max = row.scrollWidth - row.clientWidth;
        if (max <= 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;   // gładzik przewija w bok sam
        e.preventDefault();
        row.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 30 : 1);
    }, { passive: false });
    // kliknięta zakładka przy krawędzi wysuwa się w całości
    row.addEventListener('click', (e) => e.target.closest('.tab')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }));
}

export function closeSheet() {
    if (!sheet) return;
    const s = sheet, cb = onCloseCb;
    sheet = null; onCloseCb = null;
    scrim.classList.remove('show'); s.classList.remove('show');
    document.body.classList.remove('sheet-open');
    setTimeout(() => s.remove(), 300);
    cb?.();
    bus.emit('sheet:closed');
    dropEntry();
}

export const isSheetOpen = () => !!sheet;

// Pomocnicy do budowania wierszy formularza
export const choiceRow = (items, value, onPick) => {
    const row = el('div', { class: 'choice-row' });
    for (const [v, label] of items) {
        const b = el('button', { class: 'choice' + (v === value ? ' active' : ''), onclick: () => {
            row.querySelectorAll('.choice').forEach(n => n.classList.remove('active'));
            b.classList.add('active'); onPick(v);
        } }, label);
        row.append(b);
    }
    return row;
};
