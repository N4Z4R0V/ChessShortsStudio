// Arkusze: „Partia” (PGN/FEN) oraz „Nowa gra” (z kolegą / z komputerem).
import { bus } from '../core/bus.js';
import { el, downloadBlob } from '../core/util.js';
import { settings } from '../core/settings.js';
import { LEVELS } from '../core/config.js';
import { toast } from '../core/toast.js';
import { timeline, session, loadPGN, loadFEN, setMode } from '../app/session.js';
import { openSheet, closeSheet, choiceRow } from './sheet.js';
import { onlinePanel } from './online-panel.js';
import { TIME_CONTROLS } from '../app/clock.js';
import { classicsPanel } from './classics-panel.js';
import { openTrainSheet } from './train-sheet.js';
import { openHistorySheet } from './history-sheet.js';
import { openReview } from './review-sheet.js';
import { openGameVideoSheet } from './video-sheet.js';
import { openAiSheet } from './ai-sheet.js';

async function copy(text, okMsg) {
    try { await navigator.clipboard.writeText(text); toast(okMsg); }
    catch { toast('Schowek niedostępny w tej przeglądarce', { error: true }); }
}

export function openGameSheet() {
    const fileInput = el('input', { type: 'file', accept: '.pgn,.txt,text/plain', hidden: true, onchange: async () => {
        const f = fileInput.files[0]; if (!f) return;
        if (loadPGN(await f.text())) closeSheet();
    } });
    const pgn = el('textarea', { placeholder: 'Wklej tutaj PGN…', rows: 5 });
    const fen = el('input', { type: 'text', placeholder: 'FEN, np. rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1' });
    const white = el('input', { type: 'text', placeholder: 'Białe' });
    const black = el('input', { type: 'text', placeholder: 'Czarne' });
    white.value = timeline.headers.White && timeline.headers.White !== '?' ? timeline.headers.White : '';
    black.value = timeline.headers.Black && timeline.headers.Black !== '?' ? timeline.headers.Black : '';
    const saveNames = () => {
        if (white.value) timeline.headers.White = white.value; else delete timeline.headers.White;
        if (black.value) timeline.headers.Black = black.value; else delete timeline.headers.Black;
        bus.emit('headers');
    };
    white.oninput = black.oninput = saveNames;

    const content = [
        el('button', { class: 'btn block primary', onclick: () => openTrainSheet() }, '🎯 Trening i zadania'),
        el('button', { class: 'btn block', onclick: () => openHistorySheet() }, '📜 Moje partie'),
        timeline.length ? el('button', { class: 'btn block', onclick: () => openReview() }, '🔍 Analiza całej partii') : '',
        timeline.length ? el('button', { class: 'btn block', onclick: () => openGameVideoSheet() }, '🎬 Film z tej partii') : '',
        timeline.length ? el('button', { class: 'btn block', onclick: () => openAiSheet() }, '📤 Zapytaj swoje AI') : '',
        el('div', { class: 'group' }, el('h3', {}, 'Wczytaj'),
            el('button', { class: 'btn block primary', onclick: () => fileInput.click() }, '📂 Otwórz plik PGN'),
            fileInput, pgn,
            el('button', { class: 'btn block', onclick: () => { if (loadPGN(pgn.value)) closeSheet(); } }, 'Wczytaj wklejony PGN'),
            fen,
            el('button', { class: 'btn block', onclick: () => { if (loadFEN(fen.value)) closeSheet(); } }, 'Ustaw pozycję z FEN')),
        classicsPanel(),
        onlinePanel(),
        el('div', { class: 'group' }, el('h3', {}, 'Zawodnicy'),
            el('label', { class: 'set-row' }, el('span', {}, 'Białe'), white),
            el('label', { class: 'set-row' }, el('span', {}, 'Czarne'), black)),
        el('div', { class: 'group' }, el('h3', {}, 'Zapisz'),
            el('button', { class: 'btn block', onclick: () => {
                downloadBlob(new Blob([timeline.toPGN()], { type: 'application/x-chess-pgn' }), `partia_${new Date().toISOString().slice(0, 10)}.pgn`);
            } }, '💾 Pobierz PGN'),
            el('button', { class: 'btn block', onclick: () => copy(timeline.toPGN(), 'Skopiowano PGN') }, 'Kopiuj PGN'),
            el('button', { class: 'btn block', onclick: () => copy(timeline.fen, 'Skopiowano FEN') }, 'Kopiuj FEN bieżącej pozycji'))
    ];
    openSheet({ title: 'Partia', content });
}

export function openNewGameSheet(mode, { fen = null } = {}) {
    let color = mode === 'computer' ? (settings.get('aiColor') === 'b' ? 'b' : 'w') : 'w';
    const level = el('select', { onchange: () => settings.set('aiLevel', level.value) });
    for (const l of LEVELS) level.append(el('option', { value: l.value }, l.label));
    level.value = String(settings.get('aiLevel'));
    const time = el('select', { onchange: () => settings.set('timeControl', time.value) });
    for (const [value, label] of TIME_CONTROLS) time.append(el('option', { value }, label));
    time.value = settings.get('timeControl');

    const content = [];
    if (mode === 'computer') {
        content.push(
            el('div', { class: 'group' }, el('h3', {}, 'Grasz jako'),
                choiceRow([['w', '♔ Białe'], ['b', '♚ Czarne'], ['r', '🎲 Losowo']], color, (v) => { color = v; })),
            el('div', { class: 'group' }, el('h3', {}, 'Poziom komputera'), level));
    } else {
        content.push(el('div', { class: 'info' }, 'Dwóch graczy na jednym urządzeniu. Ruchy białych i czarnych wykonujecie na zmianę.'));
    }
    content.push(el('div', { class: 'group' }, el('h3', {}, 'Czas na partię'), time));
    content.push(el('div', { class: 'row' },
        el('button', { class: 'btn primary', onclick: () => {
            closeSheet();
            if (mode === 'computer') {
                if (color === 'r') color = Math.random() < .5 ? 'w' : 'b';
                settings.set('aiColor', color);
                setMode('computer', fen ? { fen } : {});
            } else setMode('friend', fen ? { fen } : {});
        } }, 'Rozpocznij grę')));
    openSheet({ title: mode === 'computer' ? 'Gra z komputerem' : 'Gra z kolegą', content });
}
