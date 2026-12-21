// Własne pliki audio użytkownika: dźwięki klasyczne (ruch, bicie, szach, mat) i wstawka audio do lektora.
// Pliki są zapamiętywane w IndexedDB; brak pliku = dźwięk domyślny (albo brak wstawki).
import { bus } from '../core/bus.js';
import { toast } from '../core/toast.js';
import { putFile, getFile, delFile } from '../core/blobstore.js';
import { infoProviders } from '../ui/settings-sheet.js';

export const CLIP_IDS = ['sfx-move', 'sfx-capture', 'sfx-check', 'sfx-mate', 'voice-clip'];
const urls = {}, names = {};

export const clipUrl = (id) => urls[id] || null;

function setClip(id, blob, name) {
    if (urls[id]) URL.revokeObjectURL(urls[id]);
    urls[id] = URL.createObjectURL(blob);
    names[id] = name;
}

function pick(id) {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = 'audio/*';
    input.onchange = async () => {
        const f = input.files[0]; if (!f) return;
        setClip(id, f, f.name);
        await putFile('clip:' + id, { blob: f, name: f.name });
        bus.emit('info:refresh');
        toast('Wczytano plik: {n}', { vars: { n: f.name } });
    };
    input.click();
}

async function clear(id) {
    if (urls[id]) URL.revokeObjectURL(urls[id]);
    delete urls[id]; delete names[id];
    await delFile('clip:' + id);
    bus.emit('info:refresh');
}

export async function initClips() {
    for (const id of CLIP_IDS) {
        const isSfx = id.startsWith('sfx-');
        infoProviders['file-' + id] = () => names[id] || (isSfx ? 'Domyślny (wczytany automatycznie)' : 'Brak pliku');
        bus.on('action:pick-' + id, () => pick(id));
        bus.on('action:clear-' + id, () => clear(id));
        const saved = await getFile('clip:' + id);
        if (saved?.blob) setClip(id, saved.blob, saved.name);
    }
    bus.emit('info:refresh');
}
