/* Drawing helpers. Every helper returns an HTML string, so each recorded step is an immutable snapshot. */
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
function fmt(v) {
  if (v === null) return 'none';
  if (v === undefined) return '–';
  if (v === Infinity) return '∞';
  if (v === -Infinity) return '−∞';
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
  if (typeof v === 'boolean') return v ? 'yes' : 'no';
  if (typeof v === 'string') return v === '' ? '""' : v;
  if (v instanceof Set) return '{' + [...v].map(fmt).join(', ') + '}';
  if (Array.isArray(v)) return '[' + v.map(fmt).join(', ') + ']';
  return Object.entries(v).map(([k, x]) => k + ': ' + fmt(x)).join(', ');
}
let SPREAD = 1.22;                 // how far apart the boxes sit: less when several drawings share the page
let DS = {}, WORDS = {};           // what the open entry calls its variables
/* A titled block of the drawing. "big" marks the main picture; the page puts the rest beside it. */
function panel(name, body, note) {
  const title = WORDS[name] || (DS[name] || {}).type || name[0].toUpperCase() + name.slice(1);
  const kind = name === 'operations' ? ' ops' : /<svg|class="lanes/.test(body) ? ' big' : '';
  const bare = name === 'System' || name === 'Messages'; // the picture says it
  return `<section class="panel${kind}">${bare && !note ? '' : '<h3>'}${bare ? '' : `<b>${esc(title)}</b>`}${note ? `<small>${esc(note)}</small>` : ''}${bare && !note ? '' : '</h3>'}${body}</section>`;
}
/* Inputs as plain text, and back: ["ana",9],["ben",1] is shown as "ana 9, ben 1" */
const toText = v => Array.isArray(v) ? v.map(x => Array.isArray(x) ? x.join(' ') : x).join(', ') : String(v);
function fromText(raw, like) {
  const one = (s, l) => { if (typeof l !== 'number') return s; if (s === '' || !Number.isFinite(+s)) throw Error('not a number'); return +s; };
  if (!Array.isArray(like)) return one(raw.trim(), like);
  return raw.replace(/["[\]]/g, '').split(',').map(s => s.trim()).filter(Boolean).map(s => Array.isArray(like[0]) ? like[0].map((l, i) => one(s.split(/\s+/)[i] ?? '', l)) : one(s, like[0]));
}
const EMPTY = '<p class="empty">empty</p>';
const text = v => typeof v === 'string' ? v : fmt(v);

/* Bars or cells in a row. o.lab labels each, o.c gives a class, o.max fixes the scale, o.line draws a limit */
function row(name, a, o = {}) {
  if (!a) return '';
  a = [...a];
  if (!a.length) return panel(name, EMPTY, o.note);
  const max = o.bars ? Math.max(1, o.max || 0, o.line || 0, ...a.map(v => +v || 0)) : 1, H = 92;
  const cells = a.map((v, i) => { const c = (o.c && o.c(i, v)) || ''; return o.bars ? `<div class="bar ${c}"><em>${esc(fmt(v))}</em><i style="height:${Math.max(3, (+v || 0) / max * H)}px"></i></div>` : `<div class="cell ${c}">${esc(fmt(v))}</div>`; }).join('');
  const line = o.bars && o.line ? `<u class="limit" style="bottom:${o.line / max * H}px"></u>` : '';
  const lab = o.lab === false ? '' : `<div class="idx">${a.map((_, i) => `<div>${esc(o.lab ? o.lab(i) : i)}</div>`).join('')}</div>`;
  return panel(name, `<div class="arr" style="--n:${a.length}"><div class="cells">${cells}${line}</div>${lab}</div>`, o.note);
}
/* A list of things: queue, log, results */
function items(name, a, o = {}) {
  if (!a) return '';
  a = [...a];
  const t = (DS[name] || {}).type || '', ends = /queue/i.test(t) ? ['front', 'back'] : null;
  const chips = a.map((v, i) => `<div class="chip ${(o.c && o.c(v, i)) || ''}">${esc(o.t ? o.t(v, i) : fmt(v))}</div>`).join('');
  return panel(name, a.length ? `<div class="chips">${ends ? `<small>${ends[0]}</small>` : ''}${chips}${ends ? `<small>${ends[1]}</small>` : ''}</div>` : EMPTY, o.note);
}
function kv(name, m, o = {}) {
  if (!m) return '';
  const e = m instanceof Map ? [...m] : Object.entries(m);
  return panel(name, e.length ? `<div class="kvs">${e.map(([k, v]) => `<div class="kv ${o.hot !== undefined && String(o.hot) === String(k) ? 'on' : (o.c && o.c(k, v)) || ''}"><b>${esc(fmt(k))}</b><span>${esc(o.t ? o.t(v, k) : fmt(v))}</span></div>`).join('')}</div>` : EMPTY, o.note);
}
/* Table of rows. cols are keys, or [key, heading] */
function tbl(name, cols, rows, o = {}) {
  if (!rows) return '';
  cols = cols.map(c => Array.isArray(c) ? c : [c, c]);
  if (!rows.length) return panel(name, EMPTY, o.note);
  return panel(name, `<div class="wide"><table><thead><tr>${cols.map(c => `<th>${esc(c[1])}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => `<tr class="${(o.c && o.c(r, i)) || ''}">${cols.map(([k]) => `<td class="${(o.cc && o.cc(r, k, i)) || ''}">${esc(r[k] === undefined || r[k] === null || r[k] === '' ? '' : fmt(r[k]))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`, o.note);
}
const svg = (w, h, body, max) => `<svg viewBox="0 0 ${w} ${h}" style="--w:${max || w}px;--min:${Math.min(w * .78, 420)}px" role="img">${body}</svg>`;
const arrow = id => `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z"/></marker>`;

/* Boxes and arrows. T.map holds [id, column, row, label, kind]; T.links the resting lines; T.hot what moves on this step.
   o.s = small text under a box, o.c = class per box. T.down lists boxes that have failed. */
function arch(T, o = {}) {
  const GX = (o.gx || 128) * SPREAD, GY = 102, map = T.map, at = {}, w = l => Math.max(74, l.length * 7.9 + 20);
  const all = T.all || map, cols = Math.max(...all.map(n => n[1])), rows = Math.max(...all.map(n => n[2]));
  for (const [id, x, y, l] of map) at[id] = { x: x * GX + 56, y: y * GY + 26, w: w(l), l };
  // Where a line from a box's centre leaves its border
  const edge = (p, r) => { const dx = r.x - p.x, dy = r.y - p.y, k = Math.min(dx ? (p.w / 2 + 3) / Math.abs(dx) : 9, dy ? 21 / Math.abs(dy) : 9); return [p.x + dx * k, p.y + dy * k]; };
  const hot = T.hot || [], isHot = (a, b) => hot.some(h => h.a === a && h.b === b || h.a === b && h.b === a), down = T.down || [];
  let e = `<defs>${arrow('ah')}</defs>`, top = '';
  for (const l of T.links) { const [a, b] = l.split('>'); if (!at[a] || !at[b] || isHot(a, b)) continue; const [x1, y1] = edge(at[a], at[b]), [x2, y2] = edge(at[b], at[a]); e += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
  hot.forEach((h, i) => {
    if (h.a === h.b || !at[h.a] || !at[h.b]) return;
    const back = hot.some((g, j) => j !== i && g.a === h.b && g.b === h.a), A = at[h.a], B = at[h.b];
    let [x1, y1] = edge(A, B), [x2, y2] = edge(B, A);
    const L = Math.hypot(x2 - x1, y2 - y1) || 1, o1 = back ? 6 : 0, nx = -(y2 - y1) / L * o1, ny = (x2 - x1) / L * o1;
    x1 += nx; x2 += nx; y1 += ny; y2 += ny;
    e += `<line class="on ${h.x ? 'bad' : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#ah)"/><circle class="pkt" r="5" opacity="0"><animateMotion dur=".7s" fill="freeze" path="M${x1} ${y1}L${x2} ${y2}"/><animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.1;.9;1" dur=".7s"/></circle>`;
    if (h.t) {
      const flat = Math.abs(y2 - y1) < 20, k = back ? .4 : .5, px = x1 + (x2 - x1) * k, py = y1 + (y2 - y1) * k;
      let lx = px, ly = py + (back && ny > 0 ? 19 : -9), side = 'middle';
      if (!flat) { // beside the line: on its own side when two lines run together, otherwise above it
        let ux = -(y2 - y1) / L, uy = (x2 - x1) / L;
        if (!back && uy > 0 || !back && !uy && ux < 0) { ux = -ux; uy = -uy; }
        if (!back && Math.abs(ux) > .9 && px > cols * GX * .7) ux = -Math.abs(ux); // a vertical line at the right edge: label on the left
        side = ux > .2 ? 'start' : ux < -.2 ? 'end' : 'middle'; lx = px + ux * 9; ly = py + uy * 11 + (Math.abs(ux) > .9 ? 13 : 4);
      }
      top += `<text class="sub hotl" style="text-anchor:${side}" x="${lx}" y="${ly}">${esc(h.t)}</text>`;
    }
  });
  let n = '';
  for (const [id, , , l, kind] of map) {
    const p = at[id], bad = down.includes(id), cls = (o.c && o.c(id)) || (bad ? 'bad' : hot.some(h => h.b === id) ? 'on' : hot.some(h => h.a === id) ? 'cmp' : ''), x = p.x - p.w / 2, y = p.y - 18;
    const shape = kind === 'db' ? `<path d="M${x} ${y + 3}v30a${p.w / 2} 5 0 0 0 ${p.w} 0v-30"/><ellipse cx="${p.x}" cy="${y + 3}" rx="${p.w / 2}" ry="5"/>` : `<rect x="${x}" y="${y}" width="${p.w}" height="36" rx="${kind === 'user' ? 18 : 7}" ${kind === 'out' ? 'stroke-dasharray="5 4"' : ''}/>` + (kind === 'queue' ? `<path class="q" d="M${x + p.w - 7} ${y}v36M${x + p.w - 13} ${y}v36"/>` : '');
    const s = o.s && o.s(id);
    n += `<g class="nd ${cls}">${shape}<text x="${p.x - (kind === 'queue' ? 5 : 0)}" y="${p.y + (kind === 'db' ? 8 : 5)}">${esc(l)}</text>${bad ? `<path class="x" d="M${x} ${y}L${x + p.w} ${y + 36}"/>` : ''}${s !== undefined && s !== '' && s !== null && s !== false ? `<text class="sub" x="${p.x}" y="${p.y + 33}">${esc(s)}</text>` : ''}</g>`;
  }
  const W = cols * GX + 116;
  return panel(o.name || 'System', `<div class="wide">${svg(W, rows * GY + 66, e + n + top)}</div>`, o.note);
}
/* Sequence diagram that grows as messages are recorded */
function seq(T, o = {}) {
  const A = T.actors, G = A.length > 3 ? 132 : A.length > 2 ? 176 : 270, all = T.msgs, m = all.slice(-(o.n || 8)), half = l => Math.max(46, l.length * 4.2 + 6), pad = Math.max(half(A[0][1]), half(A[A.length - 1][1])) + 2, X = Object.fromEntries(A.map((a, i) => [a[0], i * G + pad])), RH = 31, h = 52 + m.length * RH;
  let s = `<defs>${arrow('as')}</defs>`;
  for (const [id, l] of A) s += `<line class="life" x1="${X[id]}" y1="34" x2="${X[id]}" y2="${h}"/><g class="nd"><rect x="${X[id] - half(l)}" y="4" width="${2 * half(l)}" height="28" rx="7"/><text x="${X[id]}" y="23">${esc(l)}</text></g>`;
  m.forEach((g, i) => {
    const y = 62 + i * RH, now = g.step === T.step, c = (now ? 'on' : '') + (g.x ? ' bad' : ''), x1 = X[g.a], x2 = X[g.b], d = x2 > x1 ? 1 : -1;
    if (g.a === g.b) { s += `<g class="nd ${now ? 'on' : ''}"><rect x="${x1 - 5}" y="${y - 9}" width="10" height="14" rx="3"/></g><text class="sub ${now ? 'hotl' : ''}" style="text-anchor:${x1 > (A.length - 1) * G / 2 + pad ? 'end' : 'start'}" x="${x1 + (x1 > (A.length - 1) * G / 2 + pad ? -10 : 10)}" y="${y + 3}">${esc(g.t)}</text>`; return; }
    s += `<line class="${c}" x1="${x1}" y1="${y}" x2="${g.x ? (x1 + x2) / 2 : x2 - d * 2}" y2="${y}" marker-end="url(#as)"/>${g.x ? `<path class="cross" d="M${(x1 + x2) / 2 + d * 8 - 5} ${y - 5}l10 10m0 -10l-10 10"/>` : ''}<text class="sub ${now ? 'hotl' : ''}" x="${g.x ? x1 * .72 + x2 * .28 : (x1 + x2) / 2}" y="${y - 6}">${esc(g.t)}</text>`;
  });
  const cut = all.length - m.length;
  return panel(o.name || 'Messages', `<div class="wide">${svg((A.length - 1) * G + 2 * pad, h + 4, s)}</div>`, cut ? `${cut} earlier message${cut > 1 ? 's' : ''} not shown` : o.note);
}
/* Rows of events on a shared time axis. rows: [label, [[start, end, text, class], ...]] */
function lanes(name, rows, o = {}) {
  const all = rows.flatMap(r => r[1]), lo = o.lo ?? 0, hi = Math.max(lo + 1, o.hi ?? Math.max(...all.map(e => e[1] ?? e[0]))), P = t => 1.5 + Math.max(0, Math.min(97, (t - lo) / (hi - lo) * 97));
  const body = rows.map(([l, ev]) => `<b>${esc(l)}</b><div class="lane">${ev.map(([a, b, t, c]) => b === null || b === undefined ? `<i class="dot ${c || ''}" style="left:${P(a)}%" title="${esc(t || a)}"></i>` : `<i class="span ${c || ''}" style="left:${P(a)}%;width:${Math.max(1, P(b) - P(a))}%">${esc(t || '')}</i>`).join('')}${o.now !== undefined ? `<i class="nowl" style="left:${P(o.now)}%"></i>` : ''}</div>`).join('');
  const n = o.ticks || 4, ticks = Array.from({ length: n + 1 }, (_, i) => `<span>${esc(fmt(hi - lo >= 8 ? Math.round(lo + (hi - lo) * i / n) : Math.round((lo + (hi - lo) * i / n) * 10) / 10))}</span>`).join('');
  return panel(name, `<div class="lanes">${body}<b></b><div class="axis">${ticks}</div></div>`, o.note ?? o.unit);
}
/* Hash ring from 0 to 100. nodes and keys: {p, t, c} */
function ring(name, nodes, keys, o = {}) {
  const R = 92, cx = 190, cy = 132, P = (p, r) => { const a = p / 100 * 2 * Math.PI - Math.PI / 2; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
  let s = `<circle class="ringl" cx="${cx}" cy="${cy}" r="${R}"/>`;
  if (o.arc && o.arc[0] !== o.arc[1]) { const [a, b] = o.arc, [x1, y1] = P(a, R), [x2, y2] = P(b, R), d = (b - a + 100) % 100; s += `<path class="arc" d="M${x1} ${y1}A${R} ${R} 0 ${d > 50 ? 1 : 0} 1 ${x2} ${y2}"/>`; }
  let near = -99, deep = false;
  for (const k of [...keys].sort((a, b) => a.p - b.p)) { deep = k.p - near < 6 && !deep; near = k.p; const [x, y] = P(k.p, R), [a, b] = P(k.p, R - (deep ? 40 : 20)); s += `<g class="nd ${k.c || ''}"><circle cx="${x}" cy="${y}" r="5"/></g><text class="sub" x="${a}" y="${b + 4}">${esc(k.t)}</text>`; }
  for (const n of nodes) { const [x, y] = P(n.p, R), [a, b] = P(n.p, R + 27); s += `<g class="nd ${n.c || ''}"><circle cx="${x}" cy="${y}" r="9"/></g><text x="${a}" y="${b + 5}">${esc(n.t)}</text>`; }
  return panel(name, svg(380, 268, s, 420), o.note);
}
/* Any rooted tree: {label, kids, cls} */
function gtree(name, root, o = {}) {
  if (!root) return '';
  const H = o.h || 58, wide = t => Math.max(30, String(t.label).length * 7.6 + 16);
  let x = 4, deep = 0, e = '', n = '';
  const place = (t, d) => {
    deep = Math.max(deep, d);
    const xs = t.kids.map(c => place(c, d + 1)), tw = wide(t);
    let cx; if (xs.length) cx = (xs[0][0] + xs[xs.length - 1][0]) / 2; else { cx = x + tw / 2; x += tw + 10; }
    const y = d * H + 18, c = (o.c && o.c(t)) || t.cls || '';
    t.kids.forEach((k, i) => { e += `<line x1="${cx}" y1="${y + 14}" x2="${xs[i][0]}" y2="${xs[i][1] - 14}" class="${o.path && o.path(k) ? 'on' : ''}"/>`; });
    n += `<g class="nd ${c}"><rect x="${cx - tw / 2}" y="${y - 14}" width="${tw}" height="28" rx="6"/><text x="${cx}" y="${y + 5}">${esc(t.label)}</text></g>`;
    return [cx, y];
  };
  place(root, 0);
  return panel(name, `<div class="wide">${svg(Math.max(x, 90), deep * H + 38, e + n)}</div>`, o.note);
}
const ops = (list, T) => items('operations', list, { c: (v, i) => i === T.i ? 'on' : i < T.i ? 'dim' : '' });
const opsOk = (list, re, n = 12) => list.length > 0 && list.length <= n && list.every(o => re.test(o));
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;

/* Run one entry on one input and record every step.
   A note may start with [a>b:label; c>d:label]: those messages move on this step. "a!b" means the message is lost. */
const moves = (s, step) => s.split('; ').map(p => { const [, a, d, b, t] = p.match(/^(\w+)([>!])(\w+)(?::(.*))?$/); return { a, b, t: t || '', x: d === '!', step }; });
const MAX_STEPS = 600;
function trace(a, input) {
  DS = Object.fromEntries(a.parts.map(([n, type]) => [n, { type }])); WORDS = a.words;
  const steps = [], T = { map: a.map, links: a.links, actors: a.actors, msgs: [], hot: [], down: [], step: 0 };
  const $ = (line, note, get) => {
    if (steps.length >= MAX_STEPS) throw new RangeError('too many steps');
    const v = {};
    for (const k in get) try { v[k] = get[k](); if (v[k] === globalThis || typeof v[k] === 'function' || (v[k] && typeof v[k] === 'object' && v[k] === globalThis[k])) v[k] = undefined; } catch { /* not in scope on this line */ }
    note = note.replace(/(\d+)((?: [A-Za-z][A-Za-z-]*)+)\(s\)/g, (z, n, w) => n + w + (n === '1' ? '' : 's'));
    note = note.replace(/\b(ana|ben|cat|zoe|kim|max|star)\b(?![^[]*\])/g, w => w[0].toUpperCase() + w.slice(1));
    const m = note.match(/^\[(\w+[>!]\w+[^\]]*)\]\s*/);
    T.step++; T.hot = [];
    if (m) { note = note.slice(m[0].length); T.hot = moves(m[1], T.step); T.msgs.push(...T.hot); }
    const vars = a.show.filter(k => v[k] !== undefined && (v[k] === null || typeof v[k] !== 'object')).map(k => [k, fmt(v[k])]);
    const parts = a.view(v, T).filter(Boolean);
    steps.push({ line, note, vars, moves: T.hot, parts, html: parts.join('') });
  };
  const result = a.run(JSON.parse(JSON.stringify(input)), $, T);
  return { steps, result };
}
/* One stage of a design: the boxes so far, the new ones marked, and what moves now */
function design(b, n) {
  const on = new Set(), links = new Set(); let fresh = new Set(), hot = [];
  b.stages.slice(0, n + 1).forEach((s, i) => {
    for (const d of s.drop) if (d.includes('>')) links.delete(d); else { on.delete(d); for (const l of links) if (l.split('>').includes(d)) links.delete(l); }
    fresh = new Set(); hot = moves(s.flow, i);
    for (const h of hot) { for (const x of [h.a, h.b]) if (!on.has(x)) { on.add(x); fresh.add(x); } if (!links.has(h.b + '>' + h.a)) links.add(h.a + '>' + h.b); }
  });
  return arch({ all: b.nodes, map: b.nodes.filter(x => on.has(x[0])), links: [...links], hot, down: hot.filter(h => h.x).map(h => h.b) }, { gx: 130, c: id => n && fresh.has(id) ? 'on' : ' ' });
}
