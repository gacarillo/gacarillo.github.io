// Um arquivo inventado de cada tipo que o app abre, para comparar versões e conferir a leitura
const A=require('./apoio.js'),br=v=>v.toFixed(2).replace('.',',').replace(/\B(?=(\d{3})+,)/g,'.'),l1=t=>Buffer.from(t,'latin1'),dm=d=>A.dmy(A.num(d));
// movimentos de novembro, com um pouco de cada tipo de texto
const MOV=[['2026-11-03',-45.9,'PIX ENVIADO MARIA EXEMPLO SOUZA'],['2026-11-04',-120,'PAGAMENTO DE BOLETO CONDOMINIO EXEMPLO'],['2026-11-05',1850.5,'PIX RECEBIDO FUNDACAO BOLSA EXEMPLO'],['2026-11-09',-32.45,'COMPRA CARTAO PADARIA DO BAIRRO'],['2026-11-09',-32.45,'COMPRA CARTAO PADARIA DO BAIRRO'],['2026-11-12',-1234.56,'TED ENVIADA CARLOS MODELO LIMA'],['2026-11-16',12.07,'RENDIMENTO POUPANCA'],['2026-11-20',-9.9,'TARIFA MANUTENCAO CONTA'],['2026-11-24',300,'DEPOSITO EM DINHEIRO'],['2026-11-27',-88.8,'COMPRA CARTAO DROGARIA MODELO']];
const INI=1000,FIM=A.cent(INI+MOV.reduce((a,m)=>a+m[1],0)),FAT=[['2026-10-28',59.9,'Livraria Teste - Parcela 2/3'],['2026-11-02',23.5,'Padaria Do Bairro'],['2026-11-07',149,'Posto Alfa'],['2026-11-11',-500,'Pagamento recebido'],['2026-11-15',19.9,'Spotify'],['2026-11-21',310.4,'Supermercado Exemplo']];
const saldos=()=>{let s=INI;return MOV.map(m=>s=A.cent(s+m[1]))}, linhas=(a,L,s=';')=>[...a,...L.map(l=>l.join(s))].join('\n')+'\n';
const tabela=[['Data','Histórico','Valor','Saldo'],...MOV.map(([d,v,t],i)=>[dm(d),t,v,saldos()[i]])];
// página de PDF com colunas de data, texto, valor e saldo
const pagina=(topo,L)=>[...topo.map((t,i)=>[40,40+i*18,t]),...L.flatMap((l,i)=>l.map((t,k)=>[[40,120,420,500][k],60+topo.length*18+i*16,t]))];
const arquivos=()=>{const S=saldos(),bd=linhas(['Banco Bradesco S.A.;;;;;','Extrato de: Ag: 1234 | Conta: 56789-0;;;;;','Período de 01/11/2026 a 30/11/2026;;;;;','Data;Histórico;Docto.;Crédito (R$);Débito (R$);Saldo (R$)',`31/10/2026;SALDO ANTERIOR;;;;${br(INI)}`],MOV.map(([d,v,t],i)=>[dm(d),t,1000+i,v>0?br(v):'',v<0?br(-v):'',br(S[i])]))+`Total;;;${br(2162.57)};${br(1564.06)};${br(FIM)}\n`;
  const ofx=A.ofx(MOV,{de:'2026-11-01',ate:'2026-11-30',saldo:FIM}).toString(), duas=ofx.replace('</STMTTRNRS>','</STMTTRNRS><STMTTRNRS><STMTRS><BANKACCTFROM><BANKID>341<ACCTID>99999<ACCTTYPE>SAVINGS</BANKACCTFROM><BANKTRANLIST><DTSTART>20261101<DTEND>20261130<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261110<TRNAMT>7.77<FITID>1<MEMO>REND POUPANCA</STMTTRN></BANKTRANLIST></STMTRS></STMTTRNRS>');
  const html=`<html><body><table><tr><td colspan="4">Extrato Caixa Economica Federal</td></tr>${tabela.map(l=>`<tr>${l.map(c=>`<td>${typeof c==='number'?br(c):c}</td>`).join('')}</tr>`).join('')}</table></body></html>`;
  const xml=`<?xml version="1.0"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Worksheet ss:Name="Extrato"><Table>${tabela.map(l=>`<Row>${l.map(c=>`<Cell><Data ss:Type="${typeof c==='number'?'Number':'String'}">${c}</Data></Cell>`).join('')}</Row>`).join('')}</Table></Worksheet></Workbook>`;
  const itau=pagina(['Itaú Unibanco S.A.','extrato conta corrente','período 01/11/2026 a 30/11/2026'],[['data','lançamentos','valor (R$)','saldo (R$)'],['31/10/2026','SALDO ANTERIOR','',br(INI)],...MOV.map(([d,v,t],i)=>[dm(d),t,br(v),br(S[i])])]);
  const fatura=pagina(['Banco Inter','Fatura do cartão de crédito','Vencimento 10/12/2026','Período de 24/10/2026 a 23/11/2026',`Total da fatura R$ ${br(FAT.reduce((a,f)=>a+(f[1]>0?f[1]:0),0))}`],[['Data','Descrição','Valor'],...FAT.filter(f=>f[1]>0).map(([d,v,t])=>[dm(d),t,'R$ '+br(v)])]);
  return{
    'NU_12345_01NOV2026_30NOV2026.csv':A.csv(MOV),
    'Nubank_2026-12-01.csv':Buffer.from(linhas(['date,title,amount'],FAT.map(([d,v,t])=>[d,t,v]),',')),
    'nubank-2026-12.csv':Buffer.from(linhas(['date,category,title,amount'],FAT.map(([d,v,t])=>[d,'compras',t,v]),',')),
    'extrato.ofx':Buffer.from(ofx),'extrato-saldo-errado.ofx':A.ofx(MOV,{de:'2026-11-01',ate:'2026-11-30',saldo:FIM+10}),
    'latin1.ofx':l1(ofx.replace('ENCODING:UTF-8','ENCODING:USASCII\nCHARSET:1252').replace('DEPOSITO EM DINHEIRO','DEPÓSITO EM DINHEIRO À VISTA').replace('<BANKID>341','<BANKID>0001')),
    'sem-sinal.ofx':Buffer.from(ofx.replace(/<TRNAMT>-/g,'<TRNAMT>').replace('<BANKID>341','<BANKID>104')),
    'cartao.ofx':Buffer.from(ofx.replace('<BANKACCTFROM><BANKID>341<ACCTID>12345<ACCTTYPE>CHECKING</BANKACCTFROM>','<CCACCTFROM><ACCTID>1234</CCACCTFROM>').replace(/STMTRS>/g,'CCSTMTRS>').replace('<OFX>','<OFX><SIGNONMSGSRSV1><SONRS><FI><ORG>Nu Pagamentos S.A.<FID>260</FI></SONRS></SIGNONMSGSRSV1>')),
    'duas-contas.ofx':Buffer.from(duas),
    'bradesco.csv':Buffer.from(bd),'bradesco-latin1.csv':l1(bd),'bradesco-utf16.csv':Buffer.concat([Buffer.from([255,254]),Buffer.from(bd,'utf16le')]),'bradesco-dobrado.csv':Buffer.from(l1(Buffer.from(bd).toString('latin1')).toString('latin1')),
    'tabulado.txt':Buffer.from(linhas(['Santander','Data\tHistórico\tValor\tSaldo'],MOV.map(([d,v,t],i)=>[dm(d),t,br(v),br(S[i])]),'\t')),
    'virgulas.csv':Buffer.from(linhas(['Data,Descrição,Valor'],MOV.map(([d,v,t])=>[dm(d),t,v.toFixed(2).replace('.',',')]),',')),
    'dc.csv':Buffer.from(linhas(['Banco do Brasil','Data;Histórico;Valor;D/C'],MOV.map(([d,v,t])=>[dm(d),t,br(Math.abs(v)),v<0?'D':'C']))),
    'cancelados.csv':Buffer.from(linhas(['Data;Descrição;Valor;Situação'],MOV.map(([d,v,t],i)=>[dm(d),t,br(v),i===5?'Cancelado':'Efetivado']))),
    'futuros.csv':Buffer.from(linhas(['Banco Inter','Data;Descrição;Valor'],MOV.map(([d,v,t])=>[dm(d),t,br(v)]))+'Lançamentos futuros\n30/12/2026;PAGAMENTO AGENDADO;-99,99\n'),
    'sem-cabecalho.csv':Buffer.from(linhas([],MOV.map(([d,v,t],i)=>[dm(d),t,br(v),br(S[i])]))),
    'sem-ano.csv':Buffer.from(linhas(['Data;Lançamento;Valor'],MOV.map(([d,v,t])=>[dm(d).slice(0,5),t,br(v)]))),
    'extrato.qif':Buffer.from('!Type:Bank\n'+MOV.map(([d,v,t])=>`D${dm(d)}\nT${v.toFixed(2)}\nP${t}\n^`).join('\n')+'\n'),
    'pagina.xls':Buffer.from(html),'excel2003.xls':Buffer.from(xml),'extrato.xlsx':A.xlsx({Extrato:[['Banco C6 S.A.'],['Período 01/11/2026 a 30/11/2026'],...tabela]}),'datas-em-numero.xlsx':A.xlsx({Extrato:[tabela[0],...MOV.map(([d,v,t],i)=>[A.num(d)+25569,t,v,S[i]])]}),
    'itau.pdf':A.pdf([itau]),'fatura.pdf':A.pdf([fatura]),'duas-paginas.pdf':A.pdf([itau.slice(0,30),[...itau.slice(0,3),...itau.slice(30)]]),
    'colunas-soltas.txt':Buffer.from(['Sicredi  extrato de 01/11/2026 a 30/11/2026','Data        Descricao                                   Valor        Saldo',...MOV.map(([d,v,t],i)=>`${dm(d)}  ${t.padEnd(42)}  ${br(v).padStart(10)}  ${br(S[i]).padStart(10)}`)].join('\n')),
    'dois.zip':A.zip({'conta.ofx':ofx,'fatura/cartao.csv':linhas(['date,title,amount'],FAT.map(([d,v,t])=>[d,t,v]),',')}),
    'colunas-estranhas.csv':Buffer.from(linhas(['Quando;O que;Quanto custou'],MOV.map(([d,v,t])=>['dia '+dm(d),t,'uns '+br(v)]))),
    'vazio.csv':Buffer.alloc(0),'foto.jpg':Buffer.from([0xff,0xd8,0xff,0xe0,0,16,74,70,73,70,0,1]),'qualquer.txt':Buffer.from('Oi, tudo bem? Este texto não é um extrato.')}};
module.exports={MOV,FAT,INI,FIM,arquivos};
