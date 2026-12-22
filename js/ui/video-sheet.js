// Arkusze „Film z zadania” i „Film z partii”: nagłówek, czas na myślenie i start.
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { timeline } from '../app/session.js';
import { recordPuzzle, previewPuzzle, recordGame, previewGame, defaultHeadline } from '../media/puzzle-video.js';
import { openSheet, closeSheet, choiceRow } from './sheet.js';

const KEY = 'css.pzvideo.v1';
const PAUSE_KEY = 'css.gvpause.v1';

function videoSheet({ title, text, extra = [], record, preview }) {
    let seconds = +localStorage.getItem(KEY) || 5;
    const headline = el('input', { type: 'text', value: text, maxlength: 80 });
    const go = (fn) => () => {
        const o = { headline: headline.value.trim() || text, seconds };
        closeSheet();
        fn(o);
    };
    openSheet({ title, content: [el('div', { class: 'group' },
        el('div', { class: 'info' }, 'Nagłówek na filmie'), headline,
        ...extra,
        el('div', { class: 'info' }, 'Czas na znalezienie rozwiązania'),
        choiceRow([[3, '3 s'], [5, '5 s'], [10, '10 s']], seconds, (v) => { seconds = v; localStorage.setItem(KEY, v); }),
        el('button', { class: 'btn block primary', onclick: go(record) }, '⏺ Nagraj film'),
        el('button', { class: 'btn block', onclick: go(preview) }, '▶ Odtwórz bez nagrywania'),
        el('div', { class: 'info' }, 'Na telefonie włącz nagrywanie ekranu w systemie i wybierz „Odtwórz”. Lektor przeczyta nagłówek, gdy włączone jest „Czytaj tekst na głos”. Intro, outro i muzyka działają jak w zwykłym filmie.'))] });
}

export function openVideoSheet(run) {
    if (run?.kind !== 'puzzle') return;
    const { list, index, puzzle } = run;
    videoSheet({
        title: 'Film z zadania', text: defaultHeadline(puzzle),
        record: (o) => recordPuzzle(list, index, o), preview: (o) => previewPuzzle(list, index, o)
    });
}

export function openGameVideoSheet(name = '') {
    if (!timeline.length) { toast('Najpierw wczytaj partię (PGN)', { error: true }); return; }
    const h = timeline.headers;
    const known = (v) => (v && v !== '?' ? v : '');
    const players = [known(h.White), known(h.Black)].filter(Boolean).join(' – ');
    const year = known(h.Date).slice(0, 4).replace(/\?/g, '');
    let pause = localStorage.getItem(PAUSE_KEY) || 'brilliant';
    const sub = [name ? players : '', year].filter(Boolean).join(' · ');
    videoSheet({
        title: 'Film z partii', text: name || players || t('Partia'),
        extra: [el('div', { class: 'info' }, 'Zatrzymaj z zagadką „znajdź ruch”'),
            choiceRow([['brilliant', 'Przed !!'], ['end', 'Przed końcem'], ['none', 'Bez zagadki']], pause, (v) => { pause = v; localStorage.setItem(PAUSE_KEY, v); })],
        record: (o) => recordGame({ ...o, sub, pause }), preview: (o) => previewGame({ ...o, sub, pause })
    });
}
