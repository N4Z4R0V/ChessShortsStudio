// Arkusz analizy całej partii: postęp, podsumowanie, lista błędów i zadania z błędów.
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

let token = 0;

// wpisuje symbole i komentarze do partii; własnych uwag użytkownika nie rusza
function apply(mistakes) {
    for (const [k, text] of Object.entries(timeline.comments)) {
        if (String(text).startsWith(MARK)) { delete timeline.comments[k]; delete timeline.annotations[k]; }
    }
    for (const m of mistakes) {
        if (timeline.comments[m.i]) continue;
        timeline.annotations[m.i] = m.symbol;
        timeline.comments[m.i] = MARK + t('Lepsze było {m} ({a} zamiast {b}).', { m: m.best.san, a: evalText(m.before), b: evalText(m.after) });
    }
    bus.emit('annotations');
    go(timeline.index, { animate: false });
}

const number = (m) => {
    const fields = m.fen.split(' ');
    return `${fields[5]}${m.color === 'w' ? '.' : '…'}`;
};

function puzzlesFrom(mistakes) {
    const title = [timeline.headers.White, timeline.headers.Black].filter(v => v && v !== '?').join(' – ');
    return mistakes.filter(m => m.symbol !== '?!').map((m, i) => ({ fen: m.fen, line: [m.best], mate: m.mate, title, note: t('W partii było {m}.', { m: m.san }), number: i + 1 }));
}

function summary(mistakes) {
    const count = (color, symbol) => mistakes.filter(m => m.color === color && m.symbol === symbol).length;
    const row = (color, label) => el('div', { class: 'rv-row' }, el('b', {}, label),
        el('span', {}, `?! ${count(color, '?!')}`), el('span', {}, `? ${count(color, '?')}`), el('span', { class: 'rv-bad' }, `?? ${count(color, '??')}`));
    const puzzles = puzzlesFrom(mistakes);
    const jump = (m) => () => { closeSheet(); go(m.i, { animate: false }); };

    openSheet({ title: 'Analiza partii', content: [
        el('div', { class: 'group' }, row('w', t('Białe')), row('b', t('Czarne'))),
        puzzles.length ? el('button', { class: 'btn block primary', onclick: () => { closeSheet(); startPuzzle(puzzles, 0); } }, t('🎯 Trenuj na błędach ({n})', { n: puzzles.length })) : '',
        mistakes.length
            ? el('div', { class: 'train-list rv-list' }, ...mistakes.map(m => el('button', { class: 'train-item', onclick: jump(m) },
                el('b', {}, `${number(m)} ${m.san}${m.symbol}`), el('span', {}, t('Lepsze: {m}', { m: m.best.san }) + ` · ${evalText(m.before)} → ${evalText(m.after)}`))))
            : el('div', { class: 'info' }, 'Silnik nie znalazł wyraźnych błędów.')
    ] });
}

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
        const mistakes = await review(timeline.startFen, plies, {
            stopped: () => my !== token || timeline.plies.length !== plies.length || timeline.plies.at(-1)?.fen !== plies.at(-1).fen,
            onProgress: (a, b) => { label.textContent = t('Analizuję pozycję {a} z {b}', { a, b }); bar.style.width = (100 * a / b) + '%'; }
        });
        if (!mistakes) return;
        finished = true;
        apply(mistakes);
        settings.set('infoPanel', true);
        saveAnalyzed();
        summary(mistakes);
    } catch (e) {
        console.warn(e);
        closeSheet();
        toast('Silnik niedostępny, nie udało się przeanalizować partii', { error: true });
    }
}
