import { bus } from './bus.js';
import { infoProviders } from '../ui/settings-sheet.js';
import { toast } from './toast.js';
import { t } from './i18n.js';
import { APP_VERSION } from './config.js';

let deferred = null;
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone;

export function initPWA() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
        navigator.serviceWorker.register('sw.js').catch(e => console.warn('SW:', e));
    }
    window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; bus.emit('info:refresh'); });
    window.addEventListener('appinstalled', () => { deferred = null; toast('Zainstalowano aplikację'); bus.emit('info:refresh'); });

    infoProviders['backup-help'] = () => 'Zapisz albo wyślij kopię na jednym urządzeniu, a na drugim ją wczytaj. Kopia zawiera zapisane partie, własne zadania, postępy, ustawienia i własne dźwięki.';
    infoProviders['install-info'] = () => standalone() ? 'Aplikacja działa jako zainstalowana.'
        : deferred ? 'Możesz zainstalować aplikację na tym urządzeniu.'
        : 'Instalacja: w Chrome/Edge użyj menu przeglądarki → „Zainstaluj aplikację”; w Safari (iOS) „Udostępnij” → „Do ekranu początkowego”.';

    bus.on('action:install-app', async () => {
        if (!deferred) { toast('Użyj menu przeglądarki, aby zainstalować aplikację'); return; }
        deferred.prompt();
        await deferred.userChoice;
        deferred = null;
        bus.emit('info:refresh');
    });
    bus.on('action:reset-settings', () => { if (confirm(t('Przywrócić wszystkie ustawienia domyślne?'))) { settings.reset(); toast('Przywrócono ustawienia'); } });
    bus.on('action:update-app', updateApp);
}
import { settings } from './settings.js';

infoProviders['version-info'] = () => `Chess Shorts Studio v${APP_VERSION}`;
infoProviders['credits-info'] = () => 'Część figur i dźwięków pochodzi z projektów Lichess i ShareChess, a muzyka od Kevina MacLeoda (incompetech.com, CC BY 4.0). Autorzy i licencje są w plikach LICENSES.md w repozytorium aplikacji; przy zestawach wymagających podpisu opis filmu dodaje go sam.';
settings.on('language', () => setTimeout(() => location.reload(), 150));

// „Sprawdź aktualizację”: porównuje wersję na serwerze, pobiera nową i przeładowuje aplikację
let updating = false;
async function updateApp() {
    if (updating) return;
    updating = true;
    try {
        // parametr „check” omija service workera, więc pytamy naprawdę serwer
        const res = await fetch(`js/core/config.js?check=${Date.now()}`, { cache: 'no-store' });
        const latest = res.ok && /APP_VERSION = '([^']+)'/.exec(await res.text())?.[1];
        if (!latest) throw new Error('brak wersji');
        if (latest === APP_VERSION) { toast('Masz najnowszą wersję ({v})', { vars: { v: APP_VERSION } }); return; }
        toast('Pobieram wersję {v}…', { vars: { v: latest } });
        const reg = await navigator.serviceWorker?.getRegistration();
        if (reg) {
            const switched = new Promise((resolve) => {
                navigator.serviceWorker.addEventListener('controllerchange', resolve, { once: true });
                setTimeout(resolve, 20000);
            });
            await reg.update();
            if (reg.installing || reg.waiting) await switched;
        }
        location.reload();
    } catch (e) {
        console.warn(e);
        toast('Nie udało się sprawdzić aktualizacji. Czy jest internet?', { error: true });
    } finally {
        updating = false;
    }
}
