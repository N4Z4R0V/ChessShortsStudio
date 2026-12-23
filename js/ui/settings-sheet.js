// Panel ustawień generowany ze schematu (core/settings.js). Akcje są przekazywane przez szynę: action:<id>.
import { bus } from '../core/bus.js';
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { SCHEMA, settings } from '../core/settings.js';
import { openSheet } from './sheet.js';
import { boardPreview, swatches, fxDemo, accentPicker, captionPreview, cinemaPreview, gallery } from './previews.js';

// Moduły mogą podać dynamiczne opcje (np. lista głosów)
export const dynamicOptions = {};
// Pola informacyjne (np. czas lektora) – funkcja zwraca tekst
export const infoProviders = {};

let lastTab = SCHEMA[0].id;

export function openSettings(tabId = lastTab) {
    const holder = el('div', { class: 'sheet-body-inner', style: { display: 'flex', flexDirection: 'column', gap: '12px' } });
    const tabs = el('nav', { class: 'tabs', role: 'tablist' });
    let unsub = null;

    const render = (id) => {
        lastTab = id;
        tabs.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.id === id));
        holder.innerHTML = '';
        const tab = SCHEMA.find(t => t.id === id);
        for (const group of tab.groups) {
            const g = el('div', { class: 'group' }, el('h3', {}, group.title));
            const rows = group.items.map(item => ({ item, node: buildItem(item) })).filter(r => r.node);
            rows.forEach(r => g.append(r.node));
            holder.append(g);
            // warunkowa widoczność wierszy i całych grup (showIf)
            const refresh = () => {
                rows.forEach(({ item, node }) => { if (item.showIf) node.hidden = !item.showIf(settings.all()); });
                if (group.showIf) g.hidden = !group.showIf(settings.all());
            };
            refresh();
            settings.onAny(refresh);
        }
        const body = holder.parentElement; if (body) body.scrollTop = 0;
    };

    for (const t of SCHEMA) tabs.append(el('button', { class: 'tab', role: 'tab', dataset: { id: t.id }, onclick: () => render(t.id) }, t.title));
    const off = bus.on("settings:rerender", () => render(lastTab));
    openSheet({ title: "Ustawienia", content: holder, tabs, onClose: off });
    render(tabId);
}

function buildItem(item) {
    if (item.type === 'info') {
        const n = el('div', { class: 'info' });
        const upd = () => { n.textContent = t(infoProviders[item.id]?.() ?? ''); };
        upd(); n.dataset.info = item.id;
        bus.on('info:refresh', upd);
        return n;
    }
    if (item.type === 'clip') {
        // karta: nazwa + suwak głośności + stan pliku + przyciski „Plik” i „✕” (przywróć domyślny)
        const key = item.key, val = el('span', { class: 'val' });
        const input = el('input', { type: 'range', min: item.min, max: item.max, step: item.step });
        input.value = settings.get(key);
        const show = () => { val.textContent = item.format(input.value); };
        input.addEventListener('input', () => { show(); settings.set(key, +input.value); });
        show();
        const status = el('span', { class: 'clip-status' });
        const upd = () => { status.textContent = t(infoProviders['file-' + item.fileId]?.() ?? ''); };
        upd(); bus.on('info:refresh', upd);
        return el('div', { class: 'set-row clip-card' },
            el('span', {}, item.label, val), input,
            el('div', { class: 'clip-foot' }, status, el('div', { class: 'clip-btns' },
                el('button', { class: 'btn small', onclick: () => bus.emit('action:pick-' + item.fileId) }, 'Plik'),
                el('button', { class: 'btn small', 'aria-label': 'Przywróć domyślny', title: 'Przywróć domyślny', onclick: () => bus.emit('action:clear-' + item.fileId) }, '✕'))));
    }
    if (item.type === 'action') {
        return el('button', { class: 'btn block ' + (item.variant || ''), onclick: () => bus.emit('action:' + item.id) }, item.label);
    }

    if (item.type === 'boardpreview') return boardPreview();
    if (item.type === 'fxdemo') return fxDemo();
    if (item.type === 'swatches') return swatches(item);
    if (item.type === 'accent') return accentPicker(item);
    if (item.type === 'captionpreview') return captionPreview();
    if (item.type === 'cinepreview') return cinemaPreview(item.which);
    if (item.type === 'gallery') return gallery(item);

    const key = item.key, value = settings.get(key);
    if (item.type === 'toggle') {
        const input = el('input', { type: 'checkbox', onchange: () => settings.set(key, input.checked) });
        input.checked = !!value;
        return el('label', { class: 'set-row inline' }, el('span', {}, item.label), el('span', { class: 'switch' }, input, el('i')));
    }
    if (item.type === 'select') {
        const sel = el('select', { onchange: () => settings.set(key, sel.value) });
        const options = (dynamicOptions[key] || (typeof item.options === 'function' ? item.options : () => item.options))();
        for (const o of options) sel.append(el('option', { value: o.value }, o.label));
        sel.value = String(value);
        if (sel.value !== String(value) && options.length) sel.value = options[0].value;
        return el('label', { class: 'set-row' }, el('span', {}, item.label), sel);
    }
    if (item.type === 'range') {
        const val = el('span', { class: 'val' });
        const input = el('input', { type: 'range', min: item.min, max: item.max, step: item.step });
        input.value = value;
        const show = () => { val.textContent = item.format ? item.format(input.value) : input.value; };
        input.addEventListener('input', () => { show(); settings.set(key, +input.value); });
        show();
        return el('label', { class: 'set-row' }, el('span', {}, item.label, val), input);
    }
    if (item.type === 'color') {
        const input = el('input', { type: 'color', value, oninput: () => settings.set(key, input.value) });
        return el('label', { class: 'set-row inline' }, el('span', {}, item.label), input);
    }
    if (item.type === 'text' || item.type === 'textarea') {
        const input = el(item.type === 'text' ? 'input' : 'textarea', { type: 'text', placeholder: item.placeholder || '', oninput: () => settings.set(key, input.value) });
        input.value = value;
        return el('label', { class: 'set-row' }, el('span', {}, item.label), input);
    }
    return null;
}
