/* The page: a map of the system, topic pages that run their options, and designs that are built up in stages. */
{
const $ = id => document.getElementById(id), root = document.documentElement, main = $('main');
const save = (k, v) => { try { localStorage.setItem('sdv-' + k, v); } catch { /* storage may be blocked */ } };
const load = k => { try { return localStorage.getItem('sdv-' + k); } catch { return null; } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const byId = id => TOPICS.find(t => t.id === id);
const link = t => `<a href="#${t.id}">${esc(t.name)}</a>`;
const li = a => a.map(x => `<li>${x}</li>`).join('');
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/* ---- The system ---- */
const PARTS = {  // id: [name, x, y, label x, label y, anchor, what it is]
  client: ['Browser or phone', 74, 250, 74, 292, 'middle', 'It retries when something fails, and it holds the login token.'],
  network: ['Network', 192, 250, 192, 292, 'middle', 'Every round trip takes time, however fast your servers are.'],
  cdn: ['CDN edge', 340, 112, 340, 78, 'middle', 'Copies of files and pages, kept close to the people who read them.'],
  balancer: ['Load balancer', 310, 250, 318, 215, 'middle', 'It spreads requests over the servers, and hides the ones that die.'],
  gateway: ['API gateway', 430, 250, 434, 215, 'middle', 'The front door. It turns traffic away before that traffic costs you anything.'],
  app: ['App servers', 550, 250, 526, 292, 'end', 'Your own service. What it calls may be slow, down, or called twice.'],
  live: ['Live connections', 310, 390, 336, 396, 'start', 'Connections that stay open, so that the server can speak first.'],
  cache: ['Cache', 640, 112, 640, 78, 'middle', 'It answers from memory. The hard part is knowing when an answer is old.'],
  database: ['Database', 700, 250, 672, 292, 'end', 'The source of truth. Find rows quickly, and change them safely.'],
  shards: ['Copies and shards', 700, 390, 700, 432, 'middle', 'More than one machine holds the data. Copies must agree, and pieces must stay even.'],
  queue: ['Queue and workers', 550, 370, 524, 376, 'end', 'Work that can wait. A queue absorbs bursts and retries what fails.'],
  services: ['Other services', 550, 480, 576, 486, 'start', 'One action that spans several systems, with no shared transaction.'],
  files: ['File storage', 490, 112, 490, 78, 'middle', 'Large files, kept away from your servers and your database.'],
};
const PATHS = {  // id: [name, line, stops, what happens]
  read: ['Read', 'M74 241H562L631 172V130Q631 112 649 112H656L691 147V250', 'client network balancer gateway app cache database', 'Someone opens a page. The cache answers most of these requests, and the database sees the rest.'],
  write: ['Write', 'M74 250H700V390', 'client network balancer gateway app database shards', 'Someone saves something. It has to reach the database, and then every copy of it.'],
  live: ['Live updates', 'M74 259H295Q310 259 310 274V390', 'client network balancer live', 'The server has news. It sends it over a connection that is already open.'],
  work: ['Background work', 'M550 250V480', 'app queue services', 'Slow jobs wait in a queue, so that the person who asked does not have to.'],
  files: ['Files', 'M74 232H206L326 112H490', 'client network cdn files', 'Large files skip your servers. They come from storage, through a copy nearby.'],
};
const inPart = p => TOPICS.filter(t => t.part === p);
const QUESTIONS = TOPICS.filter(t => t.kind === 'question');
const lines = (path, cls = '') => Object.entries(PATHS).map(([k, p]) => `<path class="way ${cls && path && path !== k ? 'off' : ''}" style="--c:var(--${k})" d="${p[1]}"/>`).join('');
let part = 'cache', path = '';

function sign(p) {
  return `<h2>${PARTS[p][0]}</h2><p>${PARTS[p][6]}</p><ul>${inPart(p).map(t => `<li><a href="#${t.id}">${esc(t.name)}<small>${esc(t.gain[0])}</small></a></li>`).join('')}</ul>`;
}
function map() {
  const on = path && PATHS[path][2].split(' ');
  $('map').innerHTML = lines(path, 'map') + Object.entries(PARTS).map(([k, [n, x, y, lx, ly, a]]) => `<a href="#part/${k}" class="${on && !on.includes(k) ? 'off' : ''}" ${k === part ? 'aria-current="true"' : ''} aria-label="${n}, ${inPart(k).length} ideas"><circle class="st" cx="${x}" cy="${y}" r="19"/><text class="n" x="${x}" y="${y + 6}">${inPart(k).length}</text><text x="${lx}" y="${ly}" text-anchor="${a}">${n}</text></a>`).join('')
    + (path && !calm.matches ? `<circle class="train" r="9"><animateMotion dur="${1.2 + PATHS[path][2].split(' ').length * .45}s" repeatCount="indefinite" path="${PATHS[path][1]}"/></circle>` : '');
  for (const b of $('paths').children) b.setAttribute('aria-pressed', b.dataset.p === path);
  $('says').textContent = path ? PATHS[path][3] : 'Each number says how many ideas live there. Choose a path to follow one kind of request.';
  $('sign').innerHTML = sign(part);
  const way = PATHS[path || 'read'][2].split(' ');
  $('stops').style.setProperty('--c', `var(--${path || 'read'})`);
  $('stops').innerHTML = way.map(k => `<li><button data-s="${k}" aria-expanded="${k === part}">${PARTS[k][0]}<small>${inPart(k).length} ideas</small></button>${k === part ? `<div class="sign">${sign(k)}</div>` : ''}</li>`).join('').replace(/>1 ideas/g, '>1 idea');
}
function home() {
  main.innerHTML = `<section class="band" id="hero">
    <div class="intro"><h1>Follow a request through the system</h1><p>Pick a part to see what goes wrong there, and the ideas that fix it.</p></div>
    <div><div id="paths" role="group" aria-label="Paths">${Object.entries(PATHS).map(([k, p]) => `<button data-p="${k}" style="--c:var(--${k})">${p[0]}</button>`).join('')}</div><p id="says" aria-live="polite"></p>
      <svg id="map" viewBox="0 48 770 460" role="group" aria-label="Map of a system"></svg><ul id="stops"></ul></div>
    <aside class="sign" id="sign" aria-live="polite"></aside></section>
  <section class="band grey" id="questions"><h2>Build a design, one problem at a time</h2>
    <div class="qs">${QUESTIONS.map(t => { const [a, b] = t.name.split(': '); return `<a href="#${t.id}"><b>${esc(b ? a : t.name)}</b><i>${t.build.stages.length} steps</i><span>${esc(b ? b[0].toUpperCase() + b.slice(1) : t.gain[0])}</span></a>`; }).join('')}</div></section>
  <section class="band" id="ideas"><h2>All ideas, by where they live</h2>
    <div class="cols">${Object.keys(PARTS).map(p => `<section><h3>${PARTS[p][0]}</h3>${inPart(p).map(link).join('')}</section>`).join('')}</div></section>`;
  $('paths').onclick = e => { const b = e.target.closest('button'); if (!b) return; path = path === b.dataset.p ? '' : b.dataset.p; if (path && !PATHS[path][2].split(' ').includes(part)) part = PATHS[path][2].split(' ').at(-1); map(); };
  $('stops').onclick = e => { const b = e.target.closest('button'); if (b) { part = part === b.dataset.s ? '' : b.dataset.s; if (!part) { const s = $('stops').querySelector('.sign'); s.remove(); b.setAttribute('aria-expanded', false); } else map(); } };
  map();
}

/* ---- The stage: runs one option, or all of them on the same traffic ---- */
let topic, runs = [], mode = 0, at = 0, len = 1, timer = 0;
const wideEnough = () => innerWidth >= 960;
/* Options can be compared when only a choice or a number differs, not the traffic itself */
const comparable = t => t.examples.length > 1 && t.examples.every(e => Object.entries(e).every(([k, v]) => same(v, t.examples[0][k]) || k in t.pick || typeof v === 'number'));

const ICON = { first: 'M3 3h3v14H3zM17 3v14L7 10z', prev: 'M14 3v14L4 10z', next: 'M6 3v14l10-7z', play: 'M5 2v16l13-8z', pause: 'M4 3h4v14H4zM12 3h4v14h-4z', again: 'M10 3a7 7 0 1 0 7 7h-2.6A4.4 4.4 0 1 1 10 5.6V9l5-4.4L10 0z' };
const icon = k => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;
const stage = () => `<div id="opts" role="group" aria-label="Options"></div>
  <div id="runs"></div>
  <div id="ctl"><button id="go"></button><button id="first" aria-label="Back to start">${icon('first')}</button><button id="prev" aria-label="Previous step">${icon('prev')}</button><button id="next" aria-label="Next step">${icon('next')}</button>
    <input id="seek" type="range" min="0" value="0" aria-label="Step"><span id="count"></span>
    <select id="rate" aria-label="Speed"><option value=".5">Slow</option><option value="1">Normal</option><option value="2">Fast</option></select></div>
  <div id="key"><span><i style="--c:var(--on)"></i>happening now</span><span><i style="--c:var(--cmp)"></i>sent it, or was used</span><span><i style="--c:var(--ok)"></i>good, or done</span><span><i style="--c:var(--bad)"></i>problem</span><span><i style="--c:var(--dim)"></i>past, or not used</span></div>
  <details class="more" id="all-steps"><summary>Read every step</summary><ol id="steps"></ol></details>
  <details class="more" id="own"><summary>Try your own numbers</summary><form id="try" autocomplete="off"></form><p id="err" role="alert"></p></details>`;

function options() {
  const n = topic.examples.length;
  $('opts').innerHTML = (comparable(topic) ? `<button id="all" data-m="all"><b>Compare</b><span>${n === 2 ? 'Both' : 'All ' + n} at once</span></button>` : '')
    + topic.examples.map((_, i) => `<button data-m="${i}"><b>${esc(topic.labels[i])}</b><span>${esc(topic.outcomes[i])}</span></button>`).join('')
    + (mode === 'own' ? '<button data-m="own"><b>Your own</b><span>Numbers from the form below</span></button>' : '');
  for (const b of $('opts').children) b.setAttribute('aria-pressed', b.dataset.m === String(mode));
}
const make = (vals, i) => { const t = trace(topic, vals); if (!t.steps.length) throw Error('empty'); return { steps: t.steps, label: i === undefined ? 'Your own' : topic.labels[i], out: i === undefined ? '' : topic.outcomes[i], vals }; };
function choose(m, vals) {
  stop();
  SPREAD = innerWidth < 700 || m === 'all' && topic.examples.length === 3 ? .9 : m === 'all' ? 1.08 : 1.22;
  runs = m === 'all' ? topic.examples.map(make) : [m === 'own' ? make(vals) : make(topic.examples[m], +m)];
  mode = m; at = 0; len = Math.max(...runs.map(r => r.steps.length));
  options();
  $('runs').className = m === 'all' ? 'many n' + runs.length : 'solo';
  $('runs').innerHTML = runs.map(r => `<article class="run">${m === 'all' ? `<header><b>${esc(r.label)}</b><span>${esc(r.out)}</span></header>` : ''}<p class="note"></p><div class="vars" ${topic.show.length ? '' : 'hidden'}></div><div class="pic"></div></article>`).join('');
  $('seek').max = len - 1;
  $('all-steps').hidden = m === 'all';
  $('steps').innerHTML = m === 'all' ? '' : runs[0].steps.map((s, i) => `<li><button data-i="${i}"><span>${esc(s.note)}</span></button></li>`).join('');
  if (m !== 'all') form(runs[0].vals); else form(topic.examples[0]);
  show(0);
}
function show(i) {
  const old = at; at = Math.max(0, Math.min(len - 1, i));
  runs.forEach((r, k) => {
    const el = $('runs').children[k], n = Math.min(at, r.steps.length - 1), s = r.steps[n], before = old < at && n ? Object.fromEntries(r.steps[n - 1].vars) : null;
    el.classList.toggle('end', n === r.steps.length - 1);
    if (r.shown === n) return;
    r.shown = n;
    const [note, vars, pic] = el.querySelectorAll('.note,.vars,.pic');
    note.textContent = s.note;
    vars.innerHTML = s.vars.map(([v, x]) => `<span class="${before && before[v] !== x ? 'new' : ''}">${esc(topic.words[v])} <b>${esc(x)}</b></span>`).join('');
    const ops = s.parts.filter(p => p.includes('panel ops')), big = s.parts.filter(p => p.includes('panel big')), side = s.parts.filter(p => !ops.includes(p) && !big.includes(p));
    pic.className = 'pic' + (big.length && side.length ? ' has' : '');
    pic.innerHTML = (ops.length ? `<div style="grid-column:1/-1">${ops.join('')}</div>` : '') + (big.length ? `<div>${big.join('')}</div>` : '') + (side.length ? `<div>${side.join('')}</div>` : '');
  });
  for (const b of $('steps').querySelectorAll('[aria-current]')) b.removeAttribute('aria-current');
  const cur = $('steps').querySelector(`[data-i="${at}"]`); if (cur) cur.setAttribute('aria-current', 'step');
  $('seek').value = at; $('count').textContent = `${at + 1} of ${len}`;
  $('prev').disabled = !at; $('next').disabled = at === len - 1;
  if (!timer) face();
}
function face() { const k = timer ? 'pause' : at === len - 1 ? 'again' : 'play'; $('go').innerHTML = icon(k) + { pause: 'Pause', again: 'Again', play: 'Play' }[k]; }
function stop() { clearTimeout(timer); timer = 0; if ($('go')) face(); }
/* Longer notes stay longer */
const wait = () => Math.min(4200, 900 + 26 * Math.max(...runs.map(r => at < r.steps.length ? r.steps[at].note.length : 0))) / +$('rate').value;
function tick() { if (at >= len - 1) return stop(); show(at + 1); timer = setTimeout(tick, wait()); face(); }
function toggle() { if (timer) return stop(); if (at === len - 1) show(0); timer = setTimeout(tick, 500); face(); }
const go = i => { stop(); show(i); };

const said = v => v === true ? 'Yes' : v === false ? 'No' : String(v);
function form(vals) {
  $('err').textContent = '';
  $('try').innerHTML = Object.entries(vals).map(([k, v]) => topic.pick[k]
    ? `<label>${esc(topic.words[k])}<select id="in-${k}">${topic.pick[k].map((o, i) => `<option value="${i}" ${o === v ? 'selected' : ''}>${esc(said(o))}</option>`).join('')}</select></label>`
    : `<label class="${toText(v).length > 14 ? 'wide' : ''}">${esc(topic.words[k])}<input id="in-${k}" value="${esc(toText(v))}" spellcheck="false"></label>`).join('') + '<button class="btn">Run it</button>';
}
/* Turn what was typed into values of the same shape as the examples */
function read() {
  const out = {};
  for (const [k, like] of Object.entries(topic.examples[0])) {
    if (topic.pick[k]) { out[k] = topic.pick[k][+$('in-' + k).value]; continue; }
    const raw = $('in-' + k).value, name = topic.words[k];
    if (typeof like === 'string') { if (raw.length > 40) throw Error(`${name}: use at most 40 characters.`); out[k] = raw.trim() && raw; continue; }
    try { out[k] = fromText(raw, like); } catch { throw Error(`${name}: write it like "${toText(like)}".`); }
    const all = [out[k]].flat(2);
    if (!all.length || (Array.isArray(out[k]) && out[k].length > 14)) throw Error(`${name}: use 1 to 14 items.`);
    if (all.some(x => typeof x === 'number' ? Math.abs(x) > 99999 : x.length > 60)) throw Error(`${name}: that is too large to draw.`);
  }
  const c = topic.check(out);
  if (c !== true) throw Error(c + '.');
  return out;
}
function wire() {
  $('opts').onclick = e => { const b = e.target.closest('button'); if (b && b.dataset.m !== 'own') choose(b.dataset.m === 'all' ? 'all' : +b.dataset.m); };
  $('go').onclick = toggle; $('first').onclick = () => go(0); $('prev').onclick = () => go(at - 1); $('next').onclick = () => go(at + 1);
  $('seek').oninput = e => go(+e.target.value);
  $('rate').value = load('rate') || '1'; if (!$('rate').value) $('rate').value = '1';
  $('rate').onchange = e => save('rate', e.target.value);
  $('steps').onclick = e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); };
  $('try').onsubmit = e => {
    e.preventDefault();
    try { const v = read(), i = topic.examples.findIndex(x => same(x, v)); if (i < 0) choose('own', v); else choose(i); }
    catch (x) { $('err').textContent = x instanceof RangeError ? 'This takes too many steps to show. Try smaller numbers.' : x.message; return; }
    $('opts').scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  };
}

/* ---- Topic and question pages ---- */
const list = (h, a, cls = '') => a.length ? `<div class="${cls}"><h2>${h}</h2><ul>${li(a)}</ul></div>` : '';
const near = t => { const i = TOPICS.indexOf(t), p = TOPICS[i - 1], n = TOPICS[i + 1], ok = x => x && x.kind === t.kind; return `<nav id="near" aria-label="Neighbours">${ok(p) ? `<a href="#${p.id}">Previous: ${esc(p.name)}</a>` : '<span></span>'}${ok(n) ? `<a href="#${n.id}">Next: ${esc(n.name)}</a>` : ''}</nav>`; };
const deal = t => `<div class="deal"><div class="get"><h2>You gain</h2><b>${esc(t.gain[0])}</b><p>${esc(t.gain[1])}</p></div><div class="pay"><h2>You pay</h2><b>${esc(t.cost[0])}</b><p>${esc(t.cost[1])}</p></div></div>`;
const say = t => `<div><h2>How to say it</h2><p class="say">${esc(t.say.replace(/^"(.*)"$/, '\u201c$1\u201d'))}</p></div>`;
const trap = t => `<div class="trap"><h2>Watch out</h2><p>${esc(t.trap)}</p></div>`;

function page(t) {
  const used = QUESTIONS.filter(q => q.topics.includes(t.id) || q.build.stages.some(s => s.see.includes(t.id)));
  main.innerHTML = `<section class="band"><div id="top"><div><a class="where" href="#part/${t.part}">${PARTS[t.part][0]}</a><h1>${esc(t.name)}</h1></div>
      <figure aria-hidden="true"><svg id="mini" viewBox="40 90 690 412">${lines()}${Object.entries(PARTS).map(([k, p]) => `<circle class="${k === t.part ? 'here' : ''}" cx="${p[1]}" cy="${p[2]}" r="${k === t.part ? 30 : 13}"/>`).join('')}</svg></figure></div>
    <div class="two"><div><h2>Without it</h2><p>${esc(t.naive)}</p></div><div><h2>The idea</h2><p>${esc(t.idea)}</p></div></div></section>
  <section class="band grey">${stage()}</section>
  <section class="band">${deal(t)}<div class="facts">${say(t)}${trap(t)}${list('Reach for it when', t.use.map(esc))}${list('Numbers and facts', t.nums.map(esc))}${list('Related ideas', t.also.map(byId).map(link))}${list('Designs that use it', used.map(link))}</div>${near(t)}</section>`;
  wire(); choose(comparable(t) && wideEnough() ? 'all' : 0);
}
let step = 0;
function build() {
  const b = topic.build, s = b.stages[step], n = b.stages.length;
  $('rail').innerHTML = b.stages.map((x, i) => `<li class="${i < step ? 'past' : ''}"><button data-i="${i}" ${i === step ? 'aria-current="step"' : ''} aria-label="Step ${i + 1}: ${esc(x.name)}"><i>${i + 1}</i><span>${esc(x.name)}</span></button></li>`).join('');
  WORDS = topic.words; SPREAD = innerWidth < 700 ? .95 : 1.22;
  $('plan').innerHTML = `<h3>${esc(s.name)}</h3>${design(b, step)}<div class="whyhow"><div class="${step ? 'bad' : ''}"><h4>${step ? 'What breaks' : 'What is needed'}</h4><p>${esc(s.why)}</p></div><div class="good"><h4>${step ? 'What to add' : 'The first design'}</h4><p>${esc(s.how)}</p></div></div>
    ${s.see.length ? `<p class="see">See it work: ${s.see.map(byId).map(link).join(' ')}</p>` : ''}
    <div id="turn"><button class="btn" id="back" ${step ? '' : 'disabled'}>Back</button><button class="btn" id="on" ${step < n - 1 ? '' : 'disabled'}>Next problem</button></div>`;
  const move = (i, id) => { step = i; build(); const f = $(id); (f && !f.disabled ? f : $(id === 'on' ? 'back' : 'on')).focus({ preventScroll: true }); };
  $('back').onclick = () => move(step - 1, 'back'); $('on').onclick = () => move(step + 1, 'on');
  $('rail').onclick = e => { const x = e.target.closest('button'); if (x) { step = +x.dataset.i; build(); $('rail').querySelector('[aria-current]').focus({ preventScroll: true }); } };
}
function question(t) {
  const [a, b] = t.name.split(': ');
  main.innerHTML = `<section class="band"><a class="where" href="#questions">Design questions</a><h1>${esc(t.name)}</h1><ul class="must">${li(t.must.map(esc))}</ul></section>
  <section class="band grey"><h2>Build it up</h2><div id="build"><ol id="rail"></ol><div id="plan" aria-live="polite"></div></div></section>
  <section class="band"><h2>Watch the hard part run</h2><div class="two" style="margin:18px 0 24px"><div><h2>Without it</h2><p>${esc(t.naive)}</p></div><div><h2>The idea</h2><p>${esc(t.idea)}</p></div></div>${stage()}</section>
  <section class="band grey">${deal(t)}<div class="facts"><div class="whole"><h2>Follow-up questions</h2><div class="qa">${t.dive.map(([q, x]) => `<details><summary>${esc(q)}</summary><p>${esc(x)}</p></details>`).join('')}</div></div>${say(t)}${trap(t)}${list('Numbers and facts', t.nums.map(esc))}${list('Ideas it builds on', t.topics.map(byId).map(link))}</div>${near(t)}</section>`;
  step = 0; build(); wire(); choose(comparable(t) && wideEnough() ? 'all' : 0);
}

/* ---- Routes, search, theme ---- */
let first = true;
function route() {
  stop();
  const h = decodeURIComponent(location.hash.slice(1)), t = byId(h), [p, k] = h.split('/'), atHome = !t;
  topic = t || null;
  if (t) { (t.kind === 'question' ? question : page)(t); scrollTo(0, 0); }
  else {
    const stay = $('hero') && p === 'part';
    if (p === 'part' && PARTS[k]) { part = k; if (path && !PATHS[path][2].split(' ').includes(k)) path = ''; if (!path && innerWidth <= 620) path = Object.keys(PATHS).find(x => PATHS[x][2].split(' ').includes(k)); }
    if (stay) map(); else home();
    if (stay) { const a = $('map').querySelector('[aria-current]'); if (a) a.focus({ preventScroll: true }); }
    else if (h === 'questions' || h === 'ideas') $(h).scrollIntoView(); else scrollTo(0, 0);
  }
  document.title = t ? `${t.name} | System design visualizer` : 'System design visualizer';
  const now = t ? (t.kind === 'question' ? 'questions' : 'ideas') : h === 'questions' || h === 'ideas' ? h : 'home';
  for (const a of document.querySelectorAll('#bar nav a')) if (a.dataset.n === now) a.setAttribute('aria-current', atHome ? 'page' : 'true'); else a.removeAttribute('aria-current');
  if (!first && !$('hero')) main.focus({ preventScroll: true });
  first = false;
}
function search() {
  const words = $('q').value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) { $('hits').hidden = true; return; }
  const text = t => [t.name, t.idea, t.naive, t.use, t.nums, t.trap].flat().join(' ').toLowerCase();
  const found = TOPICS.map(t => [t, words.every(w => t.name.toLowerCase().includes(w)) ? 2 : words.every(w => text(t).includes(w)) ? 1 : 0]).filter(x => x[1]).sort((a, b) => b[1] - a[1]).slice(0, 12);
  $('hits').innerHTML = found.map(([t]) => `<a href="#${t.id}">${esc(t.name)}<small>${t.kind === 'question' ? 'Design question' : PARTS[t.part][0]}</small></a>`).join('') || '<p>Nothing matches. Try one word, such as cache or lock.</p>';
  $('hits').hidden = false;
}
$('q').oninput = search; $('q').onfocus = search;
$('q').onkeydown = e => { const a = $('hits').querySelector('a'); if (!a || $('hits').hidden) return; if (e.key === 'Enter') { e.preventDefault(); a.click(); } else if (e.key === 'ArrowDown') { e.preventDefault(); a.focus(); } };
$('hits').onkeydown = e => { const d = { ArrowDown: 'nextElementSibling', ArrowUp: 'previousElementSibling' }[e.key]; if (d) { e.preventDefault(); (document.activeElement[d] || $('q')).focus(); } };
$('hits').onclick = e => { if (e.target.closest('a')) { $('hits').hidden = true; $('q').value = ''; } };
document.addEventListener('pointerdown', e => { if (!e.target.closest('#find')) $('hits').hidden = true; });
const themed = () => { const t = `Use the ${root.dataset.theme === 'light' ? 'dark' : 'light'} theme`; $('theme').setAttribute('aria-label', t); $('theme').title = t; };
new MutationObserver(themed).observe(root, { attributeFilter: ['data-theme'] }); themed();
$('theme').onclick = () => { root.dataset.theme = root.dataset.theme === 'light' ? 'dark' : 'light'; save('theme', root.dataset.theme); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { $('hits').hidden = true; return; }
  if (!topic || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input:not([type=range]),select,summary,#build')) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
  else if (e.key === ' ' && !e.target.closest('button,a')) { e.preventDefault(); toggle(); }
});
addEventListener('hashchange', route);
route();
}
