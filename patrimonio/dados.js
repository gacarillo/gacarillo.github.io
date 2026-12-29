// Guarda tudo neste aparelho, no formato que o app usa. Com senha, guarda cifrado. Nada sai daqui.
{
  try{const n=localStorage.getItem('pat-nota');if(/^(2|5|10|20|50|200)$/.test(n))document.documentElement.dataset.nota=n;document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--tinta').trim()}catch{}
  const ls=localStorage, COFRE='pat-cofre', SEG=['pat-dados','pat-b3','pat-b3-neg','pat-custos','pat-arqs'], ESPERA=5*6e4, VERSAO=2;
  const vazio=()=>({registros:{},extrato:{},b3:{},ajustes:null}), copia=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const lj=(k,d)=>{try{return JSON.parse(ls.getItem(k))??d}catch{return d}}, marca=k=>{try{ls.setItem(k,JSON.stringify(Date.now()))}catch{}};
  // cada gaveta tem um formato. FORMA devolve o valor em ordem ou undefined quando ele não serve
  const obj=v=>v!=null&&typeof v==='object'&&!Array.isArray(v);
  const FORMA={
    'pat-dados':v=>{if(!obj(v)||!obj(v.registros))return;const r={...vazio(),...v};for(const c of['registros','extrato','b3']){r[c]??={};if(!obj(r[c]))return;for(const id in r[c])if(!obj(r[c][id]))delete r[c][id]}if(!obj(r.ajustes))r.ajustes=null;return r},
    'pat-b3':v=>Array.isArray(v)?v.filter(p=>obj(p)&&p.d&&Array.isArray(p.itens)):undefined,
    'pat-b3-neg':v=>Array.isArray(v)?v.filter(Array.isArray):undefined,
    'pat-custos':v=>obj(v)?v:undefined,
    'pat-arqs':v=>Array.isArray(v)?v.filter(x=>obj(x)&&x.id&&x.h):undefined};
  const RUIM=[]; // gavetas que existem mas não abriram. Nunca viram vazio em silêncio
  const lc=t=>{try{const c=JSON.parse(t);return obj(c)&&c.senha?.ct&&c.ct?c:null}catch{return null}};
  let M={}, cofre=lc(ls.getItem(COFRE)), dek=null; // M é o que está aberto na memória, dek é a chave dos dados

  // AES-GCM de 256 bits. A senha vira chave por PBKDF2 e serve só para abrir a chave dos dados
  const TE=new TextEncoder, TD=new TextDecoder, sorte=n=>crypto.getRandomValues(new Uint8Array(n));
  const b64=b=>{const u=new Uint8Array(b);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}, un=t=>{const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u};
  const resumo=async b=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',b))].map(x=>x.toString(16).padStart(2,'0')).join('');
  const fecha=async(k,b)=>{const iv=sorte(12);return{iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,b))}};
  const abre=async(k,x)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(x.iv)},k,un(x.ct)));
  const chave=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
  const daSenha=async(s,w)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un(w.sal),iterations:w.it},await crypto.subtle.importKey('raw',TE.encode(s.normalize('NFKC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  // quando a senha abre a chave mas os dados não abrem, o erro leva a chave, para uma cópia poder entrar no lugar
  const le=async(c,crua)=>{const k=await chave(crua),marca=(await resumo(crua)).slice(0,16);let m;try{m=JSON.parse(TD.decode(await abre(k,c)));for(const s of SEG)if(m[s]!=null){const v=FORMA[s](m[s]);v===undefined?delete m[s]:m[s]=v}}catch{m=null}if(!m?.['pat-dados'])throw Object.assign(Error('formato'),{crua});return{k,crua,marca,m}};
  const porSenha=async(c,s)=>le(c,await abre(await daSenha(s,c.senha),c.senha));
  // a digital entrega sempre o mesmo segredo para o mesmo sal, e esse segredo abre a chave dos dados
  const segredo=async(id,sal)=>{const a=await navigator.credentials.get({publicKey:{challenge:sorte(32),allowCredentials:[{type:'public-key',id:un(id)}],userVerification:'required',extensions:{prf:{eval:{first:un(sal)}}},timeout:6e4}}),r=a?.getClientExtensionResults().prf?.results?.first;if(!r)throw Error('semprf');return new Uint8Array(r)};
  const porDigital=async c=>le(c,await abre(await chave(await segredo(c.bio.id,c.bio.sal)),c.bio));
  const entra=x=>{dek={k:x.k,crua:x.crua,marca:x.marca};M=x.m;for(const k of SEG)ls.removeItem(k)};

  // o cofre é um texto só. Quem chega enquanto uma gravação ainda espera a vez pega carona nela, porque ela lê M na hora de gravar
  let fila=Promise.resolve(), vez=null;
  const salvaCofre=mais=>{if(!mais&&vez)return vez;const v=fila=fila.catch(()=>{}).then(async()=>{if(vez===v)vez=null;const c={...cofre,...mais,...await fecha(dek.k,TE.encode(JSON.stringify(M)))};ls.setItem(COFRE,JSON.stringify(c));cofre=c});if(!mais)vez=v;return v};
  const persiste=k=>{marca('pat-mudou');if(dek)return salvaCofre();M[k]==null?ls.removeItem(k):ls.setItem(k,JSON.stringify(M[k]))};
  const poe=(k,v)=>{const a=M[k],n=v==null?undefined:copia(v),bota=x=>{if(x===undefined)delete M[k];else M[k]=x},volta=e=>{if(M[k]===n)bota(a);throw e};bota(n);try{return persiste(k)?.catch(volta)}catch(e){volta(e)}};
  const D=()=>M['pat-dados']??=vazio(), ouvem={}, nome=p=>p.split('/').pop();
  const foto=c=>c==='ajustes'?{exists:!!D().ajustes,data:()=>copia(D().ajustes||{}),metadata:{fromCache:false}}:{docs:Object.entries(D()[c]).map(([id,v])=>({id,data:()=>copia(v)})),metadata:{fromCache:false}};
  const conta=c=>queueMicrotask(()=>(ouvem[c]||[]).forEach(f=>f(foto(c))));
  // L é uma lista de [id, valor], e valor vazio apaga. Se não couber, volta só o que esta gravação mudou, porque outra pode ter vindo depois
  const grava=async(c,L)=>{const N=L.map(([id,v])=>[id,v==null?undefined:copia(v)]),V=L.map(([id])=>[id,D()[c][id]]),bota=P=>{const g=D()[c];for(const[id,v]of P)if(v===undefined)delete g[id];else g[id]=v};bota(N);
    try{await persiste('pat-dados')}catch(e){bota(V.filter(([id],i)=>D()[c][id]===N[i][1]).reverse());throw e}conta(c)};
  const escuta=(c,f)=>{(ouvem[c]??=[]).push(f);queueMicrotask(()=>f(foto(c)))};
  const db={
    collection:p=>{const c=nome(p);return{doc:(id=crypto.randomUUID())=>({id,set:async v=>grava(c,[[id,v]]),delete:async()=>grava(c,[[id,null]])}),varios:async L=>grava(c,L),onSnapshot:f=>escuta(c,f)}},
    doc:()=>({set:async v=>{const a=D().ajustes,n=D().ajustes=copia(v);try{await persiste('pat-dados')}catch(e){if(D().ajustes===n)D().ajustes=a;throw e}conta('ajustes')},onSnapshot:f=>escuta('ajustes',f)})
  };

  // ---------- gaveta. O IndexedDB guarda os arquivos que a pessoa abriu, inteiros, e cópias dos dados. O espaço dele é à parte
  let gav=null;
  const LOJAS=['fichas','brutos','copias'], gaveta=()=>gav??=new Promise((ok,no)=>{const q=indexedDB.open('pat-gaveta',1);q.onupgradeneeded=()=>{for(const l of LOJAS)q.result.createObjectStore(l)};q.onsuccess=()=>{const d=q.result;d.onversionchange=()=>{d.close();gav=null};d.onclose=()=>{gav=null};ok(d)};q.onerror=()=>no(q.error);q.onblocked=()=>no(Error('gaveta'))}).catch(e=>{gav=null;throw e});
  // f recebe as lojas e pode devolver um pedido, que vira a resposta
  const na=async(lojas,modo,f)=>{const d=await gaveta();return new Promise((ok,no)=>{const t=d.transaction(lojas,modo),r=f(...lojas.map(l=>t.objectStore(l)));t.oncomplete=()=>ok(r?.result);t.onerror=t.onabort=()=>no(t.error||Error('gaveta'))})};
  // com senha, tudo na gaveta fica cifrado com a chave dos dados. k diz qual chave fechou, porque um backup de outra senha traz outra chave
  const lacra=async(b,c=dek)=>{if(typeof b==='string')b=TE.encode(b);if(!c)return{k:null,d:b};const iv=sorte(12);return{k:c.marca,iv,d:new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},c.k,b))}};
  const chaveDe=async(k,c)=>k===c?.marca?c.k:dek&&M['pat-chaves']?.[k]?chave(un(M['pat-chaves'][k])):null;
  const deslacra=async(r,d=dek)=>{if(!r.k)return r.d;const c=await chaveDe(r.k,d);if(!c)throw Error('chave');return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:r.iv},c,r.d))};
  const abreJ=async(r,d)=>JSON.parse(TD.decode(await deslacra(r,d)));

  // ---------- arquivos originais. A ficha diz o que é, de quando é, o que a pessoa respondeu e o que o app leu. O bruto é o arquivo, byte a byte
  const ARQ={
    id:async b=>(await resumo(b)).slice(0,32),
    guarda:async(ficha,bytes)=>{const b=new Uint8Array(bytes),id=await ARQ.id(b),[F,B]=[await lacra(JSON.stringify({...ficha,id,tam:b.length})),await lacra(b)];await na(['fichas','brutos'],'readwrite',(x,y)=>{x.put(F,id);y.put(B,id)});confereChave(F,B);return id},
    quantos:()=>na(['fichas'],'readonly',x=>x.count()),
    lista:async()=>{const L=await na(['fichas'],'readonly',x=>x.getAll()),O=[];for(const r of L||[])try{O.push(await abreJ(r))}catch{}return O.sort((a,b)=>a.em-b.em)},
    pega:async id=>{const r=await na(['fichas'],'readonly',x=>x.get(id));return r?abreJ(r):null},
    bytes:async id=>{const r=await na(['brutos'],'readonly',x=>x.get(id));if(!r)throw Error('sumiu');return deslacra(r)},
    // troca a ficha inteira, sem mexer no arquivo
    poe:async f=>{const F=await lacra(JSON.stringify(f));await na(['fichas'],'readwrite',x=>{x.put(F,f.id)});confereChave(F)},
    // em é o instante da ficha que quem chama conhece. Se a pessoa abriu o arquivo de novo nesse meio tempo, vale o que ela fez
    muda:async(id,p,em)=>{const f=await ARQ.pega(id);if(f&&(em==null||f.em===em))await ARQ.poe({...f,...p,id})},
    tira:async id=>na(['fichas','brutos'],'readwrite',(x,y)=>{x.delete(id);y.delete(id)}),
    resumo:async t=>(await resumo(TE.encode(t))).slice(0,16)};
  // se a senha mudou enquanto algo era gravado, o registro ficou com a chave velha. A faxina fecha de novo
  const confereChave=(...R)=>{if(R.some(r=>r.k!==(dek?.marca??null)))marca(REF)};

  // ---------- cópias de segurança. Uma ao abrir o app, se algo mudou desde a última, e outra antes de cada troca grande
  // tampa é a senha do cofre, para a cópia abrir mesmo que o cofre se estrague
  const tampaDe=c=>{const{iv,ct,...t}=c;return t}, contagem=m=>({r:Object.keys(m['pat-dados']?.registros||{}).length,e:new Set(Object.values(m['pat-dados']?.extrato||{}).map(d=>d.mes)).size,p:(m['pat-b3']||[]).length});
  const temAlgo=m=>{const n=contagem(m);return n.r+n.e+n.p>0||!!m['pat-b3-neg']?.length};
  const diaDe=e=>new Date(e).toLocaleDateString('sv');
  // ficam as 3 últimas, a última de cada um dos 7 dias mais novos e a última de cada um dos 12 meses mais novos
  const ficam=L=>{const F=new Set(L.slice(-3)),S=new Set,T=new Set;for(const e of[...L].reverse()){const d=diaDe(e),m=d.slice(0,7);if(!S.has(d)&&S.size<7){S.add(d);F.add(e)}if(!T.has(m)&&T.size<12){T.add(m);F.add(e)}}return F};
  const datas=async()=>(await na(['copias'],'readonly',x=>x.getAllKeys())).filter(k=>typeof k==='number');
  // o texto sai antes da primeira espera, então a cópia é do instante em que foi pedida. pat-copia guarda qual mudança a última cópia já tem, então um relógio errado não atrapalha
  const tiraCopia=async por=>{const mu=lj('pat-mudou',0);if(!temAlgo(M)||lj('pat-copia',null)===mu)return null;let em=Date.now();const n=JSON.stringify(contagem(M)),t=JSON.stringify(M),r={por,h:await lacra(n),c:await lacra(t),...dek&&cofre?{tampa:tampaDe(cofre)}:{}},L=await datas();while(L.includes(em))em++;
    await na(['copias'],'readwrite',x=>{x.put(r,em)});try{ls.setItem('pat-copia',JSON.stringify(mu))}catch{}
    const F=ficam([...L,em].sort((a,b)=>a-b)),fora=L.filter(e=>!F.has(e));if(fora.length)await na(['copias'],'readwrite',x=>{for(const e of fora)x.delete(e)});return em};
  // o texto que não abriu fica guardado inteiro, para dar para salvar e consertar depois
  const guardaEstrago=async(k,t)=>{const em=Date.now(),l=await lacra(t);await na(['copias'],'readwrite',x=>{x.put({k,l,em},`estragado ${em} ${k}`)})};
  const estragos=async()=>(await na(['copias'],'readonly',x=>x.getAllKeys())).filter(k=>typeof k==='string'&&k.startsWith('estragado '));
  const COPIAS={
    lista:async()=>{const O=[];for(const em of(await datas()).sort((a,b)=>b-a)){const r=await na(['copias'],'readonly',x=>x.get(em));try{O.push({em,por:r.por,n:await abreJ(r.h)})}catch{}}return O},
    volta:async em=>{const r=await na(['copias'],'readonly',x=>x.get(em));if(!r)throw Error('sumiu');const m=arruma(await abreJ(r.c));if(!m['pat-dados'])throw Error('formato');await tiraCopia('antes de voltar uma cópia').catch(()=>{});return trocaTudo(m)},
    agora:tiraCopia,
    quantas:()=>na(['copias'],'readonly',x=>x.count(IDBKeyRange.upperBound(Infinity))),
    estragado:async()=>{const O=[];for(const e of await estragos()){const r=await na(['copias'],'readonly',x=>x.get(e));try{O.push({k:r.k,em:r.em,t:TD.decode(await deslacra(r.l))})}catch{}}return O}};
  const arruma=o=>{const m={};for(const k of SEG)if(o[k]!=null){const v=FORMA[k](o[k]);if(v===undefined)throw Error('formato');m[k]=v}return m};

  // ---------- trocar tudo de uma vez. O velho sai antes de o novo entrar, porque os dois juntos podem não caber. Se algo falhar, volta como estava
  const cru=()=>Object.fromEntries([COFRE,...SEG].map(k=>[k,ls.getItem(k)]));
  const poeCru=o=>{const antes=cru(),bota=x=>{for(const k in x)ls.removeItem(k);for(const k in x)if(x[k]!=null)ls.setItem(k,x[k])};try{bota(o)}catch(e){bota(antes);throw Error('espaco')}};
  const textos=m=>Object.fromEntries(SEG.map(k=>[k,m[k]==null?null:JSON.stringify(m[k])]));
  const trocaTudo=async m=>{await fila.catch(()=>{});const tinha=Object.keys(D().registros).length>0,antes=cru(),velho=M,ch=M['pat-chaves'];M={'pat-dados':vazio(),...m,...ch?{'pat-chaves':ch}:{}};
    try{if(dek)await salvaCofre();else poeCru(textos(M))}catch(e){M=velho;throw e?.message==='espaco'?e:Error('espaco')}
    ls.removeItem('pat-taxas');marca('pat-mudou');return tinha?antes:null};

  // com senha, o backup é o próprio cofre, sem a parte da digital que só vale neste aparelho. Com tudo, leva também os arquivos originais
  const emTexto=r=>({k:r.k,...r.iv?{iv:b64(r.iv)}:{},d:b64(r.d)}), doTexto=r=>({k:r.k??null,...r.iv?{iv:un(r.iv)}:{},d:un(r.d)}), LIMITE=25*1048576;
  // do mais novo para o mais antigo, até o limite. faltou diz quantos não couberam
  const levaArquivos=async()=>{const O=[],L=await ARQ.lista().catch(()=>[]);let n=0,faltou=0;for(const{id,tam}of L.reverse())try{if(n+tam>LIMITE)throw 0;const[f,b]=[await na(['fichas'],'readonly',x=>x.get(id)),await na(['brutos'],'readonly',x=>x.get(id))];O.push({id,f:emTexto(f),b:emTexto(b)});n+=tam}catch{faltou++}
    return{...O.length?{originais:O}:{},...faltou?{faltou}:{}}};
  const backup=async({tudo=false}={})=>{await fila.catch(()=>{});const em=new Date().toISOString(),mais=tudo?await levaArquivos():{};if(dek){const{bio,...c}=cofre;return{app:'patrimonio',versao:2,em,cofre:c,...mais}}
    return{app:'patrimonio',versao:1,em,dados:copia(D()),...Object.fromEntries(SEG.slice(1).map(k=>[k,copia(M[k])??null])),...mais}};
  // os originais do backup se juntam aos que já estão aqui, e ficam cifrados se o app tem senha. Do arquivo que os dois têm vale a ficha do backup, que combina com os dados que entraram, com as leituras que só esta tinha
  const poeArquivos=async L=>{if(!Array.isArray(L))return;for(const o of L)try{if(!/^[\da-f]{32}$/.test(o.id))continue;let f=doTexto(o.f),b=doTexto(o.b);const a=await ARQ.pega(o.id).catch(()=>null);
      if(a){const n=await abreJ(f),{[n.h]:_,...ant}={...a.ant,[a.h]:a.sai,...n.ant};await ARQ.poe({...n,id:o.id,ant});continue}
      if(dek&&!f.k)f=await lacra(f.d);if(dek&&!b.k)b=await lacra(b.d);await na(['fichas','brutos'],'readwrite',(x,y)=>{x.put(f,o.id);y.put(b,o.id)})}catch{}
    ls.removeItem('pat-lido')};
  // troca tudo pelo que está no arquivo. Confere antes de mexer e devolve o que havia, para poder desfazer
  const restaura=async(o,s)=>{
    if(o?.app!=='patrimonio')throw Error('formato');if(+o.versao>VERSAO)throw Error('novo');
    let x=null,m=null;if(o.cofre?.senha){if(s==null)throw Error('senha');x=await porSenha(o.cofre,s)}else m=arruma({'pat-dados':o.dados??0,...Object.fromEntries(SEG.slice(1).map(k=>[k,o[k]]))});
    await fila.catch(()=>{});await tiraCopia('antes de restaurar um backup').catch(()=>{});let antes;
    if(m)antes=await trocaTudo(m);
    else{const tinha=Object.keys(D().registros).length>0,cruA=cru(),velho=[M,cofre,dek],c={v:1,senha:o.cofre.senha,iv:o.cofre.iv,ct:o.cofre.ct},ch={...M['pat-chaves'],...x.m['pat-chaves']};if(dek&&cofre?.bio&&dek.marca===x.marca)c.bio=cofre.bio;if(dek&&dek.marca!==x.marca)ch[dek.marca]=b64(dek.crua);delete ch[x.marca];
      try{poeCru({[COFRE]:JSON.stringify(c),...Object.fromEntries(SEG.map(k=>[k,null]))});cofre=c;entra(x);if(Object.keys(ch).length){M['pat-chaves']=ch;await salvaCofre()}}catch(e){[M,cofre,dek]=velho;poeCru(cruA);throw e}
      ls.removeItem('pat-taxas');marca('pat-mudou');marca(REF);antes=tinha?cruA:null}
    marca('pat-salvo');await poeArquivos(o.originais);return antes};
  // o que havia antes de restaurar fica na gaveta até a pessoa decidir. Lá cabe mais que no sessionStorage
  const guardaDesfaz=async a=>{await na(['copias'],'readwrite',x=>{x.put({cru:a},'desfaz')});return true}, pegaDesfaz=async()=>(await na(['copias'],'readonly',x=>x.get('desfaz')))?.cru||null, tiraDesfaz=async()=>na(['copias'],'readwrite',x=>{x.delete('desfaz')});

  // deixa tudo na gaveta fechado com a chave c, ou aberto quando c é nulo. O aviso em REF fica até terminar, então uma parada no meio continua depois. Devolve quantos não deram certo
  const REF='pat-refecha', refecha=async c=>{const alvo=c?.marca??null;let falhou=0;marca(REF);const troca=async f=>{try{await f()}catch(e){if(e?.message!=='chave')falhou++}};
    for(const id of await na(['fichas'],'readonly',x=>x.getAllKeys()))await troca(async()=>{const[f,b]=[await na(['fichas'],'readonly',x=>x.get(id)),await na(['brutos'],'readonly',x=>x.get(id))];if(!f||!b||f.k===alvo&&b.k===alvo)return;const F=await lacra(await deslacra(f),c),B=await lacra(await deslacra(b),c);await na(['fichas','brutos'],'readwrite',(x,y)=>{x.put(F,id);y.put(B,id)})});
    for(const e of await datas())await troca(async()=>{const{tampa,...r}=await na(['copias'],'readonly',x=>x.get(e))||{};if(!r.c||r.c.k===alvo)return;const n={...r,h:await lacra(await deslacra(r.h),c),c:await lacra(await deslacra(r.c),c),...c&&cofre?{tampa:tampaDe(cofre)}:{}};await na(['copias'],'readwrite',x=>{x.put(n,e)})});
    for(const e of await estragos())await troca(async()=>{const r=await na(['copias'],'readonly',x=>x.get(e));if(r.l.k===alvo)return;const n={...r,l:await lacra(await deslacra(r.l),c)};await na(['copias'],'readwrite',x=>{x.put(n,e)})});
    if(!falhou)ls.removeItem(REF);return falhou};
  // um tempo depois de abrir, quando ninguém mais vai desfazer nada, arruma a gaveta e confere se há cópia do que está guardado
  const faxina=async()=>{await tiraDesfaz();if(ls.getItem(REF))await refecha(dek);if(!(await datas()).length)ls.removeItem('pat-copia');await tiraCopia('com o app aberto')};
  const sozinho=f=>navigator.locks?.request?navigator.locks.request('pat-gaveta',{ifAvailable:true},l=>l&&f()):f();

  // a senha nova só vale depois de abrir de novo o que ela fechou, ainda na memória. Até lá, nada do que está guardado muda
  const criaSenha=async s=>{await fila.catch(()=>{});D();const w={sal:b64(sorte(16)),it:6e5},crua=dek?.crua||sorte(32),d=dek||{k:await chave(crua),crua,marca:(await resumo(crua)).slice(0,16)},t=JSON.stringify(M);
    Object.assign(w,await fecha(await daSenha(s,w),crua));const c={...cofre,v:1,senha:w,...await fecha(d.k,TE.encode(t))};await porSenha(c,s);await fila.catch(()=>{});
    poeCru({[COFRE]:JSON.stringify(c),...Object.fromEntries(SEG.map(k=>[k,null]))});cofre=c;dek=d;if(JSON.stringify(M)!==t)await salvaCofre();
    // o que está na gaveta também passa a ficar cifrado, e as cópias abrem com a senha nova
    try{await tiraDesfaz();await refecha(dek);for(const e of await datas()){const r=await na(['copias'],'readonly',x=>x.get(e));if(r?.c.k===dek.marca)await na(['copias'],'readwrite',x=>{x.put({...r,tampa:tampaDe(cofre)},e)})}}catch{}};
  // primeiro abre a gaveta e só depois joga a chave fora
  const tiraSenha=async()=>{await fila.catch(()=>{});if(await refecha(null).catch(()=>0)){refecha(dek).catch(()=>{});throw Error('gaveta')}try{poeCru({[COFRE]:null,...textos(M)})}catch(e){refecha(dek).catch(()=>{});throw e}delete M['pat-chaves'];cofre=null;dek=null};
  const podeDigital=async()=>{try{return!!await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.()}catch{return false}};
  const ligaDigital=async()=>{const sal=sorte(32),c=await navigator.credentials.create({publicKey:{challenge:sorte(32),rp:{name:'Patrimônio'},user:{id:sorte(16),name:'Patrimônio',displayName:'Patrimônio'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},extensions:{prf:{eval:{first:sal}}},timeout:6e4}});
    const p=c.getClientExtensionResults().prf;if(!p?.enabled)throw Error('semprf');
    const id=b64(c.rawId),b={id,sal:b64(sal)},r=p.results?.first?new Uint8Array(p.results.first):await segredo(id,b.sal);Object.assign(b,await fecha(await chave(r),dek.crua));await salvaCofre({bio:b})};

  const SENHA={ligada:()=>!!dek,digital:()=>!!cofre?.bio,podeDigital,cria:criaSenha,tira:tiraSenha,confere:s=>porSenha(cofre,s).then(()=>true,()=>false),ligaDigital,tiraDigital:()=>salvaCofre({bio:undefined})};
  // arquivo compartilhado passa logo para a memória e sai do cache do navegador, que não é cifrado. Se o app fechar antes da senha, basta compartilhar de novo
  const recebidos=(async()=>{const F=[];try{if(await caches.has('pat-recebidos')){const c=await caches.open('pat-recebidos');for(const r of await c.keys()){const v=await c.match(r);if(v)F.push(new File([await v.arrayBuffer()],decodeURIComponent(v.headers.get('x-nome')||'arquivo')));await c.delete(r)}}}catch{}return F})();
  const SOCORRO=[]; // o que precisou voltar de uma cópia, para o app contar à pessoa
  window.claude={local:true,use:async n=>n==='db'?db:{id:async()=>'eu'},backup,restaura,desfaz:poeCru,senha:SENHA,arquivos:ARQ,copias:COPIAS,guardaDesfaz,pegaDesfaz,tiraDesfaz,faxina:()=>sozinho(faxina),sozinho,recebidos:async()=>recebidos.then(F=>F.splice(0)),socorro:SOCORRO,firme:null,
    pega:(k,d)=>SEG.includes(k)?copia(M[k])??d:lj(k,d),
    guarda:(k,v)=>{try{if(SEG.includes(k))poe(k,v)?.catch(()=>dispatchEvent(new Event('pat-falhou')));else ls.setItem(k,JSON.stringify(v));return true}catch{return false}}};
  addEventListener('storage',e=>{if(e.key===null||e.key===COFRE||SEG.includes(e.key))location.reload()});
  navigator.storage?.persist?.().then(f=>{claude.firme=f},()=>{});

  const parte=()=>{tiraCopia('ao abrir').catch(()=>{});const s=document.createElement('script');s.src='app.js';document.body.append(s)};
  const abreClaro=()=>{for(const k of SEG){const t=ls.getItem(k);if(t==null)continue;let v;try{v=FORMA[k](JSON.parse(t))}catch{}if(v===undefined)RUIM.push([k,t]);else M[k]=v}};
  // algo que existia não abriu, ou tudo sumiu. Primeiro guarda o que está estragado e procura a última cópia boa, sem mexer em nada. Quem mexe é a função que sai daqui, de uma vez
  const procura=async()=>{for(const[k,t]of RUIM)await guardaEstrago(k,t);
    const falta=new Set(RUIM.map(r=>r[0])),tudo=!falta.size||falta.has(COFRE),acha=new Map;
    for(const e of(await datas()).sort((a,b)=>b-a)){const r=await na(['copias'],'readonly',x=>x.get(e));if(!r?.c)continue;
      // com senha, a cópia vira o cofre de novo e a senha de sempre abre
      if(r.tampa){if(tudo)return()=>{const c={v:1,...r.tampa,iv:b64(r.c.iv),ct:b64(r.c.d)};poeCru({[COFRE]:JSON.stringify(c)});cofre=c;SOCORRO.push({k:COFRE,em:e})};continue}
      if(r.c.k)continue;let m;try{m=arruma(await abreJ(r.c))}catch{continue}
      if(tudo)return()=>{poeCru({[COFRE]:null,...textos(m)});M=m;SOCORRO.push({k:'pat-dados',em:e})};
      for(const k of[...falta])if(m[k]!=null){acha.set(k,[m[k],e]);falta.delete(k)}if(!falta.size)break}
    return()=>{for(const[k]of RUIM){const a=acha.get(k);if(a){ls.setItem(k,JSON.stringify(a[0]));M[k]=a[0]}else ls.removeItem(k);SOCORRO.push({k,em:a?.[1]??null})}}};
  // sem a gaveta, o texto estragado muda de nome e continua no aparelho
  const semGaveta=()=>{for(const[k,t]of RUIM){ls.removeItem(k);try{ls.setItem('pat-ruim-'+k,t)}catch{ls.setItem(k,t)}SOCORRO.push({k,em:null})}};
  // a senha está certa, mas os dados do cofre não abriram. Entra a última cópia fechada com a mesma chave
  const resgata=async e=>{if(!e?.crua)throw e;const c={k:await chave(e.crua),marca:(await resumo(e.crua)).slice(0,16)};await guardaEstrago(COFRE,ls.getItem(COFRE));
    for(const d of(await datas()).sort((a,b)=>b-a))try{const r=await na(['copias'],'readonly',x=>x.get(d)),m=r.c.k===c.marca&&arruma(await abreJ(r.c,c));if(m?.['pat-dados'])return{...c,crua:e.crua,m,veio:d}}catch{}throw e};
  // ficam só as escolhas de aparência
  const FICA=['pat-nota','pat-efeitos','pat-periodo2','pat-inst','pat-oculto'], apagaTudo=async()=>{for(const k of Object.keys(ls))if(k.startsWith('pat-')&&!FICA.includes(k))ls.removeItem(k);for(const k of['pat-antes','pat-volta'])sessionStorage.removeItem(k);
    try{await caches.delete('pat-recebidos')}catch{}try{(await gaveta()).close();gav=null;await new Promise(k=>{const q=indexedDB.deleteDatabase('pat-gaveta');q.onsuccess=q.onerror=q.onblocked=k})}catch{}location.reload()};
  const comeca=()=>{if(!cofre)return parte();
    const t=document.createElement('div');t.id='trava';t.className='tinta';t.innerHTML=`<style>
#trava{position:fixed;inset:0;z-index:50;overflow:auto;display:grid;place-items:center;padding:24px 20px}body:has(>#trava){overflow:hidden}body>*:not(#trava,script){visibility:hidden}
#trava form{width:min(100%,360px);display:grid;gap:16px}#trava canvas{position:fixed;inset:auto 0 0;width:100%;height:46svh;pointer-events:none}#trava form{position:relative;margin-bottom:24svh}#trava p{color:var(--sobre2)}#trava h1{font-size:30px}#trava label{color:var(--sobre2)}#trava .cx{margin-top:6px;color:var(--ink)}#trava .erro{color:var(--perde)!important}#trava .lk{color:var(--sobre2)}#trava .bt[disabled]{opacity:.6}#tvP{display:grid;gap:12px}</style>
<canvas aria-hidden="true"></canvas><form novalidate><h1>Patrimônio</h1><input type="text" name="username" autocomplete="username" value="Patrimônio" hidden>
<label for="tvS">Senha<span class="cx"><input id="tvS" type="password" name="password" autocomplete="current-password" enterkeyhint="go"></span></label><p class="erro" id="tvE" role="alert" hidden></p>
<div class="bts"><button class="bt" type="submit" id="tvO">Entrar</button><button class="bt b2" type="button" id="tvD" hidden>Usar digital</button></div>
<button class="lk" type="button" id="tvX" aria-expanded="false" aria-controls="tvP">Esqueci a senha</button><div id="tvP" hidden><p>Sem a senha não há como abrir os dados deste aparelho. Dá para apagar tudo e restaurar um backup.</p><button class="bt b2" type="button" id="tvA">Apagar tudo</button></div></form>`;
    document.body.append(t);
    // as mesmas linhas finas do app, ainda sem nenhum número
    const ondas=()=>{const c=t.querySelector('canvas'),W=c.clientWidth,H=c.clientHeight,d=Math.min(3,devicePixelRatio||1),x=c.getContext('2d');c.width=W*d;c.height=H*d;x.scale(d,d);const G=x.createLinearGradient(0,0,W,0),e=getComputedStyle(document.documentElement);['--i1','--i2','--i3'].forEach((k,i)=>G.addColorStop(i/2,e.getPropertyValue(k).trim()));x.strokeStyle=G;x.lineWidth=.85;
      for(let k=0;k<40;k++){const u=k/40;x.globalAlpha=Math.sin(Math.PI*Math.min(1,u*1.06+.02))*.62;x.beginPath();for(let q=0;q<=W;q+=2.5)x.lineTo(q,14+u*H*.98+Math.sin(q/30-k*.3)*(3+9*u));x.stroke()}};ondas();addEventListener('resize',()=>t.isConnected&&ondas());
    const g=i=>document.getElementById(i),diz=m=>{g('tvE').textContent=m;g('tvE').hidden=!m};
    const pronto=async x=>{entra(x);if(x.veio){SOCORRO.push({k:COFRE,em:x.veio});await salvaCofre().catch(()=>{})}t.remove();parte()};let indo=false;
    const tenta=async(f,erro)=>{if(indo)return;indo=true;g('tvO').disabled=g('tvD').disabled=true;diz('');try{await pronto(await f().catch(resgata))}catch(e){const m=erro(e);diz(m);g('tvS').focus();if(m)g('tvS').select()}finally{indo=false;if(t.isConnected)g('tvO').disabled=g('tvD').disabled=false}};
    t.querySelector('form').onsubmit=e=>{e.preventDefault();const s=g('tvS').value;if(!s)return diz('Digite a senha.');tenta(()=>porSenha(cofre,s),e=>e?.message==='formato'?'A senha está certa, mas os dados não abriram. Restaure um backup.':'Senha errada.')};
    const digital=()=>tenta(()=>porDigital(cofre),e=>e?.name==='NotAllowedError'||e?.name==='AbortError'?'':'A digital não funcionou. Use a senha.');
    g('tvD').hidden=!cofre.bio;g('tvD').onclick=digital;g('tvX').onclick=()=>{const p=g('tvP');p.hidden=!p.hidden;g('tvX').setAttribute('aria-expanded',!p.hidden)};
    let certo=0;g('tvA').onclick=e=>{if(Date.now()-certo<6e3){apagaTudo()}else{certo=Date.now();e.target.textContent='Toque de novo para apagar'}};
    if(cofre.bio&&!document.hidden)digital();else g('tvS').focus();
  };
  {const t=ls.getItem(COFRE);if(t!=null&&!cofre)RUIM.push([COFRE,t]);if(!cofre)abreClaro();
    const nada=!cofre&&!RUIM.length&&SEG.every(k=>ls.getItem(k)==null);
    if(RUIM.length||nada)Promise.race([procura(),new Promise((_,n)=>setTimeout(n,4e3))]).then(f=>f(),semGaveta).catch(()=>{}).then(comeca);else comeca()}
  // fora da tela por mais de 5 minutos, pede a senha de novo
  let saiu=0;document.addEventListener('visibilitychange',()=>{if(!dek)return;if(document.hidden)saiu=Date.now();else if(saiu&&Date.now()-saiu>ESPERA){document.body.hidden=true;location.reload()}});
}
