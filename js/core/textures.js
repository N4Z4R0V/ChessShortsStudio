// Tekstury pól generowane na płótnie (bez plików graficznych). Kafelek 384 px, pole pokazuje jego fragment.
const SIZE = 384;

const rgb = (hex) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));

function random(seed) {
    let s = seed >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// gładki szum 0..1; fx, fy – liczba komórek na szerokość i wysokość kafelka
function noise(rnd, fx, fy = fx) {
    const g = Array.from({ length: (fx + 1) * (fy + 1) }, rnd);
    const ease = (v) => v * v * (3 - 2 * v);
    return (x, y) => {
        const u = (((x / SIZE) % 1) + 1) % 1 * fx, v = (((y / SIZE) % 1) + 1) % 1 * fy;
        const i = u | 0, j = v | 0, a = ease(u - i), b = ease(v - j), k = j * (fx + 1) + i;
        const top = g[k] + (g[k + 1] - g[k]) * a, low = g[k + fx + 1] + (g[k + fx + 2] - g[k + fx + 1]) * a;
        return top + (low - top) * b;
    };
}

const cloud = (rnd, f) => {
    const a = noise(rnd, f), b = noise(rnd, f * 2), c = noise(rnd, f * 4), d = noise(rnd, f * 8);
    return (x, y) => (a(x, y) * 8 + b(x, y) * 4 + c(x, y) * 2 + d(x, y)) / 15;
};

// każdy wzór zwraca jasność piksela względem koloru pola (ujemna = ciemniej)
const PATTERNS = {
    wood(rnd) {
        const warp = cloud(rnd, 3), fine = noise(rnd, 190, 6), tone = noise(rnd, 7, 1);
        return (x, y) => {
            const ring = (x / SIZE * 13 + warp(x, y) * 4) % 1;
            return -34 * Math.pow(ring, 3) + (fine(x, y) - .5) * 30 + (tone(x, y) - .5) * 28;
        };
    },
    marble(rnd) {
        const warp = cloud(rnd, 4), warp2 = cloud(rnd, 6), soft = cloud(rnd, 3);
        return (x, y) => {
            const vein = Math.pow(1 - Math.abs(Math.sin((x + y * .6) / SIZE * 9 + warp(x, y) * 11)), 9);
            const thin = Math.pow(1 - Math.abs(Math.sin((y - x * .4) / SIZE * 15 + warp2(x, y) * 14)), 22);
            return -52 * vein - 30 * thin + (soft(x, y) - .5) * 40;
        };
    },
    stone(rnd) {
        const big = cloud(rnd, 5), grain = noise(rnd, 128);
        return (x, y) => (big(x, y) - .5) * 70 + (grain(x, y) - .5) * 30 + (rnd() > .985 ? 28 : 0);
    },
    leather(rnd) {
        const cell = noise(rnd, 46), crease = noise(rnd, 24), tone = cloud(rnd, 3);
        return (x, y) => -44 * Math.pow(1 - Math.abs(cell(x, y) * 2 - 1), 6) - 18 * Math.pow(1 - Math.abs(crease(x, y) * 2 - 1), 8)
            + (tone(x, y) - .5) * 26 + 6;
    },
    linen(rnd) {
        const across = noise(rnd, 1, 130), along = noise(rnd, 130, 1), grain = noise(rnd, 190);
        return (x, y) => (across(x, y) - .5) * 30 + (along(x, y) - .5) * 30 + (grain(x, y) - .5) * 16
            + ((x % 6 < 3) !== (y % 6 < 3) ? 7 : -7);
    },
    paper(rnd) {
        const stain = cloud(rnd, 4), fibre = noise(rnd, 170, 60), grain = noise(rnd, 192);
        return (x, y) => (stain(x, y) - .55) * 58 + (fibre(x, y) - .5) * 14 + (grain(x, y) - .5) * 14;
    },
    grass(rnd) {
        const blade = noise(rnd, 150, 36), tuft = cloud(rnd, 9), tip = noise(rnd, 170, 48);
        return (x, y) => (blade(x + y * .25, y) - .5) * 74 + (tuft(x, y) - .5) * 44 + (tip(x - y * .3, y) > .74 ? 26 : 0);
    },
    metal(rnd) {
        const brush = noise(rnd, 6, 180), fine = noise(rnd, 40, 192), sheen = noise(rnd, 2, 2);
        return (x, y) => (brush(x, y) - .5) * 34 + (fine(x, y) - .5) * 22 + (sheen(x + y, y) - .5) * 40;
    },
    sand(rnd) {
        const dune = cloud(rnd, 4), grain = noise(rnd, 192);
        return (x, y) => Math.sin(y / SIZE * 44 + dune(x, y) * 12) * 11 + (grain(x, y) - .5) * 40;
    },
    ice(rnd) {
        const frost = cloud(rnd, 6), crack = cloud(rnd, 5);
        return (x, y) => (frost(x, y) - .5) * 46 + 60 * Math.pow(Math.max(0, 1 - Math.abs(crack(x, y) - .5) * 18), 2);
    }
};

const cache = new Map();

export function textureUrl(kind, color, seed) {
    const key = `${kind}|${color}|${seed}`;
    if (!cache.has(key)) {
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = SIZE;
        const ctx = canvas.getContext('2d');
        const img = ctx.createImageData(SIZE, SIZE);
        const shade = PATTERNS[kind](random(seed));
        const base = rgb(color);
        for (let y = 0, i = 0; y < SIZE; y++) {
            for (let x = 0; x < SIZE; x++, i += 4) {
                const d = shade(x, y);
                img.data[i] = base[0] + d; img.data[i + 1] = base[1] + d; img.data[i + 2] = base[2] + d;
                img.data[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
        cache.set(key, canvas.toDataURL('image/jpeg', .9));
    }
    return cache.get(key);
}

// motyw planszy z teksturą; obrazy powstają dopiero przy pierwszym użyciu
export function textured(label, kind, light, dark) {
    const image = (color, seed) => () => textureUrl(kind, color, seed);
    const tiles = [image(light, 11), image(dark, 29)];
    return {
        label, light, dark, textured: true,
        tile: (isDark) => tiles[isDark ? 1 : 0](),
        get lightImg() { return `url("${this.tile(false)}") 0 0 / 300% 300%`; },
        get darkImg() { return `url("${this.tile(true)}") 0 0 / 300% 300%`; }
    };
}
