// Copia o app web para ./app, troca as fontes do Google por fontes locais
// e monta ./vendor/tesseract (motor de OCR nativo para Windows).
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const WEB = process.env.LAPLACE_WEB || process.env.LAPLACE_WEB_DIR || path.join(ROOT, '..');
const APP = path.join(ROOT, 'app');
const TESS_SRC = process.env.LAPLACE_TESS_SRC || '/tmp/tessbin';

fs.rmSync(APP, { recursive: true, force: true });
fs.mkdirSync(APP, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest']) fs.copyFileSync(path.join(WEB, f), path.join(APP, f));
fs.cpSync(path.join(WEB, 'lib'), path.join(APP, 'lib'), { recursive: true });
fs.cpSync(path.join(WEB, 'icons'), path.join(APP, 'icons'), { recursive: true });

/* ---------- fontes locais ---------- */
const FONTS = [
  ['andika', [400, 700]], ['cinzel', [500, 600, 700]], ['grenze-gotisch', [500, 700]],
  ['cinzel-decorative', [700, 900]], ['cormorant-garamond', [500, 600, 700], [500]],
  ['im-fell-english', [400], [400]], ['im-fell-english-sc', [400]],
  ['atkinson-hyperlegible', [400, 700]], ['crimson-pro', [400, 700]], ['eb-garamond', [400, 700]],
  ['ibm-plex-mono', [400, 700]], ['inter', [400, 500, 600, 700]], ['lexend', [300, 400, 700]],
  ['literata', [400, 700]], ['lora', [400, 700]], ['merriweather', [400, 700]],
  ['nunito', [400, 800]], ['source-serif-4', [400, 700]],
  ['unifrakturmaguntia', [400]], ['playfair-display-sc', [400]]
];
const FDIR = path.join(APP, 'fonts');
fs.mkdirSync(FDIR, { recursive: true });
let css = '';
for (const [pkg, ws, its = []] of FONTS) {
  const base = path.join(ROOT, 'node_modules', '@fontsource', pkg);
  const sheets = [...ws.map(w => `${w}.css`), ...its.map(w => `${w}-italic.css`)];
  for (const sh of sheets) {
    const p = path.join(base, sh);
    if (!fs.existsSync(p)) { console.warn('fonte ausente:', pkg, sh); continue; }
    let c = fs.readFileSync(p, 'utf8');
    // mantém só woff2 e copia os arquivos usados
    c = c.replace(/url\(\.\/files\/([^)]+?\.woff2)\)\s*format\('woff2'\)\s*,\s*url\(\.\/files\/[^)]+?\.woff\)\s*format\('woff'\)/g, (_m, f) => {
      fs.copyFileSync(path.join(base, 'files', f), path.join(FDIR, f));
      return `url(./fonts/${f}) format('woff2')`;
    });
    css += c + '\n';
  }
}
fs.writeFileSync(path.join(APP, 'fonts.css'), css);

let html = fs.readFileSync(path.join(APP, 'index.html'), 'utf8');
html = html.replace(/<link rel="preconnect" href="https:\/\/fonts\.googleapis\.com">\s*/, '')
  .replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^>]+>/, '<link href="fonts.css" rel="stylesheet">');
if (html.includes('fonts.googleapis.com')) throw new Error('link do Google Fonts não substituído');
fs.writeFileSync(path.join(APP, 'index.html'), html);

/* ---------- Tesseract nativo ---------- */
const VT = path.join(ROOT, 'vendor', 'tesseract');
if (fs.existsSync(TESS_SRC)) {
  fs.rmSync(VT, { recursive: true, force: true });
  fs.cpSync(TESS_SRC, VT, { recursive: true });
  // usa os mesmos modelos (mais precisos) do app web para português e inglês
  for (const l of ['por', 'eng']) {
    const b64 = path.join(WEB, 'lib', 'tess', `${l}.traineddata.b64.txt`);
    if (fs.existsSync(b64)) { let buf = Buffer.from(fs.readFileSync(b64, 'utf8').trim(), 'base64'); if (buf[0] === 0x1f && buf[1] === 0x8b) buf = require('zlib').gunzipSync(buf); fs.writeFileSync(path.join(VT, 'tessdata', `${l}.traineddata`), buf); }
  }
}
console.log('app pronto:', fs.readdirSync(FDIR).length, 'arquivos de fonte;', fs.existsSync(VT) ? 'tesseract ok' : 'SEM tesseract');
