// Ustawienia: jeden schemat jest źródłem prawdy dla wartości domyślnych, zapisu i panelu ustawień.
import { SOUND_SET_OPTIONS, FILE_SET_OPTIONS } from '../media/soundsets.js';
import { AMBIENCE_OPTIONS } from '../media/ambience.js';
import { SYNTH_TRACKS } from '../media/synthmusic.js';
import { STORAGE, LEVELS, PIECE_SETS, BOARD_THEMES, MUSIC_LIBRARY, PIPER_OPTIONS } from './config.js';
import { TIME_CONTROLS } from '../app/clock.js';
import { ARROW_STYLES } from '../ui/arrows.js';

const opts = (pairs) => pairs.map(([value, label]) => ({ value, label }));

// type: toggle | select | range | color | text | textarea | action | info
// options może być funkcją (odświeżaną przy otwarciu panelu), np. lista głosów.
export const SCHEMA = [
    { id: 'game', title: 'Gra', groups: [
        { title: 'Odtwarzanie', items: [
            { key: 'speed', type: 'range', label: 'Szybkość', min: 0.25, max: 5, step: 0.05, default: 1, format: v => `${(+v).toFixed(2)}×` },
            { key: 'progressBar', type: 'toggle', label: 'Pasek postępu partii', default: true }
        ]},
        { title: 'Ekran', items: [
            { key: 'keepAwake', type: 'toggle', label: 'Nie wygaszaj ekranu podczas gry', default: true }
        ]},
        { title: 'Zegar (gra z kolegą i komputerem)', items: [
            { key: 'timeControl', type: 'select', label: 'Czas na partię', default: 'none', options: opts(TIME_CONTROLS) }
        ]},
        { title: 'Gra z komputerem', items: [
            { key: 'aiLevel', type: 'select', label: 'Poziom', default: 3, number: true, options: LEVELS.map(l => ({ value: l.value, label: l.label })) },
            { key: 'aiColor', type: 'select', label: 'Grasz jako', default: 'w', options: opts([['w', 'Białe'], ['b', 'Czarne']]) }
        ]},
        { title: 'Panel pod planszą', items: [
            { key: 'infoPanel', type: 'toggle', label: 'Pokaż panel z informacjami o partii', default: false },
            { key: 'infoEval', type: 'toggle', label: 'Ocena silnika i najlepsza linia', default: true, showIf: s => s.infoPanel },
            { key: 'infoComments', type: 'toggle', label: 'Komentarze i symbole ruchów', default: true, showIf: s => s.infoPanel }
        ]}
    ]},
    { id: 'look', title: 'Wygląd', groups: [
        { title: 'Plansza', items: [
            { key: 'boardSize', type: 'range', label: 'Maks. rozmiar planszy', min: 300, max: 640, step: 10, default: 480, format: v => `${v}px` },
            { type: 'boardpreview' },
            { key: 'boardTheme', type: 'swatches', kind: 'board', label: 'Plansze', default: 'wood', options: Object.entries(BOARD_THEMES).map(([value, t]) => ({ value, label: t.label })) },
            { key: 'pieceSet', type: 'swatches', kind: 'pieces', label: 'Figury', default: 'cburnett', options: opts(PIECE_SETS) },
            { key: 'orientation', type: 'select', label: 'Orientacja', default: 'white', options: opts([['white', 'Białe na dole'], ['black', 'Czarne na dole']]) },
            { key: 'showCoords', type: 'toggle', label: 'Współrzędne', default: true },
            { key: 'showEval', type: 'toggle', label: 'Pasek oceny', default: true }
        ]},
    ]},
    { id: 'fx', title: 'Efekty', groups: [
        { title: 'Podgląd', items: [
            { type: 'fxdemo' }
        ]},
        { title: 'Ruch figur', items: [
            { key: 'moveAnim', type: 'select', label: 'Animacja ruchu', default: 'smooth', options: opts([['smooth', 'Płynna'], ['hop', 'Skok łukiem'], ['spring', 'Sprężysta'], ['spin', 'Obrót'], ['slam', 'Uderzenie z góry'], ['arc', 'Wysoki łuk'], ['wobble', 'Kołysanie'], ['flip', 'Przewrót 3D'], ['jelly', 'Galaretka'], ['teleport', 'Teleport'], ['instant', 'Bez animacji']]) },
            { key: 'trail', type: 'toggle', label: 'Smuga za figurą', default: false },
            { key: 'pieceGlow', type: 'toggle', label: 'Poświata ruszonej figury', default: false },
            { key: 'landFx', type: 'select', label: 'Po postawieniu figury', default: 'none', options: opts([['none', 'Brak'], ['ripple', 'Fala'], ['sparks', 'Iskry'], ['dust', 'Kurz'], ['twinkle', 'Błyski'], ['stars', 'Gwiazdki'], ['hearts', 'Serca'], ['bubbles', 'Bąbelki'], ['petals', 'Płatki'], ['notes', 'Nutki'], ['leaves', 'Liście'], ['frost', 'Śnieżynki'], ['magic', 'Magiczny pył']]) }
        ]},
        { title: 'Oceny ruchów', items: [
            { key: 'moveBadges', type: 'toggle', label: 'Znaczki przy figurach (!!, ?, …)', default: true },
            { key: 'badgeStyle', type: 'select', label: 'Wygląd znaczka', default: 'circle', showIf: s => s.moveBadges, options: opts([['circle', 'Kółko'], ['square', 'Kwadrat'], ['bubble', 'Dymek'], ['diamond', 'Romb'], ['star', 'Gwiazda'], ['ring', 'Obwódka figury'], ['stamp', 'Duża pieczęć'], ['ribbon', 'Napis na planszy']]) },
            { key: 'annotationFx', type: 'toggle', label: 'Efekty dla ocen ruchów', default: true }
        ]},
        { title: 'Bicie', items: [
            { key: 'captureFx', type: 'select', label: 'Efekt bicia', default: 'shards', options: opts([['none', 'Brak'], ['shards', 'Odłamki'], ['flash', 'Błysk'], ['ring', 'Fala uderzeniowa'], ['smoke', 'Dym'], ['explosion', 'Eksplozja'], ['flyaway', 'Zbita figura odlatuje'], ['lightning', 'Piorun'], ['stars', 'Gwiazdki'], ['hearts', 'Serca'], ['splash', 'Plusk'], ['coins', 'Monety'], ['fire', 'Ogień'], ['ice', 'Lód'], ['vortex', 'Wir'], ['paint', 'Rozprysk farby'], ['skull', 'Czaszki'], ['pixels', 'Piksele']]) },
            { key: 'shake', type: 'toggle', label: 'Drżenie planszy przy biciu', default: true }
        ]},
        { title: 'Szach i mat', items: [
            { key: 'banners', type: 'toggle', label: 'Duży napis SZACH / MAT', default: true },
            { key: 'vignette', type: 'toggle', label: 'Czerwona poświata przy szachu', default: true },
            { key: 'checkFx', type: 'select', label: 'Efekt przy szachu', default: 'alarm', options: opts([['none', 'Brak'], ['alarm', 'Czerwone kręgi'], ['zap', 'Piorun'], ['zoom', 'Przybliżenie planszy'], ['exclaim', 'Wykrzykniki'], ['spotlight', 'Reflektor'], ['quake', 'Trzęsienie ziemi']]) },
            { key: 'mateFx', type: 'select', label: 'Efekt przy macie', default: 'confetti', options: opts([['none', 'Brak'], ['confetti', 'Konfetti'], ['fireworks', 'Fajerwerki'], ['starfall', 'Deszcz gwiazd'], ['lovefall', 'Serca'], ['balloons', 'Balony'], ['coinfall', 'Deszcz monet'], ['storm', 'Burza z piorunami'], ['crowns', 'Deszcz koron'], ['rainbow', 'Tęczowe kręgi'], ['sparklers', 'Zimne ognie'], ['snowfall', 'Śnieżyca']]) },
            { key: 'kingFx', type: 'select', label: 'Zamatowany król', default: 'fall', options: opts([['none', 'Bez efektu'], ['fall', 'Przewraca się'], ['shatter', 'Rozpada się na kawałki'], ['launch', 'Wylatuje z planszy'], ['vortex', 'Znika w wirze'], ['sink', 'Zapada się'], ['ghost', 'Duch ulatuje'], ['burn', 'Płonie'], ['freeze', 'Zamarza'], ['crown', 'Traci koronę']]) }
        ]},
        { title: 'Tło nad planszą', items: [
            { key: 'ambientFx', type: 'select', label: 'Efekt w tle', default: 'none', options: opts([['none', 'Brak'], ['snow', 'Śnieg'], ['rain', 'Deszcz'], ['petals', 'Płatki'], ['bubbles', 'Bąbelki'], ['fireflies', 'Świetliki'], ['twinkle', 'Błyski'], ['leaves', 'Jesienne liście'], ['hearts', 'Serca'], ['notes', 'Nutki'], ['embers', 'Iskry z ogniska'], ['stars', 'Spadające gwiazdy']]) }
        ]},
        { title: 'Wskazówki', items: [
            { key: 'showLastMove', type: 'toggle', label: 'Podświetl ostatni ruch', default: true },
            { key: 'highlightStyle', type: 'select', label: 'Styl podświetlenia', default: 'fill', showIf: s => s.showLastMove, options: opts([['fill', 'Wypełnienie z ramką'], ['frame', 'Sama ramka'], ['glow', 'Pulsująca poświata'], ['circle', 'Koło'], ['ring', 'Pierścień'], ['dot', 'Kropka'], ['corners', 'Narożniki'], ['rounded', 'Zaokrąglony kwadrat'], ['diamond', 'Romb'], ['hexagon', 'Sześciokąt'], ['star', 'Gwiazda'], ['radial', 'Miękkie światło'], ['stripes', 'Paski']]) },
            { key: 'highlightColor', type: 'accent', label: 'Kolor podświetlenia', default: '#3ddc97' },
            { key: 'showArrow', type: 'toggle', label: 'Strzałka ostatniego ruchu', default: true },
            { key: 'arrowColor', type: 'accent', label: 'Kolor strzałki', default: '#ff9100', showIf: s => s.showArrow },
            { key: 'arrowStyle', type: 'select', label: 'Styl strzałki', default: 'classic', showIf: s => s.showArrow, options: opts(ARROW_STYLES) },
            { key: 'showLegal', type: 'toggle', label: 'Pokaż legalne ruchy', default: true }
        ]}
    ]},
    { id: 'sound', title: 'Dźwięk', groups: [
        { title: 'Dźwięki ruchów', items: [
            { key: 'soundTheme', type: 'select', label: 'Zestaw', default: 'classic', options: opts([['classic', 'Klasyczny'], ['piano', 'Pianino'], ['asmr', 'ASMR (drewno)'], ['scifi', 'Sci-Fi'], ['bubbles', 'Bąbelki'], ...SOUND_SET_OPTIONS, ...FILE_SET_OPTIONS]) },
            { key: 'soundVolume', type: 'range', label: 'Głośność', min: 0, max: 1, step: 0.01, default: 0.8, format: v => `${Math.round(v * 100)}%` },
            { type: 'action', id: 'listen-sfx', label: '▶ Posłuchaj' }
        ]},
        { title: 'Dźwięki gry (tylko zestaw klasyczny)', showIf: s => s.soundTheme === 'classic', items: [
            { type: 'clip', key: 'sfxVolMove', fileId: 'sfx-move', label: 'Ruch', min: 0, max: 1, step: 0.01, default: 1, format: v => `${Math.round(v * 100)}%` },
            { type: 'clip', key: 'sfxVolCapture', fileId: 'sfx-capture', label: 'Bicie', min: 0, max: 1, step: 0.01, default: 1, format: v => `${Math.round(v * 100)}%` },
            { type: 'clip', key: 'sfxVolCheck', fileId: 'sfx-check', label: 'Szach', min: 0, max: 1, step: 0.01, default: 1, format: v => `${Math.round(v * 100)}%` },
            { type: 'clip', key: 'sfxVolMate', fileId: 'sfx-mate', label: 'Mat', min: 0, max: 1, step: 0.01, default: 1, format: v => `${Math.round(v * 100)}%` }
        ]},
        { title: 'Atmosfera', items: [
            { key: 'ambientTheme', type: 'select', label: 'Tło', default: 'none', options: opts([['none', 'Brak'], ...AMBIENCE_OPTIONS]) },
            { key: 'ambientVolume', type: 'range', label: 'Głośność', min: 0, max: 1, step: 0.01, default: 0.5, format: v => `${Math.round(v * 100)}%` },
            { type: 'action', id: 'listen-ambient', label: '▶ Posłuchaj' }
        ]},
        { title: 'Muzyka w tle', items: [
            { key: 'musicEnabled', type: 'toggle', label: 'Włącz muzykę', default: false },
            { key: 'musicTrack', type: 'select', label: 'Utwór', default: 'none',
              options: () => [{ value: 'none', label: '— wybierz —' }, ...MUSIC_LIBRARY.map(m => ({ value: m.file, label: m.label })), ...SYNTH_TRACKS.map(m => ({ value: m.id, label: m.label })), { value: 'custom', label: 'Własny plik' }] },
            { type: 'action', id: 'pick-music', label: '🎵 Wybierz własny plik' },
            { key: 'musicVolume', type: 'range', label: 'Głośność', min: 0, max: 1, step: 0.01, default: 0.5, format: v => `${Math.round(v * 100)}%` },
            { type: 'action', id: 'listen-music', label: '▶ Posłuchaj' }
        ]}
    ]},
    { id: 'voice', title: 'Lektor', groups: [
        { title: 'Lektor i napisy', items: [
            { key: 'voiceEnabled', type: 'toggle', label: 'Czytaj tekst na głos', default: false },
            { key: 'subtitlesEnabled', type: 'toggle', label: 'Pokaż napisy', default: false },
            { key: 'voiceText', type: 'textarea', label: 'Tekst lektora', placeholder: 'Wklej tutaj tekst, który ma być czytany po naciśnięciu Play…', default: '' },
            { key: 'narrateComments', type: 'toggle', label: 'Czytaj historię partii i komentarze', default: true }
        ]},
        { title: 'Głos', items: [
            { key: 'voiceEngine', type: 'select', label: 'Silnik głosu', default: 'browser', options: [{ value: 'browser', label: 'Głosy systemu (naturalne, nie nagrywają się z karty)' }, { value: 'piper', label: 'Neuralny Piper (naturalny, nagrywa się, pobiera ok. 60 MB)' }, { value: 'espeak', label: 'Wbudowany eSpeak (robotyczny, nagrywa się)' }] },
            { key: 'voicePiper', type: 'select', label: 'Głos Piper', default: 'pl_PL-gosia-medium', options: PIPER_OPTIONS, showIf: s => s.voiceEngine === 'piper' },
            { key: 'voiceEspeakLang', type: 'select', label: 'Język eSpeak', default: 'pl', options: [{ value: 'pl', label: 'Polski' }, { value: 'en/en-us', label: 'English (US)' }], showIf: s => s.voiceEngine === 'espeak' },
            { key: 'voiceName', type: 'select', label: 'Głos', default: '', options: () => [], showIf: s => s.voiceEngine === 'browser' },
            { key: 'voiceRate', type: 'range', label: 'Tempo mowy', min: 0.5, max: 2, step: 0.1, default: 1, format: v => `${(+v).toFixed(1)}×` },
            { key: 'voiceVolume', type: 'range', label: 'Głośność', min: 0, max: 1, step: 0.05, default: 1, format: v => `${Math.round(v * 100)}%` },
            { type: 'action', id: 'listen-voice', label: '▶ Posłuchaj' },
            { key: 'wpm', type: 'range', label: 'Kalibracja (słów/min)', min: 100, max: 250, step: 1, default: 150, format: v => `${v}` }
        ]},
        { title: 'Wstawka audio (np. nagrany głos)', items: [
            { key: 'voiceClipEnabled', type: 'toggle', label: 'Odtwarzaj wstawkę audio', default: false },
            { type: 'clip', key: 'voiceClipVolume', fileId: 'voice-clip', label: 'Plik wstawki', min: 0, max: 1, step: 0.01, default: 1, format: v => `${Math.round(v * 100)}%` },
            { key: 'voiceClipMode', type: 'select', label: 'Kiedy', default: 'with', options: [{ value: 'with', label: 'Razem z lektorem' }, { value: 'before', label: 'Przed lektorem (lektor po niej)' }] },
            { type: 'action', id: 'listen-clip', label: '▶ Posłuchaj' }
        ]},
        { title: 'Synchronizacja', items: [
            { type: 'info', id: 'voice-times' },
            { type: 'action', id: 'sync-speed', label: '⚡ Dopasuj szybkość partii do tekstu' }
        ]}
    ]},
    { id: 'video', title: 'Wideo', groups: [
        { title: 'Nagrywanie', items: [
            { key: 'captionStyle', type: 'select', label: 'Styl napisów', default: 'accent', options: opts([['accent', 'Kolor'], ['bold', 'Żółte'], ['box', 'W ramce'], ['neon', 'Neon']]) },
            { type: 'captionpreview' },
            { type: 'action', id: 'start-recording', label: '🔴 Nagraj wideo (Shorts)', variant: 'danger' },
            { key: 'recDelay', type: 'select', label: 'Opóźnienie startu', default: 5, number: true, options: opts([[3, '3 s'], [5, '5 s'], [10, '10 s']]) },
            { key: 'recQuality', type: 'select', label: 'Jakość', default: 'standard', options: opts([['standard', 'Standard (5 Mb/s)'], ['high', 'Wysoka (8 Mb/s)'], ['veryhigh', 'Bardzo wysoka (16 Mb/s)'], ['ultra', 'Ultra (25 Mb/s)']]) },
            { key: 'recAutoRestart', type: 'toggle', label: 'Cofnij partię na początek przed nagraniem', default: true },
            { key: 'recIndicator', type: 'toggle', label: 'Czerwona kropka nagrywania', default: false },
            { key: 'recPreventEcho', type: 'toggle', label: 'Tylko mikrofon, bez dźwięku karty (unika echa)', default: false },
            { key: 'recSource', type: 'select', label: 'Źródło nagrania', default: 'tab', options: opts([['tab', 'Tylko ta karta'], ['screen', 'Cały ekran (nagra też głos lektora)']]) },
            { key: 'recMic', type: 'toggle', label: 'Nagrywaj mikrofon / wejście audio', default: false },
            { key: 'recMicDevice', type: 'select', label: 'Wejście audio', default: '', options: () => [], showIf: s => s.recMic },
            { type: 'action', id: 'detect-inputs', label: '🎧 Wykryj wejścia audio', showIf: s => s.recMic },
            { type: 'info', id: 'rec-audio-help' }
        ]}
    ]},
    { id: 'cinematic', title: 'Intro/Outro', groups: [
        { title: 'Intro', items: [
            { key: 'introEnabled', type: 'toggle', label: 'Włącz intro', default: false },
            { key: 'introMode', type: 'select', label: 'Tryb', default: 'portraits', options: opts([['portraits', 'Dwa portrety'], ['single', 'Jeden plakat']]) },
            { key: 'introText', type: 'text', label: 'Napis', placeholder: 'np. Pojedynek mistrzów', default: '' },
            { type: 'gallery', key: 'introBlackImg', slot: 'black', label: 'Portret czarnych', default: 'none', showIf: s => s.introMode === 'portraits' },
            { type: 'gallery', key: 'introWhiteImg', slot: 'white', label: 'Portret białych', default: 'none', showIf: s => s.introMode === 'portraits' },
            { type: 'gallery', key: 'introSingleImg', slot: 'single', label: 'Plakat', default: 'none', showIf: s => s.introMode === 'single' },
            { type: 'cinepreview', which: 'intro' },
            { type: 'action', id: 'preview-intro', label: '👁 Podgląd intro' }
        ]},
        { title: 'Outro', items: [
            { key: 'outroEnabled', type: 'toggle', label: 'Włącz outro', default: false },
            { key: 'outroText', type: 'text', label: 'Napis', placeholder: 'np. Zostaw like i subskrybuj!', default: '' },
            { type: 'gallery', key: 'outroImg', slot: 'outro', label: 'Obraz outro', default: 'none' },
            { type: 'cinepreview', which: 'outro' },
            { type: 'action', id: 'preview-outro', label: '👁 Podgląd outro' }
        ]}
    ]},
    { id: 'app', title: 'Aplikacja', groups: [
        { title: 'Język', items: [
            { key: 'language', type: 'select', label: 'Język', default: 'en', options: [{ value: 'en', label: 'English' }, { value: 'pl', label: 'Polski' }] }
        ]},
        { title: 'Motyw', items: [
            { key: 'theme', type: 'select', label: 'Tryb', default: 'dark', options: opts([['dark', 'Ciemny'], ['light', 'Jasny'], ['auto', 'Systemowy']]) },
            { key: 'accentColor', type: 'accent', label: 'Kolor aplikacji', default: '#3ddc97' },
        ]},
        { title: 'Wersja', items: [
            { type: 'action', id: 'update-app', label: '⟳ Sprawdź aktualizację' },
            { type: 'info', id: 'version-info' }
        ]},
        { title: 'Kopia i przenoszenie danych', items: [
            { type: 'action', id: 'backup-save', label: '💾 Zapisz kopię' },
            { type: 'action', id: 'backup-share', label: '📤 Wyślij kopię' },
            { type: 'action', id: 'backup-load', label: '📂 Wczytaj kopię' },
            { type: 'info', id: 'backup-help' }
        ]},
        { title: 'Autorzy', items: [
            { type: 'info', id: 'credits-info' }
        ]},
        { title: 'Instalacja', items: [
            { type: 'info', id: 'install-info' },
            { type: 'action', id: 'install-app', label: '⬇ Zainstaluj aplikację' }
        ]},
        { title: 'Dane', items: [
            { type: 'action', id: 'reset-settings', label: 'Przywróć ustawienia domyślne', variant: 'danger' }
        ]}
    ]}
];

// Płaska lista pozycji z kluczem + wartości domyślne
const keyed = SCHEMA.flatMap(t => t.groups.flatMap(g => g.items)).filter(i => i.key);
export const DEFAULTS = Object.fromEntries(keyed.map(i => [i.key, i.default]));
const META = Object.fromEntries(keyed.map(i => [i.key, i]));

let values = { ...DEFAULTS };
try {
    const saved = JSON.parse(localStorage.getItem(STORAGE.settings) || '{}');
    for (const k of Object.keys(DEFAULTS)) if (k in saved && typeof saved[k] === typeof DEFAULTS[k]) values[k] = saved[k];
} catch { /* uszkodzony zapis: zostają domyślne */ }

const listeners = new Map();   // key -> Set<fn>
const anyListeners = new Set();

function persist() {
    try { localStorage.setItem(STORAGE.settings, JSON.stringify(values)); } catch { /* brak miejsca / tryb prywatny */ }
}

export const settings = {
    get: (key) => values[key],
    all: () => ({ ...values }),
    meta: (key) => META[key],

    set(key, value) {
        if (!(key in DEFAULTS)) return;
        if (META[key]?.number) value = Number(value);
        if (values[key] === value) return;
        values[key] = value;
        persist();
        listeners.get(key)?.forEach(fn => fn(value, key));
        anyListeners.forEach(fn => fn(key, value));
    },

    // Subskrypcja zmiany jednego lub wielu kluczy; run=true wywołuje od razu z bieżącą wartością
    on(keys, fn, { run = false } = {}) {
        for (const k of [].concat(keys)) {
            if (!listeners.has(k)) listeners.set(k, new Set());
            listeners.get(k).add(fn);
            if (run) fn(values[k], k);
        }
    },
    onAny(fn) { anyListeners.add(fn); },

    reset() {
        const old = values;
        values = { ...DEFAULTS };
        persist();
        for (const k of Object.keys(DEFAULTS)) if (old[k] !== values[k]) {
            listeners.get(k)?.forEach(fn => fn(values[k], k));
            anyListeners.forEach(fn => fn(k, values[k]));
        }
    }
};
