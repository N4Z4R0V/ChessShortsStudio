# Chess Shorts Studio

Przeglądarkowa aplikacja do **odtwarzania partii szachowych jako pionowe wideo** (YouTube Shorts / Reels / TikTok), z nagrywaniem, muzyką, lektorem, intro/outro oraz grą z komputerem. Bez budowania, bez serwera, bez Node.js: czysty JavaScript (moduły ES).

## Funkcje

- **Analiza**: wczytaj PGN (plik lub wklejony tekst), odtwarzaj z regulowaną szybkością, przeskakuj po liście ruchów, oceniaj ruchy (`!!`, `!`, `?` … przez przytrzymanie), nazwa debiutu (baza Lichess, offline).
- **Z kolegą** i **z komputerem** (Stockfish 18 WASM, 4 poziomy, wybór koloru), cofanie ruchów, okno promocji.
- **Edytor pozycji** z FEN i grą od ustawionej pozycji.
- **Pasek oceny** silnika, zbite bierki, przewaga materialna, podświetlenia, strzałka, SZACH/MAT.
- **Dźwięk**: klasyczny, pianino, ASMR, sci-fi, bąbelki; atmosfera (drone, deszcz, wiatr, winyl); muzyka w tle (biblioteka lub własny plik).
- **Lektor** z napisami i kalibracją szybkości partii do długości tekstu. Dwa silniki: głosy systemu (Web Speech, naturalne, ale nie nagrywają się z karty) oraz wbudowany eSpeak (offline, robotyczny, dźwięk idzie przez Web Audio, więc trafia do nagrania).
- **Nagrywanie** karty do MP4/WebM (odliczanie, jakość do 25 Mb/s, mikrofon opcjonalnie), **intro i outro**.
- **PWA**: instalacja na telefonie i komputerze, działa offline.
- Motyw ciemny, jasny i systemowy, 10 motywów planszy, 12 zestawów figur.

## Uruchomienie lokalnie

Moduły ES nie działają z `file://`. Uruchom `start.bat` (PowerShell, bez instalacji) i otwórz `http://localhost:8080`.

## Struktura

```
js/core    ustawienia (jeden schemat → panel i zapis), szyna zdarzeń, narzędzia
js/chess   model partii (timeline), klient Stockfisha (UCI), nazwy debiutów
js/app     sesja (tryby, ruchy, komputer, zapis), odtwarzacz
js/ui      plansza, scena, arkusze (ustawienia, partia), edytor
js/media   dźwięk, lektor, nagrywanie, intro/outro
```

Ustawienia dodajesz w jednym miejscu: `js/core/settings.js` (schemat). Panel ustawień generuje się z niego sam.

## Licencje

Kod: MIT. Stockfish: GPLv3 (`lib/stockfish/Copying.txt`). Dane debiutów: Lichess, CC0. Figury: zestawy z projektu Lichess (patrz `assets/pieces`). eSpeak/meSpeak (`lib/mespeak`): GPLv3.
