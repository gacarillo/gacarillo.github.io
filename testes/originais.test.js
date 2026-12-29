// Os arquivos que a pessoa abriu ficam no aparelho. Quando uma versão nova lê diferente, o app corrige sem pedir o envio de novo.
// Aqui o app começa com um defeito de propósito, a pessoa guarda, e a versão certa entra no lugar
const {describe,test,before,after}=require('node:test'),ok=require('node:assert/strict'),A=require('./apoio.js'),{arquivos,MOV}=require('./arquivos.js');
let br;before(async()=>{br=await A.navegador()});after(async()=>{await br?.close()});
const VALOR=["v=din(pega(c,'TRNAMT'))","v=din(pega(c,'TRNAMT'))?.map((x,i)=>i?x:x/10)"], PRECO=["v:Math.round(v*100)/100,...venc","v:Math.round(v*90)/100,...venc"], LUGAR='// ---------- abrir arquivos. O app olha', OUTRA=[LUGAR,'// mais uma versão\n'+LUGAR];
// cada teste tem o seu endereço, porque a versão do app muda no meio
const com=async(troca,ls,f)=>{const s=await A.serve();s.troca=troca;const p=await A.abre(br,s,{ls:ls||{'pat-dados':A.base()}});try{await f(p,s);ok.deepEqual(p.erros,[])}finally{await p.context().close();await s.fecha()}};
const versao=async(p,s,troca)=>{s.troca=troca;await A.recarrega(p);await A.espera(p,v=>T.PL||(localStorage.getItem('pat-lido')||'').includes(v),await p.evaluate(()=>T.VERSAO),3e4)};
const novembro=(k=1)=>Array.from({length:28},(_,i)=>[`2026-11-${String(i+1).padStart(2,'0')}`,-(10+(i+1)*3.5)*k,`COMPRA LOJA ${i+1}`]), OFX=A.ofx(novembro(),{de:'2026-11-01',ate:'2026-11-30'});
const soma=p=>p.evaluate(()=>Object.fromEntries(T.XD.filter(d=>d.mov).map(d=>[d.id,Math.round(d.mov.reduce((a,m)=>a+m[1],0)*100)/100])));
const cartao=p=>p.evaluate(()=>{const c=document.getElementById('cRel'),L=[],w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);while(w.nextNode())L.push(w.currentNode.data);return c.hidden?'':L.join(' | ')});
const toca=(p,t)=>p.evaluate(async t=>{const b=[...document.querySelectorAll('#cRel button')].find(b=>b.textContent===t);await b.onclick()},t), desfaz=async(p,f,a)=>{await p.evaluate(()=>document.querySelector('#aviso button').click());await A.espera(p,f,a);await A.quieto(p)};
const pisca=p=>p.evaluate(()=>{const c=document.getElementById('cRel');window.piscou=0;new MutationObserver(()=>{if(!c.hidden)window.piscou++}).observe(c,{attributes:true})});
const nomes=p=>p.evaluate(async()=>(await claude.arquivos.lista()).map(f=>f.nome)), tudo=p=>p.evaluate(()=>JSON.stringify([T.XD,T.doAparelho,T.NEG,T.R]));
// a carteira pela tela, com o total registrado
const poePos=async(p,b,reg=true)=>{await p.setInputFiles('#fPos',[{name:'posicao-2026-12-29.xlsx',mimeType:'application/octet-stream',buffer:b}]);await p.waitForSelector('#dPos[open]');await p.setChecked('#pReg',reg);await p.click('#fmPos button[type=submit]');await p.waitForSelector('#dPos',{state:'hidden'});await A.espera(p,()=>T.REC.some(e=>e.d))};

describe('arquivos originais',{concurrency:4},()=>{
test('o arquivo fica guardado byte por byte, por qualquer caminho',()=>com([],null,async p=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const neg=A.negociacao([['2026-02-02','ABCD3',10,10]]),pos=await A.carteira(p,'2026-12-28'),pac=Buffer.from(JSON.stringify({app:'patrimonio',tipo:'extratos',extrato:{'santander.2026-10':{mes:'2026-10',conta:'santander',fonte:'extrato',de:'2026-10-01',ate:'2026-10-31',mov:[[3,-20,'COMPRA TESTE']]}}}));
  await A.envia(p,[['neg.xlsx',neg]]);await poePos(p,pos);await A.envia(p,[['pacote.json',pac]]);await A.espera(p,()=>T.REC.length===4);
  const L=await p.evaluate(async()=>{const O=[];for(const f of await claude.arquivos.lista()){const b=await claude.arquivos.bytes(f.id);O.push([f.nome,f.tipo,btoa(String.fromCharCode(...b))])}return O});
  for(const[n,t,b]of[['extrato.ofx','extrato',OFX],['neg.xlsx','negociacao',neg],['posicao-2026-12-29.xlsx','posicao',pos],['pacote.json','pacote',pac]])ok.ok(L.some(x=>x[0]===n&&x[1]===t&&x[2]===b.toString('base64')),n);
  ok.deepEqual(await p.evaluate(async()=>{await T.releitura();return[T.PL,!!localStorage.getItem('pat-lido')]}),[null,true],'a mesma versão não oferece nada')}));

test('versão nova corrige extrato, carteira e total sem enviar nada, e desfazer volta exatamente ao que era',()=>com([VALOR,PRECO],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);await poePos(p,await A.carteira(p,'2026-12-28'));const errado=await tudo(p),certo=Math.round(novembro().reduce((a,m)=>a+m[1],0)*100)/100;ok.deepEqual(await soma(p),{'itau.2026-11':Math.round(certo*10)/100});
  await versao(p,s,[]);const c=await cartao(p);ok.match(c,/^Dá para corrigir seus dados \| O app melhorou e leu de novo os arquivos que você já enviou/);ok.match(c,/Itaú, .*2026.*com valor ou nome diferente/i);ok.match(c,/Carteira de 28\/12\/\d+/);ok.equal(await tudo(p),errado,'antes do toque, nada muda');
  await toca(p,'Corrigir');ok.match(await A.aviso(p),/2 arquivos corrigidos/);ok.deepEqual(await soma(p),{'itau.2026-11':certo});const x=JSON.parse(errado),[bruto,vale,total,n]=await p.evaluate(P=>{const c=T.testa('p=>[p.itens.reduce((a,x)=>a+x.v,0),soma(calcula(p).map(x=>x.v))]'),[a,b]=c(P),[d,e]=c(T.testa('doAparelho')[0]);return[d/a,e-b,T.R.at(-1).total,T.R.length]},x[1][0]);
  ok.ok(Math.abs(bruto-1/.9)<1e-4,`${bruto}`);ok.equal(n,x[3].length);ok.ok(Math.abs(total-x[3].at(-1).total-vale)<.02,'o total registrado com a carteira acompanha');ok.equal(await cartao(p),'');
  await pisca(p);await desfaz(p,e=>JSON.stringify([T.XD,T.doAparelho,T.NEG,T.R])===e,errado);ok.equal(await tudo(p),errado);ok.equal(await cartao(p),'');ok.equal(await p.evaluate(()=>window.piscou),0,'o cartão não aparece nem por um instante');await versao(p,s,[]);ok.equal(await cartao(p),'','o que foi desfeito não é oferecido de novo');
  // e fica dito na lista de arquivos
  await p.evaluate(()=>T.testa('verArquivos()'));await p.waitForSelector('#dMen[open]');ok.match(await p.textContent('#dMen'),/hoje o app lê de outro jeito/)}));

test('deixar como está vale até sair outra leitura',()=>com([VALOR],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const errado=await tudo(p);await versao(p,s,[]);await toca(p,'Deixar como está');ok.equal(await cartao(p),'');await versao(p,s,[OUTRA]);ok.equal(await cartao(p),'');ok.equal(await tudo(p),errado);
  await versao(p,s,[["v=din(pega(c,'TRNAMT'))","v=din(pega(c,'TRNAMT'))?.map((x,i)=>i?x:x*2)"]]);ok.match(await cartao(p),/Dá para corrigir/)}));

test('negociações se corrigem sem mexer nas que vieram de outro lugar',()=>{const N=[['2026-02-02','ABCD3',10,10],['2026-03-02','ABCD3',10,20],['2026-04-02','EFGH4',5,30]];return com([['P.neg?neg.push(','if(P.neg)P.neg=P.neg.map(([d,t,q,p])=>[d,t,q,p*10]);P.neg?neg.push(']],{'pat-dados':A.base(),'pat-b3-neg':[['2025-01-02','XPTO11',3,90]]},async(p,s)=>{
  await A.envia(p,[['neg.xlsx',A.negociacao(N)]]);ok.equal((await p.evaluate(()=>T.MED.ABCD3)).p,150);await versao(p,s,[]);ok.match(await cartao(p),/Compras e vendas/);await toca(p,'Corrigir');ok.deepEqual(await p.evaluate(()=>[T.MED,T.NEG.length]),[{XPTO11:{q:3,p:90},ABCD3:{q:20,p:15},EFGH4:{q:5,p:30}},4])})});

test('conta apagada não volta quando o app corrige, nem com outro nome',()=>com([['const r=await LE.abre(f,senha,lePdf,hj);','const r=await LE.abre(f,senha,lePdf,hj);if(r.L)for(const o of r.L)if(o.banco==="itau")o.cartao=1;']],null,async(p,s)=>{
  await A.envia(p,[['a.ofx',OFX],['b.csv',A.csv(novembro(-1))]]);await p.waitForSelector('#leG:not([hidden])');for(const x of await p.$$('#leC select'))await x.selectOption({index:1}).catch(()=>{});await p.evaluate(()=>document.getElementById('leG').onclick());const C=Object.keys(await soma(p));ok.ok(C.includes('itau-cartao.2026-11'),C.join());ok.equal(C.length,2);
  await p.evaluate(async()=>{T.testa('abreConta')('itau-cartao');await document.getElementById('bApCon').onclick()});ok.equal(Object.keys(await soma(p)).length,1);await versao(p,s,[]);ok.equal(await cartao(p),'');ok.deepEqual(Object.keys(await soma(p)),C.filter(c=>c!=='itau-cartao.2026-11'));
  ok.equal((await nomes(p)).length,2,'o arquivo continua guardado')}));

test('apagar um dado não apaga o arquivo, e ele pode ser lido de novo',()=>com([],null,async p=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const antes=await soma(p);await p.evaluate(async()=>{T.testa('abreConta')('itau');await document.getElementById('bApCon').onclick()});ok.deepEqual(await soma(p),{});ok.match(await A.aviso(p),/O arquivo original continua em Ajustes/);
  await p.evaluate(()=>T.testa('verArquivos()'));await p.waitForSelector('#dMen[open]');ok.match(await p.textContent('#dMen'),/extrato\.ofx, fora dos seus dados/);await p.click('#dMen .linhas button');await p.waitForFunction(()=>/Ler de novo/.test(document.querySelector('#dMen').textContent));await p.click('#dMen .linhas button >> nth=0');await A.guardaExt(p);ok.deepEqual(await soma(p),antes);
  // apagar o arquivo não mexe nos números, e dá para desfazer
  await p.evaluate(()=>T.testa('verArquivos()'));await p.waitForSelector('#dMen[open]');await p.click('#dMen .linhas button');await p.waitForFunction(()=>/Baixar/.test(document.querySelector('#dMen').textContent));const[d]=await Promise.all([p.waitForEvent('download'),p.click('#dMen .linhas button >> nth=1')]);ok.equal(d.suggestedFilename(),'extrato.ofx');ok.deepEqual(require('fs').readFileSync(await d.path()),OFX);
  await p.evaluate(()=>T.testa('verArquivos()'));await p.waitForSelector('#dMen[open]');await p.click('#dMen .linhas button');await p.waitForFunction(()=>/Baixar/.test(document.querySelector('#dMen').textContent));await p.click('#dMen .linhas button >> nth=2');await A.espera(p,()=>T.nArq===0);ok.deepEqual(await soma(p),antes);await desfaz(p,()=>T.nArq===1);ok.deepEqual(await nomes(p),['extrato.ofx'])}));

test('a escolha de quem corrigiu uma compra acompanha a compra quando o dia muda',()=>com([["n=data(pega(c,'DTPOSTED').slice(0,8))","n=data(pega(c,'DTPOSTED').slice(0,8))+1"]],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const id=await p.evaluate(()=>T.MV.find(m=>/LOJA 7$/.test(m.t)).id);await p.evaluate(id=>T.salvaCfg({cat:{['#'+id]:'casa'},nota:{['#'+id]:'Presente'}}),id);await versao(p,s,[]);await toca(p,'Corrigir');
  const m=await p.evaluate(()=>{const m=T.MV.find(m=>/LOJA 7$/.test(m.t));return[m.id,T.cfg.cat['#'+m.id],T.cfg.nota['#'+m.id],Object.keys(T.cfg.cat).length]});ok.notEqual(m[0],id);ok.deepEqual(m.slice(1),['casa','Presente',1]);await desfaz(p,k=>k in T.cfg.cat,'#'+id);ok.deepEqual(await p.evaluate(()=>Object.keys(T.cfg.cat)),['#'+id])}));

// um mês que já estava no app antes de ele guardar os arquivos
const antigo=(M,conta='itau')=>({'pat-dados':A.base({extrato:{[conta+'.2026-11']:{mes:'2026-11',conta,fonte:'extrato',de:M[0][0],ate:M.at(-1)[0],mov:M.map(([d,v,t])=>[+d.slice(8),v,t]),em:1}}})});
// três corridas com o mesmo nome, e a pessoa respondeu só sobre a terceira
const CORRIDAS=[['2026-11-05',-20,'UBER TRIP'],['2026-11-09',-25,'PADARIA'],['2026-11-12',-31,'UBER TRIP'],['2026-11-17',-20,'UBER TRIP'],['2026-11-25',-44,'MERCADO'],['2026-11-30',-60,'LIVRARIA']];
const respostas=p=>p.evaluate(()=>T.MV.filter(m=>T.cfg.nota?.['#'+m.id]||T.cfg.cat?.['#'+m.id]).map(m=>[m.c,T.iso(m.n),m.v,m.t,T.cfg.nota?.['#'+m.id]||'',T.cfg.cat?.['#'+m.id]||'']).sort((a,b)=>a[1]<b[1]?-1:1));
const responde=(p,L)=>p.evaluate(L=>{const nota={},cat={};for(const[t,i,n,c,q='itau']of L){const m=T.MV.filter(m=>m.t===t&&m.c===q)[i];if(n)nota['#'+m.id]=n;if(c)cat['#'+m.id]=c}T.salvaCfg({nota,cat})},L);
for(const[nome,troca,di]of[['o dia',["n=data(pega(c,'DTPOSTED').slice(0,8))","n=data(pega(c,'DTPOSTED').slice(0,8))+1"],1],['o valor',VALOR,0]])
test(`entre compras de mesmo nome, a resposta fica na compra certa quando ${nome} muda`,()=>com([troca],null,async(p,s)=>{
  await A.envia(p,[['corridas.ofx',A.ofx(CORRIDAS,{de:'2026-11-01',ate:'2026-11-30'})]]);await A.guardaExt(p);await responde(p,[['UBER TRIP',2,'volta do médico','saude'],['LIVRARIA',0,'presente','compras']]);const antes=await respostas(p);ok.deepEqual(antes.map(x=>x[1]),di?['2026-11-18','2026-12-01']:['2026-11-17','2026-11-30']);
  await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await respostas(p),[['itau','2026-11-17',-20,'UBER TRIP','volta do médico','saude'],['itau','2026-11-30',-60,'LIVRARIA','presente','compras']]);
  await p.evaluate(()=>document.querySelector('#aviso button').click());await A.quieto(p);ok.deepEqual(await respostas(p),antes)}));

// a leitura velha com um defeito no nome ou na ordem
const LIDO='const r=await LE.abre(f,senha,lePdf,hj);', defeito=f=>[LIDO,`${LIDO}if(r.L)for(const o of r.L){${f}}`], porNome=p=>p.evaluate(()=>[T.cfg.cat,T.cfg.nota,T.MV.map(m=>[T.iso(m.n),m.v,m.t,m.cat,m.nota])]);
test('o que a pessoa disse de um lugar continua valendo quando o nome dele passa a ser lido inteiro',()=>com([defeito('for(const m of o.mov)m.t=m.t.slice(0,8)')],null,async(p,s)=>{
  await A.envia(p,[['corridas.ofx',A.ofx([...CORRIDAS,['2026-11-26',-9,'LIVRARIA CENTRAL'],['2026-11-27',-7,'PADARIA']],{de:'2026-11-01',ate:'2026-11-30'})]]);await A.guardaExt(p);
  await p.evaluate(()=>T.salvaCfg({cat:{'uber tri':'viagem',livraria:'educacao',padaria:'lazer'},nota:{'uber tri':'Corridas'}}));const antes=await porNome(p);ok.deepEqual(antes[2].filter(m=>m[3]==='viagem').map(m=>[m[2],m[4]]),Array(3).fill(['UBER TRI','Corridas']));
  await versao(p,s,[]);await toca(p,'Corrigir');const[cat,nota,M]=await porNome(p);ok.deepEqual(M.filter(m=>m[2]==='UBER TRIP').map(m=>[m[3],m[4]]),Array(3).fill(['viagem','Corridas']));ok.deepEqual(M.filter(m=>/^LIVRARIA/.test(m[2])).map(m=>[m[2],m[3]]),[['LIVRARIA CENTRAL','educacao'],['LIVRARIA','educacao']]);
  ok.deepEqual(cat,{'uber tri':'viagem',livraria:'educacao',padaria:'lazer','uber trip':'viagem','livraria central':'educacao'});ok.deepEqual(nota,{'uber tri':'Corridas','uber trip':'Corridas'});
  await p.evaluate(()=>document.querySelector('#aviso button').click());await A.quieto(p);ok.deepEqual(await porNome(p),antes)}));
// com duas compras possíveis, o app não adivinha
test('a resposta acompanha a compra quando o dia e o nome mudam juntos, e quando a ordem do extrato vira',async()=>{const L=[...CORRIDAS,['2026-11-20',-12.5,'FARMACIA UM'],['2026-11-20',-12.5,'FARMACIA DOIS']],f=['corridas.ofx',A.ofx(L,{de:'2026-11-01',ate:'2026-11-30'})];
  for(const d of['for(const m of o.mov){m.n++;m.t=m.t.slice(0,6)}o.de++;o.ate++','o.mov.reverse();for(const m of o.mov)if(m.t==="MERCADO")m.v=-4.4'])await com([defeito(d)],null,async(p,s)=>{await A.envia(p,[f]);await A.guardaExt(p);
    const i=await p.evaluate(()=>{return[T.MV.find(m=>m.v===-12.5).t,T.MV.find(m=>/^MERC/.test(m.t)).t]});await responde(p,[[i[0],0,'a primeira','saude'],[i[1],0,'para a festa','lazer']]);const antes=await respostas(p);ok.equal(antes.length,2);
    await versao(p,s,[]);await toca(p,'Corrigir');const R=await respostas(p);ok.deepEqual(R.find(m=>m[4]==='para a festa'),['itau','2026-11-25',-44,'MERCADO','para a festa','lazer']);ok.deepEqual(R.filter(m=>m[4]==='a primeira'),d.includes('reverse')?[['itau','2026-11-20',-12.5,i[0],'a primeira','saude']]:[]);
    await p.evaluate(()=>document.querySelector('#aviso button').click());await A.quieto(p);ok.deepEqual(await respostas(p),antes)})});

test('se a leitura errada criou uma segunda conta, a correção junta de novo',()=>com([["n=data(pega(c,'DTPOSTED').slice(0,8))","n=data(pega(c,'DTPOSTED').slice(0,8))+1"]],antigo(novembro().slice(0,20)),async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);ok.deepEqual(await A.meses(p),{'itau.2026-11':20,'itau-2.2026-11':28});const errado=await tudo(p);await versao(p,s,[]);const c=await cartao(p);ok.match(c,/Itaú 2, novembro de 2026 \| antes 28 \| 0 movimentos/);
  await toca(p,'Corrigir');ok.deepEqual(await A.meses(p),{'itau.2026-11':28});ok.deepEqual(await p.evaluate(()=>T.XD[0].mov),novembro().map(([d,v,t])=>[+d.slice(8),v,t]));ok.deepEqual(await p.evaluate(()=>T.REC.map(e=>e.c)),[{0:'itau'}]);
  // a lista mostra a conta certa, apagar a conta leva o extrato junto, e desfazer a correção volta ao que era
  await p.evaluate(()=>T.testa('verArquivos()'));await p.waitForSelector('#dMen[open]');ok.match(await p.textContent('#dMen'),/Itaú, novembro de 2026/);await p.keyboard.press('Escape');await desfaz(p,e=>JSON.stringify([T.XD,T.doAparelho,T.NEG,T.R])===e,errado);ok.equal(await tudo(p),errado)}));
test('a conta repetida se junta mesmo quando o mês antigo que provava isso já foi coberto, e leva as respostas',()=>{const M=A.deCompras('2026-09-30','2026-12-14'),de=(a,z)=>['extrato '+a+'.ofx',A.ofx(M.filter(m=>m[0]>=a&&m[0]<=z),{de:a,ate:z})];
  return com([["n=data(pega(c,'DTPOSTED').slice(0,8))","n=data(pega(c,'DTPOSTED').slice(0,8))+1"]],antigo(M.filter(m=>m[0]>='2026-11-06'&&m[0]<='2026-11-27')),async(p,s)=>{
    for(const f of[de('2026-11-08','2026-12-01'),de('2026-10-01','2026-11-05'),de('2026-09-30','2026-12-14')]){await A.envia(p,[f]);await A.guardaExt(p)}ok.ok((await A.meses(p))['itau-2.2026-11']>20,'o erro criou a segunda conta');
    const alvo=M.find(m=>m[0]==='2026-11-20');await responde(p,[[alvo[2],0,'da outra conta','mercado','itau-2']]);await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await p.evaluate(()=>T.XD.flatMap(d=>d.mov.map(m=>[d.conta,d.mes+'-'+String(m[0]).padStart(2,'0'),m[1],m[2]])).sort((a,b)=>a[1]<b[1]?-1:1)),M.map(([d,v,t])=>['itau',d,v,t]));
    ok.deepEqual(await respostas(p),[['itau',...alvo,'da outra conta','mercado']])})});
test('uma segunda conta de verdade continua separada quando o app corrige',()=>{const M=novembro().map(([d,v],i)=>[d,A.cent(v*1.7-3),`OUTRA COMPRA ${i+1}`]);return com([VALOR],antigo(novembro()),async(p,s)=>{const antes=await p.evaluate(()=>T.XD[0].mov);
  await A.envia(p,[['outra.ofx',A.ofx(M,{de:'2026-11-01',ate:'2026-11-30'})]]);await A.guardaExt(p);ok.deepEqual(await A.meses(p),{'itau.2026-11':28,'itau-2.2026-11':28});await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await A.meses(p),{'itau.2026-11':28,'itau-2.2026-11':28});
  ok.deepEqual(await p.evaluate(()=>['itau','itau-2'].map(c=>T.XD.find(d=>d.conta===c).mov)),[antes,M.map(([d,v,t])=>[+d.slice(8),v,t])])})});

test('duas contas do mesmo banco no mesmo arquivo continuam duas',()=>com([VALOR],null,async(p,s)=>{const certo=A.cent(MOV.reduce((a,m)=>a+m[1],0));await A.envia(p,[['duas.ofx',arquivos()['duas-contas.ofx']]]);await A.guardaExt(p);ok.deepEqual(await A.meses(p),{'itau-2.2026-11':1,'itau.2026-11':10});
  await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await soma(p),{'itau.2026-11':certo,'itau-2.2026-11':7.77})}));

test('no mesmo arquivo, dois números de conta são duas contas, mesmo sem nada que as separe',()=>com([VALOR],null,async(p,s)=>{const M=novembro(),[a,b]=[[M.slice(0,9),'2026-11-01','2026-11-10'],[M.slice(14,24),'2026-11-15','2026-11-25']].map(([L,de,ate])=>A.ofx(L,{de,ate}).toString()),z='</BANKMSGSRSV1></OFX>',i=b.indexOf('<STMTTRNRS>');
  await A.envia(p,[['duas.ofx',Buffer.from(a.replace(z,b.slice(i).replace('<ACCTID>12345','<ACCTID>99999')))]]);await A.guardaExt(p);const duas={'itau-2.2026-11':10,'itau.2026-11':9};ok.deepEqual(await A.meses(p),duas);await A.quieto(p);ok.equal(await cartao(p),'');
  await versao(p,s,[]);ok.match(await cartao(p),/leu de novo/);await toca(p,'Corrigir');ok.deepEqual(await A.meses(p),duas);ok.equal(await cartao(p),'')}));

// a versão antiga abria uma segunda conta quando o arquivo não dizia o período. Os meses vieram dela, sem arquivo guardado
const SET=A.deCompras('2026-09-01','2026-09-30'), mesDe=(conta,L)=>[conta+'.2026-09',{mes:'2026-09',conta,fonte:'extrato',de:L[0][0],ate:L.at(-1)[0],mov:L.map(([d,v,t])=>[+d.slice(8),v,t]),em:1}], enganada=(...L)=>({'pat-dados':A.base({extrato:Object.fromEntries(L.map(x=>mesDe(...x)))})}), abreSet=async p=>{await A.envia(p,[['nubank.csv',A.csv(SET)]]);await A.guardaExt(p,'nubank');await A.espera(p,()=>T.PL)};
test('uma segunda conta aberta por engano volta a ser uma só quando o arquivo é aberto de novo',async()=>{
  // repetida, e depois com os dias divididos entre as duas
  for(const L of[[['nubank',SET],['nubank-2',SET.slice(4,19)]],[['nubank',[...SET.slice(0,2),...SET.slice(24)]],['nubank-2',SET.slice(2,23)]]])await com([],enganada(...L),async p=>{const antes=await A.meses(p);await abreSet(p);
    ok.match(await cartao(p),/^Dá para corrigir seus dados \| O app comparou os extratos que você já enviou e viu que a conta de alguns estava errada\. Isto ficaria diferente, sem você enviar nada\. \| /);
    await toca(p,'Corrigir');ok.deepEqual(await A.meses(p),{'nubank.2026-09':30});ok.deepEqual(await p.evaluate(()=>T.XD[0].mov),SET.map(([d,v,t])=>[+d.slice(8),v,t]));ok.equal(await cartao(p),'');ok.ok(Object.keys(antes).length===2);await A.recarrega(p);await A.quieto(p);ok.equal(await cartao(p),'')})});
test('quem manda deixar a conta como está, ou desfaz a correção, não é perguntado de novo',async()=>{for(const como of['deixar','desfazer'])await com([],enganada(['nubank',SET],['nubank-2',SET.slice(4,19)]),async(p,s)=>{await abreSet(p);const antes=await tudo(p);
  if(como==='deixar')await toca(p,'Deixar como está');else{await toca(p,'Corrigir');ok.deepEqual(await A.meses(p),{'nubank.2026-09':30});await desfaz(p,e=>JSON.stringify([T.XD,T.doAparelho,T.NEG,T.R])===e,antes)}
  const igual=async()=>{await A.quieto(p);ok.equal(await cartao(p),'');ok.equal(await tudo(p),antes)};await igual();await A.recarrega(p);await igual();await versao(p,s,[OUTRA]);await igual()})});

test('quando o erro estava na forma de juntar os arquivos, o app refaz com os originais',async()=>{const JUNTA=['ehCartao(n.conta)?V.filter(m=>LE.parcela(m[2])>1&&!N.some(x=>x[2]===m[2])):[]','[]'],f=(m,k)=>Buffer.from(`date,title,amount\n2026-09-10,LOJA GRANDE - Parcela ${k}/3,100\n`+[3,20,28].map(d=>`2026-${m}-${String(d).padStart(2,'0')},LOJA ${m} ${d},${d}`).join('\n')+'\n');
  for(const como of['Corrigir','Deixar como está'])await com([JUNTA],null,async(p,s)=>{const set=['Nubank_2026-10-05.csv',f('09',1)];for(const x of[set,['Nubank_2026-11-05.csv',f('10',2)],['Nubank_2026-12-05.csv',f('11',3)],set]){await A.envia(p,[x]);await A.guardaExt(p,'nubank')}
    const errado=await A.meses(p);ok.equal(errado['nubank-cartao.2026-09'],4,'a versão com defeito perdeu duas parcelas');await A.quieto(p);ok.equal(await cartao(p),'');await versao(p,s,[]);ok.match(await cartao(p),/juntou de novo os arquivos que você já enviou\. .* \| antes 4 \| 6 movimentos/);
    await toca(p,como);ok.deepEqual(await A.meses(p),{...errado,'nubank-cartao.2026-09':como==='Corrigir'?6:4});await A.recarrega(p);await A.quieto(p);ok.equal(await cartao(p),'')})});

test('backup com os originais corrige também em outro aparelho',()=>com([VALOR],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const b=await p.evaluate(()=>claude.backup({tudo:true}));await com([],{'pat-dados':A.base({registros:A.registros(2)})},async(q,t)=>{await q.evaluate(b=>claude.restaura(b),b);await versao(q,t,[]);ok.match(await cartao(q),/Dá para corrigir/);await toca(q,'Corrigir');ok.deepEqual(await soma(q),{'itau.2026-11':-1701});ok.deepEqual(await nomes(q),['extrato.ofx'])});
  // o mesmo backup, no aparelho que já corrigiu e tem outra ficha do mesmo arquivo
  await versao(p,s,[]);await toca(p,'Corrigir');await p.evaluate(b=>claude.restaura(b),b);await versao(p,s,[]);ok.deepEqual(await soma(p),{'itau.2026-11':-170.1});await toca(p,'Corrigir');ok.deepEqual(await soma(p),{'itau.2026-11':-1701})}));

test('voltar para uma cópia antiga traz a oferta de corrigir junto',()=>com([VALOR],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const em=await p.evaluate(()=>claude.copias.agora('teste').then(()=>claude.copias.lista()).then(l=>l[0].em));await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await soma(p),{'itau.2026-11':-1701});
  await p.evaluate(e=>claude.copias.volta(e),em);await versao(p,s,[]);ok.deepEqual(await soma(p),{'itau.2026-11':-170.1});ok.match(await cartao(p),/Dá para corrigir/);await toca(p,'Corrigir');ok.deepEqual(await soma(p),{'itau.2026-11':-1701})}));

test('quando o app não consegue trocar sozinho, ele diz qual arquivo ler de novo',()=>com([VALOR],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);
  // o arquivo passa a ter dois extratos dentro, e só a pessoa sabe de que conta é cada um
  await versao(p,s,[['const r=await LE.abre(f,senha,lePdf,hj);','const r=await LE.abre(f,senha,lePdf,hj);if(r.L?.length===1)r.L=[{...r.L[0],mov:r.L[0].mov.slice(0,14)},{...r.L[0],mov:r.L[0].mov.slice(14)}];']]);
  ok.match(await cartao(p),/^Leia de novo um arquivo \| .*não consegue trocar sozinho.* \| Itaú, .* \| extrato\.ofx \| Ver arquivos \| Deixar como está$/i);ok.deepEqual(await soma(p),{'itau.2026-11':-170.1});await toca(p,'Ver arquivos');ok.equal(await p.isVisible('#dMen'),true);await p.evaluate(()=>document.getElementById('dMen').close());
  await toca(p,'Deixar como está');ok.equal(await cartao(p),'');
  // na versão seguinte ele volta a ler um extrato só, e aí consegue
  await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await soma(p),{'itau.2026-11':-1701})}));

test('se a versão nova não abre mais o arquivo, vale a leitura antiga',()=>com([],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const a=await soma(p);
  await versao(p,s,[VALOR]);ok.match(await cartao(p),/Dá para corrigir/,'versão com defeito oferece a leitura dela');await versao(p,s,[['const r=await LE.abre(f,senha,lePdf,hj);','throw Error("quebrou");']]);ok.equal(await cartao(p),'');ok.deepEqual(await soma(p),a)}));

test('um arquivo que derruba o app ao ser lido é deixado de lado',()=>com([VALOR],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);const id=(await p.evaluate(()=>T.REC[0].id));await p.evaluate(id=>localStorage.setItem('pat-lendo',JSON.stringify({id,n:2})),id);await versao(p,s,[]);ok.equal(await cartao(p),'');ok.deepEqual(await soma(p),{'itau.2026-11':-170.1})}));

test('PDF com senha é lido de novo sem pedir a senha outra vez',()=>com([],null,async(p,s)=>{
  const L=[[40,40,'Itau Unibanco S.A.'],[40,60,'extrato conta corrente'],[40,80,'periodo 01/11/2026 a 30/11/2026'],[40,110,'data'],[120,110,'lancamentos'],[420,110,'valor (R$)'],[500,110,'saldo (R$)']];let saldo=1000;novembro().slice(0,12).forEach(([d,v,t],i)=>{saldo=A.cent(saldo+v);const y=130+i*16,f=x=>x.toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+,)/g,'.');L.push([40,y,A.dmy(A.num(d))],[120,y,t],[420,y,f(v)],[500,y,f(saldo)])});
  const b=A.pdf([L],{senha:'12345'});await A.envia(p,[['extrato.pdf',b]]).catch(()=>{});await p.waitForFunction(()=>[...document.querySelectorAll('#dLei input[type=password]')].length||!document.getElementById('leG').hidden,null,{timeout:15e3});
  const c=await p.$('#dLei input[type=password]');ok.ok(c,'o app pede a senha do PDF');await c.fill('12345');await c.press('Enter');await A.guardaExt(p);const a=await soma(p);ok.equal(Object.keys(a).length,1);
  await versao(p,s,[["const relida=async f=>{","const relida=async f=>{window.releu=(window.releu||0)+1;"]]);ok.deepEqual(await p.evaluate(async()=>[window.releu,(await claude.arquivos.lista())[0].h===T.REC[0].h,!!(await claude.arquivos.lista())[0].pg]),[1,true,true]);ok.deepEqual(await soma(p),a);
  ok.doesNotMatch(JSON.stringify(await p.evaluate(async()=>(await claude.arquivos.lista())[0])),/12345/,'a senha do PDF não fica guardada')}));

test('o que a pessoa disse sobre valores sem sinal vale também na leitura nova',()=>{const L=novembro().slice(0,9).map(([d,v],i)=>[d,v,'LANCAMENTO '+(i+1)]),csv=Buffer.from('Data;Descrição;Valor\n'+L.map(([d,v,t])=>`${A.dmy(A.num(d))};${t};${Math.abs(v).toFixed(2).replace('.',',')}`).join('\n')+'\n');return com([["v:v[0]*(sg||v[1]||1)","v:v[0]*(sg||v[1]||1)*10"]],null,async(p,s)=>{
  await A.envia(p,[['extrato.csv',csv]]);await p.waitForSelector('#leC .ladoC');const x=await p.$('#leC select');if(x)await x.selectOption('itau');await p.click('#leC .ladoC .seg button >> nth=0');await p.click('#leC .ladoL button >> nth=0');await A.guardaExt(p);const M=()=>p.evaluate(()=>T.XD[0].mov.map(m=>m[1]));const a=await M(),v=L.map(m=>-m[1]);ok.equal(a.filter(x=>x>0).length,1,'um entrou e oito saíram');ok.deepEqual(a.map(x=>A.cent(Math.abs(x)/10)),v);
  await versao(p,s,[]);await toca(p,'Corrigir');ok.deepEqual(await M(),a.map(x=>A.cent(x/10)))})});

test('sem lugar na gaveta, o extrato entra do mesmo jeito e o app avisa',()=>com([],null,async p=>{
  await p.evaluate(()=>{IDBObjectStore.prototype.put=()=>{throw new DOMException('cheio','QuotaExceededError')}});await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);ok.deepEqual(await soma(p),{'itau.2026-11':-1701});ok.match(await A.aviso(p),/Não deu para guardar o arquivo original/);await A.recarrega(p);ok.deepEqual(await soma(p),{'itau.2026-11':-1701})}));

test('sem IndexedDB no navegador, o app funciona como antes',async()=>{const s=await A.serve(),p=await A.abre(br,s,{ls:{},espera:false});await p.context().addInitScript(()=>{Object.defineProperty(window,'indexedDB',{value:undefined})});await p.evaluate(d=>localStorage.setItem('pat-dados',d),JSON.stringify(A.base()));await p.reload();await A.pronto(p);
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);ok.deepEqual(await soma(p),{'itau.2026-11':-1701});await A.recarrega(p);ok.deepEqual(await soma(p),{'itau.2026-11':-1701});ok.deepEqual(p.erros,[]);await p.context().close();await s.fecha()});

test('desfazer a entrada de um extrato tira também o arquivo',()=>com([],null,async p=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);ok.deepEqual(await nomes(p),['extrato.ofx']);await desfaz(p,()=>T.nArq===0);ok.deepEqual(await soma(p),{});ok.deepEqual(await p.evaluate(()=>T.REC),[])}));

test('com senha no app, a correção também funciona',()=>com([VALOR],null,async(p,s)=>{
  await A.envia(p,[['extrato.ofx',OFX]]);await A.guardaExt(p);await p.evaluate(()=>claude.senha.cria('senha inventada'));s.troca=[];await p.reload();await p.waitForSelector('#trava');await p.fill('#tvS','senha inventada');await p.click('#tvO');await A.espera(p,()=>window.T?.PL,null,2e4);await toca(p,'Corrigir');ok.deepEqual(await soma(p),{'itau.2026-11':-1701});ok.doesNotMatch(await p.evaluate(()=>JSON.stringify(localStorage)),/pat-arqs":|LOJA/)}));
});
