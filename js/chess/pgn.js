// Własny odczyt zapisu ruchów PGN: chess.js gubi komentarze i symbole, a potrzebujemy ich w panelu.
const NAG = { 1: '!', 2: '?', 3: '!!', 4: '??', 5: '!?', 6: '?!' };

// znaczniki techniczne w komentarzach ([%clk 0:01:00], [%eval 0.3], strzałki) nie są dla widza
const cleanComment = (s) => s.replace(/\[%[^\]]*\]/g, ' ').replace(/\s+/g, ' ').trim();

export function parseHeaders(pgn) {
    const headers = {};
    for (const m of pgn.matchAll(/^\s*\[(\w+)\s+"((?:\\.|[^"\\])*)"\]\s*$/gm)) headers[m[1]] = m[2].replace(/\\(["\\])/g, '$1');
    return headers;
}

// Zwraca { moves: [{ san, ann, comment }], intro } – tylko wariant główny
export function parseMovetext(pgn) {
    const text = pgn.replace(/\r/g, '').replace(/^\s*\[\w+\s+"(?:\\.|[^"\\])*"\]\s*$/gm, '').replace(/^%.*$/gm, '');
    const tokens = text.match(/\{[^}]*\}?|;[^\n]*|[()]|[^\s(){};]+/g) || [];
    const moves = [];
    let depth = 0, intro = '';
    const addComment = (raw) => {
        const c = cleanComment(raw);
        if (!c) return;
        const last = moves[moves.length - 1];
        if (last) last.comment = last.comment ? `${last.comment} ${c}` : c;
        else intro = intro ? `${intro} ${c}` : c;
    };
    for (let tok of tokens) {
        if (tok === '(') { depth++; continue; }
        if (tok === ')') { depth = Math.max(0, depth - 1); continue; }
        if (depth) continue;
        if (tok[0] === '{') { addComment(tok.slice(1).replace(/\}$/, '')); continue; }
        if (tok[0] === ';') { addComment(tok.slice(1)); continue; }
        if (/^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) break;
        const nag = /^\$(\d+)$/.exec(tok);
        const last = moves[moves.length - 1];
        if (nag) { if (last && NAG[nag[1]]) last.ann = NAG[nag[1]]; continue; }
        tok = tok.replace(/^\d+\.*/, '').replace(/^\.+/, '');   // numer ruchu, także sklejony: "12.Nf3"
        if (!tok || tok === 'e.p.') continue;
        if (/^[!?]{1,2}$/.test(tok)) { if (last) last.ann = tok; continue; }
        const suffix = /[!?]{1,2}$/.exec(tok);
        const san = (suffix ? tok.slice(0, -suffix[0].length) : tok).replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O');
        moves.push({ san, ann: suffix?.[0] || '', comment: '' });
    }
    return { moves, intro };
}

// Zapis ruchów z symbolami i komentarzami, zawijany do 80 znaków
export function writeMovetext({ sans, annotations, comments, firstNumber, blackStarts, result }) {
    const words = [];
    const comment = (i) => { if (comments[i]) words.push(...`{${comments[i].replace(/[{}]/g, '')}}`.split(/\s+/)); };
    comment(-1);
    sans.forEach((san, i) => {
        const ply = i + (blackStarts ? 1 : 0);
        const number = firstNumber + Math.floor(ply / 2);
        if (ply % 2 === 0) words.push(`${number}.`);
        else if (i === 0 || comments[i - 1]) words.push(`${number}...`);
        words.push(san + (annotations[i] || ''));
        comment(i);
    });
    words.push(result);
    let line = '', out = '';
    for (const w of words) {
        if (line && line.length + w.length + 1 > 80) { out += line + '\n'; line = w; }
        else line = line ? `${line} ${w}` : w;
    }
    return out + line;
}
