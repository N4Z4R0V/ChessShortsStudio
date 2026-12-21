// StaĹ‚e aplikacji: lista muzyki, motywy planszy, zestawy figur.
export const MUSIC_LIBRARY = [
    { file: 'Podcast Intro Music.mp3', label: 'Podcast Intro' },
    { file: 'Brain Mire - Adrenaline Cyberpunk & Sport Electro.wav', label: 'Adrenaline Cyberpunk' },
    { file: 'gen 277.mp3', label: 'Gen 277' }
];

export const PIECE_SETS = [
    ['cburnett', 'Standard'], ['merida', 'Merida'], ['alpha', 'Alpha'], ['pixel', 'Pixel'],
    ['fantasy', 'Fantasy'], ['california', 'California'], ['cardinal', 'Cardinal'],
    ['governor', 'Governor'], ['leipzig', 'Leipzig'], ['maestro', 'Maestro'],
    ['tatiana', 'Tatiana'], ['reillycraig', 'Reillycraig']
];

export const BOARD_THEMES = {
    wood:        { label: 'Drewno',     light: '#f0d9b5', dark: '#b58863' },
    green:       { label: 'Zielona',    light: '#eeeed2', dark: '#769656' },
    blue:        { label: 'BĹ‚Ä™kitna',   light: '#dee3e6', dark: '#8ca2ad' },
    dusk:        { label: 'Zmierzch',   light: '#cfcfcf', dark: '#717171' },
    icy:         { label: 'Lodowa',     light: '#d7e8f5', dark: '#4b7399' },
    newspaper:   { label: 'Gazeta',     light: '#e8e8e8', dark: '#888888' },
    walnut:      { label: 'Orzech',     light: '#eecfa1', dark: '#8b4513' },
    violet:      { label: 'Fiolet',     light: '#e2d3e5', dark: '#7f4c8b' },
    coral:       { label: 'Koral',      light: '#fce4b2', dark: '#d18b47' },
    tournament:  { label: 'Turniejowa', light: '#f0e6d6', dark: '#916f5d' }
};

export const LEVELS = [
    { value: 1, label: '1 â€“ PoczÄ…tkujÄ…cy', skill: 1,  movetime: 120 },
    { value: 2, label: '2 â€“ Klubowy',      skill: 6,  movetime: 300 },
    { value: 3, label: '3 â€“ Mocny',        skill: 13, movetime: 800 },
    { value: 4, label: '4 â€“ Mistrz',       skill: 20, movetime: 2000 }
];

export const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const STORAGE = { settings: 'css.settings.v1', game: 'css.game.v1' };

export const APP_VERSION = '1.6.1';

// GĹ‚osy neuralnego lektora Piper (modele z Hugging Face: diffusionstudio/piper-voices)
const piperPath = (lang, name, quality) => `${lang.slice(0, 2)}/${lang}/${name}/${quality}/${lang}-${name}-${quality}.onnx`;
export const PIPER_VOICES = {
    'pl_PL-gosia-medium': { label: 'Polski: Gosia (kobieta)', path: piperPath('pl_PL', 'gosia', 'medium') },
    'pl_PL-darkman-medium': { label: 'Polski: Darkman (mÄ™ĹĽczyzna)', path: piperPath('pl_PL', 'darkman', 'medium') },
    'pl_PL-mc_speech-medium': { label: 'Polski: MC Speech (mÄ™ĹĽczyzna)', path: piperPath('pl_PL', 'mc_speech', 'medium') },
    'en_US-amy-medium': { label: 'English: Amy (female)', path: piperPath('en_US', 'amy', 'medium') },
    'en_US-ryan-medium': { label: 'English: Ryan (male)', path: piperPath('en_US', 'ryan', 'medium') }
};
export const PIPER_OPTIONS = Object.entries(PIPER_VOICES).map(([value, v]) => ({ value, label: v.label }));
