// Deixa o app abrir sem internet e recebe arquivos compartilhados. Não envia nada para fora.
const V='pat-c88c9e92c16c', PDF='pat-pdf-f6c17e5f', ARQ=['./','app.js','dados.js','archivo.woff2','manifest.webmanifest','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pat-')&&x!==V&&x!==PDF&&x!=='pat-recebidos').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  if(e.request.method==='POST'&&u.pathname.endsWith('/receber'))return e.respondWith((async()=>{
    // o nome é único, para um segundo compartilhamento não trocar o primeiro antes de ele ser lido
    const d=await e.request.formData(),c=await caches.open('pat-recebidos'),n=Date.now();let i=0;
    for(const f of d.getAll('arquivos'))if(f?.name)await c.put(new Request(`recebido/${n}-${i++}`),new Response(f,{headers:{'x-nome':encodeURIComponent(f.name)}}));
    return Response.redirect('./?recebido='+i,303)})());
  // o leitor de PDF é grande e quase nunca muda, então fica guardado à parte, na primeira vez que é usado
  if(e.request.method==='GET'&&u.pathname.includes('/pdf/'))return e.respondWith(caches.open(PDF).then(async c=>{const r=await c.match(e.request,{ignoreSearch:true});if(r)return r;const n=await fetch(e.request);if(n.ok)await c.put(e.request,n.clone());return n}));
  if(e.request.method==='GET')e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
