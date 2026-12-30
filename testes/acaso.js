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
  // respostas da pessoa sobre compras sorteadas, cada uma com o lugar onde entra. O sorteio é à parte, para as sementes de antes darem os mesmos passos
  P.diz=[];const s2=A.sorte(P.length*7919+V.itau.length*31+V.nubank.length),de2=(a,z)=>a+Math.floor(s2()*(z-a+1));// metade é sobre uma compra que tem outra de mesmo nome no mês. Uma, no máximo, vale para o lugar todo
  for(let k=de2(0,7);k>0;k--){const c=s2()<.5?'itau':'nubank',B=V[c].filter(m=>V[c].filter(x=>x[2]===m[2]&&x[0].slice(0,7)===m[0].slice(0,7)).length>1),W=s2()<.5&&B.length?B:V[c],m=W[de2(0,W.length-1)],q=k===3&&s2()<.6?'lugar':'diz';if(V[c].filter(x=>x[2]===m[2]&&Math.abs(A.num(x[0])-A.num(m[0]))<4).length>1)continue;P.diz.push([de2(1,P.length),s2()<.5?[q,[c,...m],'cat',['mercado','casa','lazer'][de2(0,2)]]:[q,[c,...m],'nota','anotei '+k]])}
  return P};

// roda dentro da página, com as mesmas funções que os botões usam
const FAZ=`(async([q,a,b,c,d])=>{const arqs=L=>L.map(f=>new File([Uint8Array.from(atob(f.b),c=>c.charCodeAt(0))],f.nome,{lastModified:Date.parse('2026-12-29T12:00:00Z')})),espera=n=>new Promise(k=>setTimeout(k,n)),ate=async f=>{for(let i=0;i<200&&!f();i++)await espera(20)},bt=()=>document.querySelector('#aviso button');
  if(q==='abre'){await abreArquivos(arqs(a));if($('leG').hidden){dLei.close();return'nada'}await $('leG').onclick();return}
  // a compra é a mesma nas duas páginas, mesmo quando uma leu o dia, o valor ou o nome errado
  const acha=([k,dia,v,t])=>MV.filter(m=>bancoDa(m.c)===k&&t.startsWith(m.t)&&Math.abs(m.n-num(dia))<2&&[1,10].some(z=>Math.abs(Math.abs(m.v)*z-Math.abs(v))<.06)).sort((x,y)=>Math.abs(x.n-num(dia))-Math.abs(y.n-num(dia))||Math.abs(x.v-v)-Math.abs(y.v-v));
  if(q==='pode')return a==='mao'?!XD.some(d=>d.mes===b):acha(b).length===1;
  if(q==='diz'||q==='lugar'){const m=acha(a)[0];salvaCfg({[b]:{...cfg[b],[q==='diz'?'#'+m.id:chaveQuem(m.quem)]:c}});await espera(20);return}
  if(q==='mao'){await colX.doc(a).set({mes:a,fonte:'mao',ate:iso(fimMes(a)),sai:b});return}
  if(q==='pacote'){const i=iniMes(a),mov=d.filter(m=>m[0].startsWith(a)&&+m[0].slice(8)<=c+9&&+m[0].slice(8)>=c).map(m=>[+m[0].slice(8),m[1],m[2]]),o={app:'patrimonio',tipo:'extratos',extrato:{[b+'.'+a]:{mes:a,conta:b,fonte:'extrato',de:iso(i+c-1),ate:iso(i+c+8),mov}}};await juntaPacote(o,new File([JSON.stringify(o)],'pacote.json'));return}
  // quem quer tirar um banco apaga todas as contas dele, e um desfazer só traz todas de volta
  if(q==='apaga'){const U=[];for(let x;U.length<9&&(x=CT.find(x=>bancoDa(x.c)===a));){abreConta(x.c);await $('bApCon').onclick();U.push(bt().onclick)}if(U.length>1)bt().onclick=async()=>{for(const u of U.reverse()){u();await espera(200)}};return U.length?undefined:'nada'}
  if(q==='copia'){await claude.copias.agora('teste');return{copia:(await claude.copias.lista())[0]?.em}}if(q==='backup')return{backup:await claude.backup({tudo:true})}
  if(q==='desfaz'){const n=$('aviso');if(n.hidden||bt()?.hidden)return'nada';await bt().onclick();await espera(150);return}
  if(q==='neg'){await leArquivosB3(arqs(a));return}
  if(q==='pos'){await leArquivosB3(arqs([a]));if(!$('dPos').open)return'nada';if(!$('pD').value)$('pD').value=a.d;$('pReg').checked=b;$('aviso').hidden=true;$('fmPos').requestSubmit();await ate(()=>!$('dPos').open&&!$('aviso').hidden);await espera(60)}})`;
const FOTO=`({x:XD.map(d=>d.mov?[d.id,costura(faixas(d)),d.mov.map(m=>JSON.stringify(m)).sort()]:[d.id,d.sai]).sort((a,b)=>a[0]<b[0]?-1:1),neg:NEG.map(t=>t.join('|')).sort(),pos:doAparelho.map(p=>[p.d,p.itens]),R:R.map(r=>[iso(r.n),r.total,r.aporte]),diz:MV.filter(m=>cfg.cat?.['#'+m.id]||cfg.nota?.['#'+m.id]).map(m=>[m.c,iso(m.n),m.v,m.t,cfg.cat?.['#'+m.id]||'',cfg.nota?.['#'+m.id]||''].join('|')).sort()})`;
const foto=p=>p.evaluate(c=>JSON.stringify(T.testa(c)),FOTO);

const roda=async(br,semente)=>{const s=await A.serve();s.certo=await A.serve();const r=A.sorte(semente),um=L=>L[Math.floor(r()*L.length)],P=passos(r),K=[um(Object.keys(DEF)),um(Object.keys(DEFN)),um(Object.keys(DEFP))],K2=r()<.3?[um(Object.keys(DEF)),um(Object.keys(DEFN)),um(Object.keys(DEFP))]:null;let corte=r()<.3?1+Math.floor(r()*(P.length-1)):P.length;for(const[i,x]of P.diz.sort((a,b)=>b[0]-a[0])){P.splice(i,0,x);if(i<=corte)corte++}
  const out={semente,defeito:K.join(' ')+(K2?' e '+K2.join(' '):''),antes:Object.keys(P.antes).join(' '),passos:P.map(x=>x[0]+(x[0]==='abre'?' '+x[1].map(f=>f.nome).join('+'):x[0]==='neg'?' '+x[1][0].nome:x[0]==='pos'?' '+x[1].d+(x[2]?' reg':''):' '+x.slice(1,4).join(' ')))};
  const ls={'pat-dados':A.base({extrato:P.antes})},abre=async(s,t)=>{s.troca=t;return A.abre(br,s,{ls})},volta=async(p,t)=>{s.troca=t;await p.clock.setFixedTime(new Date(Date.parse(A.AGORA)+6e4*++min));await A.recarrega(p)};let min=0; // a versão nova chega depois, e o app usa a hora para saber que um mês mudou
  // copia e volta usam o instante guardado de cada lado, porque quem corrigiu tem cópias a mais
  const um1=async(p,x)=>{if(x[0]==='volta'){const g=p.guardei;if(!g)return;await p.evaluate(g=>g.copia?claude.copias.volta(g.copia):claude.restaura(g.backup),g);return A.recarrega(p)}const r=await p.evaluate(([c,x])=>T.testa(c)(x),[FAZ,x]);if(r?.copia||r?.backup)p.guardei=r;return r};
  // digitar um mês e responder sobre uma compra só valem se dão para fazer nas duas. As duas páginas andam juntas
  let lugar=null;const faz=async L=>{for(const x of L){if(['mao','diz','lugar'].includes(x[0])){const pode=await Promise.all([c,e].map(p=>p.evaluate(([c,x])=>T.testa(c)(['pode',...x]),[FAZ,x])));if(!pode.every(Boolean)||x[0]!=='mao'&&out.solta)continue;if(x[0]!=='mao')out.disse=1+(out.disse||0);if(x[0]==='lugar')lugar=x}
    await Promise.all([um1(c,x),um1(e,x)]);if(['desfaz','volta','apaga'].includes(x[0]))out.solta=1}},calado=p=>p.evaluate(()=>{document.getElementById('aviso').hidden=true});
  const espera=async p=>p.waitForFunction(v=>T.PL||(localStorage.getItem('pat-lido')||'').includes(v),await p.evaluate(()=>T.VERSAO),{timeout:2e4}),zera=p=>p.evaluate(()=>localStorage.removeItem('pat-lido')),clica=p=>p.evaluate(c=>T.testa(c),'sRel.onclick()'),oferece=p=>p.evaluate(()=>!!T.PL?.vale);
  const corrige=async p=>{await espera(p);if(!await oferece(p))return 0;const a=await foto(p);await clica(p);let d=await foto(p);if(a===d)throw Error('a correção não mudou nada');
    // desfazer precisa voltar exatamente ao que era, e o app não pode oferecer de novo o que a pessoa desfez
    if(r()<.4){await p.evaluate(()=>document.querySelector('#aviso button').click());for(let i=0;i<100&&await foto(p)!==a;i++)await p.waitForTimeout(50);await A.quieto(p);if(await foto(p)!==a)throw Error('desfazer não voltou ao que era');if(await oferece(p))throw Error('ofereceu de novo o que foi desfeito');out.desfez=1;
      await p.evaluate(async()=>{for(const f of(await T.fichas()).values())if(f.recusa)await T.AQ.muda(f.id,{recusa:null});T.salvaCfg({fica:undefined});await T.reve()});await clica(p);if(await foto(p)!==d)throw Error('a segunda correção deu outra coisa')}
    await calado(p);return 1};
  // quem sempre usou a versão certa faz as mesmas coisas, em outro endereço
  const c=await abre(s.certo,troca('nada','nada','nada')),e=await abre(s,troca(...K)),OUTRA=[...troca('nada','nada','nada'),[LUGAR,'// outra versão\n'+LUGAR]];
  try{await faz(P.slice(0,corte));await Promise.all([calado(c),calado(e)]);if(K2){await zera(e);await volta(e,troca(...K2));await corrige(e)}else if(corte<P.length){await zera(e);await volta(e,[]);out.corrigiu=await corrige(e)}
    s.troca=corte<P.length&&!K2?[]:s.troca;await faz(P.slice(corte));await zera(e);await volta(e,OUTRA);out.corrigiu=await corrige(e)||out.corrigiu;
    // o que foi dito de um lugar aparece nas mesmas compras dele
    if(lugar){const[x,y]=await Promise.all([c,e].map(p=>p.evaluate(([t,q])=>JSON.stringify(T.MV.filter(m=>m.t===t).map(m=>[m.c,m.n,m.v,q==='cat'?m.cat:m.nota]).sort()),[lugar[1][3],lugar[2]])));if(x!==y)throw Error('a resposta do lugar se perdeu '+lugar.slice(1)+' '+x.slice(0,300)+' '+y.slice(0,300))}
    const a=await foto(c),b=await foto(e);out.igual=a===b;out.erros=[...c.erros,...e.erros];out.difere=await e.evaluate(()=>T.PL?.nao.length||0);if(!out.igual){out.certo=JSON.parse(a);out.veio=JSON.parse(b);
      // de um mês antigo, sem arquivo, não dá para saber que dias ele cobria depois que uma leitura errada passou por cima. Pode faltar a marca de um dia sem compras
      const semDias=o=>JSON.stringify({...o,x:o.x.map(([id,F,M])=>M?[id,M]:[id,F])});out.soDia=out.antes&&semDias(out.certo)===semDias(out.veio)?1:0}
    // com tudo certo, abrir de novo não pode oferecer mais nada
    if(!out.difere){await zera(e);await A.recarrega(e);await espera(e);if(await e.evaluate(()=>!!T.PL))throw Error('ofereceu correção sem precisar')}
  }catch(x){out.falhou=String(x.stack||x).slice(0,600)}finally{await c.context().close();await e.context().close();await s.certo.fecha();await s.fecha()}return out};
module.exports={roda,passos};
if(require.main===module)(async()=>{const V=process.argv[2]?.includes(',')?process.argv[2].split(',').map(Number):null,n=V?V.length:+process.argv[2]||20,i0=+process.argv[3]||1,k=+process.argv[4]||4,br=await A.navegador(),R=[];let i=0;
  await Promise.all([...Array(k)].map(async()=>{while(i<n){const j=i++;R.push(await roda(br,V?V[j]:i0+j))}}));await br.close();
  R.sort((a,b)=>a.semente-b.semente);const mal=R.filter(o=>!o.igual&&!o.difere&&!o.soDia||o.falhou||o.erros?.length);console.log(`${R.length} sorteios, ${R.filter(o=>o.corrigiu).length} com correção, ${R.filter(o=>o.igual).length} iguais, ${R.filter(o=>o.difere).length} em que o app preferiu não mexer, ${R.filter(o=>o.soDia).length} em que só faltou a marca de um dia, ${R.reduce((a,o)=>a+(o.disse||0),0)} respostas da pessoa, ${mal.length} errados`);
  for(const o of mal.slice(0,+process.argv[5]||3))console.log(JSON.stringify({...o,certo:undefined,veio:undefined},null,1).slice(0,2600),require('util').inspect(difs(o),{depth:6,breakLength:200}).slice(0,3000));process.exitCode=mal.length?1:0})();
const difs=o=>{if(!o.certo)return'';const D=[];for(const k of['x','neg','pos','R','diz']){const a=o.certo[k],b=o.veio[k];if(JSON.stringify(a)===JSON.stringify(b))continue;if(k==='x'){const M=new Map(a.map(x=>[x[0],x])),N=new Map(b.map(x=>[x[0],x]));for(const id of new Set([...M.keys(),...N.keys()])){const p=M.get(id),q=N.get(id);if(JSON.stringify(p)!==JSON.stringify(q))D.push([id,'dias certos',p?.[1],'dias que vieram',q?.[1],'faltam',(p?.[2]?.filter?.(m=>!q?.[2]?.includes?.(m))||[]).slice(0,6),'sobram',(q?.[2]?.filter?.(m=>!p?.[2]?.includes?.(m))||[]).slice(0,6)])}}else D.push([k,'certo',JSON.stringify(a).slice(0,500),'veio',JSON.stringify(b).slice(0,500)])}return D};
