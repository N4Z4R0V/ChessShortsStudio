// Komentator: krótkie zdanie lektora do ocenionego ruchu w filmie z partii.
import { t } from '../core/i18n.js';
import { timeline } from '../app/session.js';

const PHRASES = {
    '!!': ['Genialny ruch!', 'Znakomite zagranie!'],
    '!': ['Bardzo dobry ruch!', 'Świetnie zagrane!'],
    '!?': ['Ciekawa decyzja!', 'Odważnie!'],
    '?!': ['To nie jest najlepsze.', 'Wątpliwy ruch.'],
    '?': ['Błąd!', 'To pomyłka!'],
    '??': ['Poważny błąd!', 'Katastrofa!']
};

// zdanie dla ruchu o numerze i (albo ''); to samo przy każdym odtworzeniu, żeby dało się je przygotować wcześniej
export function commentLine(i) {
    const ply = timeline.plies[i];
    if (!ply) return '';
    if (ply.san.endsWith('#')) return t('Szach i mat!');
    const list = PHRASES[timeline.annotations[i]];
    return list ? t(list[Math.floor(i / 2) % list.length]) : '';
}

export const commentLines = () => timeline.plies.map((_, i) => commentLine(i)).filter(Boolean);
