// Gotowe obrazy do intro i outro: rysowane na płótnie z figur wybranego zestawu (bez pobierania plików).
import { pieceUrl } from '../ui/board.js';
import { settings } from '../core/settings.js';

export const POSTER_STYLES = [['royal', 'Złoty'], ['neon', 'Neon'], ['fire', 'Ogień'], ['ice', 'Lód'], ['board', 'Szachownica']];

// wymiary płótna i figury dla każdego miejsca
const SLOTS = {
    white: { w: 540, h: 480, pieces: [['wK', .5, .5, .72]] },
    black: { w: 540, h: 480, pieces: [['bK', .5, .5, .72]] },
    single: { w: 540, h: 960, pieces: [['bK', .68, .25, .5], ['wK', .32, .75, .5]] },
    outro: { w: 540, h: 540, pieces: [['wN', .2, .62, .36], ['bN', .8, .62, .36], ['wQ', .5, .46, .66]] }
};

const glowOf = { royal: '#ffd25e', neon: '#3ddcff', fire: '#ff7a2f', ice: '#cfefff', board: '#000000' };

function fill(g, w, h, stops, radial = true) {
    const grad = radial ? g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.hypot(w, h) / 2) : g.createLinearGradient(0, 0, 0, h);
    stops.forEach((c, i) => grad.addColorStop(i / (stops.length - 1), c));
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
}

// stałe „losowe” położenia, żeby obraz był zawsze taki sam
const spread = (i, k) => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;

const BACKGROUNDS = {
    royal(g, w, h) {
        fill(g, w, h, ['#8a6414', '#3a2806', '#110c02']);
        g.save(); g.translate(w / 2, h / 2); g.fillStyle = 'rgba(255, 214, 110, .13)';
        for (let i = 0; i < 18; i++) { g.rotate(Math.PI / 9); g.beginPath(); g.moveTo(0, 0); g.lineTo(-50, -Math.hypot(w, h)); g.lineTo(50, -Math.hypot(w, h)); g.fill(); }
        g.restore();
    },
    neon(g, w, h) {
        fill(g, w, h, ['#140a2e', '#050312'], false);
        g.strokeStyle = 'rgba(70, 220, 255, .35)'; g.lineWidth = 2;
        for (let x = -w; x <= w * 2; x += w / 7) { g.beginPath(); g.moveTo(w / 2 + (x - w / 2) * .2, h * .55); g.lineTo(x, h); g.stroke(); }
        for (let i = 0; i < 9; i++) { const y = h * .55 + (h * .45) * (i / 8) ** 2; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    },
    fire(g, w, h) {
        fill(g, w, h, ['#0d0402', '#3b0a02', '#b23a06'], false);
        for (let i = 0; i < 90; i++) {
            const x = spread(i, 1) * w, y = h - spread(i, 2) ** 2 * h, r = 2 + spread(i, 3) * 7;
            g.fillStyle = `rgba(255, ${120 + Math.round(spread(i, 4) * 120)}, 40, ${.25 + spread(i, 5) * .55})`;
            g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
        }
    },
    ice(g, w, h) {
        fill(g, w, h, ['#3f7ea8', '#12344f', '#06131f']);
        for (let i = 0; i < 110; i++) {
            g.fillStyle = `rgba(230, 248, 255, ${.2 + spread(i, 6) * .7})`;
            g.beginPath(); g.arc(spread(i, 7) * w, spread(i, 8) * h, 1 + spread(i, 9) * 4, 0, Math.PI * 2); g.fill();
        }
    },
    board(g, w, h) {
        const s = w / 6;
        for (let y = 0; y * s < h; y++) for (let x = 0; x < 6; x++) { g.fillStyle = (x + y) % 2 ? '#7d5a3c' : '#d9bd95'; g.fillRect(x * s, y * s, s, s); }
        fill(g, w, h, ['rgba(0,0,0,.15)', 'rgba(0,0,0,.82)']);
    }
};

const loadImage = (url) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
});

const cache = new Map();

// Adres obrazu (data URL) dla stylu i miejsca; miniatury i film korzystają z tej samej wersji
export function posterUrl(style, slot) {
    const key = [style, slot, settings.get('pieceSet')].join('|');
    let p = cache.get(key);
    if (!p) {
        p = (async () => {
            const { w, h, pieces } = SLOTS[slot];
            const canvas = document.createElement('canvas');
            canvas.width = w; canvas.height = h;
            const g = canvas.getContext('2d');
            (BACKGROUNDS[style] || BACKGROUNDS.royal)(g, w, h);
            const images = await Promise.all(pieces.map(([code]) => loadImage(pieceUrl(code))));
            if (images.includes(null)) cache.delete(key);   // figura się nie wczytała: następnym razem rysujemy od nowa
            pieces.forEach(([, x, y, size], i) => {
                if (!images[i]) return;
                const px = size * w;
                g.shadowColor = glowOf[style] || '#000'; g.shadowBlur = 45;
                g.drawImage(images[i], x * w - px / 2, y * h - px / 2, px, px);
                g.shadowBlur = 0;
            });
            return canvas.toDataURL('image/jpeg', .9);
        })();
        cache.set(key, p);
    }
    return p;
}
