/* Every example must give its expected result, and every recorded step must be drawable. */
const { TOPICS, trace, expected } = require('./load.cjs');
let bad = 0, total = 0, steps = 0;
for (const a of TOPICS) a.examples.forEach((ex, i) => {
  total++;
  try {
    const ok = a.check(ex); if (ok !== true) throw Error('refused by its own check: ' + ok);
    const t = trace(a, ex), got = JSON.stringify(t.result ?? null), want = JSON.stringify(expected[a.id][i]);
    if (got !== want) throw Error(`got ${got}, want ${want}`);
    const lines = a.code.split('\n'); steps += t.steps.length;
    for (const s of t.steps) {
      const all = s.note + s.html + JSON.stringify(s.vars), m = all.match(/.{0,60}(undefined|NaN|\[object|\(s\)).{0,40}/s);
      if (m) throw Error(`line ${s.line}: ${m[0]}`);
      if (!lines[s.line - 1]?.trim()) throw Error('step on a blank line ' + s.line);
      if (!s.note.trim()) throw Error('empty note on line ' + s.line);
      const moves = s.moves.map(h => h.a + '>' + h.b);
      if (a.map.length && new Set(moves).size !== moves.length) throw Error(`line ${s.line}: two labels on one arrow: ${moves}`);
      const known = new Set([...a.map, ...a.actors].map(n => n[0]));
      if (known.size) for (const h of s.moves) if (!known.has(h.a) || !known.has(h.b)) throw Error(`line ${s.line}: unknown box in ${h.a}>${h.b}`);
    }
  } catch (e) { bad++; console.log(a.id, i, e.message.slice(0, 260)); }
});
console.log(`${total - bad} of ${total} examples pass, ${steps} steps checked`);
process.exitCode = bad ? 1 : 0;
