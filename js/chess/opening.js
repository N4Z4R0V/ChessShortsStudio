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
