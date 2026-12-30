const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'www');
const items = ['index.html', 'manifest.webmanifest', 'sw.js', 'icons', 'styles', 'js', 'vendor'];

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

for (const item of items) {
  const src = path.join(root, item);
  const dst = path.join(out, item);
  if (fs.existsSync(src)) fs.cpSync(src, dst, { recursive: true });
}
console.log('Prepared www/ with', items.length, 'entries.');
