// O nome limpo e a categoria de cada lugar, do jeito que os bancos escrevem. Só há nomes públicos, genéricos ou inventados
const {test,before,after}=require('node:test'),ok=require('node:assert/strict'),A=require('./apoio.js');
let s,br,p;before(async()=>{s=await A.serve();br=await A.navegador();p=await A.abre(br,s,{ls:{'pat-dados':A.base()}})});after(async()=>{await br?.close();await s?.fecha()});
// devolve [categoria, nome que aparece, chave das respostas]
const ve=L=>p.evaluate(L=>L.map(T.testa('(t=>{const m={t,k:"",id:""},q=quemDe(t);return[catDe(m,q)[0],nomeDe(m,q),chaveQuem(q)]})')),L);
const confere=async(o,como=t=>t)=>{const D=Object.entries(o).flatMap(([c,t])=>t.split('|').map(x=>[c,x])),R=await ve(D.map(d=>como(d[1])));ok.deepEqual(R.map((r,i)=>[r[0],D[i][1]]).filter((r,i)=>r[0]!==D[i][0]),[])};

test('lugares conhecidos caem na categoria certa',()=>confere({
  comer:'IFD*BURGER DO ZE|99Food|ZE DELIVERY|TACO BELL PAULISTA|BOBS SHOPPING|GRAAL 67|PADARIA DO PARQUE|CHURROS DO PARQUE|REST E LANCH PAULISTA|ESPETINHO DO ZE|QUIOSQUE DA PRAIA|BAR DO CLUBE|SABOR MINEIRO|CASA DE BOLOS|KONI STORE|OFICINA DO PAO|CONFEITARIA COLOMBO',
  mercado:'DIA BRASIL SOCIEDADE|EXTRA HIPER 1234|SUPERM SAO JOSE|SUPERMERCADO PARQUE NOVO|VAREJAO DA VILA|AM PM MANIA|AMPM IPIRANGA|SWIFT CARNES|CASA DE CARNES BOI NOBRE|COOP COOPERATIVA DE CONSUMO|SHOPPER.COM.BR',
  transporte:'UBER *TRIP|DL*UBERRIDES|99 RIDE|AUTO POSTO IPIRANGA LTDA|IPIRANGA 123|REDE DE POSTOS|PST ALE|CENTRO AUTOMOTIVO|ESTETICA AUTOMOTIVA|MECANICA SILVA|MOVIDA LOCACAO|METRO SP|ESTACION SHOPPING|BORRACHARIA 24H',
  compras:'HAVAN|CASA DO CELULAR|C&A CENTER NORTE|H&M|LOJA DO ZE|PG *LOJADOZE|SHOPPING PARQUE|OLX PAGAMENTOS|CIA HERING|COLOMBO|PagSeguro Internet SA|FLORICULTURA PRIMAVERA',
  assinaturas:'HBOMAX|MICROSOFT*365|APPLE.COM/BILL|IFOOD CLUBE|MELI MAIS|LINKEDIN|ZOOM.US|REGISTRO.BR|CHATGPT SUBSCR|NETFLIX.COM|KINDLE UNLIMITED',
  saude:'DROGASMIL|DROGARIA IPIRANGA|FARM SAO JOAO|LAB FLEURY|OTICAS DINIZ|BLUEFIT|ESMALTERIA|LIMPEZA DE PELE E ESTETICA|BRADESCO SAUDE|POSTO DE SAUDE',
  casa:'CEMIG DISTRIBUICAO|LIGHT SERVICOS|SANEPAR|CHAVEIRO 24H|LAVANDERIA|C&C CASA E CONSTRUCAO|SEGURO RESIDENCIAL|CLARO MOVEL|RECARGA DE CELULAR|IPTU',
  educacao:'KUMON|SENAC|DUOLINGO ENGLISH TEST|AULA PARTICULAR|XEROX CAMPUS|ESCOLA DE ROBOTICA|ESTRATEGIA CONCURSOS',
  viagem:'AEROPORTO GRU|PASSAGEM AEREA|HOTEIS COM|123 MILHAS|AGENCIA DE VIAGENS|SEGURO VIAGEM|BOOKING COM',
  lazer:'STEAMGAMES.COM|MUSEU DO IPIRANGA|PARQUE AQUATICO|CLUBE PINHEIROS|SESC POMPEIA|FUTEBOL SOCIETY|INGRESSE',
  pets:'PETLAND|BANHO E TOSA|CASA DE RACAO',doacoes:'MEDICOS SEM FRONTEIRAS|APOIA.SE|GRAACC',musica:'ESCOLA DE MUSICA',
  tarifas:'SIMPLES NACIONAL|PREFEITURA MUNICIPAL|DARF|GRU SIMPLES'},t=>'Compra no débito - '+t));

test('palavra parecida não engana',()=>confere({comer:'PADARIA VALVERDE|PADARIA BOA VIAGEM|SHOW DO PASTEL',outros:'JOSE VALVERDE|PAGSEGURO *JOAO SILVA|PAG*JoaoDaSilva|FRIBURGO',compras:'MODAS NOVO HAMBURGO',mercado:'SUPERMERCADO METRO',educacao:'CURSO DE DESENHO|OFICINA DE REDACAO ESCOLA'},t=>'Compra no débito - '+t));

test('cada banco escreve de um jeito, e o nome sai limpo',async()=>{const D=[
  ['Transferência enviada pelo Pix - JOANA DA SILVA PRADO - •••.123.456-•• - BANCO INVENTADO (0999) Agência: 1 Conta: 2-3','pessoas','Joana da Silva Prado','joana silva prado'],
  ['Pix - Enviado - 10/12 18:05 JOANA PRADO','pessoas','Joana Prado','joana prado'],['Pix - Enviado 10/12 18:05 JOANA PRADO','pessoas','Joana Prado','joana prado'],['Pix - Recebido - 10/12 18:05 01234567890 JOANA PRADO','pessoas','Joana Prado','joana prado'],
  ['Compra com Cartão - 10/12 18:05 PADARIA CENTRAL','comer','Padaria Central','padaria central'],['Transferência enviada - 10/12 1234-5 12345-6 JOANA PRADO','pessoas','Joana Prado','joana prado'],
  ['PIX TRANSF JOANA P10/12','pessoas','Joana P','joana p'],['PIX QRS PADARIA CE10/12','comer','Padaria Ce','padaria ce'],['RSCCS PADARIA CENTRAL 10/12','comer','Padaria Central','padaria central'],['RSHOP-PADARIA CE-10/12','comer','Padaria Ce','padaria ce'],['TED 001.0001JOANA PRADO','pessoas','Joana Prado','joana prado'],
  ['TRANSFERENCIA PIX DES: JOANA PRADO 10/12','pessoas','Joana Prado','joana prado'],['PIX QR CODE DINAMICO DES: PADARIA CENTRAL 10/12','comer','Padaria Central','padaria central'],
  ['COMPRA CARTAO DEB MC 10/12 PADARIA CENTRAL','comer','Padaria Central','padaria central'],['PIX ENVIADO JOANA LUZ','pessoas','Joana Luz','joana luz'],
  ['Pix enviado: "Cp :12345678-JOANA PRADO"','pessoas','Joana Prado','joana prado'],['Compra no debito: "No estabelecimento PADARIA CENTRAL SAO PAULO BRA"','comer','Padaria Central Sao Paulo','padaria central sao paulo'],
  ['Compra no débito via NuPay - Padaria Central','comer','Padaria Central','padaria central'],['PAGSEGURO *PADARIA CENTRAL','comer','Padaria Central','padaria central'],['PAG*BarDoZe','comer','Bar Do Ze','bar ze'],['JOANA PRADO 01234567890','outros','Joana Prado','joana prado'],['LOJA CENTRAL PARC 03/10','compras','Loja Central','loja central'],
  ['Compra no débito - 123 MILHAS','viagem','123milhas','milhas'],['Compra no débito - PIZZARIA 1900','comer','Pizzaria 1900','pizzaria'],['Compra no débito - 24 HORAS LANCHES','comer','24 Horas Lanches','horas lanches']];
  const R=await ve(D.map(d=>d[0]));D.forEach(([t,...q],i)=>ok.deepEqual(R[i],q,t))});

test('sobrenome que é marca ou ramo continua sendo gente no Pix',async()=>{const N='CAIO LUZ|ANA PAULA CLARO|PEDRO RENNER|MARIA SALGADO|BIANCA SA|JORGE MORA|ROSA FLORES|CARLOS HIROTA|JULIA PIZZOLATTI|LUCAS HERING|MARCOS PARQUE|IVONETE MADEIRA'.split('|');
  ok.deepEqual((await ve(N.map(n=>'PIX ENVIADO '+n))).map(r=>r[0]),N.map(()=>'pessoas'));
  // com o CPF escondido ao lado, qualquer nome é de gente. Loja continua loja
  ok.deepEqual((await ve(['ZARA FARMA','TIM LEROY'].map(n=>`Transferência enviada pelo Pix - ${n} - •••.123.456-•• - BANCO INVENTADO`))).map(r=>r[0]),['pessoas','pessoas']);
  const L=await ve(['MARISA LOJAS S.A.','ANA MODAS','CLARO S.A.','PEDRO LANCHES','LEROY MERLIN'].map(n=>'PIX ENVIADO '+n));ok.deepEqual(L.map(r=>r[0]),['compras','compras','casa','comer','casa'])});

test('respostas dadas quando o nome vinha com o ruído do banco continuam valendo',async()=>{const m=(d,v,t)=>[d,v,t],x=(id,mov)=>({[id+'.2026-11']:{mes:'2026-11',conta:id,fonte:'extrato',de:'2026-11-01',ate:'2026-11-30',mov,em:1}});
  const E={...x('santander',[m(3,-20,'COMPRA CARTAO DEB MC 03/11 EMPRESA QUALQUER'),m(4,-30,'COMPRA CARTAO DEB MC 04/11 EMPRESA QUALQUER'),m(5,-30,'PIX ENVIADO EMPRESA QUALQUER')]),...x('bb',[m(3,-40,'Pix - Enviado - 03/11 10:00 JOANA PRADO'),m(4,-50,'Pix - Enviado - 04/11 10:00 PEDRO PRADO')])};
  const q=await A.abre(br,s,{ls:{'pat-dados':A.base({extrato:E,ajustes:{semana:300,cdiVisto:'2026-12-28',cat:{'mc empresa qualquer':'mercado'},nota:{'mc empresa qualquer':'Compra do mês'}}})}});const ver=()=>q.evaluate(()=>T.MV.map(m=>[m.v,m.cat,m.nota]).sort((a,b)=>b[0]-a[0]));
  // o Pix para o mesmo lugar nunca teve aquele ruído, então fica como estava
  ok.deepEqual(await ver(),[[-20,'mercado','Compra do mês'],[-30,'mercado','Compra do mês'],[-30,'outros',''],[-40,'pessoas',''],[-50,'pessoas','']]);
  // a resposta nova vale para o lugar, venha como vier, e no Banco do Brasil um Pix não responde pelos outros
  await q.evaluate(()=>{T.testa('abreEsc([MV.find(m=>m.v===-20)])');T.testa("diz2('casa')");T.testa('abreEsc([MV.find(m=>m.v===-40)])');T.testa("diz2('saude')")});ok.deepEqual((await ver()).map(r=>r[1]),['casa','casa','casa','saude','pessoas']);
  // apagar o nome que a pessoa deu apaga também o que tinha sido dado do jeito antigo
  await q.evaluate(()=>{T.testa('abreEsc([MV.find(m=>m.v===-20)])');document.getElementById('esO').value='';T.testa('nomeia()')});ok.deepEqual((await ver()).map(r=>r[2]),['','','','','']);ok.deepEqual(q.erros,[]);await q.context().close()});
