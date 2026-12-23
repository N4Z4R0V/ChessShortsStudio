// Scena: łączy model partii z widokiem (plansza, karty graczy, lista ruchów, pasek oceny, efekty).
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { BOARD_THEMES } from '../core/config.js';
import { $, $$, el, fmtDuration } from '../core/util.js';
import { timeline, session, go, next, prev, setMode, MODES, annotate } from '../app/session.js';
import { player } from '../app/player.js';
import { clock } from '../app/clock.js';
import { Board, parseFen, pieceUrl } from './board.js';
import { ICONS } from './icons.js';
import { t } from '../core/i18n.js';
import { findOpening } from '../chess/opening.js';
import { analyze } from '../chess/analysis.js';
import { playFx, annotationFx, trail, setAmbient, playKingFx, KING_CLASSES } from './fx.js';

const VALUES = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
const START_COUNT = { P: 8, N: 2, B: 2, R: 2, Q: 1 };
const ANNOTATIONS = ['', '!!', '!', '!?', '?!', '?', '??'];
const ANN_CLASS = { '!!': 'brilliant', '!': 'good', '!?': 'interesting', '?!': 'inaccuracy', '?': 'mistake', '??': 'blunder' };
const ANN_WORD = { '!!': 'Genialny ruch', '!': 'Dobry ruch', '!?': 'Ciekawy ruch', '?!': 'Wątpliwy ruch', '?': 'Błąd', '??': 'Poważny błąd' };

export let board = null;

export function initStage(refs) {
    board = new Board(refs.board);
    const $q = (s) => document.querySelector(s);
    const els = {
        top: $q('.player.top'), bottom: $q('.player.bottom'),
        progress: $q('#progress-fill'), moves: $q('#moves'),
        play: $q('#btn-play'), first: $q('#btn-first'), prev: $q('#btn-prev'), next: $q('#btn-next'), last: $q('#btn-last'),
        evalFill: $q('#eval-fill'), evalLabel: $q('#eval-label'), evalBar: $q('#eval'),
        eco: $q('#meta-eco'), opening: $q('#meta-opening'), event: $q('#meta-event'), date: $q('#meta-date'), site: $q('#meta-site'), round: $q('#meta-round'), result: $q('#meta-result')
    };

    // ------------------------------------------------------------ wygląd z ustawień

    const root = document.documentElement;
    const applyTheme = () => {
        const t = settings.get('theme');
        root.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : t;
        document.querySelector('meta[name="theme-color"]')?.setAttribute('content', root.dataset.theme === 'dark' ? '#0b0d13' : '#edf0f6');
        applyAccent();
    };
    let accent = settings.get('accentColor');
    function applyAccent() {
        const c = settings.get('accentColor'), dark = root.dataset.theme !== 'light', light = luminance(c);
        root.style.setProperty('--accent', c);
        root.style.setProperty('--accent-ink', light > .32 ? '#0b0d13' : '#ffffff');
        // tekst w kolorze akcentu musi być czytelny na tle motywu
        root.style.setProperty('--accent-text', dark ? (light < .2 ? `color-mix(in srgb, ${c} 55%, white)` : c) : `color-mix(in srgb, ${c} 62%, black)`);
    }
    settings.on('accentColor', (v) => {
        // podświetlenie ruchu idzie za kolorem aplikacji, dopóki nie wybrano mu osobnego
        if (settings.get('highlightColor') === accent) settings.set('highlightColor', v);
        accent = v;
        applyAccent();
    });
    settings.on('theme', applyTheme, { run: true });
    matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => settings.get('theme') === 'auto' && applyTheme());

    settings.on('boardTheme', (v) => {
        const t = BOARD_THEMES[v] || BOARD_THEMES.wood;
        root.style.setProperty('--sq-light', t.light); root.style.setProperty('--sq-dark', t.dark);
        root.style.setProperty('--sq-light-img', t.lightImg || 'none'); root.style.setProperty('--sq-dark-img', t.darkImg || 'none');
        root.toggleAttribute('data-textured', !!t.textured);
    }, { run: true });
    settings.on('highlightColor', (v) => root.style.setProperty('--last-move', hexToRgba(v, 0.45)), { run: true });
    settings.on('arrowColor', (v) => root.style.setProperty('--arrow-color', v), { run: true });
    settings.on('boardSize', (v) => root.style.setProperty('--board-max', v + 'px'), { run: true });
    settings.on('captionStyle', (v) => { document.body.dataset.cap = v; }, { run: true });
    settings.on('highlightColor', (v) => root.style.setProperty('--hl', v), { run: true });
    settings.on('highlightStyle', (v) => { refs.board.dataset.hl = v; }, { run: true });
    settings.on('moveAnim', (v) => { refs.board.dataset.anim = v; }, { run: true });
    settings.on('pieceGlow', (v) => refs.board.classList.toggle('piece-glow', v), { run: true });
    settings.on('ambientFx', (v) => setAmbient(board.fxEl, v), { run: true });
    settings.on('showCoords', (v) => refs.board.classList.toggle('no-coords', !v), { run: true });
    settings.on('showEval', (v) => { refs.evalBar.hidden = !v; if (v) updateEval(); }, { run: true });
    settings.on('progressBar', (v) => { $q('#progress').hidden = !v; }, { run: true });
    settings.on('pieceSet', () => { board.refreshPieceImages(); renderCards(); renderMoves(true); }, { run: false });
    settings.on(['showLastMove', 'showArrow', 'arrowStyle'], () => board.markLastMove(timeline.lastMove));
    settings.on('showLegal', () => board.showHints(board.selected));
    settings.on('orientation', (v) => { board.setOrientation(v === 'black'); board.markLastMove(timeline.lastMove); renderBadge(); renderCards(); updateEval(); }, { run: true });

    // ------------------------------------------------------------ pozycja

    function kingSquare(map, color) {
        for (const [sq, code] of map) if (code === color + 'K') return sq;
        return null;
    }

    let lastReason = 'load';
    function renderPosition({ reason, ply } = { reason: 'load', ply: null }) {
        if (session.mode === 'editor') return;
        lastReason = reason;
        const status = timeline.status();
        const map = parseFen(timeline.fen);
        const animate = (reason === 'step' || reason === 'move' || reason === 'revert') && !document.hidden;
        board.setPieces(map, { move: timeline.lastMove, animate });
        board.showHints(null);
        board.hidePromotion();
        board.markLastMove(timeline.lastMove);
        board.markCheck(status.check ? kingSquare(map, status.turn) : null);
        renderBadge();
        clearFx();
        if (status.checkmate) {
            const king = kingSquare(map, status.turn), c = board.center(king);
            playKingFx(board.fxEl, board.pieceEls.get(king), settings.get('kingFx'), c.x, c.y);
        }
        refresh(status);

        if ((reason === 'step' || reason === 'move') && ply) effects(ply, status);
        else { clearBanner(); setVignette(status.check && !status.checkmate); }
        if (status.over && settings.get('banners')) banner(t(status.checkmate ? 'MAT' : status.reason).toUpperCase(), status.checkmate ? 'mate' : 'draw', 0);
    }

    // znaczek przy figurze dla bieżącego ruchu
    function renderBadge() {
        const i = timeline.index;
        const symbol = session.mode !== 'editor' && settings.get('moveBadges') && i >= 0 ? timeline.annotations[i] : '';
        board.setBadge(symbol ? timeline.plies[i].to : null, symbol, ANN_CLASS[symbol], settings.get('badgeStyle'), symbol ? t(ANN_WORD[symbol]) : '');
    }

    function refresh(status = timeline.status()) {
        renderCards(status);
        renderMoves();
        renderProgress();
        renderControls();
        updateEval();
        updateOpening();
        renderMeta();
    }

    bus.on('position', renderPosition);
    bus.on('flagged', ({ draw }) => { banner(draw ? t('Remis').toUpperCase() : 'KONIEC CZASU', draw ? 'draw' : 'mate', 0); renderControls(); });
    bus.on('annotations', () => { renderMoves(true); renderBadge(); });
    settings.on(['moveBadges', 'badgeStyle'], renderBadge);
    bus.on('headers', () => { renderCards(); renderMeta(); });
    bus.on('mode', () => {
        if (session.mode === 'editor') board.setBadge(null);
        if (session.mode === 'computer') settings.set('orientation', session.humanColor === 'b' ? 'black' : 'white');
        document.body.dataset.mode = session.mode;
        $$('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === session.mode));
        refs.stage.classList.toggle('editing', session.mode === 'editor');
        $q('#editor-panel').hidden = session.mode !== 'editor';
        renderControls();
    });
    bus.on('thinking', (on) => { refs.board.classList.toggle('thinking', on); });
    bus.on('player', ({ playing }) => {
        els.play.innerHTML = playing ? ICONS.pause : ICONS.play;
        els.play.classList.toggle('playing', playing);
    });

    // ------------------------------------------------------------ karty graczy

    function sideNames() {
        const h = timeline.headers;
        if (session.mode === 'computer') {
            const human = session.humanColor;
            const cpu = t('Komputer · poz. {n}', { n: settings.get('aiLevel') });
            return { w: human === 'w' ? t('Ty') : cpu, b: human === 'b' ? t('Ty') : cpu };
        }
        if (session.mode === 'friend') return { w: t('Białe'), b: t('Czarne') };
        const clean = (v, d) => (v && v !== '?' ? v : d);
        return { w: clean(h.White, t('Białe')), b: clean(h.Black, t('Czarne')) };
    }

    function material(map) {
        const counts = { w: {}, b: {} };
        for (const code of map.values()) {
            const t = code[1]; if (t === 'K') continue;
            counts[code[0]][t] = (counts[code[0]][t] || 0) + 1;
        }
        return counts;
    }

    function renderCards(status = timeline.status()) {
        const flipped = settings.get('orientation') === 'black';
        const bottomColor = flipped ? 'b' : 'w', topColor = flipped ? 'w' : 'b';
        const names = sideNames();
        const map = parseFen(timeline.fen);
        const counts = material(map);
        const score = (c) => Object.entries(counts[c]).reduce((s, [t, n]) => s + VALUES[t] * n, 0);

        for (const [card, color] of [[els.top, topColor], [els.bottom, bottomColor]]) {
            const opp = color === 'w' ? 'b' : 'w';
            card.dataset.color = color;
            $('.p-name', card).textContent = names[color];
            const rating = timeline.headers[color === 'w' ? 'WhiteElo' : 'BlackElo'];
            $('.p-rating', card).textContent = session.mode === 'analyze' && rating && rating !== '?' ? rating : '';
            card.classList.toggle('turn', !status.over && status.turn === color);

            // zbite przez tę stronę bierki przeciwnika
            const caps = $('.p-caps', card); caps.innerHTML = '';
            const standard = timeline.startFen.startsWith("rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR");
            for (const t of standard ? ["Q", "R", "B", "N", "P"] : []) {
                const missing = Math.max(0, START_COUNT[t] - (counts[opp][t] || 0));
                for (let i = 0; i < missing; i++) {
                    const i2 = el('i', { class: 'cap' }); i2.style.backgroundImage = `url(${pieceUrl(opp + t)})`; caps.append(i2);
                }
            }
            const diff = score(color) - score(opp);
            $('.p-diff', card).textContent = diff > 0 ? `+${diff}` : '';
        }
    }

    // ------------------------------------------------------------ lista ruchów

    let renderedKey = '';
    function renderMoves(force = false) {
        const key = `${timeline.startFen}|${timeline.plies.length}|${timeline.plies.at(-1)?.fen || ''}|${settings.get('pieceSet')}`;
        if (force || key !== renderedKey) {
            renderedKey = key;
            els.moves.innerHTML = '';
            if (!timeline.plies.length) {
                els.moves.append(el('div', { class: 'moves-empty' }, session.mode === 'analyze'
                    ? 'Wczytaj partię (ikona ☰ u góry) albo zagraj z komputerem.'
                    : 'Wykonaj pierwszy ruch.'));
            }
            const first = timeline.startFen.split(' ')[1] === 'b' ? 1 : 0;   // pozycja startowa z ruchem czarnych
            const rows = {};
            timeline.plies.forEach((p, i) => {
                const n = Math.floor((i + first) / 2) + 1;
                if (!rows[n]) {
                    rows[n] = el("span", { class: "mv" }, el("span", { class: "move-num" }, `${n}.`));
                    els.moves.append(rows[n]);
                    if (i === 0 && first) rows[n].append(el("span", { class: "move-item empty" }, "…"));
                }
                rows[n].append(moveChip(p, i));
            });
        }
        $$('.move-item.active', els.moves).forEach(n => n.classList.remove('active'));
        const active = timeline.index >= 0 ? $(`[data-i="${timeline.index}"]`, els.moves) : null;
        if (active) {
            active.classList.add('active');
            const c = els.moves;
            c.scrollTo({ top: active.offsetTop - c.clientHeight / 2 + active.clientHeight / 2, behavior: 'smooth' });
        } else if (els.moves.scrollTop) els.moves.scrollTop = 0;
    }

    function moveChip(p, i) {
        const ann = timeline.annotations[i];
        const san = p.san.replace(/[+#]?$/, (m) => m);
        const chip = el('button', { class: 'move-item', dataset: { i }, title: 'Dotknij: przejdź · przytrzymaj: ocena ruchu' });
        if (p.piece !== 'p') {
            const ic = el('i', { class: 'mi' }); ic.style.backgroundImage = `url(${pieceUrl(p.color + p.piece.toUpperCase())})`; chip.append(ic);
            chip.append(document.createTextNode(san.replace(/^[KQRBN]/, '')));
        } else chip.append(document.createTextNode(san));
        if (ann) chip.append(el('b', { class: 'ann ' + ANN_CLASS[ann] }, ann));
        return chip;
    }

    // dotyk = skok do ruchu, długie przytrzymanie / prawy przycisk = zmiana oceny ruchu
    let pressTimer = null, longPressed = false;
    els.moves.addEventListener('pointerdown', (e) => {
        const chip = e.target.closest('.move-item[data-i]');
        if (!chip) return;
        longPressed = false;
        pressTimer = setTimeout(() => { longPressed = true; cycleAnnotation(+chip.dataset.i); }, 550);
    });
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) els.moves.addEventListener(ev, () => clearTimeout(pressTimer));
    els.moves.addEventListener('click', (e) => {
        const chip = e.target.closest('.move-item[data-i]');
        if (!chip || longPressed) return;
        if (session.mode === 'analyze') go(+chip.dataset.i, { animate: false });
    });
    els.moves.addEventListener('contextmenu', (e) => {
        const chip = e.target.closest('.move-item[data-i]');
        if (chip) { e.preventDefault(); cycleAnnotation(+chip.dataset.i); }
    });
    function cycleAnnotation(i) {
        const cur = ANNOTATIONS.indexOf(timeline.annotations[i] || '');
        annotate(i, ANNOTATIONS[(cur + 1) % ANNOTATIONS.length]);
    }

    // ------------------------------------------------------------ postęp, sterowanie, meta

    function renderProgress() {
        const total = timeline.length;
        els.progress.style.width = total ? `${((timeline.index + 1) / total) * 100}%` : '0%';
    }

    function renderControls() {
        const analyzing = session.mode === 'analyze';
        for (const b of [els.play, els.first, els.next, els.last]) b.hidden = !analyzing;
        els.prev.hidden = session.mode === 'train';
        els.prev.disabled = timeline.atStart;
        els.first.disabled = timeline.atStart;
        els.next.disabled = timeline.atEnd;
        els.last.disabled = timeline.atEnd;
        els.play.disabled = timeline.length === 0;
        els.prev.setAttribute('aria-label', t(analyzing ? 'Cofnij' : 'Cofnij ruch'));
        const playing = session.mode === 'computer' || session.mode === 'friend';
        const again = $q('#btn-new');
        again.hidden = !playing;
        again.classList.toggle('primary', playing && (timeline.status().over || !!clock.flagged));
    }

    function renderMeta() {
        const h = timeline.headers;
        const clean = (v) => (v && v !== '?' && v !== '-' ? v : '');
        let event = clean(h.Event), date = clean(h.Date).replace(/\.\?\?/g, '');
        if (session.mode === 'computer') event = t('Gra z komputerem · poziom {n}', { n: settings.get('aiLevel') });
        else if (session.mode === 'friend') event = t('Gra z kolegą');
        else if (session.mode === 'analyze' && !timeline.length && !event) event = t('Analiza partii');
        els.event.textContent = event;
        const finished = timeline.atEnd && timeline.length;
        els.date.textContent = date;
        els.site.textContent = clean(h.Site);
        els.round.textContent = clean(h.Round) ? t("Runda {r}", { r: h.Round }) : "";
        els.result.textContent = clean(h.Result) && h.Result !== "*" && finished ? h.Result : "";
    }

    var openingToken = 0;
    async function updateOpening() {
        const token = ++openingToken;
        if (session.mode === 'editor' || timeline.startFen.split(' ')[0] !== 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR') { els.eco.textContent = ''; els.opening.textContent = ''; return; }
        // w analizie nazwa debiutu jest znana od razu (z całej partii); w grach zależy od rozegranych ruchów
        const upTo = session.mode === "analyze" ? timeline.length - 1 : timeline.index;
        const o = upTo >= 0 ? await findOpening(timeline.sans(upTo)) : null;
        if (token !== openingToken) return;
        els.eco.textContent = o ? o.eco : '';
        els.opening.textContent = o ? o.name : '';
    }

    // ------------------------------------------------------------ pasek oceny

    var evalSeen = false, evalToken = 0, evalTimer = null;
    function cpToPercent(cp) { return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1); }

    function setEval(percent, label) {
        const flipped = settings.get('orientation') === 'black';
        els.evalBar.classList.toggle('flipped', flipped);
        els.evalFill.style.height = `${percent}%`;
        els.evalLabel.textContent = label || '';
        els.evalBar.title = label || '';
    }

    function updateEval() {
        const token = ++evalToken;
        clearTimeout(evalTimer);
        if (!settings.get('showEval') || session.mode === 'editor') return;
        const st = timeline.status();
        if (st.checkmate) return setEval(st.winner === 'w' ? 100 : 0, '#');
        if (st.draw || st.stalemate) return setEval(50, '0.0');
        if (!evalSeen) {   // do czasu pierwszej odpowiedzi silnika: ocena materiałowa
            const c = material(parseFen(timeline.fen));
            const diff = Object.entries(c.w).reduce((s, [t, n]) => s + VALUES[t] * n, 0) - Object.entries(c.b).reduce((s, [t, n]) => s + VALUES[t] * n, 0);
            setEval(cpToPercent(diff * 100), '');
        }
        const fen = timeline.fen;
        evalTimer = setTimeout(async () => {
            try {
                const r = await analyze(fen, () => token !== evalToken);
                if (token !== evalToken || !r) return;
                evalSeen = true;
                if (r.mate !== undefined) setEval(r.mate > 0 ? 100 : 0, `#${Math.abs(r.mate)}`);
                else setEval(cpToPercent(r.cp), (r.cp >= 0 ? '+' : '−') + Math.abs(r.cp / 100).toFixed(1));
            } catch { /* silnik zajęty lub niedostępny: zostaje poprzednia wartość */ }
        }, 250);
    }

    // ------------------------------------------------------------ efekty (SZACH / MAT, drżenie, poświata)

    const bannerEl = el('div', { class: 'banner' });
    board.fxEl.append(bannerEl);
    let bannerTimer = null;

    function banner(text, kind, ms = 1500) {
        clearTimeout(bannerTimer);
        bannerEl.textContent = t(text);
        bannerEl.className = `banner show ${kind}`;
        if (ms) bannerTimer = setTimeout(() => bannerEl.classList.remove('show'), ms);
    }
    function clearBanner() { clearTimeout(bannerTimer); bannerEl.classList.remove('show'); }
    function setVignette(on) { refs.board.classList.toggle('in-check', !!on && settings.get('vignette')); }

    let fxTimers = [];
    function clearFx() {
        fxTimers.forEach(clearTimeout); fxTimers = [];
        board.fxEl.querySelectorAll('.fxp:not(.amb)').forEach(n => n.remove());
        board.piecesEl.querySelectorAll('.moved').forEach(n => n.classList.remove('moved'));
        board.fxEl.querySelectorAll('.keep').forEach(n => n.remove());
        board.piecesEl.querySelectorAll('[class*=" k-"]').forEach(n => n.classList.remove(...KING_CLASSES));
    }

    function effects(ply, status) {
        clearBanner();
        setVignette(status.check && !status.checkmate);
        if (status.check && !status.checkmate && settings.get('banners')) banner('SZACH', 'check');
        if (ply.captured && settings.get('shake')) {
            refs.board.classList.remove('shake'); void refs.board.offsetWidth; refs.board.classList.add('shake');
        }
        if (document.hidden) return;
        const to = board.center(ply.to);
        const moving = board.pieceEls.get(ply.to);
        if (settings.get('trail') && moving) trail(board.fxEl, moving.style.backgroundImage, board.center(ply.from), to);
        // efekty startują, gdy figura doleci na pole
        const symbol = timeline.annotations[timeline.index];
        const rated = symbol && settings.get('annotationFx');
        if (rated) fxTimers.push(setTimeout(() => annotationFx(board.fxEl, symbol, to.x, to.y), 220));
        if (symbol === '??' && rated && !ply.captured) { refs.board.classList.remove('shake'); void refs.board.offsetWidth; refs.board.classList.add('shake'); }
        const kind = rated && !ply.captured ? 'none' : settings.get(ply.captured ? 'captureFx' : 'landFx');
        moving?.classList.add('moved');
        const taken = ply.captured ? `url(${pieceUrl((ply.color === 'w' ? 'b' : 'w') + ply.captured.toUpperCase())})` : '';
        fxTimers.push(setTimeout(() => playFx(board.fxEl, kind, to.x, to.y, { image: taken }), kind === 'flyaway' ? 60 : 200));
        if (status.check && !status.checkmate) {
            const king = kingSquare(parseFen(timeline.fen), status.turn);
            if (king) { const k = board.center(king); fxTimers.push(setTimeout(() => playFx(board.fxEl, settings.get('checkFx'), k.x, k.y), 250)); }
        }
        if (status.checkmate) fxTimers.push(setTimeout(() => playFx(board.fxEl, settings.get('mateFx')), 450));
    }
    settings.on('vignette', () => setVignette(timeline.status().check));

    // ------------------------------------------------------------ przyciski, klawiatura, tryby

    $q("#btn-play").onclick = () => {
        if (!player.playing && timeline.atEnd && timeline.length) go(-1, { animate: false });
        player.toggle();
    };
    $q("#btn-first").onclick = () => go(-1, { animate: false });
    $q('#btn-prev').onclick = () => prev();
    $q('#btn-next').onclick = () => next();
    $q('#btn-last').onclick = () => go(timeline.length - 1, { animate: false });
    $q('#btn-flip').onclick = () => settings.set('orientation', settings.get('orientation') === 'white' ? 'black' : 'white');
    $q('#btn-new').onclick = () => bus.emit('ui:new-game', session.mode);

    $$('.mode-btn').forEach(b => b.addEventListener('click', () => {
        const mode = b.dataset.mode;
        // ponowne dotknięcie aktywnej zakładki gry też otwiera okno nowej partii
        if (mode === session.mode && mode !== 'computer' && mode !== 'friend') return;
        if (mode === 'computer' || mode === 'friend') bus.emit('ui:new-game', mode);   // okno wyboru nowej gry
        else setMode(mode, { keepGame: true });
    }));

    document.addEventListener('keydown', (e) => {
        if (e.target.closest('input, textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return;
        if (document.body.classList.contains('sheet-open')) return;
        const k = e.key;
        if (k === 'ArrowRight') { next(); e.preventDefault(); }
        else if (k === 'ArrowLeft') { prev(); e.preventDefault(); }
        else if (k === 'Home') go(-1, { animate: false });
        else if (k === 'End') go(timeline.length - 1, { animate: false });
        else if (k === ' ') { if (session.mode === 'analyze') { player.toggle(); e.preventDefault(); } }
        else if (k === 'f' || k === 'F') $q('#btn-flip').click();
    });

    // początkowy rysunek
    document.body.dataset.mode = session.mode;
    $$('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === session.mode));
    renderPosition({ reason: 'load', ply: null });

    return { board, refresh, banner, clearBanner };
}

function luminance(hex) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * r + .7152 * g + .0722 * b;
}

function hexToRgba(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${a})`;
}
