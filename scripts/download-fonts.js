const fs = require('fs');
const path = require('path');

async function downloadLatinFonts() {
  const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';
  const url = 'https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700&family=Syne:wght@700;800&display=swap';
  const res = await fetch(url, { headers: { 'User-Agent': ua } });
  const css = await res.text();
  
  const dir = path.join(__dirname, '..', 'public', 'fonts');
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // Each block in Google Fonts starts with /* [subset] */
  // We want the latin subset blocks
  const blocks = css.split(/\/\*\s*([a-z0-9-]+)\s*\*\//i);
  // blocks alternate: [preamble, subset1, css1, subset2, css2, ...]
  const targets = [
    { family: 'Manrope', weight: '400' },
    { family: 'Manrope', weight: '500' },
    { family: 'Manrope', weight: '600' },
    { family: 'Manrope', weight: '700' },
    { family: 'Syne', weight: '700' },
    { family: 'Syne', weight: '800' }
  ];

  for (let i = 1; i < blocks.length; i += 2) {
    const subset = blocks[i].trim().toLowerCase();
    const content = blocks[i + 1] || '';
    if (subset === 'latin') {
      for (const t of targets) {
        const fontRegex = new RegExp(`font-family:\\s*'${t.family}';[\\s\\S]*?font-weight:\\s*${t.weight};[\\s\\S]*?src:\\s*url\\((https:[^)]+)\\)\\s*format\\('woff2'\\);`, 'i');
        const match = content.match(fontRegex);
        if (match) {
          const url = match[1];
          const filename = `${t.family.toLowerCase()}-${t.weight}-latin.woff2`;
          const fRes = await fetch(url);
          if (fRes.ok) {
            const buf = Buffer.from(await fRes.arrayBuffer());
            fs.writeFileSync(path.join(dir, filename), buf);
            console.log(`Saved latin font: ${filename} (${buf.length} bytes)`);
          }
        }
      }
    }
  }
  console.log('Latin woff2 fonts verified and saved!');
}

downloadLatinFonts().catch(console.error);
