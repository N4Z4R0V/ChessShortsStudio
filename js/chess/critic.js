// „Krytyk”: recenzja partii ułożona z wyników analizy silnika (działa bez internetu).
import { chance, evalText } from './review.js';
import { lang } from '../core/i18n.js';

const pl = lang === 'pl';
const known = (v) => (v && v !== '?' ? v : '');
const moveNo = (m) => `${m.fen.split(' ')[5]}${m.color === 'w' ? '.' : '...'} ${m.san}`;
const list = (items) => items.join(', ');
// spadek szansy na wygraną po stronie grającego
const swing = (m) => (chance(m.before) - chance(m.after)) * (m.color === 'w' ? 1 : -1);

const grade = (a) => (a >= 90 ? (pl ? 'znakomicie' : 'superbly') : a >= 80 ? (pl ? 'bardzo dobrze' : 'very well')
    : a >= 70 ? (pl ? 'solidnie' : 'solidly') : a >= 55 ? (pl ? 'nierówno' : 'unevenly') : (pl ? 'słabo' : 'poorly'));

export function critique({ marks, accuracy }, plies, headers = {}, opening = '') {
    const white = known(headers.White) || (pl ? 'białe' : 'White'), black = known(headers.Black) || (pl ? 'czarne' : 'Black');
    const side = (c) => (c === 'w' ? white : black);
    const year = (headers.Date || '').match(/^\d{4}/)?.[0];
    const moves = Math.ceil(plies.length / 2);
    const out = [];

    const where = [known(headers.Event), year].filter(Boolean).join(', ');
    out.push((pl ? `Partia ${white} – ${black}` : `${white} versus ${black}`) + (where ? ` (${where})` : '') + '.'
        + (opening ? (pl ? ` Debiut: ${opening}.` : ` Opening: ${opening}.`) : ''));

    const mate = plies.at(-1)?.san.endsWith('#');
    const result = headers.Result === '1-0' ? (pl ? `Wygrały białe` : 'White won') : headers.Result === '0-1' ? (pl ? `Wygrały czarne` : 'Black won')
        : headers.Result === '1/2-1/2' ? (pl ? 'Partia zakończyła się remisem' : 'The game was drawn') : '';
    const length = moves <= 25 ? (pl ? 'Krótka partia' : 'A short game') : moves >= 60 ? (pl ? 'Długi bój' : 'A long battle') : (pl ? 'Partia średniej długości' : 'A game of medium length');
    out.push((pl ? `${length}, liczba posunięć: ${moves}.` : `${length}, ${moves} moves long.`) + (result ? ` ${result}${mate ? (pl ? ', matem na szachownicy' : ' by checkmate on the board') : ''}.` : ''));

    if (accuracy.w !== null && accuracy.b !== null) {
        out.push(pl ? `Białe grały ${grade(accuracy.w)} (dokładność ${accuracy.w}%), czarne ${grade(accuracy.b)} (${accuracy.b}%).`
            : `White played ${grade(accuracy.w)} (accuracy ${accuracy.w}%), Black ${grade(accuracy.b)} (${accuracy.b}%).`);
    }

    const errors = marks.filter(m => m.symbol === '?' || m.symbol === '??');
    const turning = errors.slice().sort((a, b) => swing(b) - swing(a))[0];
    if (turning) {
        out.push((pl ? `Moment przełomowy: ${moveNo(turning)} (${side(turning.color)}). Ocena zmieniła się z ${evalText(turning.before)} na ${evalText(turning.after)}.`
            : `The turning point was ${moveNo(turning)} (${side(turning.color)}). The evaluation went from ${evalText(turning.before)} to ${evalText(turning.after)}.`)
            + (turning.best ? (pl ? ` Silnik wolał ${turning.best.san}.` : ` The engine preferred ${turning.best.san}.`) : ''));
    } else out.push(pl ? 'Silnik nie znalazł poważnych błędów.' : 'The engine found no serious mistakes.');

    const brilliant = marks.filter(m => m.symbol === '!!'), strong = marks.filter(m => m.symbol === '!');
    if (brilliant.length) out.push((pl ? 'Na brawa zasługują poświęcenia: ' : 'Sacrifices worth applause: ') + list(brilliant.map(moveNo)) + '.');
    if (strong.length) out.push((pl ? 'Trudne jedyne ruchy: ' : 'Hard only moves: ') + list(strong.slice(0, 4).map(moveNo)) + '.');

    const count = (c) => errors.filter(m => m.color === c).length;
    if (errors.length) out.push(pl ? `Poważniejsze błędy: białe ${count('w')}, czarne ${count('b')}.` : `Serious mistakes: White ${count('w')}, Black ${count('b')}.`);

    const best = Math.max(accuracy.w ?? 0, accuracy.b ?? 0);
    out.push(brilliant.length ? (pl ? 'Werdykt: partia widowiskowa, warta pokazania.' : 'Verdict: a spectacular game, worth showing.')
        : errors.length >= 5 ? (pl ? 'Werdykt: pełna zwrotów walka, w której wygrywa ten, kto pomylił się rzadziej.' : 'Verdict: a fight full of swings, decided by who erred less.')
            : best >= 85 ? (pl ? 'Werdykt: dojrzała, dokładna gra.' : 'Verdict: mature, accurate play.')
                : (pl ? 'Werdykt: jest tu sporo materiału do nauki.' : 'Verdict: there is plenty to learn here.'));
    return out.join('\n');
}
