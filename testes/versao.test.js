// O app abre primeiro o que está guardado no aparelho. Se um arquivo muda e a versão do cache não, ninguém recebe a mudança.
const {test}=require('node:test'),ok=require('node:assert/strict'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const {PASTA,lista,versao,marca}=require('./versao.js');
const ler=f=>fs.readFileSync(path.join(PASTA,f)),sw=ler('sw.js').toString(),git=(...a)=>execFileSync('git',['-C',PASTA,...a],{maxBuffer:1<<28,stdio:['ignore','pipe','ignore']});

test('todos os arquivos que o sw.js guarda existem, e os do index.html estão na lista',()=>{
  const L=lista(sw);for(const f of L)ok.ok(fs.existsSync(path.join(PASTA,f)),f);
  const h=ler('index.html').toString(),usa=[...h.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m=>m[1]).concat([...h.matchAll(/url\((['"]?)([^'")]+)\1\)/g)].map(m=>m[2])).filter(f=>!f.startsWith('data')&&f!=='./');
  ok.ok(usa.length>3);for(const f of usa)ok.ok(L.includes(f),`${f} é usado e não está no sw.js`)});

test('a versão do cache mudou junto com os arquivos',t=>{
  let H;try{H=git('log','--format=%H','-40','--','.').toString().trim().split('\n').filter(Boolean)}catch{return t.skip('sem histórico do git')}
  const agora=marca(sw,ler),de=c=>{const f=n=>git('show',`${c}:./${n}`),s=f('sw.js').toString();return[marca(s,f),versao(s)]};
  for(const c of H){let a;try{a=de(c)}catch{return}if(a[0]===agora)continue;ok.notEqual(a[1],versao(sw),'os arquivos mudaram e a versão não. Rode node testes/versao.js');return}});
