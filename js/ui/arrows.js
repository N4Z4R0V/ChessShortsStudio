// Warianty strzałki ostatniego ruchu. Rysowane w SVG, jedno pole ma 12,5 jednostki.
const NS = 'http://www.w3.org/2000/svg';

export const ARROW_STYLES = [
    ['classic', 'Klasyczna'], ['thin', 'Cienka'], ['thick', 'Gruba'], ['tapered', 'Klin'], ['outline', 'Z obwódką'], ['neon', 'Neon'],
    ['dashed', 'Przerywana'], ['dots', 'Kropkowana'], ['flow', 'Płynące kreski'], ['chevrons', 'Grot za grotem'],
    ['curve', 'Łuk'], ['knight', 'Kątowa dla skoczka'], ['draw', 'Rysowana'], ['circles', 'Kółka']
];

const WIDTH = { thin: 1.1, thick: 3.6, neon: 3 };
const DASH = { dashed: '3 3.2', dots: '0.1 4', flow: '3 3' };

function node(svg, tag, attrs, cls = '') {
    const n = document.createElementNS(NS, tag);
    n.setAttribute('class', 'arrow-part ' + cls);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    svg.append(n);
    return n;
}

const unit = (from, to) => { const x = to.x - from.x, y = to.y - from.y, l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, len: l }; };
const at = (p, d, k, side = 0) => ({ x: p.x + d.x * k - d.y * side, y: p.y + d.y * k + d.x * side });
const pts = (list) => list.map(p => `${p.x},${p.y}`).join(' ');

function head(svg, tip, dir, size) {
    node(svg, 'polygon', { points: pts([tip, at(tip, dir, -size, size * .62), at(tip, dir, -size, -size * .62)]) }, 'arrow-head');
}

// a, b: środki pól startowego i docelowego
export function drawArrow(svg, a, b, style = 'classic') {
    svg.querySelectorAll('.arrow-part').forEach(n => n.remove());
    if (!a || !b) return;
    const straight = unit(a, b);
    const tip = at(b, straight, 2);

    if (style === 'tapered') {
        const base = at(tip, straight, -6);
        node(svg, 'polygon', { points: pts([at(a, straight, 0, .5), at(base, straight, 0, 2.2), at(base, straight, 0, 4.2), tip, at(base, straight, 0, -4.2), at(base, straight, 0, -2.2), at(a, straight, 0, -.5)]) }, 'arrow-head');
        return;
    }
    if (style === 'circles') {
        const count = Math.max(2, Math.round(straight.len / 6));
        for (let i = 0; i <= count; i++) {
            const p = at(a, straight, straight.len * i / count);
            node(svg, 'circle', { cx: p.x, cy: p.y, r: .7 + 1.9 * i / count }, 'arrow-head arrow-bead').style.animationDelay = `${i * 70}ms`;
        }
        return;
    }
    if (style === 'chevrons') {
        const count = Math.max(2, Math.floor(straight.len / 5));
        for (let i = 1; i <= count; i++) {
            const p = at(a, straight, straight.len * i / count);
            node(svg, 'polyline', { points: pts([at(p, straight, -3, 3), p, at(p, straight, -3, -3)]), 'stroke-width': 1.7 }, 'arrow-line arrow-bead').style.animationDelay = `${i * 90}ms`;
        }
        return;
    }

    // linia (prosta, łuk albo kąt skoczka) z grotem
    const dx = Math.abs(b.x - a.x), dy = Math.abs(b.y - a.y);
    const isKnight = Math.abs(dx * dy - 312.5) < 1 && Math.abs(dx + dy - 37.5) < 1;
    let bend = null;
    if (style === 'curve') bend = at(a, straight, straight.len / 2, -straight.len * .28);
    else if (style === 'knight' && isKnight) bend = dx > dy ? { x: b.x, y: a.y } : { x: a.x, y: b.y };
    const dir = bend ? unit(bend, b) : straight;
    const end = at(b, dir, 2);
    const stop = at(end, dir, -4);
    const d = !bend ? `M${a.x} ${a.y} L${stop.x} ${stop.y}`
        : style === 'curve' ? `M${a.x} ${a.y} Q${bend.x} ${bend.y} ${stop.x} ${stop.y}`
            : `M${a.x} ${a.y} L${bend.x} ${bend.y} L${stop.x} ${stop.y}`;
    const width = WIDTH[style] || 2.2;
    const size = style === 'thin' ? 4 : style === 'thick' ? 7 : 5.5;
    const line = (w, cls, extra = {}) => node(svg, 'path', { d, 'stroke-width': w, ...extra }, 'arrow-line ' + cls);

    if (style === 'outline') { line(width + 1.6, 'arrow-edge'); head(svg, end, dir, size + 1); svg.lastChild.classList.add('arrow-edge'); }
    if (style === 'neon') { line(width, 'arrow-neon'); head(svg, end, dir, size); line(.9, 'arrow-core'); return; }
    const main = line(width, style === 'flow' ? 'arrow-flow' : style === 'draw' ? 'arrow-draw' : '', DASH[style] ? { 'stroke-dasharray': DASH[style] } : {});
    if (style === 'draw') main.setAttribute('pathLength', '100');
    head(svg, end, dir, size);
    if (style === 'draw') svg.lastChild.classList.add('arrow-late');
}
