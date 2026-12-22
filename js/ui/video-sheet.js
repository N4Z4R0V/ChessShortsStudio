// Arkusz „Film z zadania”: nagłówek, czas na myślenie i start.
import { el } from '../core/util.js';
import { recordPuzzle, previewPuzzle, defaultHeadline } from '../media/puzzle-video.js';
import { openSheet, closeSheet, choiceRow } from './sheet.js';

const KEY = 'css.pzvideo.v1';

export function openVideoSheet(run) {
    if (run?.kind !== 'puzzle') return;
    const { list, index, puzzle } = run;
    let seconds = +localStorage.getItem(KEY) || 5;
    const headline = el('input', { type: 'text', value: defaultHeadline(puzzle), maxlength: 80 });
    const options = () => ({ headline: headline.value.trim() || defaultHeadline(puzzle), seconds });
    const go = (fn) => () => { const o = options(); closeSheet(); fn(list, index, o); };

    openSheet({ title: 'Film z zadania', content: [el('div', { class: 'group' },
        el('div', { class: 'info' }, 'Nagłówek na filmie'), headline,
        el('div', { class: 'info' }, 'Czas na znalezienie rozwiązania'),
        choiceRow([[3, '3 s'], [5, '5 s'], [10, '10 s']], seconds, (v) => { seconds = v; localStorage.setItem(KEY, v); }),
        el('button', { class: 'btn block primary', onclick: go(recordPuzzle) }, '⏺ Nagraj film'),
        el('button', { class: 'btn block', onclick: go(previewPuzzle) }, '▶ Odtwórz bez nagrywania'),
        el('div', { class: 'info' }, 'Na telefonie włącz nagrywanie ekranu w systemie i wybierz „Odtwórz”. Lektor przeczyta nagłówek, gdy włączone jest „Czytaj tekst na głos”. Intro, outro i muzyka działają jak w zwykłym filmie.'))] });
}
