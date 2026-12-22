// Arkusz „Trening”: wybór partii do powtórzenia i zadań (wbudowanych albo z własnego .json).
import { el, downloadBlob } from '../core/util.js';
import { t } from '../core/i18n.js';
import { settings } from '../core/settings.js';
import { toast } from '../core/toast.js';
import { splitGames } from '../chess/timeline.js';
import { timeline } from '../app/session.js';
import { allOpenings } from '../chess/opening.js';
import { startGame, startPuzzle, startOpening, parsePuzzles, solvedSet, puzzleId } from '../app/trainer.js';
import { reviewState, dailyState, dailyIndex } from '../app/progress.js';
import { openSheet, closeSheet, choiceRow } from './sheet.js';

const OWN_KEY = 'css.puzzles.v1';
let side = 'w';

const EXAMPLE = {
    puzzles: [
        { title: 'Mat na ósmej linii', fen: '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', solution: ['Rd8#'], mate: 1 },
        { title: 'Wystarczy podać numer mata', fen: '7k/6pp/8/8/8/8/1Q6/1R5K w - - 0 1', mate: 1 },
        { title: 'Dowolne zadanie: kolejne ruchy', fen: 'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 0 1', solution: '1.Qxf7#', note: 'Szewski mat.' }
    ]
};

const readOwn = () => { try { return JSON.parse(localStorage.getItem(OWN_KEY) || 'null'); } catch { return null; } };

function fileButton(label, accept, onText) {
    const input = el('input', { type: 'file', accept, hidden: true, onchange: async () => {
        const f = input.files[0]; if (!f) return;
        onText(await f.text(), f.name);
        input.value = '';
    } });
    return el('div', {}, el('button', { class: 'btn block', onclick: () => input.click() }, label), input);
}

const begin = (ok) => { if (ok) closeSheet(); else toast('Nie udało się rozpocząć treningu', { error: true }); };

// ---------------------------------------------------------------- powtarzanie partii

function gameGroup() {
    const list = el('div', { class: 'train-list' });
    const search = el('input', { type: 'text', placeholder: 'Szukaj: gracz, rok lub nazwa' });
    let games = [];

    const show = () => {
        const q = search.value.trim().toLowerCase();
        list.replaceChildren(...games.filter(g => !q || g.search.includes(q)).map(g =>
            el('button', { class: 'train-item', onclick: () => begin(startGame(g.pgn, side, g.title)) }, el('b', {}, g.title), el('span', {}, g.sub))));
    };
    const setGames = (next) => { games = next; search.value = ''; show(); };

    fetch('assets/games/classics.json').then(r => r.json()).then(data => {
        const lang = settings.get('language');
        setGames(data.map(g => {
            const h = (k) => (g.pgn.match(new RegExp(`\\[${k} "([^"]*)"`)) || [])[1] || '';
            const title = g[lang] || g.en, sub = `${g.year} · ${h('White')} – ${h('Black')}`;
            return { pgn: g.pgn, title, sub, search: `${title} ${sub}`.toLowerCase() };
        }));
    }).catch(() => toast('Nie udało się wczytać listy partii', { error: true }));
    search.oninput = show;

    const fromFile = (text) => {
        const found = splitGames(text).map(pgn => {
            const h = (k) => (pgn.match(new RegExp(`\\[${k} "([^"]*)"`)) || [])[1] || '?';
            const title = `${h('White')} – ${h('Black')}`;
            return { pgn, title, sub: `${h('Event')} · ${h('Date')}`, search: `${title} ${h('Event')} ${h('Date')}`.toLowerCase() };
        });
        if (found.length === 1) begin(startGame(found[0].pgn, side));
        else setGames(found);
    };

    return el('div', { class: 'group' }, el('h3', {}, 'Powtórz partię'),
        el('div', { class: 'info' }, 'Zagraj ruchy wybranej strony tak jak w zapisie. Zły ruch zostanie cofnięty.'),
        choiceRow([['w', '♔ Białe'], ['b', '♚ Czarne']], side, (v) => { side = v; }),
        fileButton('📂 Otwórz plik PGN', '.pgn,.txt,text/plain', fromFile),
        timeline.length ? el('button', { class: 'btn block', onclick: () => begin(startGame(timeline.toPGN(), side)) }, '♟ Trenuj bieżącą partię') : '',
        search, list);
}

// ---------------------------------------------------------------- zadania

function puzzleGroup() {
    const list = el('div', { class: 'train-list' });
    const count = el('div', { class: 'info' });
    let builtIn = [], own = parsePuzzles(readOwn() || []).puzzles, source = own.length ? 'own' : 'built';

    const show = () => {
        const puzzles = source === 'own' ? own : builtIn, solved = solvedSet();
        count.textContent = t('Rozwiązane: {a}/{b}', { a: puzzles.filter(p => solved.has(puzzleId(p))).length, b: puzzles.length });
        list.replaceChildren(...puzzles.map((p, i) => {
            const done = solved.has(puzzleId(p));
            const goal = p.mate ? t('Mat w {n}', { n: p.mate }) : t('Znajdź najlepszy ruch');
            const who = t(p.fen.split(' ')[1] === 'b' ? 'Ruch: czarne' : 'Ruch: białe');
            return el('button', { class: 'train-item' + (done ? ' done' : ''), onclick: () => begin(startPuzzle(puzzles, i)) },
                el('b', {}, `${done ? '✓ ' : ''}${i + 1}. ${goal}`), el('span', {}, [who, p.title, p.variation ? t('wariant') : ''].filter(Boolean).join(' · ')));
        }));
        if (source === 'own' && !own.length) list.append(el('div', { class: 'info' }, 'Nie masz jeszcze własnych zadań. Wczytaj plik .json.'));
    };

    const tabs = choiceRow([['built', 'Wbudowane'], ['own', 'Moje']], source, (v) => { source = v; show(); });
    const load = (text) => {
        let data;
        try { data = JSON.parse(text); } catch { toast('To nie jest poprawny plik JSON', { error: true }); return; }
        const { puzzles, bad } = parsePuzzles(data);
        if (!puzzles.length) { toast('W pliku nie ma poprawnych zadań', { error: true }); return; }
        own = puzzles; source = 'own';
        try { localStorage.setItem(OWN_KEY, JSON.stringify(Array.isArray(data) ? data : data.puzzles)); } catch { toast('Brak miejsca na zapis zadań', { error: true }); }
        tabs.querySelectorAll('.choice').forEach((b, i) => b.classList.toggle('active', i === 1));
        toast(bad ? 'Wczytano zadań: {n}, pominięto błędnych: {b}' : 'Wczytano zadań: {n}', { vars: { n: puzzles.length, b: bad } });
        show();
    };

    fetch('assets/puzzles.json').then(r => r.json()).then(data => { builtIn = parsePuzzles(data).puzzles; show(); })
        .catch(() => toast('Nie udało się wczytać zadań', { error: true }));
    show();

    return el('div', { class: 'group' }, el('h3', {}, 'Zadania'),
        tabs, count, list,
        fileButton('📂 Wczytaj własne (.json)', '.json,application/json', load),
        el('button', { class: 'btn block', onclick: () => downloadBlob(new Blob([JSON.stringify(EXAMPLE, null, 2)], { type: 'application/json' }), 'zadania-przyklad.json') }, '💾 Przykładowy plik .json'));
}

// ---------------------------------------------------------------- debiuty

const POPULAR = [
    ['Partia włoska', 'e4 e5 Nf3 Nc6 Bc4'], ['Partia hiszpańska', 'e4 e5 Nf3 Nc6 Bb5'], ['Partia szkocka', 'e4 e5 Nf3 Nc6 d4'],
    ['Gambit królewski', 'e4 e5 f4'], ['Obrona sycylijska', 'e4 c5'], ['Obrona francuska', 'e4 e6'], ['Obrona Caro-Kann', 'e4 c6'],
    ['Obrona skandynawska', 'e4 d5'], ['Gambit hetmański', 'd4 d5 c4'], ['System londyński', 'd4 d5 Bf4'],
    ['Obrona królewsko-indyjska', 'd4 Nf6 c4 g6'], ['Obrona Nimzo-indyjska', 'd4 Nf6 c4 e6 Nc3 Bb4'], ['Partia angielska', 'c4']
];
let openingSide = 'w';

const numbered = (sans) => sans.map((san, i) => (i % 2 ? san : `${i / 2 + 1}.${san}`)).join(' ');

function openingGroup() {
    const list = el('div', { class: 'train-list' });
    const search = el('input', { type: 'text', placeholder: 'Szukaj w bazie, np. Najdorf', autocomplete: 'off', spellcheck: 'false' });
    let all = null;

    const item = (title, sans) => el('button', { class: 'train-item', onclick: async () => begin(await startOpening(sans, openingSide, title)) },
        el('b', {}, title), el('span', {}, numbered(sans)));
    const show = async () => {
        const q = search.value.trim().toLowerCase();
        if (!q) { list.replaceChildren(...POPULAR.map(([name, moves]) => item(t(name), moves.split(' ')))); return; }
        all ||= await allOpenings();
        if (q !== search.value.trim().toLowerCase()) return;
        const found = all.filter(o => o.name.toLowerCase().includes(q)).slice(0, 40);
        list.replaceChildren(...found.map(o => item(o.name, o.sans)));
        if (!found.length) list.append(el('div', { class: 'info' }, 'Nic nie znaleziono'));
    };
    search.oninput = show;
    show();

    return el('div', { class: 'group' }, el('h3', {}, 'Debiuty'),
        el('div', { class: 'info' }, 'Graj ruchy z teorii. Przeciwnik za każdym razem może wybrać inny wariant. Nazwy w bazie są po angielsku.'),
        choiceRow([['w', '♔ Białe'], ['b', '♚ Czarne']], openingSide, (v) => { openingSide = v; }),
        search, list);
}

// ---------------------------------------------------------------- na dziś

function todayGroup() {
    const daily = dailyState(), review = reviewState();
    const dailyBtn = el('button', { class: 'btn block primary', onclick: async () => {
        try {
            const all = parsePuzzles(await (await fetch('assets/puzzles.json')).json()).puzzles;
            begin(startPuzzle([all[dailyIndex(all.length)]], 0, { daily: true }));
        } catch { toast('Nie udało się wczytać zadań', { error: true }); }
    } }, daily.done ? '✓ Zadanie dnia rozwiązane' : '📅 Zadanie dnia');
    const again = el('button', { class: 'btn block', onclick: () => begin(startPuzzle(review.due, 0, { review: true })) }, t('🔁 Powtórz błędy ({n})', { n: review.due.length }));
    again.disabled = !review.due.length;
    const note = review.due.length ? '' : review.later ? t('Kolejne powtórki w następnych dniach: {n}', { n: review.later }) : t('Tu wrócą zadania, w których popełnisz błąd albo użyjesz podpowiedzi.');
    return el('div', { class: 'group' }, el('h3', {}, 'Na dziś'),
        el('div', { class: 'info' }, t('Seria dni: {n}', { n: daily.streak })),
        dailyBtn, again, note ? el('div', { class: 'info' }, note) : '');
}

export function openTrainSheet() {
    openSheet({ title: 'Trening', content: [todayGroup(), openingGroup(), puzzleGroup(), gameGroup()] });
}
