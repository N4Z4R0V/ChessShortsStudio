// Punkt wejścia: składa moduły. Media (audio, lektor, nagrywanie) ładowane są osobno i nie blokują startu.
import { bus } from './core/bus.js';
import { $ } from './core/util.js';
import { toast } from './core/toast.js';
import { t } from './core/i18n.js';
import { buildShell } from './ui/shell.js';
import { initStage } from './ui/stage.js';
import { initEditor } from './ui/editor.js';
import { initInfoPanel } from './ui/info-panel.js';
import { initQuickMenu } from './ui/quick-menu.js';
import { openSettings } from './ui/settings-sheet.js';
import { openGameSheet, openNewGameSheet } from './ui/game-sheet.js';
import { restore, session, setMode, positionChanged, maybeAIMove } from './app/session.js';
import { preloadOpenings } from './chess/opening.js';
import { settings } from './core/settings.js';
import { initPickers } from './ui/picker.js';
import { initWakeLock } from './core/wake.js';
import { initClockView } from './ui/clock-view.js';
import { initTrainView } from './ui/train-view.js';
import { initHistory } from './app/history.js';
import { initBackup } from './core/backup.js';

if (location.protocol === 'file:') { const w = $('#file-warning'); w.innerHTML = t('Otwarto z pliku (file://). Uruchom <b>start.bat</b> i wejdź na <b>http://localhost:8080</b>.'); w.hidden = false; }

const refs = buildShell($('#app'));
const hadGame = restore();
const stage = initStage(refs);
initEditor(stage.board);
initInfoPanel($('#info-panel'), $('#btn-info'));
initQuickMenu($('#btn-info'));
initPickers();
initWakeLock();
initClockView();
initTrainView(stage.board);
initHistory();
initBackup();

$('#btn-settings').onclick = () => openSettings();
$('#btn-game').onclick = () => openGameSheet();
bus.on('ui:new-game', (mode) => openNewGameSheet(mode));

document.body.dataset.mode = session.mode;
bus.emit('mode', session.mode);
if (hadGame) { positionChanged('load'); if (session.mode === 'computer') maybeAIMove(); }
preloadOpenings();

// Media: dynamiczny import, żeby błąd w audio/nagrywaniu nie zepsuł szachownicy
import('./media/index.js').then(m => m.initMedia(stage)).catch(e => {
    console.error('Media init failed', e);
    toast('Moduł dźwięku/nagrywania nie załadował się', { error: true });
});

import('./core/pwa.js').then(m => m.initPWA()).catch(() => {});
