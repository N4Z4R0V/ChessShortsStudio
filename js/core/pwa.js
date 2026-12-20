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
}
import { settings } from './settings.js';

infoProviders['version-info'] = () => `Chess Shorts Studio v${APP_VERSION}`;
settings.on('language', () => setTimeout(() => location.reload(), 150));
