// Filmy z zadania i z partii: nagłówek, odliczanie i rozwiązanie. Można nagrać (karta/ekran)
// albo tylko odtworzyć, np. pod nagrywarkę ekranu w telefonie.
import { el, $, sleep } from '../core/util.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { toast } from '../core/toast.js';
import { playScripted, timeline, session, go, setMode } from '../app/session.js';
import { player } from '../app/player.js';
import { startPuzzle, hold, training } from '../app/trainer.js';
import { startRecording, isRecording } from './recorder.js';
import { startBackground, endBackground, stopAllAudio, playTick, unlockAudio } from './audio.js';
import { sayOnce, stopVoice, prepareSpeech } from './voice.js';
import { commentLine, commentLines } from './commentary.js';
import { runIntro, runOutro } from './cinematic.js';

export const defaultHeadline = (puzzle) => puzzle.mate ? t('Znajdź mata w {n}!', { n: puzzle.mate }) : t('Znajdź najlepszy ruch!');

let current = null;   // { aborted, head, count }

// nagłówek nad planszą i miejsce na odliczanie
function frame(headline, sub, kind) {
    const title = el('div', { class: 'pz-title' }, headline);
    const head = el('div', { class: 'pz-head' }, title, el('div', { class: 'pz-sub' }, sub));
    const count = el('div', { class: 'pz-count' });
    $('.meta').before(head);
    $('#train-panel').before(count);
    document.body.classList.add('puzzle-video', kind);
    dispatchEvent(new Event('resize'));
    return current = { aborted: false, kind, headline, title, head, count };
}

function unmount(job) {
    if (!job || job.gone) return;
    job.gone = job.aborted = true;
    job.head.remove(); job.count.remove();
    document.body.classList.remove('puzzle-video', 'gv-pause', job.kind);
    $('#cin-outro').classList.remove('show');
    $('#cinema').classList.remove('intro-in');
    stopAllAudio(); stopVoice();
    if (current === job) current = null;
    job.restore();
    dispatchEvent(new Event('resize'));
}

const waiter = (job) => async (ms) => { await sleep(ms); return !job.aborted; };

// intro, muzyka, nagłówek czytany przez lektora
async function opening(job) {
    const wait = waiter(job);
    if (settings.get('introEnabled')) { await runIntro(); if (job.aborted) return false; }
    startBackground();
    if (!await wait(700)) return false;
    await sayOnce(job.headline);
    return wait(300);
}

async function countdown(job, seconds) {
    const wait = waiter(job);
    const bar = el('i'), num = el('b');
    job.count.append(num, el('div', { class: 'pz-bar' }, bar));
    bar.style.animationDuration = seconds + 's';
    for (let n = seconds; n > 0; n--) {
        num.textContent = n;
        playTick(n <= 3);
        if (!await wait(1000)) return false;
    }
    job.count.replaceChildren();
    return true;
}

async function closing(job) {
    const wait = waiter(job);
    if (!await wait(1800)) return;
    endBackground();
    if (settings.get('outroEnabled')) await runOutro({ keep: false });
    else await wait(800);
}

// ---------------------------------------------------------------- film z zadania

function puzzleFilm(list, index, { headline, seconds }) {
    let job = null;
    const mount = () => {
        startPuzzle(list, index);
        hold();
        job = frame(headline, t(list[index].fen.split(' ')[1] === 'b' ? 'Ruch: czarne' : 'Ruch: białe'), 'pz-puzzle');
        // zadanie wraca do stanu początkowego (o ile nie wyszliśmy z treningu)
        job.restore = () => { if (training()) startPuzzle(list, index); };
    };
    const play = async () => {
        const wait = waiter(job);
        if (!await opening(job) || !await countdown(job, seconds)) return;
        job.title.textContent = t('Rozwiązanie');
        for (const move of list[index].line) {
            playScripted(move);
            if (!await wait(Math.max(900, player.delay()))) return;
        }
        await closing(job);
    };
    return { mount, play, cleanup: () => unmount(job) };
}

// ---------------------------------------------------------------- film z partii

// półruch, przed którym film staje: pierwszy genialny (!!) z opisów albo trzeci od końca ruch zwycięzcy
export function pausePly(mode) {
    if (mode === 'none' || timeline.length < 6) return -1;
    if (mode === 'brilliant') {
        const i = timeline.plies.findIndex((_, k) => k >= 6 && timeline.annotations[k] === '!!');
        if (i >= 0) return i;
    }
    return Math.max(2, timeline.length - 5);
}

// lista ruchów nie może zdradzać dalszego ciągu
function hideFuture(on = true) {
    for (const row of document.querySelectorAll('.moves .mv')) {
        const chips = [...row.querySelectorAll('.move-item[data-i]')];
        for (const c of chips) c.style.visibility = on && +c.dataset.i > timeline.index ? 'hidden' : '';
        row.style.display = on && chips[0] && +chips[0].dataset.i > timeline.index ? 'none' : '';
    }
}

function gameFilm({ headline, sub, seconds, pause, commentator = false }) {
    let job = null;
    const mount = () => {
        if (session.mode !== 'analyze') setMode('analyze', { keepGame: true });
        player.stop();
        const back = timeline.index;
        go(-1, { animate: false });
        job = frame(headline, sub, 'pz-game');
        job.restore = () => { hideFuture(false); go(back, { animate: false }); };
        hideFuture();
        if (commentator) prepareSpeech(commentLines());
    };
    const play = async () => {
        const wait = waiter(job);
        const stopAt = pausePly(pause);
        if (!await opening(job)) return;
        while (!timeline.atEnd) {
            if (timeline.index + 1 === stopAt) {
                const find = t(timeline.chess.turn() === 'w' ? 'Znajdź ruch za białych!' : 'Znajdź ruch za czarnych!');
                job.title.textContent = find;
                document.body.classList.add('gv-pause');
                await sayOnce(find);
                if (job.aborted || !await countdown(job, seconds)) return;
                document.body.classList.remove('gv-pause');
                job.title.textContent = job.headline;
            }
            go(timeline.index + 1);
            hideFuture();
            const started = Date.now();
            const line = commentator ? commentLine(timeline.index) : '';
            job.title.textContent = line || job.headline;
            if (line) {
                if (!await wait(250)) return;   // figura dolatuje na pole
                await sayOnce(line, { force: true });
                if (job.aborted) return;
            }
            // dłuższy opis zostaje na ekranie tyle, by dało się go przeczytać
            const note = settings.get('infoPanel') ? (timeline.comments[timeline.index] || '') : '';
            const hold = Math.max(player.delay(), Math.min(6000, note.length * 45), line ? 1500 : 0);
            if (!await wait(Math.max(line ? 400 : 0, hold - (Date.now() - started)))) return;
        }
        await closing(job);
    };
    return { mount, play, cleanup: () => unmount(job) };
}

// ---------------------------------------------------------------- start

// z nagrywaniem pliku
function record(film) {
    if (isRecording() || current) return;
    startRecording({ check: () => true, before: film.mount, prepare: () => {}, play: film.play, cleanup: film.cleanup });
}

// bez nagrywania: ten sam przebieg na czystym ekranie; dotknięcie lub Esc przerywa
async function preview(film) {
    if (isRecording() || current) return;
    unlockAudio();
    film.mount();
    document.body.classList.add('is-recording');
    let end;
    const stopped = new Promise((resolve) => { end = resolve; });
    const onTap = (e) => { e.preventDefault(); e.stopPropagation(); end(); };
    const onKey = (e) => { if (e.key === 'Escape') end(); };
    const arm = setTimeout(() => addEventListener('pointerdown', onTap, true), 600);
    addEventListener('keydown', onKey);
    toast('Dotknij ekranu, aby przerwać');
    await Promise.race([film.play(), stopped]);
    clearTimeout(arm);
    removeEventListener('pointerdown', onTap, true);
    removeEventListener('keydown', onKey);
    document.body.classList.remove('is-recording');
    film.cleanup();
}

export const recordPuzzle = (list, index, opts) => record(puzzleFilm(list, index, opts));
export const previewPuzzle = (list, index, opts) => preview(puzzleFilm(list, index, opts));
export const recordGame = (opts) => record(gameFilm(opts));
export const previewGame = (opts) => preview(gameFilm(opts));
