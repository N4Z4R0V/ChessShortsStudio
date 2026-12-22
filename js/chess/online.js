// Pobieranie partii z publicznych API Lichess i Chess.com (bez kont i kluczy, CORS dozwolony przez serwisy).
import { splitGames } from './timeline.js';

const PAGE = 20;

export class OnlineError extends Error {}

async function request(url) {
    let res;
    try { res = await fetch(url); } catch { throw new OnlineError('Brak połączenia z serwerem'); }
    if (res.status === 404) throw new OnlineError('Nie znaleziono takiego gracza lub partii');
    if (res.status === 429) throw new OnlineError('Serwer chwilowo ogranicza zapytania. Spróbuj za minutę');
    if (!res.ok) throw new OnlineError('Serwer zwrócił błąd');
    return res;
}

const headersOf = (pgn) => Object.fromEntries([...pgn.matchAll(/^\[(\w+)\s+"(.*)"\]\s*$/gm)].map(m => [m[1], m[2]]));

// tylko klasyczne zasady (warianty typu Chess960 czy Crazyhouse nie są obsługiwane)
function parseGames(text) {
    if (!text.trim()) return [];
    return splitGames(text)
        // Lichess wpisuje w Site pełny adres partii — w nagłówku filmu wystarczy sama nazwa serwisu
        .map(pgn => pgn.replace(/^\[Site "https:\/\/lichess\.org\/[^"]*"\]/m, '[Site "lichess.org"]'))
        .map(pgn => ({ pgn, headers: headersOf(pgn) }))
        .filter(g => g.headers.White && (!g.headers.Variant || /^(standard|from position)$/i.test(g.headers.Variant)));
}

const LINK = /lichess\.org\/([A-Za-z0-9]{8}|[A-Za-z0-9]{12})(?=$|[\/?#])/;

// Zwraca obiekt z metodą next() -> { games, more }
export function createSearch(source, query) {
    const q = query.trim();
    if (!q) throw new OnlineError('Wpisz nazwę gracza lub wklej link do partii');

    const link = q.match(LINK);
    if (link) {
        return { async next() {
            const res = await request(`https://lichess.org/game/export/${link[1].slice(0, 8)}?clocks=false&evals=false&opening=true`);
            return { games: parseGames(await res.text()), more: false, direct: true };
        } };
    }
    if (/chess\.com\//i.test(q) && /\/(game|live|daily)\//i.test(q)) throw new OnlineError('Chess.com nie udostępnia partii po linku. Wpisz nazwę gracza');
    if (!/^[\w-]{2,30}$/.test(q)) throw new OnlineError('Niepoprawna nazwa gracza');

    if (source === 'lichess') {
        let max = PAGE, shown = 0;
        return { async next() {
            const res = await request(`https://lichess.org/api/games/user/${encodeURIComponent(q)}?max=${max}&clocks=false&evals=false&opening=true`);
            const all = parseGames(await res.text());
            const games = all.slice(shown);
            shown = all.length;
            const more = games.length > 0 && max < 200 && all.length >= max - 2;
            max += PAGE;
            return { games, more };
        } };
    }

    // Chess.com: partie są pogrupowane w miesiące, od najnowszego
    let months = null, buffer = [];
    const base = `https://api.chess.com/pub/player/${encodeURIComponent(q.toLowerCase())}/games`;
    return { async next() {
        if (!months) months = (await (await request(base + '/archives')).json()).archives || [];
        for (let tries = 0; buffer.length < PAGE && months.length && tries < 6; tries++) {
            const res = await request(months.pop() + '/pgn');
            buffer.push(...parseGames(await res.text()).reverse());
        }
        const games = buffer.splice(0, PAGE);
        return { games, more: buffer.length > 0 || months.length > 0 };
    } };
}
