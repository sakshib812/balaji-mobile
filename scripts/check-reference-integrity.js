const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

function checkIntegrity() {
  const baselinePath = path.join(os.tmpdir(), 'quirky_quest_clean_baseline.csv');
  if (!fs.existsSync(baselinePath)) {
    console.log('Baseline file not found at:', baselinePath);
    return;
  }

  const content = fs.readFileSync(baselinePath, 'utf8');
  const lines = content.trim().split('\n');
  const baselineMap = new Map();
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;
    const parts = line.split(',');
    if (parts.length >= 2) {
      baselineMap.set(parts[0].replace(/"/g, ''), parts[1].replace(/"/g, ''));
    }
  }

  const targetDir = 'C:\\Users\\rutur\\Downloads\\Travel_GC\\Travel_GC';
  let diffs = 0;
  let totalChecked = 0;

  function walk(dir) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      if (ent.name === '.git' || ent.name === 'node_modules') continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        walk(full);
      } else if (ent.isFile()) {
        const rel = path.relative(targetDir, full);
        if (rel.includes('enquiries.sqlite')) continue; // SQLite runtime locks
        totalChecked++;
        const hash = crypto.createHash('sha256').update(fs.readFileSync(full)).digest('hex').toUpperCase();
        const baseHash = baselineMap.get(full);
        if (!baseHash) {
          console.log(`[NEW FILE] ${full}`);
          diffs++;
        } else if (baseHash !== hash) {
          console.log(`[MODIFIED] ${full}`);
          diffs++;
        }
      }
    }
  }

  walk(targetDir);
  console.log(`\nChecked ${totalChecked} files against baseline (${baselineMap.size} records).`);
  console.log(`Total differences detected: ${diffs}`);
}

checkIntegrity();
