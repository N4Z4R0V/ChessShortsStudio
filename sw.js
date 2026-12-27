// Service worker: powłoka aplikacji sieć-najpierw (zawsze świeży kod), zasoby statyczne cache-najpierw.
const VERSION = 'v60';
const CACHE = `css-${VERSION}`;
const SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/main.js', 'js/core/bus.js', 'js/core/i18n.js', 'js/core/util.js', 'js/core/toast.js', 'js/core/config.js', 'js/core/textures.js', 'js/core/settings.js', 'js/core/pwa.js', 'js/core/backup.js',
  'js/chess/timeline.js', 'js/chess/engine.js', 'js/chess/opening.js', 'js/chess/online.js', 'js/chess/pgn.js', 'js/chess/analysis.js',
  'js/app/session.js', 'js/app/trainer.js', 'js/app/progress.js', 'js/chess/mate.js', 'js/ui/train-view.js', 'js/ui/train-sheet.js', 'js/ui/video-sheet.js', 'js/app/history.js', 'js/chess/review.js', 'js/ui/history-sheet.js', 'js/ui/review-sheet.js', 'js/media/puzzle-video.js', 'js/media/publish.js', 'js/media/commentary.js', 'js/media/posters.js', 'js/media/speakable.js', 'js/media/narrator.js', 'js/chess/critic.js', 'js/ui/ai-sheet.js', 'js/ui/color-picker.js', 'js/ui/quick-menu.js', 'js/app/clock.js', 'js/ui/clock-view.js', 'js/app/player.js',
  'js/ui/icons.js', 'js/ui/shell.js', 'js/ui/board.js', 'js/ui/stage.js', 'js/ui/fx.js', 'js/ui/arrows.js', 'js/ui/previews.js', 'js/ui/picker.js', 'js/core/wake.js', 'js/ui/sheet.js', 'js/ui/settings-sheet.js', 'js/ui/game-sheet.js', 'js/ui/online-panel.js', 'js/ui/classics-panel.js', 'js/ui/editor.js', 'js/ui/info-panel.js',
  'js/media/index.js', 'js/media/audio.js', 'js/media/voice.js', 'js/media/cinematic.js', 'js/media/recorder.js', 'js/media/clips.js', 'js/core/blobstore.js', 'js/media/mixbus.js', 'js/media/espeak.js', 'js/media/piper.js', 'js/media/soundsets.js', 'js/media/ambience.js', 'js/media/synthmusic.js',
  'lib/chess.min.js', 'lib/Tone.js', 'assets/openings.tsv', 'assets/games/classics.json', 'assets/games/centuries.json', 'assets/games/notes.json', 'assets/games/stories.json', 'assets/puzzles.json',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'
];
const STATIC = /\/(assets\/(audio|pieces)|lib|icons)\//;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    await c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })));
    // silnik jest duży: dodajemy go „po cichu”, brak nie blokuje instalacji
    await Promise.allSettled(['lib/stockfish/stockfish-18-lite-single.js', 'lib/stockfish/stockfish-18-lite-single.wasm'].map(u => c.add(u)));
  }).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('css-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;       // muzyka (Range) idzie prosto do sieci
  const url = new URL(req.url);
  if (url.origin !== location.origin || url.pathname.includes('/assets/music/') || url.searchParams.has('check')) return;

  if (STATIC.test(url.pathname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(req, { cache: 'no-cache' }).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then(hit => hit || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
