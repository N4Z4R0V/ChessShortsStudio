// Plansza: figury jako stałe elementy przesuwane transformacją (płynna animacja, także przy biciu
// i roszadzie), obsługa dotyku/myszy z przeciąganiem, podświetlenia, strzałka i okno promocji.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { el } from '../core/util.js';
import { timeline, session, canHumanMove, legalMovesFrom, needsPromotion, humanMove } from '../app/session.js';
import { drawArrow } from './arrows.js';

const FILES = 'abcdefgh';
const SVG_NS = 'http://www.w3.org/2000/svg';

export const pieceUrl = (code) => `assets/pieces/${settings.get('pieceSet')}/${code}.svg`;

export function parseFen(fen) {
    const map = new Map();
    const rows = fen.split(' ')[0].split('/');
    rows.forEach((row, i) => {
        let f = 0;
        for (const ch of row) {
            if (/\d/.test(ch)) f += +ch;
            else { map.set(FILES[f] + (8 - i), (ch === ch.toUpperCase() ? 'w' : 'b') + ch.toUpperCase()); f++; }
        }
    });
    return map;
}

// element znaczka oceny; x, y: kolumna i wiersz pola licząc od lewego górnego rogu
export function badgeNode({ x, y }, symbol, kind, style = 'circle', word = '', rows = 8) {
    const height = 100 / rows;
    const percent = (v) => v + '%';
    if (style === 'ribbon') {   // napis przez całą szerokość, po przeciwnej stronie niż figura
        return el('b', { class: `move-ribbon ${kind}`, style: { top: y < rows / 2 ? '72%' : '28%' } }, `${symbol} ${word}`);
    }
    // obwódka i pieczęć leżą na środku pola, pozostałe w prawym górnym rogu (przy krawędzi nie wystają)
    const edge = 3.6, at = (v) => percent(Math.min(100 - edge, Math.max(edge, v)));
    const corner = { left: at((x + 1) * 12.5), top: at(y * height) };
    const centre = { left: percent(x * 12.5 + 6.25), top: percent((y + .5) * height) };
    const badge = el('b', { class: `move-badge ${style} ${kind}`, style: style === 'stamp' ? centre : corner }, symbol);
    if (style !== 'ring') return badge;
    return el('span', {}, el('i', { class: `move-ring ${kind}`, style: centre }), badge);
}

// Zewnętrzne zdarzenia planszy w trybie edytora (edytor przejmuje kliknięcia)
let editorHandler = null;
export const setEditorHandler = (fn) => { editorHandler = fn; };

export class Board {
    constructor(root) {
        this.root = root;
        this.pieceEls = new Map();         // pole -> element figury
        this.selected = null;
        this.drag = null;
        this.flipped = false;
        this.currentMap = new Map();

        this.squaresEl = el('div', { class: 'squares' });
        this.arrowEl = document.createElementNS(SVG_NS, 'svg');
        this.arrowEl.setAttribute('class', 'arrows');
        this.arrowEl.setAttribute('viewBox', '0 0 100 100');
        this.piecesEl = el('div', { class: 'pieces' });
        this.badgeEl = el('div', { class: 'badges' });
        this.fxEl = el('div', { class: 'fx' });
        this.promoEl = el('div', { class: 'promo', hidden: true });
        root.append(this.squaresEl, this.arrowEl, this.piecesEl, this.badgeEl, this.fxEl, this.promoEl);

        this.buildSquares();
        root.addEventListener('pointerdown', (e) => this.onDown(e));
        root.addEventListener('pointermove', (e) => this.onMove(e));
        root.addEventListener('pointerup', (e) => this.onUp(e));
        root.addEventListener('pointercancel', () => this.cancelDrag());
        root.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    // ------------------------------------------------------------ geometria

    xy(sq) {   // pozycja pola w kolumnach/wierszach od lewego górnego rogu (z uwzględnieniem obrotu)
        const f = FILES.indexOf(sq[0]), r = +sq[1] - 1;
        return { x: this.flipped ? 7 - f : f, y: this.flipped ? r : 7 - r };
    }

    squareAt(clientX, clientY) {
        const rect = this.root.getBoundingClientRect();
        const x = Math.floor(((clientX - rect.left) / rect.width) * 8);
        const y = Math.floor(((clientY - rect.top) / rect.height) * 8);
        if (x < 0 || x > 7 || y < 0 || y > 7) return null;
        const f = this.flipped ? 7 - x : x, r = this.flipped ? y : 7 - y;
        return FILES[f] + (r + 1);
    }

    place(pieceEl, sq) {
        const { x, y } = this.xy(sq);
        pieceEl.style.translate = `${x * 100}% ${y * 100}%`;
        pieceEl.dataset.sq = sq;
    }

    // ------------------------------------------------------------ pola

    buildSquares() {
        this.squaresEl.innerHTML = '';
        for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
            const f = this.flipped ? 7 - x : x, r = this.flipped ? y : 7 - y;
            const sq = FILES[f] + (r + 1);
            const cell = el('div', { class: 'sq ' + ((f + r) % 2 === 0 ? 'dark' : 'light'), dataset: { sq } });
            if (x === 0) cell.append(el('i', { class: 'coord rank' }, String(r + 1)));
            if (y === 7) cell.append(el('i', { class: 'coord file' }, FILES[f]));
            this.squaresEl.append(cell);
        }
    }

    sqEl(sq) { return this.squaresEl.querySelector(`[data-sq="${sq}"]`); }

    clearMarks(...classes) {
        for (const c of classes) this.squaresEl.querySelectorAll('.' + c).forEach(n => n.classList.remove(c));
    }

    markLastMove(ply) {
        this.clearMarks('last');
        if (ply && settings.get('showLastMove')) { this.sqEl(ply.from)?.classList.add('last'); this.sqEl(ply.to)?.classList.add('last'); }
        this.drawArrow(ply);
    }

    // znaczek oceny (!!, ?, …) w rogu pola, na które poszła figura; kind: nazwa koloru
    setBadge(sq, symbol = '', kind = '', style = 'circle', word = '') {
        this.squaresEl.querySelectorAll('[data-ann]').forEach(n => n.removeAttribute('data-ann'));
        this.badgeEl.replaceChildren();
        if (!sq || !symbol) return;
        this.badgeEl.append(badgeNode(this.xy(sq), symbol, kind, style, word));
        this.sqEl(sq)?.setAttribute('data-ann', kind);
    }

    markCheck(kingSq) {
        this.clearMarks('check');
        if (kingSq) this.sqEl(kingSq)?.classList.add('check');
    }

    drawArrow(ply) {
        const center = (sq) => { const p = this.xy(sq); return { x: p.x * 12.5 + 6.25, y: p.y * 12.5 + 6.25 }; };
        const show = ply && settings.get('showArrow');
        drawArrow(this.arrowEl, show ? center(ply.from) : null, show ? center(ply.to) : null, settings.get('arrowStyle'));
    }

    showHints(sq) {
        this.clearMarks('sel', 'hint', 'hint-cap');
        this.selected = sq;
        if (!sq) return;
        this.sqEl(sq)?.classList.add('sel');
        if (!settings.get('showLegal')) return;
        for (const m of legalMovesFrom(sq)) this.sqEl(m.to)?.classList.add(m.captured || m.flags.includes('e') ? 'hint-cap' : 'hint');
    }

    // ------------------------------------------------------------ figury

    // map: pole -> kod ('wP'); move: { from, to } ostatniego ruchu (do dopasowania animacji)
    setPieces(map, { move = null, animate = true } = {}) {
        this.currentMap = map;
        const free = [], keep = new Map();
        for (const [sq, node] of this.pieceEls) {
            if (map.get(sq) === node.dataset.code) keep.set(sq, node); else free.push(node);
        }
        const need = [...map].filter(([sq]) => !keep.has(sq));
        if (!animate) this.piecesEl.classList.add('no-anim');
        const used = new Set();

        for (const [sq, code] of need) {
            let cand = null;
            if (move && sq === move.to) cand = free.find(n => !used.has(n) && n.dataset.sq === move.from && n.dataset.code === code);
            if (!cand) {
                const same = free.filter(n => !used.has(n) && n.dataset.code === code);
                if (same.length) {
                    const t = this.xy(sq);
                    same.sort((p, q) => dist(this.xy(p.dataset.sq), t) - dist(this.xy(q.dataset.sq), t));
                    cand = same[0];
                }
            }
            if (cand) { used.add(cand); if (animate && cand.dataset.sq !== sq) this.hop(cand); this.place(cand, sq); keep.set(sq, cand); continue; }

            const node = el('div', { class: 'piece', dataset: { code } });
            node.style.backgroundImage = `url(${pieceUrl(code)})`;
            const startSq = animate && move && sq === move.to && code[1] !== 'P' ? move.from : null;   // promocja: nowa figura wyrasta z pola pionka
            this.place(node, startSq || sq);
            this.piecesEl.append(node);
            if (startSq) { node.getBoundingClientRect(); this.place(node, sq); }
            else if (animate) { node.classList.add('pop'); }
            keep.set(sq, node);
        }
        for (const node of free) {
            if (used.has(node)) continue;
            if (animate) { node.classList.add('gone'); setTimeout(() => node.remove(), 220); } else node.remove();
        }
        this.pieceEls = keep;
        if (!animate) setTimeout(() => this.piecesEl.classList.remove('no-anim'), 50);
    }

    hop(node) {
        node.classList.remove('hop'); void node.offsetWidth; node.classList.add('hop');
    }

    // środek pola w procentach planszy (dla efektów)
    center(sq) { const { x, y } = this.xy(sq); return { x: x * 12.5 + 6.25, y: y * 12.5 + 6.25 }; }

    refreshPieceImages() {
        for (const node of this.pieceEls.values()) node.style.backgroundImage = `url(${pieceUrl(node.dataset.code)})`;
    }

    setOrientation(flipped) {
        if (this.flipped === flipped) return;
        this.flipped = flipped;
        this.buildSquares();
        this.piecesEl.classList.add('no-anim');
        for (const [sq, node] of this.pieceEls) this.place(node, sq);
        setTimeout(() => this.piecesEl.classList.remove('no-anim'), 50);
        bus.emit('orientation', flipped);
    }

    // ------------------------------------------------------------ interakcja

    onDown(e) {
        if (e.button > 0 || this.promoEl.hidden === false) return;
        const sq = this.squareAt(e.clientX, e.clientY);
        if (!sq) return;
        if (session.mode === 'editor') { editorHandler?.(sq, e); return; }
        if (!canHumanMove()) { this.showHints(null); return; }

        const turn = timeline.chess.turn();
        const piece = timeline.chess.get(sq);

        // klik-klik: jest wybrana figura i to pole jest celem
        if (this.selected && this.selected !== sq && legalMovesFrom(this.selected).some(m => m.to === sq)) {
            this.attempt(this.selected, sq);
            return;
        }
        if (piece && piece.color === turn) {
            this.showHints(sq);
            const node = this.pieceEls.get(sq);
            this.drag = { from: sq, node, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId };
            this.root.setPointerCapture?.(e.pointerId);
        } else this.showHints(null);
    }

    onMove(e) {
        const d = this.drag;
        if (!d || e.pointerId !== d.pid) return;
        const dx = e.clientX - d.sx, dy = e.clientY - d.sy;
        if (!d.moved && Math.hypot(dx, dy) < 6) return;
        if (!d.moved) { d.moved = true; d.node?.classList.add('dragging'); }
        if (d.node) {
            const rect = this.root.getBoundingClientRect(), cell = rect.width / 8;
            const { x, y } = this.xy(d.from);
            d.node.style.translate = `${x * 100 + (dx / cell) * 100}% ${y * 100 + (dy / cell) * 100}%`;
        }
    }

    onUp(e) {
        const d = this.drag;
        if (!d || e.pointerId !== d.pid) return;
        this.drag = null;
        d.node?.classList.remove('dragging');
        if (!d.moved) return;                       // zwykłe kliknięcie: zostaje zaznaczenie
        const to = this.squareAt(e.clientX, e.clientY);
        if (d.node) this.place(d.node, d.from);     // wróć na miejsce; ruch ustawi właściwy układ
        if (to && to !== d.from && legalMovesFrom(d.from).some(m => m.to === to)) this.attempt(d.from, to, true);
    }

    cancelDrag() {
        const d = this.drag; this.drag = null;
        if (d?.node) { d.node.classList.remove('dragging'); this.place(d.node, d.from); }
    }

    attempt(from, to, dragged = false) {
        if (needsPromotion(from, to)) { this.askPromotion(from, to); return; }
        this.showHints(null);
        humanMove(from, to);
    }

    askPromotion(from, to) {
        const color = timeline.chess.turn();
        this.promoEl.innerHTML = '';
        for (const p of ['Q', 'R', 'B', 'N']) {
            const b = el('button', { class: 'promo-piece', 'aria-label': p, onclick: () => { this.hidePromotion(); this.showHints(null); humanMove(from, to, p.toLowerCase()); } });
            b.style.backgroundImage = `url(${pieceUrl(color + p)})`;
            this.promoEl.append(b);
        }
        const cancel = el('button', { class: 'promo-cancel', onclick: () => this.hidePromotion() }, '✕');
        this.promoEl.append(cancel);
        this.promoEl.hidden = false;
    }
    hidePromotion() { this.promoEl.hidden = true; }
}

const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
