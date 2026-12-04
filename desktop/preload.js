const { contextBridge, ipcRenderer, webUtils } = require('electron');

const info = ipcRenderer.sendSync('info');

contextBridge.exposeInMainWorld('laplaceNative', {
  desktop: true,
  native: info.native,
  cores: info.cores,
  langs: info.langs,
  version: info.version,
  // reconhece um PNG com o Tesseract nativo → {text, words}
  ocr: (png, langs) => ipcRenderer.invoke('ocr', png, langs),
  pathOf: file => { try { return webUtils.getPathForFile(file) || ''; } catch (e) { return ''; } },
  saveAs: (bytes, name, dir) => ipcRenderer.invoke('save-as', bytes, name, dir),
  write: (file, bytes) => ipcRenderer.invoke('write', file, bytes),
  reveal: file => ipcRenderer.invoke('reveal', file),
  onOpenFiles: cb => ipcRenderer.on('open-files', (_e, files) => cb(files))
});
