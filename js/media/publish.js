// Materiały do publikacji filmu: miniatura (obraz 1080×1920) i opis z hashtagami.
import { settings } from '../core/settings.js';
import { BOARD_THEMES, PIECE_SETS, PIECE_CREDITS, MUSIC_LIBRARY } from '../core/config.js';
import { FILE_SETS } from './soundsets.js';
import { t } from '../core/i18n.js';
import { parseFen, pieceUrl } from '../ui/board.js';

const W = 1080, H = 1920, BOARD = 1000;
const FILES = 'abcdefgh';

const loadImage = (url) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
});

// łamie napis na wiersze mieszczące się w podanej szerokości
function wrap(ctx, text, width) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
        const next = line ? `${line} ${word}` : word;
        if (line && ctx.measureText(next).width > width) { lines.push(line); line = word; } else line = next;
    }
    if (line) lines.push(line);
    return lines;
}

// nagłówek w tym samym stylu co napisy na filmie
function headline(ctx, text, accent) {
    const style = settings.get('captionStyle');
    let size = 108, lines;
    do {
        ctx.font = `900 ${size}px system-ui, "Segoe UI", Roboto, sans-serif`;
        lines = wrap(ctx, text, W - 120);
        size -= 6;
    } while ((lines.length > 3 || lines.some(l => ctx.measureText(l).width > W - 100)) && size > 48);
    const step = size * 1.2;
    let y = 250 - ((lines.length - 1) * step) / 2;
    for (const line of lines) {
        if (style === 'box') {
            const w = ctx.measureText(line).width + 48;
            ctx.fillStyle = accent;
            ctx.fillRect((W - w) / 2, y - size * .62, w, size * 1.14);
            ctx.fillStyle = '#10131a';
        } else if (style === 'bold') {
            ctx.lineWidth = size * .18; ctx.strokeStyle = '#000'; ctx.lineJoin = 'round';
            ctx.strokeText(line, W / 2, y);
            ctx.fillStyle = '#ffe14d';
        } else if (style === 'neon') {
            ctx.shadowColor = accent; ctx.shadowBlur = 36;
            ctx.fillStyle = '#fff';
            ctx.fillText(line, W / 2, y);
        } else ctx.fillStyle = accent;
        ctx.fillText(line, W / 2, y);
        ctx.shadowBlur = 0;
        y += step;
    }
}

export async function thumbnail({ fen, title, sub = '', top = '', bottom = '', flipped = false }) {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const accent = settings.get('accentColor');
    const theme = BOARD_THEMES[settings.get('boardTheme')] || BOARD_THEMES.wood;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1b2233'); bg.addColorStop(1, '#07090f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    headline(ctx, title, accent);

    const x0 = (W - BOARD) / 2, y0 = 520, sq = BOARD / 8;
    const map = parseFen(fen);
    const images = {};
    await Promise.all([...new Set(map.values())].map(async (code) => { images[code] = await loadImage(pieceUrl(code)); }));
    const tiles = theme.textured ? await Promise.all([false, true].map(d => loadImage(theme.tile(d)))) : null;
    for (let r = 0; r < 8; r++) {
        for (let f = 0; f < 8; f++) {
            ctx.fillStyle = (r + f) % 2 ? theme.dark : theme.light;
            ctx.fillRect(x0 + f * sq, y0 + r * sq, sq + .5, sq + .5);
            const tile = tiles?.[(r + f) % 2];
            if (tile) ctx.drawImage(tile, (f * 3 + r) % 3 * 128, (r * 2 + f) % 3 * 128, 128, 128, x0 + f * sq, y0 + r * sq, sq + .5, sq + .5);
            const square = FILES[flipped ? 7 - f : f] + (flipped ? r + 1 : 8 - r);
            const img = images[map.get(square)];
            if (img) ctx.drawImage(img, x0 + f * sq, y0 + r * sq, sq, sq);
        }
    }

    ctx.font = '700 46px system-ui, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#e8ebf2';
    if (top) ctx.fillText(top, W / 2, y0 - 46, W - 80);
    if (bottom) ctx.fillText(bottom, W / 2, y0 + BOARD + 56, W - 80);
    ctx.font = '600 44px system-ui, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = '#9aa3b8';
    if (sub) wrap(ctx, sub, W - 120).forEach((line, i) => ctx.fillText(line, W / 2, 1700 + i * 58));

    return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

// ---------------------------------------------------------------- opis

const surname = (name) => (name || '').split(/,|&/)[0].trim().split(/\s+/).pop() || '';
const tagOf = (word) => {
    const clean = word.replace(/[^\p{L}\p{N}]/gu, '');
    return clean.length > 2 ? '#' + clean : '';
};

export function description({ title, white = '', black = '', year = '', opening = '', side, mate = 0 }) {
    const players = [white, black].filter(Boolean).join(' – ');
    const lines = [title, ''];
    if (players) lines.push(`♟ ${players}${year ? ', ' + year : ''}`);
    if (opening) lines.push(`📖 ${t('Debiut: {o}', { o: opening })}`);
    if (side) lines.push(t(side === 'w' ? 'Ruch: białe' : 'Ruch: czarne'));
    lines.push('', t('Znalazłeś rozwiązanie? Napisz w komentarzu!'));
    const tags = [t('#szachy'), '#chess', '#shorts', mate ? '#chesspuzzle' : '#chessgames', mate ? t('#matw') + mate : '', tagOf(surname(white)), tagOf(surname(black))];
    lines.push('', [...new Set(tags.filter(Boolean))].join(' '));
    const set = settings.get('pieceSet'), sounds = FILE_SETS[settings.get('soundTheme')];
    if (PIECE_CREDITS[set]) lines.push('', t('Figury: {a}', { a: `${PIECE_SETS.find(p => p[0] === set)[1]} – ${PIECE_CREDITS[set]}` }));
    if (sounds?.credit) lines.push(t('Dźwięki: {a}', { a: sounds.credit }));
    const music = settings.get('musicEnabled') && MUSIC_LIBRARY.find(m => m.file === settings.get('musicTrack'));
    if (music?.credit) lines.push(t('Muzyka: {a}', { a: `"${music.credit}" – Kevin MacLeod (incompetech.com), CC BY 4.0 http://creativecommons.org/licenses/by/4.0/` }));
    return lines.join('\n');
}
