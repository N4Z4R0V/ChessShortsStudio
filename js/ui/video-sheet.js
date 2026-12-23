// Arkusze „Film z zadania” i „Film z partii”: nagłówek, czas na myślenie i start.
import { el, downloadBlob } from '../core/util.js';
import { settings } from '../core/settings.js';
import { thumbnail, description } from '../media/publish.js';
import { findOpening } from '../chess/opening.js';
import { commentLines } from '../media/commentary.js';
import { captionPreview } from './previews.js';
import { t } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { timeline } from '../app/session.js';
import { recordPuzzle, previewPuzzle, recordGame, previewGame, defaultHeadline, pausePly } from '../media/puzzle-video.js';
import { openSheet, closeSheet, choiceRow } from './sheet.js';

const KEY = 'css.pzvideo.v1';
const PAUSE_KEY = 'css.gvpause.v1';
const COMMENT_KEY = 'css.commentator.v1';

const STYLES = [['accent', 'Kolor'], ['bold', 'Żółte'], ['box', 'W ramce'], ['neon', 'Neon']];

// publish: { image(nagłówek), text(nagłówek) } — miniatura i opis do filmu
function videoSheet({ title, text, extra = [], record, preview, publish }) {
    const out = el('div', { class: 'publish-out' });
    const sample = captionPreview(() => headline.value.trim() || text);
    let seconds = +localStorage.getItem(KEY) || 5;
    const headline = el('input', { type: 'text', value: text, maxlength: 80, oninput: () => sample.update() });
    const go = (fn) => () => {
        const o = { headline: headline.value.trim() || text, seconds };
        closeSheet();
        fn(o);
    };
    openSheet({ title, content: [el('div', { class: 'group' },
        el('div', { class: 'info' }, 'Nagłówek na filmie'), headline,
        ...extra,
        el('div', { class: 'info' }, 'Styl napisów'),
        choiceRow(STYLES, settings.get('captionStyle'), (v) => settings.set('captionStyle', v)),
        sample,
        el('div', { class: 'info' }, 'Czas na znalezienie rozwiązania'),
        choiceRow([[3, '3 s'], [5, '5 s'], [10, '10 s']], seconds, (v) => { seconds = v; localStorage.setItem(KEY, v); }),
        el('button', { class: 'btn block primary', onclick: go(record) }, '⏺ Nagraj film'),
        el('button', { class: 'btn block', onclick: go(preview) }, '▶ Odtwórz bez nagrywania'),
        el('div', { class: 'row' },
            el('button', { class: 'btn', onclick: () => showImage(out, publish.image(headline.value.trim() || text)) }, '🖼 Miniatura'),
            el('button', { class: 'btn', onclick: () => showText(out, publish.text(headline.value.trim() || text)) }, '📝 Opis')),
        out,
        el('div', { class: 'info' }, 'Na telefonie włącz nagrywanie ekranu w systemie i wybierz „Odtwórz”. Lektor przeczyta nagłówek, gdy włączone jest „Czytaj tekst na głos”. Intro, outro i muzyka działają jak w zwykłym filmie.'))] });
}

export function openVideoSheet(run) {
    if (run?.kind !== 'puzzle') return;
    const { list, index, puzzle } = run;
    videoSheet({
        title: 'Film z zadania', text: defaultHeadline(puzzle),
        record: (o) => recordPuzzle(list, index, o), preview: (o) => previewPuzzle(list, index, o),
        publish: {
            image: (title) => {
                const side = puzzle.fen.split(' ')[1];
                return thumbnail({ fen: puzzle.fen, title, sub: puzzle.title, flipped: side === 'b', bottom: t(side === 'b' ? 'Ruch: czarne' : 'Ruch: białe') });
            },
            text: async (title) => {
                const [names, year = ''] = puzzle.title.split(/,\s*(?=\d{4}$)/);
                const [white = '', black = ''] = year ? names.split(' – ') : [];
                return description({ title, white, black, year, side: puzzle.fen.split(' ')[1], mate: puzzle.mate });
            }
        }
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
    let commentator = localStorage.getItem(COMMENT_KEY) !== '0';
    const rated = commentLines().length;
    videoSheet({
        title: 'Film z partii', text: name || players || t('Partia'),
        extra: [el('div', { class: 'info' }, 'Zatrzymaj z zagadką „znajdź ruch”'),
            choiceRow([['brilliant', 'Przed !!'], ['end', 'Przed końcem'], ['none', 'Bez zagadki']], pause, (v) => { pause = v; localStorage.setItem(PAUSE_KEY, v); }),
            el('div', { class: 'info' }, 'Komentator'),
            choiceRow([[true, 'Włączony'], [false, 'Wyłączony']], commentator, (v) => { commentator = v; localStorage.setItem(COMMENT_KEY, v ? '1' : '0'); }),
            el('div', { class: 'info' }, t(Object.keys(timeline.annotations).length ? 'Lektor skomentuje ruchy z oceną i mat: {n}.' : 'Aby lektor miał co komentować, zrób najpierw „Analizę całej partii”.', { n: rated }))],
        record: (o) => recordGame({ ...o, sub, pause, commentator }), preview: (o) => previewGame({ ...o, sub, pause, commentator }),
        publish: {
            image: (title) => {
                // pozycja zagadki, a bez niej końcowa
                const stop = pausePly(pause);
                const fen = stop > 0 ? timeline.plies[stop - 1].fen : timeline.plies.at(-1).fen;
                const flipped = stop > 0 && fen.split(' ')[1] === 'b';
                const [w, b] = [known(h.White), known(h.Black)];
                return thumbnail({ fen, title, sub: [name ? '' : players, year].filter(Boolean).join(' · '), flipped, top: flipped ? w : b, bottom: flipped ? b : w });
            },
            text: async (title) => {
                const opening = await findOpening(timeline.sans(timeline.length - 1)).catch(() => null);
                return description({ title, white: known(h.White), black: known(h.Black), year, opening: opening?.name || '' });
            }
        }
    });
}

// podgląd miniatury z zapisem do pliku (w tym samym arkuszu, pod przyciskami)
let imageUrl = null;
async function showImage(out, pending) {
    const blob = await pending;
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    imageUrl = URL.createObjectURL(blob);
    out.replaceChildren(
        el('img', { class: 'thumb', src: imageUrl, alt: '' }),
        el('button', { class: 'btn block', onclick: () => downloadBlob(blob, 'miniatura-szachy.png') }, '⬇ Pobierz obraz'));
    out.scrollIntoView({ block: 'nearest' });
}

// opis do wklejenia na YouTube / TikToka (można go poprawić przed skopiowaniem)
async function showText(out, pending) {
    const area = el('textarea', { rows: 10 });
    area.value = await pending;
    out.replaceChildren(area, el('button', { class: 'btn block', onclick: async () => {
        try { await navigator.clipboard.writeText(area.value); toast('Skopiowano opis'); }
        catch { area.select(); toast('Schowek niedostępny w tej przeglądarce', { error: true }); }
    } }, '📋 Kopiuj'));
    out.scrollIntoView({ block: 'nearest' });
}
