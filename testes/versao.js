// Escreve em sw.js uma versão nova do cache, calculada pelo conteúdo dos arquivos do app.
// Rode depois de mudar qualquer arquivo que o sw.js guarda: node testes/versao.js
// Sem isso os aparelhos que já têm o app continuam abrindo a versão antiga.
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const PASTA=path.join(__dirname,'..','patrimonio');
const lista=t=>[...t.match(/ARQ=\[([^\]]*)\]/)[1].matchAll(/'([^']+)'/g)].map(m=>m[1]==='./'?'index.html':m[1]);
const versao=t=>t.match(/V='([^']+)'/)[1];
// ler(nome) devolve o conteúdo do arquivo. O próprio sw.js entra na conta, sem a linha da versão
const marca=(t,ler)=>{const h=crypto.createHash('sha256').update(t.replace(/V='[^']+'/,''));for(const f of lista(t))h.update(ler(f));return'pat-'+h.digest('hex').slice(0,12)};
module.exports={PASTA,lista,versao,marca};
if(require.main===module){const p=path.join(PASTA,'sw.js'),t=fs.readFileSync(p,'utf8'),n=marca(t,f=>fs.readFileSync(path.join(PASTA,f)));if(n===versao(t))console.log('A versão já está certa,',n);else{fs.writeFileSync(p,t.replace(/V='[^']+'/,`V='${n}'`));console.log('Versão nova,',n)}}
