// Guarda tudo neste aparelho, no mesmo formato que o app usa. Nada sai daqui.
{
  const CH='pat-dados', vazio=()=>({registros:{},extrato:{},b3:{},ajustes:null}), ls=localStorage;
  const pega=(k,d)=>{try{return JSON.parse(ls.getItem(k))??d}catch{return d}};
  let D={...vazio(),...pega(CH,{})};
  const ouvem={}, nome=p=>p.split('/').pop(), copia=v=>JSON.parse(JSON.stringify(v));
  const foto=c=>c==='ajustes'?{exists:!!D.ajustes,data:()=>copia(D.ajustes||{}),metadata:{fromCache:false}}:{docs:Object.entries(D[c]).map(([id,v])=>({id,data:()=>copia(v)})),metadata:{fromCache:false}};
  const conta=c=>queueMicrotask(()=>(ouvem[c]||[]).forEach(f=>f(foto(c))));
  const grava=(c,muda)=>{const antes=copia(D);muda();try{ls.setItem(CH,JSON.stringify(D));ls.setItem('pat-mudou',JSON.stringify(Date.now()))}catch(e){D=antes;throw e}conta(c)};
  const escuta=(c,f)=>{(ouvem[c]??=[]).push(f);queueMicrotask(()=>f(foto(c)))};
  const db={
    collection:p=>{const c=nome(p);return{doc:(id=crypto.randomUUID())=>({id,set:async v=>grava(c,()=>{D[c][id]=copia(v)}),delete:async()=>grava(c,()=>{delete D[c][id]})}),onSnapshot:f=>escuta(c,f)}},
    doc:()=>({set:async v=>grava('ajustes',()=>{D.ajustes=copia(v)}),onSnapshot:f=>escuta('ajustes',f)})
  };
  const EXTRA=['pat-b3','pat-b3-neg','pat-custos'];
  const backup=()=>({app:'patrimonio',versao:1,em:new Date().toISOString(),dados:copia(D),...Object.fromEntries(EXTRA.map(k=>[k,pega(k,null)]))});
  // troca tudo pelo que está no arquivo e devolve o que havia antes, para poder desfazer
  const restaura=o=>{if(o?.app!=='patrimonio'||!o.dados?.registros)throw Error('formato');const antes=backup();
    D={...vazio(),...copia(o.dados)};ls.setItem(CH,JSON.stringify(D));for(const k of EXTRA)o[k]==null?ls.removeItem(k):ls.setItem(k,JSON.stringify(o[k]));ls.removeItem('pat-taxas');ls.setItem('pat-salvo',JSON.stringify(Date.now()));ls.setItem('pat-mudou',JSON.stringify(Date.now()));return antes};
  const zero=!ls.getItem(CH);
  window.claude={local:true,zero,use:async n=>n==='db'?db:{id:async()=>'eu'},backup,restaura};
  addEventListener('storage',e=>{if(e.key===CH&&e.newValue!==JSON.stringify(D))location.reload()});
  navigator.storage?.persist?.().catch(()=>{});
}
