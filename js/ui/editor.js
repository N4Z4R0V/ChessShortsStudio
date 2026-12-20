// Edytor pozycji: paleta bierek, FEN, strona na ruchu; stąd można zacząć grę z kolegą lub komputerem.
import { bus } from '../core/bus.js';
import { el, $ } from '../core/util.js';
import { toast } from '../core/toast.js';
import { START_FEN } from '../core/config.js';
import { timeline, session, setMode } from '../app/session.js';
import { setEditorHandler, parseFen, pieceUrl } from './board.js';
import { openNewGameSheet } from './game-sheet.js';

const FILES = 'abcdefgh';
const CODES = ['wK', 'wQ', 'wR', 'wB', 'wN', 'wP', null, 'bK', 'bQ', 'bR', 'bB', 'bN', 'bP', 'ERASE'];

export function initEditor(board) {
    const panel = $('#editor-panel');
    let map = new Map();
    let tool = 'wP';
    let turn = 'w';

    const fenInput = el('input', { type: 'text', spellcheck: 'false' });
    const turnSel = el('select', { onchange: () => { turn = turnSel.value; sync(); } },
        el('option', { value: 'w' }, 'Ruch: białe'), el('option', { value: 'b' }, 'Ruch: czarne'));

    const palette = el('div', { class: 'palette' });
    for (const code of CODES) {
        if (!code) { palette.append(el('span')); continue; }
        const b = el('button', { class: 'pal-btn', dataset: { code }, 'aria-label': code, onclick: () => { tool = code; markTool(); } });
        if (code === 'ERASE') b.textContent = '🗑'; else b.style.backgroundImage = `url(${pieceUrl(code)})`;
        palette.append(b);
    }
    const markTool = () => palette.querySelectorAll('.pal-btn').forEach(b => b.classList.toggle('active', b.dataset.code === tool));

    panel.append(
        palette,
        el('div', { class: 'row' }, turnSel),
        fenInput,
        el('div', { class: 'row' },
            el('button', { class: 'btn', onclick: () => apply(START_FEN) }, 'Pozycja startowa'),
            el('button', { class: 'btn', onclick: () => { map = new Map(); sync(); } }, 'Wyczyść'),
            el('button', { class: 'btn', onclick: () => { const v = fenInput.value; apply(v); } }, 'Zastosuj FEN')),
        el('div', { class: 'row' },
            el('button', { class: 'btn primary', onclick: () => start('friend') }, 'Graj z kolegą'),
            el('button', { class: 'btn primary', onclick: () => start('computer') }, 'Graj z komputerem')));

    function toFen() {
        const rows = [];
        for (let r = 8; r >= 1; r--) {
            let s = '', empty = 0;
            for (const f of FILES) {
                const c = map.get(f + r);
                if (!c) { empty++; continue; }
                if (empty) { s += empty; empty = 0; }
                s += c[0] === 'w' ? c[1] : c[1].toLowerCase();
            }
            if (empty) s += empty;
            rows.push(s);
        }
        // prawa roszady wynikają z ustawienia króla i wież na polach startowych
        let castle = '';
        if (map.get('e1') === 'wK') { if (map.get('h1') === 'wR') castle += 'K'; if (map.get('a1') === 'wR') castle += 'Q'; }
        if (map.get('e8') === 'bK') { if (map.get('h8') === 'bR') castle += 'k'; if (map.get('a8') === 'bR') castle += 'q'; }
        return `${rows.join('/')} ${turn} ${castle || '-'} - 0 1`;
    }

    function sync() {
        board.setPieces(map, { animate: false });
        fenInput.value = toFen();
    }

    function apply(fen) {
        const v = new window.Chess().validate_fen(fen.trim());
        // w edytorze wolno mieć pozycję bez królów, ale wtedy nie da się z niej zagrać – pokazujemy ją mimo to
        const placement = fen.trim().split(/\s+/)[0];
        if (!/^[prnbqkPRNBQK1-8/]+$/.test(placement) || placement.split('/').length !== 8) { toast('Nieprawidłowy FEN', { error: true }); return; }
        map = parseFen(fen.trim().split(/\s+/).length < 2 ? fen.trim() + ' w' : fen.trim());
        turn = fen.trim().split(/\s+/)[1] === 'b' ? 'b' : 'w';
        turnSel.value = turn;
        sync();
    }

    function start(mode) {
        const fen = toFen();
        const v = new window.Chess().validate_fen(fen);
        if (!v.valid) { toast('Pozycja niepoprawna: {e}', { error: true, vars: { e: v.error } }); return; }
        if (mode === 'friend') setMode('friend', { fen });
        else openNewGameSheet('computer', { fen });
    }


    setEditorHandler((sq) => {
        if (tool === 'ERASE' || map.get(sq) === tool) map.delete(sq); else map.set(sq, tool);
        sync();
    });

    bus.on('mode', (mode) => {
        if (mode !== 'editor') return;
        map = parseFen(timeline.fen);
        turn = timeline.chess.turn();
        turnSel.value = turn;
        markTool();
        board.markLastMove(null); board.markCheck(null); board.showHints(null);
        board.setPieces(map, { animate: false });
        fenInput.value = toFen();
    });
    markTool();
}
