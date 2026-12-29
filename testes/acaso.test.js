// Alguns usos sorteados, sempre os mesmos. Para muitos de uma vez, rode node acaso.js 100
const {describe,test,before,after}=require('node:test'),ok=require('node:assert/strict'),A=require('./apoio.js'),{roda}=require('./acaso.js');
let br;before(async()=>{br=await A.navegador()});after(async()=>{await br?.close()});
// 54, 57, 82, 124 e 127 apagam uma conta que veio num ZIP. 54 e 127 começam com meses de antes de o app guardar os arquivos. Em 2035, 2038 e 2047 a leitura errada cria uma segunda conta
describe('quem usou uma versão com defeito fica igual a quem sempre usou a certa',{concurrency:3},()=>{for(const n of[4,54,57,82,115,122,124,127,2019,2035,2038,2047])test('sorteio '+n,async()=>{const o=await roda(br,n);ok.equal(o.falhou,undefined);ok.deepEqual(o.erros,[]);ok.ok(o.igual,JSON.stringify(o).slice(0,2e3));ok.equal(o.difere,0)})});
