// O que o app guarda não pode se perder. Dados cortados, cofre estragado, senha, backup e cópias
const {test,before,after}=require('node:test'),ok=require('node:assert/strict'),A=require('./apoio.js');
let s,br;before(async()=>{s=await A.serve();br=await A.navegador()});after(async()=>{await br?.close();await s?.fecha()});
const SENHA='senha inventada',D=()=>({'pat-dados':A.base({extrato:A.extratos(2)}),'pat-custos':{X:{v:1}},'pat-b3':[{d:'2026-12-21',itens:[],v:1}]});
const abre=async(ls=D(),o)=>{const p=await A.abre(br,s,{ls,...o});await p.waitForFunction(()=>localStorage.getItem('pat-copia')||!localStorage.getItem('pat-dados'));return p};
const fecha=p=>p.context().close(), estado=p=>p.evaluate(()=>({R:T.R.length,X:T.XD.length,s:claude.socorro}));
const entra=async(p,senha)=>{await p.waitForSelector('#trava');await p.fill('#tvS',senha);await p.click('#tvO');await p.waitForFunction(()=>window.T?.R?.length||document.getElementById('tvE')?.textContent);return p.evaluate(()=>document.getElementById('tvE')?.textContent||'')};
// tudo que está na gaveta, como texto, para procurar o que não devia estar legível
const gaveta=p=>p.evaluate(()=>new Promise(ok=>{const q=indexedDB.open('pat-gaveta');q.onsuccess=()=>{const d=q.result,t=d.transaction(['fichas','brutos','copias']),O=[];for(const l of['fichas','brutos','copias']){const g=t.objectStore(l).getAll();g.onsuccess=()=>O.push(...g.result)}
  t.oncomplete=()=>{d.close();const D=new TextDecoder,v=x=>x instanceof Uint8Array?D.decode(x):x&&typeof x==='object'?Object.values(x).map(v).join(' '):String(x);ok(O.map(v).join(' '))}}}));
const mudou=(p,t)=>p.evaluate(t=>localStorage.setItem('pat-mudou',t),t);

test('abre sem erro e guarda uma cópia do que há',async()=>{const p=await abre();ok.deepEqual(p.erros,[]);ok.deepEqual(await estado(p),{R:6,X:2,s:[]});
  const c=await p.evaluate(()=>claude.copias.lista());ok.equal(c.length,1);ok.deepEqual(c[0].n,{r:6,e:2,p:1});await A.recarrega(p);await p.waitForTimeout(150);ok.equal((await p.evaluate(()=>claude.copias.lista())).length,1,'sem mudança não há cópia nova');await fecha(p)});

test('dados cortados voltam da última cópia, e o texto estragado fica guardado',async()=>{const p=await abre();await p.evaluate(()=>localStorage.setItem('pat-dados',localStorage.getItem('pat-dados').slice(0,-9)));await A.recarrega(p);
  const e=await estado(p);ok.equal(e.R,6);ok.equal(e.X,2);ok.equal(e.s[0].k,'pat-dados');ok.ok(e.s[0].em);ok.equal((await p.evaluate(()=>claude.copias.estragado())).length,1);await fecha(p)});

test('sem cópia nenhuma, o que estragou não é apagado',async()=>{const p=await A.abre(br,s,{ls:{'pat-dados':'{"registros":{"a":'}});const e=await estado(p);ok.equal(e.R,0);ok.deepEqual(e.s,[{k:'pat-dados',em:null}]);ok.equal((await p.evaluate(()=>claude.copias.estragado()))[0].t,'{"registros":{"a":');await fecha(p)});

test('se tudo sumir do navegador, volta da cópia',async()=>{const p=await abre();await p.evaluate(()=>localStorage.clear());await A.recarrega(p);const e=await estado(p);ok.equal(e.R,6);ok.equal(e.s.length,1);await fecha(p)});

test('uma gaveta com formato errado não derruba o app nem as outras',async()=>{const p=await A.abre(br,s,{ls:{...D(),'pat-b3':'{"x":1}','pat-b3-neg':'7'}});ok.deepEqual(p.erros,[]);ok.equal((await estado(p)).R,6);ok.ok(await p.evaluate(()=>Array.isArray(T.NEG)&&T.POS.length===0));await fecha(p)});

test('com senha, nada fica legível, nem na gaveta. Sem senha, tudo volta',async()=>{const p=await abre();
  const id=await p.evaluate(()=>claude.arquivos.guarda({tipo:'extrato',nome:'MARCADO.csv',em:5},new TextEncoder().encode('CONTEUDO MARCADO')));ok.match(await gaveta(p),/CONTEUDO MARCADO/);
  await p.evaluate(x=>claude.senha.cria(x),SENHA);const g=await gaveta(p);ok.doesNotMatch(g,/MARCADO|registros|NUMERO UM/);const ls=await p.evaluate(()=>JSON.stringify(localStorage));ok.doesNotMatch(ls,/registros|NUMERO UM/);
  const l=()=>p.evaluate(async id=>[new TextDecoder().decode(await claude.arquivos.bytes(id)),(await claude.arquivos.lista())[0].nome,(await claude.copias.lista()).length],id);ok.deepEqual(await l(),['CONTEUDO MARCADO','MARCADO.csv',1]);
  await p.reload();ok.equal(await entra(p,'errada mesmo'),'Senha errada.');ok.equal(await entra(p,SENHA),'');ok.equal((await estado(p)).R,6);ok.deepEqual(await l(),['CONTEUDO MARCADO','MARCADO.csv',1]);
  await p.evaluate(()=>claude.senha.tira());ok.deepEqual(await l(),['CONTEUDO MARCADO','MARCADO.csv',1]);await A.recarrega(p);ok.equal((await estado(p)).R,6);ok.deepEqual(p.erros,[]);await fecha(p)});

test('cofre cortado volta da cópia, com a senha de sempre',async()=>{const p=await abre();await p.evaluate(x=>claude.senha.cria(x),SENHA);await p.evaluate(()=>localStorage.setItem('pat-cofre',localStorage.getItem('pat-cofre').slice(0,-30)));await p.reload();
  ok.equal(await entra(p,'errada mesmo'),'Senha errada.');ok.equal(await entra(p,SENHA),'');const e=await estado(p);ok.equal(e.R,6);ok.equal(e.s[0].k,'pat-cofre');await fecha(p)});

test('senha certa com dados danificados usa a cópia da mesma chave',async()=>{const p=await abre();await p.evaluate(x=>claude.senha.cria(x),SENHA);await p.evaluate(()=>{const c=JSON.parse(localStorage.getItem('pat-cofre'));c.ct='AAAA'+c.ct.slice(4);localStorage.setItem('pat-cofre',JSON.stringify(c))});await p.reload();
  ok.equal(await entra(p,SENHA),'');const e=await estado(p);ok.equal(e.R,6);ok.equal(e.s[0].k,'pat-cofre');await p.reload();ok.equal(await entra(p,SENHA),'');ok.deepEqual((await estado(p)).s,[],'depois de voltar, o cofre está inteiro');await fecha(p)});

test('backup inválido é recusado e nada muda',async()=>{const p=await abre(),antes=await p.evaluate(()=>JSON.stringify(localStorage));
  for(const[o,e]of[[{},'formato'],[{app:'patrimonio',versao:1},'formato'],[{app:'patrimonio',versao:99,dados:{registros:{}}},'novo'],[{app:'patrimonio',versao:1,dados:{registros:{}},'pat-b3':{a:1}},'formato'],[{app:'patrimonio',versao:1,dados:[]},'formato'],[{app:'patrimonio',versao:2,cofre:{senha:{ct:'x'}}},'senha']])
    ok.equal(await p.evaluate(o=>claude.restaura(o).then(()=>'aceitou',e=>e.message),o),e,JSON.stringify(o));
  ok.equal(await p.evaluate(()=>JSON.stringify(localStorage)),antes);await fecha(p)});

test('backup vai e volta igual, com os arquivos originais, e dá para desfazer',async()=>{const p=await abre();const id=await p.evaluate(()=>claude.arquivos.guarda({tipo:'extrato',nome:'a.csv',em:5},new Uint8Array([0,1,2,255])));
  const o=await p.evaluate(()=>claude.backup({tudo:true}));ok.equal(o.originais.length,1);ok.equal((await p.evaluate(()=>claude.backup())).originais,undefined);
  const q=await abre({'pat-dados':A.base({registros:A.registros(3)})});const antes=await q.evaluate(o=>claude.restaura(o),o);await A.recarrega(q);ok.equal((await estado(q)).R,6);ok.deepEqual(await q.evaluate(async id=>[...await claude.arquivos.bytes(id)],id),[0,1,2,255]);
  const b=await q.evaluate(()=>claude.backup());delete b.em;const a={...o};delete a.em;delete a.originais;ok.deepEqual(b,a);
  await q.evaluate(a=>claude.desfaz(a),antes);await A.recarrega(q);ok.equal((await estado(q)).R,3);await fecha(p);await fecha(q)});

test('backup de outra senha entra, dá para desfazer, e os arquivos daqui continuam abrindo',async()=>{const p=await abre({'pat-dados':A.base({registros:A.registros(4)})});await p.evaluate(()=>claude.senha.cria('a senha do outro'));await p.evaluate(()=>claude.arquivos.guarda({nome:'do outro',em:1},new Uint8Array([9])));const o=await p.evaluate(()=>claude.backup({tudo:true}));ok.equal(o.versao,2);await fecha(p);
  const q=await abre();await q.evaluate(x=>claude.senha.cria(x),SENHA);const id=await q.evaluate(()=>claude.arquivos.guarda({nome:'daqui',em:2},new Uint8Array([7])));
  ok.equal(await q.evaluate(o=>claude.restaura(o,'chute').then(()=>'aceitou',()=>'recusou'),o),'recusou');const antes=await q.evaluate(o=>claude.restaura(o,'a senha do outro'),o);
  await q.reload();ok.equal(await entra(q,SENHA),'Senha errada.');ok.equal(await entra(q,'a senha do outro'),'');ok.equal((await estado(q)).R,4);ok.deepEqual(await q.evaluate(async()=>(await claude.arquivos.lista()).map(f=>f.nome)),['do outro','daqui']);
  // a arrumação passa tudo para a chave nova, e a antiga deixa de fazer falta
  await q.evaluate(()=>claude.faxina());ok.deepEqual(await q.evaluate(async()=>(await claude.arquivos.lista()).map(f=>f.nome)),['do outro','daqui']);ok.equal(await q.evaluate(()=>localStorage.getItem('pat-refecha')),null);ok.deepEqual(await q.evaluate(async id=>[...await claude.arquivos.bytes(id)],id),[7]);
  await fecha(q);
  const r=await abre();await r.evaluate(x=>claude.senha.cria(x),SENHA);await r.evaluate(()=>claude.arquivos.guarda({nome:'daqui',em:2},new Uint8Array([7])));const an=await r.evaluate(o=>claude.restaura(o,'a senha do outro'),o);await r.evaluate(a=>claude.desfaz(a),an);await r.reload();ok.equal(await entra(r,SENHA),'');ok.equal((await estado(r)).R,6);ok.deepEqual(await r.evaluate(async()=>(await claude.arquivos.lista()).map(f=>f.nome)),['daqui']);void antes;await fecha(r)});

test('voltar uma cópia guarda o que havia e dá para desfazer',async()=>{const p=await abre();const em=await p.evaluate(()=>claude.copias.lista().then(l=>l[0].em));await p.evaluate(()=>claude.use('db').then(d=>d.collection('x/registros').doc('novo').set({data:'2026-12-29',total:1})));await mudou(p,Date.parse(A.AGORA)+5e3);
  const antes=await p.evaluate(e=>claude.copias.volta(e),em);await A.recarrega(p);ok.equal((await estado(p)).R,6);ok.deepEqual((await p.evaluate(()=>claude.copias.lista())).map(c=>c.n.r).slice(-2),[7,6]);await p.evaluate(a=>claude.desfaz(a),antes);await A.recarrega(p);ok.equal((await estado(p)).R,7);await fecha(p)});

test('as cópias não crescem sem fim. Ficam 7 dias e 12 meses',async()=>{const p=await abre();const n=await p.evaluate(async()=>{const real=Date.now;let t=Date.parse('2024-01-10T12:00:00-03:00');Date.now=()=>t;for(let i=0;i<200;i++){t+=3.5*864e5;localStorage.setItem('pat-mudou',t);await claude.copias.agora('teste')}Date.now=real;return(await claude.copias.lista()).map(c=>c.em)});
  ok.ok(n.length>=15&&n.length<=20,`${n.length} cópias`);await fecha(p)});

test('sem espaço, a gravação é recusada e o que havia continua',async()=>{const p=await abre();await p.evaluate(()=>{let n=5.3e6;while(n>50)try{localStorage.setItem('enche',(localStorage.getItem('enche')||'')+'x'.repeat(n))}catch{n=Math.floor(n/2)}});
  const r=await p.evaluate(async()=>{const d=await claude.use('db'),c=d.collection('x/registros'),um=await c.doc('novo').set({data:'2026-12-29',total:1,t:'y'.repeat(500)}).then(()=>'gravou',()=>'recusou');return[um,claude.guarda('pat-b3',[{d:'2026-12-28',itens:[{k:'z'.repeat(500)}]}]),claude.pega('pat-b3',[]).length,claude.pega('pat-b3',[])[0].d]});ok.deepEqual(r,['recusou',false,1,'2026-12-21']);
  await p.evaluate(()=>localStorage.removeItem('enche'));await A.recarrega(p);ok.equal((await estado(p)).R,6);await fecha(p)});

test('arquivo compartilhado sai do cache do navegador antes mesmo da senha, e "Apagar tudo" não deixa nada',async()=>{const p=await abre();await p.evaluate(()=>claude.arquivos.guarda({nome:'x',em:1},new Uint8Array([1])));await p.evaluate(x=>claude.senha.cria(x),SENHA);
  const poe=()=>p.evaluate(async()=>{const c=await caches.open('pat-recebidos');await c.put('recebido/0',new Response('EXTRATO COMPARTILHADO',{headers:{'x-nome':'extrato.csv'}}))});await poe();await p.goto(s.url+'?recebido=1');await p.waitForSelector('#trava');
  await A.ate(p,async()=>!(await(await caches.open('pat-recebidos')).keys()).length);ok.equal((await p.evaluate(()=>claude.recebidos().then(F=>F.map(f=>f.name)))).join(),'extrato.csv');
  await poe();await p.click('#tvX');await p.click('#tvA');await p.click('#tvA');await p.waitForFunction(()=>window.T&&!document.getElementById('trava'));await A.quieto(p);
  const r=await p.evaluate(async()=>({ls:Object.keys(localStorage).filter(k=>!['pat-nota','pat-efeitos','pat-periodo2','pat-inst','pat-oculto'].includes(k)),ca:await caches.has('pat-recebidos'),arq:(await claude.arquivos.lista()).length,cop:(await claude.copias.lista()).length}));ok.deepEqual(r,{ls:[],ca:false,arq:0,cop:0});await fecha(p)});
test('o lembrete de backup chega antes quando o navegador não garante guardar os dados',async()=>{const DIA=864e5,agora=Date.parse(A.AGORA),tela=async(firme,dias)=>{const p=await abre({...D(),'pat-salvo':agora-dias*DIA,'pat-mudou':agora},{antes:`navigator.storage.persist=async()=>${firme}`});await p.waitForFunction(f=>claude.firme===f,firme);await p.waitForTimeout(3300);const r=await p.evaluate(()=>document.body.textContent.includes('Seus dados só existem neste aparelho'));await fecha(p);return r};
  ok.deepEqual(await Promise.all([tela(false,8),tela(false,6),tela(true,8),tela(true,31)]),[true,false,false,true])});
test('quem já tinha uma senha de 6 letras continua entrando',async()=>{const p=await abre();await p.evaluate(()=>claude.senha.cria('abc123'));await p.reload();ok.match(await entra(p,'errada'),/./);ok.equal(await p.evaluate(()=>window.T?.R?.length||0),0);await p.fill('#tvS','abc123');await p.click('#tvO');await p.waitForFunction(()=>window.T?.R?.length);ok.equal((await estado(p)).R,6)});
