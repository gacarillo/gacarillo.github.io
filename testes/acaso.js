// Sorteia sequências de uso com um leitor que erra, publica a versão certa e compara com quem sempre usou a versão certa.
// node testes/acaso.js [quantas] [primeira semente] [quantas ao mesmo tempo], ou uma lista de sementes separadas por vírgula no lugar de quantas
const A=require('./apoio.js');
// o defeito entra no fim da leitura, como se o app lesse errado
const FURO=['const r=await LE.abre(f,senha,lePdf,hj);','const r=await LE.abre(f,senha,lePdf,hj);if(r.L)r.L=r.L.map(DEFEITO).filter(Boolean);'], FUROB=['P.neg?neg.push(','if(P.neg)P.neg=DEFEITON(P.neg);if(P.itens)P.itens=DEFEITOP(P.itens);P.neg?neg.push('], FUROR=["if(f.tipo==='negociacao')return P.neg?","if(P.neg)P.neg=DEFEITON(P.neg);if(P.itens)P.itens=DEFEITOP(P.itens);if(f.tipo==='negociacao')return P.neg?"];
const LUGAR='// ---------- abrir arquivos. O app olha';
const DEF={
  valor:'o=>{for(const m of o.mov)m.v=Math.round(m.v*10)/100;return o}',
  some:'o=>{o.mov=o.mov.filter(m=>!/ALFA|BETA/.test(m.t));return o}',
  dia:'o=>{o.de++;o.ate++;for(const m of o.mov)m.n++;return o}',
  sinal:'o=>{for(const m of o.mov)m.v=-m.v;return o}',
  curto:'o=>{const z=o.ate-6;if(z>o.de){o.ate=z;o.mov=o.mov.filter(m=>m.n<=z)}return o}',
  texto:"o=>{for(const m of o.mov)m.t=m.t.slice(0,9);return o}",
  cartao:'o=>{if(o.banco==="itau")o.cartao=1;return o}',
  dobro:'o=>{o.mov=o.mov.flatMap(m=>/GAMA/.test(m.t)?[m,{...m}]:[m]);return o}',
  nada:'o=>o'};
const DEFN={preco:'L=>L.map(([d,t,q,p])=>[d,t,q,p*10])',vende:'L=>L.filter(t=>t[2]>0)',dia:'L=>L.map(([d,...r])=>[iso(num(d)+1),...r])',nada:'L=>L'};
const DEFP={valor:'L=>L.map(x=>({...x,v:Math.round(x.v*50)/100}))',some:'L=>L.slice(1)',nada:'L=>L'};
const troca=(x,n,p)=>[[LUGAR,`const DEFEITO=${DEF[x]},DEFEITON=${DEFN[n]},DEFEITOP=${DEFP[p]};\n${LUGAR}`],FURO,FUROB,FUROR];
const PALAVRA=['ALFA','BETA','GAMA','DELTA','OMEGA','SIGMA','KAPA','TETA'];

const passos=r=>{const de=(a,z)=>a+Math.floor(r()*(z-a+1)),um=L=>L[de(0,L.length-1)],i0=A.num('2026-08-01'),fim=A.num('2026-12-28');
  // a verdade de cada conta, e arquivos que mostram pedaços dela
  const conta=s=>{const M=[];for(let n=i0;n<=fim;n++)for(let k=de(0,2);k>0;k--)M.push([A.iso(n),A.cent((r()<.85?-1:1)*(5+r()*190)),`COMPRA ${um(PALAVRA)} ${s}${de(1,30)}`]);return M},V={itau:conta('I'),nubank:conta('N')},P=[];
  const arq=c=>{let a=de(i0,fim-12),z=Math.min(fim,a+de(8,75));if(r()<.4)a=A.num(A.iso(a).slice(0,8)+'01');const M=V[c].filter(m=>m[0]>=A.iso(a)&&m[0]<=A.iso(z));return M.length>4?{nome:c==='itau'?`extrato-${a}-${z}.ofx`:`NU_12345_${A.iso(a)}_${A.iso(z)}.csv`,b:(c==='itau'?A.ofx(M,{de:A.iso(a),ate:A.iso(z)}):A.csv(M)).toString('base64')}:arq(c)};
  const NG=[...Array(24)].map((_,i)=>[A.iso(i0+i*6+de(0,3)),um(['ABCD3','EFGH4','XPTO11']),r()<.8?de(1,9)*10:-10,A.cent(10+r()*20)]),neg=()=>{const a=de(0,14),z=a+de(4,9);return{nome:`negociacao-${a}-${z}.xlsx`,b:A.negociacao(NG.slice(a,z+1)).toString('base64')}};
  const pos=()=>{const d=A.iso(de(A.num('2026-10-05'),A.num('2026-12-28')));return{d,nome:`posicao-${A.iso(A.num(d)+1)}.xlsx`,b:A.posicao({acoes:[['ABCD3','EMPRESA INVENTADA',de(1,30)*10,A.cent(9+r()*9)],['EFGH4','OUTRA EMPRESA',de(1,9)*10,A.cent(20+r()*9),'PN']],etf:[['XPTO11','FUNDO INVENTADO',de(1,20),A.cent(90+r()*20),'ETF']]}).toString('base64')}};
  const F=[];for(let k=de(3,9);k>0;k--){const s=r();
    if(s<.07)P.push([um(['copia','copia','backup'])]);else if(s<.12)P.push(['volta']);
    // um ZIP traz as duas contas no mesmo arquivo
    else if(s<.22){const a=arq('itau'),b=arq('nubank');P.push(['abre',[{nome:`contas-${a.nome}-${b.nome}.zip`,b:A.zip({[a.nome]:Buffer.from(a.b,'base64'),[b.nome]:Buffer.from(b.b,'base64')}).toString('base64')}]])}
    else if(s<.5){const f=arq(um(['itau','nubank']));F.push(f);P.push(['abre',[f]])}else if(s<.6)P.push(['abre',[arq('itau'),arq('nubank')]]);else if(s<.65&&F.length)P.push(['abre',[um(F)]]);
    else if(s<.7)P.push(['mao',`2026-${um(['08','09','10'])}`,de(300,2e3)]);else if(s<.75)P.push(['pacote',`2026-${um(['09','10','11'])}`,um(['nubank','santander']),de(1,14),V.nubank]);else if(s<.8)P.push(['apaga',um(['itau','nubank'])]);else if(s<.84)P.push(['desfaz']);
    else if(s<.92)P.push(['neg',[neg()]]);else P.push(['pos',pos(),r()<.5])}
  // metade começa com meses que já estavam no app antes de ele guardar os arquivos
  P.antes={};if(r()<.5)for(const c of['itau','nubank'])for(const m of['08','09','10','11'])if(r()<.4){const i=A.num(`2026-${m}-01`),a=i+de(0,9),z=i+de(15,29),M=V[c].filter(x=>A.num(x[0])>=a&&A.num(x[0])<=z);P.antes[`${c}.2026-${m}`]={mes:`2026-${m}`,conta:c,fonte:'extrato',de:A.iso(a),ate:A.iso(z),mov:M.map(x=>[A.num(x[0])-i+1,x[1],x[2]]),em:1}}
  return P};

// roda dentro da página, com as mesmas funções que os botões usam
const FAZ=`(async([q,a,b,c,d])=>{const arqs=L=>L.map(f=>new File([Uint8Array.from(atob(f.b),c=>c.charCodeAt(0))],f.nome,{lastModified:Date.parse('2026-12-29T12:00:00Z')})),espera=n=>new Promise(k=>setTimeout(k,n)),ate=async f=>{for(let i=0;i<200&&!f();i++)await espera(20)},bt=()=>document.querySelector('#aviso button');
  if(q==='abre'){await abreArquivos(arqs(a));if($('leG').hidden){dLei.close();return'nada'}await $('leG').onclick();return}
  if(q==='mao'){if(!XD.some(d=>d.mes===a))await colX.doc(a).set({mes:a,fonte:'mao',ate:iso(fimMes(a)),sai:b});return}
  if(q==='pacote'){const i=iniMes(a),mov=d.filter(m=>m[0].startsWith(a)&&+m[0].slice(8)<=c+9&&+m[0].slice(8)>=c).map(m=>[+m[0].slice(8),m[1],m[2]]),o={app:'patrimonio',tipo:'extratos',extrato:{[b+'.'+a]:{mes:a,conta:b,fonte:'extrato',de:iso(i+c-1),ate:iso(i+c+8),mov}}};await juntaPacote(o,new File([JSON.stringify(o)],'pacote.json'));return}
  // quem quer tirar um banco apaga todas as contas dele, e um desfazer só traz todas de volta
  if(q==='apaga'){const U=[];for(let x;U.length<9&&(x=CT.find(x=>bancoDa(x.c)===a));){abreConta(x.c);await $('bApCon').onclick();U.push(bt().onclick)}if(U.length>1)bt().onclick=async()=>{for(const u of U.reverse()){u();await espera(200)}};return U.length?undefined:'nada'}
  if(q==='copia'){await claude.copias.agora('teste');return{copia:(await claude.copias.lista())[0]?.em}}if(q==='backup')return{backup:await claude.backup({tudo:true})}
  if(q==='desfaz'){const n=$('aviso');if(n.hidden||bt()?.hidden)return'nada';await bt().onclick();await espera(150);return}
  if(q==='neg'){await leArquivosB3(arqs(a));return}
  if(q==='pos'){await leArquivosB3(arqs([a]));if(!$('dPos').open)return'nada';if(!$('pD').value)$('pD').value=a.d;$('pReg').checked=b;$('fmPos').requestSubmit();await ate(()=>!$('dPos').open);await espera(150)}})`;
const FOTO=`({x:XD.map(d=>d.mov?[d.id,costura(faixas(d)),d.mov.map(m=>JSON.stringify(m)).sort()]:[d.id,d.sai]).sort((a,b)=>a[0]<b[0]?-1:1),neg:NEG.map(t=>t.join('|')).sort(),pos:doAparelho.map(p=>[p.d,p.itens]),R:R.map(r=>[iso(r.n),r.total,r.aporte])})`;
const foto=p=>p.evaluate(c=>JSON.stringify(T.testa(c)),FOTO);

const roda=async(br,semente)=>{const s=await A.serve();s.certo=await A.serve();const r=A.sorte(semente),um=L=>L[Math.floor(r()*L.length)],P=passos(r),K=[um(Object.keys(DEF)),um(Object.keys(DEFN)),um(Object.keys(DEFP))],K2=r()<.3?[um(Object.keys(DEF)),um(Object.keys(DEFN)),um(Object.keys(DEFP))]:null,corte=r()<.3?1+Math.floor(r()*(P.length-1)):P.length,out={semente,defeito:K.join(' ')+(K2?' e '+K2.join(' '):''),antes:Object.keys(P.antes).join(' '),passos:P.map(x=>x[0]+(x[0]==='abre'?' '+x[1].map(f=>f.nome).join('+'):x[0]==='neg'?' '+x[1][0].nome:x[0]==='pos'?' '+x[1].d+(x[2]?' reg':''):' '+x.slice(1,4).join(' ')))};
  const ls={'pat-dados':A.base({extrato:P.antes})},abre=async(s,t)=>{s.troca=t;return A.abre(br,s,{ls})},volta=async(p,t)=>{s.troca=t;await A.recarrega(p)};
  // copia e volta usam o instante guardado de cada lado, porque quem corrigiu tem cópias a mais
  const faz=async(p,L)=>{for(const x of L){if(x[0]==='volta'){const g=p.guardei;if(!g)continue;await p.evaluate(g=>g.copia?claude.copias.volta(g.copia):claude.restaura(g.backup),g);await A.recarrega(p);continue}const r=await p.evaluate(([c,x])=>T.testa(c)(x),[FAZ,x]);if(r?.copia||r?.backup)p.guardei=r}},calado=p=>p.evaluate(()=>{document.getElementById('aviso').hidden=true});
  const espera=p=>p.waitForFunction(()=>T.PL||localStorage.getItem('pat-lido'),null,{timeout:2e4}),zera=p=>p.evaluate(()=>localStorage.removeItem('pat-lido')),clica=p=>p.evaluate(c=>T.testa(c),'sRel.onclick()'),oferece=p=>p.evaluate(()=>!!T.PL?.vale);
  const corrige=async p=>{await espera(p);if(!await oferece(p))return 0;const a=await foto(p);await clica(p);let d=await foto(p);if(a===d)throw Error('a correção não mudou nada');
    // desfazer precisa voltar exatamente ao que era, e o app não pode oferecer de novo o que a pessoa desfez
    if(r()<.4){await p.evaluate(()=>document.querySelector('#aviso button').click());for(let i=0;i<100&&await foto(p)!==a;i++)await p.waitForTimeout(50);await A.quieto(p);if(await foto(p)!==a)throw Error('desfazer não voltou ao que era');if(await oferece(p))throw Error('ofereceu de novo o que foi desfeito');out.desfez=1;
      await p.evaluate(async()=>{for(const f of(await T.fichas()).values())if(f.recusa)await T.AQ.muda(f.id,{recusa:null});await T.reve()});await clica(p);if(await foto(p)!==d)throw Error('a segunda correção deu outra coisa')}
    await calado(p);return 1};
  // quem sempre usou a versão certa faz as mesmas coisas, em outro endereço
  const c=await abre(s.certo,troca('nada','nada','nada')),e=await abre(s,troca(...K)),OUTRA=[...troca('nada','nada','nada'),[LUGAR,'// outra versão\n'+LUGAR]];
  try{await Promise.all([faz(c,P.slice(0,corte)).then(()=>calado(c)),faz(e,P.slice(0,corte)).then(()=>calado(e))]);if(K2){await zera(e);await volta(e,troca(...K2));await corrige(e)}else if(corte<P.length){await zera(e);await volta(e,[]);out.corrigiu=await corrige(e)}
    s.troca=corte<P.length&&!K2?[]:s.troca;await Promise.all([faz(c,P.slice(corte)),faz(e,P.slice(corte))]);await zera(e);await volta(e,OUTRA);out.corrigiu=await corrige(e)||out.corrigiu;
    const a=await foto(c),b=await foto(e);out.igual=a===b;out.erros=[...c.erros,...e.erros];out.difere=await e.evaluate(()=>T.PL?.nao.length||0);if(!out.igual){out.certo=JSON.parse(a);out.veio=JSON.parse(b)}
    // com tudo certo, abrir de novo não pode oferecer mais nada
    if(!out.difere){await zera(e);await A.recarrega(e);await espera(e);if(await e.evaluate(()=>!!T.PL))throw Error('ofereceu correção sem precisar')}
  }catch(x){out.falhou=String(x.stack||x).slice(0,600)}finally{await c.context().close();await e.context().close();await s.certo.fecha();await s.fecha()}return out};
module.exports={roda,passos};
if(require.main===module)(async()=>{const V=process.argv[2]?.includes(',')?process.argv[2].split(',').map(Number):null,n=V?V.length:+process.argv[2]||20,i0=+process.argv[3]||1,k=+process.argv[4]||4,br=await A.navegador(),R=[];let i=0;
  await Promise.all([...Array(k)].map(async()=>{while(i<n){const j=i++;R.push(await roda(br,V?V[j]:i0+j))}}));await br.close();
  R.sort((a,b)=>a.semente-b.semente);const mal=R.filter(o=>!o.igual&&!o.difere||o.falhou||o.erros?.length);console.log(`${R.length} sorteios, ${R.filter(o=>o.corrigiu).length} com correção, ${R.filter(o=>o.igual).length} iguais, ${R.filter(o=>o.difere).length} em que o app preferiu não mexer, ${mal.length} errados`);
  for(const o of mal.slice(0,+process.argv[5]||3))console.log(JSON.stringify({...o,certo:undefined,veio:undefined},null,1).slice(0,2600),require('util').inspect(difs(o),{depth:6,breakLength:200}).slice(0,3000));process.exitCode=mal.length?1:0})();
const difs=o=>{if(!o.certo)return'';const D=[];for(const k of['x','neg','pos','R']){const a=o.certo[k],b=o.veio[k];if(JSON.stringify(a)===JSON.stringify(b))continue;if(k==='x'){const M=new Map(a.map(x=>[x[0],x])),N=new Map(b.map(x=>[x[0],x]));for(const id of new Set([...M.keys(),...N.keys()])){const p=M.get(id),q=N.get(id);if(JSON.stringify(p)!==JSON.stringify(q))D.push([id,'dias certos',p?.[1],'dias que vieram',q?.[1],'faltam',(p?.[2]?.filter?.(m=>!q?.[2]?.includes?.(m))||[]).slice(0,6),'sobram',(q?.[2]?.filter?.(m=>!p?.[2]?.includes?.(m))||[]).slice(0,6)])}}else D.push([k,'certo',JSON.stringify(a).slice(0,500),'veio',JSON.stringify(b).slice(0,500)])}return D};
