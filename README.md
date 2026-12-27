# Chess Shorts Studio

**Zamień partię szachową w pionowe wideo (YouTube Shorts, Reels, TikTok) bezpośrednio w przeglądarce.**
Wczytaj PGN, dodaj muzykę, lektora i intro/outro, a potem nagraj gotowy film jednym przyciskiem.

> *English: a browser app that turns a chess game into a vertical short video: PGN playback, music, narration (neural TTS), intro/outro, one-click recording, play vs Stockfish. No build step, works offline as a PWA.*

### ▶ [**Otwórz aplikację: n4z4r0v.github.io/ChessShortsStudio**](https://n4z4r0v.github.io/ChessShortsStudio/)

<p align="center">
  <img src="docs/screenshot.png" alt="Chess Shorts Studio: odtwarzanie partii Byrne – Fischer w układzie pionowym" width="380">
</p>

Aplikację można zainstalować (menu przeglądarki → „Zainstaluj”) na telefonie i komputerze. Po pierwszym uruchomieniu działa offline.

## Funkcje

- **Panel pod planszą** (przycisk 💬): ocena silnika w pionkach, najlepsza linia, siła ostatniego ruchu oraz komentarze i symbole (!, ?, !?) z PGN lub dopisane w aplikacji; zapisują się w eksporcie PGN.
- **Wygląd i dźwięk**: 39 plansz (kolory i tekstury: drewno, marmur, kamień, skóra, trawa i inne), 44 zestawy figur ([licencje](assets/pieces/LICENSES.md)), 19 zestawów dźwięków ruchów ([licencje nagrań](assets/audio/sharechess/LICENSES.md)), 12 atmosfer i 9 utworów generowanych w aplikacji.
- **Efekty** (osobna zakładka z podglądem): animacje ruchu, smuga i poświata figury, efekty bicia, lądowania, szacha i mata (eksplozja, piorun, konfetti, balony i inne), tło nad planszą (śnieg, deszcz, świetliki), 14 stylów strzałki i 13 stylów podświetlenia.
- **Telefon**: ekran nie gaśnie, gdy partia się odtwarza, nagrywa lub trwa gra; własny kolor aplikacji.
- **Zegar** w grze z kolegą i komputerem (także po starcie z edytora): od 1 do 60 minut, z premią za ruch, zatrzymywany dotknięciem.
- **Moje partie** (☰): gry z kolegą i komputerem zapisują się same.
- **Kopia danych** (⚙ → Aplikacja): jeden plik z historią, zadaniami, postępami i ustawieniami, do przeniesienia między telefonem a komputerem.
- **Analiza całej partii** (☰ lub przy zapisanej partii): błędy `?!`, `?`, `??`, lepsze ruchy i zadania z własnych błędów.
- **Trening** (☰ → Trening i zadania): powtarzanie wybranej partii lub pliku PGN białymi albo czarnymi (zły ruch wraca), 51 zadań na mata w 1–3 i własne zadania z pliku .json.
- **Film z zadania** (🎬 w panelu zadania): nagłówek, odliczanie i rozwiązanie — do nagrania w aplikacji albo nagrywarką ekranu w telefonie.
- **Film z partii** (☰): nagłówek, ruchy z opisami i zagadka „znajdź ruch” przed kluczowym momentem.
- **Komentator**: lektor komentuje w filmie z partii ruchy z oceną i mat.
- **Narracja i krytyk**: lektor czyta historię 58 słynnych partii i komentarze do ruchów; po analizie powstaje recenzja partii; „Zapytaj swoje AI” przygotowuje partię dla własnego asystenta.
- **Muzyka**: 10 utworów Kevina MacLeoda (CC BY 4.0), autor dopisywany do opisu filmu.
- **Do publikacji**: style napisów, miniatura 1080×1920 i gotowy opis z hashtagami.
- **Codzienny trening**: zadanie dnia z serią kolejnych dni i powtórki zadań z błędami.
- **Trening debiutów**: popularne debiuty i cała baza nazw Lichess, przeciwnik zmienia warianty.
- **Znaczki ocen** (!!, !, !?, ?!, ?, ??) przy figurach, z efektami.

Format własnych zadań: `{"puzzles":[{"title":"…","fen":"…","solution":"Qf6+ Nxf6 Be7#","mate":2}]}`. Wystarczy `fen` i `solution` (SAN albo UCI); dla mata w 1–2 zamiast rozwiązania można podać samo `mate`.
- **Słynne partie**: 58 wbudowanych klasyków (od Nieśmiertelnej partii po mecze Carlsena) z wyszukiwarką, działają offline. Każda ma opisy kluczowych ruchów po polsku i angielsku.
- **Pobieranie partii z internetu**: ostatnie partie gracza z Lichess i Chess.com albo partia z linku Lichess, bez konta.
- **Analiza partii**: wczytaj PGN (plik lub wklejony tekst), odtwarzaj z regulowaną szybkością, przeskakuj po liście ruchów, oceniaj ruchy (`!!`, `!`, `?` … przez przytrzymanie). Nazwa debiutu z bazy Lichess, offline. Nagłówek partii pokazuje turniej, datę, miejsce, rundę i wynik.
- **Z kolegą** i **z komputerem** (Stockfish 18 WASM, 4 poziomy, wybór koloru), cofanie ruchów, okno promocji.
- **Edytor pozycji** z FEN i grą od ustawionej pozycji.
- **Pasek oceny** silnika, zbite bierki, przewaga materialna, podświetlenia, strzałka, SZACH/MAT.
- **Dźwięk**: klasyczny (osobna głośność i własny plik dla ruchu, bicia, szacha i mata), pianino, ASMR, sci-fi, bąbelki; atmosfera (drone, deszcz, wiatr, winyl); muzyka w tle (biblioteka lub własny plik) z płynnym wejściem i wyjściem.
- **Lektor** z napisami i kalibracją szybkości partii do długości tekstu, plus **wstawka audio** (własny plik, np. nagrany głos: razem z lektorem lub przed nim). Trzy silniki:
  - **Piper**: neuralny, naturalny głos (polski i angielski), działa offline po jednorazowym pobraniu modelu (ok. 60 MB), wchodzi do nagrania,
  - **eSpeak**: mały, robotyczny, wchodzi do nagrania,
  - **głosy systemu**: najnaturalniejsze, ale przeglądarka nie nagrywa ich z karty.
- **Nagrywanie** do MP4/WebM: odliczanie, jakość do 25 Mb/s, ukryty interfejs i powiększona plansza, opcjonalne wejście audio. Dźwięk (muzyka, ruchy, efekty, lektor) jest miksowany wewnątrz aplikacji, więc nie zależy od udostępniania dźwięku karty.
- **Intro i outro** (portrety graczy lub plakat, własne teksty i obrazy).
- Język interfejsu: angielski (domyślnie) i polski. Motywy: ciemny, jasny, systemowy; 39 motywów planszy, 44 zestawy figur, wybieranych z podglądem.

## Jak nagrać film

1. Wczytaj partię (ikona ☰ na górze) i ustaw wygląd oraz dźwięk w **Ustawieniach**.
2. Opcjonalnie wpisz tekst lektora (zakładka *Voice*), wybierz silnik **Piper** i użyj *Dopasuj szybkość partii do tekstu*.
3. W zakładce *Video* wybierz źródło nagrania (**Tylko ta karta** nagrywa dźwięk aplikacji, także lektora Piper i eSpeak) i naciśnij *Nagraj wideo*.
4. Film zapisze się sam po końcu partii i outro. `Esc` przerywa nagrywanie.

## Uruchomienie lokalnie

Moduły ES nie działają z `file://`. Uruchom `start.bat` (PowerShell, bez instalacji) i otwórz `http://localhost:8080`.

## Struktura

```
js/core    ustawienia (jeden schemat → panel i zapis), szyna zdarzeń, narzędzia, tłumaczenia
js/chess   model partii (timeline), klient Stockfisha (UCI), nazwy debiutów
js/app     sesja (tryby, ruchy, komputer, zapis), odtwarzacz
js/ui      plansza, scena, arkusze (ustawienia, partia), edytor
js/media   dźwięk, lektor (system / eSpeak / Piper), miks nagrania, nagrywanie, intro/outro
lib        chess.js, Tone.js, Stockfish, eSpeak, Piper (ONNX Runtime + fonemizator)
```

Ustawienia dodajesz w jednym miejscu: `js/core/settings.js` (schemat). Panel ustawień generuje się z niego sam.

## Licencje

Kod: MIT. Stockfish: GPLv3 (`lib/stockfish/Copying.txt`). Dane debiutów: Lichess, CC0. Zapisy słynnych partii: wybrane z archiwów pgnmentor.com. Figury: zestawy z projektu Lichess (patrz `assets/pieces`). eSpeak/meSpeak (`lib/mespeak`): GPLv3. Piper: onnxruntime-web (MIT), vits-web (MIT), fonemizator piper-wasm (GPL); modele głosów pobierane z Hugging Face (rhasspy/piper-voices), każdy głos ma własną licencję zbioru danych.
