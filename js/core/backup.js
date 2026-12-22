// Kopia danych w jednym pliku: historia, zadania, postępy, ustawienia i własne dźwięki.
// Służy też do przenoszenia danych między telefonem a komputerem.
import { bus } from './bus.js';
import { el, downloadBlob } from './util.js';
import { t } from './i18n.js';
import { toast } from './toast.js';
import { settings } from './settings.js';
import { STORAGE, APP_VERSION } from './config.js';
import { getFile, putFile } from './blobstore.js';
import { CLIP_IDS } from '../media/clips.js';
import { openSheet } from '../ui/sheet.js';

const HISTORY = 'css.history.v1', SOLVED = 'css.solved.v1', PUZZLES = 'css.puzzles.v1';
const REVIEW = 'css.review.v1', DAILY = 'css.daily.v1';
const MARKER = 'chess-shorts-studio';
// te ustawienia zależą od urządzenia i nie są przenoszone
const LOCAL_ONLY = ['boardSize', 'voiceName', 'recMicDevice'];

const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };

const toDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
});

async function collect() {
    const clips = {};
    for (const id of CLIP_IDS) {
        const saved = await getFile('clip:' + id);
        if (saved?.blob) clips[id] = { name: saved.name, data: await toDataUrl(saved.blob) };
    }
    return {
        app: MARKER, version: APP_VERSION, date: new Date().toISOString(),
        history: read(HISTORY, []), solved: read(SOLVED, []), puzzles: read(PUZZLES, []), review: read(REVIEW, {}), daily: read(DAILY, {}),
        settings: read(STORAGE.settings, {}), clips
    };
}

const fileName = (ext) => `chess-shorts-kopia-${new Date().toISOString().slice(0, 10)}.${ext}`;

// historia i zadania się łączą (nic nie znika), ustawienia i dźwięki są nadpisywane tymi z pliku
export async function restore(data, { withSettings = true } = {}) {
    const history = read(HISTORY, []);
    const seen = new Set(history.flatMap(e => [e.id, e.pgn]));
    const added = (Array.isArray(data.history) ? data.history : [])
        .filter(e => e && typeof e.pgn === 'string' && typeof e.date === 'string' && Number.isFinite(e.id) && !seen.has(e.id) && !seen.has(e.pgn));
    localStorage.setItem(HISTORY, JSON.stringify([...history, ...added].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 100)));

    const solved = new Set([...read(SOLVED, []), ...(Array.isArray(data.solved) ? data.solved : [])]);
    localStorage.setItem(SOLVED, JSON.stringify([...solved]));
    // powtórki: nowsze dane na tym urządzeniu mają pierwszeństwo; seria: z późniejszego dnia
    localStorage.setItem(REVIEW, JSON.stringify({ ...(data.review || {}), ...read(REVIEW, {}) }));
    if ((data.daily?.last || '') > (read(DAILY, {}).last || '')) localStorage.setItem(DAILY, JSON.stringify(data.daily));

    const own = read(PUZZLES, []), keys = new Set(own.map(p => JSON.stringify(p)));
    const puzzles = (Array.isArray(data.puzzles) ? data.puzzles : []).filter(p => p && !keys.has(JSON.stringify(p)));
    if (puzzles.length) localStorage.setItem(PUZZLES, JSON.stringify([...own, ...puzzles]));

    if (withSettings) {
        for (const [id, clip] of Object.entries(data.clips || {})) {
            if (!CLIP_IDS.includes(id) || !String(clip?.data).startsWith('data:')) continue;
            await putFile('clip:' + id, { blob: await (await fetch(clip.data)).blob(), name: String(clip.name || id) });
        }
        const next = read(STORAGE.settings, {});
        for (const [key, value] of Object.entries(data.settings || {})) {
            const current = settings.get(key);
            if (current !== undefined && typeof current === typeof value && !LOCAL_ONLY.includes(key)) next[key] = value;
        }
        localStorage.setItem(STORAGE.settings, JSON.stringify(next));
    }
    return { games: added.length, puzzles: puzzles.length };
}

function confirmSheet(data) {
    const count = (v) => (Array.isArray(v) ? v.length : 0);
    let withSettings = true;
    const box = el('input', { type: 'checkbox', checked: true, onchange: () => { withSettings = box.checked; } });
    openSheet({ title: 'Wczytaj kopię', content: [el('div', { class: 'group' },
        el('div', { class: 'info' }, t('Kopia z {d}: partie {g}, własne zadania {p}, rozwiązane {s}.', { d: String(data.date || '').slice(0, 10), g: count(data.history), p: count(data.puzzles), s: count(data.solved) })),
        el('label', { class: 'set-row inline' }, el('span', {}, 'Wczytaj też ustawienia i własne dźwięki'), el('span', { class: 'switch' }, box, el('i'))),
        el('div', { class: 'info' }, 'Partie i zadania zostaną dodane do obecnych. Nic nie zniknie.'),
        el('button', { class: 'btn block primary', onclick: async () => {
            try {
                const r = await restore(data, { withSettings });
                toast('Wczytano: nowych partii {g}, zadań {p}', { vars: { g: r.games, p: r.puzzles } });
                setTimeout(() => location.reload(), 1200);
            } catch (e) {
                console.warn(e);
                toast('Nie udało się wczytać kopii (brak miejsca?)', { error: true });
            }
        } }, 'Wczytaj'))] });
}

function pickFile() {
    const input = el('input', { type: 'file', accept: '.json,.txt,application/json,text/plain', onchange: async () => {
        const f = input.files[0]; if (!f) return;
        let data = null;
        try { data = JSON.parse(await f.text()); } catch { /* komunikat niżej */ }
        if (data?.app !== MARKER) { toast('To nie jest kopia z tej aplikacji', { error: true }); return; }
        confirmSheet(data);
    } });
    input.click();
}

export function initBackup() {
    bus.on('action:backup-save', async () => {
        downloadBlob(new Blob([JSON.stringify(await collect())], { type: 'application/json' }), fileName('json'));
        toast('Zapisano kopię w pobranych plikach');
    });
    // udostępnianie (Dysk, e-mail, Bluetooth): przeglądarki pozwalają tu na plik .txt, nie .json
    bus.on('action:backup-share', async () => {
        const file = new File([JSON.stringify(await collect())], fileName('txt'), { type: 'text/plain' });
        if (!navigator.canShare?.({ files: [file] })) { toast('To urządzenie nie obsługuje wysyłania. Użyj „Zapisz kopię”'); return; }
        try { await navigator.share({ files: [file] }); }
        catch (e) { if (e.name !== 'AbortError') toast('Nie udało się wysłać. Użyj „Zapisz kopię”', { error: true }); }
    });
    bus.on('action:backup-load', pickFile);
}
