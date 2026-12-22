// Panel pod planszą: ocena silnika, najlepsza linia, siła ostatniego ruchu, komentarz i symbol.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { timeline, session, annotate, setComment } from '../app/session.js';
import { analyze } from '../chess/analysis.js';
import { openSheet, closeSheet, choiceRow } from './sheet.js';

const Chess = window.Chess;
const SYMBOLS = ['!!', '!', '!?', '?!', '?', '??'];
const MEANING = { '!!': 'znakomity ruch', '!': 'dobry ruch', '!?': 'ciekawy ruch', '?!': 'wątpliwy ruch', '?': 'błąd', '??': 'poważny błąd' };

// ---------------------------------------------------------------- formatowanie

// ocena w pionkach z punktu widzenia białych
const score = (r) => r.mate !== undefined ? `#${r.mate < 0 ? '−' : ''}${Math.abs(r.mate)}` : (r.cp >= 0 ? '+' : '−') + Math.abs(r.cp / 100).toFixed(1);
// do porównań: mat traktujemy jak bardzo dużą przewagę
const value = (r) => r.mate !== undefined ? Math.sign(r.mate) * 1000 : Math.max(-1000, Math.min(1000, r.cp));

const moveNumber = (fen) => { const f = fen.split(' '); return { n: +f[5] || 1, black: f[1] === 'b' }; };

// linia silnika (UCI) jako czytelny zapis z numerami ruchów
function lineText(fen, pv, max = 6) {
    const game = new Chess(fen);
    let { n, black } = moveNumber(fen);
    const words = [];
    for (const uci of pv.slice(0, max)) {
        const m = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
        if (!m) break;
        if (!black) words.push(`${n}.${m.san}`);
        else { words.push(words.length ? m.san : `${n}...${m.san}`); n++; }
        black = !black;
    }
    return words.join(' ');
}

function moveLabel(i) {
    const { n, black } = moveNumber(timeline.fenAt(i - 1));
    return `${n}${black ? '...' : '.'}${timeline.plies[i].san}`;
}

// Siła ruchu: ile ocena spadła z punktu widzenia wykonującego
function verdict(i, before, after) {
    const ply = timeline.plies[i];
    const loss = (value(before) - value(after)) * (ply.color === 'w' ? 1 : -1);
    const best = before.pv?.[0];
    const played = ply.from + ply.to + (ply.promotion || '');
    if (best === played) return { kind: 'good', text: t('najlepszy ruch') };
    if (loss < 50) return { kind: 'good', text: t('dobry ruch') };
    const kind = loss < 100 ? 'meh' : loss < 300 ? 'bad' : 'awful';
    const name = t({ meh: 'niedokładność', bad: 'błąd', awful: 'poważny błąd' }[kind]);
    const better = best ? lineText(timeline.fenAt(i - 1), [best]).replace(/^\d+\.+/, '') : '';
    // przy macie liczba pionków nic nie mówi
    const allowsMate = after.mate !== undefined && (after.mate > 0) !== (ply.color === 'w') && !(before.mate !== undefined && (before.mate > 0) === (after.mate > 0));
    const pawns = allowsMate ? t('pozwala na mata') : before.mate !== undefined || after.mate !== undefined ? t('wypuszcza przewagę') : `−${(loss / 100).toFixed(1)}`;
    return { kind, text: better ? t('{v} ({p}); lepsze: {m}', { v: name, p: pawns, m: better }) : `${name} (${pawns})` };
}

// ---------------------------------------------------------------- edycja komentarza

function editNote() {
    const i = timeline.index;
    const text = el('textarea', { rows: 5, placeholder: 'Objaśnienie do tego ruchu…' });
    text.value = timeline.comments[i] || '';
    let symbol = timeline.annotations[i] || '';
    const content = [];
    if (i >= 0) content.push(el('div', { class: 'group' }, el('h3', {}, 'Symbol'),
        choiceRow([['', '—'], ...SYMBOLS.map(s => [s, s])], symbol, (v) => { symbol = v; })));
    content.push(el('div', { class: 'group' }, el('h3', {}, 'Komentarz'), text),
        el('button', { class: 'btn block primary', onclick: () => {
            if (i >= 0) annotate(i, symbol);
            setComment(i, text.value);
            closeSheet();
        } }, 'Zapisz komentarz'));
    openSheet({ title: i >= 0 ? moveLabel(i) : 'Przed pierwszym ruchem', content });
}

// ---------------------------------------------------------------- panel

export function initInfoPanel(panel, toggleButton) {
    const evalEl = el('b', { class: 'ip-eval' });
    const verdictEl = el('span', { class: 'ip-verdict' });
    const lineEl = el('div', { class: 'ip-line' });
    const commentEl = el('div', { class: 'ip-comment' });
    const edit = el('button', { class: 'ip-edit chrome', 'aria-label': 'Dodaj lub zmień komentarz', onclick: editNote }, '✏️');
    const analysisBox = el('div', { class: 'ip-analysis' }, el('div', { class: 'ip-head' }, evalEl, verdictEl), lineEl);
    panel.append(analysisBox, commentEl, edit);

    let token = 0, timer = null;

    function renderComment() {
        const i = timeline.index;
        const on = settings.get('infoComments');
        const symbol = i >= 0 ? timeline.annotations[i] : '';
        const text = (timeline.comments[i] || '').replace(/^⚙ /, '');   // znacznik analizy nie jest pokazywany
        commentEl.textContent = '';
        commentEl.hidden = !on || !(symbol || text);
        edit.hidden = !on;
        if (commentEl.hidden) return;
        if (symbol) commentEl.append(el('b', {}, `${moveLabel(i)}${symbol} `), el('i', {}, `${t(MEANING[symbol] || '')}${text ? ' · ' : ''}`));
        commentEl.append(text);
    }

    function renderAnalysis() {
        const my = ++token;
        clearTimeout(timer);
        const on = settings.get('infoEval');
        analysisBox.hidden = !on;
        if (!on) return;
        const i = timeline.index, fen = timeline.fen, st = timeline.status();
        evalEl.textContent = '…'; verdictEl.textContent = ''; verdictEl.className = 'ip-verdict'; lineEl.textContent = '';
        if (st.over) {
            evalEl.textContent = st.checkmate ? t('Mat') : '0.0';
            if (!st.checkmate) verdictEl.textContent = t(st.reason);
            return;
        }
        timer = setTimeout(async () => {
            const stale = () => my !== token;
            try {
                const before = i >= 0 ? await analyze(timeline.fenAt(i - 1), stale) : null;
                const now = await analyze(fen, stale);
                if (stale() || !now) return;
                evalEl.textContent = score(now);
                lineEl.textContent = now.pv?.length ? `${t('Najlepsza linia')}: ${lineText(fen, now.pv)}` : '';
                if (before) {
                    const v = verdict(i, before, now);
                    verdictEl.textContent = `${moveLabel(i)}: ${v.text}`;
                    verdictEl.className = `ip-verdict ${v.kind}`;
                }
            } catch { /* silnik zajęty (ruch komputera) lub niedostępny */ if (!stale()) evalEl.textContent = '—'; }
        }, 200);
    }

    function render() {
        const open = settings.get('infoPanel') && session.mode !== 'editor';
        panel.hidden = !open;
        document.body.classList.toggle('info-on', open);
        toggleButton.classList.toggle('active', settings.get('infoPanel'));
        if (!open) { token++; clearTimeout(timer); return; }
        renderComment();
        renderAnalysis();
    }

    toggleButton.addEventListener('click', () => settings.set('infoPanel', !settings.get('infoPanel')));
    settings.on(['infoPanel', 'infoEval', 'infoComments'], render);
    bus.on('position', render);
    bus.on('mode', render);
    bus.on('annotations', renderComment);
    render();
}
