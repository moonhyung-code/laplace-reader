// Laplace Reader — funciona sem internet depois da primeira visita.
const VERSION='laplace-v4';
const CORE=['./','index.html','manifest.webmanifest','icons/icon-192.png','icons/apple-touch-icon.png',
  'lib/pdf.min.js','lib/pdf.worker.min.js','lib/cipher.js','lib/pdf-lib.min.js','lib/jszip.min.js','lib/mammoth.browser.min.js','lib/tesseract.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);
  const same=url.origin===location.origin,fonts=/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if(!same&&!fonts)return;
  // página: rede primeiro (para receber atualizações), cache se estiver offline
  if(req.mode==='navigate'){e.respondWith(fetch(req).then(r=>{const c=r.clone();caches.open(VERSION).then(x=>x.put('index.html',c));return r}).catch(()=>caches.match('index.html')));return}
  // bibliotecas, OCR e fontes: cache primeiro; o OCR (pesado) é guardado no primeiro uso
  e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok||r.type==='opaque'){const c=r.clone();caches.open(VERSION).then(x=>x.put(req,c))}return r})));
});
