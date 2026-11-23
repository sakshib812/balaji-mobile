const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  for (const file of list) {
    if (file === 'node_modules' || file === '.git' || file === 'tests' || file === '.gemini' || file === 'outbox') continue;
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results = results.concat(walk(full));
    } else if (file.endsWith('.ejs') || file.endsWith('.js') || file.endsWith('.json') || file.endsWith('.css') || file.endsWith('.html')) {
      results.push(full);
    }
  }
  return results;
}

const root = path.resolve(__dirname, '..');
const files = walk(root);
const found = {};

const emojiRegex = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2300}-\u{23FF}\u{2B50}\u{203C}\u{2049}\u{2194}-\u{2199}\u{21A9}-\u{21AA}\u{2934}-\u{2935}\u{3030}\u{303D}\u{3297}\u{3299}]|&#(128\d{3}|129\d{3}|x1[fF][0-9a-fA-F]{3});/gu;

files.forEach(f => {
  const rel = path.relative(root, f);
  if (rel.startsWith('scripts')) return;
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    const matches = line.match(emojiRegex);
    if (matches) {
      if (!found[rel]) found[rel] = [];
      found[rel].push({ line: idx + 1, emojis: matches, text: line.trim() });
    }
  });
});

for (const f in found) {
  console.log(`\nFILE: ${f} (${found[f].length})`);
  found[f].forEach(i => console.log(`  L${i.line}: [${i.emojis.join(' ')}] ${i.text}`));
}
