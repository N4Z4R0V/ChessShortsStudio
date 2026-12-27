// Zamienia zapis szachowy na słowa, żeby lektor nie literował „Nxf3+”.
import { lang } from '../core/i18n.js';

const NAMES = lang === 'pl'
    ? { K: 'król', Q: 'hetman', R: 'wieża', B: 'goniec', N: 'skoczek', to: 'na', takes: 'bije na', pawn: 'pion', check: ', szach', mate: ', mat', short: 'krótka roszada', long: 'długa roszada', promo: 'z promocją na' }
    : { K: 'king', Q: 'queen', R: 'rook', B: 'bishop', N: 'knight', to: 'to', takes: 'takes', pawn: 'pawn', check: ', check', mate: ', mate', short: 'castles short', long: 'castles long', promo: 'promoting to' };
const PROMO = lang === 'pl' ? { Q: 'hetmana', R: 'wieżę', B: 'gońca', N: 'skoczka' } : NAMES;

const SAN = /(?<![\p{L}\d])(?:\d+\.(?:\.\.)?\s?)?(O-O-O|O-O|[KQRBN][a-h]?[1-8]?x?[a-h][1-8]|[a-h]x[a-h][1-8](?:=[QRBN])?|[a-h][18]=[QRBN])([+#]?)[!?]*(?![\p{L}\d])/gu;

export const speakable = (text) => text.replace(SAN, (_, move, sign) => {
    const tail = sign === '+' ? NAMES.check : sign === '#' ? NAMES.mate : '';
    if (move === 'O-O') return NAMES.short + tail;
    if (move === 'O-O-O') return NAMES.long + tail;
    const [body, promo] = move.split('=');
    const piece = /^[KQRBN]/.test(body) ? NAMES[body[0]] : NAMES.pawn;
    const words = `${piece} ${body.includes('x') ? NAMES.takes : NAMES.to} ${body.slice(-2)}`;
    return words + (promo ? ` ${NAMES.promo} ${PROMO[promo]}` : '') + tail;
});
