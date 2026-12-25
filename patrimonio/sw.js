// Deixa o app abrir sem internet e recebe arquivos compartilhados. Não envia nada para fora.
const V='pat-d63fd28bde99', ARQ=['./','app.js','dados.js','inter.woff2','inter-tight.woff2','manifest.webmanifest','icone-192.png','icone-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(ARQ.map(a=>new Request(a,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pat-')&&x!==V&&x!=='pat-recebidos').map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);if(u.origin!==location.origin)return;
  if(e.request.method==='POST'&&u.pathname.endsWith('/receber'))return e.respondWith((async()=>{
    const d=await e.request.formData(),c=await caches.open('pat-recebidos');let i=0;
    for(const f of d.getAll('arquivos'))if(f?.name)await c.put(new Request('recebido/'+i++),new Response(f,{headers:{'x-nome':encodeURIComponent(f.name)}}));
    return Response.redirect('./?recebido='+i,303)})());
  if(e.request.method==='GET')e.respondWith(caches.open(V).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
