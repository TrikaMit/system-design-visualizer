import fs from 'fs';
import ts from 'typescript';
import { fileURLToPath } from 'url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const js = s => ts.transpileModule(s, { compilerOptions: { target: 'ES2022', module: 'None', useDefineForClassFields: true, alwaysStrict: false, removeComments: true } }).outputText.replace(/^"use strict";\n/, '').trim();
const H = Object.fromEntries(fs.readFileSync('src/helpers.ts', 'utf8').split(/^\/\/ @/m).slice(1).map(p => [p.split('\n')[0].trim(), p.slice(p.indexOf('\n')).trim()]));
const q = JSON.stringify, ind = (s, n) => s.replace(/^(?=.)/gm, ' '.repeat(n)), list = (s, d = ' | ') => (s || '').split(d).map(x => x.trim()).filter(Boolean);
const val = s => { try { return JSON.parse(s); } catch { return s; } };
const all = [];
for (const f of fs.readdirSync('src').filter(f => /^\d.*\.txt$/.test(f)).sort()) for (const block of fs.readFileSync(`src/${f}`, 'utf8').split(/^=== /m).slice(1)) {
  const [head, ...rest] = block.split('\n');
  const [id, group, name] = head.split(' | ').map(s => s.trim());
  const a = { id, group, name, in: [] }, ci = rest.indexOf('code:');
  for (const l of rest.slice(0, ci)) { const m = l.match(/^(\w+): (.*)$/); if (!m) { if (l.trim()) throw Error(id + ': ' + l); continue; } m[1] === 'in' ? a.in.push(m[2]) : a[m[1]] = m[2]; }
  for (const k of ['naive', 'idea', 'use', 'gain', 'cost', 'trap', 'say', 'view', 'call', 'in']) if (!a[k]?.length) throw Error(`${id}: missing ${k}`);
  // The view can use any name that the code declares: collect the ones it mentions
  const src = rest.slice(ci + 1).join('\n'), NOT = /^(row|items|kv|tbl|arch|seq|lanes|ring|gtree|ops|fmt|panel|true|false|null|undefined|typeof|const|return|new|this|function|in|of|if)$/;
  const used = [...a.view.replace(/'[^']*'/g, "''").replace(/\.\.\./g, ' ').matchAll(/(?<![.\w$])([a-z]\w*)/g)].map(m => m[1]).filter(w => !NOT.test(w) && new RegExp('(?<![.\\w])' + w + '\\b').test(src + ' ' + a.in[0]));
  const names = [...new Set([...list(a.vars, ' ').map(v => v.replace(/^-/, '')), ...used])], G = '{' + names.map(v => `${v}: () => ${v}`).join(', ') + '}';
  const shown = [], run = [];
  for (const raw of rest.slice(ci + 1).join('\n').trimEnd().split('\n')) {
    const parts = raw.split(/\s*(\/\/[!@<] )/), line = parts[0].trimEnd(), segs = [];
    for (let i = 1; i < parts.length; i += 2) segs.push([parts[i][2], parts[i + 1].trim()]);
    if (line.trim() || !segs.length) shown.push(line);
    const L = shown.length, code = segs.map(([k, t]) => k === '!' ? t : `$(${L}, \`${t}\`, ${G});`);
    // "//<" records before its line, so everything hidden on that line runs first too
    run.push(...(segs.some(s => s[0] === '<') ? [...code, line] : [line, ...code]));
  }
  a.code = shown.join('\n'); a.run = js(run.join('\n')); a.names = names; a.show = list(a.vars, ' ').filter(v => v[0] !== '-');
  a.inputs = a.in.map(l => { const i = l.lastIndexOf(' => '); return { args: Object.fromEntries(l.slice(0, i).split('; ').map(p => { const k = p.indexOf('='); return [p.slice(0, k), JSON.parse(p.slice(k + 1))]; })), out: JSON.parse(l.slice(i + 4)) }; });
  a.parts = list(a.parts, '; ').map(d => [d.slice(0, d.indexOf(' ')), d.slice(d.indexOf(' ') + 1)]);
  a.pick = Object.fromEntries(list(a.pick, '; ').map(p => { const k = p.indexOf('='); return [p.slice(0, k), p.slice(k + 1).split(',').map(s => val(s.trim()))]; }));
  a.map = list(a.map).map(n => { const [i, x, y, l, kind] = n.split(' '); return [i, +x, +y, l.replace(/_/g, ' '), kind || '']; });
  a.links = list(a.links, ' '); a.actors = list(a.actors).map(n => { const [i, l] = n.split(' '); return [i, l.replace(/_/g, ' ')]; });
  a.uses = list(a.helpers, ', '); all.push(a);
}
const PARTS = ['question', 'client', 'network', 'cdn', 'balancer', 'gateway', 'app', 'live', 'cache', 'database', 'shards', 'queue', 'services', 'files'];
const WORDS = JSON.parse(fs.readFileSync('src/labels.json', 'utf8'));
const nodes = s => list(s).map(n => { const [i, x, y, l, kind] = n.split(' '); return [i, +x, +y, l.replace(/_/g, ' '), kind || '']; });
/* The step-by-step designs: boxes, then one block per stage */
const builds = {};
for (const block of fs.readFileSync('src/builds.txt', 'utf8').split(/^=== /m).slice(1)) {
  const [id, ...rest] = block.trim().split('\n'), b = builds[id.trim()] = { nodes: [], stages: [] };
  for (const l of rest.filter(l => l.trim())) {
    const [, k, v] = l.match(/^(\w+): (.*)$/) || [];
    if (k === 'nodes') b.nodes = nodes(v);
    else if (k === 'stage') b.stages.push({ name: v, why: '', how: '', flow: '', drop: [], see: [] });
    else if (['why', 'how', 'flow'].includes(k)) b.stages.at(-1)[k] = v;
    else if (['drop', 'see'].includes(k)) b.stages.at(-1)[k] = list(v, ', ');
    else throw Error(`${id}: ${l}`);
  }
}
const ids = new Set(all.map(a => a.id));
if (ids.size !== all.length) throw Error('duplicate id');
for (const a of all) {
  a.kind = a.group === 'question' ? 'question' : 'topic';
  a.also = list(a.also, ', '); a.topicIds = list(a.topics, ', ');
  if (!PARTS.includes(a.group)) throw Error(`${a.id}: unknown part ${a.group}`);
  a.words = WORDS[a.id] || {}; a.outcomes = list(a.outcomes); a.names2 = list(a.labels);
  for (const k of [...a.show, ...Object.keys(a.inputs[0].args)]) if (!(k in a.words)) throw Error(`${a.id}: labels.json has no label for ${k}`);
  if (a.names2.length !== a.inputs.length || a.outcomes.length !== a.inputs.length) throw Error(`${a.id}: one label and one outcome per example`);
  if (a.kind === 'question') {
    const b = a.build = builds[a.id]; if (!b) throw Error(`${a.id}: no steps in builds.txt`);
    const known = new Set(b.nodes.map(n => n[0]));
    for (const s of b.stages) {
      if (!s.why || !s.how || !s.flow) throw Error(`${a.id}: "${s.name}" needs why, how and flow`);
      for (const w of s.flow.split('; ')) { const m = w.match(/^(\w+)[>!](\w+):/); if (!m || !known.has(m[1]) || !known.has(m[2])) throw Error(`${a.id}: bad flow ${w}`); }
      for (const t of s.see) if (!ids.has(t)) throw Error(`${a.id}: unknown entry ${t}`);
    }
  }
  for (const t of [...a.also, ...a.topicIds]) if (!ids.has(t)) { if (!process.env.DRAFT) throw Error(`${a.id}: unknown entry ${t}`); a.also = a.also.filter(x => x !== t); }
  if (a.kind === 'question' && !(a.must && a.dive && a.topicIds.length)) throw Error(`${a.id}: a question needs must, dive and topics`);
  for (const i of a.inputs) for (const [k, o] of Object.entries(a.pick)) if (!o.includes(i.args[k])) throw Error(`${a.id}: ${k} is not one of its choices`);
}
all.sort((a, b) => PARTS.indexOf(a.group) - PARTS.indexOf(b.group));
const two = s => { const i = s.indexOf(' | '); if (i < 0) throw Error('needs "short | long": ' + s); return [s.slice(0, i), s.slice(i + 3)]; };
let out = `/* Generated by scripts/build.mjs from src/. "run" is a small simulation. $(line, note, variables) records one step of it. */
${Object.values(H).map(js).join('\n')}
const TOPICS = [\n`;
for (const a of all) {
  const argn = Object.keys(a.inputs[0].args).join(', ');
  const data = { id: a.id, kind: a.kind, part: a.group, name: a.name, naive: a.naive, idea: a.idea, use: list(a.use), trap: a.trap, say: a.say, nums: list(a.nums), must: list(a.must), dive: list(a.dive).map(d => d.split(' :: ')), also: a.also, topics: a.topicIds, gain: two(a.gain), cost: two(a.cost), parts: a.parts, show: a.show.filter(k => a.words[k]), words: { ...WORDS['*'], ...a.words }, pick: a.pick, map: a.map, links: a.links, actors: a.actors, labels: a.names2, outcomes: a.outcomes, build: a.build, examples: a.inputs.map(i => i.args) };
  out += `{
  ...${q(data)},
  check: ({ ${argn} }) => ${a.check || 'true'},
  view: ({ ${[...new Set(a.names)].join(', ')} }, T) => [${a.view}],
  run({ ${argn} }, $, T) {
${ind(a.setup || '', 4)}
${ind(a.run, 4)}
    return ${a.call};
  }
},\n`;
}
out += '];\n';
fs.writeFileSync('public/topics.js', out);
fs.rmSync('.generated/ts', { recursive: true, force: true }); fs.mkdirSync('.generated/ts', { recursive: true });
fs.writeFileSync('.generated/expected.json', q(all.map(a => ({ id: a.id, outs: a.inputs.map(i => i.out), code: a.code }))));
for (const a of all) fs.writeFileSync(`.generated/ts/${a.id}.ts`, a.code + '\n' + a.uses.map(u => H[u]).join('\n') + '\nexport {};\n');
console.log(all.length, 'entries', (out.length / 1024 | 0) + ' KB');
