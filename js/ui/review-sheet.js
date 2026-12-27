// Arkusz analizy całej partii: postęp, dokładność, lista ocen i zadania z błędów.
import { bus } from '../core/bus.js';
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { toast } from '../core/toast.js';
import { timeline, session, setMode, go } from '../app/session.js';
import { startPuzzle } from '../app/trainer.js';
import { saveAnalyzed } from '../app/history.js';
import { review, evalText, MARK } from '../chess/review.js';
import { openSheet, closeSheet } from './sheet.js';
import { critique } from '../chess/critic.js';
import { findOpening } from '../chess/opening.js';
import { sayOnce, stopVoice } from '../media/voice.js';
import { speakable } from '../media/speakable.js';
import { openAiSheet, setIntro } from './ai-sheet.js';

let token = 0;

const REASON = { '!!': 'Poświęcenie, które daje przewagę.', '!': 'Jedyny ruch, który utrzymuje wynik.', '!?': 'Ciekawe poświęcenie.' };
const SYMBOLS = [['!!', 'brilliant'], ['!', 'good'], ['!?', 'interesting'], ['?!', 'inaccuracy'], ['?', 'mistake'], ['??', 'blunder']];

// wpisuje symbole i komentarze do partii; własnych ocen i uwag użytkownika nie rusza
function apply(marks) {
    for (const [k, text] of Object.entries(timeline.comments)) {
        if (String(text).startsWith(MARK)) { delete timeline.comments[k]; delete timeline.annotations[k]; }
    }
    for (const m of marks) {
        if (timeline.comments[m.i] || timeline.annotations[m.i]) continue;
        timeline.annotations[m.i] = m.symbol;
        timeline.comments[m.i] = MARK + (m.best ? t('Lepsze było {m} ({a} zamiast {b}).', { m: m.best.san, a: evalText(m.before), b: evalText(m.after) }) : t(REASON[m.symbol]));
    }
    bus.emit('annotations');
    go(timeline.index, { animate: false });
}

const number = (m) => {
    const fields = m.fen.split(' ');
    return `${fields[5]}${m.color === 'w' ? '.' : '…'}`;
};

function puzzlesFrom(marks) {
    const title = [timeline.headers.White, timeline.headers.Black].filter(v => v && v !== '?').join(' – ');
    return marks.filter(m => m.symbol === '?' || m.symbol === '??').map((m, i) => ({ fen: m.fen, line: [m.best], mate: m.mate, title, note: t('W partii było {m}.', { m: m.san }), number: i + 1 }));
}

function summary({ marks, accuracy }, plies, opening) {
    // liczniki według tego, co faktycznie jest w partii (także oceny dodane ręcznie)
    const count = (color, symbol) => plies.filter((p, i) => p.color === color && timeline.annotations[i] === symbol).length;
    const percent = (v) => (v === null ? '—' : v + '%');
    const table = el('div', { class: 'rv-table' },
        el('span', {}), el('b', {}, t('Białe')), el('b', {}, t('Czarne')),
        el('span', {}, 'Dokładność'), el('strong', {}, percent(accuracy.w)), el('strong', {}, percent(accuracy.b)),
        ...SYMBOLS.flatMap(([symbol, kind]) => [el('span', { class: 'ann ' + kind }, symbol), el('span', {}, String(count('w', symbol))), el('span', {}, String(count('b', symbol)))]));
    const puzzles = puzzlesFrom(marks);
    const jump = (m) => () => { closeSheet(); go(m.i, { animate: false }); };
    const text = critique({ marks, accuracy }, plies, timeline.headers, opening);

    openSheet({ title: 'Analiza partii', content: [
        el('div', { class: 'group' }, table, el('div', { class: 'info' }, 'Dokładność i oceny to przybliżenie na podstawie szybkiej analizy silnika.')),
        el('div', { class: 'group' }, el('h3', {}, 'Recenzja'),
            el('div', { class: 'info critique' }, text),
            el('button', { class: 'btn block', onclick: () => readAloud(text) }, '▶ Czytaj na głos'),
            el('button', { class: 'btn block', onclick: () => { setIntro(text); closeSheet(); toast('Ustawiono jako historię partii'); } }, '✔ Ustaw jako historię partii'),
            el('button', { class: 'btn block', onclick: () => openAiSheet(text) }, '📤 Zapytaj swoje AI')),
        puzzles.length ? el('button', { class: 'btn block primary', onclick: () => { closeSheet(); startPuzzle(puzzles, 0); } }, t('🎯 Trenuj na błędach ({n})', { n: puzzles.length })) : '',
        marks.length
            ? el('div', { class: 'train-list rv-list' }, ...marks.map(m => el('button', { class: 'train-item', onclick: jump(m) },
                el('b', {}, `${number(m)} ${m.san}${m.symbol}`), el('span', {}, m.best ? t('Lepsze: {m}', { m: m.best.san }) + ` · ${evalText(m.before)} → ${evalText(m.after)}` : t(REASON[m.symbol])))))
            : el('div', { class: 'info' }, 'Silnik nie znalazł wyróżniających się ruchów.')
    ] });
}

let reading = 0;
async function readAloud(text) {
    const my = ++reading;
    stopVoice();
    for (const sentence of speakable(text).split(/(?<=[.!?…])\s+/)) {
        if (my !== reading) return;
        await sayOnce(sentence, { force: true });
    }
}
bus.on('sheet:closed', () => { if (reading) { reading++; stopVoice(); } });

export async function openReview() {
    if (!timeline.length) { toast('Najpierw wczytaj partię (PGN)', { error: true }); return; }
    if (session.mode !== 'analyze') setMode('analyze', { keepGame: true });
    const my = ++token;
    const bar = el('i');
    const label = el('div', { class: 'info' }, 'Uruchamiam silnik…');
    let finished = false;
    openSheet({ title: 'Analiza partii', content: [el('div', { class: 'group' }, label, el('div', { class: 'pz-bar rv-bar' }, bar))],
        onClose: () => { if (!finished && my === token) token++; } });
    const plies = timeline.plies.slice();
    try {
        const result = await review(timeline.startFen, plies, {
            stopped: () => my !== token || timeline.plies.length !== plies.length || timeline.plies.at(-1)?.fen !== plies.at(-1).fen,
            onProgress: (a, b) => { label.textContent = t('Analizuję pozycję {a} z {b}', { a, b }); bar.style.width = (100 * a / b) + '%'; }
        });
        if (!result) return;
        finished = true;
        apply(result.marks);
        settings.set('infoPanel', true);
        saveAnalyzed();
        const found = await findOpening(timeline.sans(plies.length)).catch(() => null);
        if (my !== token) return;
        summary(result, plies, found?.name || '');
    } catch (e) {
        console.warn(e);
        closeSheet();
        toast('Silnik niedostępny, nie udało się przeanalizować partii', { error: true });
    }
}
