// Contas que já saíram erradas e arquivos que já apagaram o que estava guardado. Cada teste é um caso que aconteceu
const {test,before,after}=require('node:test'),ok=require('node:assert/strict'),A=require('./apoio.js');
let s,br;before(async()=>{s=await A.serve();br=await A.navegador()});after(async()=>{await br?.close();await s?.fecha()});
const abre=(ls={'pat-dados':A.base()},o)=>A.abre(br,s,{ls,...o}), fecha=async p=>{ok.deepEqual(p.erros,[]);await p.context().close()};
const dia=(m,d)=>`2026-${m}-${String(d).padStart(2,'0')}`, um=async(p,...a)=>{await A.envia(p,[a]);await A.guardaExt(p)};
// extrato de banco sem período escrito, com um movimento por dia
const csvSemPeriodo=L=>Buffer.from('data;historico;valor\n'+L.map(([d,v,t])=>`${A.dmy(A.num(d))};${t};${v.toFixed(2).replace('.',',')}`).join('\n')+'\n'), dias=(m,a,z,k=1)=>Array.from({length:z-a+1},(_,i)=>[dia(m,a+i),-(10+a+i)*k,'COMPRA CARTAO LOJA '+String.fromCharCode(64+a+i)]);

test('20 de novembro só é feriado nacional a partir de 2024',async()=>{const p=await abre();ok.deepEqual(await p.evaluate(()=>['2022-11-21','2023-11-20','2024-11-20','2025-11-20','2026-11-20'].map(d=>T.util(T.num(d)))),[true,true,false,false,false]);await fecha(p)});

test('bolsa do dia 29, 30 ou 31 cai todo mês',async()=>{const p=await abre();const r=await p.evaluate(()=>[29,30,31].map(d=>{T.cfg.bolsa={valor:700,desde:`2026-01-${d}`};const L=[];for(let n=T.num('2026-01-01');n<=T.num('2026-12-31');n++)if(T.bolsa(n))L.push(T.iso(n).slice(5));return L}));
  for(const L of r)ok.equal(L.length,12);ok.equal(r[0][1],'02-28');ok.equal(r[1][3],'04-30');ok.deepEqual(r[2].slice(0,4),['01-31','02-28','03-31','04-30']);await fecha(p)});

test('a mesma negociação em dois arquivos conta uma vez',async()=>{const p=await abre(),X=[['2026-02-02','ABCD3',10,10],['2026-03-02','ABCD3',10,20]],Y=[...X,['2026-04-02','ABCD3',10,30]];
  await A.envia(p,[['um.xlsx',A.negociacao(X)]]);await A.envia(p,[['dois.xlsx',A.negociacao(Y)]]);ok.deepEqual(await p.evaluate(()=>[T.NEG.length,T.MED.ABCD3]),[3,{q:30,p:20}]);
  // juntos também, e duas iguais no mesmo arquivo são duas de verdade
  const q=await abre();await A.envia(q,[['um.xlsx',A.negociacao(X)],['dois.xlsx',A.negociacao([...Y,Y[2]])]]);ok.deepEqual(await q.evaluate(()=>[T.NEG.length,T.MED.ABCD3.q]),[4,40]);await fecha(p);await fecha(q)});

test('negociações contadas em dobro pela versão antiga se corrigem quando o arquivo volta',async()=>{const X=[['2026-02-02','ABCD3',10,10],['2026-03-02','ABCD3',10,20]],p=await abre({'pat-dados':A.base(),'pat-b3-neg':[...X,...X,['2025-05-05','EFGH4',7,30]]});
  await A.envia(p,[['neg.xlsx',A.negociacao(X)]]);ok.deepEqual(await p.evaluate(()=>[T.MED.ABCD3,T.MED.EFGH4]),[{q:20,p:15},{q:7,p:30}]);await fecha(p)});

test('dias sem extrato no meio do mês não contam como dias sem gasto',async()=>{const p=await abre();const r=await p.evaluate(()=>{const a={mes:'2026-10',conta:'nubank',fonte:'extrato',de:'2026-10-01',ate:'2026-10-05',mov:[[2,-50,'Compra no débito - PADARIA']]},b={...a,de:'2026-10-25',ate:'2026-10-31',mov:[[26,-50,'Compra no débito - PADARIA']]},m=T.misturaMes(a,b);T.testa('m=>{XD=[{...m,id:"nubank.2026-10",em:9}];mostra()}')(m);const n=T.num('2026-10-15');return[m.tr,T.FL.tem.has(n),T.CT[0].cob.size]});ok.deepEqual(r,[[[1,5],[25,31]],false,12]);await fecha(p)});

test('mais de 40 carteiras ficam guardadas',async()=>{const p=await abre();ok.deepEqual(await p.evaluate(async()=>{const it=[{c:'Ações',k:'AAAA3',n:'AAAA3',x:'Bolsa Brasil',i:'X',q:1,v:10}],b=T.num('2026-01-05');for(let i=0;i<45;i++)await T.guardaPos(T.iso(b+i),it,true);await T.guardaPos('2025-01-06',it,true);return[T.testa('doAparelho.length'),T.testa('doAparelho[0].d'),claude.pega('pat-b3',[]).length]}),[46,'2025-01-06',46]);await fecha(p)});

test('extrato que começa no dia 4 não apaga os dias 1 a 3',async()=>{const p=await abre();await um(p,'a.csv',csvSemPeriodo(dias('11',1,20)));await um(p,'b.csv',csvSemPeriodo(dias('11',4,20)));ok.deepEqual(await A.meses(p),{'itau.2026-11':20});await fecha(p)});

test('extrato antigo aberto depois do novo não apaga o fim do mês',async()=>{const p=await abre();await um(p,'novo.csv',csvSemPeriodo(dias('12',1,28)));await um(p,'velho.csv',csvSemPeriodo(dias('12',1,14)));ok.deepEqual(await A.meses(p),{'itau.2026-12':28});await fecha(p)});

test('fatura com parcela de uma compra antiga não apaga a fatura anterior',async()=>{const p=await abre(),f=L=>Buffer.from('date,title,amount\n'+L.map(([d,v,t])=>`${d},${t},${v}`).join('\n')+'\n'),F=m=>{const L=[];for(let d=6;d<=30;d+=2)L.push([dia(m,d),20+d,'Loja '+d]);return L};
  await um(p,'Nubank_2026-11-13.csv',f(F('10')));const antes=(await A.meses(p))['nubank-cartao.2026-10'];await um(p,'Nubank_2026-12-13.csv',f([...F('11'),[dia('10',2),50,'Loja Parcelada - Parcela 2/3']]));ok.deepEqual(await A.meses(p),{'nubank-cartao.2026-10':antes+1,'nubank-cartao.2026-11':13});await fecha(p)});

test('reenviar um arquivo que foi lido errado não cria uma segunda conta',async()=>{const p=await abre();await um(p,'a.csv',csvSemPeriodo(dias('11',1,20,100)));await um(p,'a.csv',csvSemPeriodo(dias('11',1,20)));ok.deepEqual(await A.meses(p),{'itau.2026-11':20});ok.equal(await p.evaluate(()=>T.XD[0].mov[0][1]),-11);await fecha(p)});

test('segunda conta no mesmo banco não toma o lugar da primeira, mesmo com poucos movimentos',async()=>{const p=await abre({'pat-dados':A.base({extrato:A.extratos(2)})}),antes=await A.meses(p);await um(p,'NU_reserva.ofx',A.ofx([['2026-11-10',50,'Deposito reserva'],['2026-11-20',.31,'Rendimento']],{banco:'260',de:'2026-11-01',ate:'2026-11-30'}));ok.deepEqual(await A.meses(p),{...antes,'nubank-2.2026-11':2});await fecha(p)});

test('um buraco sem marca, da versão antiga, não faz o extrato novo parecer de outra conta',async()=>{const M=dias('11',1,30).filter(([d])=>d<='2026-11-08'||d>='2026-11-24'),x={mes:'2026-11',conta:'itau',fonte:'extrato',de:'2026-11-01',ate:'2026-11-30',mov:M.map(([d,v,t])=>[+d.slice(8),v,t]),em:1},p=await abre({'pat-dados':A.base({extrato:{'itau.2026-11':x}})});
  await um(p,'meio.ofx',A.ofx(dias('11',10,20),{de:'2026-11-10',ate:'2026-11-20'}));ok.deepEqual(await A.meses(p),{'itau.2026-11':M.length+11});await fecha(p)});

test('duas contas do mesmo banco com poucos movimentos ficam as duas',async()=>{const V=(L,t)=>L.map(([d,v],i)=>[dia('11',d),v,`${t} ${i+1}`]),abreOfx=M=>A.ofx(M,{de:'2026-11-01',ate:'2026-11-30'});
  for(const[P,S]of[[[[5,3000],[5,-500],[6,-1200],[6,-80]],[[10,-30],[15,-40],[20,-50]]],[[[5,-10],[12,-12],[20,-11]],[[8,-30],[15,-35],[25,-40]]],[Array.from({length:20},(_,i)=>[i+3,-(10+i)]),[[10,-300]]]]){
    const p=await abre();await um(p,'a.ofx',abreOfx(V(P,'PRIMEIRA')));await um(p,'b.ofx',abreOfx(V(S,'SEGUNDA')));ok.deepEqual(await A.meses(p),{'itau-2.2026-11':S.length,'itau.2026-11':P.length});await fecha(p)}});

test('reabrir a fatura do mês da compra não apaga as parcelas que vieram depois',async()=>{const p=await abre(),f=(m,k)=>Buffer.from(`date,title,amount\n2026-09-10,LOJA GRANDE - Parcela ${k}/3,100\n`+[3,20,28].map(d=>`2026-${m}-${String(d).padStart(2,'0')},LOJA ${m} ${d},${d}`).join('\n')+'\n'),F={set:['Nubank_2026-10-05.csv',f('09',1)],out:['Nubank_2026-11-05.csv',f('10',2)],nov:['Nubank_2026-12-05.csv',f('11',3)]};
  for(const k of['nov','out','set','set','nov'])await um(p,...F[k]);ok.deepEqual(await A.meses(p),{'nubank-cartao.2026-09':6,'nubank-cartao.2026-10':3,'nubank-cartao.2026-11':3});
  ok.deepEqual(await p.evaluate(()=>T.XD.find(d=>d.mes==='2026-09').mov.filter(m=>m[0]===10).map(m=>m[2]).sort()),[1,2,3].map(k=>`LOJA GRANDE - Parcela ${k}/3`));await fecha(p)});

test('o app avisa quando um arquivo vai tirar movimentos já guardados',async()=>{const p=await abre();await um(p,'a.ofx',A.ofx(dias('11',1,20),{de:'2026-11-01',ate:'2026-11-20'}));await A.envia(p,[['b.ofx',A.ofx(dias('11',1,20).filter((_,i)=>i<4||i>13),{de:'2026-11-01',ate:'2026-11-20'})]]);ok.match(await p.textContent('#leC'),/10 movimentos já guardados não estão neste arquivo e vão sair/);await fecha(p)});

test('planilha errada da B3 é recusada pelo nome certo',async()=>{const p=await abre({'pat-dados':A.base({extrato:A.extratos(1)})}),mov=A.xlsx({'Movimentação':[['Entrada/Saída','Data','Movimentação','Produto','Instituição','Quantidade','Preço unitário','Valor da Operação'],['Credito','10/12/2026','Dividendo','ABCD3 - EMPRESA INVENTADA','CORRETORA X',100,.5,50],['Debito','15/12/2026','Transferência - Liquidação','EFGH4 - OUTRA','CORRETORA X',5,32,160]]}),neg=A.xlsx({'Negociação':[['Data do Negócio','Tipo de Movimentação','Mercado','Prazo/Vencimento','Instituição','Código de Negociação','Quantidade','Preço','Valor']]});
  for(const[b,r]of[[mov,/extrato de Movimentação/],[neg,/não tem nenhuma compra ou venda/]]){await A.envia(p,[['planilha.xlsx',b]]);ok.match(await p.textContent('#leC'),r);ok.equal(await p.isHidden('#leG'),true);await p.evaluate(()=>document.getElementById('dLei').close())}
  await p.setInputFiles('#fNeg',{name:'negociacao.xlsx',mimeType:'application/octet-stream',buffer:neg});await p.waitForSelector('#dRuim[open]');ok.match(await p.textContent('#xP'),/não tem nenhuma compra ou venda/);await fecha(p)});

test('uma categoria que não existe mais no app não quebra a tela, e a resposta continua guardada',async()=>{const ls=cat=>({'pat-dados':A.base({extrato:A.extratos(2),ajustes:{semana:300,cat}})}),p=await abre(ls({})),K=await p.evaluate(()=>{const m=T.MV.filter(m=>m.tp==='gasto'&&m.gasto).at(-1);return['#'+m.id,T.testa('chaveQuem')(m.quem)]}),tela=p=>p.evaluate(()=>{location.hash='meses';return document.getElementById('v-meses').textContent}),certo=await tela(p);await fecha(p);
  for(const k of K){const q=await abre(ls({[k]:'saiudoapp'}));ok.equal((await tela(q)).length,certo.length);ok.deepEqual(await q.evaluate(()=>T.cfg.cat),{[k]:'saiudoapp'});await fecha(q)}});

test('um arquivo ruim não impede os outros da B3',async()=>{const p=await abre(),b=await A.carteira(p,'2026-12-21');await p.evaluate(L=>T.leArquivosB3(L.map(([n,b])=>new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n))),[['x.xlsx',Buffer.from('nada').toString('base64')],['neg.xlsx',A.negociacao([['2026-02-02','ABCD3',10,10]]).toString('base64')],['pos-2026-12-22.xlsx',b.toString('base64')]]);
  ok.equal(await p.evaluate(()=>T.NEG.length),1);ok.equal(await p.isVisible('#dPos'),true);ok.equal(await p.inputValue('#pD'),'2026-12-21');ok.equal(await p.isVisible('#dRuim'),true);await fecha(p)});

// o Banco Central responde cada taxa em um endereço
const bcb=(fora=[])=>r=>{const u=decodeURIComponent(r.request().url()),headers={'access-control-allow-origin':'*'},n=/sgs\.(\d+)/.exec(u)?.[1]||'focus';if(fora.includes(n))return r.fulfill({status:500,headers,body:''});
  return r.fulfill({headers,json:n==='12'?[{data:'18/12/2026',valor:'0.049037'},{data:'21/12/2026',valor:'0.049037'}]:n==='433'?[{data:'01/12/2026',valor:'0.41'}]:n==='13522'?[{data:'01/12/2026',valor:'4.2'}]:{value:[]}})};
test('uma taxa fora do ar não joga fora as outras',async()=>{const p=await abre(undefined,{bcb:bcb(['433'])});await A.espera(p,()=>T.cfg.cdi?.length);ok.equal(await p.evaluate(()=>localStorage.getItem('pat-taxas')),null,'tenta de novo depois');ok.match(await A.aviso(p),/CDI atualizado pelo Banco Central/);
  const q=await abre(undefined,{bcb:bcb()});await A.espera(q,()=>T.cfg.cdi?.length&&T.cfg.ipca?.length);ok.deepEqual(await q.evaluate(()=>[T.cfg.ipca,T.cfg.ipca12,!!localStorage.getItem('pat-taxas')]),[[['2026-12',.41]],['2026-12',4.2],true]);ok.match(await A.aviso(q),/CDI e inflação atualizados/);await fecha(p);await fecha(q)});

test('o registro não aceita um dia que ainda não chegou, e um antigo assim ainda se corrige',async()=>{const p=await abre({'pat-dados':A.base({registros:{...A.registros(6),torto:{data:'2027-12-28',total:50000,aporte:0,dia:null,guardado:null}}})}),salva=async(d,v)=>{await p.fill('#fData',d);if(v)await p.fill('#fTotal',v);await p.evaluate(()=>document.getElementById('form').requestSubmit());await A.quieto(p);return p.evaluate(()=>document.getElementById('dlg').open?document.getElementById('fErro').textContent:null)};
  await p.evaluate(()=>T.testa('abre')(null));ok.equal(await p.getAttribute('#fData','max'),'2026-12-29');ok.equal(await salva('2027-01-05','30.000,00'),'Escolha uma data até hoje.');ok.equal(await p.evaluate(()=>T.R.length),7);ok.equal(await salva('2026-12-29'),null);ok.equal(await p.evaluate(()=>T.R.length),8);
  await p.evaluate(()=>T.testa('abre')(T.R.at(-1)));ok.equal(await salva('2026-12-30'),'Escolha uma data até hoje.');ok.equal(await salva('2026-12-27'),null);ok.deepEqual(await p.evaluate(()=>T.R.slice(-3).map(r=>[T.iso(r.n),r.total])),[['2026-12-27',50000],['2026-12-28',await p.evaluate(()=>T.R.at(-2).total)],['2026-12-29',30000]]);await fecha(p)});
