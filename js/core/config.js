// Stałe aplikacji: lista muzyki, motywy planszy, zestawy figur.
import { textured } from './textures.js';

export const MUSIC_LIBRARY = [
    { file: 'Podcast Intro Music.mp3', label: 'Podcast Intro' },
    { file: 'Brain Mire - Adrenaline Cyberpunk & Sport Electro.wav', label: 'Adrenaline Cyberpunk' },
    { file: 'gen 277.mp3', label: 'Gen 277' },
    { file: 'assets/audio/macleod/gymnopedie1.mp3', label: 'Gymnopédie No. 1', credit: 'Gymnopedie No 1' },
    { file: 'assets/audio/macleod/gymnopedie3.mp3', label: 'Gymnopédie No. 3', credit: 'Gymnopedie No 3' },
    { file: 'assets/audio/macleod/prelude-c.mp3', label: 'Bach: Preludium C-dur', credit: 'Prelude in C - BWV 846' },
    { file: 'assets/audio/macleod/canon-d.mp3', label: 'Pachelbel: Kanon D-dur', credit: 'Canon in D Major' },
    { file: 'assets/audio/macleod/meditation.mp3', label: 'Meditation Impromptu', credit: 'Meditation Impromptu 01' },
    { file: 'assets/audio/macleod/mystery.mp3', label: 'Comfortable Mystery', credit: 'Comfortable Mystery' },
    { file: 'assets/audio/macleod/investigations.mp3', label: 'Investigations', credit: 'Investigations' },
    { file: 'assets/audio/macleod/deliberate.mp3', label: 'Deliberate Thought', credit: 'Deliberate Thought' },
    { file: 'assets/audio/macleod/thinking.mp3', label: 'Thinking Music', credit: 'Thinking Music' },
    { file: 'assets/audio/macleod/sneaky.mp3', label: 'Sneaky Snitch', credit: 'Sneaky Snitch' }
];

export const PIECE_SETS = [
    ['cburnett', 'Standard'], ['merida', 'Merida'], ['alpha', 'Alpha'], ['pixel', 'Pixel'],
    ['fantasy', 'Fantasy'], ['california', 'California'], ['cardinal', 'Cardinal'],
    ['governor', 'Governor'], ['leipzig', 'Leipzig'], ['maestro', 'Maestro'],
    ['tatiana', 'Tatiana'], ['reillycraig', 'Reillycraig'],
    ['staunty', 'Staunty'], ['chessnut', 'Chessnut'], ['companion', 'Companion'], ['horsey', 'Horsey'],
    ['fresca', 'Fresca'], ['gioco', 'Gioco'], ['celtic', 'Celtic'], ['spatial', 'Spatial'],
    ['rhosgfx', 'RhosGFX'], ['mpchess', 'MPChess'], ['kiwen-suwi', 'Kiwen-suwi'], ['totoy', 'Totoy'],
    ['papercut', 'Papercut'], ['anarcandy', 'Anarcandy'],
    ['kosal', 'Kosal'], ['qootee', 'Qootee'], ['shapes', 'Shapes'], ['echiquier', 'Echiquier'], ['icon54', 'Icon54'],
    ['saakyan', 'Saakyan'], ['trendy', 'Trendy'], ['vecon', 'Vecon'], ['dmuysi', 'Dmuysi'], ['alfarishy', 'Alfarishy'],
    ['anarchy', 'Anarchy'], ['anarchy-plug', 'Anarchy Plug'], ['checkers', 'Warcaby'], ['letters', 'Litery'],
    ['fly-or-dream', 'Fly or Dream'], ['pirouetti', 'Pirouetti'], ['riohacha', 'Riohacha'], ['caliente', 'Caliente']
];

// autorzy zestawów, których licencja wymaga podpisu (trafiają też do opisu filmu)
export const PIECE_CREDITS = {
    kosal: "Philatype, CC BY 4.0", qootee: "Zaphroz, CC BY 4.0", shapes: "flugsio, CC BY-SA 4.0",
    echiquier: "Vincent Tellier, CC BY-SA 4.0", icon54: "icon 54, CC BY 3.0", saakyan: "Sergey Saakyan, CC BY 3.0",
    trendy: "Benjamin Kinard, CC BY 3.0", vecon: "vecon, CC BY 3.0", dmuysi: "Zach Bogart, CC BY 3.0",
    alfarishy: "Jordan Alfarishy, CC BY 3.0", 'kiwen-suwi': "neverRare, CC BY 4.0", totoy: "Kosal Sen, CC BY 4.0",
    papercut: "Nikolay Anzarov, CC BY 4.0",
    anarchy: "caderek, CC BY-NC-SA 4.0", 'anarchy-plug': "caderek, CC BY-NC-SA 4.0", checkers: "caderek, CC BY-NC-SA 4.0",
    letters: "caderek, CC BY-NC-SA 4.0", caliente: "Leonid Gordenin, CC BY-NC-SA 4.0", pirouetti: "pirouetti, AGPLv3+",
    riohacha: "lila authors, AGPLv3+", anarcandy: "caderek, CC BY-NC-SA 4.0"
};

// tekstury pól rysowane w CSS (bez plików graficznych)
const grain = (deg, a) => `repeating-linear-gradient(${deg}deg, rgba(60,30,5,${a}) 0 2px, transparent 2px 7px, rgba(255,240,200,${a}) 7px 8px, transparent 8px 13px)`;
const veins = (rgb, a) => `linear-gradient(115deg, transparent 30%, rgba(${rgb},${a}) 34%, transparent 39%, transparent 62%, rgba(${rgb},${a * .6}) 64%, transparent 70%)`;
const speckle = (rgb, a) => `radial-gradient(rgba(${rgb},${a}) 1px, transparent 1.6px) 0 0/7px 7px, radial-gradient(rgba(${rgb},${a}) 1px, transparent 1.4px) 3px 4px/11px 11px`;
const glow = (a) => `radial-gradient(circle at 35% 30%, rgba(255,255,255,${a}), transparent 70%)`;

export const BOARD_THEMES = {
    wood:        { label: 'Drewno',     light: '#f0d9b5', dark: '#b58863' },
    green:       { label: 'Zielona',    light: '#eeeed2', dark: '#769656' },
    blue:        { label: 'Błękitna',   light: '#dee3e6', dark: '#8ca2ad' },
    dusk:        { label: 'Zmierzch',   light: '#cfcfcf', dark: '#717171' },
    icy:         { label: 'Lodowa',     light: '#d7e8f5', dark: '#4b7399' },
    newspaper:   { label: 'Gazeta',     light: '#e8e8e8', dark: '#888888' },
    walnut:      { label: 'Orzech',     light: '#eecfa1', dark: '#8b4513' },
    violet:      { label: 'Fiolet',     light: '#e2d3e5', dark: '#7f4c8b' },
    coral:       { label: 'Koral',      light: '#fce4b2', dark: '#d18b47' },
    tournament:  { label: 'Turniejowa', light: '#f0e6d6', dark: '#916f5d' },
    midnight:    { label: 'Północ',    light: '#aab4c8', dark: '#3d4a68' },
    mint:        { label: 'Mięta',     light: '#e6f4ea', dark: '#5faa8a' },
    sand:        { label: 'Piaskowa',  light: '#f3e5c3', dark: '#c4a35a' },
    steel:       { label: 'Stal',      light: '#cfd6dc', dark: '#5f6b76' },
    chocolate:   { label: 'Czekolada', light: '#e8cfae', dark: '#6b4226' },
    rose:        { label: 'Różana',    light: '#fbe4e8', dark: '#c46a80' },
    cherry:      { label: 'Wiśnia',    light: '#efd9c9', dark: '#8c2f39' },
    olive:       { label: 'Oliwkowa',  light: '#e9e7c9', dark: '#8a8a4b' },
    neon:        { label: 'Neon',      light: '#3a3f5c', dark: '#181a2b' },
    contrast:    { label: 'Kontrast',  light: '#ffffff', dark: '#4a4a4a' },
    oak:         { label: 'Dąb (słoje)',    light: '#e3c08d', dark: '#a9713f', lightImg: grain(100, .07), darkImg: grain(100, .13) },
    mahogany:    { label: 'Mahoń (słoje)',  light: '#d9a679', dark: '#7a3522', lightImg: grain(8, .08), darkImg: grain(8, .16) },
    bamboo:      { label: 'Bambus (słoje)', light: '#efdca0', dark: '#b89248', lightImg: grain(90, .09), darkImg: grain(0, .11) },
    marble:      { label: 'Marmur',    light: '#e9e6df', dark: '#8f9690', lightImg: veins('255,255,255', .7), darkImg: veins('255,255,255', .28) },
    granite:     { label: 'Granit',    light: '#c9c9c6', dark: '#55575b', lightImg: speckle('0,0,0', .16), darkImg: speckle('255,255,255', .14) },
    velvet:      { label: 'Aksamit',   light: '#d9c7e8', dark: '#4b2a63', lightImg: glow(.35), darkImg: glow(.18) },
    // tekstury rysowane na płótnie (js/core/textures.js)
    tx_oak:       textured('Dąb naturalny',  'wood',    '#e2bd86', '#9c6b3c'),
    tx_rosewood:  textured('Palisander',     'wood',    '#d6a77c', '#6e3526'),
    tx_carrara:   textured('Marmur Carrara', 'marble',  '#ecebe7', '#8d949c'),
    tx_verde:     textured('Marmur zielony', 'marble',  '#dfe6d8', '#47735c'),
    tx_slate:     textured('Łupek',          'stone',   '#c3c5c6', '#545a62'),
    tx_leather:   textured('Skóra',          'leather', '#d9b98f', '#75422a'),
    tx_linen:     textured('Płótno',         'linen',   '#e6dfcd', '#7b86a0'),
    tx_parchment: textured('Pergamin',       'paper',   '#f1e2bb', '#b99559'),
    tx_grass:     textured('Trawnik',        'grass',   '#a9c46c', '#4f7d36'),
    tx_steel:     textured('Szczotkowany metal', 'metal', '#d3d8de', '#68727f'),
    tx_sand:      textured('Plaża',          'sand',    '#efdcae', '#c09a62'),
    tx_ice:       textured('Tafla lodu',     'ice',     '#dcecf5', '#5c8fb4')
};

export const LEVELS = [
    { value: 1, label: '1 – Początkujący', skill: 1,  movetime: 120 },
    { value: 2, label: '2 – Klubowy',      skill: 6,  movetime: 300 },
    { value: 3, label: '3 – Mocny',        skill: 13, movetime: 800 },
    { value: 4, label: '4 – Mistrz',       skill: 20, movetime: 2000 }
];

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const STORAGE = { settings: 'css.settings.v1', game: 'css.game.v1' };

export const APP_VERSION = '1.44.0';

// Głosy neuralnego lektora Piper (modele z Hugging Face: diffusionstudio/piper-voices)
const piperPath = (lang, name, quality) => `${lang.slice(0, 2)}/${lang}/${name}/${quality}/${lang}-${name}-${quality}.onnx`;
export const PIPER_VOICES = {
    'pl_PL-gosia-medium': { label: 'Polski: Gosia (kobieta)', path: piperPath('pl_PL', 'gosia', 'medium') },
    'pl_PL-darkman-medium': { label: 'Polski: Darkman (mężczyzna)', path: piperPath('pl_PL', 'darkman', 'medium') },
    'pl_PL-mc_speech-medium': { label: 'Polski: MC Speech (mężczyzna)', path: piperPath('pl_PL', 'mc_speech', 'medium') },
    'en_US-amy-medium': { label: 'English: Amy (female)', path: piperPath('en_US', 'amy', 'medium') },
    'en_US-ryan-medium': { label: 'English: Ryan (male)', path: piperPath('en_US', 'ryan', 'medium') }
};
export const PIPER_OPTIONS = Object.entries(PIPER_VOICES).map(([value, v]) => ({ value, label: v.label }));
