// Sekcja „Pobierz z internetu” w arkuszu partii: wybór serwisu, gracz lub link, lista partii.
import { el } from '../core/util.js';
import { t } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { loadPGN } from '../app/session.js';
import { createSearch, OnlineError } from '../chess/online.js';
import { closeSheet } from './sheet.js';

const KEY = 'css.online.v1';
const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };

function timeControl(tc) {
    const m = /^(\d+)(?:\+(\d+))?$/.exec(tc || '');
    if (!m) return '';
    const base = +m[1] / 60;
    return `${Number.isInteger(base) ? base : base.toFixed(1)}+${m[2] || 0}`;
}

function gameButton({ pgn, headers: h }) {
    const player = (name, elo) => elo && elo !== '?' ? `${name} (${elo})` : name;
    const info = [h.Result, (h.UTCDate || h.Date || '').replace(/\?/g, ''), timeControl(h.TimeControl), h.Opening || h.ECO].filter(Boolean).join(' · ');
    return el('button', { class: 'game-item', onclick: () => { if (loadPGN(pgn)) closeSheet(); } },
        el('b', {}, `${player(h.White, h.WhiteElo)} – ${player(h.Black, h.BlackElo)}`),
        el('small', {}, info));
}

export function onlinePanel() {
    const prefs = saved();
    const source = el('select', {}, el('option', { value: 'lichess' }, 'Lichess'), el('option', { value: 'chesscom' }, 'Chess.com'));
    source.value = prefs.source === 'chesscom' ? 'chesscom' : 'lichess';
    const query = el('input', { type: 'text', placeholder: 'Nazwa gracza lub link do partii z Lichess', autocapitalize: 'off', autocomplete: 'off', spellcheck: 'false' });
    query.value = prefs.query || '';
    const status = el('div', { class: 'info', hidden: true });
    const list = el('div', { class: 'game-list' });
    const more = el('button', { class: 'btn block', hidden: true }, 'Starsze partie');
    let search = null, run = 0;

    const say = (text) => { status.textContent = text ? t(text) : ''; status.hidden = !text; };

    async function loadPage(my) {
        more.hidden = true;
        say('Pobieranie…');
        try {
            const r = await search.next();
            if (my !== run) return;   // w międzyczasie zaczęto inne wyszukiwanie
            if (r.direct && r.games.length) { say(''); if (loadPGN(r.games[0].pgn)) closeSheet(); return; }
            r.games.forEach(g => list.append(gameButton(g)));
            more.hidden = !r.more;
            say(list.children.length ? '' : 'Brak partii do wyświetlenia');
        } catch (e) {
            if (my !== run) return;
            say('');
            if (!(e instanceof OnlineError)) console.warn(e);
            toast(e instanceof OnlineError ? e.message : 'Serwer zwrócił błąd', { error: true });
        }
    }

    function start() {
        const my = ++run;
        list.innerHTML = '';
        more.hidden = true;
        say('');
        try { search = createSearch(source.value, query.value); }
        catch (e) { toast(e.message, { error: true }); return; }
        localStorage.setItem(KEY, JSON.stringify({ source: source.value, query: query.value.trim() }));
        loadPage(my);
    }
    query.addEventListener('keydown', (e) => { if (e.key === 'Enter') start(); });
    more.addEventListener('click', () => loadPage(run));

    return el('div', { class: 'group' }, el('h3', {}, 'Pobierz z internetu'),
        el('label', { class: 'set-row' }, el('span', {}, 'Serwis'), source),
        query,
        el('button', { class: 'btn block', onclick: start }, '🌐 Szukaj partii'),
        status, list, more);
}
