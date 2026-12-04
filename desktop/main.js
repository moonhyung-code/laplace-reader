// Laplace Reader — versão para computador (Electron)
const { app, BrowserWindow, protocol, net, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { pathToFileURL } = require('url');
const { spawn } = require('child_process');

const APP_DIR = path.join(__dirname, 'app');
const RES = app.isPackaged ? process.resourcesPath : path.join(__dirname, 'vendor');
const TESS_DIR = path.join(RES, 'tesseract');
const TESS_EXE = path.join(TESS_DIR, process.platform === 'win32' ? 'tesseract.exe' : 'tesseract');
const TESSDATA = path.join(TESS_DIR, 'tessdata');

// mais memória para livros grandes
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=8192');

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } }
]);

/* ---------- OCR nativo: vários processos do Tesseract em paralelo ---------- */
const CORES = Math.max(1, Math.min(8, +process.env.LAPLACE_OCR_JOBS || os.cpus().length - 1));
let running = 0;
const queue = [];
function nativeAvailable() {
  const exe = process.env.LAPLACE_TESSERACT || TESS_EXE;
  return fs.existsSync(exe) ? exe : null;
}
function runTesseract(png, langs) {
  return new Promise((resolve, reject) => {
    const exe = nativeAvailable();
    if (!exe) return reject(new Error('Motor de OCR nativo não encontrado.'));
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'laplace-ocr-'));
    const img = path.join(dir, 'p.png'), base = path.join(dir, 'out');
    fs.writeFileSync(img, Buffer.from(png));
    const tessdata = process.env.LAPLACE_TESSDATA || TESSDATA;
    const args = [img, base, '--tessdata-dir', tessdata, '-l', langs, '--psm', '3', '-c', 'tessedit_create_txt=1', '-c', 'tessedit_create_tsv=1'];
    const p = spawn(exe, args, {
      cwd: path.dirname(exe), windowsHide: true,
      env: { ...process.env, OMP_THREAD_LIMIT: '1', TESSDATA_PREFIX: tessdata }
    });
    let err = '';
    p.stderr.on('data', d => { err += d; });
    p.on('error', e => { cleanup(); reject(e); });
    p.on('close', code => {
      try {
        if (code !== 0) throw new Error('O OCR falhou (' + code + '): ' + err.slice(-300));
        const text = fs.readFileSync(base + '.txt', 'utf8');
        const words = [];
        for (const line of fs.readFileSync(base + '.tsv', 'utf8').split(/\r?\n/).slice(1)) {
          const c = line.split('\t');
          if (c.length < 12 || c[0] !== '5') continue;
          const t = c.slice(11).join('\t');
          if (!t.trim()) continue;
          const x = +c[6], y = +c[7], w = +c[8], h = +c[9];
          words.push({ t, b: { x0: x, y0: y, x1: x + w, y1: y + h } });
        }
        resolve({ text, words });
      } catch (e) { reject(e); } finally { cleanup(); }
    });
    function cleanup() { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
  });
}
function pump() {
  while (running < CORES && queue.length) {
    const job = queue.shift();
    running++;
    runTesseract(job.png, job.langs).then(job.resolve, job.reject).finally(() => { running--; pump(); });
  }
}
ipcMain.handle('ocr', (_e, png, langs) => {
  if (!/^[a-z_]+(\+[a-z_]+)*$/i.test(langs || '')) throw new Error('Idioma inválido.');
  return new Promise((resolve, reject) => { queue.push({ png, langs, resolve, reject }); pump(); });
});
ipcMain.on('info', e => {
  let langs = [];
  try { langs = fs.readdirSync(process.env.LAPLACE_TESSDATA || TESSDATA).filter(f => f.endsWith('.traineddata')).map(f => f.replace('.traineddata', '')); } catch (err) {}
  e.returnValue = { cores: CORES, native: !!nativeAvailable(), langs, version: app.getVersion() };
});

/* ---------- salvar PDFs direto no disco ---------- */
ipcMain.handle('save-as', async (e, bytes, name, dir) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const def = path.join(dir && fs.existsSync(dir) ? dir : app.getPath('documents'), name);
  const r = await dialog.showSaveDialog(win, { defaultPath: def, filters: [{ name: 'PDF', extensions: ['pdf'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(bytes));
  return r.filePath;
});
ipcMain.handle('write', async (_e, file, bytes) => {
  if (!/\.pdf$/i.test(file)) throw new Error('Só é possível gravar PDFs.');
  fs.writeFileSync(file, Buffer.from(bytes));
  return file;
});
ipcMain.handle('reveal', (_e, file) => { if (file && fs.existsSync(file)) shell.showItemInFolder(file); });

/* ---------- abrir arquivos passados pelo Windows ("Abrir com", arrastar no ícone) ---------- */
let win = null;
const pending = [];
const OPENABLE = /\.(pdf|epub|docx|odt|rtf|txt|md|markdown|html?|xhtml|png|jpe?g|webp|bmp|gif|tiff?)$/i;
function filesFromArgv(argv) {
  return argv.slice(1).filter(a => !a.startsWith('-') && OPENABLE.test(a) && fs.existsSync(a));
}
function sendFiles(list) {
  const files = list.map(p => ({ name: path.basename(p), path: p, data: fs.readFileSync(p) }));
  if (!files.length) return;
  if (win && !win.webContents.isLoading()) win.webContents.send('open-files', files);
  else pending.push(...files);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280, height: 860, minWidth: 420, minHeight: 500,
    backgroundColor: '#120d0a', title: 'Laplace Reader', show: false,
    icon: path.join(__dirname, 'build', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
      spellcheck: false, backgroundThrottling: false
    }
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.on('did-finish-load', () => { if (pending.length) win.webContents.send('open-files', pending.splice(0)); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type === 'keyDown' && i.key === 'F12' && !app.isPackaged) win.webContents.toggleDevTools();
  });
  win.loadURL('app://laplace/index.html');
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', (_e, argv) => {
    if (win) { if (win.isMinimized()) win.restore(); win.focus(); }
    sendFiles(filesFromArgv(argv));
  });
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle('app', req => {
      const u = new URL(req.url);
      let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html';
      const file = path.normalize(path.join(APP_DIR, rel));
      if (!file.startsWith(APP_DIR)) return new Response('Not found', { status: 404 });
      return net.fetch(pathToFileURL(file).toString());
    });
    createWindow();
    sendFiles(filesFromArgv(process.argv));
  });
  app.on('window-all-closed', () => app.quit());
}
