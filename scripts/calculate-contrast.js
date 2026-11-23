// Contrast ratio calculator for WCAG 2.1 AA / AAA verification

function hexToRgb(hex) {
  hex = hex.replace('#', '');
  if (hex.length === 3) {
    hex = hex.split('').map(c => c + c).join('');
  }
  const num = parseInt(hex, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function getLuminance([r, g, b]) {
  const [rs, gs, bs] = [r, g, b].map(v => {
    v = v / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function getContrast(hex1, hex2) {
  const l1 = getLuminance(hexToRgb(hex1));
  const l2 = getLuminance(hexToRgb(hex2));
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

const colors = {
  obsidian: '#0B0B0F',
  carbon: '#15151D',
  graphite: '#23232E',
  crimson: '#E11D2E',
  crimsonBright: '#FF3B4E',
  crimsonDeep: '#9F0F1C',
  gold: '#F5C542',
  goldSoft: '#FBE7A1',
  ivory: '#FFF8EC',
  paper: '#FFFFFF',
  ink: '#1A1A22',
  mist: '#6B6B78',
  lineLight: '#EADFCB',
  success: '#16A34A',
  warning: '#F59E0B',
  error: '#DC2626',
  info: '#2563EB',
  white: '#FFFFFF'
};

const pairs = [
  { name: 'Gold on Obsidian (Headings & Accents)', text: colors.gold, bg: colors.obsidian, min: 4.5, largeOnly: true },
  { name: 'White on Obsidian (Display Headings)', text: colors.white, bg: colors.obsidian, min: 4.5 },
  { name: 'Ivory on Obsidian (Dark Body Copy)', text: colors.ivory, bg: colors.obsidian, min: 4.5 },
  { name: 'Gold Soft on Obsidian (Subtle accents)', text: colors.goldSoft, bg: colors.obsidian, min: 4.5 },
  { name: 'White on Carbon (Dark Card Headings)', text: colors.white, bg: colors.carbon, min: 4.5 },
  { name: 'Ivory on Carbon (Dark Card Body)', text: colors.ivory, bg: colors.carbon, min: 4.5 },
  { name: 'Gold on Carbon (Dark Card Badges/Accents)', text: colors.gold, bg: colors.carbon, min: 4.5 },
  { name: 'Crimson Bright on Obsidian (Dark Accents)', text: colors.crimsonBright, bg: colors.obsidian, min: 3.0, largeOnly: true },
  { name: 'Ink on Ivory (Light Page Body Text)', text: colors.ink, bg: colors.ivory, min: 4.5 },
  { name: 'Ink on Paper (Light Card Body Text)', text: colors.ink, bg: colors.paper, min: 4.5 },
  { name: 'Mist on Ivory (Light Secondary Text)', text: colors.mist, bg: colors.ivory, min: 4.5 },
  { name: 'Mist on Paper (Light Card Secondary)', text: colors.mist, bg: colors.paper, min: 4.5 },
  { name: 'Crimson on Ivory (Brand links / Large Text)', text: colors.crimson, bg: colors.ivory, min: 4.5, largeOnly: true },
  { name: 'Crimson Deep on Ivory (High-Contrast Text)', text: colors.crimsonDeep, bg: colors.ivory, min: 4.5 },
  { name: 'White on Crimson (Primary Buttons on Light)', text: colors.white, bg: colors.crimson, min: 4.5 },
  { name: 'White on Crimson Deep (Pressed Buttons)', text: colors.white, bg: colors.crimsonDeep, min: 4.5 },
  { name: 'Obsidian on Gold (Dark-Mode Gold CTAs)', text: colors.obsidian, bg: colors.gold, min: 4.5 }
];

console.log('| Pair Description | Foreground | Background | Contrast Ratio | WCAG 2.1 AA | WCAG 2.1 AAA |');
console.log('|:---|:---:|:---:|:---:|:---:|:---:|');

for (const p of pairs) {
  const ratio = getContrast(p.text, p.bg);
  const aaPass = ratio >= (p.largeOnly ? 3.0 : 4.5);
  const aaaPass = ratio >= (p.largeOnly ? 4.5 : 7.0);
  console.log(`| ${p.name} | \`${p.text}\` | \`${p.bg}\` | **${ratio.toFixed(2)}:1** | ${aaPass ? '✓ Pass' : '✗ Fail'} | ${aaaPass ? '✓ Pass' : '—'} |`);
}
