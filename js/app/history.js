// Historia partii: gry z kolegą i komputerem zapisują się same, analizowane partie dochodzą po analizie.
import { bus } from '../core/bus.js';
import { settings } from '../core/settings.js';
import { t } from '../core/i18n.js';
import { timeline, session } from './session.js';

const KEY = 'css.history.v1';
const CURRENT = 'css.history.current';
const LIMIT = 100;

export function list() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
}
function write(entries) {
    // przy braku miejsca odpadają najstarsze partie
    let keep = entries.slice(0, LIMIT);
    while (keep.length) {
        try { localStorage.setItem(KEY, JSON.stringify(keep)); return; } catch { keep = keep.slice(0, keep.length - 10); }
    }
    try { localStorage.removeItem(KEY); } catch { /* brak magazynu */ }
}
export const remove = (id) => write(list().filter(e => e.id !== id));

const known = (v) => (v && v !== '?' ? v : '');
const sameMoves = (a, b) => a.split('\n\n').slice(1).join('\n\n').replace(/\{[^}]*\}|[!?]+|\d+\.+|\s+|1-0|0-1|1\/2-1\/2|\*/g, '')
    === b.split('\n\n').slice(1).join('\n\n').replace(/\{[^}]*\}|[!?]+|\d+\.+|\s+|1-0|0-1|1\/2-1\/2|\*/g, '');

function names(kind) {
    if (kind === 'friend') return { w: t('Białe'), b: t('Czarne') };
    const cpu = t('Komputer · poz. {n}', { n: settings.get('aiLevel') });
    return session.humanColor === 'w' ? { w: t('Ty'), b: cpu } : { w: cpu, b: t('Ty') };
}

function pgnWith(extra) {
    const before = timeline.headers;
    timeline.headers = { ...before, ...extra };
    const pgn = timeline.toPGN();
    timeline.headers = before;
    return pgn;
}

function entry(id, kind, pgn) {
    const tag = (n) => (pgn.match(new RegExp(`\\[${n} "([^"]*)"`)) || [])[1] || '';
    return { id, kind, date: new Date(id).toISOString(), white: known(tag('White')), black: known(tag('Black')), result: tag('Result'), moves: Math.ceil(timeline.length / 2), pgn };
}

// bieżąca gra: ten sam wpis aktualizuje się po każdym ruchu
function saveGame() {
    const kind = session.mode;
    let id = +localStorage.getItem(CURRENT) || 0;
    const entries = list();
    const i = entries.findIndex(e => e.id === id);
    if (i < 0) id = Date.now();
    const { w, b } = names(kind);
    const item = entry(id, kind, pgnWith({ White: w, Black: b, Event: t(kind === 'computer' ? 'Gra z komputerem' : 'Gra z kolegą') }));
    if (i < 0) entries.unshift(item); else entries[i] = item;
    write(entries);
    localStorage.setItem(CURRENT, id);
}

// po analizie: nadpisuje wpis z tymi samymi ruchami albo dodaje nowy
export function saveAnalyzed() {
    const pgn = timeline.toPGN(), entries = list();
    const found = entries.find(e => sameMoves(e.pgn, pgn));
    if (found) { found.pgn = pgn; found.analyzed = true; }
    else entries.unshift({ ...entry(Date.now(), 'analysis', pgn), analyzed: true });
    write(entries);
}

export function initHistory() {
    const playing = () => session.mode === 'computer' || session.mode === 'friend';
    bus.on('position', ({ reason }) => {
        if (!playing()) return;
        if (!timeline.length) localStorage.removeItem(CURRENT);          // nowa gra
        else if (timeline.length >= 2 && (reason !== 'load' || !localStorage.getItem(CURRENT)) && reason !== 'jump') saveGame();
    });
    bus.on('flagged', () => { if (playing() && timeline.length >= 2) saveGame(); });
}
