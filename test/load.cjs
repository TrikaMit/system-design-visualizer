const fs = require('fs'), vm = require('vm'), path = require('path'), at = f => path.join(__dirname, '..', f);
vm.runInThisContext(fs.readFileSync(at('public/viz.js'), 'utf8') + fs.readFileSync(at('public/topics.js'), 'utf8') + ';globalThis.X={TOPICS,trace,hash,toText,fromText};');
module.exports = { ...globalThis.X, expected: Object.fromEntries(JSON.parse(fs.readFileSync(at('.generated/expected.json'))).map(e => [e.id, e])) };
