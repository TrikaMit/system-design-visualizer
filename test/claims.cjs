/* The notes on the site make general claims. Check them on random inputs, not only on the examples. */
const { TOPICS, trace, hash } = require('./load.cjs');
let seed = 7; const rnd = n => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 >>> 0) % n;
const pickOf = a => a[rnd(a.length)], many = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const run = (id, input) => { const a = TOPICS.find(t => t.id === id), ok = a.check(input); if (ok !== true) throw Error(`${id} refused ${JSON.stringify(input)}: ${ok}`); return trace(a, input); };
const res = (id, input) => run(id, input).result, claims = [];
const claim = (name, f, times = 200) => claims.push([name, f, times]);
const must = (ok, why) => { if (!ok) throw Error(why); };

claim('quorum: R + W > N always reads the latest write', () => { const n = 1 + rnd(7), w = 1 + rnd(n), r = 1 + rnd(n); must((res('quorum', { n, w, r }) === 'new') === (w + r > n), `${n} ${w} ${r}`); });
claim('consistent hashing: keys only ever move to the new server', () => {
  const names = many(2 + rnd(4), i => 'S' + i + rnd(9)), t = run('consistent-hashing', { servers: names, added: 'N' + rnd(9), virtual: 1 + rnd(6) });
  for (const s of t.steps) { const m = s.note.match(/moves from (\w+) to (\w+)/); if (m) must(m[2][0] === 'N', s.note); }
});
claim('modulo hashing moves about three quarters of the keys from 3 to 4 servers', () => { const k = many(4000, i => hash('key' + i)), p = k.filter(h => h % 3 !== h % 4).length / k.length; must(p > .72 && p < .78, p); }, 1);
claim('cache-aside: with an endless TTL, a read always returns the last write', () => {
  const db = { a: '1', b: '2', c: '3', d: '4' }, steps = many(12, () => rnd(3) ? 'read ' + pickOf('abcd') : `write ${pickOf('abcd')} ${rnd(99)}`), out = res('cache-aside', { steps, size: 1 + rnd(4), ttl: 999 });
  steps.forEach((s, i) => { const [op, k, v] = s.split(' '); if (op === 'write') db[k] = v; else must(out[i] === db[k], s + ' gave ' + out[i]); });
});
claim('LSM tree: get returns the newest value, through flushes and merges', () => {
  const m = {}, steps = many(14, () => rnd(4) ? `put ${pickOf('abcdefg')} ${rnd(99)}` : 'get ' + pickOf('abcdefg')), out = res('lsm-tree', { steps });
  steps.forEach((s, i) => { const [op, k, v] = s.split(' '); if (op === 'put') m[k] = v; else must(out[i] === (m[k] ?? 'none'), s + ' gave ' + out[i]); });
});
claim('resharding: a read always sees the latest live write', () => {
  const m = { a: '1', b: '5' }, steps = many(10, () => pickOf(['pick up a', 'put down a', 'read a', 'pick up b', 'put down b', 'read b', 'write a ' + rnd(99), 'write b ' + rnd(99)])), out = res('resharding', { steps });
  steps.forEach((s, i) => { const [op, k, v] = s.split(' '); if (op === 'write') m[k] = v; if (op === 'read') must(out[i] === m[k], steps + ' gave ' + out[i]); });
});
claim('rate limits: the log never lets more than the limit into any window', () => {
  let t = 0; const times = many(14, () => t += rnd(12)), limit = 1 + rnd(5), size = 5 + rnd(40), out = res('sliding-window', { method: 'log', times, limit, size }), ok = times.filter((_, i) => out[i] === 200);
  for (const e of ok) must(ok.filter(x => x > e - size && x <= e).length <= limit, 'too many near ' + e);
});
claim('rate limits: a token bucket allows at most size + rate × time', () => {
  let t = 0; const times = many(14, () => t += rnd(4)), size = 1 + rnd(5), perSecond = pickOf([.5, 1, 2]), out = res('token-bucket', { times, size, perSecond });
  times.forEach((x, i) => must(out.slice(0, i + 1).filter(a => a === 200).length <= size + perSecond * x + 1e-9, 'over at ' + x));
});
claim('fixed window: up to twice the limit passes around an edge', () => { const limit = 1 + rnd(5), times = [...many(limit, () => 59), ...many(limit, () => 60)]; must(res('fixed-window', { times, limit, size: 60 }).every(a => a === 200), 'refused'); }, 20);
claim('optimistic locking: every review counts, in N(N+1)/2 attempts', () => { const stars = many(1 + rnd(6), () => 1 + rnd(5)), [avg, n] = res('optimistic-locking', { stars }), N = stars.length; must(Math.abs(avg - stars.reduce((a, b) => a + b) / N) < 1e-9 && n === N * (N + 1) / 2, stars + ' ' + n); });
claim('queue: everything that arrives is done, refused or still waiting', () => { const arrivals = many(1 + rnd(12), () => rnd(20)), perTick = 1 + rnd(9), t = run('queue-bursts', { arrivals, perTick, limit: 1 + rnd(30) }), [done, no] = t.result, left = +t.steps.at(-1).note.match(/(\d+) still/)[1]; must(done + no + left === arrivals.reduce((a, b) => a + b), 'lost some'); });
claim('batching: totals match a plain count', () => { const likes = many(1 + rnd(14), () => 'p' + rnd(4)), [w, saved] = res('write-batching', { likes, windowSize: 1 + rnd(8) }), n = {}; likes.forEach(l => n[l] = (n[l] || 0) + 1); must(w <= likes.length && Object.keys(n).every(k => n[k] === saved[k]), likes + ''); });
claim('hot keys: splitting never changes the total', () => { const likes = 1 + rnd(12), [, total] = res('hot-keys', { likes, splits: 1 + rnd(6) }); must(total === likes, total); });
claim('job queue: every job ends as done or dead, exactly once', () => { const jobs = many(1 + rnd(5), i => ['j' + 'abcde'[i], rnd(6)]), max = 1 + rnd(5), [d, x] = res('job-queue', { jobs, maxAttempts: max }); must(JSON.stringify([...d, ...x].sort()) === JSON.stringify(jobs.map(j => j[0]).sort()) && jobs.every(([n, f]) => d.includes(n) === f < max), jobs + ''); });
claim('partitions: events with one key keep their order', () => { const events = many(10, i => 'o' + rnd(5) + ' e' + i), out = Object.values(res('partitions', { events, partitions: 1 + rnd(4), workers: 1 + rnd(5) })); for (const k of 'o0 o1 o2 o3 o4'.split(' ')) { const w = out.filter(l => l.some(e => e.startsWith(k))); must(w.length <= 1 && (!w.length || w[0].filter(e => e.startsWith(k)).join() === events.filter(e => e.startsWith(k)).join()), k); } });
claim('durable execution: each step really runs once, wherever the crash is', () => { const steps = ['a', 'b', 'c', 'd', 'e'].slice(0, 1 + rnd(5)), r = res('durable-execution', { steps, crashBefore: pickOf([...steps, 'none']) }); must(steps.every(s => r[s] === 1), JSON.stringify(r)); });
claim('idempotency: a key is never charged twice', () => { const steps = many(8, () => `pay k${rnd(3)}${rnd(4) ? '' : ' crash'}`), t = run('idempotency', { steps }), keys = new Set(steps.map(s => s.split(' ')[1])); must(t.steps.filter(s => s.note === 'Charge the card.').length === keys.size, steps + ''); });
claim('SSE: nothing is lost if the client comes back', () => { const n = 2 + rnd(6), drop = 1 + rnd(n - 1), events = many(n, () => pickOf(['goal', 'card', 'sub'])), back = drop + 1 + rnd(n - drop); must(res('sse-resume', { events, dropAfter: drop, backAt: back }).join() === events.join(), events + ` ${drop} ${back}`); });
claim('Ticketmaster: a seat is never sold twice', () => { const steps = many(9, () => rnd(5) ? `${pickOf(['hold', 'pay'])} ${pickOf(['ana', 'ben', 'cat'])} A${1 + rnd(2)}` : 'wait ' + (1 + rnd(12))), out = res('ticketmaster', { steps }); for (const s of ['A1', 'A2']) must(steps.filter((x, i) => x.endsWith(s) && out[i] === 'sold').length <= 1, steps + ''); }, 500);
claim('WhatsApp: every message reaches the phone once, in order, if Ben comes back', () => { const steps = [...many(7, i => rnd(3) ? 'send m' + i : 'ben ' + pickOf(['offline', 'online'])), 'ben online'], t = run('whatsapp', { steps }), html = t.steps.at(-1).html.split('phone shows</b>')[1]; const got = [...html.matchAll(/>(m\d)</g)].map(m => m[1]); must(got.join() === steps.filter(s => s.startsWith('send')).map(s => s.slice(5)).join(), steps + ' | ' + got); });
claim('News feed: the feed is the same whatever the fan-out limit', () => { const steps = [...many(6, i => `post ${pickOf(['ana', 'ben', 'star'])} p${i}`), 'read zoe', 'read max', 'read kim'], a = res('news-feed', { steps, limit: 1 }).slice(-3) + '', b = res('news-feed', { steps, limit: 3 }).slice(-3) + '', c = res('news-feed', { steps, limit: 99 }).slice(-3) + ''; must(a === b && b === c, [a, b, c].join(' | ')); });
claim('Bit.ly: codes never repeat and always open', () => { const urls = many(4, i => `s${i}.com/${rnd(99)}`), codes = res('bitly', { steps: urls.map(u => 'shorten ' + u) }); must(new Set(codes).size === 4, codes + ''); const o = res('bitly', { steps: [...urls.map(u => 'shorten ' + u), ...codes.map(c => 'open ' + c)] }).slice(4); must(o.every((x, i) => x === '302 ' + urls[i]), o + ''); }, 50);
claim('Dropbox: content-defined chunks upload no more than fixed ones after an insert at the front', () => { const words = many(5, () => pickOf(['milk', 'eggs', 'bread', 'rice', 'tea', 'jam'])).join(' '), after = pickOf(['oat', 'soy', 'a']) + ' ' + words; must(res('dropbox', { cut: 'where the content says', before: words, after })[1] === 1, words); });
claim('geohash: every place in the 3 × 3 block of cells is found', () => { const P = { cafe: [2, 4], deli: [4, 5], pub: [1, 6], gym: [7, 0], park: [5, 2], zoo: [0, 0] }, x = rnd(8), y = rnd(8), depth = 1 + rnd(3), s = 8 / 2 ** depth, c = v => Math.floor(v / s), want = Object.keys(P).filter(k => Math.abs(c(P[k][0]) - c(x)) <= 1 && Math.abs(c(P[k][1]) - c(y)) <= 1).sort(); must(res('geohash', { x, y, depth }) + '' === want + '', `${x},${y},${depth}: ${want}`); });
claim('B-tree: finds exactly the keys that exist', () => { let k = 0; const keys = many(4 + rnd(11), () => k += 1 + rnd(9)), target = rnd(k + 3), t = run('btree-index', { keys, target }); must(t.steps.some(s => s.note.includes('is here')) === keys.includes(target), keys + ' ' + target); });
claim('long polling is never faster than push', () => { let u = 0; const updates = many(1 + rnd(6), () => u += 1 + rnd(600)), o = { updates, oneWay: 1 + rnd(300), pollEvery: 900 }, a = res('client-push', { mode: 'long polling', ...o }), b = res('client-push', { mode: 'push', ...o }); must(a.every((x, i) => x >= b[i] && x <= 3 * o.oneWay), a + ''); });

let bad = 0;
for (const [name, f, times] of claims) try { for (let i = 0; i < times; i++) f(); } catch (e) { bad++; console.log('FAILS', name, '\n     ', e.message.slice(0, 300)); }
console.log(`${claims.length - bad} of ${claims.length} claims hold`);
process.exitCode = bad ? 1 : 0;
