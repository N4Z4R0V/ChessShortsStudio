// Film z zadania: nagłówek, pozycja, odliczanie i rozwiązanie. Można nagrać (karta/ekran)
// albo tylko odtworzyć, np. pod nagrywarkę ekranu w telefonie.
import { el, $, sleep } from '../core/util.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { toast } from '../core/toast.js';
import { playScripted } from '../app/session.js';
import { player } from '../app/player.js';
import { startPuzzle, hold, training } from '../app/trainer.js';
import { startRecording, isRecording } from './recorder.js';
import { startBackground, endBackground, stopAllAudio, playTick, unlockAudio } from './audio.js';
import { sayOnce, stopVoice } from './voice.js';
import { runIntro, runOutro } from './cinematic.js';

export const defaultHeadline = (puzzle) => puzzle.mate ? t('Znajdź mata w {n}!', { n: puzzle.mate }) : t('Znajdź najlepszy ruch!');

let current = null;   // { aborted, head, count }

function mount(list, index, headline) {
    startPuzzle(list, index);
    hold();
    const who = t(list[index].fen.split(' ')[1] === 'b' ? 'Ruch: czarne' : 'Ruch: białe');
    const title = el('div', { class: 'pz-title' }, headline);
    const head = el('div', { class: 'pz-head' }, title, el('div', { class: 'pz-sub' }, who));
    const count = el('div', { class: 'pz-count' });
    $('.meta').before(head);
    $('#train-panel').before(count);
    document.body.classList.add('puzzle-video');
    dispatchEvent(new Event('resize'));
    return current = { aborted: false, list, index, headline, title, head, count };
}

function unmount(job) {
    if (!job || job.gone) return;
    job.gone = job.aborted = true;
    job.head.remove(); job.count.remove();
    document.body.classList.remove('puzzle-video');
    $('#cin-outro').classList.remove('show');
    $('#cinema').classList.remove('intro-in');
    stopAllAudio(); stopVoice();
    if (current === job) current = null;
    // zadanie wraca do stanu początkowego (o ile nie wyszliśmy z treningu)
    if (training()) startPuzzle(job.list, job.index);
    dispatchEvent(new Event('resize'));
}

async function script(job, seconds) {
    const wait = async (ms) => { await sleep(ms); return !job.aborted; };
    if (settings.get('introEnabled')) { await runIntro(); if (job.aborted) return; }
    startBackground();
    if (!await wait(700)) return;
    await sayOnce(job.headline);
    if (!await wait(300)) return;

    const bar = el('i');
    const num = el('b');
    job.count.append(num, el('div', { class: 'pz-bar' }, bar));
    bar.style.animationDuration = seconds + 's';
    for (let n = seconds; n > 0; n--) {
        num.textContent = n;
        playTick(n <= 3);
        if (!await wait(1000)) return;
    }

    job.title.textContent = t('Rozwiązanie');
    job.count.replaceChildren();
    for (const move of job.list[job.index].line) {
        playScripted(move);
        if (!await wait(Math.max(900, player.delay()))) return;
    }
    if (!await wait(1800)) return;
    endBackground();
    if (settings.get('outroEnabled')) await runOutro({ keep: false });
    else await wait(800);
}

// z nagrywaniem pliku
export function recordPuzzle(list, index, { headline, seconds }) {
    if (isRecording() || current) return;
    let job = null;
    startRecording({
        check: () => true,
        before: () => { job = mount(list, index, headline); },
        prepare: () => {},
        play: () => script(job, seconds),
        cleanup: () => unmount(job)
    });
}

// bez nagrywania: ten sam przebieg na czystym ekranie; dotknięcie lub Esc przerywa
export async function previewPuzzle(list, index, { headline, seconds }) {
    if (isRecording() || current) return;
    unlockAudio();
    const job = mount(list, index, headline);
    document.body.classList.add('is-recording');
    let end;
    const stopped = new Promise((resolve) => { end = resolve; });
    const onTap = (e) => { e.preventDefault(); e.stopPropagation(); end(); };
    const onKey = (e) => { if (e.key === 'Escape') end(); };
    const arm = setTimeout(() => addEventListener('pointerdown', onTap, true), 600);
    addEventListener('keydown', onKey);
    toast('Dotknij ekranu, aby przerwać');
    await Promise.race([script(job, seconds), stopped]);
    clearTimeout(arm);
    removeEventListener('pointerdown', onTap, true);
    removeEventListener('keydown', onKey);
    document.body.classList.remove('is-recording');
    unmount(job);
}
