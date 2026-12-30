// Apoio dos testes. Serve o app em um endereço local, para o relógio, finge o Banco Central e fabrica arquivos.
// Todo dado daqui é inventado. Nenhum teste usa a internet.
const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const {chromium}=require('playwright');
const RAIZ=path.join(__dirname,'..','patrimonio'), AGORA='2026-12-29T12:00:00-03:00';
const TIPO={'.js':'text/javascript','.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.png':'image/png','.woff2':'font/woff2'};

// ---------- o app guarda tudo dentro de um bloco. Os testes entram nele por uma janela que só este servidor abre
const NOMES='R X XD MV CT GX FL cfg an K POS doAparelho NEG MED MAN LT lida regV guardaPos somaNeg medios lotes misturaMes mudancas emMeses contaDe reune ensaia comMud bolsa semanaEm uteis util num iso hoje dmy taxas taxasBC mostra doDia salvaCfg calcula segs cresce contrato leB3 diaDa LE abreArquivos leArquivosB3 leUm montaK achaReg feriados cobre lista arq AQ VERSAO releitura remendo relida reve fichas leitura REC PL nArq nCop alem refaz igualM uneNeg'.split(' ').filter(n=>/^[\w$]+$/.test(n));
const JANELA=`\n;window.T=Object.defineProperties({},{${NOMES.map(n=>`${n}:{get(){try{return ${n}}catch{return undefined}}}`).join(',')},testa:{value:c=>eval(c)}});\n}`;
const comJanela=t=>{t=t.trimEnd();return t.slice(0,t.lastIndexOf('}'))+JANELA};

// troca é uma lista de [de, para] aplicada ao app.js, para fingir que saiu uma versão nova
const serve=(dir=RAIZ)=>new Promise(pronto=>{const s={dir,troca:[],pedidos:[]};
  const h=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');s.pedidos.push(u.pathname);let p=u.pathname.replace(/^\/patrimonio\//,'')||'index.html';const f=path.join(s.dir,p);
    if(!u.pathname.startsWith('/patrimonio/')||!f.startsWith(s.dir)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
    let b=fs.readFileSync(f);if(p==='app.js'){let t=b.toString();for(const[de,para]of s.troca){if(!t.includes(de))throw Error('a troca do teste não achou o trecho '+de.slice(0,60));t=t.replace(de,()=>para)}b=comJanela(t)}
    r.writeHead(200,{'content-type':TIPO[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)});
  h.listen(0,'127.0.0.1',()=>{s.url=`http://127.0.0.1:${h.address().port}/patrimonio/`;s.fecha=()=>new Promise(k=>{h.closeAllConnections?.();h.close(k)});pronto(s)})});

const navegador=()=>chromium.launch();
// abre o app com o que estiver em ls. bcb responde no lugar do Banco Central, que sem isso fica fora do ar
const abre=async(br,s,{ls={},relogio=AGORA,bcb,sw=false,contexto={},efeitos=false,espera=true,antes}={})=>{
  const c=await br.newContext({serviceWorkers:sw?'allow':'block',locale:'pt-BR',timezoneId:'America/Sao_Paulo',acceptDownloads:true,reducedMotion:efeitos?'no-preference':'reduce',...contexto});
  await c.route(/bcb\.gov\.br/,bcb||(r=>r.abort()));if(antes)await c.addInitScript(antes);const p=await c.newPage();p.erros=[];p.on('pageerror',e=>p.erros.push(e.message));if(relogio)await p.clock.setFixedTime(new Date(relogio));
  await p.goto(s.url+'manifest.webmanifest');await p.evaluate(l=>{for(const k in l)localStorage.setItem(k,typeof l[k]==='string'?l[k]:JSON.stringify(l[k]))},{...efeitos?{}:{'pat-efeitos':0},...ls});
  await p.goto(s.url);if(espera)await pronto(p);return p};
const pronto=p=>p.waitForFunction(()=>window.T?.cfg&&document.getElementById('tRot')?.textContent&&(T.R.length?T.R.length<2||T.an:true)||document.getElementById('trava'),null,{timeout:15e3});
const recarrega=async p=>{await p.reload();await pronto(p)};
const guardado=(p,k)=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),k);
const aviso=p=>p.evaluate(()=>{const a=document.getElementById('aviso');return a.hidden?'':a.firstElementChild.textContent});
const espera=(p,f,a,t=8e3)=>p.waitForFunction(f,a,{timeout:t});
// o waitForFunction não espera função que responde depois. Esta espera
const ate=async(p,f,a,t=8e3)=>{for(const fim=Date.now()+t;!await p.evaluate(f,a);await p.waitForTimeout(40))if(Date.now()>fim)throw Error('não aconteceu a tempo: '+String(f).slice(0,160))};
// até o app parar de gravar
const quieto=async p=>{for(let a,n=0;n<3;await p.waitForTimeout(60)){const b=await p.evaluate(()=>JSON.stringify([Object.entries(localStorage).sort(),!!window.T?.PL]));n=a===b?n+1:0;a=b}};

// abre arquivos como a pessoa faria, escolhe o banco se o app perguntar e guarda. L é [[nome, conteúdo, data do arquivo]]
const envia=(p,L)=>p.evaluate(L=>T.abreArquivos(L.map(([n,b,m])=>new File([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],n,m?{lastModified:m}:{}))),L.map(([n,b,m])=>[n,b.toString('base64'),m||0]));
const guardaExt=async(p,banco='itau')=>{const s=await p.$('#leC select');if(s)await s.selectOption(banco);await p.waitForSelector('#leG:not([hidden])');await p.evaluate(()=>document.getElementById('leG').onclick())};
const meses=p=>p.evaluate(()=>Object.fromEntries(T.XD.filter(d=>d.mov).map(d=>[d.id,d.mov.length]).sort((a,b)=>a[0]<b[0]?-1:1)));

// ---------- números inventados, sempre os mesmos para a mesma semente
const sorte=(a=1)=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const DIA=864e5, num=s=>Date.parse(s+'T00:00:00Z')/DIA, iso=n=>new Date(n*DIA).toISOString().slice(0,10), dmy=n=>iso(n).split('-').reverse().join('/'), cent=v=>Math.round(v*100)/100;

// ---------- arquivos
const zip=(arqs,{senha=false}={})=>{const L=[],C=[];let o=0;for(const[nome,t]of Object.entries(arqs)){const b=Buffer.isBuffer(t)?t:Buffer.from(t),z=zlib.deflateRawSync(b),n=Buffer.from(nome),crc=zlib.crc32?zlib.crc32(b):0,h=Buffer.alloc(30),c=Buffer.alloc(46),fl=senha?1:0;
    h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(fl,6);h.writeUInt16LE(8,8);h.writeUInt32LE(crc>>>0,14);h.writeUInt32LE(z.length,18);h.writeUInt32LE(b.length,22);h.writeUInt16LE(n.length,26);
    c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(fl,8);c.writeUInt16LE(8,10);c.writeUInt32LE(crc>>>0,16);c.writeUInt32LE(z.length,20);c.writeUInt32LE(b.length,24);c.writeUInt16LE(n.length,28);c.writeUInt32LE(o,42);
    L.push(h,n,z);C.push(c,n);o+=30+n.length+z.length}
  const d=Buffer.concat(C),e=Buffer.alloc(22),q=Object.keys(arqs).length;e.writeUInt32LE(0x06054b50,0);e.writeUInt16LE(q,8);e.writeUInt16LE(q,10);e.writeUInt32LE(d.length,12);e.writeUInt32LE(o,16);return Buffer.concat([...L,d,e])};
const X=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'), col=i=>i<26?String.fromCharCode(65+i):col(Math.floor(i/26)-1)+String.fromCharCode(65+i%26);
// abas é {nome: linhas}, e cada linha é uma lista de textos e números
const xlsx=abas=>{const S=[],ix=new Map,s=t=>{if(!ix.has(t)){ix.set(t,S.length);S.push(t)}return ix.get(t)},N=Object.keys(abas),A={};
  N.forEach((n,i)=>{A[`xl/worksheets/sheet${i+1}.xml`]=`<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${abas[n].map((l,j)=>`<row r="${j+1}">${l.map((v,k)=>v===''||v==null?'':typeof v==='number'?`<c r="${col(k)}${j+1}"><v>${v}</v></c>`:`<c r="${col(k)}${j+1}" t="s"><v>${s(v)}</v></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`});
  return zip({'[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>','xl/workbook.xml':`<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${N.map((n,i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':`<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${N.map((n,i)=>`<Relationship Id="rId${i+1}" Target="worksheets/sheet${i+1}.xml"/>`).join('')}</Relationships>`,...A,'xl/sharedStrings.xml':`<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${S.map(t=>`<si><t>${X(t)}</t></si>`).join('')}</sst>`})};
// planilha de Negociação da B3. Cada linha é [dia, código, quantidade com sinal, preço, corretora]
const negociacao=L=>xlsx({'Negociação':[['Data do Negócio','Tipo de Movimentação','Mercado','Prazo/Vencimento','Instituição','Código de Negociação','Quantidade','Preço','Valor'],...L.map(([d,k,q,p,i='CORRETORA INVENTADA S.A.'])=>[dmy(num(d)),q<0?'Venda':'Compra','Mercado à Vista','-',i,k,Math.abs(q),p,cent(Math.abs(q)*p)])]});
// planilha de Posição da B3. cdb é [nome, código, emissor, indexador, emissão, vencimento, quantidade, preço], acoes é [código, nome, quantidade, preço]
const posicao=({acoes=[],bdr=[],etf=[],fundo=[],cdb=[],tesouro=[]})=>{const I='BANCO INVENTADO S.A.',B=L=>[['Produto','Instituição','Conta','Código de Negociação','CNPJ da Empresa','Código ISIN','Tipo','Escriturador','Quantidade','Quantidade Disponível','Quantidade Indisponível','Motivo','Preço de Fechamento','Valor Atualizado'],...L.map(([k,n,q,p,t='ON',i=I])=>[`${k} - ${n}`,i,'1234567',k,'','',t,'',q,q,'-','-',p,cent(q*p)]),['','','','','','','','','','','','','',''],['','','','','','','','','','','','','Total',cent(L.reduce((a,l)=>a+cent(l[2]*l[3]),0))]],A={};
  if(acoes.length)A.Acoes=B(acoes);if(bdr.length)A.BDR=B(bdr);if(etf.length)A.ETF=B(etf);if(fundo.length)A['Fundo de Investimento']=B(fundo);
  if(cdb.length)A['Renda Fixa']=[['Produto','Instituição','Emissor','Código','Indexador','Tipo de regime','Data de Emissão','Vencimento','Quantidade','Quantidade Disponível','Quantidade Indisponível','Motivo','Contraparte','Preço Atualizado MTM','Valor Atualizado MTM','Preço Atualizado CURVA','Valor Atualizado CURVA'],...cdb.map(([n,k,e,x,em,ve,q,u,r='DEPOSITADO'])=>[`${n} - ${e}`,I,e,k,x,r,dmy(num(em)),dmy(num(ve)),q,q,'-','-','-','-','-',u,cent(q*u)]),['','','','','','','','','','','','','','','','Total',cent(cdb.reduce((a,l)=>a+cent(l[6]*l[7]),0))]];
  if(tesouro.length)A['Tesouro Direto']=[['Produto','Instituição','Código ISIN','Indexador','Vencimento','Quantidade','Quantidade Disponível','Quantidade Indisponível','Motivo','Valor Aplicado','Valor bruto','Valor líquido','Valor Atualizado'],...tesouro.map(([n,x,ve,q,ap,v])=>[n,I,'BRSTN',x,dmy(num(ve)),q,q,'-','-',ap,v,v,v]),['','','','','','','','','','','','Total',cent(tesouro.reduce((a,l)=>a+l[5],0))]];
  return xlsx(A)};
// movimento é [dia, valor, texto]
const csv=M=>Buffer.from('Data,Valor,Identificador,Descrição\n'+M.map(([d,v,t],i)=>`${dmy(num(d))},${v.toFixed(2)},${crypto.createHash('md5').update(d+v+t+i).digest('hex').replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-')},"${t}"`).join('\n')+'\n');
const ofx=(M,{banco='341',de,ate,saldo}={})=>Buffer.from(`OFXHEADER:100\nDATA:OFXSGML\nENCODING:UTF-8\n\n<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><CURDEF>BRL<BANKACCTFROM><BANKID>${banco}<ACCTID>12345<ACCTTYPE>CHECKING</BANKACCTFROM><BANKTRANLIST><DTSTART>${de.replace(/-/g,'')}<DTEND>${ate.replace(/-/g,'')}${M.map(([d,v,t],i)=>`<STMTTRN><TRNTYPE>${v<0?'DEBIT':'CREDIT'}<DTPOSTED>${d.replace(/-/g,'')}<TRNAMT>${v.toFixed(2)}<FITID>${i+1}<MEMO>${t}</STMTTRN>`).join('\n')}</BANKTRANLIST>${saldo==null?'':`<LEDGERBAL><BALAMT>${saldo.toFixed(2)}<DTASOF>${ate.replace(/-/g,'')}</LEDGERBAL>`}</STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`);
// PDF simples, com a senha antiga de 40 bits quando pedida. linhas é [x, y a partir do alto, texto], por página
const rc4=(k,d)=>{const S=[...Array(256).keys()];for(let i=0,j=0;i<256;i++){j=(j+S[i]+k[i%k.length])&255;[S[i],S[j]]=[S[j],S[i]]}const o=Buffer.alloc(d.length);for(let n=0,i=0,j=0;n<d.length;n++){i=(i+1)&255;j=(j+S[i])&255;[S[i],S[j]]=[S[j],S[i]];o[n]=d[n]^S[(S[i]+S[j])&255]}return o};
const pdf=(paginas,{senha}={})=>{const md=b=>crypto.createHash('md5').update(b).digest(),PAD=Buffer.from('28BF4E5E4E758A4164004E56FFFA01082E2E00B6D0683E802F0CA9FE6453697A','hex'),pad=s=>Buffer.concat([Buffer.from(s||'','latin1'),PAD]).subarray(0,32),ID=md('inventado');let k=null,O=null,U=null;
  if(senha){O=rc4(md(pad(senha)).subarray(0,5),pad(senha));const p=Buffer.alloc(4);p.writeInt32LE(-4);k=md(Buffer.concat([pad(senha),O,p,ID])).subarray(0,5);U=rc4(k,PAD)}
  const obj=[],cifra=(n,b)=>{if(!k)return b;const x=Buffer.concat([k,Buffer.from([n&255,n>>8&255,n>>16&255,0,0])]);return rc4(md(x).subarray(0,10),b)};
  obj[1]='<</Type/Catalog/Pages 2 0 R>>';obj[2]=`<</Type/Pages/Count ${paginas.length}/Kids[${paginas.map((_,i)=>`${4+i*2} 0 R`).join(' ')}]>>`;obj[3]='<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>';
  paginas.forEach((L,i)=>{obj[4+i*2]=`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${5+i*2} 0 R>>`;const c=cifra(5+i*2,Buffer.from(L.map(([x,y,t])=>`BT /F1 9 Tf ${x} ${842-y} Td (${t.replace(/([()\\])/g,'\\$1')}) Tj ET`).join('\n'),'latin1'));obj[5+i*2]=[c]});
  if(k)obj.push(`<</Filter/Standard/V 1/R 2/O<${O.toString('hex')}>/U<${U.toString('hex')}>/P -4>>`);
  const P=[Buffer.from('%PDF-1.4\n')],of=[];let n=P[0].length;const poe=b=>{b=Buffer.isBuffer(b)?b:Buffer.from(b,'latin1');P.push(b);n+=b.length};
  for(let i=1;i<obj.length;i++){of[i]=n;poe(`${i} 0 obj\n`);if(Array.isArray(obj[i])){poe(`<</Length ${obj[i][0].length}>>stream\n`);poe(obj[i][0]);poe('\nendstream')}else poe(obj[i]);poe('\nendobj\n')}
  const x=n;poe(`xref\n0 ${obj.length}\n0000000000 65535 f \n${of.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${obj.length}/Root 1 0 R/ID[<${ID.toString('hex')}><${ID.toString('hex')}>]${k?`/Encrypt ${obj.length-1} 0 R`:''}>>\nstartxref\n${x}\n%%EOF`);return Buffer.concat(P)};

// ---------- dados de quem usa o app há dois anos. Nomes, lojas e valores são inventados
const base=(x={})=>({registros:registros(6),extrato:{},b3:{},ajustes:{semana:300,cdiVisto:'2026-12-28'},...x});
const registros=(n,passo=14,fim='2026-12-28')=>Object.fromEntries(Array.from({length:n},(_,i)=>['r'+i,{data:iso(num(fim)-(n-1-i)*passo),total:cent(20000+i*640+(i*i*7)%310+i%3*41.37),aporte:0,dia:null,guardado:null}]));
const PESSOA='Joaquim Teste da Silva', LOJAS=['UBER *TRIP','IFOOD *RESTAURANTE','PADARIA DO BAIRRO','SUPERMERCADO EXEMPLO','DROGARIA MODELO','NETFLIX.COM','POSTO ALFA','CINEMARK','AMAZON BR','LIVRARIA TESTE','PET SHOP REX','SABESP','LOJA NUMERO UM','XYZ QWERTY'], AMIGOS=['Maria Exemplo Souza','Carlos Modelo Lima','Ana Ficticia Rocha'];
const extratos=(meses,{conta='nubank',semente=1,porMes=40,outra='itau',ate='2026-12-28'}={})=>{const S=sorte(semente),E={},fimT=num(ate),[A,B]=ate.split('-').map(Number);for(let i=meses-1;i>=0;i--){const m=new Date(Date.UTC(A,B-1-i,1)).toISOString().slice(0,7),i0=num(m+'-01'),z=Math.min(fimT,Date.UTC(+m.slice(0,4),+m.slice(5),0)/DIA),q=z-i0+1,mov=[];
    const poe=(d,v,t,...r)=>{if(d<=q)mov.push([d,cent(v),t,...r])};
    for(let k=0;k<porMes;k++){const r=S();poe(1+Math.floor(S()*q),-(8+S()*140),r<.75?`Compra no débito - ${LOJAS[Math.floor(S()*LOJAS.length)]}`:r<.9?`Transferência enviada pelo Pix - ${AMIGOS[Math.floor(S()*3)]}`:`Pagamento de boleto efetuado - CONDOMINIO EXEMPLO`)}
    for(let d=1;d<=q;d++)if((i0+d-1+4)%7===1)poe(d,300,`Transferência recebida pelo Pix - ${AMIGOS[0]}`);
    poe(6,700,'Transferência Recebida - FUNDACAO BOLSA EXEMPLO');poe(8,-(100+i*3),`Transferência enviada pelo Pix - ${PESSOA}`,outra);poe(9,-250,'Aplicação RDB');poe(12,-(500+i*11.5),'Pagamento de fatura');poe(15,-35.9,'Compra no débito - LOJA NUMERO UM');poe(18,35.9,'Estorno - Compra no débito - LOJA NUMERO UM');poe(20,-60,`Transferência enviada pelo Pix - ${AMIGOS[1]}`);poe(22,60,`Transferência recebida pelo Pix - ${AMIGOS[1]}`);
    mov.sort((a,b)=>a[0]-b[0]);E[conta+'.'+m]={mes:m,conta,fonte:'extrato',de:m+'-01',ate:iso(z),mov,em:1}}return E};
const outros=(meses,ate='2026-12-28')=>{const E={},S=sorte(77),[A,B]=ate.split('-').map(Number);for(let i=meses-1;i>=0;i--){const m=new Date(Date.UTC(A,B-1-i,1)).toISOString().slice(0,7),u=Math.min(num(ate),Date.UTC(+m.slice(0,4),+m.slice(5),0)/DIA),mov=[[8,100+i*3,`PIX TRANSF ${PESSOA}`,'nubank'],[10,-cent(20+S()*50),'COMPRA CARTAO MERCADO DA ESQUINA'],[17,-cent(30+S()*70),'PAG BOLETO ENERGIA EXEMPLO'],[25,cent(2+S()*3),'REND PAGO APLIC AUT MAIS']].filter(x=>num(m+'-01')+x[0]-1<=u);
    E['itau.'+m]={mes:m,conta:'itau',fonte:'extrato',de:m+'-01',ate:iso(u),mov,em:1};E['nubank-cartao.'+m]={mes:m,conta:'nubank-cartao',fonte:'extrato',de:m+'-01',ate:iso(u),mov:[[3,-cent(50+S()*90),'IFOOD *RESTAURANTE','','restaurantes'],[7,-cent(90+S()*300),'AMAZON BR - Parcela 2/3'],[12,500+i*11.5,'Pagamento recebido'],[14,-19.9,'SPOTIFY'],[21,-cent(15+S()*30),'IOF de LOJA NUMERO UM']].filter(x=>num(m+'-01')+x[0]-1<=u),em:1}}return E};

// carteira com um pouco de tudo no dia d. Os preços dos CDBs saem da conta do próprio app, para o dia fechar com as taxas
const PAPEIS=[['CDB','CDB00A','BANCO AZUL S.A.','DI','2025-09-15','2028-09-15',5,1.05],['CDB','CDB00B','BANCO VERDE S.A.','DI','2026-02-10','2029-02-12',10,1.1],['CDB','CDB00C','BANCO ROXO S.A.','DI','2025-11-20','2027-11-22',3,1.02],['LCI','LCI00D','BANCO CINZA S.A.','DI','2026-01-05','2027-07-05',4,.93],['CDB','CDB00E','BANCO AZUL S.A.','PRE','2025-10-01','2028-10-02',6,.142],['CDB','CDB00F','BANCO VERDE S.A.','IPCA','2025-08-04','2030-08-05',7,.075]];
const carteira=async(p,d,{k=1,papeis=PAPEIS}={})=>{const U=await p.evaluate(([L,d])=>L.map(([,,,x,em,,,t])=>{const a=T.num(em),b=T.num(d);return 1000*(x==='DI'?T.cresce(T.segs(a,b),t):(x==='PRE'?1:1+T.testa('ipcaDe')(a,b))*(1+t)**(T.uteis(a,b)/252))}),[papeis,d]);
  return posicao({acoes:[['ABCD3','EMPRESA INVENTADA',100*k,12.34],['EFGH4','OUTRA EMPRESA',50,31.2,'PN']],bdr:[['IJKL34','FIRMA DE FORA',30,45.6,'DRN']],etf:[['XPTO11','FUNDO INVENTADO',10*k,101.5,'ETF'],['WXYZ11','FUNDO DE FORA',8,220.1,'ETF INTERNACIONAL']],cdb:papeis.map(([n,c,e,x,em,ve,q],i)=>[n,c,e,x,em,ve,q,+U[i].toFixed(8),i===2?'REGISTRADO':'DEPOSITADO']),
    tesouro:[['Tesouro IPCA+ 2035','IPCA','2035-05-15',1.2*k,2500*k,2900.55*k],['Tesouro Prefixado 2029','PREFIXADO','2029-01-01',4,2700,3050.12],['Tesouro Selic 2029','SELIC','2029-03-01',.5,7000,8123.45],['Tesouro IPCA+ com Juros Semestrais 2032','IPCA','2032-08-15',1,3900,4100.2]]})};
const le=(p,b)=>p.evaluate(async b=>{const r=await T.leB3(Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer);return r.itens||r.neg},b.toString('base64'));
// tudo junto, como no aparelho de quem usa o app faz tempo
const rico=async p=>{const D=['2026-06-29','2026-09-28','2026-11-30','2026-12-21'],pos=[];for(let i=0;i<4;i++)pos.push({d:D[i],itens:await le(p,await carteira(p,D[i],{k:1+i*.5})),v:1});
  const reg=registros(60);reg.r20={...reg.r20,aporte:1500};reg.r41={...reg.r41,aporte:2500,dia:'2026-03-31'};reg.r50={...reg.r50,guardado:812.5};reg.r59.total=62000;reg.r58.total=61200;reg.r57.total=60100;
  const ext={...extratos(12),...outros(10),'2025-12':{mes:'2025-12',fonte:'mao',ate:'2025-12-31',sai:1890},'2025-11':{mes:'2025-11',ate:'2025-11-30',dias:[{d:3,e:300,s:120.5,p:0},{d:12,e:0,s:310.2,p:0},{d:24,e:300,s:99,p:50}]}};
  return{'pat-dados':{registros:reg,extrato:ext,b3:{},ajustes:{semana:300,bolsa:{valor:700,desde:'2025-03-06'},nome:PESSOA,repasse:['Ana Ficticia'],fora:{d:'2026-12-21',cripto:1200,outros:300,tx:102},plano:{'Bolsa Brasil':25,'Bolsa exterior':15,'CDI e Selic':35,IPCA:15,Prefixado:10},meta:1e5,cen:{k:'mercado',cdi:11,ipca:4},cat:{'xyz qwerty':'compras','loja numero um':'casa'},nota:{'loja numero um':'Coisas da casa'},cdiVisto:'2026-12-28',antes:[{ate:'2025-06-30',valor:250}],col:{}}},
    'pat-b3':pos,'pat-b3-neg':[['2025-08-11','ABCD3',100,10.1],['2025-10-06','EFGH4',50,28],['2026-02-02','ABCD3',50,11.3],['2026-05-04','ABCD3',-20,12],['2026-07-06','ABCD3',120,11.9],['2026-08-10','XPTO11',25,95]],'pat-custos':{CDB00A:{v:5000,d:'2025-09-15'},IJKL34:{q:30,p:40,d:'2025-07-01'},'Tesouro IPCA+ 2035':{d:'2025-06-02'}},'pat-salvo':Date.parse('2026-12-20T12:00:00Z'),'pat-mudou':Date.parse('2026-12-27T12:00:00Z'),'pat-inst':1,'pat-semsenha':1}};

// quem tem as contas fechando. O total de cada registro é o que sobrou mais um rendimento igual ao de k vezes o CDI de 14,65%. Compras por mês são [texto, mínimo, máximo, quantas]
const COMPRAS=[['PADARIA DO BAIRRO',6,28,12],['IFD*RESTAURANTE SABOR',25,70,6],['SUPERMERCADO EXEMPLO',30,160,6],['UBER *TRIP',8,32,8],['DROGASIL 1234',12,90,2],['CINEMARK',28,60,2],['AMAZON BR',25,220,2],['LIVRARIA TESTE',30,90,1]];
const pessoa=({de='2025-03-01',ate='2026-12-28',semente=5,semana=450,bolsa=1200,inicio=18500,cada=14,k=1}={})=>{const S=sorte(semente),E={},D=new Map,i0=num(de),z0=num(ate);
  for(let m=de.slice(0,7);m<=ate.slice(0,7);m=iso(num(m+'-28')+5).slice(0,7)){const a=num(m+'-01'),fim=Date.UTC(+m.slice(0,4),+m.slice(5),0)/DIA,z=Math.min(z0,fim),mov=[],poe=(d,v,t)=>{const n=a+d-1;if(n>=i0&&n<=z){mov.push([d,cent(v),t]);D.set(n,(D.get(n)||0)+cent(v))}};
    for(const[t,lo,hi,q]of COMPRAS)for(let i=0,n=Math.round(q*(.7+S()*.6));i<n;i++)poe(1+Math.floor(S()*(fim-a+1)),-(lo+S()*(hi-lo)),'COMPRA NO DEBITO - '+t);
    for(let n=a;n<=fim;n++)if((n+4)%7===1)poe(n-a+1,semana,`Transferência recebida pelo Pix - ${AMIGOS[0]}`);
    poe(6,bolsa,'Transferência Recebida - FUNDACAO BOLSA EXEMPLO');poe(5,-39.9,'COMPRA NO DEBITO - NETFLIX.COM');poe(10,-620,'Transferência enviada pelo Pix - IMOBILIARIA MODELO LTDA');poe(11,-(80+S()*60),'Pagamento de boleto efetuado - ENEL SP');if(m.endsWith('-07'))poe(9,-890,'COMPRA NO DEBITO - LATAM AIRLINES');if(m.endsWith('-11'))poe(27,-1499,'COMPRA NO DEBITO - KABUM');
    mov.sort((x,y)=>x[0]-y[0]);E['nubank.'+m]={mes:m,conta:'nubank',fonte:'extrato',de:iso(Math.max(a,i0)),ate:iso(z),mov,em:1}}
  const R={};let v=inicio,j=0;for(let n=i0;n<=z0;n++){v=v*1.1465**(k/365)+(D.get(n)||0);if((z0-n)%cada===0)R['r'+j++]={data:iso(n),total:cent(v),aporte:0,dia:null,guardado:null}}
  return{'pat-dados':base({registros:R,extrato:E,ajustes:{semana,bolsa:{valor:bolsa,desde:de.slice(0,8)+'06'},nome:PESSOA,cdiVisto:ate}}),'pat-inst':1,'pat-semsenha':1}};

// uma compra por dia, cada uma com o seu nome
const deCompras=(de,ate)=>Array.from({length:num(ate)-num(de)+1},(_,i)=>[iso(num(de)+i),cent(-(11+i*1.37)),`COMPRA NUMERO ${i+1}`]);
module.exports={pessoa,COMPRAS,deCompras,RAIZ,AGORA,PESSOA,LOJAS,AMIGOS,serve,navegador,abre,pronto,recarrega,guardado,aviso,espera,ate,quieto,envia,guardaExt,meses,sorte,num,iso,dmy,cent,zip,xlsx,negociacao,posicao,csv,ofx,pdf,base,registros,extratos,outros,carteira,le,rico};
