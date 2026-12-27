// „Zapytaj swoje AI”: przygotowuje partię do wysłania do własnego asystenta (ChatGPT, Gemini, Claude…)
// i przyjmuje odpowiedź jako historię partii czytaną przez lektora. Aplikacja sama nic nigdzie nie wysyła.
import { bus } from '../core/bus.js';
import { el } from '../core/util.js';
import { lang } from '../core/i18n.js';
import { toast } from '../core/toast.js';
import { settings } from '../core/settings.js';
import { timeline, go } from '../app/session.js';
import { openSheet, closeSheet } from './sheet.js';

// ustawia tekst czytany przed pierwszym ruchem (i pokazywany w panelu pod planszą)
export function setIntro(text) {
    timeline.comments[-1] = text.replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
    settings.set('infoPanel', true);
    bus.emit('annotations');
    go(timeline.index, { animate: false });
}

export function aiPrompt(critique = '') {
    const ask = lang === 'pl'
        ? 'Napisz po polsku narrację do filmu o tej partii szachowej, do przeczytania na głos przez lektora: 100–150 słów, bez notacji szachowej i bez list. Podaj tło historyczne tylko wtedy, gdy jesteś go pewien.'
        : 'Write a voice-over narration for a video about this chess game: 100–150 words, no chess notation and no lists. Add historical background only if you are sure of it.';
    const extra = critique ? `\n\n${lang === 'pl' ? 'Analiza silnika' : 'Engine analysis'}:\n${critique}` : '';
    return `${ask}\n\n${timeline.toPGN()}${extra}`;
}

async function copy(text) {
    try { await navigator.clipboard.writeText(text); toast('Skopiowano. Wklej w swojej aplikacji AI'); }
    catch { toast('Schowek niedostępny w tej przeglądarce', { error: true }); }
}

export function openAiSheet(critique = '') {
    if (!timeline.length) { toast('Najpierw wczytaj partię (PGN)', { error: true }); return; }
    const answer = el('textarea', { rows: 6, placeholder: 'Wklej tutaj odpowiedź AI…' });
    const share = async () => {
        const text = aiPrompt(critique);
        if (!navigator.share) return copy(text);
        try { await navigator.share({ text }); } catch (e) { if (e.name !== 'AbortError') copy(text); }
    };
    openSheet({ title: 'Zapytaj swoje AI', content: [
        el('div', { class: 'info' }, 'Wyślij partię do swojego asystenta (ChatGPT, Gemini, Claude), a potem wklej odpowiedź. Lektor przeczyta ją przed pierwszym ruchem.'),
        el('div', { class: 'group' },
            el('button', { class: 'btn block primary', onclick: share }, '📤 Wyślij do AI'),
            el('button', { class: 'btn block', onclick: () => copy(aiPrompt(critique)) }, '📋 Kopiuj polecenie')),
        el('div', { class: 'group' }, answer,
            el('button', { class: 'btn block', onclick: () => {
                if (!answer.value.trim()) return toast('Najpierw wklej odpowiedź', { error: true });
                setIntro(answer.value); closeSheet(); toast('Ustawiono jako historię partii');
            } }, '✔ Ustaw jako historię partii'))
    ] });
}
