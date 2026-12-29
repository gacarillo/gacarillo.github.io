// Quem já usa o app recebe a versão nova pelo cache do navegador. Os dados dessa pessoa não podem mudar em nada
const {describe,test,before,after}=require('node:test'),ok=require('node:assert/strict'),fs=require('fs'),os=require('os'),path=require('path'),{execSync}=require('child_process'),A=require('./apoio.js');
// versões que já foram publicadas. Ao publicar uma nova, ponha o commit dela aqui
const PUBLICADAS=['b601aac'];
let br,tmp;before(async()=>{br=await A.navegador();tmp=fs.mkdtempSync(path.join(os.tmpdir(),'pat-'))});after(async()=>{await br?.close();if(tmp)fs.rmSync(tmp,{recursive:true,force:true})});
const pasta=c=>{const d=path.join(tmp,c);if(!fs.existsSync(d)){fs.mkdirSync(d);execSync(`git -C "${path.join(__dirname,'..')}" archive ${c} patrimonio | tar -x -C "${d}"`,{stdio:['ignore','ignore','ignore']})}return path.join(d,'patrimonio')};
// em é a hora em que o mês mudou, e ok os dias que os arquivos trouxeram inteiros, que a versão antiga não marcava
const dados=p=>p.evaluate(()=>JSON.stringify({R:T.R,X:T.XD.map(({em,ok,...d})=>d),pos:T.doAparelho,neg:T.NEG,cfg:T.cfg,custos:localStorage.getItem('pat-custos')}));
const entra=async(p,x)=>{if(!x)return A.pronto(p);await p.waitForSelector('#trava');await p.fill('#tvS',x);await p.click('#tvO');await p.waitForFunction(()=>window.T?.R?.length)};
const MOV=[['2026-11-03',-45.9,'PIX ENVIADO MARIA EXEMPLO SOUZA'],['2026-11-09',-32.45,'COMPRA CARTAO PADARIA DO BAIRRO'],['2026-11-20',300,'DEPOSITO EM DINHEIRO'],['2026-11-24',-88.8,'COMPRA CARTAO DROGARIA MODELO']];

describe('atualização',{concurrency:2},()=>{for(const c of PUBLICADAS)for(const senha of[null,'abc123'])test(`de ${c} para a de agora, ${senha?'com':'sem'} senha`,async t=>{let velha;try{velha=pasta(c)}catch{return t.skip('sem o histórico do git')}
  const s=await A.serve(velha),p0=await A.abre(br,s,{ls:{'pat-dados':A.base()}}),ls=await A.rico(p0),pos=await A.carteira(p0,'2026-12-28',{k:3}),ofx=A.ofx(MOV,{banco:'104',de:'2026-11-01',ate:'2026-11-30'});await p0.context().close();
  const p=await A.abre(br,s,{ls,sw:true}),manda=async()=>{await A.envia(p,[['extrato.ofx',ofx]]);await A.guardaExt(p,'caixa');await A.envia(p,[['posicao-2026-12-29.xlsx',pos]]);await p.waitForSelector('#dPos[open]');await p.evaluate(()=>document.getElementById('fmPos').requestSubmit());await p.waitForFunction(()=>!document.getElementById('dPos').open&&T.doAparelho.some(p=>p.d==='2026-12-28'));await A.quieto(p)};
  await p.evaluate(()=>navigator.serviceWorker.ready);await A.recarrega(p);await manda();if(senha)await p.evaluate(x=>claude.senha.cria(x),senha);const antes=await dados(p);
  // sai a versão nova. A primeira abertura ainda é a antiga, e o app avisa que há outra
  s.dir=A.RAIZ;await p.reload();await entra(p,senha);await p.waitForFunction(()=>/versão nova/.test(document.getElementById('aviso').textContent)&&!document.getElementById('aviso').hidden,null,{timeout:15e3});await Promise.all([p.waitForNavigation(),p.click('#aviso button')]);await entra(p,senha);
  ok.ok(await p.evaluate(async()=>!!await T.VERSAO),'a versão nova está rodando');ok.equal(await dados(p),antes);
  // abrir de novo os mesmos arquivos não duplica nada e passa a guardar os originais
  await manda();await p.waitForFunction(()=>T.nArq===2,null,{timeout:8e3});const a=JSON.parse(antes),d=JSON.parse(await dados(p));for(const k of['R','X','pos','neg'])ok.deepEqual(d[k],a[k],k);ok.deepEqual(p.erros,[]);await p.context().close();await s.fecha()})});
