// Tłumaczenia: kluczem jest tekst polski (język dodatkowy), domyślnie wyświetlany jest angielski.
// Brak wpisu w słowniku = tekst bez zmian. Zmiana języka przeładowuje stronę.
let saved = 'en';
try { saved = JSON.parse(localStorage.getItem('css.settings.v1') || '{}').language || 'en'; } catch { /* domyślnie en */ }
export const lang = saved === 'pl' ? 'pl' : 'en';
document.documentElement.lang = lang;

const EN = {
    // tryby, sterowanie
    'Analiza': 'Analysis', 'Kolega': 'Friend', 'Komputer': 'Computer', 'Edytor': 'Editor', 'Tryb': 'Mode',
    'Partia: wczytaj, zapisz': 'Game: load, save', 'Ustawienia': 'Settings', 'Zamknij': 'Close',
    'Na początek': 'To start', 'Cofnij': 'Back', 'Odtwarzaj / pauza': 'Play / pause', 'Dalej': 'Next', 'Na koniec': 'To end',
    'Obróć planszę': 'Flip board', 'Lista ruchów': 'Move list', 'Szachownica': 'Chessboard', 'Cofnij ruch': 'Undo move',
    // scena
    'Ty': 'You', 'Białe': 'White', 'Czarne': 'Black', 'Komputer · poz. {n}': 'Computer · lvl {n}',
    'Gra z komputerem · poziom {n}': 'Play vs computer · level {n}', 'Gra z kolegą': 'Play with a friend', 'Analiza partii': 'Game analysis',
    'Wczytaj partię (ikona ☰ u góry) albo zagraj z komputerem.': 'Load a game (☰ icon at the top) or play the computer.',
    'Wykonaj pierwszy ruch.': 'Make the first move.', 'Dotknij: przejdź · przytrzymaj: ocena ruchu': 'Tap: jump · hold: rate move',
    'SZACH': 'CHECK', 'MAT': 'MATE', 'Mat': 'Mate', 'Pat': 'Stalemate', 'Brak materiału': 'Insufficient material', 'Powtórzenie': 'Repetition', 'Remis': 'Draw',
    // arkusze
    'Partia': 'Game', 'Wczytaj': 'Load', '📂 Otwórz plik PGN': '📂 Open PGN file', 'Wklej tutaj PGN…': 'Paste PGN here…',
    'Wczytaj wklejony PGN': 'Load pasted PGN', 'FEN, np. rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1': 'FEN, e.g. rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    'Ustaw pozycję z FEN': 'Set position from FEN', 'Zawodnicy': 'Players', 'Zapisz': 'Save', '💾 Pobierz PGN': '💾 Download PGN',
    'Kopiuj PGN': 'Copy PGN', 'Kopiuj FEN bieżącej pozycji': 'Copy FEN of current position', 'Skopiowano PGN': 'PGN copied', 'Skopiowano FEN': 'FEN copied',
    'Schowek niedostępny w tej przeglądarce': 'Clipboard unavailable in this browser',
    'Grasz jako': 'Play as', '♔ Białe': '♔ White', '♚ Czarne': '♚ Black', '🎲 Losowo': '🎲 Random', 'Poziom komputera': 'Computer level',
    'Dwóch graczy na jednym urządzeniu. Ruchy białych i czarnych wykonujecie na zmianę.': 'Two players on one device. You take turns playing White and Black.',
    'Rozpocznij grę': 'Start game', 'Gra z komputerem': 'Play vs computer',
    // edytor
    'Ruch: białe': 'White to move', 'Ruch: czarne': 'Black to move', 'Pozycja startowa': 'Starting position', 'Wyczyść': 'Clear',
    'Zastosuj FEN': 'Apply FEN', 'Graj z kolegą': 'Play with a friend', 'Graj z komputerem': 'Play vs computer',
    'Pozycja niepoprawna: {e}': 'Invalid position: {e}', 'Nieprawidłowy FEN': 'Invalid FEN',
    // komunikaty
    'Nie udało się odczytać PGN': 'Could not read PGN', 'Wczytano partię: {n} półruchów': 'Game loaded: {n} plies',
    'Silnik niedostępny – gram losowo': 'Engine unavailable – playing randomly',
    'Zainstalowano aplikację': 'App installed', 'Aplikacja działa jako zainstalowana.': 'The app is running as installed.',
    'Możesz zainstalować aplikację na tym urządzeniu.': 'You can install the app on this device.',
    'Instalacja: w Chrome/Edge użyj menu przeglądarki → „Zainstaluj aplikację”; w Safari (iOS) „Udostępnij” → „Do ekranu początkowego”.': 'Install: in Chrome/Edge use the browser menu → “Install app”; in Safari (iOS) “Share” → “Add to Home Screen”.',
    'Użyj menu przeglądarki, aby zainstalować aplikację': 'Use the browser menu to install the app',
    'Przywrócić wszystkie ustawienia domyślne?': 'Reset all settings to defaults?', 'Przywrócono ustawienia': 'Settings reset',
    'Moduł dźwięku/nagrywania nie załadował się': 'The sound/recording module failed to load',
    'Nie można odtworzyć muzyki': 'Cannot play the music', 'Muzyka: {n}': 'Music: {n}', 'Obraz wczytany': 'Image loaded',
    'Ta przeglądarka nie obsługuje nagrywania ekranu': 'This browser does not support screen recording', 'Najpierw wczytaj partię (PGN)': 'Load a game (PGN) first',
    'Nagrywam bez dźwięku': 'Recording without sound', 'Anulowano wybór ekranu': 'Screen selection cancelled', 'Nie udało się rozpocząć nagrywania': 'Could not start recording',
    'Nagrywanie rozpocznie się za chwilę · Esc anuluje': 'Recording will start shortly · Esc cancels', 'Anulowano nagrywanie': 'Recording cancelled',
    'Zapisano nagranie': 'Recording saved', 'Nagranie jest puste': 'The recording is empty',
    'Ocena i komentarze': 'Evaluation and comments', 'Panel pod planszą': 'Panel under the board', 'Pokaż panel z informacjami o partii': 'Show the game info panel', 'Ocena silnika i najlepsza linia': 'Engine evaluation and best line', 'Komentarze i symbole ruchów': 'Move comments and symbols',
    'Styl strzałki': 'Arrow style', 'Klasyczna': 'Classic', 'Cienka': 'Thin', 'Gruba': 'Thick', 'Klin': 'Wedge', 'Z obwódką': 'Outlined', 'Neon': 'Neon', 'Przerywana': 'Dashed', 'Kropkowana': 'Dotted', 'Płynące kreski': 'Flowing dashes', 'Grot za grotem': 'Chevrons', 'Łuk': 'Arc', 'Kątowa dla skoczka': 'L-shaped for knights', 'Rysowana': 'Drawn in', 'Kółka': 'Beads', 'Koło': 'Circle', 'Pierścień': 'Ring', 'Kropka': 'Dot', 'Narożniki': 'Corners', 'Zaokrąglony kwadrat': 'Rounded square', 'Romb': 'Diamond', 'Sześciokąt': 'Hexagon', 'Gwiazda': 'Star', 'Miękkie światło': 'Soft light', 'Paski': 'Stripes',
    'Bez zegara': 'No clock', '2 min + 1 s': '2 min + 1 s', 'Zegar (gra z kolegą i komputerem)': 'Clock (friend and computer games)', 'Czas na partię': 'Time per game', 'KONIEC CZASU': 'TIME OUT', 'Zatrzymaj lub wznów zegar': 'Pause or resume the clock',
    'Obrót': 'Spin', 'Uderzenie z góry': 'Slam down', 'Błyski': 'Glints', 'Gwiazdki': 'Stars', 'Serca': 'Hearts', 'Płatki': 'Petals', 'Eksplozja': 'Explosion', 'Zbita figura odlatuje': 'Captured piece flies off', 'Piorun': 'Lightning', 'Plusk': 'Splash', 'Monety': 'Coins', 'Deszcz gwiazd': 'Star rain', 'Balony': 'Balloons', 'Deszcz monet': 'Coin rain', 'Burza z piorunami': 'Lightning storm', 'Efekt przy szachu': 'Check effect', 'Czerwone kręgi': 'Red rings', 'Przybliżenie planszy': 'Board zoom', 'Poświata ruszonej figury': 'Glow on the moved piece', 'Tło nad planszą': 'Over the board', 'Efekt w tle': 'Ambient effect', 'Śnieg': 'Snow', 'Deszcz': 'Rain', 'Świetliki': 'Fireflies', 'Ekran': 'Screen', 'Nie wygaszaj ekranu podczas gry': 'Keep the screen on during a game', 'Kolor aplikacji': 'App colour', 'Własny kolor': 'Custom colour', 'Wybierz': 'Choose',
    'Efekty': 'Effects', 'Podgląd efektów': 'Effect preview', '▶ Pokaż efekt': '▶ Show effect', 'Ruch figur': 'Piece movement', 'Animacja ruchu': 'Move animation', 'Płynna': 'Smooth', 'Skok łukiem': 'Arc jump', 'Sprężysta': 'Springy', 'Bez animacji': 'No animation', 'Smuga za figurą': 'Motion trail', 'Po postawieniu figury': 'When a piece lands', 'Fala': 'Ripple', 'Iskry': 'Sparks', 'Kurz': 'Dust', 'Efekt bicia': 'Capture effect', 'Odłamki': 'Shards', 'Błysk': 'Flash', 'Fala uderzeniowa': 'Shockwave', 'Dym': 'Smoke', 'Szach i mat': 'Check and mate', 'Duży napis SZACH / MAT': 'Big CHECK / MATE banner', 'Efekt przy macie': 'Checkmate effect', 'Konfetti': 'Confetti', 'Fajerwerki': 'Fireworks', 'Zamatowany król się przewraca': 'The mated king falls over', 'Wskazówki': 'Hints', 'Styl podświetlenia': 'Highlight style', 'Wypełnienie z ramką': 'Fill with frame', 'Sama ramka': 'Frame only', 'Pulsująca poświata': 'Pulsing glow',
    'Dodaj lub zmień komentarz': 'Add or edit a comment', 'Objaśnienie do tego ruchu…': 'Explain this move…', 'Symbol': 'Symbol', 'Komentarz': 'Comment', 'Zapisz komentarz': 'Save comment', 'Przed pierwszym ruchem': 'Before the first move',
    'znakomity ruch': 'brilliant move', 'dobry ruch': 'good move', 'ciekawy ruch': 'interesting move', 'wątpliwy ruch': 'dubious move', 'błąd': 'mistake', 'poważny błąd': 'blunder', 'niedokładność': 'inaccuracy', 'najlepszy ruch': 'best move', '{v} ({p}); lepsze: {m}': '{v} ({p}); better: {m}', 'Najlepsza linia': 'Best line', 'pozwala na mata': 'allows mate', 'wypuszcza przewagę': 'throws away the advantage',
    'Północ': 'Midnight', 'Mięta': 'Mint', 'Piaskowa': 'Sand', 'Stal': 'Steel', 'Czekolada': 'Chocolate', 'Różana': 'Rose', 'Wiśnia': 'Cherry', 'Oliwkowa': 'Olive', 'Kontrast': 'Contrast', 'Dąb (słoje)': 'Oak (grain)', 'Mahoń (słoje)': 'Mahogany (grain)', 'Bambus (słoje)': 'Bamboo (grain)', 'Marmur': 'Marble', 'Granit': 'Granite', 'Aksamit': 'Velvet',
    'Dzwonki': 'Bells', 'Perkusja': 'Drums', 'Harfa': 'Harp', 'Stukanie': 'Knocking', 'Krople wody': 'Water drops',
    'Burza': 'Thunderstorm', 'Fale morskie': 'Ocean waves', 'Kominek': 'Fireplace', 'Las z ptakami': 'Forest birds', 'Noc ze świerszczami': 'Night crickets', 'Kawiarnia': 'Café', 'Zegar turniejowy': 'Tournament clock', 'Bicie serca': 'Heartbeat',
    'Spokojne pianino': 'Calm piano', 'Klasyczne arpeggia': 'Classical arpeggios', 'Epicka bitwa': 'Epic battle', 'Napięcie': 'Suspense', 'Kosmiczny ambient': 'Space ambient', 'Jazzowy klub': 'Jazz club', 'Elektroniczny rytm': 'Electronic drive',
    'Słynne partie': 'Famous games', '🏆 Pokaż słynne partie': '🏆 Show famous games', 'Szukaj: gracz, rok lub nazwa': 'Search: player, year or name', 'Nie udało się wczytać listy partii': 'Could not load the game list',
    'Pobierz z internetu': 'Download from the web', 'Serwis': 'Site', 'Nazwa gracza lub link do partii z Lichess': 'Player name or Lichess game link', '🌐 Szukaj partii': '🌐 Find games', 'Starsze partie': 'Older games', 'Pobieranie…': 'Downloading…', 'Brak partii do wyświetlenia': 'No games to show', 'Brak połączenia z serwerem': 'Could not reach the server', 'Nie znaleziono takiego gracza lub partii': 'Player or game not found', 'Serwer chwilowo ogranicza zapytania. Spróbuj za minutę': 'The server is rate limiting. Try again in a minute', 'Serwer zwrócił błąd': 'The server returned an error', 'Wpisz nazwę gracza lub wklej link do partii': 'Enter a player name or paste a game link', 'Chess.com nie udostępnia partii po linku. Wpisz nazwę gracza': 'Chess.com does not offer games by link. Enter a player name', 'Niepoprawna nazwa gracza': 'Invalid player name',
    'Dźwięki gry (tylko zestaw klasyczny)': 'Game SFX (classic only)', 'Ruch': 'Move', 'Bicie': 'Capture', 'Szach': 'Check', 'Domyślny (wczytany automatycznie)': 'Auto-loaded', 'Brak pliku': 'No file', 'Plik': 'File', 'Przywróć domyślny': 'Reset to default', 'Wstawka audio (np. nagrany głos)': 'Audio insert (e.g. recorded voice)', 'Odtwarzaj wstawkę audio': 'Play audio insert', 'Plik wstawki': 'Insert file', 'Kiedy': 'When', 'Razem z lektorem': 'Together with narrator', 'Przed lektorem (lektor po niej)': 'Before narrator (narrator follows)', 'Wczytano plik: {n}': 'File loaded: {n}',
    'Neuralny Piper (naturalny, nagrywa się, pobiera ok. 60 MB)': 'Neural Piper (natural, recordable, downloads ~60 MB)', 'Głos Piper': 'Piper voice', 'Polski: Gosia (kobieta)': 'Polish: Gosia (female)', 'Polski: Darkman (mężczyzna)': 'Polish: Darkman (male)', 'Polski: MC Speech (mężczyzna)': 'Polish: MC Speech (male)', 'Pobieranie głosu: {p}% (jednorazowo)': 'Downloading voice: {p}% (one time)',
    'Nagrywam bez dźwięku. W oknie wyboru zaznacz „Udostępnij dźwięk systemu”': 'Recording without sound. In the picker, tick "Share system audio"', 'Tryb „Tylko ta karta” nagrywa dźwięk samej aplikacji: muzykę, ruchy, efekty i lektora eSpeak (bez zaznaczania czegokolwiek w oknie wyboru). Głosy systemowe Windows nie wchodzą do takiego nagrania: użyj lektora eSpeak albo wybierz „Cały ekran” i zaznacz „Udostępnij dźwięk systemu”.': 'The "This tab only" mode records the app\'s own sound: music, moves, effects and the eSpeak narrator (nothing to tick in the picker). Windows system voices are not part of it: use the eSpeak narrator, or choose "Entire screen" and tick "Share system audio".',
    'Nagrywam bez dźwięku (włączone: tylko wejście audio)': 'Recording without sound (only the audio input is on)', 'Nagrywam bez dźwięku. W oknie wyboru zaznacz „Udostępnij dźwięk karty”': 'Recording without sound. In the picker, tick "Share tab audio"',
    'Silnik głosu': 'Voice engine', 'Głosy systemu (naturalne, nie nagrywają się z karty)': 'System voices (natural, not captured by tab recording)', 'Wbudowany eSpeak (robotyczny, nagrywa się)': 'Built-in eSpeak (robotic, recordable)', 'Język eSpeak': 'eSpeak language', 'Nie udało się uruchomić silnika eSpeak': 'Could not start the eSpeak engine',
    'Brak tekstu lektora lub partii': 'No narration text or game', 'Szybkość ustawiona na {s}×': 'Speed set to {s}×', 'Głos domyślny przeglądarki': 'Browser default voice',
    'Tekst: {w} słów ≈ {v}. Partia: {p} półruchów ≈ {g} przy szybkości {s}×.': 'Text: {w} words ≈ {v}. Game: {p} plies ≈ {g} at {s}× speed.',
    'Otwarto z pliku (file://). Uruchom <b>start.bat</b> i wejdź na <b>http://localhost:8080</b>.': 'Opened from a file (file://). Run <b>start.bat</b> and open <b>http://localhost:8080</b>.',
    // ustawienia
    'Gra': 'Game', 'Odtwarzanie': 'Playback', 'Szybkość': 'Speed', 'Pasek postępu partii': 'Game progress bar', 'Poziom': 'Level',
    '1 – Początkujący': '1 – Beginner', '2 – Klubowy': '2 – Club', '3 – Mocny': '3 – Strong', '4 – Mistrz': '4 – Master',
    'Wygląd': 'Appearance', 'Motyw': 'Theme', 'Ciemny': 'Dark', 'Jasny': 'Light', 'Systemowy': 'System', 'Maks. rozmiar planszy': 'Max board size',
    'Plansza': 'Board', 'Kolory': 'Colors', 'Figury': 'Pieces', 'Orientacja': 'Orientation', 'Białe na dole': 'White at bottom', 'Czarne na dole': 'Black at bottom',
    'Współrzędne': 'Coordinates', 'Pasek oceny': 'Evaluation bar', 'Wskazówki i efekty': 'Hints and effects', 'Podświetl ostatni ruch': 'Highlight last move',
    'Kolor podświetlenia': 'Highlight color', 'Strzałka ostatniego ruchu': 'Last-move arrow', 'Kolor strzałki': 'Arrow color', 'Pokaż legalne ruchy': 'Show legal moves',
    'Drżenie planszy przy biciu': 'Shake board on capture', 'Czerwona poświata przy szachu': 'Red glow on check',
    'Drewno': 'Wood', 'Zielona': 'Green', 'Błękitna': 'Blue', 'Zmierzch': 'Dusk', 'Lodowa': 'Icy', 'Gazeta': 'Newspaper', 'Orzech': 'Walnut', 'Fiolet': 'Violet', 'Koral': 'Coral', 'Turniejowa': 'Tournament',
    'Dźwięk': 'Sound', 'Dźwięki ruchów': 'Move sounds', 'Zestaw': 'Kit', 'Klasyczny': 'Classic', 'Pianino': 'Piano', 'ASMR (drewno)': 'ASMR (wood)', 'Bąbelki': 'Bubbles', 'Głośność': 'Volume',
    'Atmosfera': 'Ambience', 'Tło': 'Background', 'Brak': 'None', 'Drone (kosmos)': 'Drone (space)', 'Deszcz': 'Rain', 'Wiatr': 'Wind', 'Winyl (lo-fi)': 'Vinyl (lo-fi)',
    'Muzyka w tle': 'Background music', 'Włącz muzykę': 'Enable music', 'Utwór': 'Track', '— wybierz —': '— choose —', 'Własny plik': 'Custom file', '🎵 Wybierz własny plik': '🎵 Choose your own file',
    'Lektor': 'Voice', 'Lektor i napisy': 'Narration and subtitles', 'Czytaj tekst na głos': 'Read text aloud', 'Pokaż napisy': 'Show subtitles', 'Tekst lektora': 'Narration text',
    'Wklej tutaj tekst, który ma być czytany po naciśnięciu Play…': 'Paste the text to be read when you press Play…', 'Głos': 'Voice', 'Tempo mowy': 'Speech rate',
    'Kalibracja (słów/min)': 'Calibration (words/min)', 'Synchronizacja': 'Synchronization', '⚡ Dopasuj szybkość partii do tekstu': '⚡ Match game speed to text',
    'Wideo': 'Video', 'Nagrywanie': 'Recording', '🔴 Nagraj wideo (Shorts)': '🔴 Record video (Shorts)', 'Opóźnienie startu': 'Start delay', 'Jakość': 'Quality',
    'Wysoka (8 Mb/s)': 'High (8 Mb/s)', 'Bardzo wysoka (16 Mb/s)': 'Very high (16 Mb/s)',
    'Cofnij partię na początek przed nagraniem': 'Rewind the game to the start before recording', 'Czerwona kropka nagrywania': 'Red recording dot',
    'Tylko mikrofon, bez dźwięku karty (unika echa)': 'Microphone only, no tab audio (avoids echo)',
    'Włącz intro': 'Enable intro', 'Dwa portrety': 'Two portraits', 'Jeden plakat': 'Single poster', 'Napis': 'Caption', 'np. Pojedynek mistrzów': 'e.g. Clash of champions',
    'Portret białych': 'White portrait', 'Portret czarnych': 'Black portrait', 'Plakat': 'Poster', '👁 Podgląd intro': '👁 Preview intro',
    'Włącz outro': 'Enable outro', 'np. Zostaw like i subskrybuj!': 'e.g. Like and subscribe!', 'Obraz outro': 'Outro image', '👁 Podgląd outro': '👁 Preview outro',
    'Aplikacja': 'App', 'Instalacja': 'Installation', '⬇ Zainstaluj aplikację': '⬇ Install app', 'Dane': 'Data', 'Przywróć ustawienia domyślne': 'Reset to defaults',
    'Język': 'Language', 'Źródło nagrania': 'Recording source', 'Tylko ta karta': 'This tab only', 'Cały ekran (nagra też głos lektora)': 'Entire screen (also records the narrator)', 'Nagrywaj mikrofon / wejście audio': 'Record microphone / audio input', 'Wejście audio': 'Audio input', '🎧 Wykryj wejścia audio': '🎧 Detect audio inputs', 'Domyślne wejście': 'Default input', 'Nie można użyć wejścia audio': 'Cannot use the audio input', 'Wykryto wejść: {n}': 'Inputs found: {n}', 'Głos lektora odtwarza system Windows, więc nie jest częścią dźwięku karty. Aby go nagrać: wybierz „Cały ekran” i zaznacz „Udostępnij dźwięk systemu”, albo włącz w Windows „Miks stereo” (Dźwięk → Nagrywanie → pokaż wyłączone urządzenia) i wybierz go jako wejście audio, razem z opcją „Tylko mikrofon, bez dźwięku karty”.': 'The narrator voice is played by Windows, so it is not part of the tab audio. To record it: choose “Entire screen” and tick “Share system audio”, or enable “Stereo Mix” in Windows (Sound → Recording → show disabled devices) and select it as the audio input, together with the “Microphone only, no tab audio” option.', 'Runda {r}': 'Round {r}', 'Wersja': 'Version', 'Wersja {v}': 'Version {v}'
};

export function t(s, vars) {
    let r = lang === 'pl' ? s : (EN[s] ?? s);
    if (vars) r = r.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
    return r;
}
