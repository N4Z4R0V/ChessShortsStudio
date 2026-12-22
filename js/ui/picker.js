// Własne listy rozwijane: każdy <select> dostaje przycisk i stylowane okno wyboru.
// Oryginalny element zostaje (ukryty), więc reszta kodu dalej czyta i ustawia select.value.
import { bus } from '../core/bus.js';
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';

const VALUE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
let open = null;

function close() {
    if (!open) return;
    const { node, button } = open;
    open = null;
    node.remove();
    button.focus?.({ preventScroll: true });
}

function show(select, button) {
    close();
    const title = select.getAttribute('aria-label') || select.closest('.set-row')?.querySelector('span')?.firstChild?.textContent || t('Wybierz');
    const list = el('div', { class: 'picker-list', role: 'listbox' });
    for (const option of select.options) {
        const on = option.selected;
        const item = el('button', { class: 'picker-opt' + (on ? ' active' : ''), role: 'option', 'aria-selected': String(on), disabled: option.disabled,
            onclick: () => {
                close();
                if (VALUE.get.call(select) === option.value) return;
                select.value = option.value;
                select.dispatchEvent(new Event('input', { bubbles: true }));
                select.dispatchEvent(new Event('change', { bubbles: true }));
            } });
        item.textContent = option.textContent;
        list.append(item);
    }
    const node = el('div', { class: 'picker', onclick: (e) => { if (e.target === node) close(); } },
        el('div', { class: 'picker-card' }, el('h3', {}, title), list));
    document.body.append(node);
    open = { node, button };
    const active = list.querySelector('.active') || list.firstElementChild;
    active?.scrollIntoView({ block: 'center' });
    active?.focus({ preventScroll: true });
}

function enhance(select) {
    if (select.dataset.picker) return;
    select.dataset.picker = '1';
    const button = el('button', { type: 'button', class: 'picker-btn', 'aria-haspopup': 'listbox', onclick: (e) => { e.preventDefault(); show(select, button); } });
    const sync = () => {
        button.textContent = select.selectedOptions[0]?.textContent || '—';
        button.disabled = select.disabled;
        button.hidden = select.hidden;
    };
    Object.defineProperty(select, 'value', {
        configurable: true,
        get() { return VALUE.get.call(select); },
        set(v) { VALUE.set.call(select, v); sync(); }
    });
    select.addEventListener('change', sync);
    new MutationObserver(sync).observe(select, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden', 'selected'] });
    select.classList.add('picker-source');
    select.tabIndex = -1;
    select.after(button);
    sync();
}

export function initPickers() {
    const scan = (node) => {
        if (node.nodeType !== 1) return;
        if (node.matches('select')) enhance(node);
        node.querySelectorAll('select').forEach(enhance);
    };
    scan(document.body);
    new MutationObserver((records) => records.forEach(r => r.addedNodes.forEach(scan))).observe(document.body, { childList: true, subtree: true });
    // Esc zamyka najpierw listę, dopiero potem arkusz
    window.addEventListener('keydown', (e) => { if (open && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
    bus.on('sheet:closed', close);
}
