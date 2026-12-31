/* Every example must give its expected result, and every recorded step must be drawable. */
const { TOPICS, trace, expected, toText, fromText } = require('./load.cjs');
const loose = [];
let bad = 0, total = 0, steps = 0;
for (const a of TOPICS) a.examples.forEach((ex, i) => {
  total++;
  try {
    const ok = a.check(ex); if (ok !== true) throw Error('refused by its own check: ' + ok);
    // What the form shows must read back as the same input
    for (const [k, v] of Object.entries(ex)) if (!a.pick[k] && JSON.stringify(fromText(toText(v), a.examples[0][k])) !== JSON.stringify(v)) throw Error(`${k} does not survive the form: ${toText(v)}`);
    const t = trace(a, ex), got = JSON.stringify(t.result ?? null), want = JSON.stringify(expected[a.id].outs[i]);
    if (got !== want) throw Error(`got ${got}, want ${want}`);
    const lines = expected[a.id].code.split('\n'); steps += t.steps.length;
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
    // Every number in an outcome must be on screen in the last step, or be counted from the steps
    const end = t.steps.slice(-2).map(s => s.note + ' ' + s.html.replace(/<[^>]*>/g, ' ') + ' ' + s.vars.map(v => v[1]).join(' ')).join(' ') + ' ' + got;
    for (const n of a.outcomes[i].match(/\d+/g) || []) if (!new RegExp('(?<!\\d)' + n + '(?!\\d)').test(end)) loose.push(`${a.id} ${i}: ${a.outcomes[i]} (${n})`);
  } catch (e) { bad++; console.log(a.id, i, e.message.slice(0, 260)); }
});
console.log(`${total - bad} of ${total} examples pass, ${steps} steps checked`);
if (process.env.LOOSE) console.log('outcome numbers not on the last screen:\n' + loose.join('\n'));
process.exitCode = bad ? 1 : 0;
