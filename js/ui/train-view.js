// Panel treningu pod planszą: komunikat, postęp i przyciski.
import { bus } from '../core/bus.js';
import { el, $ } from '../core/util.js';
import { t } from '../core/i18n.js';
import { withIcon } from './icons.js';
import { training, hint, showMove, restart, nextPuzzle, exitTraining } from '../app/trainer.js';
import { openVideoSheet } from './video-sheet.js';

export function initTrainView(board) {
    const panel = $('#train-panel');
    const title = el('div', { class: 'train-title' });
    const msg = el('div', { class: 'train-msg', role: 'status' });
    const info = el('div', { class: 'train-info' });
    // ikona z małym podpisem: wszystkie przyciski mieszczą się w jednym rzędzie
    const btn = (icon, label, fn, cls = '') => el('button', { class: 'btn small ' + cls, onclick: fn }, el('i', {}, icon), el('span', {}, label));
    const hintBtn = btn('💡', 'Podpowiedź', hint), showBtn = btn('👁', 'Pokaż', showMove);
    const nextBtn = btn('⏭', 'Następne', nextPuzzle, 'primary');
    const flip = () => $('#btn-flip').click();
    const videoBtn = el('button', { class: 'btn small train-video', onclick: () => openVideoSheet(training()) }, '🎬 Film');
    panel.append(el('div', { class: 'train-head' }, title, videoBtn), msg, info, el('div', { class: 'train-btns' },
        hintBtn, showBtn, btn('↺', 'Od nowa', restart), btn('⇅', 'Obróć', flip), nextBtn, btn('✕', 'Zakończ', exitTraining)));

    const set = (text, kind = '') => { msg.replaceChildren(...withIcon(text)); msg.className = 'train-msg ' + kind; };

    function progress() {
        const run = training();
        if (!run) return;
        const total = run.line.filter((_, i) => (run.kind === 'game' ? run.line[i].color === run.side : i % 2 === 0)).length;
        const made = run.line.slice(0, run.at).filter((_, i) => (run.kind === 'game' ? run.line[i].color === run.side : i % 2 === 0)).length;
        if (run.kind === 'opening') info.textContent = [run.variation, t('ruchów: {n}', { n: run.line.slice(0, run.at).filter(m => m.color === run.side).length }), t('błędy: {m} · podpowiedzi: {h}', { m: run.mistakes, h: run.hints })].filter(Boolean).join(' · ');
        else         info.textContent = t('Ruchy: {a}/{b} · błędy: {m} · podpowiedzi: {h}', { a: made, b: total, m: run.mistakes, h: run.hints });
    }

    function heading(run) {
        const side = t(run.side === 'w' ? 'Grasz białymi' : 'Grasz czarnymi');
        if (run.kind !== 'puzzle') return `${run.title || t('Partia')} · ${side}`;
        const p = run.puzzle;
        const goal = p.mate ? t('Mat w {n}', { n: p.mate }) : t('Znajdź najlepszy ruch');
        const label = run.daily ? t('Zadanie dnia') : t(run.review ? 'Powtórka {n}/{all}' : 'Zadanie {n}/{all}', { n: run.index + 1, all: run.list.length });
        return `${label} · ${goal} · ${side}${p.title ? ' · ' + p.title : ''}${p.variation ? ' · ' + t('wariant') : ''}`;
    }

    bus.on('train', (e) => {
        const run = training();
        panel.hidden = !run;
        document.body.classList.toggle('training', !!run);
        if (!run) return;
        title.textContent = heading(run);
        hintBtn.disabled = showBtn.disabled = run.done;
        videoBtn.hidden = run.kind !== 'puzzle';
        nextBtn.hidden = videoBtn.hidden || run.list.length < 2 || (run.review && run.index === run.list.length - 1);

        if (e.state === 'turn') set(e.reply ? t('Przeciwnik zagrał {m}. Twój ruch.', { m: e.reply }) : t('Twój ruch'));
        else if (e.state === 'good') set(t('✓ Dobrze: {m}', { m: e.san }), 'good');
        else if (e.state === 'shown') set(t('Ruch to {m}', { m: e.san }));
        else if (e.state === 'bad') {
            set(t(run.kind === 'opening' ? '✗ {m} nie jest z teorii. Spróbuj inaczej.' : '✗ Błąd: {m}. Spróbuj inaczej.', { m: e.san }), 'bad');
            const cell = board.sqEl(e.square);
            cell?.classList.add('wrong');
            setTimeout(() => cell?.classList.remove('wrong'), 900);
            board.root.classList.remove('shake'); void board.root.offsetWidth; board.root.classList.add('shake');
        } else if (e.state === 'hint') {
            board.clearMarks('sel');
            board.sqEl(e.from)?.classList.add('sel');
            if (e.to) board.sqEl(e.to)?.classList.add('sel');
            set(t(e.to ? 'Zagraj na zaznaczone pole' : 'Rusz zaznaczoną figurą'));
        } else if (e.state === 'done') {
            const clean = !run.mistakes && !run.hints;
            const tail = run.kind === 'opening' ? ' · ' + t('Koniec linii z bazy.') : run.puzzle?.note ? ' ' + run.puzzle.note : '';
            set((clean ? t('🏆 Bezbłędnie!') : t('✓ Ukończone')) + tail, 'good');
        }
        progress();
    });
    bus.on('position', progress);
}
