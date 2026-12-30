// Atualizar o app com a resposta da IA da pessoa: ler o texto e o link, conferir, guardar, desfazer e nunca contar duas vezes
const {test,before,after}=require('node:test'),ok=require('node:assert/strict'),A=require('./apoio.js');
let s,br;before(async()=>{s=await A.serve();br=await A.navegador()});after(async()=>{await br?.close();await s?.fecha()});
const abre=(extrato={},aj={},o={})=>A.abre(br,s,{ls:{'pat-dados':A.base({extrato,ajustes:{semana:300,cdiVisto:'2026-12-28',...aj}}),...o.ls},...o.x}), fecha=async p=>{ok.deepEqual(p.erros,[]);await p.context().close()};
const mes=(conta,m,mov,ate)=>({[conta+'.'+m]:{mes:m,conta,fonte:'extrato',de:m+'-01',ate:ate||A.iso(Date.UTC(+m.slice(0,4),+m.slice(5),0)/864e5),mov,em:1}}), todos=(v,t)=>Array.from({length:30},(_,i)=>[i+1,v,t]), C='Compra no débito - ';
const limpo=t=>t.replace(/\u00a0/g,' '), cent=v=>Math.round(v*100)/100;
// lê o texto sem abrir nenhuma tela, com os dias em texto
const le=(p,t)=>p.evaluate(t=>{const r=T.testa('leIa')(T.testa('textoIa')(t),T.hoje());return r&&JSON.parse(JSON.stringify(r,(k,v)=>(k==='n'||k==='d')&&v!=null?T.iso(v):k==='per'?v.map(x=>x==null?x:T.iso(x)):v))},t);
const cola=(p,t)=>p.evaluate(t=>T.testa('recebeIa')(t),t), botao=p=>p.evaluate(()=>document.getElementById('leG').hidden?null:document.getElementById('leG').textContent);
// cada linha da conferência: [vai entrar?, título, detalhe, motivo]
const linhas=async p=>(await p.evaluate(()=>[...document.querySelectorAll('#leC>.leL')].map(e=>[e.getAttribute('aria-pressed')==='true',e.querySelector('b').textContent,e.querySelector('small')?.textContent||'',e.querySelector('.leS')?.textContent||'']))).map(l=>l.map(x=>typeof x==='string'?limpo(x):x));
const guarda=async p=>{await p.waitForSelector('#leG:not([hidden])');await p.evaluate(()=>document.getElementById('leG').onclick());await A.quieto(p)}, desfaz=async p=>{await p.evaluate(()=>document.getElementById('aviso').lastElementChild.click());await A.quieto(p)};
const gastos=p=>p.evaluate(()=>Math.round(-T.MV.filter(m=>m.gasto).reduce((a,m)=>a+m.v,0)*100)/100), toca=(p,re,onde='#dMen')=>p.evaluate(([r,o])=>[...document.querySelectorAll(o+' button')].find(b=>RegExp(r).test(b.textContent)).click(),[re,onde]);
const PAD=C+'PADARIA CENTRAL', DEZ=mes('nubank','2026-12',[[3,-52.3,PAD],[10,-89.9,C+'LOJA NUMERO UM'],[12,-40,C+'MP LOJADOZE'],[13,-41,C+'MP LOJADOZE']],'2026-12-20');

test('entende a resposta nos formatos que as IAs costumam usar',async()=>{const p=await abre(),P=async t=>(await le(p,t))?.P.map(({q,...o})=>[q,...Object.values(o)]);
  const um=[['gasto','2026-12-28',52.3,'Padaria Central','comer','nubank-cartao'],['gasto','2026-12-28',30,'Farmácia','saude','']];
  for(const t of['Claro! Aqui está:\n\n```\nPATRIMONIO\ngasto; 2026-12-28; 52,30; Padaria Central; Comer fora; Nubank cartão\ngasto; ontem; 30,00; Farmácia; Saúde e beleza;\n```\nSe quiser mudar algo; é só dizer.','**PATRIMÔNIO**\r\n1. **gasto**; 28/12/2026; R$ 52,30; "Padaria Central"; Alimentação; cartão de crédito Nubank\r\n- Gasto: ; ontem; 30 reais; Farmácia; saúde','PATRIMONIO\n| tipo | dia | valor | onde | categoria | banco |\n|---|---|---|---|---|---|\n| gasto | 28/12 | 52.30 | Padaria Central | comer | nubank cartão |\n| gasto | 28 dez | 30 | Farmácia | Saúde e beleza | - |','> PATRIMONIO\n> gasto\t2026-12-28\t52,30\tPadaria Central\tComer fora\tNubank cartão\n> gasto\t2026-12-28\t30,00\tFarmácia\tFarmácia\t','gasto; 52,30; 2026-12-28; Padaria Central; Comer fora; Nubank cartão\ngasto; 2026-12-28; -30,00; Farmácia; Saúde e beleza','https://exemplo.com/patrimonio/#ia=gasto;2026-12-28;52,30;Padaria+Central;Comer+fora;Nubank+cart%C3%A3o%0Agasto;ontem;30,00;Farm%C3%A1cia;Sa%C3%BAde+e+beleza','[Abrir](https://exemplo.com/patrimonio/#ia=gasto%253B2026-12-28%253B52%252C30%253BPadaria%2520Central%253BComer%2520fora%253BNubank%2520cart%25C3%25A3o%250Agasto%253Bontem%253B30%253BFarm%25C3%25A1cia%253BSa%25C3%25BAde)'])ok.deepEqual(await P(t),um,t);
  // com o bloco e o link na mesma resposta, vale um só
  ok.equal((await P('PATRIMONIO\ngasto; hoje; 10; Café\n\n[Abrir](https://x/#ia=gasto;hoje;10;Café)')).length,1);
  ok.deepEqual(await P('PATRIMONIO\nentrou; hoje; 200; Avó; Inter\ntotal; 2026-12-29; 52.300,00; 1.000,00; 2026-12-20\ntotal; 29/12; 52300\ncorrige; 2026-12-20; 89,90; Presente da Ana; Compras\nlugar; MP LOJADOZE; Loja do Zé; Mercado\nrenda; 350\nbolsa; 1.200; 2026-03-01\nmes; 2026-11; 2.340,00\nmês; novembro; 10\nmes; dez/2026; 20\napaga; 2026-12-28; 52,30'),[['entrou','2026-12-29',200,'Avó','inter'],['total','2026-12-29',52300,1000,'2026-12-20'],['total','2026-12-29',52300,null,null],['corrige','2026-12-20',89.9,'Presente da Ana','compras'],['lugar','MP LOJADOZE','Loja do Zé','mercado'],['renda',350,null],['bolsa',1200,'2026-03-01'],['mes','2026-11',2340],['mes','2026-11',10],['mes','2026-12',20],['apaga','2026-12-28',52.3]]);
  await fecha(p)});

test('não adivinha dia nem valor, e mostra o que não entendeu',async()=>{const p=await abre(),r=await le(p,'PATRIMONIO\ngasto; segunda; 10; Bar\ngasto; hoje; cinquenta; Bar\ngasto; hoje; 0; Bar\ngasto; 2026-02-30; 10; Bar\ncorrige; hoje; 10; ;\nlugar; Loja; ;\ninvenção; hoje; 10; Bar\ngasto; dia; valor; onde foi; categoria; banco\nTudo certo, é só isso.');
  ok.deepEqual(r.P,[]);ok.equal(r.X.length,7);for(const t of['','oi','Não consegui ler; pode mandar de novo?','Data;Valor;Descrição\n01/12/2026;-10,00;PADARIA','{"app":"patrimonio"}'])ok.equal((await le(p,t))?.P.length||0,0,t);
  // o que não aparece na tela, ou vira a ordem das letras, sai do nome
  ok.equal((await le(p,'PATRIMONIO\ngasto; hoje; 5; <img src=x onerror=alert(1)>\u202eabc\u200b;')).P[0].t,'<img src=x onerror=alert(1)> abc');
  await cola(p,'PATRIMONIO\ngasto; hoje; 5; <img src=x onerror="window.furou=1">;\ngasto; quinta; 5; Bar');ok.deepEqual((await linhas(p)).map(l=>l.slice(0,2)),[[true,'<img src=x onerror="window.furou=1">'],[false,'Não entendi esta linha']]);await guarda(p);ok.equal(await p.evaluate(()=>window.furou),undefined);
  // um texto enorme não trava
  const t0=Date.now();ok.equal((await le(p,'PATRIMONIO\n'+'gasto; hoje; 1; x\n'.repeat(5e4))).P.length,400);ok.ok(Date.now()-t0<3e3);await fecha(p)});

const RESP=`PATRIMONIO
gasto; 2026-12-28; 52,30; Padaria Central; Comer fora; Nubank
gasto; 2026-12-03; 52,30; Padaria; Comer fora; Nubank
gasto; 2026-12-15; 18,00; Café; Comer fora
gasto; 2026-12-26; 900,00; Aplicação no CDB; Investimento
gasto; 2027-01-02; 10,00; Bar; Comer fora
entrou; 2026-12-22; 300,00; Semanada
entrou; 2026-12-24; 200,00; Presente da avó
total; 2026-12-29; 23.500,00
corrige; 2026-12-11; 89,90; Presente da Ana; Compras
corrige; 2026-12-10; 1,00; Nada; Compras
lugar; MP LOJADOZE; Loja do Zé; Mercado
lugar; Não existe; Loja; Mercado
renda; 350
bolsa; 1.200; 2026-12-01
mes; 2026-10; 1.500,00
mes; 2026-12; 1.500,00
apaga; 2026-12-01; 10,00`;
test('mostra o que cada linha vai fazer, guarda tudo de uma vez e desfaz tudo',async()=>{const p=await abre(DEZ),antes=await A.guardado(p,'pat-dados');await cola(p,RESP);
  ok.deepEqual(await linhas(p),[[true,'Padaria Central','R$ 52,30 em 28/12/2026, Comer fora, Nubank',''],[false,'Padaria','R$ 52,30 em 03/12/2026, Comer fora, Nubank','Já está no extrato, como Padaria Central'],[false,'Café','R$ 18,00 em 15/12/2026, Comer fora','O extrato desse dia já está no app e não traz isso'],[false,'Aplicação no CDB','R$ 900,00 em 26/12/2026, Não é gasto','Não é gasto, então não entra na conta'],[false,'Bar','R$ 10,00 em 02/01/2027, Comer fora','Esse dia ainda não chegou'],[false,'Semanada','entrou R$ 300,00 em 22/12/2026','Já conta na sua renda'],[true,'Presente da avó','entrou R$ 200,00 em 24/12/2026',''],[true,'Total de R$ 23.500,00','em 29/12/2026',''],[true,'Loja Numero Um vira Presente da Ana','R$ 89,90 em 10/12/2026, Compras',''],[false,'Nada','R$ 1,00 em 10/12/2026','Não achei essa compra no app'],[true,'MP LOJADOZE vira Loja do Zé','2 compras, Mercado',''],[false,'Não existe','Loja, Mercado','Não achei esse lugar nos seus extratos'],[true,'Renda de R$ 350,00 por semana','a partir de 29/12/2026, antes R$ 300,00',''],[true,'Bolsa de R$ 1.200,00 por mês','a partir de 01/12/2026',''],[true,'Saíram R$ 1.500,00 em outubro de 2026','o total do mês, sem extrato',''],[false,'Saíram R$ 1.500,00 em dezembro de 2026','o total do mês, sem extrato','Esse mês já tem extrato, e vale o que está nele'],[false,'Apagar R$ 10,00 em 01/12/2026','','Não achei isso no que você anotou']]);
  // nada foi gravado até aqui
  ok.deepEqual(await A.guardado(p,'pat-dados'),antes);await guarda(p);ok.equal(await A.aviso(p),'8 mudanças guardadas');
  const d=await A.guardado(p,'pat-dados'),a=d.ajustes;ok.deepEqual(a.anota,[[1,'2026-12-28',-52.3,'Padaria Central','comer','nubank'],[2,'2026-12-24',200,'Presente da avó','','']]);ok.deepEqual(a.cat,{'#nubank.2026-12-10.-8990.0':'compras','mp lojadoze':'mercado'});ok.deepEqual(a.nota,{'#nubank.2026-12-10.-8990.0':'Presente da Ana','mp lojadoze':'Loja do Zé'});
  ok.deepEqual([a.semana,a.antes,a.bolsa],[350,[{ate:'2026-12-28',valor:300}],{valor:1200,desde:'2026-12-01'}]);ok.equal(Object.values(d.registros).find(r=>r.data==='2026-12-29').total,23500);ok.equal(d.extrato['2026-10'].sai,1500);
  // enquanto o aviso está na tela, a pessoa muda outra coisa. Desfazer não mexe nela
  await p.evaluate(()=>T.testa('salvaCfg')({cat:{...T.cfg.cat,outra:'lazer'},cen:{k:'mercado'}}));await A.quieto(p);await desfaz(p);const v=await A.guardado(p,'pat-dados'),x=v.ajustes;
  ok.deepEqual([v.registros,v.extrato],[antes.registros,antes.extrato]);ok.deepEqual([x.semana,x.antes,x.bolsa,x.anota,x.cat,x.nota,x.cen],[300,null,null,[],{outra:'lazer'},{},{k:'mercado'}]);await fecha(p)});

test('tocar em uma linha tira ela, e o que já foi anotado não entra duas vezes',async()=>{const p=await abre(),t='PATRIMONIO\ngasto; hoje; 20; Café; Comer fora\ngasto; hoje; 20; Café; Comer fora\ngasto; hoje; 35; Livro; Educação';await cola(p,t);ok.deepEqual((await linhas(p)).map(l=>l[0]),[true,true,true],'dois cafés iguais na mesma resposta são dois');
  await p.evaluate(()=>document.querySelectorAll('#leC>.leL')[2].click());ok.deepEqual((await linhas(p)).map(l=>l[0]),[true,true,false]);await guarda(p);ok.equal(await gastos(p),40);
  await cola(p,t);ok.deepEqual((await linhas(p)).map(l=>[l[0],l[3]]),[[false,'Já anotado. Toque se for outro'],[false,'Já anotado. Toque se for outro'],[true,'']]);await guarda(p);ok.equal(await gastos(p),75);
  await cola(p,t);ok.equal(await botao(p),null,'sem nada novo não há botão de guardar');await p.evaluate(()=>document.querySelectorAll('#leC>.leL')[0].click());ok.equal(await botao(p),'Guardar');await guarda(p);ok.equal(await gastos(p),95);
  // apaga tira um só, e o número dela não volta a ser usado
  await cola(p,'PATRIMONIO\napaga; hoje; 20');ok.deepEqual((await linhas(p))[0].slice(0,2),[true,'Apagar Café']);await guarda(p);ok.equal(await gastos(p),75);await desfaz(p);ok.equal(await gastos(p),95);await fecha(p)});

const NOV=mes('nubank','2026-11',todos(-30,C+'MERCADO DA ESQUINA'));
test('o que foi anotado vale até chegar o extrato daquele dia',async()=>{let p=await abre(NOV,{semana:0});const est=()=>p.evaluate(()=>{const t=T.testa('mesDe')('2026-12');return Math.round(t.s*100)/100});ok.equal(await est(),30*29,'sem extrato, o mês é estimado pela média');
  // o anotado toma o lugar de uma parte da estimativa, e só passa dela quando é maior
  await cola(p,'PATRIMONIO\ngasto; 2026-12-09; 50,00; Compras da semana; Mercado\ngasto; 2026-12-11; 45,90; Presente da Ana; Compras\ngasto; 2026-12-12; 80,00; Conserto; Casa\ngasto; 2026-12-26; 77,00; Ceia; Comer fora');await guarda(p);ok.equal(await est(),870);
  await cola(p,'PATRIMONIO\ngasto; 2026-12-20; 2.500,00; Geladeira; Casa');await guarda(p);ok.equal(await est(),cent(2500+252.9));await desfaz(p);ok.equal(await est(),870);
  // chega o extrato até o dia 20. As duas compras que estão nele somem da anotação e deixam o nome e a categoria. A que ele não traz deixa de contar. A do dia 26 continua
  const csv=Buffer.from('Data,Valor,Identificador,Descrição\n01/12/2026,-5.00,z,Compra no débito - XYZ QWERTY\n10/12/2026,-50.00,a,Compra no débito - SUPERMERCADO EXEMPLO\n11/12/2026,-45.90,b,Compra no débito - LOJA NUMERO UM\n20/12/2026,-6.00,c,Compra no débito - XYZ QWERTY\n');
  await A.envia(p,[['NU_123456789_01DEZ2026_20DEZ2026.csv',csv]]);await A.guardaExt(p,'nubank');await A.quieto(p);
  ok.deepEqual(await p.evaluate(()=>T.MV.filter(m=>m.gasto&&m.n>=T.num('2026-12-01')).map(m=>[T.iso(m.n),m.v,T.testa('tituloM')(m),m.cat,!!m.an])),[['2026-12-01',-5,'Xyz Qwerty','outros',false],['2026-12-10',-50,'Compras da semana','mercado',false],['2026-12-11',-45.9,'Presente da Ana','compras',false],['2026-12-20',-6,'Xyz Qwerty','outros',false],['2026-12-26',-77,'Ceia','comer',true]]);
  await p.evaluate(()=>T.testa('verIa')());ok.deepEqual((await p.evaluate(()=>[...document.querySelectorAll('#dMen .linhas small')].map(e=>e.textContent))).map(t=>limpo(t).replace(/^.*?, /,'').replace(/^\d\d em [\d/]+, /,'')),['conta até chegar o extrato','o extrato do dia não trouxe','já está no extrato','já está no extrato']);await p.evaluate(()=>document.querySelector('#dMen').close());
  await A.recarrega(p);ok.equal(await gastos(p),cent(900+5+50+45.9+6+77));await fecha(p);
  // o extrato de um banco não diz nada sobre outro que nunca veio. Sem o banco, ele vale para tudo
  p=await abre({...NOV,...mes('nubank','2026-12',[[2,-5,PAD]],'2026-12-28')});await cola(p,'PATRIMONIO\ngasto; 2026-12-10; 90,00; Pizza; Comer fora; Inter\ngasto; 2026-12-10; 91,00; Pizza; Comer fora\ngasto; 2026-12-10; 92,00; Pizza; Comer fora; Inter cartão');ok.deepEqual((await linhas(p)).map(l=>l[0]),[true,false,false]);await fecha(p);
  // no mês que a pessoa digitou, o total já inclui tudo
  p=await abre({'2026-12':{mes:'2026-12',fonte:'mao',ate:'2026-12-29',sai:1500}});await cola(p,'PATRIMONIO\ngasto; 2026-12-10; 90,00; Pizza; Comer fora');ok.equal((await linhas(p))[0][3],'Já está no total que você digitou em dezembro');await fecha(p)});

test('uma anotação pode ser mudada, apagada e desfeita, e vai junto no backup',async()=>{const p=await abre();await cola(p,'PATRIMONIO\ngasto; 2026-12-28; 52,30; Coisa; Compras; Nubank cartão');await guarda(p);const abreA=()=>p.evaluate(()=>T.testa('abreEsc')([T.MV.find(m=>m.an)])), nota=()=>p.evaluate(()=>{const m=T.MV.find(m=>m.an);return m?[T.testa('tituloM')(m),m.cat]:null});
  await abreA();ok.equal(await p.evaluate(()=>document.getElementById('bTira').hidden),false);await toca(p,'^Lazer','#esG');await p.evaluate(()=>document.querySelector('dialog[open]')?.close());await A.quieto(p);ok.deepEqual(await nota(),['Coisa','lazer']);
  await abreA();await p.evaluate(()=>document.getElementById('bTira').click());await A.quieto(p);ok.equal(await nota(),null);ok.deepEqual(await p.evaluate(()=>[T.cfg.anota,T.cfg.cat]),[[],{}]);await desfaz(p);ok.deepEqual(await nota(),['Coisa','lazer']);
  const b=await p.evaluate(()=>claude.backup());await fecha(p);const q=await A.abre(br,s,{});await q.evaluate(async b=>{await claude.restaura(JSON.parse(typeof b==='string'?b:JSON.stringify(b)))},b);await A.recarrega(q);ok.deepEqual(await q.evaluate(()=>[T.cfg.anota,T.cfg.cat]),[[[1,'2026-12-28',-52.3,'Coisa','compras','nubank-cartao']],{'#a1':'lazer'}]);
  // em compra do extrato o botão não aparece
  await fecha(q);const r=await abre(DEZ);await r.evaluate(()=>T.testa('abreEsc')([T.MV.find(m=>m.gasto)]));ok.equal(await r.evaluate(()=>document.getElementById('bTira').hidden),true);await fecha(r)});

const IA='#ia=gasto;2026-12-28;52,30;Padaria+Central;Comer+fora%0Aentrou;2026-12-24;200;Avó', vaiLink=async(p,h)=>{await p.goto('about:blank');await p.goto(s.url+h);await A.pronto(p)};
test('o link abre a conferência, não grava nada sozinho e sai do endereço',async()=>{let p=await abre();const antes=await A.guardado(p,'pat-dados');await vaiLink(p,IA);await A.espera(p,()=>document.getElementById('dLei').open);ok.equal(await p.evaluate(()=>location.hash),'');ok.deepEqual((await linhas(p)).map(l=>l.slice(0,2)),[[true,'Padaria Central'],[true,'Avó']]);ok.deepEqual(await A.guardado(p,'pat-dados'),antes);
  await p.evaluate(()=>document.getElementById('dLei').close());await A.recarrega(p);ok.equal(await p.evaluate(()=>document.getElementById('dLei').open),false,'recarregar não abre de novo');
  // com o app já aberto
  await p.evaluate(h=>{location.hash=h},IA);await A.espera(p,()=>document.getElementById('dLei').open);await guarda(p);ok.equal(await gastos(p),52.3);
  // link que não traz mudança
  for(const h of['#ia=','#ia=%','#ia=%E0%A4%A','#ia=<script>alert(1)</script>','#ia=javascript:alert(1)','#ia={"app":"patrimonio","dados":{}}','#ia=PAT1.abc']){await p.evaluate(()=>{document.getElementById('aviso').hidden=true});await p.evaluate(h=>{location.hash=h},h);await A.espera(p,()=>!document.getElementById('aviso').hidden);ok.equal(await A.aviso(p),'Esse link não traz nenhuma mudança que eu entenda.',h);ok.equal(await p.evaluate(()=>document.querySelector('dialog[open]')),null);ok.equal(await p.evaluate(()=>location.hash),'')}
  ok.equal(await gastos(p),52.3);await fecha(p);
  // no navegador que não tem os dados, como no iPhone, o texto vai para a área de transferência e serve no app
  p=await A.abre(br,s,{contexto:{permissions:['clipboard-read','clipboard-write']}});await vaiLink(p,IA);await A.espera(p,()=>document.getElementById('dMen').open);ok.match(await p.evaluate(()=>document.getElementById('dMen').textContent),/Seus dados não estão neste navegador/);await toca(p,'^Copiar');await A.ate(p,async()=>/PATRIMONIO/.test(await navigator.clipboard.readText()));ok.deepEqual((await le(p,await p.evaluate(()=>navigator.clipboard.readText()))).P.map(x=>[x.q,x.v]),[['gasto',52.3],['entrou',200]]);
  await vaiLink(p,IA);await A.espera(p,()=>document.getElementById('dMen').open);await toca(p,'^Usar aqui');await A.espera(p,()=>document.getElementById('dLei').open);await guarda(p);ok.equal(await gastos(p),52.3);await fecha(p);
  // dentro da página de outro site, nada acontece
  p=await abre();await p.evaluate(u=>{const f=document.createElement('iframe');f.src=u;document.body.append(f)},s.url+IA);const f=await(await p.waitForSelector('iframe')).contentFrame();await f.waitForFunction(()=>window.T?.cfg&&!location.hash,null,{timeout:8e3}).catch(()=>{});await p.waitForTimeout(300);ok.equal(await f.evaluate(()=>!!document.querySelector('dialog[open]')).catch(()=>false),false);await p.context().close()});

test('com senha, o link espera o app abrir',async()=>{const p=await abre();await p.evaluate(()=>claude.senha.cria('uma senha boa'));await p.goto('about:blank');await p.goto(s.url+IA);await p.waitForSelector('#trava');ok.equal(await p.evaluate(()=>!!window.T),false);await p.fill('#tvS','uma senha boa');await p.click('#tvO');await A.espera(p,()=>document.getElementById('dLei')?.open,null,15e3);ok.equal((await linhas(p)).length,2);ok.equal(await p.evaluate(()=>location.hash),'');await fecha(p)});

test('o link que abre em outra janela não apaga nada da que já estava aberta',async()=>{const p=await abre(),q=await p.context().newPage();await q.goto(s.url+IA);await A.espera(q,()=>document.getElementById('dLei')?.open);await guarda(q);await A.espera(p,()=>window.T?.cfg?.anota?.length===2);ok.equal(await gastos(p),52.3);
  await p.evaluate(()=>T.testa('salvaCfg')({semana:320}));await A.espera(q,()=>window.T?.cfg?.semana===320);ok.equal(await gastos(q),52.3);await fecha(p)});

test('a janela de colar explica o erro e não troca o backup de lugar',async()=>{const p=await abre(),abreJ=async()=>{await p.evaluate(()=>{for(const d of document.querySelectorAll('dialog[open]'))d.close();T.testa('menuIa')()});await toca(p,'^Colar a resposta')},poe=async t=>{await p.fill('#tCola',t);await p.evaluate(()=>document.querySelector('#dCola form').requestSubmit());await p.waitForTimeout(120);return p.evaluate(()=>{const e=document.querySelector('#dCola .erro');return document.getElementById('dCola').open&&!e.hidden?e.textContent:null})};
  await abreJ();ok.match(await poe('oi, tudo bem?'),/^Não achei nenhuma mudança/);ok.match(await poe('{"app":"patrimonio"}'),/^Esse texto é um backup/);ok.match(await poe('PAT1.abc'),/^Esse texto é um backup/);ok.match(await poe(await p.evaluate(()=>T.testa('instrIa')())),/^Essas são as instruções/);ok.equal(await poe('PATRIMONIO\ngasto; hoje; 5; Café'),null);ok.equal((await linhas(p)).length,1);
  // na janela do backup, a resposta da IA também é entendida, e um texto qualquer não apaga nada
  await p.evaluate(()=>{document.getElementById('dLei').close();T.testa('colaBackup')()});ok.equal(await p.evaluate(()=>document.getElementById('colT').textContent),'Colar backup');ok.match(await poe('oi'),/^Esse texto não é um backup/);ok.equal(await poe('PATRIMONIO\ngasto; hoje; 5; Café'),null);ok.equal((await linhas(p)).length,1);await fecha(p)});

test('as instruções não levam nenhum dado da pessoa, e o próprio app entende o exemplo delas',async()=>{const p=await abre(DEZ,{nome:'Joaquim Teste da Silva',bolsa:{valor:777,desde:'2026-03-06'},repasse:['Ana Ficticia']}),t=await p.evaluate(()=>T.testa('instrIa')());ok.doesNotMatch(t,/Joaquim|Silva|\bAna\b|777|\b300\b|LOJA|23\.4|undefined|null|\[object/);ok.ok(t.length<3500,`${t.length} letras`);
  const bloco=t.slice(t.lastIndexOf('```\nPATRIMONIO')).split('```')[1],link=/\((http[^)]+)\)/.exec(t)[1],um=(await le(p,bloco)).P,dois=(await le(p,link)).P;ok.equal(um.length,2);ok.deepEqual(um,dois);ok.ok(link.startsWith(s.url+'#ia='));
  for(const n of await p.evaluate(()=>Object.entries(T.testa('CATS')).filter(([k])=>k!=='outros').map(([k,[n]])=>[k,n])))ok.equal(await p.evaluate(n=>T.testa('catIa')(n),n[1]),n[0]);
  // só os nomes dos lugares, sem dia, valor nem pessoa
  await fecha(p);const q=await abre(mes('nubank','2026-12',[[3,-12.34,C+'XYZ QWERTY'],[4,-56.78,C+'ZORBLAT LTDA'],[5,-9,C+'UBER *TRIP'],[6,-70,'Transferência enviada pelo Pix - Maria Exemplo Souza']],'2026-12-28')),L=await q.evaluate(()=>T.testa('lugaresIa')()),z=await q.evaluate(()=>T.testa('pedeLugar')(T.testa('lugaresIa')()));ok.deepEqual(L.sort(),['Xyz Qwerty','Zorblat']);ok.doesNotMatch(z,/12,34|56,78|Maria/);
  await cola(q,'PATRIMONIO\nlugar; Xyz Qwerty; Bar do Zé; Comer fora\nlugar; Zorblat; ; Lazer');await guarda(q);ok.deepEqual(await q.evaluate(()=>T.MV.map(m=>[T.testa('tituloM')(m),m.cat])),[['Bar do Zé','comer'],['Zorblat','lazer'],['Uber','transporte'],['Maria Exemplo Souza','pessoas']]);ok.deepEqual(await q.evaluate(()=>T.testa('lugaresIa')()),[]);await fecha(q)});

const EXT=`PATRIMONIO
extrato; Nubank; conta; 2026-12-02; 2026-12-12; 1.000,00; 794,10
2026-12-02; -50,00; Compra no débito - PADARIA CENTRAL; Comer fora
2026-12-05; -25,90; Compra no débito - UBER *TRIP; Transporte
2026-12-10; -200,00; Transferência enviada pelo Pix - Fulano de Tal; Pix para pessoas
2026-12-12; 100,00; Transferência recebida pelo Pix - Ciclano Silva;
2026-12-12; -30,00; Compra no débito - LIVRARIA TESTE;`, BANCO=Buffer.from('Data,Valor,Identificador,Descrição\n02/12/2026,-50.00,a,Compra no débito - PADARIA CENTRAL\n05/12/2026,-25.90,b,Compra no débito - UBER *TRIP\n10/12/2026,-200.00,c,Transferência enviada pelo Pix - Fulano de Tal\n12/12/2026,100.00,d,Transferência recebida pelo Pix - Ciclano Silva\n12/12/2026,-30.00,e,Compra no débito - LIVRARIA TESTE\n');
test('o print do banco lido pela IA vira extrato, e o arquivo do banco sempre vale mais',async()=>{const st=p=>p.evaluate(()=>document.querySelector('#leC .leS').textContent.replace(/\u00a0/g,' ')),banco=async p=>{await A.envia(p,[['NU_123456789_01DEZ2026_15DEZ2026.csv',BANCO]]);await A.guardaExt(p,'nubank');await A.quieto(p)},ia=p=>p.evaluate(()=>T.XD.map(d=>d.ia||null));
  let p=await abre();await cola(p,EXT);await p.waitForSelector('#leC .ladoL');ok.equal(await st(p),'Confere com o saldo');ok.equal(await p.evaluate(()=>document.querySelectorAll('#leC .ladoL>*').length),5);await guarda(p);ok.equal(await gastos(p),305.9);ok.deepEqual(await ia(p),[[[2,12]]]);
  await banco(p);ok.equal(await gastos(p),305.9);ok.deepEqual(await ia(p),[null]);await cola(p,EXT);await guarda(p);ok.equal(await gastos(p),305.9,'o print depois do arquivo não soma nada');await fecha(p);
  // valor lido errado. O saldo denuncia, e o arquivo do banco corrige
  const RUIM=EXT.replace('-25,90','-29,50').replace('-30,00; Compra','-38,00; Compra');p=await abre();await cola(p,RUIM);await p.waitForSelector('#leC .ladoL');ok.equal(await st(p),'R$ 11,60 de diferença para o saldo. Peça para a IA conferir.');await guarda(p);ok.equal(await gastos(p),317.5);await banco(p);ok.equal(await gastos(p),305.9);await cola(p,RUIM);await guarda(p);ok.equal(await gastos(p),305.9);await fecha(p);
  // a resposta com extrato e mudanças mostra uma tela depois da outra
  p=await abre();await cola(p,EXT+'\ngasto; hoje; 10; Café; Comer fora');await guarda(p);await A.espera(p,()=>document.getElementById('leT').textContent==='Confira antes de guardar');await guarda(p);ok.equal(await gastos(p),315.9);
  // e o original fica guardado para ser lido de novo em uma versão nova
  ok.deepEqual(await p.evaluate(async()=>(await claude.arquivos.lista()).map(a=>a.nome)),['Lido pela IA.txt']);await fecha(p);
  // cartão: compra negativa, e o total da fatura confere
  p=await abre();await cola(p,'PATRIMONIO\nextrato; Itaú; cartão; ; ; ; 80,00\n05/12; -30,00; MERCADO DIA; mercado\n06/12; -50,00; POSTO SHELL; transporte');await p.waitForSelector('#leC .ladoL');ok.equal(await st(p),'Confere com o total da fatura');await guarda(p);ok.equal(await gastos(p),80);await fecha(p)});

test('um print pequeno lido errado não cria outra conta, e uma conta diferente continua separada',async()=>{const U=C+'UBER *TRIP',M=C+'MERCADO DIA',P=C+'PADARIA CENTRAL',CSV=A.csv([['2026-12-01',-5,C+'POSTO'],['2026-12-05',-25.9,U],['2026-12-07',-200,M],['2026-12-08',-12,P],['2026-12-15',-7,C+'POSTO']]);
  const PR=(...L)=>'PATRIMONIO\nextrato; Nubank; conta; 2026-12-02; 2026-12-12; ;\n'+L.map(l=>l.join('; ')).join('\n'),mov=p=>p.evaluate(()=>T.XD.map(d=>[d.conta+' '+d.mes,...d.mov.map(m=>m[1])])),print=async(p,t)=>{await cola(p,t);await guarda(p)},banco=async p=>{await A.envia(p,[['NU_123456789_01DEZ2026_15DEZ2026.csv',CSV]]);await A.guardaExt(p,'nubank');await A.quieto(p)},certo=['nubank 2026-12',-5,-25.9,-200,-12,-7];
  // todos os valores errados, ou todos os dias, com o arquivo do banco antes e depois
  for(const t of[PR(['2026-12-05','-29,50',U],['2026-12-07','-208,00',M]),PR(['2026-12-04','-25,90',U],['2026-12-06','-200,00',M],['2026-12-09','-12,00',P])])for(const antes of[true,false]){const p=await abre();if(antes)await banco(p);await print(p,t);if(!antes)await banco(p);ok.deepEqual(await mov(p),[certo],antes?'banco antes':'print antes');await fecha(p)}
  let p=await abre();await banco(p);await print(p,PR(['2026-12-05','-90,00',C+'LIVRARIA'],['2026-12-07','-45,00',C+'CINEMA'],['2026-12-08','-60,00','Pix enviado - Ana']));ok.deepEqual(await mov(p),[certo,['nubank-2 2026-12',-90,-45,-60]]);await fecha(p);
  // com duas contas no banco, vai para a que tem as compras parecidas, e não para a que só repete os nomes
  const DZ=mes('nubank','2026-12',[[1,-5,C+'POSTO'],[5,-25.9,U],[7,-200,M],[8,-12,P]],'2026-12-15');DZ['nubank.2026-12'].ok=[[1,15]];p=await abre({...DZ,...mes('nubank-2','2026-11',[[3,-11,U],[4,-12.5,M],[9,-13,P],[12,-14,C+'LIVRARIA']])});const D=await mov(p);ok.equal(D.length,2);await print(p,PR(['2026-12-05','-29,50',U],['2026-12-07','-208,00',M],['2026-12-08','-33,00',C+'LIVRARIA']));ok.deepEqual(await mov(p),D);await fecha(p)});

test('o que parece engano fica de fora, com o motivo',async()=>{const p=await abre({...DEZ,...mes('nubank-cartao','2026-12',[[3,-80,'POSTO SHELL']],'2026-12-20')});await cola(p,'PATRIMONIO\ngasto; 2026-12-27; 812,40; Fatura do cartão\ntotal; 2026-12-29; 2.350.000,00\ntotal; 2026-12-29; -500,00\ncorrige; 2026-12-24; 89,90; Presente da Ana; Compras\ngasto; 2025-12-01; 10,00; Café');
  ok.deepEqual((await linhas(p)).map(l=>[l[0],l[3]||l[1]]),[[false,'As compras do cartão já entram, então a fatura contaria em dobro'],[false,`Bem diferente dos R$ ${(await p.evaluate(()=>T.R.at(-1).total)).toLocaleString('pt-BR',{minimumFractionDigits:2})} de 28/12/2026. Toque se estiver certo`],[false,'Não achei essa compra no app'],[false,'Faz mais de um ano. Toque se o dia estiver certo'],[false,'Não entendi esta linha']]);ok.equal(await botao(p),null,'nada vai entrar, então não há o que guardar');await fecha(p)});

test('a fatura do cartão e o dinheiro que só troca de lugar não viram gasto',async()=>{const CARD=mes('nubank-cartao','2026-12',[[3,-80,'POSTO SHELL']],'2026-12-20'),tipo=(p,L)=>p.evaluate(L=>L.map(([t,v=-900,k=''])=>{const m=T.testa('daNota')([1,'2026-12-27',v,t,k,'']);return m.cat==='cartao'?'fatura':m.tp}),L);let p=await abre(CARD);
  for(const t of['Fatura do cartão','fatura cartão','Fatura Nubank','Pagamento da fatura','paguei a fatura','Cartão de crédito','Fatura do cartão Itaú de dezembro'])ok.deepEqual(await tipo(p,[[t],[t,-900,'casa']]),['fatura','fatura'],t);
  for(const t of['Fatura de luz','Fatura da Vivo','Cartão de aniversário','Recarga do cartão BOM','Padaria','Presente'])ok.deepEqual(await tipo(p,[[t]]),['gasto'],t);
  for(const t of['CDB do Inter','Investimento','Poupança','Passei para a minha outra conta'])ok.deepEqual(await tipo(p,[[t],[t,-900,'compras']]),['fora','gasto'],t+', e a categoria dita pela pessoa vale mais');ok.deepEqual(await tipo(p,[['Resgate do CDB',900],['Presente da avó',900],['Estorno da loja',900]]),['fora','renda','volta']);
  // na conferência ficam de fora com o motivo, e um toque põe de volta
  const TX='PATRIMONIO\ngasto; 2026-12-27; 812,40; Fatura Nubank; Casa e contas\ngasto; 2026-12-26; 900,00; CDB do Inter\nentrou; 2026-12-26; 700,00; Resgate do CDB\ngasto; 2026-12-26; 15,00; Caixinha do porteiro; Doações';await cola(p,TX);
  ok.deepEqual((await linhas(p)).map(l=>[l[0],l[3]]),[[false,'As compras do cartão já entram, então a fatura contaria em dobro'],[false,'Parece dinheiro que só trocou de lugar. Toque se for gasto'],[false,'Parece dinheiro que só trocou de lugar. Toque se for dinheiro novo'],[true,'']]);await guarda(p);ok.equal(await gastos(p),95);
  await cola(p,TX);await p.evaluate(()=>{for(const i of[1,2])document.querySelectorAll('#leC>.leL')[i].click()});await guarda(p);ok.equal(await gastos(p),995);ok.equal(await p.evaluate(()=>T.MV.filter(m=>m.an&&m.tp==='renda').reduce((a,m)=>a+m.v,0)),700);await fecha(p);
  // sem as compras do cartão no app, a fatura é o gasto que existe
  p=await abre();await cola(p,'PATRIMONIO\ngasto; 2026-12-27; 812,40; Fatura do cartão');ok.deepEqual((await linhas(p)).map(l=>[l[0],l[3]]),[[true,'']]);await guarda(p);ok.equal(await gastos(p),812.4);await fecha(p)});

test('a renda que muda não reescreve o que já passou',async()=>{const REG={registros:A.registros(26)},p=await A.abre(br,s,{ls:{'pat-dados':A.base({...REG,ajustes:{semana:300,bolsa:{valor:700,desde:'2026-01-06'},cdiVisto:'2026-12-28'}})}}),conta=()=>p.evaluate(()=>{let s=0,b=0;for(let n=T.num('2026-01-01');n<=T.hoje();n++){const d=T.testa('doDia')(n);s+=d.f;b+=d.b}return[s,b]}),poe=async(s,b,d)=>{await p.evaluate(()=>T.testa('abreMes')(null));await p.fill('#gSem',s);await p.fill('#gBol',b);if(d)await p.fill('#gDes',d);await p.evaluate(()=>document.getElementById('fMes').requestSubmit());await p.waitForTimeout(80)};
  const S=52*300,B=12*700;ok.deepEqual(await conta(),[S,B]);await poe('300','700');ok.equal(await p.evaluate(()=>document.getElementById('dMen').open),false,'sem mudança não há pergunta');ok.deepEqual(await conta(),[S,B]);
  await poe('450','1200');ok.match(limpo(await p.evaluate(()=>document.getElementById('dMen').textContent)),/Era R\$ 300,00 por semana e agora é R\$ 450,00\. A bolsa era R\$ 700,00 e agora é R\$ 1\.200,00\./);await toca(p,'^Mudou agora');await A.quieto(p);ok.deepEqual(await conta(),[S,B+500]);ok.deepEqual(await p.evaluate(()=>[T.cfg.semana,T.cfg.bolsa.valor,T.testa('semanaDe')(T.hoje()+7)]),[450,1200,450]);
  await desfaz(p);ok.deepEqual(await conta(),[S,B]);await poe('450','1200');await toca(p,'^Sempre foi');await A.quieto(p);ok.deepEqual(await conta(),[52*450,12*1200]);await desfaz(p);
  // a data nova da bolsa responde sozinha, e a que acabou não some do passado
  await poe('300','900','2026-07-06');ok.equal(await p.evaluate(()=>document.getElementById('dMen').open),false);ok.deepEqual(await conta(),[S,6*700+6*900]);await poe('300','');await toca(p,'^Mudou agora');await A.quieto(p);ok.deepEqual(await conta(),[S,6*700+6*900]);ok.equal(await p.evaluate(()=>T.testa('ritmo')()>0&&!T.cfg.bolsa.valor),true);
  // pela IA, com e sem a data
  await cola(p,'PATRIMONIO\nrenda; 400; 2026-12-01\nbolsa; 1.000');ok.deepEqual((await linhas(p)).map(l=>l[2]),['a partir de 01/12/2026, antes R$ 300,00','a partir de 01/12/2026']);await guarda(p);const seg=4;ok.deepEqual((await conta())[0],S+seg*100);await fecha(p)});
