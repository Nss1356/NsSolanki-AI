const V='narendra-v2';
const FILES=['./','index.html','style.css','app.js','manifest.json','icon-192.png','icon-512.png',
'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/+esm',
'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs',
'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'];
self.oninstall=e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));
self.onactivate=e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('narendra-')&&x!==V).map(x=>caches.delete(x)))).then(()=>clients.claim()));
self.onmessage=e=>{if(e.data==='skip')skipWaiting()};
self.onfetch=e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||![location.host,'cdn.jsdelivr.net','cdnjs.cloudflare.com'].includes(u.host))return; // model files are cached by WebLLM
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(r=>{if(r.ok){const copy=r.clone();caches.open(V).then(c=>c.put(e.request,copy))}return r})));
};
