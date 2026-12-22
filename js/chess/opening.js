// Nazwa debiutu z lokalnej bazy Lichess (assets/openings.tsv, CC0). Działa offline.
let table = null;      // [{ eco, name, sans: [...] }]
let loading = null;

function load() {
    if (!loading) {
        loading = fetch('assets/openings.tsv')
            .then(r => r.ok ? r.text() : Promise.reject(new Error('openings ' + r.status)))
            .then(text => {
                table = text.trim().split('\n').slice(1).map(line => {
                    const [eco, name, pgn] = line.split('\t');
                    return { eco, name, sans: pgn.replace(/\d+\.(\.\.)?/g, ' ').trim().split(/\s+/) };
                });
            })
            .catch(e => { loading = null; console.warn('Opening table unavailable', e); });
    }
    return loading;
}

// Najdłuższy debiut będący prefiksem listy SAN partii
export async function findOpening(sans) {
    await load();
    if (!table || !sans.length) return null;
    let best = null;
    for (const o of table) {
        if (o.sans.length > sans.length || (best && o.sans.length <= best.sans.length)) continue;
        let ok = true;
        for (let i = 0; i < o.sans.length; i++) if (o.sans[i] !== sans[i]) { ok = false; break; }
        if (ok) best = o;
    }
    return best ? { eco: best.eco, name: best.name } : null;
}

export const preloadOpenings = () => { load(); };

export const bare = (san) => san.replace(/[+#!?]+$/, '');

// drzewo ruchów z teorii dla linii zaczynających się od `base`; weight = ile linii przechodzi przez węzeł
export async function openingTree(base) {
    await load();
    if (!table) return null;
    const root = { next: {}, weight: 0, name: '' };
    for (const o of table) {
        if (!base.every((san, i) => bare(o.sans[i] || '') === bare(san))) continue;
        let node = root;
        node.weight++;
        for (const san of o.sans) {
            node = node.next[bare(san)] ||= { next: {}, weight: 0, name: '' };
            node.weight++;
        }
        node.name = o.name;
    }
    return root.weight ? root : null;
}

// wszystkie nazwy z bazy, każda z najkrótszą linią
export async function allOpenings() {
    await load();
    const byName = new Map();
    for (const o of table || []) if (!byName.has(o.name) || o.sans.length < byName.get(o.name).sans.length) byName.set(o.name, o);
    return [...byName.values()];
}
