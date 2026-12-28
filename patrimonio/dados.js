// Guarda tudo neste aparelho, no formato que o app usa. Com senha, guarda cifrado. Nada sai daqui.
{
  try{const n=localStorage.getItem('pat-nota');if(/^(2|5|10|20|50|200)$/.test(n))document.documentElement.dataset.nota=n;document.querySelector('meta[name=theme-color]').content=getComputedStyle(document.documentElement).getPropertyValue('--tinta').trim()}catch{}
  const ls=localStorage, COFRE='pat-cofre', SEG=['pat-dados','pat-b3','pat-b3-neg','pat-custos'], ESPERA=5*6e4;
  const vazio=()=>({registros:{},extrato:{},b3:{},ajustes:null}), copia=v=>v==null?v:JSON.parse(JSON.stringify(v));
  const lj=(k,d)=>{try{return JSON.parse(ls.getItem(k))??d}catch{return d}}, marca=k=>ls.setItem(k,JSON.stringify(Date.now()));
  let M={}, cofre=lj(COFRE,null), dek=null; // M é o que está aberto na memória, dek é a chave dos dados

  // AES-GCM de 256 bits. A senha vira chave por PBKDF2 e serve só para abrir a chave dos dados
  const TE=new TextEncoder, TD=new TextDecoder, sorte=n=>crypto.getRandomValues(new Uint8Array(n));
  const b64=b=>{let s='';for(const x of new Uint8Array(b))s+=String.fromCharCode(x);return btoa(s)}, un=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
  const fecha=async(k,b)=>{const iv=sorte(12);return{iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},k,b))}};
  const abre=async(k,x)=>new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(x.iv)},k,un(x.ct)));
  const chave=b=>crypto.subtle.importKey('raw',b,'AES-GCM',false,['encrypt','decrypt']);
  const daSenha=async(s,w)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:un(w.sal),iterations:w.it},await crypto.subtle.importKey('raw',TE.encode(s.normalize('NFKC')),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const le=async(c,crua)=>{const k=await chave(crua),m=JSON.parse(TD.decode(await abre(k,c)));if(!m['pat-dados']?.registros)throw Error('formato');return{k,crua,m}};
  const porSenha=async(c,s)=>le(c,await abre(await daSenha(s,c.senha),c.senha));
  // a digital entrega sempre o mesmo segredo para o mesmo sal, e esse segredo abre a chave dos dados
  const segredo=async(id,sal)=>{const a=await navigator.credentials.get({publicKey:{challenge:sorte(32),allowCredentials:[{type:'public-key',id:un(id)}],userVerification:'required',extensions:{prf:{eval:{first:un(sal)}}},timeout:6e4}}),r=a?.getClientExtensionResults().prf?.results?.first;if(!r)throw Error('semprf');return new Uint8Array(r)};
  const porDigital=async c=>le(c,await abre(await chave(await segredo(c.bio.id,c.bio.sal)),c.bio));
  const entra=x=>{dek={k:x.k,crua:x.crua};M=x.m;for(const k of SEG)ls.removeItem(k)};

  let fila=Promise.resolve();
  const salvaCofre=(mais={})=>fila=fila.catch(()=>{}).then(async()=>{const c={...cofre,...mais,...await fecha(dek.k,TE.encode(JSON.stringify(M)))};ls.setItem(COFRE,JSON.stringify(c));cofre=c});
  const poe=(k,v)=>{const a=M[k];if(v==null)delete M[k];else M[k]=copia(v);
    try{marca('pat-mudou');if(dek)return salvaCofre();v==null?ls.removeItem(k):ls.setItem(k,JSON.stringify(v))}catch(e){if(a===undefined)delete M[k];else M[k]=a;throw e}};
  const D=()=>M['pat-dados']??=vazio(), ouvem={}, nome=p=>p.split('/').pop();
  const foto=c=>c==='ajustes'?{exists:!!D().ajustes,data:()=>copia(D().ajustes||{}),metadata:{fromCache:false}}:{docs:Object.entries(D()[c]).map(([id,v])=>({id,data:()=>copia(v)})),metadata:{fromCache:false}};
  const conta=c=>queueMicrotask(()=>(ouvem[c]||[]).forEach(f=>f(foto(c))));
  const grava=async(c,muda)=>{const antes=copia(D()),d=D();muda(d);try{await poe('pat-dados',d)}catch(e){M['pat-dados']=antes;throw e}conta(c)};
  const escuta=(c,f)=>{(ouvem[c]??=[]).push(f);queueMicrotask(()=>f(foto(c)))};
  const db={
    collection:p=>{const c=nome(p);return{doc:(id=crypto.randomUUID())=>({id,set:async v=>grava(c,d=>{d[c][id]=copia(v)}),delete:async()=>grava(c,d=>{delete d[c][id]})}),varios:async L=>grava(c,d=>{for(const[id,v]of L)if(v==null)delete d[c][id];else d[c][id]=copia(v)}),onSnapshot:f=>escuta(c,f)}},
    doc:()=>({set:async v=>grava('ajustes',d=>{d.ajustes=copia(v)}),onSnapshot:f=>escuta('ajustes',f)})
  };

  // com senha, o backup é o próprio cofre, sem a parte da digital que só vale neste aparelho
  const backup=async()=>{await fila.catch(()=>{});const em=new Date().toISOString();if(dek){const{bio,...c}=cofre;return{app:'patrimonio',versao:2,em,cofre:c}}
    return{app:'patrimonio',versao:1,em,dados:copia(D()),...Object.fromEntries(SEG.slice(1).map(k=>[k,copia(M[k])??null]))}};
  const cru=()=>Object.fromEntries([COFRE,...SEG].map(k=>[k,ls.getItem(k)])), poeCru=o=>{for(const k in o)o[k]==null?ls.removeItem(k):ls.setItem(k,o[k])};
  // troca tudo pelo que está no arquivo. Devolve o que havia antes, para poder desfazer
  const restaura=async(o,s)=>{
    if(o?.app!=='patrimonio'||!(o.cofre?.senha||o.dados?.registros))throw Error('formato');
    let x=null;if(o.cofre){if(s==null)throw Error('senha');x=await porSenha(o.cofre,s)}
    await fila.catch(()=>{});const tinha=Object.keys(D().registros).length>0,antes=cru();
    try{
      if(x){const c={v:1,senha:o.cofre.senha,iv:o.cofre.iv,ct:o.cofre.ct};if(dek&&cofre?.bio&&b64(dek.crua)===b64(x.crua))c.bio=cofre.bio;ls.setItem(COFRE,JSON.stringify(c));cofre=c;entra(x)}
      else{const m={'pat-dados':{...vazio(),...copia(o.dados)}};for(const k of SEG.slice(1))if(o[k]!=null)m[k]=copia(o[k]);M=m;if(dek)await salvaCofre();else for(const k of SEG)m[k]==null?ls.removeItem(k):ls.setItem(k,JSON.stringify(m[k]))}
    }catch(e){poeCru(antes);throw e}
    ls.removeItem('pat-taxas');marca('pat-salvo');marca('pat-mudou');return tinha?antes:null};

  const criaSenha=async s=>{const velho=cru(),nova=!dek,w={sal:b64(sorte(16)),it:6e5};D();if(nova){const crua=sorte(32);dek={k:await chave(crua),crua}}
    try{Object.assign(w,await fecha(await daSenha(s,w),dek.crua));await salvaCofre({v:1,senha:w});await porSenha(lj(COFRE,{}),s)}catch(e){poeCru(velho);cofre=lj(COFRE,null);if(nova)dek=null;throw e}
    for(const k of SEG)ls.removeItem(k)};
  const tiraSenha=async()=>{await fila.catch(()=>{});for(const k of SEG)M[k]==null?ls.removeItem(k):ls.setItem(k,JSON.stringify(M[k]));ls.removeItem(COFRE);cofre=null;dek=null};
  const podeDigital=async()=>{try{return!!await window.PublicKeyCredential?.isUserVerifyingPlatformAuthenticatorAvailable?.()}catch{return false}};
  const ligaDigital=async()=>{const sal=sorte(32),c=await navigator.credentials.create({publicKey:{challenge:sorte(32),rp:{name:'Patrimônio'},user:{id:sorte(16),name:'Patrimônio',displayName:'Patrimônio'},pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',residentKey:'required',userVerification:'required'},extensions:{prf:{eval:{first:sal}}},timeout:6e4}});
    const p=c.getClientExtensionResults().prf;if(!p?.enabled)throw Error('semprf');
    const id=b64(c.rawId),b={id,sal:b64(sal)},r=p.results?.first?new Uint8Array(p.results.first):await segredo(id,b.sal);Object.assign(b,await fecha(await chave(r),dek.crua));await salvaCofre({bio:b})};

  const SENHA={ligada:()=>!!dek,digital:()=>!!cofre?.bio,podeDigital,cria:criaSenha,tira:tiraSenha,confere:s=>porSenha(cofre,s).then(()=>true,()=>false),ligaDigital,tiraDigital:()=>salvaCofre({bio:undefined})};
  window.claude={local:true,use:async n=>n==='db'?db:{id:async()=>'eu'},backup,restaura,desfaz:poeCru,senha:SENHA,
    pega:(k,d)=>SEG.includes(k)?copia(M[k])??d:lj(k,d),
    guarda:(k,v)=>{try{if(SEG.includes(k))poe(k,v)?.catch(()=>dispatchEvent(new Event('pat-falhou')));else ls.setItem(k,JSON.stringify(v));return true}catch{return false}}};
  addEventListener('storage',e=>{if(e.key===null||e.key===COFRE||SEG.includes(e.key))location.reload()});
  navigator.storage?.persist?.().catch(()=>{});

  const parte=()=>{const s=document.createElement('script');s.src='app.js';document.body.append(s)};
  if(!cofre){for(const k of SEG){const v=lj(k,null);if(v!=null)M[k]=v}parte()}
  else{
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
    const pronto=x=>{entra(x);t.remove();parte()};let indo=false;
    const tenta=async(f,erro)=>{if(indo)return;indo=true;g('tvO').disabled=g('tvD').disabled=true;diz('');try{pronto(await f())}catch(e){const m=erro(e);diz(m);g('tvS').focus();if(m)g('tvS').select()}finally{indo=false;if(t.isConnected)g('tvO').disabled=g('tvD').disabled=false}};
    t.querySelector('form').onsubmit=e=>{e.preventDefault();const s=g('tvS').value;if(!s)return diz('Digite a senha.');tenta(()=>porSenha(cofre,s),()=>'Senha errada.')};
    const digital=()=>tenta(()=>porDigital(cofre),e=>e?.name==='NotAllowedError'||e?.name==='AbortError'?'':'A digital não funcionou. Use a senha.');
    g('tvD').hidden=!cofre.bio;g('tvD').onclick=digital;g('tvX').onclick=()=>{const p=g('tvP');p.hidden=!p.hidden;g('tvX').setAttribute('aria-expanded',!p.hidden)};
    let certo=0;g('tvA').onclick=e=>{if(Date.now()-certo<6e3){for(const k of [COFRE,...SEG,'pat-mudou','pat-salvo','pat-taxas','pat-semsenha'])ls.removeItem(k);location.reload()}else{certo=Date.now();e.target.textContent='Toque de novo para apagar'}};
    if(cofre.bio&&!document.hidden)digital();else g('tvS').focus();
  }
  // fora da tela por mais de 5 minutos, pede a senha de novo
  let saiu=0;document.addEventListener('visibilitychange',()=>{if(!dek)return;if(document.hidden)saiu=Date.now();else if(saiu&&Date.now()-saiu>ESPERA){document.body.hidden=true;location.reload()}});
}
