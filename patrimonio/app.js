{
const $=i=>document.getElementById(i), DIA=864e5, NB='\u00a0';

// ---------- datas, contadas em dias inteiros desde 1970 para não depender de fuso
const num=s=>{const[a,m,d]=s.split('-').map(Number);return Date.UTC(a,m-1,d)/DIA};
const ISO=new Map, iso=n=>{let s=ISO.get(n);if(!s)ISO.set(n,s=new Date(n*DIA).toISOString().slice(0,10));return s};
const hoje=()=>{const t=new Date;return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/DIA};
const diaDo=t=>Math.floor((t-new Date().getTimezoneOffset()*6e4)/DIA); // o dia daqui em que caiu um instante
const dmy=n=>iso(n).split('-').reverse().join('/'), dm=n=>dmy(n).slice(0,5);
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mes=n=>new Date(n*DIA).getUTCMonth(), ano=n=>new Date(n*DIA).getUTCFullYear();

// ---------- números
const f=(d,m=d)=>new Intl.NumberFormat('pt-BR',{minimumFractionDigits:d,maximumFractionDigits:m});
const F0=f(0),F1=f(1),F2=f(2),F01=f(0,1),F02=f(0,2);
const sinal=v=>v<0?'−':'';
let oculto=false; // esconde os valores em reais em toda a tela
const TAPA='••••', nu=v=>oculto?TAPA:F0.format(v);
const rs=v=>oculto?'R$'+NB+TAPA:sinal(Math.round(v))+'R$'+NB+F0.format(Math.abs(v)), rs2=v=>oculto?'R$'+NB+TAPA:sinal(v)+'R$'+NB+F2.format(Math.abs(v));
const curto=v=>{if(oculto)return rs(v);const a=Math.abs(v);return a>=1e6?sinal(v)+'R$'+NB+F02.format(a/1e6)+NB+(a<2e6?'milhão':'milhões'):a>=1e4?sinal(v)+'R$'+NB+F01.format(a/1e3)+NB+'mil':rs(v)};
const pc=(v,F=F2)=>sinal(Math.round(v*1e4)/1e4)+F.format(Math.abs(v)*100)+'%';
const le=t=>{t=String(t).replace(/[R$\s\u00a0%]/g,'').replace('−','-');if(!t)return null;if(t.includes(','))t=t.replace(/\./g,'').replace(',','.');else if(/^-?\d{1,3}(\.\d{3})+$/.test(t))t=t.replace(/\./g,'');return/^-?\d*\.?\d+$|^-?\d+\.$/.test(t)?+t:NaN};
const escreve=v=>v==null?'':(Number.isInteger(v)?F0:F2).format(v).replace('-','−');

// ---------- calendário de dias úteis, feriados nacionais
const fer={};
const feriados=a=>fer[a]??=(()=>{
  const x=a%19,b=Math.floor(a/100),c=a%100,d=b>>2,e=b&3,g=Math.floor((b-Math.floor((b+8)/25)+1)/3),h=(19*x+b-d-g+15)%30,i=c>>2,k=c&3,l=(32+2*e+2*i-h-k)%7,m=Math.floor((x+11*h+22*l)/451),q=h+l-7*m+114;
  const P=Date.UTC(a,Math.floor(q/31)-1,q%31+1)/DIA, D=(m,d)=>Date.UTC(a,m-1,d)/DIA;
  return new Set([D(1,1),P-48,P-47,P-2,D(4,21),D(5,1),P+60,D(9,7),D(10,12),D(11, 2),D(11, 15),...a>2023?[D(11, 20)]:[],D(12,25)]); // 20 de novembro é nacional desde a Lei 14.759, de 21/12/2023
})();
const util=n=>{const w=(n+4)%7;return w>0&&w<6&&!feriados(ano(n)).has(n)};

// ---------- CDI ao ano, base 252. Banco Central, SGS 4389 e 12. Cada linha vale do dia indicado em diante
const CDI=[['2024-05-09',10.4],['2024-09-19',10.65],['2024-11-07',11.15],['2024-12-12',12.15],['2025-01-30',13.15],['2025-03-20',14.15],['2025-05-08',14.65],['2025-06-20',14.9],['2026-03-19',14.65],['2026-04-30',14.4],['2026-06-18',14.15],['2026-08-06',13.9],['2026-09-17',13.65]];
const COPOM=['2027-01-27','2027-03-17','2027-04-28','2027-06-16','2027-08-04','2027-09-22','2027-10-27','2027-12-08']; // calendário do Banco Central para 2027
const taxas=()=>{const m=new Map(CDI.concat(cfg.cdi||[]).map(([d,t])=>[num(d),t]));return[...m].sort((a,b)=>a[0]-b[0])};
const diaria=t=>(1+t/100)**(1/252)-1;
const copomPendente=()=>COPOM.map(num).filter(n=>n<hoje()&&n>num(cfg.cdiVisto||'2026-12-23'))[0];

// ---------- estado
let R=[], X=[], FL=null, cfg={}, an=null, db, col, colX, cfgRef, temR=false, temC=false, temX=false, todos=false, todosM=false, per='ano';
try{per=localStorage.getItem('pat-periodo2')||'ano'}catch{}
const PER=[['tudo','Tudo',1e9],['ano','1 ano',365],['seis','6 meses',182],['tres','3 meses',91]];

// ---------- extrato. Cada mês guarda só o que entrou e o que saiu por dia, sem nomes
const soma=v=>v.reduce((a,b)=>a+b,0), dom=n=>new Date(n*DIA).getUTCDate(), iniMes=m=>num(m+'-01');
const fimMes=m=>{const[a,b]=m.split('-').map(Number);return Date.UTC(a,b,0)/DIA};
const mesN=n=>iso(n).slice(0,7);
// a renda que valia em cada dia. antes guarda as antigas, para a mudança de hoje não reescrever o que já passou
const semanaDe=n=>(cfg.antes||[]).find(a=>n<=num(a.ate))?.valor??(cfg.semana||0), bolsaDe=n=>{const b=cfg.bolsa;return(b?.antes||[]).find(a=>n>=num(a.desde)&&n<=num(a.ate))||(b?.valor&&b.desde&&n>=num(b.desde)?b:null)};
// a bolsa vale no dia em que caiu, quando o extrato do banco dela está aqui. Sem ele, vale o dia combinado, ou o último do mês quando o mês é mais curto. A renda da semana vale toda segunda
const bolsa=n=>{const r=FL?.bo?.get(mesN(n));if(r)return r.get(n)||0;const b=bolsaDe(n);return b&&dom(n)===Math.min(dom(num(b.desde)),dom(fimMes(mesN(n))))?b.valor:0};
const semanaEm=n=>(n+4)%7===1?semanaDe(n):0;
// v passa a valer no dia d, e o que valia fica guardado até a véspera
const novaRenda=(v,d)=>{const A=cfg.antes||[],a=semanaDe(d-1),L=A.filter(x=>num(x.ate)<d-1),antes=a&&a!==v?[...L,{ate:iso(d-1),valor:a}]:L;return{semana:v,...antes.length||A.length?{antes}:{}}};
const novaBolsa=(v,d,fica=true)=>{const b=cfg.bolsa,A=[...b?.antes||[],...fica&&b?.valor&&b.desde?[{valor:b.valor,desde:b.desde,ate:iso(d-1)}]:[]].map(a=>num(a.ate)<d?a:{...a,ate:iso(d-1)}).filter(a=>num(a.desde)<=num(a.ate));return{bolsa:v||A.length?{valor:v,desde:v?iso(d):'',...A.length?{antes:A}:{}}:null}};
// sem a data, a bolsa nova vale a partir do pagamento deste mês, e a que acabou não perde o que já caiu
const quandoBolsa=v=>{const b=cfg.bolsa,h=hoje(),i=iniMes(mesN(h));return!v?h:b?.valor?Math.min(i-1+dom(num(b.desde)),fimMes(mesN(h))):i};
// e o que entrou, s o que saiu, tem os dias com extrato da conta principal, est o gasto estimado dos dias sem extrato
const fluxo=()=>{
  const e=new Map,s=new Map,tem=new Set,bo=new Map,D=new Map(CT.map(c=>[c.c,c])),mais=(M,n,v)=>M.set(n,(M.get(n)||0)+v);
  for(const x of X)if(x.fonte==='mao')for(let a=iniMes(x.mes),n=a;n<=x.ate;n++){tem.add(n);s.set(n,x.sai/(x.ate-a+1));e.set(n,semanaEm(n))}
  for(const x of X)if(x.dona)for(const n of D.get(x.dona).cob)if(mesN(n)===x.mes)tem.add(n);
  // o repasse sai do que entrou, então some dos dois lados
  for(const c of CT)for(const[n,d]of c.dias){mais(e,n,d.e-d.p);mais(s,n,d.s);if(d.b){const k=mesN(n);if(!bo.has(k))bo.set(k,new Map);mais(bo.get(k),n,d.b)}}
  for(const c of CT)if([...c.dias.values()].some(d=>d.b))for(const k of new Set([...c.cob].map(mesN)))if(!bo.has(k)&&c.cob.has(iniMes(k))&&c.cob.has(fimMes(k)))bo.set(k,new Map);
  // com o extrato do cartão aqui, a fatura paga não entra na média, porque as compras dela já entram
  const ca=CT.some(c=>ehCartao(c.c)&&hoje()-c.ate<120);let t=0,q=0,r=0;for(const x of X.slice(-3))for(let n=iniMes(x.mes);n<=x.ate;n++){const d=x.fonte==='mao'?null:D.get(x.dona).dias.get(n),w=semanaEm(n)-(x.fonte==='mao'?semanaEm(n):d?d.e-d.p:0);t+=w+(x.fonte==='mao'?s.get(n):d?d.s-(ca?d.f:0):0);r-=w;q++}
  // média por dia de cada conta, já sem o que os Pix extras pagaram
  const g0=q?t/q:0,z=X.findLast(x=>x.dona)?.dona,G=CT.filter(c=>c.c!==z&&hoje()-c.ate<120).map(c=>{const M=[...new Set([...c.cob].map(mesN))].sort().slice(-3);let t=0,q=0,r=0;for(const n of c.cob)if(M.includes(mesN(n))){const d=c.dias.get(n);if(d){t+=d.s-d.e+d.p;r+=d.e-d.p}q++}return[c,Math.max(0,q?t/q:0),t>0?Math.max(0,r/q):0]});
  const est=n=>{let t=tem.has(n)?0:g0;for(const[c,g]of G)if(g&&n>c.ini&&!c.cob.has(n))t+=g;return t}, gasto=g0+soma(G.map(g=>g[1]));if(!AN.length)return{e,s,tem,bo,gasto,est};
  // o que a pessoa anotou entra no lugar de uma parte da estimativa do mês, e não por cima dela. A estimativa já desconta o dinheiro extra que costuma entrar, que é i, então os dois lados são vistos separados
  const i0=q?Math.max(0,r/q):0,extra=n=>{let t=tem.has(n)?0:i0;for(const[c,g,i]of G)if(g&&n>c.ini&&!c.cob.has(n))t+=i;return t},O=new Map,F=new Map;
  for(const m of AN){const k=mesN(m.n),o=O.get(k)||O.set(k,{s:0,e:0}).get(k);if(m.gasto){mais(s,m.n,-m.v);o.s-=m.v}else if(m.tp==='renda'){mais(e,m.n,m.v);o.e+=m.v}}
  for(const[k,o]of O){let E=0,I=0;const a=iniMes(k),z=Math.min(fimMes(k),hoje());for(let n=a;n<=z;n++){E+=est(n);I+=extra(n)}if(E>0){const f=Math.max(0,Math.max(0,E+I-o.s)-Math.max(0,I-o.e))/E;for(let n=a;n<=fimMes(k);n++)F.set(n,f)}}
  return{e,s,tem,bo,gasto,est:n=>est(n)*(F.get(n)??1)}};
// o que um dia somou ao patrimônio, sem contar rendimento
// f renda da semana, b bolsa, x outros Pix recebidos, s gastos do extrato, g gasto estimado
const doDia=n=>{const f=semanaEm(n),x=(FL.e.get(n)||0)-(FL.tem.has(n)?f:0),s=FL.s.get(n)||0,b=bolsa(n),g=FL.est(n);return{f,x,s,b,g,t:f+x+b-s-g}};
const ritmo=()=>(cfg.semana||0)*365.25/84+(cfg.bolsa?.valor||0)-FL.gasto*30.4375;

// ---------- conta
// Monta o período dia a dia. c é o CDI do dia, dep os aportes, pos o aporte que caiu no dia do registro, gu o que foi guardado
const linha=(i0,i1=R.length-1)=>{
  const a=R[i0].n,N=R[i1].n-a,z=()=>new Float64Array(N),L={i0,i1,N,V0:R[i0].total,c:z(),dep:z(),cedo:z(),tarde:z(),pos:z(),gu:z(),uteis:0,semDia:0,conta:{f:0,k:0,x:0,s:0,b:0,g:0,dias:0,inf:0}};
  const T=taxas(),C=L.conta;let j=0;
  for(let d=0;d<N;d++){while(j+1<T.length&&a+d>=T[j+1][0])j++;if(util(a+d)){L.c[d]=diaria(T[j][1]);L.uteis++}}
  for(let i=i0+1;i<=i1;i++){const p=R[i-1].n-a,q=R[i].n-a,r=R[i];
    if(r.aporte){if(r.dia===r.n)L.pos[q-1]+=r.aporte;else{const k=r.dia==null?p+Math.floor((q-p)/2):Math.min(q-1,Math.max(p,r.dia-a));L.dep[k]+=r.aporte;L.cedo[r.dia==null?p:k]+=r.aporte;L.tarde[r.dia==null?q-1:k]+=r.aporte;if(r.dia==null)L.semDia=i}}
    if(r.guardado!=null)C.inf+=r.guardado;
    for(let d=p;d<q;d++)if(r.guardado!=null)L.gu[d]=r.guardado/(q-p);else{const x=doDia(a+d+1);L.gu[d]=x.t;for(const k of'fxsbg')C[k]+=x[k];if(x.f)C.k++;if(!FL.tem.has(a+d+1))C.dias++}}
  return L};
// Leva o saldo inicial até o fim, rendendo k vezes o CDI
const leva=(L,k,dep=L.dep)=>{let V=L.V0;for(let d=0;d<L.N;d++)V=(V+dep[d])*(1+k*L.c[d])+L.gu[d]+L.pos[d];return V};
const resumo=L=>{const fim=R[L.i1].total,ap=soma(L.dep)+soma(L.pos),gu=soma(L.gu),W=leva(L,1),cr=fim-L.V0-ap;return{fim,aporte:ap,gu,W,cresceu:cr,re:cr-gu,cdi:W-L.V0-ap-gu}};
// quantas vezes o CDI leva o saldo inicial até o final de verdade
const vezesCdi=(L,fim)=>{let a=-25,b=60;for(let i=0;i<70;i++){const m=(a+b)/2;leva(L,m)>fim?b=m:a=m}return(a+b)/2};
const rent=(L,k)=>{let f=1;for(const c of L.c)f*=1+k*c;return f-1}; // quanto rende k vezes o CDI no período
const analisa=(qual=per)=>{
  const u=R.at(-1),alvo=PER.find(p=>p[0]===qual)[2];
  const ini=dias=>{if(dias>1e8)return 0;let b=0,m=1e9;for(let i=0;i<R.length-1;i++){const e=Math.abs(u.n-R[i].n-dias);if(e<m){m=e;b=i}}return b};
  const i0=ini(alvo),L=linha(i0),r=resumo(L),erro=L.semDia?Math.max(leva(L,1,L.cedo)-r.W,r.W-leva(L,1,L.tarde)):0;
  const k=vezesCdi(L,r.fim);
  // linha do CDI em cada registro
  const pts=[{n:R[i0].n,v:L.V0,w:L.V0}];let V=L.V0,i=i0+1;
  for(let d=0;d<L.N;d++){V=(V+L.dep[d])*(1+L.c[d])+L.gu[d]+L.pos[d];if(d+1===R[i].n-R[i0].n){pts.push({n:R[i].n,v:R[i].total,w:V});i++}}
  // cada período contra o CDI, partindo do saldo real
  const ps=[];for(let i=i0+1;i<R.length;i++){const p=R[i-1].n-R[i0].n,q=R[i].n-R[i0].n,A=R[i-1].total,ap=R[i].aporte;let V=A,gu=0,est=false;for(let d=p;d<q;d++){V=(V+L.dep[d])*(1+L.c[d])+L.gu[d]+L.pos[d];gu+=L.gu[d];if(R[i].guardado==null&&!FL.tem.has(R[i0].n+d+1))est=true}
    const g=R[i].total-A-ap,re=g-gu,cd=V-A-ap-gu,m=(q-p)/30;ps.push({i,g,gu,est,re,cd,dias:q-p,rm:re/m,cm:cd/m,sobra:re-cd,peso:Math.abs(re-cd)/(A+Math.max(0,ap)||1),ruim:re<cd})}
  const mx=ps.reduce((a,b)=>b.peso>a.peso?b:a),estranho=mx.peso>.035?mx:null;
  const chips=PER.filter((p,k)=>!k||(ini(p[2])>0&&PER.slice(0,k).every(q=>ini(q[2])!==ini(p[2])))).map(p=>{const x=resumo(linha(ini(p[2])));return[p[0],p[1],x.re,x.re<x.cdi]});
  return{i0,L,...r,dias:L.N,k,eu:rent(L,k),bm:rent(L,1),ip:ipcaDe(R[i0].n,u.n),erro,pts,ps,estranho,chips}};

const tempo=d=>{const m=Math.max(1,Math.round(d/30.4375)),a=Math.floor(m/12),r=m%12;return[a?`${a} ${a>1?'anos':'ano'}`:'',r?`${r} ${r>1?'meses':'mês'}`:''].filter(Boolean).join(' e ')};
// as mesmas descrições voltam o tempo todo, então o resultado fica guardado
const LIMPO=new Map, limpa=t=>{let r=LIMPO.get(t);if(r===undefined){r=t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();if(LIMPO.size>3e4)LIMPO.clear();LIMPO.set(t,r)}return r};

// ---------- bancos. Nome curto, código no sistema de pagamentos, começo do CNPJ e como aparece escrito
const BANCOS=[['nubank','Nubank','260 140','18236120 62169875',/\bnu ?bank|\bnu pagamentos|\bnuconta|\bnu financeira|\bnu ?invest/],['bb','Banco do Brasil','001','00000000',/banco do brasil|\bbco do brasil|\bbco brasil\b|\bbb\b(?! ?-)/],['itau','Itaú','341','60701190',/\bitau\b|\bitaucard|\biti\b/],['bradesco','Bradesco','237','60746948',/bradesco|\bbanco next\b/],['santander','Santander','033 352','90400888',/santander/],['caixa','Caixa','104','00360305',/caixa economica|\bcaixa econ|\bcef\b|\bcaixa tem\b/],['inter','Inter','077','00416968',/\b(banco|bco) inter\b|\binter ?medium|\binter (dtvm|invest)/],['c6','C6','336','31872495',/\bc6\b/],['btg','BTG','208','30306294',/\bbtg\b/],['xp','XP','348 102','02332886 33264668',/\bxp\b/],['rico','Rico','','',/\brico (investimentos|corretora|com\b)|\brico\.com|\bgrupo rico\b/],['clear','Clear','','',/\bclear (corretora|ctvm|investimentos)/],['picpay','PicPay','380 079','22896431 09516419',/pic ?pay/],['mercadopago','Mercado Pago','323','10573521',/mercado ?pago/],['pagbank','PagBank','290','08561701',/pag ?bank|pag ?seguro/],['neon','Neon','536','20855875',/\bneon\b/],['sicoob','Sicoob','756','02038232',/sicoob|bancoob/],['sicredi','Sicredi','748','01181521',/sicredi/],['safra','Safra','422','58160789',/\bsafra\b/],['original','Original','212','92894922',/banco original/],['sofisa','Sofisa','637','60889128',/sofisa/],['daycoval','Daycoval','707','62232889',/daycoval/],['pan','Banco PAN','623','59285411',/\bbanco pan\b/],['bv','BV','655 413','59588111 01858774',/votorantim|\b(banco|bco) bv\b/],['stone','Stone','197','16501555',/\bstone\b/],['cora','Cora','403','37880206',/\bcora scfi|\bcora scd|\bbanco cora\b/],['bs2','BS2','218','71027866',/\bbs2\b/],['banrisul','Banrisul','041','92702067',/banrisul/],['brb','BRB','070','00000208',/\bbrb\b/],['bnb','Banco do Nordeste','004','07237373',/banco do nordeste/],['bmg','BMG','318','61186680',/\b(banco|bco) bmg\b/],['digio','Digio','335','27098060',/\bdigio\b/],['agibank','Agibank','121','10664513',/agibank/],['abc','ABC Brasil','246','28195667',/\babc brasil\b/],['ailos','Ailos','085','05463212',/\bailos\b/],['unicred','Unicred','136','00315557',/unicred/],['modal','Modal','746','30723886',/\bmodal(mais)?\b/],['warren','Warren','371','92875780',/\bwarren\b/],['genial','Genial','278','27652684',/\bgenial invest/],['orama','Órama','325','13293225',/\borama\b/],['will','Will Bank','280','23862762',/\bwill ?(bank|financeira)/],['superdigital','Superdigital','340','09554480',/superdigital/],['efi','Efí','364','09089356',/gerencianet|\befi (s\.?a|bank)/],['toro','Toro','','',/\btoro (invest|corretora|ctvm)/],['nomad','Nomad','','',/\bnomad\b/],['wise','Wise','','',/\bwise\b/],['avenue','Avenue','','',/\bavenue\b/],['binance','Binance','','',/\bbinance\b/],['mbitcoin','Mercado Bitcoin','','',/mercado bitcoin/],['99pay','99Pay','','',/\b99 ?pay\b/],['ame','Ame','','',/\bame digital\b/],['recargapay','RecargaPay','','',/recarga ?pay/]];
const nomeBanco=c=>{const P=String(c).split('-'),b=P[0],x=BANCOS.find(x=>x[0]===b),n=/^\d+$/.test(P.at(-1))?' '+P.at(-1):'';return(cfg.bancos?.[b]||x?.[1]||(b?b[0].toUpperCase()+b.slice(1):'Conta'))+(P.includes('cartao')?', cartão':'')+n};
const bancoEm=t=>{let m=null,i=1e9;for(const b of BANCOS){const x=b[4].exec(t);if(x&&x.index<i){i=x.index;m=b[0]}}return m};

// ---------- ler extrato de qualquer banco. Todo formato vira linhas e colunas, e as mesmas regras servem para todos.
// No fim, a conta é conferida com o saldo que o próprio extrato traz
const LE=(()=>{
const MN={jan:1,fev:2,feb:2,mar:3,abr:4,apr:4,mai:5,may:5,jun:6,jul:7,ago:8,aug:8,set:9,sep:9,out:10,oct:10,nov:11,dez:12,dec:12}, cent=v=>Math.round(v*100)/100, igual=(a,b)=>Math.abs(a-b)<.006;
const texto=v=>v==null?'':String(v).replace(/[\u00a0\u2000-\u200b\u202f\ufeff]/g,' ').replace(/\s+/g,' ').trim(), chave=v=>limpa(texto(v)).replace(/[_]/g,' ').replace(/\s+/g,' ');

// ----- dinheiro. Devolve [valor sem sinal, sinal escrito], em que 0 é sem sinal nenhum
const din=(t,cents)=>{
  if(typeof t==='number')return isFinite(t)&&!cents?[Math.abs(t),t<0?-1:0]:null;
  let s=texto(t).replace(/\s/g,'').replace(/[−–—]/g,'-').replace(/r\$|brl/ig,''),n=0,m;if(!/\d/.test(s))return null;
  if(m=/\(([+-])\)/.exec(s)){n=m[1]==='-'?-1:1;s=s.replace(m[0],'')}else if(m=/^\(([^()]+)\)$/.exec(s)){n=-1;s=m[1]}
  if(m=/^([+-])(.*)$/.exec(s)){n=m[1]==='-'?-1:1;s=m[2]}
  if(m=/^(.*\d)(db|cr|[dc+-])$/i.exec(s)){n=/^(d|-)/i.test(m[2])?-1:1;s=m[1]}
  if(!/^\d[\d.,']*$/.test(s)||cents&&!/[.,]\d\d$/.test(s))return null;
  const v=s.lastIndexOf(','),p=s.lastIndexOf('.');s=s.replace(/'/g,'');
  if(v>=0&&p>=0)s=v>p?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(v>=0)s=/^\d{1,3}(,\d{3}){2,}$/.test(s)?s.replace(/,/g,''):s.replace(/,(?=.*,)/g,'').replace(',','.');
  else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
  return/^\d+(\.\d+)?$/.test(s)?[+s,n]:null};
const real=d=>d&&d[0]*(d[1]||1);

// ----- datas. ref é o último dia que o extrato pode ter e resolve o ano quando ele não vem escrito
const monta=(a,m,d)=>{a=+a;m=+m;d=+d;if(a<100)a+=2e3;if(a<2000||a>2099||m<1||m>12||d<1||d>31)return null;const n=Date.UTC(a,m-1,d)/DIA;return new Date(n*DIA).getUTCMonth()===m-1?n:null};
const semAno=(m,d,ref)=>{const a=ano(ref),n=monta(a,m,d);return n!=null&&n<=ref+3?n:monta(a-1,m,d)??n};
const FDS=/^(dom|seg|ter|qua|qui|sex|sab)[a-z]*(-feira)?[.,]?\s+/;
const data=(t,ref=hoje())=>{
  if(typeof t==='number')return t>3e4&&t<8e4?Math.floor(t)-25569:null;
  const s=chave(t).replace(FDS,'');let m;
  if(m=/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(s))return monta(m[1],m[2],m[3]);
  if(m=/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d\d)(?![\d,])/.exec(s))return monta(m[3],m[2],m[1]);
  if(m=/^(\d{1,2})(?:º)?(?: de |[ /.-]?)(jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)([a-z]*)\.?(?:,? (?:de )?|[/.-])?(\d{4}|\d\d(?![\d:h,.]))?(?=$|[^\d])/.exec(s)){if(m[3]&&!/^(eiro|ereiro|co|il|o|ho|sto|embro|tembro|ubro|uary|ruary|ch|e|y|ust|ober)$/.test(m[3]))return null;return m[4]?monta(m[4],MN[m[2]],m[1]):semAno(MN[m[2]],m[1],ref)}
  if(m=/^(20\d\d)(\d\d)(\d\d)(?:\d{6})?(?!\d)/.exec(s))return monta(m[1],m[2],m[3]);
  if(m=/^(\d\d)(\d\d)(20\d\d)$/.exec(s))return monta(m[3],m[2],m[1]);
  if(m=/^(\d{1,2})\/(\d{1,2})(?![\d/,.])/.exec(s))return semAno(m[2],m[1],ref);
  return null};
// o período aparece como duas datas com um a, até, e ou traço no meio
const UMADATA='(?:\\d{1,2}[-/.]\\d{1,2}[-/.]\\d{2,4}|\\d{4}-\\d\\d-\\d\\d|\\d{1,2} (?:de )?[a-z]{3,9}\\.? ?(?:de )?\\d{4}|\\d\\d[a-z]{3}\\d{4})';
const periodoDe=t=>{for(const m of chave(t).matchAll(new RegExp(`(${UMADATA})(?:\\s*(?:,|a|ate|e|to|-|–)\\s*|\\s+(?:a|ate|e)\\s+|_)(${UMADATA})`,'g'))){const a=data(m[1]),b=data(m[2]);if(a!=null&&b!=null&&a<=b&&b-a<800)return[a,b]}return null};

// no nome do arquivo as duas datas vêm juntas, como NU_01DEZ2026_26DEZ2026
const periodoNome=n=>{const D=[...chave(n).matchAll(/(?<![\da-z])(?:\d{1,2}[a-z]{3}\d{4}|20\d\d[-.]?\d\d[-.]?\d\d|\d\d[-.]?\d\d[-.]?20\d\d)(?![\da-z])/g)].map(([s])=>/^\d{8}$/.test(s)?monta(s.slice(0,4),s.slice(4,6),s.slice(6))??monta(s.slice(4),s.slice(2,4),s.slice(0,2)):data(s)).filter(n=>n!=null);return D.length>1&&D[0]<=D[1]&&D[1]-D[0]<800?[D[0],D[1]]:null};
// período sem ano, como 19 set a 19 out. O fim é o mais perto da data de referência, e o começo vem antes dele
const DM='(\\d{1,2}) ?(?:de )?(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)[a-z]*\\.?';
const periodoCurto=(t,ref)=>{const m=new RegExp(`\\b${DM} (?:a|ate) ${DM}(?! ?(?:de )?\\d{4})`).exec(chave(t));if(!m)return null;const z=semAno(MN[m[4]],m[3],ref);if(z==null)return null;const y=ano(z);let a=monta(y,MN[m[2]],m[1]);if(a>z)a=monta(y-1,MN[m[2]],m[1]);return a!=null&&a<=z&&z-a<400?[a,z]:null};
const SODATA=/^(?:(?:dom|seg|ter|qua|qui|sex|sab)[a-z]*(?:-feira)?[.,]? )?(?:\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?|\d{4}[-/.]\d\d[-/.]\d\d|\d{8}|\d{1,2}(?:º)? ?(?:de )?(?:jan|fev|feb|mar|abr|apr|mai|may|jun|jul|ago|aug|set|sep|out|oct|nov|dez|dec)[a-z]*\.?,?(?: ?(?:de |\/)?\d{4}| de \d\d)?)$/;
const ehData=(x,ref)=>typeof x==='number'?data(x)!=null:data(x,ref)!=null&&SODATA.test(chave(x).replace(/[t ,-]*(as )?\d{1,2}[:h]\d\d(:\d\d|min)?(\.\d+)?( ?(z|[ap]m|[+-]\d\d:?\d\d))?$/,'').trim());
// ----- papel de cada coluna, pelo nome. n data, x texto, v valor, c crédito, d débito, s saldo, t se entrou ou saiu, i identificador, k categoria, z situação
const papel=t=>{const s=chave(t).replace(/\((r\$|brl|em r\$|em reais)\)|r\$/g,' ').replace(/[^a-z0-9/ .-]/g,' ').replace(/\s+/g,' ').trim();if(!s||s.length>48)return'';
  if(/us ?\$|dolar|usd|cotacao|moeda|original|\biof\b|taxa de/.test(chave(t)))return'';
  if(/^(saldo|balance|partial balance|running balance)/.test(s))return's';
  if(/^(d ?\/ ?c|c ?\/ ?d|dc|deb[ ./]*cred|cred[ ./]*deb|debito ?\/ ?credito|credito ?\/ ?debito|natureza|sinal|tipo (de )?lancamento|entrada ?\/ ?saida)/.test(s))return't';
  if(/^(valor )?(credito|entrada|deposito|credit|deposit)s?\b/.test(s))return'c';if(/^(valor )?(debito|saida|retirada|debit|withdrawal)s?\b/.test(s))return'd';
  if(/^(valor|valores|amount|value|quantia|montante|vlr|transaction net amount|net amount|total)\b/.test(s)&&!/total da fatura/.test(s))return'v';
  if(/^(data|date|dt|dia|release date|transaction date|posted)\b/.test(s))return/contab|balancete|liquid|valor|efetiv|pagamento|vencim/.test(s)&&!/^data$/.test(s)?'m':'n';
  if(/^(situacao|status)/.test(s))return'z';if(/^(categoria|category)/.test(s))return'k';
  if(/^(identificador|id\b|fitid|reference id|n[r. o]*doc|num(ero)? (do )?doc|doc(to|umento)?\b|codigo|autenticacao|protocolo)/.test(s))return'i';
  if(/^(hora|agencia|ag\b|ag\.|conta|banco|lote|nome (no )?cartao|final (do )?cartao|cartao|portador|titular|forma de pagamento|cpf|cnpj|dependencia)/.test(s))return'o';
  if(/^(parcela)/.test(s))return'p';
  if(/^(descri|histor|lancamento|estabelecimento|detalhe|memo|titulo|title|movimenta|tipo|transa|transaction type|complemento|observa|origem|destino|favorecido|beneficiario|nome|razao social|name|payee|merchant|liquidacao|operacao)/.test(s))return'x';return''};
const LINHASALDO=/^[\d\s./-]*(saldo\b|sdo\b|s ?a ?l ?d ?o\b|cod\. lanc\.|initial balance|final balance)|^(?!.*\b(rend|juros|sobre|transf|pix|ted|compra|pag|resg|aplic|iof)).*\bsaldo (anterior|do dia|inicial|final|diario)\b/, LINHATOTAL=/^(sub)?tota(l|is)\b|^total\b|^resumo\b/, FUTURO=/lancamentos? futuros?|agendamentos?|provisionad|proximas faturas|a debitar|a compensar|lancamentos? programad/, NEGADO=/cancelad|recusad|negad|nao autorizad|nao efetuad|agendad|rejeitad|falh/;
const SAI=/\b(enviad[oa]|compra|pagamento|pagto|pgto|pag\b|saque|tarifa|debito|deb\b|enviou|transferid|aplicacao|iof|juros de|multa|anuidade|boleto|recarga|retirada)/, VEM=/\b(recebid[oa]|recebimento|deposito|dep\b|credito|cred\b|resgate|rendimento|rend\b|rentab|estorno|devolucao|salario|provento|reembolso|cashback|recebeu)/;

// ----- tabela com colunas certas, de CSV e planilhas
const ehVazio=c=>c==null||texto(c)==='';
const cabecalho=r=>{const P=r.map(c=>typeof c==='number'?'':papel(c)),tem=p=>P.includes(p);return r.some(c=>typeof c==='string'&&din(c,true))||r.some(c=>data(c)!=null&&texto(c).length<12)?null:(tem('n')||P.filter(p=>p==='x').length)&&(tem('v')||tem('c')||tem('d'))&&P.filter(Boolean).length>1?P:null};
// confere os nomes com o que há dentro das colunas, e acha as colunas quando não há nome nenhum
const acerta=(P,L,ref)=>{const nC=Math.max(...L.map(r=>r.length),P?P.length:0),Q=P?[...P]:[];while(Q.length<nC)Q.push('');
  const E=Q.map((_,c)=>{const v=L.map(r=>r[c]).filter(x=>!ehVazio(x));return{k:v.length,dt:v.filter(x=>ehData(x,ref)).length/(v.length||1),nm:v.filter(x=>din(x)).length/(v.length||1),ce:v.filter(x=>typeof x==='number'||din(x,true)).length/(v.length||1),tx:v.filter(x=>typeof x==='string'&&/[a-z]{2}/i.test(x)).length/(v.length||1),dc:v.filter(x=>/^(d|c|debito|credito|entrada|saida|db|cr)$/.test(chave(x))).length/(v.length||1)}});
  const ehD=c=>E[c].k&&E[c].dt>=.6,ehV=c=>E[c].k&&E[c].nm>=.6&&!(E[c].dt>=.6&&E[c].ce<.6);
  Q.forEach((p,c)=>{if((p==='n'||p==='m')&&!ehD(c))Q[c]='';if('vcds'.includes(p)&&p&&E[c].k&&!ehV(c))Q[c]=p==='s'?'':E[c].tx>.5?'x':'';if(p==='t'&&!(E[c].dc>=.6))Q[c]=E[c].tx>.5?'x':'';if(p==='x'&&(ehD(c)||E[c].k&&E[c].tx<.2&&E[c].nm>.6))Q[c]=''});
  if(!Q.includes('n')){let c=Q.findIndex((p,c)=>!p&&ehD(c));if(c<0)c=Q.indexOf('m');if(c<0)c=E.findIndex((_,c)=>ehD(c));if(c<0)return null;Q[c]='n'}
  if(!'vcd'.split('').some(p=>Q.includes(p))){const N=E.map((_,c)=>c).filter(c=>!Q[c]&&ehV(c)&&E[c].ce>=.5);if(!N.length)return null;Q[N[0]]='v';if(!Q.includes('s')&&N.length>1)Q[N.at(-1)]='s'}
  if(!Q.includes('t')){const c=E.findIndex((e,c)=>(!Q[c]||Q[c]==='x')&&e.k&&e.dc>=.9);if(c>=0)Q[c]='t'}
  if(!Q.includes('x'))E.forEach((e,c)=>{if(!Q[c]&&e.tx>=.5)Q[c]='x'});
  return Q};
const deTabela=(R,ref,Pm,hj=hoje())=>{const o={mov:[],marcos:[],cab:'',tot:{}},cabs=[];let P=null,fut=false,u=null,ini=-1;
  R=R.map(r=>r.map(c=>typeof c==='string'?texto(c):c));
  for(let i=0;i<R.length&&!Pm;i++){const q=cabecalho(R[i]);if(q)cabs.push([i,q])}
  if(Pm)cabs.push([R.findIndex(r=>r.some(c=>data(c,ref)!=null))-1,Pm]);
  if(!cabs.length){const i=R.findIndex(r=>r.some(c=>data(c,ref)!=null)&&r.some(c=>din(c)));if(i<0)return null;cabs.push([i-1,null])}
  o.sig=cabs[0][1]?R[cabs[0][0]].map(chave).join('|'):'';
  // antes da tabela vem o nome do banco, o período e o saldo
  for(let i=0;i<=cabs[0][0];i++){const r=R[i].filter(c=>!ehVazio(c));o.cab+=r.join(' ')+'\n';soltos(o,r.join(' '),i===cabs[0][0]&&cabs[0][1])}
  const pp=periodoDe(o.cab);if(pp&&pp[1]<=hj+40)ref=Math.min(ref,pp[1]);
  for(let k=0;k<cabs.length;k++){const a=cabs[k][0]+1,b=cabs[k+1]?.[0]??R.length;let L=R.slice(a,b);if(k&&FUTURO.test(chave(R.slice(Math.max(0,a-4),a-1).flat().join(' '))))continue;
    P=Pm||acerta(cabs[k][1],L.filter(r=>r.filter(c=>!ehVazio(c)).length>1).slice(0,60),ref);if(!P)continue;const C=p=>P.map((q,c)=>q===p?c:-1).filter(c=>c>=0),um=(r,p)=>{const c=C(p).find(c=>!ehVazio(r[c]));return c==null?null:r[c]};fut=false;let dia=null;
    for(const r of L){const cheia=r.filter(c=>!ehVazio(c));if(!cheia.length)continue;const tudo=chave(cheia.join(' '));
      if(cheia.length<3&&FUTURO.test(tudo)){fut=true;continue}if(cheia.length<3&&/^(lancamentos|movimentac|extrato|ultimos)/.test(tudo)&&!cheia.some(c=>din(c,true)))fut=false;if(fut)continue;
      const cd=um(r,'n')??um(r,'m'),n=cd==null?null:data(cd,ref),X=C('x').map(c=>texto(r[c])).filter((t,i,A)=>t&&A.indexOf(t)===i),tx=X.join(' - '),q=chave(tx||tudo);if(n!=null)dia=n;
      let vs=um(r,'v'),c=din(um(r,'c')),d=din(um(r,'d')),sl=din(um(r,'s')),v=vs==null?null:din(vs);if(v==null&&(c?.[0]||d?.[0]))v=c?.[0]?[c[0],c[1]<0?-1:1]:[d[0],-1];
      if(LINHASALDO.test(q)&&!/^saldo de |transferencia de saldo/.test(q)){const w=sl??v;if(w)o.marcos.push({n:n??dia,v:real(w),a:/anterior|inicial|initial/.test(q),i:o.mov.length});continue}
      if(LINHATOTAL.test(q)||LINHATOTAL.test(tudo)){soltos(o,cheia.join(' '));continue}
      if(v==null){if(n==null&&tx&&u&&!din(tx))u.t+=' '+tx;continue}
      if(n==null&&(dia==null||cd!=null&&texto(cd)))continue;const z=um(r,'z');if(z!=null&&NEGADO.test(chave(z)))continue;
      if(!v[0]){if(sl)o.marcos.push({n:dia,v:real(sl),i:o.mov.length,l:1});continue}
      const t=chave(um(r,'t')||''),sg=/^(d|debito|saida|db)/.test(t)?-1:/^(c|credito|entrada|cr)/.test(t)?1:0,pa=um(r,'p');
      u={n:dia,v:v[0]*(sg||v[1]||1),s:sg||v[1],t:tx+(pa&&/\d+\s*(\/|de)\s*\d+/.test(pa)?` ${texto(pa)}`:''),b:sl?real(sl):null,k:um(r,'k')?texto(um(r,'k')):''};if(k&&u.b!=null&&o.mov.some(m=>m.n===u.n&&m.v===u.v&&m.b===u.b&&m.t===u.t))continue;o.mov.push(u)}}
  // sem sinal nenhum escrito, quem traz sinal só no que sai está dizendo que o resto entrou
  o.col=P;o.cartao=/date\|(category\|)?title\|amount/.test(o.sig)||/parcela|final (do )?cartao|estabelecimento/.test(o.sig)&&!P?.includes('s')||/\bfatura\b/.test(chave(o.cab))&&!P?.includes('s');return o};
// números que ficam fora da tabela, como saldo inicial e totais
const soltos=(o,t,cab)=>{const q=chave(t);if(cab||!q)return;const pega=(re,k)=>{const m=re.exec(q);if(!m)return;const d=/^[^\d(+-]*?((?:[-+(]\s*)?(?:r\$\s*)?[-+]?\d[\d.]*,\d\d\)?(?:\s?[dc](?![a-z]))?)/.exec(q.slice(m.index+m[0].length));const v=d&&din(d[1]);if(v&&o.tot[k]==null)o.tot[k]=k==='e'||k==='s'?v[0]:real(v)};
  pega(/saldo (inicial|anterior|de abertura)/,'ini');pega(/saldo (final|atual|de fechamento)( do periodo)?/,'fim');pega(/total (de |das |dos )?(entradas|creditos|recebimentos)/,'e');pega(/total (de |das |dos )?(saidas|debitos)/,'s');pega(/total (da|desta|da sua|a pagar|geral)( fatura| dos lancamentos)?|valor (total )?da (sua )?fatura/,'fat')};

// ----- texto separado por ponto e vírgula, vírgula, tabulação ou barra
const separa=(t,s)=>{const R=[];let r=[],c='',q=false,ini=true;for(let i=0;i<t.length;i++){const h=t[i];if(q){if(h==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=h}else if(h==='"'&&ini){q=true;ini=false}else if(h===s){r.push(c);c='';ini=true}else if(h==='\n'){r.push(c);R.push(r);r=[];c='';ini=true}else if(h!=='\r'){c+=h;if(h!==' ')ini=false}}if(c||r.length){r.push(c);R.push(r)}return R};
const linhasTexto=t=>{let bom=null,nota=0;for(const s of[';','\t','|',',']){if(!t.includes(s))continue;const R=separa(t,s),k=new Map;for(const r of R)if(r.length>2)k.set(r.length,(k.get(r.length)||0)+1);const[n,q]=[...k].sort((a,b)=>b[1]-a[1])[0]||[0,0],p=q*Math.min(n,8)*(R.some(r=>cabecalho(r.map(texto)))?3:1);if(p>nota){nota=p;bom=[s,R,n]}}
  if(!bom)return null;const[s,R,n]=bom;
  // vírgula de coluna e vírgula de centavos ao mesmo tempo. Junta os centavos de volta
  const nc=s===','?R.find(r=>cabecalho(r.map(texto)))?.length||n:n;if(s===',')for(const r of R)for(let i=0;r.length>nc&&i<r.length-1;i++)if(/^\s*-?\s*(r\$)?\s*-?[\d.]+$/i.test(r[i])&&/^\d\d$/.test(r[i+1])&&!data(r[i]))r.splice(i,2,r[i]+','+r[i+1]);
  return R};
const decodifica=b=>{const u=new Uint8Array(b);if(u[0]===255&&u[1]===254)return new TextDecoder('utf-16le').decode(u);if(u[0]===254&&u[1]===255)return new TextDecoder('utf-16be').decode(u);let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(u)}catch{t=new TextDecoder('windows-1252').decode(u)}
  // acento gravado duas vezes, como TomÃ¡s
  if(/Ã[\u0080-\u00bf\u2018-\u203a]|Â[ºª°·]/.test(t)){const M=new Map;for(let i=128;i<256;i++)M.set(new TextDecoder('windows-1252').decode(Uint8Array.of(i)),i);const B=[];let ok=true;for(const c of t){const k=c.codePointAt(0)<128?c.codePointAt(0):M.get(c);if(k==null){ok=false;break}B.push(k)}if(ok)try{t=new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(B))}catch{}}
  return t.replace(/^\ufeff/,'')};

// ----- OFX, OFC e QIF
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' '}, ent=t=>t.replace(/&(#x?[\da-f]+|\w+);/gi,(a,k)=>k[0]==='#'?String.fromCodePoint(k[1]==='x'||k[1]==='X'?parseInt(k.slice(2),16):+k.slice(1)):ENT[k.toLowerCase()]??a);
const deOfx=t=>{const pega=(b,k)=>{const m=new RegExp(`<${k}>([^<\\r\\n]*)`,'i').exec(b);return m?texto(ent(m[1])):''},S=t.split(/<(?=(?:CC)?STMTRS>|ACCTSTMT>)/i).slice(1),org=pega(t,'ORG'),fid=pega(t,'FID');
  return(S.length?S:[t]).map(b=>{const o={mov:[],marcos:[],tot:{},cab:org,ofx:{org,fid,banco:pega(b,'BANKID')||pega(t,'BANKID'),conta:pega(b,'ACCTID')},cartao:/<CCACCTFROM>|<CCSTMTRS>|^CCSTMTRS/i.test(b)};const a=data(pega(b,'DTSTART').slice(0,8)),z=data(pega(b,'DTEND').slice(0,8));if(a!=null&&z!=null&&a<z)o.per=[a,z];
    for(const x of b.split(/<STMTTRN>/i).slice(1)){const c=x.split(/<\/STMTTRN>|<\/BANKTRANLIST>|<LEDGERBAL>/i)[0],n=data(pega(c,'DTPOSTED').slice(0,8)),v=din(pega(c,'TRNAMT')),y=pega(c,'TRNTYPE').toUpperCase(),m=pega(c,'MEMO'),q=pega(c,'NAME'),tx=m&&q&&!limpa(m).includes(limpa(q))?`${q} - ${m}`:m||q;if(n==null||!v)continue;
      if(LINHASALDO.test(chave(tx))){o.marcos.push({n,v:real(v),a:/anterior|inicial/.test(chave(tx)),i:o.mov.length});continue}if(!v[0])continue;o.mov.push({n,v:real(v),s:v[1],y:/^(DEBIT|1|PAYMENT|CHECK|FEE|SRVCHG|ATM|POS)$/.test(y)?-1:/^(CREDIT|0|DEP|INT|DIV|DIRECTDEP)$/.test(y)?1:0,t:tx,id:pega(c,'FITID')})}
    // o tipo diz se entrou ou saiu quando o banco grava tudo sem sinal
    if(o.mov.length&&o.mov.every(m=>!m.s)&&o.mov.some(m=>m.y<0))for(const m of o.mov)if(m.y<0){m.v=-m.v;m.s=-1}else m.s=1;
    const l=/<LEDGERBAL>([\s\S]*?)(<\/LEDGERBAL>|<AVAILBAL>|$)/i.exec(b);if(l){const v=din(pega(l[1],'BALAMT')),n=data(pega(l[1],'DTASOF').slice(0,8));if(v)o.fim={v:real(v),n}}
    return o}).filter(o=>o.mov.length||o.marcos.length)};
const deQif=t=>{const o={mov:[],marcos:[],tot:{},cab:'',cartao:/!type:ccard/i.test(t)};for(const b of t.split(/^\^/m)){const g=k=>{const m=new RegExp(`^${k}(.*)$`,'m').exec(b);return m?texto(m[1]):''},n=data(g('D').replace(/'/g,'/')),v=din(g('T'));if(n!=null&&v?.[0])o.mov.push({n,v:real(v),s:v[1],t:[g('P'),g('M')].filter(Boolean).join(' - ')})}return o.mov.length?[o]:[]};

// ----- tabelas em HTML e em XML do Excel 2003, que muitos bancos gravam com o nome .xls
const deHtml=t=>[...t.matchAll(/<table[\s\S]*?<\/table>/gi)].map(m=>m[0]).concat(/<table/i.test(t)?[]:[t]).flatMap(b=>[...b.matchAll(/<tr[^>]*>([\s\S]*?)(?=<tr[\s>]|<\/tr|<\/table|$)/gi)].map(l=>[...l[1].matchAll(/<t[dh]([^>]*)>([\s\S]*?)(?=<t[dh][\s>]|<\/t[dh]|$)/gi)].flatMap(c=>{const x=texto(ent(c[2].replace(/<br\s*\/?>/gi,' ').replace(/<[^>]+>/g,''))),k=+(/colspan\s*=\s*"?(\d+)/i.exec(c[1])?.[1]||1);return[x,...Array(Math.min(k,20)-1).fill('')]})));
const deXml=t=>[...t.matchAll(/<(?:\w+:)?Row\b[^>]*?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?Row>)/g)].map(l=>{const r=[];for(const c of(l[1]||'').matchAll(/<(?:\w+:)?Cell\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?Cell>)/g)){const i=/Index="(\d+)"/.exec(c[1]);if(i)while(r.length<+i[1]-1)r.push('');const d=/<(?:\w+:)?Data\b[^>]*Type="(\w+)"[^>]*>([\s\S]*?)<\/(?:\w+:)?Data>/.exec(c[2]||'');r.push(!d?'':d[1]==='Number'?+d[2]:d[1]==='DateTime'?d[2].slice(0,10):texto(ent(d[2].replace(/<[^>]+>/g,''))))}return r});

// ----- Excel novo e antigo
const FMTD=f=>/[dy]/i.test(f.replace(/"[^"]*"|\[[^\]]*\]|\\./g,''))&&!/[#0]/.test(f.replace(/"[^"]*"|\[[^\]]*\]/g,'')), DATAF=new Set([14,15,16,17,22]), serial=v=>v>=1&&v<8e4?iso(Math.floor(v)-25569):v;
const deXlsx=async z=>{const le=async n=>{const k=[...z.keys()].find(k=>k.toLowerCase()===n.toLowerCase());return k?decodifica(await z.get(k)()):''},A='(?:\\w+:)?',S=[...(await le('xl/sharedStrings.xml')).matchAll(new RegExp(`<${A}si\\b[^>]*>([\\s\\S]*?)</${A}si>`,'g'))].map(m=>texto(ent([...m[1].replace(new RegExp(`<${A}rPh[\\s\\S]*?</${A}rPh>`,'g'),'').matchAll(new RegExp(`<${A}t\\b[^>]*>([\\s\\S]*?)</${A}t>`,'g'))].map(x=>x[1]).join('')))),st=await le('xl/styles.xml'),F=new Map([...st.matchAll(/numFmtId="(\d+)"\s+formatCode="([^"]*)"/g)].map(m=>[+m[1],ent(m[2])])),xf=[...(new RegExp(`<${A}cellXfs[\\s\\S]*?</${A}cellXfs>`).exec(st)?.[0]||'').matchAll(new RegExp(`<${A}xf\\b[^>]*`,'g'))].map(m=>{const i=+(/numFmtId="(\d+)"/.exec(m[0])?.[1]||0);return DATAF.has(i)||F.has(i)&&FMTD(F.get(i))});
  const T=[];for(const k of[...z.keys()].filter(k=>/^xl\/worksheets\/sheet\d*\.xml$/i.test(k)).sort((a,b)=>(+a.match(/\d+/)||0)-(+b.match(/\d+/)||0))){const t=decodifica(await z.get(k)()),R=[];
    for(const l of t.matchAll(new RegExp(`<${A}row\\b[^>]*?(?:/>|>([\\s\\S]*?)</${A}row>)`,'g'))){const r=[];for(const c of(l[1]||'').matchAll(new RegExp(`<${A}c\\b([^>]*?)(?:/>|>([\\s\\S]*?)</${A}c>)`,'g'))){const e=/r="([A-Z]+)/.exec(c[1]);if(e){const i=[...e[1]].reduce((a,x)=>a*26+x.charCodeAt(0)-64,0)-1;while(r.length<i)r.push('')}
        const y=/\bt="(\w+)"/.exec(c[1])?.[1],v=new RegExp(`<${A}v\\b[^>]*>([\\s\\S]*?)</${A}v>`).exec(c[2]||'')?.[1],s=+(/\bs="(\d+)"/.exec(c[1])?.[1]??-1);
        r.push(y==='s'?S[+v]??'':y==='inlineStr'?texto(ent([...(c[2]||'').matchAll(new RegExp(`<${A}t\\b[^>]*>([\\s\\S]*?)</${A}t>`,'g'))].map(x=>x[1]).join(''))):v==null?'':y==='str'||y==='e'||y==='d'?texto(ent(v)):xf[s]?serial(+v):+v)}R.push(r)}T.push(R)}return T};
// o .xls antigo é um arquivo com pastas dentro, e a planilha é uma fila de registros
const deXls=b=>{const V=new DataView(b),U=new Uint8Array(b),u4=o=>V.getUint32(o,true),u2=o=>V.getUint16(o,true),SS=1<<u2(30),MS2=1<<u2(32),se=n=>512+n*SS+(SS===4096?3584:0),fat=[];
  const D=[];for(let i=0;i<109;i++){const s=u4(76+i*4);if(s<0xfffffffa)D.push(s)}let x=u4(68);while(x<0xfffffffa&&D.length<4e3){for(let i=0;i<SS/4-1;i++){const s=u4(se(x)+i*4);if(s<0xfffffffa)D.push(s)}x=u4(se(x)+SS-4)}
  for(const s of D)for(let i=0;i<SS/4;i++)fat.push(u4(se(s)+i*4));
  const corre=s=>{const L=[];while(s<0xfffffffa&&L.length<1e5){L.push(s);s=fat[s]}return L},junta2=(L,f,t)=>{const o=new Uint8Array(L.length*t);L.forEach((s,i)=>o.set(U.subarray(f(s),f(s)+t),i*t));return o},dir=junta2(corre(u4(48)),se,SS),dv=new DataView(dir.buffer),A={};let raiz=null;
  for(let o=0;o+128<=dir.length;o+=128){const k=dv.getUint16(o+64,true);if(!k)continue;let n='';for(let i=0;i<k-2;i+=2)n+=String.fromCharCode(dv.getUint16(o+i,true));const e={s:dv.getUint32(o+116,true),t:dv.getUint32(o+120,true)};if(dir[o+66]===5)raiz=e;else A[n.toLowerCase()]=e}
  if(A.encryptedpackage)throw Error('senha');const w=A.workbook||A.book;if(!w)throw Error('formato');let B;
  if(w.t<u4(56)){const mini=junta2(corre(raiz.s),se,SS),mf=[];for(const s of corre(u4(60)))for(let i=0;i<SS/4;i++)mf.push(u4(se(s)+i*4));const L=[];let s=w.s;while(s<0xfffffffa&&L.length<1e5){L.push(s);s=mf[s]}B=new Uint8Array(L.length*MS2);L.forEach((s,i)=>B.set(mini.subarray(s*MS2,(s+1)*MS2),i*MS2))}else B=junta2(corre(w.s),se,SS);
  B=B.subarray(0,w.t);const W=new DataView(B.buffer,B.byteOffset,B.length),g2=o=>W.getUint16(o,true),l1=new TextDecoder('windows-1252'),S=[],F=new Map,xf=[],T=[];let R=null,v8=true,p=0,falta=null;
  const str=(o,lb)=>{const n=lb?B[o]:g2(o);o+=lb?1:2;if(!v8)return l1.decode(B.subarray(o,o+n));const f=B[o++];if(f&8)o+=2;if(f&4)o+=4;let s='';if(f&1)for(let i=0;i<n;i++)s+=String.fromCharCode(g2(o+i*2));else s=l1.decode(B.subarray(o,o+n));return s},rk=v=>{let n;if(v&2)n=v>>2;else{const e=new DataView(new ArrayBuffer(8));e.setInt32(0,v&~3);n=e.getFloat64(0)}return v&1?n/100:n},poe=(l,c,v,x)=>{if(!R||l>65535||c>255)return;const r=R[l]??=[];while(r.length<c)r.push('');r[c]=typeof v==='number'&&x!=null&&xf[x]?serial(v):v};
  while(p+4<=B.length){const t=g2(p),n=g2(p+2),d=p+4;p=d+n;
    if(t===0x809){v8=g2(d)===0x600;if(g2(d+2)===0x10){R=[];T.push(R)}else if(g2(d+2)!==5)R=null}
    else if(t===0x2f)throw Error('senha');
    else if(t===0x41e){F.set(g2(d),str(d+2,!v8))}
    else if(t===0xe0){const i=g2(d+2);xf.push(DATAF.has(i)||F.has(i)&&FMTD(F.get(i)))}
    else if(t===0xfc){ // textos da planilha. Um texto pode continuar no registro seguinte
      const Q=[[d,d+n]];while(p+4<=B.length&&g2(p)===0x3c){const k=g2(p+2);Q.push([p+4,p+4+k]);p+=4+k}
      let q=0,o=Q[0][0]+8;const fim=()=>o>=Q[q][1],prox=()=>{q++;if(q<Q.length)o=Q[q][0]},n8=()=>{while(q<Q.length&&fim())prox();return B[o++]},n16=()=>n8()|n8()<<8;const tot=W.getUint32(d+4,true);
      for(let i=0;i<tot&&q<Q.length;i++){const k=n16();let f=n8(),rt=0,ex=0;if(f&8)rt=n16();if(f&4)ex=n16()|n16()<<16;let s='';for(let c=0;c<k&&q<Q.length;){if(fim()){prox();if(q>=Q.length)break;f=B[o++]&1|f&~1}if(f&1){s+=String.fromCharCode(B[o]|B[o+1]<<8);o+=2}else s+=l1.decode(B.subarray(o,++o));c++}let pu=rt*4+ex;while(pu>0&&q<Q.length){const r=Math.min(pu,Q[q][1]-o);o+=r;pu-=r;if(pu>0)prox()}S.push(texto(s))}}
    else if(t===0xfd)poe(g2(d),g2(d+2),S[W.getUint32(d+6,true)]??'');
    else if(t===0x204||t===0xd6)poe(g2(d),g2(d+2),texto(str(d+6)));
    else if(t===0x203)poe(g2(d),g2(d+2),W.getFloat64(d+6,true),g2(d+4));
    else if(t===0x27e)poe(g2(d),g2(d+2),rk(W.getInt32(d+6,true)),g2(d+4));
    else if(t===0xbd){const l=g2(d),c=g2(d+2);for(let i=0;i<(n-6)/6;i++)poe(l,c+i,rk(W.getInt32(d+4+i*6+2,true)),g2(d+4+i*6))}
    else if(t===6){if(g2(d+12)===0xffff){if(B[d+6]===0)falta=[g2(d),g2(d+2)]}else poe(g2(d),g2(d+2),W.getFloat64(d+6,true),g2(d+4))}
    else if(t===0x207&&falta){poe(...falta,texto(str(d)));falta=null}}
  return T.map(R=>Array.from(R,r=>r||[]))};

const qtdBanco=t=>{const c=chave(t);return BANCOS.some(b=>b[4].test(c))};
// ----- PDF. Os pedaços de texto viram linhas e palavras com o lugar de cada uma na página
const PRE=/^(?:[-+−]|r\$|[-+−]r\$|r\$[-+−]|\([+-]\))$/i, POS=/^(?:[dc]|db|cr|\([+-]\)|[-+−])$/i, NUM=/^[-+−(]?(?:r\$)?[-+−]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d\d\)?(?:[dc+−-]|db|cr|\([+-]\))?$/i;
const linhasPdf=pg=>{const P=[];for(const i of pg.it){if(!i.t.trim())continue;const k=i.t.length;for(const m of i.t.matchAll(/\S+/g))P.push({x0:i.x+i.w*m.index/k,x1:i.x+i.w*(m.index+m[0].length)/k,y:i.y,h:i.h||8,t:m[0]})}
  P.sort((a,b)=>a.y-b.y||a.x0-b.x0);const L=[];for(const p of P){const l=L.at(-1);if(l&&Math.abs(p.y-l.y)<=Math.max(1.5,Math.min(p.h,l.h)*.42))l.w.push(p);else L.push({y:p.y,h:p.h,w:[p]})}
  for(const l of L){l.w.sort((a,b)=>a.x0-b.x0);
    // pedaços colados são a mesma palavra
    const W=[];for(const p of l.w){const u=W.at(-1);if(u&&p.x0-u.x1<l.h*.09&&!(NUM.test(u.t)&&/^\d/.test(p.t))){u.t+=p.t;u.x1=Math.max(u.x1,p.x1)}else W.push({...p})}l.w=W}
  // duas colunas de lançamentos lado a lado, comum em fatura
  const I=[];for(const l of L)l.w.forEach((p,i)=>{if((/^\d\d\/\d\d(\/\d{2,4})?$/.test(p.t)||/^\d{1,2}$/.test(p.t)&&MN[chave(l.w[i+1]?.t||'').slice(0,3)])&&(!i||p.x0-l.w[i-1].x1>l.h))I.push([p.x0,l])});
  const G=[];for(const[x,l]of I.sort((a,b)=>a[0]-b[0])){const g=G.at(-1);if(g&&x-g.x<10)g.l.push(l);else G.push({x,l:[l]})}
  const g=G.filter(g=>g.l.length>2);for(let k=1;k<g.length;k++)if(g[k].x-g[0].x>pg.w*.3&&g[0].l.filter(l=>l.w.some(p=>NUM.test(p.t)&&p.x1<g[k].x)).length>2){const c=g[k].x-6,A=[],B=[];for(const l of L){const a=l.w.filter(p=>p.x0<c),b=l.w.filter(p=>p.x0>=c);if(a.length)A.push({...l,w:a});if(b.length)B.push({...l,w:b,col:1})}return[...A,...B]}
  return L};
const linhasTxt=t=>[{w:1e3,h:1e5,it:t.split(/\r?\n/).map((l,i)=>({x:0,y:i*10+10,w:l.length*5,h:8,t:l.replace(/\t/g,'    ')})).filter(i=>i.t.trim())}];
const valoresDe=(W,h)=>{const V=[],U=new Set;W.forEach((w,i)=>{if(!NUM.test(w.t)||U.has(i))return;let a=i,b=i,t=w.t;while(a>0&&PRE.test(W[a-1].t)&&!U.has(a-1)&&W[a].x0-W[a-1].x1<h*2.2)t=W[--a].t+t;const q=W[b+1];if(q&&POS.test(q.t)&&q.x0-W[b].x1<h*(/[-+−]/.test(q.t)&&!/\(/.test(q.t)&&W[b+2]?.4:1.6))t+=W[++b].t;const d=din(t,true);if(d){for(let k=a;k<=b;k++)U.add(k);V.push({x0:W[a].x0,x1:W[b].x1,d})}});return[V,W.filter((_,i)=>!U.has(i))]};
const dataEm=(W,i,ref)=>{for(let k=Math.min(6,W.length-i);k>0;k--){const t=chave(W.slice(i,i+k).map(w=>w.t).join(' '));if(SODATA.test(t)){const n=data(t,ref);if(n!=null)return[n,k,/\d{4}/.test(t)||/\d[-/.]\d+[-/.]\d/.test(t)]}}return null};
const ROT={data:'n',dia:'n',dt:'n',descricao:'x',historico:'x',lancamento:'x',lancamentos:'x',movimentacao:'x',movimentacoes:'x',estabelecimento:'x',detalhes:'x',detalhe:'x',transacao:'x',tipo:'x',valor:'v',valores:'v',credito:'c',creditos:'c',entrada:'c',entradas:'c',debito:'d',debitos:'d',saida:'d',saidas:'d',saldo:'s',saldos:'s',docto:'i',documento:'i',doc:'i',id:'i'};
const rotulos=l=>{const C=[];let k=0;l.w.forEach((w,i)=>{const t=chave(w.t).replace(/[^a-z]/g,''),p=ROT[t];if(p){C.push({p,x0:w.x0,x1:w.x1});k++}else if(/^\(?r\$\)?$|^\(?us\$\)?$/i.test(w.t)){if(C.length&&i&&w.x0-l.w[i-1].x1<l.h*1.2){C.at(-1).x1=w.x1;if(/us/i.test(w.t))C.at(-1).p='u'}k++}else if(/^(de|do|da|em|no|nº|n|nr|e|mov|contabil|sacavel|hora|reais|operacao|origem|ag|lote)$/.test(t)||!t)k++});
  for(let i=0;i+1<C.length;i++)if((C[i].p+C[i+1].p==='cd'||C[i].p+C[i+1].p==='dc')&&l.w.some(w=>w.t==='/'&&w.x0>=C[i].x0&&w.x1<=C[i+1].x1)){C[i]={p:'v',x0:C[i].x0,x1:C[i+1].x1};C.splice(i+1,1)}
  const tem=p=>C.some(c=>c.p===p);return C.length>1&&k>=l.w.length*.6&&(tem('n')||tem('x'))&&(tem('v')||tem('c')||tem('d')||tem('n')&&tem('s'))&&!l.w.some(w=>NUM.test(w.t))?C:null};
// na fatura, estas linhas se anulam entre si ou só explicam a de cima
const ANULA=/^(credito de atraso|saldo em atraso|encerramento de divida|juros de divida encerrada|saldo restante da fatura)/, EXPLICA=/^(brl|usd|eur) ?[\d.,]+ ?=|^conversao\b|^referente ao valor/, TRANSA=/^(transacoes|lancamentos|movimentacoes|compras e lancamentos|detalhamento|historico de)\b/;
const FORA=/^(pagina|pag\.?|folha)\s*:?\s*\d|^\d+ ?(de|\/) ?\d+$|ouvidoria|\bsac\b|central de (atendimento|relacionamento)|^--|atendimento 24|www\.|0800/;
const dePdf=(PG,ref,hj=hoje())=>{const o={mov:[],marcos:[],tot:{},cab:'',pdf:true},E=[],LS=PG.flatMap((p,k)=>linhasPdf(p).map(l=>({...l,k:k*2+(l.col||0)})));if(!LS.length)throw Error('imagem');
  // há PDF que grava os números com letras trocadas. Melhor avisar do que ler errado
  {let r=0,n=0;for(const l of LS)for(const w of l.w){if(NUM.test(w.t))n++;else if(/^[-+]?[\dA-Z%()+]*\d[\dA-Z%()+]*,[\dA-Z%()+]{2}$/.test(w.t)&&!/^\(?[-+]?\d/.test(w.t.replace(/[\d.,]/g,''))&&/[A-Z%()+]/.test(w.t.replace(/^\(|\)$/g,'')))r++}if(r>4&&r>n*.3)throw Error('embaralhado')}
  const linha=l=>l.w.map(w=>w.t).join(' '),geral=chave(LS.slice(0,60).map(linha).join('\n'))+'\n'+chave(LS.slice(-14).map(linha).join('\n')),pp=periodoDe(LS.slice(0,50).map(linha).join('\n'));if(pp&&pp[1]<=hj+40){o.per=pp;ref=Math.min(ref,Math.max(pp[1],pp[0]))}
  {const m=/(?:vencimento|vence em|vence|data de emissao|emitid[oa] em|gerad[oa] em|fechamento)[^\d]{0,60}(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{1,2} (?:de )?[a-z]{3,9}\.? (?:de )?\d{4})/.exec(chave(LS.slice(0,120).map(linha).join('\n'))),n=m&&data(m[1]);if(n&&!o.per&&n<=hj+45)ref=Math.min(ref,n)}
  const pc=()=>periodoCurto(LS.slice(0,80).map(linha).join('\n'),ref);
  o.cartao=/\bfatura\b/.test(geral)&&/vencimento|limite|pagamento minimo|melhor dia/.test(geral)&&!/saldo (anterior|do dia|inicial)[^\n]*conta|extrato (de|da|em) conta|conta corrente/.test(geral);
  if(o.cartao&&!o.per){const p=pc();if(p&&p[1]<=hj+40)o.per=p}
  let K=null,dia=null,sec=0,fut=false,ancora=0;
  for(let i=0;i<LS.length;i++){const l=LS[i],t=linha(l),q=chave(t),b=(k,x)=>E.push({k,y:l.y,h:l.h,g:l.k,...x});if(TRANSA.test(q)&&!FUTURO.test(q)){fut=false;if(o.cartao&&!l.w.some(w=>NUM.test(w.t))){b('H');continue}}
    let C=rotulos(l),pula=0;if(!C&&LS[i+1]&&LS[i+1].k===l.k&&LS[i+1].y-l.y<l.h*3){const j={...l,w:[...l.w,...LS[i+1].w].sort((a,b)=>a.x0-b.x0)};if(l.w.length<9&&LS[i+1].w.length<9){C=rotulos(j);if(C&&(rotulos(LS[i+1])||dataEm(LS[i+1].w,0,ref)))C=null;pula=C?1:0}}
    if(C){K=C;fut=false;sec=0;b('H');i+=pula;continue}
    if(!l.w.some(w=>NUM.test(w.t))&&periodoDe(t)&&l.w.length<24&&!/^\d\d\/\d\d(\/\d+)? \d\d\/\d\d/.test(q)){b('H');continue}
    if(FUTURO.test(q)&&l.w.length<12&&!l.w.some(w=>NUM.test(w.t))){fut=true;b('H');continue}if(fut)continue;
    const[V,W]=valoresDe(l.w,l.h);let D=dataEm(W,0,ref),j=0;const col=K?.find(c=>c.p==='n');if(D&&col&&W[0].x0>col.x1+14)D=null;
    if(!D&&col&&!(W[0]?.x0>col.x1+14)){j=W.findIndex(w=>w.x0<col.x1+4&&w.x1>col.x0-4);if(j>0)D=dataEm(W,j,ref);if(j<0)j=0}
    const R=D?[...W.slice(0,j),...W.slice(j+D[1])]:W,tx=R.map(w=>w.t).join(' '),qx=chave(tx);if(o.cartao&&(EXPLICA.test(qx)||!D&&/^[•·-] /.test(tx))){b('H');continue}
    const anula=o.cartao&&D&&V.length&&ANULA.test(qx);
    if(!anula&&D&&V.length&&/^saldo do dia|^saldo\b/.test(qx)||D&&!V.length&&!qx){dia=D[0];if(V.length)o.marcos.push({n:dia,v:real(V.at(-1).d),a:/anterior|inicial/.test(qx),q:'saldo do dia'});b('H',{n:dia});continue}
    if(D&&LINHATOTAL.test(qx)){dia=D[0];sec=/entrada|credito/.test(qx)?1:/saida|debito/.test(qx)?-1:0;b('H',{n:dia});continue}
    if(!V.length){if(/^(total de )?(entradas|creditos|recebimentos|depositos)$/.test(qx)){sec=1;b('H');continue}if(/^(total de )?(saidas|debitos|pagamentos|despesas)$/.test(qx)){sec=-1;b('H');continue}
      if(FORA.test(q)||/^\d\d:\d\d(:\d\d)?$/.test(q))continue;b('T',{t:tx,n:D?.[0]??null,x0:W[0]?.x0});if(D)dia=D[0];continue}
    if(LINHASALDO.test(qx)&&!/^saldo de |transferencia de saldo/.test(qx)&&!anula){if(D)dia=D[0];const s=K?.find(c=>c.p==='s'),v=s&&V.length>1?V.reduce((a,b)=>Math.abs(b.x1-s.x1)<Math.abs(a.x1-s.x1)?b:a):V.at(-1);o.marcos.push({n:D?D[0]:dia,v:real(v.d),a:/anterior|inicial/.test(qx),q:qx.replace(/\d+/g,'').trim()});soltos(o,t);b('H');continue}
    if(LINHATOTAL.test(qx)||/^rendimento liquido/.test(qx)||!D&&dia==null){soltos(o,t);if(/total de entradas/.test(qx))sec=1;else if(/total de saidas/.test(qx))sec=-1;b('H');continue}
    // cada valor vai para a coluna em que ele está alinhado
    const N=(K||[]).filter(c=>'vcds'.includes(c.p)),A={};if(N.length){const dist=(v,c)=>Math.min(Math.abs(v.x1-c.x1),Math.abs(v.x0-c.x0),Math.abs((v.x0+v.x1-c.x0-c.x1)/2));if(V.length===N.length)V.forEach((v,i)=>A[N[i].p]=v.d);else for(const v of V){const c=N.filter(c=>!A[c.p]).sort((a,b)=>dist(v,a)-dist(v,b))[0];if(c)A[c.p]=v.d}}
    else{A.v=(o.cartao?V.at(-1):V[0]).d;if(V.length>1&&!o.cartao)A.s=V.at(-1).d}
    let v=A.v;if(!v&&A.c?.[0])v=[A.c[0],A.c[1]<0?-1:1];if(!v&&A.d?.[0])v=[A.d[0],-1];
    if(D)dia=D[0];if(!v){if(A.s){o.marcos.push({n:dia,v:real(A.s),q:'coluna'});b('T',{t:tx,n:D?.[0]??null})}continue}if(!v[0])continue;
    const doc=K?.find(c=>c.p==='i'),tt=R.filter(w=>!(doc&&/^[\d.\/-]+$/.test(w.t)&&w.x0<doc.x1+12&&w.x1>doc.x0-12)).map(w=>w.t).join(' ');
    b('M',{n:D?.[0]??null,d:dia,v,b:A.s?real(A.s):null,t:tt,sec,z:anula,x0:R.find(w=>/[a-z]/i.test(w.t))?.x0,x1:V.find(z=>z.d===v||z.d[0]===v[0])?.x1??V[0].x1})}
  // linha com valor e sem data só vale se estiver alinhada com os outros lançamentos
  const M=E.filter(e=>e.k==='M'),com=M.filter(e=>e.n!=null),porData=com.length>=M.length*(o.cartao?.4:.75);if(porData){const X=com.map(e=>e.x1);for(const e of M)if(e.n==null&&!X.some(x=>Math.abs(x-e.x1)<5)){e.k='H'}else if(e.n==null&&o.cartao)e.k='H'}
  // textos soltos pertencem ao lançamento mais perto. Empate segue o costume do extrato
  const antes=E.some((e,i)=>e.k==='T'&&e.n!=null&&e.t&&E.slice(i+1,i+4).some(x=>x.k==='M'&&x.n==null&&x.g===e.g));
  for(let i=0;i<E.length;i++){if(E[i].k!=='T')continue;let j=i;while(E[j+1]?.k==='T'&&E[j+1].g===E[i].g)j++;const T=E.slice(i,j+1),a=E[i-1]?.k==='M'&&E[i-1].g===E[i].g?E[i-1]:null,z=E[j+1]?.k==='M'&&E[j+1].g===E[i].g?E[j+1]:null;let c=-1;
    const S=[a,...T,z],gap=k=>S[k+1].y-S[k].y;if(a&&z){let mx=-1;for(let k=0;k<S.length-1;k++){const g=gap(k)+(T[k]?.n!=null?1e3:0);if(g>mx+.6||!antes&&Math.abs(g-mx)<=.6){mx=Math.max(mx,g);c=k}}}else if(a)c=T.length;else if(z)c=0;
    T.forEach((t,k)=>{const d=a&&(!z||k<c)?a:z&&(!a||k>=c)?z:null;if(!d||Math.abs(d.y-t.y)>t.h*(4+2.6*T.length))return;if(o.cartao&&(d!==a||Math.abs((t.x0??0)-(d.x0??0))>14||t.y-d.y>t.h*(2.6+1.8*k)))return;t.at=true;if(d===z){d.pre=(d.pre?d.pre+' ':'')+t.t;if(t.n!=null&&d.n==null)d.d=t.n}else{if(!texto(d.t))d.vaz=true;d.t+=' '+t.t}});i=j}
  for(const e of E)if(e.k==='M'&&(e.n!=null||/[a-z]{2}/i.test((e.pre||'')+e.t)))o.mov.push({n:e.d,v:e.v[0]*(e.v[1]||e.sec||1),s:e.v[1]||e.sec,t:texto([e.pre,e.t].map(texto).filter(Boolean).join(e.vaz?' ':' - ')),b:e.b,...e.z?{z:1}:{}});
  {const Z=o.mov.filter(m=>m.z);if(Z.length&&Math.abs(soma(Z.map(m=>m.v)))<.035)o.mov=o.mov.filter(m=>!m.z)}
  if(o.cartao){o.antF=[];o.totF=[];for(const l of LS){const q=chave(linha(l)),k=/^(total d[ae] |saldo d[ae] )?(fatura|saldo) anterior\b/.test(q)?'antF':/^(total a pagar|(valor )?total (desta|da|dessa) fatura|saldo (desta|da|dessa) fatura)\b/.test(q)?'totF':'';if(k){const V=valoresDe(l.w,l.h)[0];if(V.length===1)o[k].push(real(V[0].d))}}o.fats=[];LS.forEach((l,i)=>{const q=chave(linha(l));if(!/total|valor da (sua )?fatura|compras/.test(q))return;for(const m of[l,LS[i+1]?.k===l.k?LS[i+1]:null,LS[i+2]?.k===l.k?LS[i+2]:null])if(m&&(m===l||!valoresDe(l.w,l.h)[0].length))for(const v of valoresDe(m.w,m.h)[0])if(v.d[0]>1)o.fats.push(v.d[0])})}
  const ML=new Set(E.filter(e=>e.k==='M'||e.at).map(e=>e.g+'|'+e.y)),fora1=l=>!ML.has(l.k+'|'+l.y);o.cab=[...LS.slice(0,70),...LS.slice(-14)].filter(fora1).map(linha).join('\n');if(!qtdBanco(o.cab))o.cab=LS.filter(fora1).map(linha).join('\n');o.K=K;return o};

// ----- conferência. O saldo do próprio extrato diz se tudo foi lido, e diz o sinal quando ele não vem escrito
const confere=(o,ref)=>{let M=o.mov;o.conf=null;o.semSinal=0;if(!M.length)return o;
  // em fatura, o normal é a compra, então o sinal mais comum é o de gasto
  if(o.cartao){const pg=m=>/^(\w+ - )?(pagamento|pagto|pgto|inclusao de pagamento)/.test(chave(m.t)),neg=M.filter(m=>m.v<0).length,pos=M.length-neg,Pg=M.filter(pg),inv=o.ia&&neg?false:o.ofx&&M.some(m=>m.y<0)?M.some(m=>m.y<0&&m.v>0):Pg.some(m=>m.s)?Pg.filter(m=>m.v<0).length*2>Pg.length:neg===pos?/title\|amount/.test(o.sig||'')||!neg:neg<pos;if(inv)for(const m of M)m.v=-m.v;
    const F=[...o.fats||[],...o.tot.fat?[Math.abs(o.tot.fat)]:[]],s=cent(-soma(M.filter(m=>!pg(m)).map(m=>m.v))),c=cent(-soma(M.filter(m=>m.v<0).map(m=>m.v)));const g=soma(M.map(m=>m.v)),tem=o.antF?.length&&o.totF?.length,fecha=tem&&o.antF.some(a=>o.totF.some(b=>Math.abs(Math.abs(a)-g-b)<.035));if(F.length||tem)o.conf=fecha||F.some(f=>igual(f,s)||!tem&&igual(f,c))?{ok:true,como:'fatura',R:[]}:null;return o}
  const P=[];for(let i=0;i+1<M.length;i++)if(M[i].b!=null&&M[i+1].b!=null)P.push(i);let ord=0;
  if(P.length&&P.length>=(M.length-1)*.5){const dif=(i,d)=>d>0?M[i+1].b-M[i].b:M[i].b-M[i+1].b,k=(i,d)=>d>0?i+1:i,q=d=>P.filter(i=>igual(Math.abs(dif(i,d)),Math.abs(M[k(i,d)].v))).length,u=q(1),w=q(-1);
    if(Math.max(u,w)>=P.length*.6){ord=u>=w?1:-1;const R=[];for(const i of P){const m=M[k(i,ord)],d=dif(i,ord);if(!m.s&&igual(Math.abs(d),Math.abs(m.v)))m.v=Math.sign(d)*Math.abs(m.v),m.s=Math.sign(d);if(!igual(d,m.v))R.push([m,cent(d-m.v)])}
      // sinal que falta no lançamento mais antigo
      const a=ord>0?M[0]:M.at(-1),i0=o.marcos.find(x=>x.a)?.v??o.tot.ini;if(!a.s&&i0!=null&&igual(Math.abs(a.b-i0),Math.abs(a.v))){a.v=a.b-i0;a.s=Math.sign(a.v)}
      o.conf={ok:!R.length,como:'saldo',R}}else{const Q=new Map;let k=true;for(const m of M)if(m.b!=null){if(Q.has(m.n)&&!igual(Q.get(m.n),m.b))k=false;Q.set(m.n,m.b)}if(k&&Q.size>1)for(const[n,v]of Q)o.marcos.push({n,v,q:'coluna do dia'});for(const m of M)m.b=null}}
  // sem sinal escrito, o texto diz. Se só o que sai tem sinal, o resto entrou
  const temNeg=M.some(m=>m.s<0);for(const m of M)if(!m.s){const q=chave(m.t),a=SAI.test(q),b=VEM.test(q);if(temNeg)m.v=Math.abs(m.v);else if(b&&!a)m.v=Math.abs(m.v);else if(a&&!b)m.v=-Math.abs(m.v);else{m.u=1;o.semSinal++}}
  const d0=Math.min(...M.map(m=>m.n)),d1=Math.max(...M.map(m=>m.n)),S=(a,b)=>soma(M.filter(m=>m.n>a&&m.n<=b).map(m=>m.v)),linhaB=new Map;
  if(ord)for(const m of ord>0?M:[...M].reverse())if(m.b!=null)linhaB.set(m.n,m.b);
  const ant=o.marcos.filter(x=>x.a).slice(0,1).map(x=>[Math.min(x.n??d0-1,d0-1),x.v]);if(!ant.length&&o.tot.ini!=null)ant.push([d0-1,o.tot.ini]);
  const fim=o.fim?[[Math.max(o.fim.n??d1,d1),o.fim.v]]:o.tot.fim!=null?[[Math.max(o.per?.[1]??d1,d1),o.tot.fim]]:[];
  // saldos por dia. Cada nome de saldo é testado à parte, porque bloqueado e disponível não somam
  const G=new Map;for(const x of o.marcos)if(!x.a&&x.n!=null){const k=x.q||'';if(!G.has(k))G.set(k,new Map);G.get(k).set(x.n,x.v)}
  let bom=null;for(const g of[...G.values(),linhaB,new Map]){const B=[...new Map([...ant,...g,...(g.size&&!ant.length?[]:fim)])].sort((a,b)=>a[0]-b[0]);if(B.length<2)continue;const R=[];let k=0;for(let i=1;i<B.length;i++){const d=cent(B[i][1]-B[i-1][1]-S(B[i-1][0],B[i][0]));if(Math.abs(d)<.006)k++;else R.push([B[i-1][0]+1,B[i][0],d])}const cobre=S(B[0][0],B.at(-1)[0])&&M.filter(m=>m.n>B[0][0]&&m.n<=B.at(-1)[0]).length/M.length,nota=k/(B.length-1)+cobre*.5;if(!bom||nota>bom.nota)bom={k,n:B.length-1,R,nota,cobre,ult:B.at(-1)}}
  if(bom&&bom.k>=bom.n*.5&&!(o.conf?.ok&&bom.R.length))o.conf={ok:!bom.R.length,como:'saldo',R:bom.R,cobre:bom.cobre};else if(bom&&bom.n===1&&!o.conf)o.conf={ok:false,como:'saldo',R:bom.R};
  if(bom?.ult)o.ult=bom.ult;
  const e=cent(soma(M.filter(m=>m.v>0).map(m=>m.v))),s=cent(-soma(M.filter(m=>m.v<0).map(m=>m.v)));
  if(!o.conf?.ok&&(o.tot.e!=null||o.tot.s!=null)){const k=(o.tot.e==null||igual(o.tot.e,e))&&(o.tot.s==null||igual(o.tot.s,s));if(k||!o.conf)o.conf={ok:k,como:'totais',R:k?[]:[[d0,d1,cent((o.tot.e??e)-e-((o.tot.s??s)-s))]]}}
  return o};

const SIGB=[[/^data\|valor\|identificador\|descricao/,'nubank'],[/^date\|(category\|)?title\|amount/,'nubank'],[/^data lancamento\|historico\|descricao\|valor\|saldo/,'inter'],[/^data lancamento\|data contabil\|titulo\|descricao\|entrada/,'c6'],[/^data( de compra)?\|nome (no )?cartao\|final (do )?cartao/,'c6'],[/^conta\|data mov\|nr doc\|historico\|valor\|deb cred/,'caixa'],[/^release date\|transaction type/,'mercadopago'],[/^data\|lancamento\|detalhes\|n.? ?documento\|valor/,'bb'],[/^data\|dependencia origem\|historico/,'bb'],[/^codigo da transacao\|data\|tipo\|descricao\|valor/,'pagbank'],[/^data\|hora\|tipo\|origem \/ destino/,'picpay'],[/^data\|historico\|docto\.\|credito/,'bradesco']];
const qualBanco=(o,nome)=>{const cod=t=>t&&BANCOS.find(b=>b[2].split(' ').includes(String(t).replace(/\D/g,'').replace(/^0+(?=\d)/,'').padStart(3,'0')))?.[0];
  if(o.ofx){const b=cod(o.ofx.banco)||bancoEm(limpa(o.ofx.org))||cod(o.ofx.fid);if(b)return b}for(const[r,b]of SIGB)if(o.sig&&r.test(o.sig))return b;
  const c=chave(o.cab),N=new Map,mais=(b,k)=>N.set(b,(N.get(b)||0)+k);for(const m of o.cab.matchAll(/(\d{2})\.(\d{3})\.(\d{3})\/\d{4}/g)){const b=BANCOS.find(b=>b[3].split(' ').includes(m[1]+m[2]+m[3]));if(b)mais(b[0],4)}
  for(const b of BANCOS)mais(b[0],Math.min(4,[...c.matchAll(new RegExp(b[4].source,'g'))].length)+(new RegExp(`\\b(www\\.)?${b[0]}\\.com`).test(c)?3:0));
  const a=nome.toLowerCase();for(const b of BANCOS)if(b[4].test(limpa(a).replace(/[_.-]+/g,' ')))mais(b[0],3);if(/^nu_\d/i.test(nome))mais('nubank',5);
  const L=[...N].filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]);if(!L.length)return null;if(L[0][0]==='xp')for(const k of['rico','clear'])if(N.get(k))return k;return L[0][0]};

// ----- o que fica guardado. Sai documento, agência, conta e hora, fica o tipo, o nome e o banco
const enxuga=(t,cartao)=>texto(t).replace(/^((?:iof|estorno|juros|multa) d[eoa]) ["“](.+?)["”]?$/i,'$1 $2').replace(/^(\d\d\/\d\d(\/\d{2,4})?\s+)+/,'').replace(cartao?/$^/:/\s?\b\d\d\/\d\d(\/\d{2,4})?\b|(?<=[a-z])\d\d\/\d\d$/gi,' ').replace(/[•*]{2,}\s*\d{4}\b/g,' ').replace(/\b(des|rem|fav):\s*/gi,'- ').replace(/:? ?["“”]/g,' - ').replace(/^(\d{3,6}\s+)+(?=[a-z])/i,'').replace(/[•*.x]{2,3}\.?\d{3}\.\d{3}-?[•*x]{0,2}/gi,' ').replace(/\b\d{2}\.\d{3}\.\d{3}\/\d{4} ?- ?\d ?\d\b|\b\d{3}\.\d{3}\.\d{3} ?- ?\d ?\d\b/g,' ').replace(/ag[êe]ncia:? ?[\d-]+( ?\/)?|\bag:? ?\d{3,5}\b|conta:? ?[\d.]+-?[\dxX]?\b/gi,' ').replace(/\(\d{3,4}\)/g,' ').replace(/\bcp ?: ?\d+-?/gi,'').replace(/\b[\da-f]{8}-[\da-f-]{20,}\b|\b(?=[a-z\d]*\d)[a-z\d]{20,}\b/gi,' ').replace(/\b\d\d\/\d\d(?=\s+\d\d:\d\d)/g,' ').replace(/\b\d\d:\d\d(:\d\d)?\b|\b\d\dh\d\d(min\d*)?\b/g,' ').replace(/\b\d{7,}(-\d)?\b/g,' ').replace(/\s*\(transfer[êe]ncia (enviada|recebida)\)/i,'').replace(/\s*-(\s*-)+\s*/g,' - ').replace(/^[\s\-–:|]+|[\s\-–:|]+$/g,'').replace(/\s+/g,' ').slice(0,200);

// o banco do outro lado já ficou anotado, então o nome comprido dele sai do texto
const semBanco=t=>{const P=t.split(' - ');return P.filter((p,i)=>i<2||!(bancoEm(limpa(p))||/^(bco|banco|cc|coop\w*)\b|\b(s\.?a\.?|ip|ltda\.?|scd|scfi)$/i.test(p.trim()))).join(' - ').slice(0,80)};
// ----- entrada. Descobre o formato pelo começo do arquivo, sem depender do nome
const zipDe=b=>{const v=new DataView(b),u=new Uint8Array(b),f=new Map;let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('formato');let p=v.getUint32(e+16,true);
  for(let i=v.getUint16(e+10,true);i--&&f.size<5e3;){const fl=v.getUint16(p+8,true),met=v.getUint16(p+10,true),tam=v.getUint32(p+20,true),n=v.getUint16(p+28,true),o=v.getUint32(p+42,true),nome=decodifica(u.slice(p+46,p+46+n));if(!nome.endsWith('/'))f.set(nome,async()=>{if(fl&1)throw Error('senha');const q=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),d=u.slice(q,q+tam);return met?new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():d.buffer});p+=46+n+v.getUint16(p+30,true)+v.getUint16(p+32,true)}return f};
// número da parcela, como 2 em Parcela 2/3
const parcela=t=>{const m=/(?<![\d/,.])0*(\d{1,2}) ?(?:\/|\bde\b) ?0*(\d{1,2})(?![\d/,.])/.exec(t||'');return m&&+m[1]>0&&+m[1]<=+m[2]&&+m[2]>1?+m[1]:0};
const fecha1=(o,nome,ref,hj=hoje())=>{confere(o,ref);const K=o.marcos.filter(x=>x.n!=null&&!x.a).map(x=>x.n);
  // da segunda parcela em diante, a fatura pode trazer o dia da compra, de meses antes. Esse dia não diz que a fatura começa lá
  const D=[...(o.cartao?o.mov.filter(m=>parcela(enxuga(m.t,true))<2):o.mov).map(m=>m.n),...K],z=Math.max(...o.mov.map(m=>m.n),...K),a=D.length?Math.min(...D):z;const p=o.per||periodoDe(o.cab)||periodoNome(nome);
  // o período escrito vale quando combina com os lançamentos. Senão, o extrato vai até o fim do mês que já tinha acabado
  const q=p&&(!D.length||p[0]<=a+1&&p[1]>=z-1&&(o.cartao&&o.per===p||p[1]-z<120&&a-p[0]<120));o.de=q?p[0]:dom(a)<=5?iniMes(iso(a).slice(0,7)):a;o.ate=Math.min(q?Math.max(p[1],z):Math.max(z,Math.min(fimMes(iso(z).slice(0,7)),ref)),Math.max(hj,z));
  o.banco=qualBanco(o,nome);o.mov=o.mov.filter(m=>m.n<=hj+1&&Math.abs(m.v)>=.005).map(m=>{const z=o.cartao?null:bancoEm(limpa(m.t));return{n:m.n,v:cent(m.v),t:semBanco(enxuga(m.t,o.cartao)),...z?{o:z}:{},...m.k?{k:m.k}:{},...m.id?{id:m.id}:{},...m.u?{u:1}:{}}});o.nome=nome;
  // de que dia a que dia o arquivo garante que tem tudo. Fora disso ele só soma, porque o começo e o fim foram supostos
  const c=q?[o.de,o.ate]:[a,Math.min(z,o.ate)];if(c[0]>o.de||c[1]<o.ate||o.mov.some(m=>m.n<o.de))o.certo=c;return o};
const serve=o=>o&&o.mov.length>0;
// só vale perguntar as colunas quando há linhas com data e valor. Sem elas, ou o extrato está vazio ou não é extrato
const naoSei=R=>{const n=R.filter(r=>{const C=r.map(c=>typeof c==='string'?c.trim():c).filter(c=>c!==''&&c!=null),i=C.findIndex(c=>data(c)!=null);return i>=0&&C.some((c,k)=>k!==i&&din(c,typeof c!=='number')!=null)}).length,e=Error(n?'colunas':R.some(r=>{const T=r.map(c=>chave(texto(c)));return T.some(c=>/^data\b|\bdata$|^date$/.test(c))&&T.some(c=>/valor|montante|amount|credito|debito|entrada|saida|historico|descricao/.test(c))})?'semmov':'formato');if(n)e.R=R;return e};
const tabelas=(T,nome,ref,hj)=>{const L=[];for(const R of T){const o=deTabela(R,ref,null,hj);if(!serve(o))continue;const u=L.find(x=>x.sig===o.sig&&x.cartao===o.cartao);if(!u){o.linhas=R;L.push(o);continue}for(const x of o.marcos)u.marcos.push(x);u.mov.push(...o.mov);u.cab+=o.cab;u.tot={}}if(!L.length)throw naoSei(T.sort((a,b)=>b.length-a.length)[0]||[]);return L.map(o=>fecha1(o,nome,ref,hj))};
// o leitor de PDF só é baixado quando faz falta. Depois disso funciona sem internet
const pdfTexto=async(b,senha)=>{const w=new URL('pdf/pdf.worker.min.js',document.baseURI).href;let P;try{const[p,r]=await Promise.all([import(new URL('pdf/pdf.min.js',document.baseURI).href),fetch(w)]);if(!r.ok)throw 0;await r.arrayBuffer();P=p}catch{throw Error('rede')}P.GlobalWorkerOptions.workerSrc=w;let d;try{d=await P.getDocument({data:new Uint8Array(b),password:senha||undefined,verbosity:0,useWorkerFetch:false,useWasm:false}).promise}catch(e){throw Error(e?.name==='PasswordException'?senha?'senhaerrada':'senha':e?.name==='InvalidPDFException'?'formato':'pdf')}
  const R=[];if(d.numPages>2e3)throw Error('pdf');for(let i=1;i<=d.numPages;i++){const p=await d.getPage(i),v=p.getViewport({scale:1}),c=await p.getTextContent();R.push({w:v.width,h:v.height,it:c.items.filter(x=>x.str&&Math.abs(x.transform[1])<.01).map(x=>({t:x.str,x:x.transform[4],y:v.height-x.transform[5],w:x.width,h:x.height||Math.abs(x.transform[3])}))})}await d.loadingTask?.destroy?.();return R};
const doPdf=(PG,nome,ref,hj)=>{const o=dePdf(PG,ref,hj);if(!serve(o))throw naoSei(PG.flatMap(p=>linhasPdf(p)).filter(l=>l.w.some(w=>NUM.test(w.t))||/data/i.test(l.w.map(w=>w.t).join(' '))).slice(0,400).map(l=>{const[V,W]=valoresDe(l.w,l.h),D=dataEm(W,0,ref);return D||V.length?[D?iso(D[0]):'',W.slice(D?D[1]:0).map(w=>w.t).join(' '),...V.map(v=>real(v.d))]:l.w.map(w=>w.t)}));return[fecha1(o,nome,ref,hj)]};
// o extrato que a IA copiou de um print. Só vale o período dos lançamentos, ou o que ela disse, se combinar. Nenhum dia é garantido inteiro
const deIa=(o,nome,ref,hj)=>{const N=o.mov.map(m=>m.n),a=Math.min(...N),z=Math.max(...N),[p,q]=o.per;o.per=[Math.max(Math.min(p??a,a),a-45),Math.min(Math.max(q??z,z),z+45)];fecha1(o,nome,ref,hj);o.banco=o.b||null;o.certo=[o.ate+1,o.de-1];return o};
const abre=async(f,senha,lePdf=pdfTexto,hj=hoje())=>{const b=await f.arrayBuffer(),u=new Uint8Array(b),nome=(f.name||'').replace(/^.*[\\/]/,''),ref=Math.min(hj,f.lastModified>1e12?diaDo(f.lastModified):hj);if(!u.length)throw Error('vazio');
  const c=String.fromCharCode(...u.subarray(0,1100)),h=c.slice(0,4);
  if(c.includes('%PDF'))return{L:doPdf(await lePdf(b,senha),nome,ref,hj)};
  if(h==='PK\x03\x04'){const z=zipDe(b),N=[...z.keys()];if(N.some(n=>/^xl\/workbook/i.test(n)))return{L:tabelas(await deXlsx(z),nome,ref,hj),xlsx:b};
    const L=[];for(const n of N)if(!/^__macosx|\/\./i.test(n)&&/\.(csv|txt|ofx|ofc|qif|xls|xlsx|pdf|html?|xml)$/i.test(n)){const r=await abre(new File([await z.get(n)()],n,{lastModified:f.lastModified}),senha,lePdf,hj);L.push(...r.L||[])}if(!L.length)throw Error('formato');return{L}}
  if(u[0]===0xd0&&u[1]===0xcf&&u[2]===0x11)return{L:tabelas(deXls(b),nome,ref,hj)};
  if(h.startsWith('\xff\xd8')||h==='\x89PNG'||h==='GIF8'||h==='RIFF'||/^....ftyp/.test(c.slice(0,8)))throw Error('foto');
  const t=decodifica(b);if(/^\s*[{[]/.test(t))try{return{json:JSON.parse(t)}}catch{}if(/^\s*PAT1\./.test(t))return{texto:t};
  {const r=leIa(t,hj);if(r&&(r.P.length||r.E.length))return{L:r.E.map(o=>deIa(o,nome,ref,hj)).filter(serve),ia:r}}
  if(/<OF[XC]>|^\s*OFXHEADER/im.test(t)){const L=deOfx(t);if(!L.length)throw Error('semmov');return{L:L.map(o=>fecha1(o,nome,ref,hj))}}
  if(/^!type:/im.test(t)){const L=deQif(t);if(!L.length)throw Error('semmov');return{L:L.map(o=>fecha1(o,nome,ref,hj))}}
  if(/<(\w+:)?Workbook[\s>]/.test(t)&&/<(\w+:)?Row/.test(t))return{L:tabelas([deXml(t)],nome,ref,hj)};
  if(/<(table|tr|html)[\s>]/i.test(t))return{L:tabelas([deHtml(t)],nome,ref,hj)};
  const R=linhasTexto(t);let e=null;if(R)try{return{L:tabelas([R],nome,ref,hj)}}catch(x){e=x}
  try{return{L:doPdf(linhasTxt(t),nome,ref,hj)}}catch(x){throw e||(x.message==='imagem'?Error('formato'):x)}};
// a pessoa disse o que é cada coluna
const comColunas=(R,P,nome,hj=hoje())=>{const o=deTabela(R,hj,P,hj);return serve(o)?[fecha1(o,nome,hj,hj)]:null};
return{abre,comColunas,parcela,chave,texto,din,data,periodoDe,periodoNome,real,cent,_:{deTabela,linhasTexto,decodifica,deOfx,dePdf,linhasPdf,deXls,deXlsx,deHtml,deXml,enxuga,papel,zipDe,cabecalho,confere,pdfTexto}}})();

// ---------- para onde o dinheiro vai. Cada movimento ganha um tipo e, se for gasto, uma categoria
const CATS={comer:['Comer fora','talher'],mercado:['Mercado','carrinho'],transporte:['Transporte','carro'],compras:['Compras','sacola'],casa:['Casa e contas','casa'],saude:['Saúde e beleza','cuidar'],lazer:['Lazer','ingresso'],musica:['Música','musica'],assinaturas:['Assinaturas','repete'],educacao:['Educação','livro'],viagem:['Viagem','aviao'],pets:['Pets','pata'],doacoes:['Doações','coracao'],pessoas:['Pix para pessoas','pessoa'],cartao:['Fatura do cartão','cartao'],boletos:['Boletos','boleto'],saque:['Saques','notas'],tarifas:['Taxas e impostos','porcento'],outros:['Outros','outros'],fora:['Não é gasto','fora']};
// marcas conhecidas. Vale a primeira que aparece no texto
const MARCAS=[[/uber ?\*? ?eats/,'Uber Eats','comer'],[/\buber\b|\buber ?rides/,'Uber','transporte'],[/\b99 ?food/,'99Food','comer'],[/\b99 ?(pop|app|taxi|tecnologia|\*)|^99\b(?! ?pay)|\bdlo?\*? ?99\b/,'99','transporte'],[/cabify/,'Cabify','transporte'],[/ifood ?clube?\b|clube ?ifood/,'Clube iFood','assinaturas'],[/ifood|\bifd\b|\bif ?\*/,'iFood','comer'],[/\brappi\b/,'Rappi','comer'],[/aiqfome/,'aiqfome','comer'],[/\bkeeta\b/,'Keeta','comer'],
[/mc ?donald|arcos dourados|\bmequi\b/,"McDonald's",'comer'],[/burger king|\bbk brasil|\bzamp\b/,'Burger King','comer'],[/outback/,'Outback','comer'],[/starbucks/,'Starbucks','comer'],[/\bsubway\b/,'Subway','comer'],[/\bhabibs?\b|habib s/,"Habib's",'comer'],[/spoleto/,'Spoleto','comer'],[/giraffas/,'Giraffas','comer'],[/\bmadero\b/,'Madero','comer'],[/coco bambu/,'Coco Bambu','comer'],[/china in box/,'China in Box','comer'],[/domino.?s/,"Domino's",'comer'],[/pizza hut/,'Pizza Hut','comer'],[/mania de churrasco/,'Mania de Churrasco','comer'],[/cacau show/,'Cacau Show','comer'],[/kopenhagen/,'Kopenhagen','comer'],[/\blindt\b/,'Lindt','comer'],[/havanna/,'Havanna','comer'],[/\bofner\b/,'Ofner','comer'],[/rei do mate/,'Rei do Mate','comer'],[/firehouse/,'Firehouse Subs','comer'],[/\bkfc\b/,'KFC','comer'],[/bacio di latte/,'Bacio di Latte','comer'],[/\boakberry\b/,'Oakberry','comer'],
[/carrefour/,'Carrefour','mercado'],[/pao de acucar/,'Pão de Açúcar','mercado'],[/\bassai\b/,'Assaí','mercado'],[/atacadao/,'Atacadão','mercado'],[/sam.?s club/,"Sam's Club",'mercado'],[/\boxxo\b/,'OXXO','mercado'],[/hortifruti/,'Hortifruti','mercado'],[/st\.? ?marche/,'St Marche','mercado'],[/minuto pa\b/,'Minuto Pão de Açúcar','mercado'],[/\boba hortifr/,'Oba','mercado'],
[/amazon ?(prime|video|music|kindle)|prime ?video|amazonprime/,'Amazon Prime','assinaturas'],[/amazon|amzn/,'Amazon','compras'],[/\bmeli ?(mais\b|\+)/,'Meli+','assinaturas'],[/mercado ?livre|mercadolivre|\bmeli\b/,'Mercado Livre','compras'],[/pix marketplace/,'Mercado Pago','compras'],[/shopee|\bshpp\b/,'Shopee','compras'],[/pagseguro inter(national|net)/,'PagSeguro','compras'],[/magazine luiza|\bmagalu\b(?! ?pag)/,'Magalu','compras'],[/americanas/,'Americanas','compras'],[/casas bahia/,'Casas Bahia','compras'],[/\bshein\b/,'Shein','compras'],[/aliexpress|alipay/,'AliExpress','compras'],[/\btemu\b/,'Temu','compras'],[/\bkabum\b/,'KaBuM','compras'],[/kalunga/,'Kalunga','compras'],[/\brenner\b/,'Renner','compras'],[/riachuelo/,'Riachuelo','compras'],[/\bc ?& ?a\b|\bcea (modas|brasil)/,'C&A','compras'],[/\bh ?& ?m\b/,'H&M','compras'],[/\bzara\b/,'Zara','compras'],[/decathlon/,'Decathlon','compras'],[/centauro/,'Centauro','compras'],[/netshoes/,'Netshoes','compras'],[/\bminiso\b/,'Miniso','compras'],[/imaginarium/,'Imaginarium','compras'],[/\bdaiso\b/,'Daiso','compras'],[/boticario/,'O Boticário','compras'],[/sephora/,'Sephora','compras'],[/ri happy/,'Ri Happy','compras'],[/fast ?shop/,'Fast Shop','compras'],[/\bpagali\b/,'Pagali','compras'],
[/netflix/,'Netflix','assinaturas'],[/spotify/,'Spotify','assinaturas'],[/youtube/,'YouTube','assinaturas'],[/disney ?(plus|\+)|\bdisney\b/,'Disney+','assinaturas'],[/\bhbo ?(max)?\b|\bmax\.com|help\.?max/,'Max','assinaturas'],[/globoplay/,'Globoplay','assinaturas'],[/paramount/,'Paramount+','assinaturas'],[/deezer/,'Deezer','assinaturas'],[/apple[. ]?com ?\/? ?bill|\bitunes\b|icloud/,'Apple','assinaturas'],[/google ?\*? ?(one|storage|play|youtube|cloud)|^google\b/,'Google','assinaturas'],[/chatgpt|openai/,'ChatGPT','assinaturas'],[/anthropic|claude\.?ai/,'Claude','assinaturas'],[/\bcanva\b/,'Canva','assinaturas'],[/\badobe\b/,'Adobe','assinaturas'],[/duolingo (english )?test/,'Duolingo English Test','educacao'],[/duolingo/,'Duolingo','assinaturas'],[/crunchyroll/,'Crunchyroll','assinaturas'],
[/\binpark\b/,'Inpark','transporte'],[/pare ?bem/,'PareBem','transporte'],[/estapar|\bzul digital/,'Estapar','transporte'],[/sem parar/,'Sem Parar','transporte'],[/\bveloe\b/,'Veloe','transporte'],[/conect ?car/,'ConectCar','transporte'],[/autopass/,'Cartão TOP','transporte'],[/^metro\b|metrosp|\bcptm\b/,'Metrô e trem','transporte'],[/sptrans|bilhete unico/,'Bilhete Único','transporte'],[/^ipiranga\b|\bposto\b.*\bipiranga\b/,'Ipiranga','transporte'],[/\bshell\b/,'Shell','transporte'],[/\bpetrobras\b|br mania/,'Petrobras','transporte'],[/buser/,'Buser','viagem'],[/click ?bus/,'ClickBus','viagem'],[/tembici/,'Tembici','transporte'],
[/cinemark/,'Cinemark','lazer'],[/cinepolis/,'Cinépolis','lazer'],[/kinoplex/,'Kinoplex','lazer'],[/ingresso\.?com/,'Ingresso.com','lazer'],[/sympla/,'Sympla','lazer'],[/eventim/,'Eventim','lazer'],[/ticketmaster/,'Ticketmaster','lazer'],[/hopi hari/,'Hopi Hari','lazer'],[/\bsteam(games)?\b|\bvalve\b/,'Steam','lazer'],[/playstation/,'PlayStation','lazer'],[/\bxbox\b/,'Xbox','lazer'],[/nintendo/,'Nintendo','lazer'],
[/droga ?raia/,'Droga Raia','saude'],[/drogasil/,'Drogasil','saude'],[/drogaria sao paulo/,'Drogaria São Paulo','saude'],[/pague menos/,'Pague Menos','saude'],[/smart ?fit/,'Smart Fit','saude'],[/gym ?pass|wellhub/,'Wellhub','saude'],
[/\bcobasi\b/,'Cobasi','pets'],[/\bpetz\b/,'Petz','pets'],[/petlove/,'Petlove','pets'],[/\bdoare\b/,'Doare','doacoes'],[/vakinha/,'Vakinha','doacoes'],
[/airbnb/,'Airbnb','viagem'],[/booking[. ]?com/,'Booking','viagem'],[/decolar/,'Decolar','viagem'],[/\blatam\b/,'Latam','viagem'],[/gol linhas/,'Gol','viagem'],[/azul linhas/,'Azul','viagem'],[/\budemy\b/,'Udemy','educacao'],[/\balura\b/,'Alura','educacao'],[/coursera/,'Coursera','educacao'],[/hotmart/,'Hotmart','educacao'],[/\btoefl\b/,'TOEFL','educacao'],[/\bielts\b/,'IELTS','educacao'],
[/\bvivo\b|telefonica brasil/,'Vivo','casa'],[/\bclaro\b/,'Claro','casa'],[/\btim\b (s\.?a|celular|brasil)|^tim\b/,'TIM','casa'],[/\benel\b|eletropaulo/,'Enel','casa'],[/sabesp/,'Sabesp','casa'],[/comgas/,'Comgás','casa'],[/\bcpfl\b/,'CPFL','casa'],[/leroy/,'Leroy Merlin','casa'],[/\bc ?& ?c\b/,'C&C','casa'],[/tok ?& ?stok|tokstok/,'Tok&Stok','casa'],[/quinto ?andar/,'QuintoAndar','casa']];
// palavras que dizem o ramo. A ordem importa, porque posto de saúde não é posto de gasolina e padaria do parque não é parque
const RAMOS=[['saque',/\bsaques?\b|banco ?24|saque pix|retirada (em )?dinheiro/],['viagem',/aeroporto (de |internacional )?gru\b|\bgru airport|seguro viagem/],['tarifas',/\b(tarifa|tar|cesta(?! (basica|de))|anuidade|iof|juros|multa|encargos?|mora|imposto|darf|irpf|inss|gru|gare|sefaz|detran|ipva|licenciamento|cartorio|taxa)\b|pacote de servicos|receita federal|secretaria da fazenda|tesouro do estado|diretoria geral de financas|simples nacional|\bdas (mei|simples)\b|\bmei das\b|prefeitura|poupatempo/],
['pets',/\bpets?\b|pet ?shop|veterinar|\bvet\b|\brac(ao|oes)\b|agropec|banho e tosa/],['saude',/farma|\bdroga|\bdrog\b|\bfarm (e|sao|santa|nossa|popular|do|da|de)\b|hospital|clinica|\bmedic(o|a|os|as|ina|ament\w*)\b|odonto|ortodont|dentista|\blaborat|^lab\b|exames?\b|diagnostic|psico|psiquia|terapia|terapeut|fisioter|^fisio\b|fonoaud|unimed|\bamil\b|sul ?america|hapvida|notre ?dame|plano de saude|posto de saude|oftalmo|oculista|\boticas?\b|lentes de contato|academia\b|\bacad\b|\bgym\b|crossfit|pilates|\byoga\b|natacao|\bdanca\b|\bballet\b|artes marciais|muay ?thai|jiu ?jitsu|\bkarate\b|cabelei|barbe(r|aria)|estetica\b(?! auto)|\bspa\b|manicure|esmalteria|\bunhas\b|\bnails?\b|depila|sobrancelha|podolog|massag|massoterap|quiroprax|acupuntur|tatuag|tattoo|\bhair\b|salao\b(?! (de festas?|do auto))|supp?lement|nutri|vacina|manipulacao/],
['doacoes',/doac(ao|oes)|igreja|paroquia|diocese|dizimo|\bong\b|cruz vermelha|unicef|greenpeace|santuario/],['musica',/violin|violao|guitarra|\bpiano\b|luthier|instrumentos? musica|encordoament|(escola|aula|conservatorio)s? (de )?music/],['educacao',/escola|colegio|faculdade|universid|\bcursos?\b|idiomas|vestibular|fuvest|matricula|mensalidade|livraria|\blivros?\b|papelaria|apostila|\baulas?\b|creche|bercario|\bxerox\b|copiadora|concursos?\b|\bensino\b|\beducaciona(l|is)\b/],
['viagem',/\bhotel|\bhoteis\b|pousada|hostel|passage(m|ns)\b|viagens\b|agencia de viage|aeroporto|linhas aereas|\bairlines?\b|\bairways\b|duty free|viacao|rodoviar|turismo|resort|\bcamping\b|\bchales?\b/],['transporte',/estaciona|\bestac(ion)?\b|(in|multi|net|auto|easy|stop) ?park\b|\bparking\b|valet|\bpostos?\b|\bpst\b|combustive|gasolina|\bgasbom\b|\bgnv\b|\betanol\b|auto ?posto|pedagio|\btaxi\b|onibus|oficina(?! d[aeo]s? (pizza|pao|sabor|massa|cerveja|cafe|burg|sorvet|acai|doce|bolo|beleza|cabelo|arte|costura|moda|estetica))|auto ?(pecas|center|eletric|mecanic|vidros)|automotiv|automoveis|mecanica\b|borrachar|funilaria|pneus?\b|lava ?(rapido|jato|car\b)|\bcar ?(wash|service)|rent ?a ?car|locadora|zona azul|vistoria|despachante|\bbarcas\b|bilhete (unico|top)|recarga (bilhete|transporte|top)/],
['lazer',/cinema|\bcine\b|teatro|museu|ingressos?\b|boliche|karaoke|balada|\bgames?\b|jogos|futebol|\bsociety\b|quadra (de|poli|esport)|beach ?tennis|\bescape\b|paintball|\bzoo(logico)?\b|\bcirco\b|pesqueiro|pesque (e )?pague|fliperama|\barcade\b|\bkart\b|trampoli|\bloterias?\b|sinuca|\bmotel\b|\baquario\b|\bthermas\b|casa noturna/],['assinaturas',/assinatura|streaming|mensal app|\bsubscr(iption)?\b|\bvpn\b/],
['mercado',/supermerc|hipermerc|\bsuperm\b|\bmercad(o|inho|ao)\b(?! ?(pago|livre|bitcoin|envios))|\bmerc\b(?! ?(pago|livre))|atacad|hortifr|sacolao|quitanda|mercearia|acougue|casa de carnes?|\bcarnes\b|frigorific|peixaria|pescados|emporio|minimercado|conveniencia|varejao|feira (livre|do produtor|organica)|frutaria|\bfrutas\b|\bhiper\b|super ?center|\badega\b|bebidas|\bvinhos\b|cerealista|produtos naturais|laticinio|\bfrios\b|mini ?box|\bmarket\b|\bceasa\b|\bceagesp\b/],
['comer',/restaura|\brest\b|lanch|piadina|pizz|burg(?!os?\b)|churras|sushi|temak|japones|padaria|padoca|panific|\bpanif\b|confeit|doceria|\bdoces\b|sorvet|gelat|\bacai|cafes?\b|cafeteria|coffee|\bbar\b|\bbares\b|boteco|botequim|\bbuteco\b|choper|\bchopp?\b|cervej|\bbrew|\bbeer\b|\bpub\b|aliment(?!icia)|refeic|refeitorio|bandej|buffet|rotisser|pastel|salgad|cantina|food|esfih|sucos?\b|bistro|trattoria|osteria|ristorante|cookies?\b|brownie|brigadeir|chocolat|gastronom|comida|marmit|creper?ia|\bcrepes?\b|tapioca|coxinha|churros|\bgrill\b|parrilla|parrilha|\bsteaks?\b|\bbakery\b|patisser|boulanger|donuts?\b|milk ?shake|\bkebab\b|\bpoke\b|\bramen\b|\blamen\b|yakis|taqueri|\btacos\b|burrito|delicias?\b|hot ?dog|cachorro quente|empanada|\bempadas?\b|cuscuz|galeter|\bgaleto\b|espet(o|aria|inho|into)|espetto|\bbraseiro\b|\bna brasa\b|comedoria|\bpao\b|\bpaes (e|artes)|(casa|cia|rei|mundo) d[eo]s? paes|\bbolos?\b|\btortas?\b|pamonha|pipoca|feijoada|\bmassas\b|sanduich|sandwich|self ?service|\b[qk]uilo\b|\bkilo\b|cachacar|petiscar/],
['casa',/alugue|condomin|imobiliar|\bimoveis\b|energia|eletric|\bluz\b|saneament|\baguas?\b|\bgas\b|\biptu\b|moveis|telefon|(recarga|conta|plano) (de |do )?celular|^celular\b|internet|\bfibra\b|telecom|banda larga|diarista|faxin|constru(cao|tora|coes)|\bseguros?\b|seguradora|lavander|chaveiro|ferrage(m|ns)|ferrament|\btintas\b|colch(ao|oes)|vidracar|dedetiz|encanador|desentup|marcenaria|marceneiro|serralher|jardinag|piscinas?\b|planejados|cortinas|persianas|tapetes|estofad|\bmudancas\b|ar condicionado|refrigeracao/],
['compras',/marketplace|\bloja|shopping|magazine|vestuario|roupas?|\bmodas?\b|calcados|sapatari|joalher|joias|bijuter|\bbijoux\b|aliancas|perfum|cosmetic|maquiage|presentes|\bgifts?\b|brinquedo|eletro|informatica|computador|smartphone|\bcelular(es)?\b|\bcapinhas?\b|\bstore\b|\bshop\b|comercio eletronico|ebanx|boutique|brecho|armarinho|aviamento|tecidos|confecc|\bjeans\b|\bwear\b|lingerie|floricult|\bbazar\b|acessorios|\bsports?\b|artigos esport|relojoar|\boutlet\b|artesanat|\bvariedades\b|\bimportados\b|\butilidades\b|tabacaria/],['boletos',/boleto|cobranca|pag(amento|to)? (de )?(titulo|conta)|convenio/],
['lazer',/parque\b|\bclube\b|\bshow\b|evento|\bfestival\b/],['comer',/\bdoce\b|\bsabor(es)?\b|cozinha\b|quiosque|\btempero|\bdelivery\b|\bfrango\b|\bassados?\b|\bdog\b|\bdrinks?\b/],['saude',/\bsaude\b|\bfitness\b|\bbeleza\b|\bbeauty\b/],['casa',/\bdecorac(ao|oes)\b|\bvidros\b|\bmateriais\b|limpeza|\breformas?\b/],['compras',/\bfestas\b|\bembalagens\b|\bkids\b|\bbaby\b|\bgrafica\b/],['transporte',/\bipiranga\b|\bmetro\b|\bbikes?\b|bicicleta/]];
// estas também são sobrenome, então nunca dizem que um Pix foi para uma loja
const SOBRA=[['compras',/\bflores\b|\bflora\b/],['casa',/\bmadeiras?\b/]];
// a categoria que o próprio banco escreve no extrato, quando escreve
const DOBANCO=[['comer',/restaur|aliment|refeic|bares/],['mercado',/supermerc|mercad|mercear/],['transporte',/transport|combust|auto|estacion|posto/],['viagem',/viage|turism|aere|hotel|hosped|t&e/],['saude',/saude|farmac|medic|odonto|beleza|estetic|cuidado/],['educacao',/educa|livr|curso/],['lazer',/lazer|entreten|divers|cultura|esporte/],['assinaturas',/assinat|streaming|digital/],['casa',/casa|moradia|telecom|constru|eletr|utilid|contas/],['compras',/compras?|vestuar|roupa|lojas?|departament|varejo|eletron|marketplace/],['pets',/\bpets?\b|animai|veterin/],['doacoes',/doac/],['tarifas',/tarifa|imposto|taxa|encargo/]];

const VAZIAS=/^(?:(?:compra|compras|pagamento|pagamentos|pagto|pgto|pag|pg|transferencia|transferencias|transf|pix|ted|doc|tev|tef|boleto|debito|deb|credito|cred|cartao|saida|entrada|envio|recebimento|enviad[oa]|recebid[oa]|realizad[oa]|efetuad[oa]|devolvid[oa]|estorno|devolucao|ajuste|reembolso|cancelamento|autom(?:atic[oa])?|aut|qr|code|qrcode|qrs|dinamico|estatico|copia|cola|pelo|pela|via|por|com|no|na|de|do|da|em|e|a|o|ao|para|vista|visa|elo|mastercard|electron|maestro|nacional|internacional|conta|corrente|ob|eletronic[oa]|eletron|cobranca|titulo|sispag|int|mobile|valor|adicionado|dinheiro|bb|app|ob)\b[\s:.*/-]*)+/;
const ehBanco=q=>bancoEm(q)!=null&&/\b(s\.? ?a\.?|ip|ltda|banco|bco|pagamentos?|instituicao|investimentos?|corretora|cctvm|unibanco|bank|servicos)\b/.test(q);
const COMECO=/^(compra|pag|pg|transf|pix|ted|doc|tev|tef|boleto|deb|cred|saida|entrada|envio|receb|estorno|devol|ajuste|reemb|cancel|valor|dinheiro)/;
// data, hora, conta e código que alguns bancos grudam antes ou depois do nome, e as palavras que não são nome nenhum
const ANTES=/^(?:["'“”\s]+|(?:cp|cpf|cnpj) ?:? ?\d[\d.\/]*\s*-\s*|no estabelecimento\s+|(?:des|rem|fav)\s?:\s*|(?:enviad|recebid)[oa]\s+(?=\d)|(?:rsccs|rscss|rshop|pix_deb|pix_cred)[\s-]+|(?:pp|sp|sq|tst|pag ?seguro|pag ?bank|mercado ?pago|infinite ?pay|ebanx|stone|cielo|getnet|pagar\.?me|asaas|payu)\s?\*\s?|(?:movimenta[cç][aã]o )?cart[aã]o (?:visa(?: electron)?|maestro|master(?:card)?|elo)\s+|(?:visa electron|maestro|mastercard|mc|elo)\s+(?=\d\d\/\d\d)|c[oó]digo qr pix\s+|\d\d\/\d\d(?:\/\d{2,4})?(?![\d/])[\s-]*|\d\d:\d\d(?::\d\d)?\s+|\d{3}[. ]\d{4}\s?(?=[a-z])|\d{1,4}-[\dx]\s+\d{2,}-[\dx]\s+|\d{5,}[\d.\/-]*\s+)+/i, DEPOIS=/\s+parc(?:ela)?\.? ?\d{1,2} ?(?:\/|de) ?\d{1,2}\b.*$|["'“”\s-]+$|(?<![\d/])(?!24\/7$)\d{1,2}\/\d{1,2}(?:\/\d{2,4})?(?:\s+\d\d:\d\d(?::\d\d)?)?$|\sparc(?:ela)?\.?$|\s(?:\d{11}|\d{14}|bra)$/i, SEMNOME=/^(enviad[oa]|recebid[oa]|nupay)$/;
const semRuido=p=>{if(SEMNOME.test(limpa(p)))return'';let r=p.replace(ANTES,''),a;do{a=r;r=r.replace(DEPOIS,'')}while(r!==a);if(!/\s/.test(r)&&r.match(/[a-zà-ú](?=[A-ZÀ-Ú])/g)?.length>1)r=r.replace(/([a-zà-ú])(?=[A-ZÀ-Ú])/g,'$1 ');return/[a-z]{2}/i.test(r)?r:p};
// o IOF e o estorno de uma compra ficam junto dela
const semIof=t=>{const m=/^(iof|estorno) d[eoa] (- )?(?!(atras|mora|compra|saque|opera|credito|rotativ|parcel|emprest|financ|cheque|adiant|internac|periodo|conta|limite|saldo|multa|juros|transa|cambio|remessa|tarifa|taxa|anuidade|encargo|iof|pix|ted|pagament)|d[eoa]s?\b)/.exec(limpa(t));return m?t.slice(m[0].length):t};
// quem está do outro lado, sem as palavras do tipo de movimento. Depois vêm o texto inteiro, a chave das respostas e a chave que elas tinham quando o nome ainda vinha com o ruído do banco
const QM=new Map, partesDe=t=>{let r=QM.get(t);if(r!=null)return r;const P=semIof(t).split(/\s+-\s+/).map(s=>s.trim()).filter(Boolean),S=P.map((p,i)=>{const q=limpa(p);if(i&&ehBanco(q))return'';if(!COMECO.test(q))return p;const m=VAZIAS.exec(q);return!m?p:i&&m[0].length<q.length?p:p.slice(m[0].length)}).map(p=>ehBanco(limpa(p))?'':p).map(s=>s.replace(/\(transfer[êe]ncia enviada\)/i,'').replace(/^(mp|pag|pg|ec|dl|htm|pdv|zig|paypal|mercpago|picpay|iz|sumup|ton)\s?\*\s?/i,'').replace(/^[\s:.*/-]+|[\s:.*/-]+$/g,'')).filter((s,i,A)=>/[a-z]{2}/i.test(s)&&A.findIndex(x=>limpa(x)===limpa(s))===i),q=S.map(semRuido).find(Boolean)||S[0]||'',k=chaveQuem(q),v=S[0]&&semRuido(S[0])?chaveQuem(S[0]):'';r=[q,S.map(semRuido).filter(Boolean).join(' ')||S.join(' '),k,v===k?'':v];QM.set(t,r);return r}, quemDe=t=>partesDe(t)[0];
const chaveQuem=q=>limpa(q).replace(/[^a-z ]+/g,' ').replace(/\b(ltda|s a|sa|me|mei|epp|eireli|ip|instituicao|pagamentos?|comercio|servicos?|de|do|da|dos|das|e)\b/g,' ').replace(/\s+/g,' ').trim().split(' ').slice(0,4).join(' ');
const PEQ=new Set('de da do das dos e em no na a o'.split(' ')), SIGLA=/^(usp|xp|bb|btg|c6|mp|sp|rj|sup|cdb|rdb|mei|kfc|spa|usa|fgv|puc)$/i;
const bonito=q=>{const t=q.replace(/\s+(ltda|s\/?\.?a\.?|me|mei|epp|eireli|ip ltda|ip)\.?(\s.*)?$/i,'').replace(/\s+(de|do|da|dos|e)$/i,'').replace(/\s+/g,' ').trim();if(!t)return'';return t===t.toUpperCase()||t===t.toLowerCase()?t.toLowerCase().split(' ').map((p,i)=>SIGLA.test(p)?p.toUpperCase():i&&PEQ.has(p)?p:p[0].toUpperCase()+p.slice(1)).join(' '):t};
const EMPRESA=/\b(ltda|s\.? ?a\.?|me|mei|epp|eireli|comerc\w*|servic\w*|industr\w*|distrib\w*|brasil|pagament\w*|banco|instituicao|associac\w*|instituto|empresa|tecnolog\w*|solucoes|grupo|centro|casa|loja|online|store|digital|club\w*|\d+)\b|[.*@&\/\d]/;
const ehPessoa=q=>{const t=limpa(q);return/^[a-z']+( [a-z']+){1,7}$/.test(t)&&!EMPRESA.test(t)&&!RAMOS.some(r=>r[1].test(t))};
// quem recebeu é gente quando o banco mostra o CPF escondido, ou quando o primeiro nome é de batismo e o resto não fala de comércio. Assim Caio Luz não vira conta de luz, nem Ana Claro vira telefone
const CPF=/(?:[•*]{3}|x{3})\.?\d{3}\.?\d{3}-?(?:[•*]{2}|xx)/i, SOBRE=/\b(luz|salgad[oa]|mora|claro|renner|sa|barber[aoi]\w*|cabeleira|burgos?|luxemburgo|pizz(ol|at|in|ut)\w*|blanch\w*|parque|piano|brasil)\b/g;
const BATISMO=new Set('abel abigail adalberto adam adao adelia adelina ademar ademir adenilson adilson adolfo adriana adriano afonso agata agatha agnaldo aguinaldo ailton alan alana alba alberto alceu alcides alda alessandra alessandro alex alexandra alexandre alexandro alexsandro alfredo alice alicia aline alisson allan almir aloisio altair alvaro alzira amanda amelia ana analice anderson andre andrea andreia andressa angela angelica angelo anita anna antonia antonio aparecida aparecido arlete arlindo armando arnaldo arthur artur augusto aurea aurora barbara beatriz benedita benedito benicio benjamin bernadete bernardo bianca breno bruna bruno caio camila camilla carina carla carlos carmen carolina caroline cassia cassio catarina cecilia celia celio celso cesar charles christian cicera cicero cintia clara clarice claudemir claudete claudia claudinei claudio cleber cleide cleiton cleonice cleusa cristiana cristiane cristiano cristina dafne daiana daiane dalva damiao daniel daniela daniele danilo dario davi david debora deise denis denise diana diego diogo dirceu domingos donizete douglas edgar edilson edimar edinaldo edison edivaldo edmar edmilson edna edson eduarda eduardo edvaldo elaine elena eliana eliane elias eliete elisa elisabete elisangela elizabete elizabeth elizangela eloa elton elza emanuel emanuela emanuelle emerson emilia emilly emily enzo erica erick erika ernesto esmeralda ester esther eunice eva evandro evelyn everton ewerton fabiana fabiano fabio fabiola fabricio fatima felipe fernanda fernando filipe flavia flavio francisca francisco franciele frederico gabriel gabriela gabriele gabrielle genivaldo george geovana geovani geraldo germano gilberto gilmar gilson gilvan giovana giovani giovanna giovanni gisele giselle giulia gleice graziela guilherme gustavo heitor helen helena helio heloisa henrique herbert hugo humberto iago ian igor ines ingrid iracema irene iris isaac isabel isabela isabella isabelle isadora isaias isis israel italo iuri ivan ivanete ivanildo ivete ivo ivone jackson jacqueline jair jaime jairo janaina jane janete jaqueline jean jeferson jefferson jessica joana joao joaquim joel joice jonas jonatas jonathan jorge jose josefa joseane josiane josue joyce juan juarez julia juliana juliano julio juraci jussara karen karina karine karla katia kaua keila kelly kevin laercio lais lara larissa laura lauro lavinia lazaro leandra leandro leila leonardo leonice leonor leticia levi lidia lilian liliane livia lorena lorenzo lourdes luan luana lucas lucelia lucia luciana luciano luciene lucilene lucimara lucineia luis luisa luiz luiza luzia maicon manoel manuel manuela mara marcela marcele marcelo marcia marcio marco marcos margarete margarida maria mariana marilene marilia marina marinalva mario marisa maristela marizete marlene marli marlon marta martha mateus matheus mathias maura mauricio mauro maximiliano maxwell maykon mayara melissa micaela michael michel michele michelle miguel milena milton miriam moacir moises monica monique murilo nadia nair natalia natan nathalia nathan neide neiva nelson neusa newton nicolas nicole nilson nilton nilza noemi olga olivia orlando osmar osvaldo oswaldo otavio pamela patricia paula paulo pedro pietra pietro poliana priscila rafael rafaela raimunda raimundo raissa ramon raquel raul rayane rebeca regiane regina reginaldo reinaldo renan renata renato ricardo rita roberta roberto robson rodolfo rodrigo rogerio romario romulo ronaldo ronan roque rosa rosana rosane rosangela roseli rosemeire rosilda rosilene rosimeire ruan rubens rute ruth sabrina samantha samara samuel sandra sandro sara sarah sebastiana sebastiao selma sergio severino sheila sidnei sidney silas silmara silvana silvia silvio simone sofia solange sonia sophia stefany stephanie suelen sueli suellen suely suzana taina tais talita tamires tania tarcisio tatiana tatiane telma teresa teresinha terezinha thais thaina thales thalita theo thiago thomas tiago tomas ubirajara ulisses vagner valdeci valdemar valdemir valdete valdir valentina valeria valmir valter vanda vanderlei vanessa vania vera veronica vicente victor victoria vilma vinicius viviane vitor vitoria wagner waldemar walter wanderley wellington wendel wesley william willian wilma wilson yago yan yara yasmin yuri zelia zilda zilma zenaide caua gael heloise isaque ivanilda ivonete joaquina josias junior jurandir lindalva madalena maite marinete mirian nivaldo noah norma odair pablo paloma ravi silvania valdinei valdirene valentim yasmim'.split(' '));
const ehGente=(t,q)=>{const p=limpa(q);if(CPF.test(t))return/[a-z]{2}/.test(p);if(!BATISMO.has(p.split(' ',1)[0])||!/^[a-z']+( [a-z']+){1,7}$/.test(p))return false;const r=p.replace(SOBRE,' ').replace(/\s+/g,' ').trim();return!EMPRESA.test(r)&&!RAMOS.some(x=>x[1].test(r))};

// ---------- mais lugares conhecidos. Cada um é achado pelas palavras inteiras, sem testar um por um. Depois do = vem o nome que aparece, quando não basta pôr as maiúsculas
const lista=o=>new Map(Object.entries(o).flatMap(([c,t])=>t.split(',').map(x=>{const[k,n]=x.split('=');return[k,[n||bonito(k),c]]})));
const LUGARES=lista({
comer:"bobs=Bob's,bob s=Bob's,popeyes,taco bell,jeronimo burger,frango assado,rede graal=Graal,viena express=Viena,brasil cacau,divino fogao=Divino Fogão,ragazzo,montana grill,vivenda do camarao=Vivenda do Camarão,abbraccio,applebees=Applebee's,applebee s=Applebee's,fogo de chao=Fogo de Chão,casa do pao de queijo=Casa do Pão de Queijo,frans cafe=Fran's Café,fran s cafe=Fran's Café,bk drive=Burger King,burguer king=Burger King,gendai,koni,koni store=Koni,ze delivery=Zé Delivery,zedelivery=Zé Delivery,nespresso,casa bauducco,si senor=Sí Señor,pf changs=P.F. Chang's,p f chang s=P.F. Chang's,milky moo,milk shake mix,mega matte,sodie=Sodiê Doces,the coffee=The Coffee,johnny rockets,tgi fridays=TGI Fridays,hard rock cafe,rubaiyat,almanara,patroni,jin jin,galeto sat s=Galeto Sat's,mr cheney=Mr. Cheney,dengo chocolates=Dengo,amor aos pedacos=Amor aos Pedaços,ben jerrys=Ben & Jerry's,ben jerry s=Ben & Jerry's,ben e jerrys=Ben & Jerry's,haagen dazs=Häagen-Dazs,dunkin=Dunkin',krispy kreme,tim hortons,wendys=Wendy's,carls jr=Carl's Jr.,shake shack,five guys,bullguer,paris 6,balada mix,aussie grill,red lobster,le pain quotidien,liv up,anota ai=Anota AI,delivery much,goomer,james delivery,agua doce cachacaria=Água Doce,lig lig=Lig-Lig,croasonho,sterna cafe=Sterna Café,mais1 cafe=Mais1 Café,cheirin bao=Cheirin Bão,crepe suico=Crepe Suíço,chicken in,torta e cia,dominos=Domino's",
mercado:"dia brasil=Dia,dia supermercado=Dia,dia supermercados=Dia,extra hiper=Extra,extra supermercado=Extra,mini extra=Mini Extra,clube extra=Extra,big bompreco=Big Bompreço,bompreco=Bompreço,savegnago,zaffari,angeloni,condor super=Condor,super muffato,sup muffato=Super Muffato,muffato,bretas,natural da terra,mundo verde,bio mundo,shopper com=Shopper,daki,cornershop,giassi,bistek,verdemar,prezunic,cencosud,super nosso,gbarbosa=GBarbosa,g barbosa=GBarbosa,nagumo,shibata,covabra,costco,wine com=Wine,evino,big lar,coop cooperativa=Coop,ricoy,carone,komprao=Komprão,spani,roldao atacadista=Roldão,mix mateus,grupo mateus,hirota food=Hirota,hirota,eataly,casa santa luzia,am pm=am/pm,ampm=am/pm,be honest=be.honest,honest market=honest market,market4u=market4u,onii,shop express,makro,comper,festval,stok center,mart minas,villefort,casa do norte,armazem do grao=Armazém do Grão,swift carnes=Swift,box 22,frutas e cia",
transporte:"indrive=inDrive,indriver=inDrive,in drive=inDrive,shellbox=Shell Box,abastece ai=Abastece Aí,taggy,move mais,greenpass,ecovias,autoban=AutoBAn,rodoanel,arteris,metrorio=MetrôRio,supervia=SuperVia,riocard,localiza,movida,unidas rent a car=Unidas,blablacar=BlaBlaCar,kovi,turbi,zarp,dpaschoal=DPaschoal,d paschoal=DPaschoal,pneustore=PneuStore,pneufree=PneuFree,multipark,pare certo,digipare,vaga inteligente,urbs,bhbus=BHBus,trensurb,bom bilhete,bike itau=Bike Itaú,bike sampa,bike rio,lalamove,garupa,whoosh,km de vantagens,quilometros de vantagens=Km de Vantagens,rede park=Rede Park,ccr autoban=AutoBAn,ccr rodoanel=Rodoanel,ccr=CCR,vem grande recife=VEM,barcas rio,allpark,flanelinha",
compras:"submarino,shoptime,ponto frio,pontofrio=Ponto Frio,ponto com br=Ponto,havan,pernambucanas,cia hering=Hering,hering,arezzo,vivara,life by vivara=Life by Vivara,pandora joias,dafiti,zattini,enjoei,olx=OLX,elo7,nike,adidas,havaianas,samsung,xiaomi,motorola,lenovo,dell computadores,dell brasil,hp brasil=HP,polishop,avon,natura cosmeticos=Natura,natura avon=Natura,beleza na web,epoca cosmeticos=Época Cosméticos,caedu,youcom,levis=Levi's,levi s=Levi's,lacoste,tommy hilfiger,calvin klein,usereserva=Reserva,use reserva=Reserva,osklen,farm rio,farm ipanema=Farm,animale,anacapri,schutz,melissa store=Melissa,world tennis,track field=Track&Field,trackfield=Track&Field,puket,ebay=eBay,etsy,swarovski,pb kids=PBKids,pbkids=PBKids,iplace=iPlace,apple store,uatt=Uatt?,novo mundo moveis=Novo Mundo,gazin,camisaria colombo=Colombo,montblanc,uniqlo,besni,studio z,di santinni,estrela10,malwee,insider store=Insider,insiderstore=Insider,usaflex,constance,paqueta=Paquetá,fila store=Fila,hope lingerie=Hope,intimissimi,loungerie,calzedonia,quem disse berenice=Quem Disse Berenice,mac cosmetics=MAC,loccitane=L'Occitane,l occitane=L'Occitane,granado pharmacias=Granado,phebo,terabyte shop=Terabyte,terabyteshop=Terabyte,terabyte,pichau,quero quero=Quero-Quero,koerich,berlanda,torra torra,marabraz,lojas marisa=Marisa,marisa lojas=Marisa,mr cat=Mr. Cat,brooksfield,dudalina,damyller,h stern=H.Stern,hstern=H.Stern,tiktok shop=TikTok Shop,the body shop=The Body Shop,victoria s secret=Victoria's Secret,victorias secret=Victoria's Secret,kiko milano,new balance,under armour,asics,mizuno,olympikus,oakley,ray ban=Ray-Ban,sunglass hut,chilli beans,lego=LEGO,shopstyle,tricae,kanui,privalia,westwing,wish com=Wish,vans store=Vans,converse,skechers,crocs,authentic feet,artwalk,centauro,dafiti sports=Dafiti,giuliana flores,flores online,isabela flores,cobasi pay=Cobasi",
assinaturas:"hbomax=Max,tidal,microsoft 365,microsoft,msft=Microsoft,office 365,notion,dropbox,linkedin=LinkedIn,github=GitHub,cursor ai=Cursor,cursor usage=Cursor,midjourney,perplexity,twitch,discord,patreon,audible,telecine,premiere fc=Premiere,premiere,dazn=DAZN,mubi=MUBI,folha de s paulo=Folha de S.Paulo,folha s paulo=Folha de S.Paulo,folha da manha=Folha de S.Paulo,estadao=Estadão,jornal o globo=O Globo,o globo=O Globo,valor economico=Valor Econômico,nordvpn=NordVPN,nord vpn=NordVPN,surfshark,expressvpn=ExpressVPN,proton ag=Proton,hostinger,hostgator=HostGator,godaddy=GoDaddy,locaweb,registro br=Registro.br,tinder,bumble,badoo,happn,grindr,strava,headspace,sky brasil=SKY,sky servicos=SKY,zoom us=Zoom,zoom com=Zoom,super grok=Grok,supergrok=Grok,grok,xai llc=Grok,gemini advanced=Gemini,wattpad,evernote,apple tv=Apple TV,apple music,apple one,apple services=Apple,pluto tv=Pluto TV,tag livros=TAG Livros,tag experiencias=TAG Livros,leiturinha,scribd,skeelo,substack,babbel,busuu,blinkist,looke,starz,star plus=Star+,geforce now=GeForce NOW,globo com=Globo,onlyfans=OnlyFans,telegram premium=Telegram,x corp=X,twitter,figma,trello,grammarly,deepl=DeepL,elevenlabs=ElevenLabs,vercel,netlify,digitalocean=DigitalOcean,cloudflare,replit,lovable,todoist,1password=1Password,lastpass,bitwarden,norton,mcafee,kaspersky,avast,soundcloud,calm com=Calm,uol=UOL,medium com=Medium,capcut=CapCut,picsart,obsidian,setapp,runway,suno,kindle unlimited,prime video=Prime Video",
saude:"drogasmil,panvel,nissei,delboni,lavoisier,hermes pardini,dr consulta=dr.consulta,drconsulta=dr.consulta,doctoralia,bio ritmo,bioritmo=Bio Ritmo,bluefit,selfit,totalpass=TotalPass,total pass=TotalPass,growth supplements=Growth,max titanium,sorridents,espaco laser=Espaço Laser,espacolaser=Espaço Laser,pello menos,depyl action,qualicorp,prevent senior,dasa,bodytech,just fit,justfit=Just Fit,skyfit=SkyFit,panobianco,ironberg,amor saude=AmorSaúde,amorsaude=AmorSaúde,zenklub,vittude,conexa saude=Conexa,jacques janine,care plus,careplus=Care Plus,alice saude=Alice,grupo fleury=Fleury,fleury medicina=Fleury,oral sin,oral unic,integralmedica=Integralmédica,cuidar me",
casa:"light servicos=Light,light sesa=Light,cemig,copel,celesc,coelba,celpe,cosern,equatorial,energisa,neoenergia,edp sao paulo=EDP,edp=EDP,elektro,ceee=CEEE,rge sul=RGE,rge=RGE,copasa,sanepar,caesb,embasa,cedae,casan,corsan,compesa,cagece,caema,saneago,sanasa,semae,saae=SAAE,dmae=DMAE,brk ambiental=BRK,aegea,naturgy,ultragaz,liquigas=Liquigás,supergasbras=Supergasbrás,copagaz,net servicos=NET,brisanet,algar,oi movel=Oi,oi sa=Oi,oi s a=Oi,oi fibra=Oi,desktop internet=Desktop,sumicity,unifique,giga mais,ligga,starlink,telhanorte,c e c casa=C&C,cec casa=C&C,obramax,sodimac,cassol,madeiramadeira=MadeiraMadeira,madeira madeira=MadeiraMadeira,mobly,camicado,ortobom,mmartan=MMartan,artex,trousseau,tramontina,5asec=5àsec,5 a sec=5àsec,getninjas=GetNinjas,parafuzo,superlogica=Superlógica,lello,youse,tokio marine,mapfre,allianz,cobre bem lar,loft aluguel=Loft",
educacao:"estrategia concursos=Estratégia Concursos,descomplica,ccaa=CCAA,fisk,cultura inglesa,kumon,senac,senai,estacio=Estácio,unip=UNIP,puc sp=PUC-SP,pucsp=PUC-SP,puc rio=PUC-Rio,puc=PUC,mackenzie,fgv=FGV,insper,ibmec,fiap=FIAP,uninove,unicsul,estante virtual,cambly,preply,italki=italki,domestika,rocketseat,edx=edX,wise up,wiseup=Wise Up,yazigi=Yázigi,cel lep=CEL LEP,alianca francesa=Aliança Francesa,goethe,datacamp=DataCamp,skillshare,masterclass=MasterClass,ebac=EBAC,qconcursos=QConcursos,passei direto,responde ai=Responde Aí,medcel,medgrupo,medway,sanar,martins fontes,enem=ENEM,inep=Inep,british council,wizard idiomas=Wizard,wizard by pearson=Wizard,cna idiomas=CNA,anhanguera educacional=Anhanguera",
viagem:"123milhas=123milhas,123 milhas=123milhas,maxmilhas=MaxMilhas,max milhas=MaxMilhas,hurb,cvc=CVC,smiles,tudoazul=TudoAzul,tudo azul=TudoAzul,expedia,civitatis,ibis,accor,dufry,tap air=TAP,tap portugal=TAP,air france,klm=KLM,lufthansa,iberia lineas=Iberia,delta air=Delta,united air=United,avianca,aerolineas argentinas=Aerolíneas Argentinas,jetsmart=JetSMART,flybondi,voeazul=Azul,voegol=Gol,rentcars,assist card,viajanet=ViajaNet,omio,trivago,agoda,hoteis com=Hoteis.com,trip com=Trip.com,kayak,skyscanner,hostelworld,vrbo,queropassagem=Quero Passagem,guiche virtual=Guichê Virtual,guichevirtual=Guichê Virtual,embarca ai=Embarca Aí,wemobi,flixbus=FlixBus,flix bus=FlixBus,aguia branca=Águia Branca,eucatur,trenitalia,renfe,eurail,ryanair,easyjet=easyJet,vueling,emirates",
lazer:"cinesystem,cineflix,moviecom,ticket360=Ticket360,ingresse,shotgun,eventbrite,bilheteria digital,bilheteria express,uhuu,roblox,blizzard,battle net=Blizzard,beto carrero,bet365=bet365,betano,sportingbet,betfair,pixbet,estrela bet=EstrelaBet,estrelabet=EstrelaBet,superbet,novibet,betnacional,esportes da sorte,lollapalooza,rock in rio=Rock in Rio,tomorrowland,garena,free fire,riot=Riot Games,riot games,epic games,nuuvem,playcenter,wet n wild=Wet'n Wild,beach park,hot park,petra belas artes,supercell,ubisoft,electronic arts=EA,belas artes,ludopedia",
pets:"petland,dog hero=DogHero,doghero=DogHero,petiko,zee dog=Zee.Dog,zeedog=Zee.Dog,petcamp",
doacoes:"aacd=AACD,graacc=GRAACC,apae=APAE,apoia se=Apoia.se,catarse,wwf=WWF,medicos sem fronteiras=Médicos Sem Fronteiras,teleton,caritas=Cáritas,wikimedia,legiao da boa vontade=LBV,lbv=LBV,aldeias infantis,acnur=ACNUR,actionaid=ActionAid,fundacao abrinq=Fundação Abrinq,hospital de amor=Hospital de Amor,pastoral da crianca=Pastoral da Criança,gofundme=GoFundMe,benfeitoria,kickante"});
// estes também são palavra comum, sobrenome ou bairro. Só valem no começo do nome, nunca num Pix, e só quando nada mais disse o que é
const TALVEZ=lista({comer:'graal,borelli,dengo,viena,bk,jeronimo,suplicy,freddo,swiss',mercado:'dia,extra,mambo,condor,coop,swift,sonda',transporte:'unidas,maxim',compras:'marisa,melissa,pandora,colombo,natura,lupo,granado,eudora,aramis,richards,apple,novo mundo,morana,passarela,amaro,guess,puma,fila',saude:'onofre,fleury,venancio,sabin,velocity',casa:'light,etna,joli,zelo,loft,westwing,spicy',educacao:'anhanguera,saraiva,wizard,cna,objetivo,anglo',lazer:'sesc,sesi,blaze',viagem:'cometa,gontijo,itapemirim'});
const noMapa=(M,P,i)=>{let k='',r=null;for(let j=i;j<P.length&&j<i+4;j++){k+=(j>i?' ':'')+P[j];r=M.get(k)||r}return r}, palavras=s=>s.split(/[^a-z0-9]+/).filter(Boolean);
const ACHA=new Map, famosa=s=>{let r=ACHA.get(s);if(r!==undefined)return r;r=null;for(const[x,n,c]of MARCAS)if(x.test(s)){r=[n,c];break}if(!r){const P=palavras(s);for(let i=0;i<P.length&&!r;i++)r=noMapa(LUGARES,P,i)}if(ACHA.size>3e4)ACHA.clear();ACHA.set(s,r);return r};
// o que se sabe do lugar só pelo nome dele. No Pix para uma pessoa, o nome dela não é marca nenhuma
const EHPIX=/\b(pix|transf\w*|ted|doc|tev)\b/, GENTE=['','pessoas'], lugarDe=t=>{const r=partesDe(t);if(r.l===undefined){const q=limpa(semIof(t));r.pix=EHPIX.test(q);r.l=r.pix&&ehGente(t,r[0])?GENTE:famosa(limpa(r[1])||q)}return r.l};

// o nome da pessoa no extrato, inteiro, cortado ou com letra dobrada
const semDupla=t=>t.replace(/(.)\1+/g,'$1');let euN=null,euF=null;const EUS=new Map;
const souEu=q=>{const n=cfg.nome||'';if(euN!==n){euN=n;EUS.clear();const T=semDupla(limpa(n)).split(/[^a-z]+/).filter(t=>t&&!PEQ.has(t));if(!T.length)euF=()=>false;else if(T.length<2)euF=t=>new RegExp(`\\b${T[0]}\\b`).test(t);else{const R=T.slice(1),re=new RegExp(`\\b${T[0]}(?: [a-z]+\\.?){0,3}? (?:${R.join('|')})\\b`);euF=t=>re.test(t)||R.some(r=>{const m=new RegExp(`\\b${T[0]}(?: [a-z])? ([a-z]{3,})$`).exec(t);return!!m&&r.startsWith(m[1])})}}let r=EUS.get(q);if(r===undefined){r=euF(semDupla(limpa(q)));if(EUS.size>3e4)EUS.clear();EUS.set(q,r)}return r};

// ---------- tipo do movimento
const ehCartao=c=>c.includes('-cartao'), bancoDa=c=>c.split('-')[0];
const CORRETORA=new Set(['xp','rico','clear','genial','toro','warren','orama','avenue','binance','mbitcoin','modal']);
const INVESTE=/^(aplicac|aplic\b|resgate|resg\b|bx aut|baixa automatica)|\b(aplicacao|aplic\.?|resgate|resg\.?)( (de|do|da|em|no|na|antecipado|automatic[oa]|aut\.?))* (rdb|cdb|lci|lca|lc|fundos?|contamax|invest\w*|poupanca|cofrinho|caixinha|porquinho|tesouro|conta remunerada|cdi)|rende facil|invest\.? ?facil|contamax|aplic\.? ?aut|\bpoupanca\b|caixinha|cofrinho|porquinho|dinheiro (guardado|reservado|retirado|resgatado)|(guardar|reservar|retirar) dinheiro|(compra|venda) de (bdrs?|acao|acoes|fiis?|etfs?|cripto\w*|tesouro|cdb|lci|lca|fundos?|titulos?)|tesouro direto|\b(cdb|lci|lca|rdb)\b|transferencia de saldo nuinvest|conta remunerada|^(debito|credito) na conta corrente|liquidacao (bolsa|b3|de operac|d\+)|operac\w+ (em )?bolsa|nota de corretagem|bovespa|dividendos?\b|juros s(obre|\/)? ?(o )?capital|\bjcp\b|amortizac|\birrf\b.*(resg|aplic)|emolumento|corretagem|custodia b3|^credito em conta$/;
const RENDE=/^(rend\b|rendimentos?\b|remunerac|rentab|cred(ito)? (de )?juros|correcao monet)|\brend\.? pago|rendimento (liquido|da conta|do saldo|bruto)|juros (de )?poupanca/;
const FATURA=/(pagamento|pagto|pgto|pag|pg|deb\w*|int)\b.{0,20}\b(fatura|cartao (de )?credito|itaucard|nucard|ourocard|cartoes)\b|^fatura (paga|cartao|de cartao|do cartao)|\bfat\.? ?cart/;
// a fatura como a pessoa escreve, sem nada que diga que a conta é de outra coisa, como luz ou internet
const SOFAT=/\b(faturas?|cartao|credito|pagamento|pagar|paguei|pago|paga|quitei|mes|mensal|total|valor|minha|meu|visa|master(card)?|elo|amex|black|gold|platinum|[aoe]|d[aeo]|n[ao]|em|dest[ae]|dess[ae]|est[ae]|\d+|janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)\b/g, ehFatura=t=>{const q=limpa(t||'');if(!/\b(fatura|cartao)\b/.test(q))return false;const r=q.replace(SOFAT,' ').replace(/[^a-z0-9]+/g,' ').trim();return!r||BANCOS.some(b=>b[0]===r||limpa(b[1])===r||b[4].test(r))};
const ESTORNA=/estorno|devoluc|devolvid|reembolso|cancelamento|chargeback|ressarc|cashback/, PASSA=/\b(pix|ted|doc|tev|tef|transf\w*|deposito|dep|recarga|enviad[oa]|recebid[oa]|remessa|retirada|adicionado|aporte|saque)\b/;
const tipoDe=(m,c)=>{const q=limpa(m.t),b=bancoDa(c),card=ehCartao(c),eu=souEu(m.t);
  if(card)return m.v>0?/^(\w+ - )?(pagamento|pagto|pgto|inclusao de pagamento|credito de pagamento)|pagamento recebido/.test(q)?'fatura':'volta':'gasto';
  if(!/^(compra|pagamento|pix|transf|ted)/.test(q)||/(compra|venda) de |poupanca|caixinha|cofrinho/.test(q)){if(INVESTE.test(q)&&!eu)return'invest'}if(/^transferencia de saldo nuinvest/.test(q))return'invest';
  if(RENDE.test(q))return m.v>0?'rende':'invest';if(eu)return'propria';
  if(CORRETORA.has(b)&&!PASSA.test(q)&&!/^(compra (no|com|de|em)? ?(debito|credito|cartao)|pagamento|boleto)/.test(q))return'invest';
  if(m.v>=5e3&&!ESTORNA.test(q))return'aporte';if((cfg.repasse||[]).some(r=>r&&q.includes(limpa(r))))return'repasse';
  if(m.v>0)return ESTORNA.test(q)?'volta':'renda';if(FATURA.test(q)&&!/^compra/.test(q))return'fatura';return'gasto'};
// a resposta da pessoa vem antes. Sem ela, ou se a categoria não existe mais nesta versão, vale o que o texto diz
const catDe=(m,quem)=>{const[,,k,v]=partesDe(m.t),A=cfg.cat||{};if(m.id&&CATS[A['#'+m.id]])return[A['#'+m.id],2];if(k&&CATS[A[k]])return[A[k],2];if(v&&CATS[A[v]])return[A[v],2];const j=m.t+'\n'+(m.k||'');let r=CATT.get(j);if(!r){r=catTexto(m,quem);if(CATT.size>3e4)CATT.clear();CATT.set(j,r)}return r};
const CATT=new Map, catTexto=(m,quem)=>{const q=limpa(semIof(m.t)),s=limpa(partesDe(m.t)[1])||q,l=lugarDe(m.t),pix=partesDe(m.t).pix;if(l)return[l[1],1];
  if(/^(saque|tarifa|tar\b|cesta|iof|juros|multa|encargo)/.test(q))return[/^saque/.test(q)?'saque':'tarifas',1];if(pix&&ehPessoa(quem))return['pessoas',1];
  for(const[c,r]of RAMOS)if(r.test(s))return[c,1];if(m.k){const z=limpa(m.k);for(const[c,r]of DOBANCO)if(r.test(z))return[c,1]}
  for(const[c,r]of RAMOS)if((c==='saque'||c==='tarifas'||c==='boletos'||c==='comer')&&r.test(q))return[c,1];
  const f=!pix&&noMapa(TALVEZ,palavras(limpa(quem)),0);if(f)return[f[1],1];for(const[c,r]of SOBRA)if(r.test(s))return[c,1];return['outros',0]};
const nomeDe=(m,quem)=>{const r=partesDe(m.t);return r.n??=lugarDe(m.t)?.[0]||bonito(quem)||bonito(m.t)};

// lojas que vendem de tudo. Cada compra é uma coisa, então a resposta vale só para ela
const TUDO=/^(amazon|mercado (livre|pago)|shopee|pagseguro|magalu|americanas|aliexpress|temu|google|pagali|paypal|ebanx|debito em conta)$/;
const chaveL=m=>partesDe(m.t)[2], soEsta=m=>!!m.an||!!m.da||TUDO.test(limpa(m.nome||''))||!!(cfg.cat||{})['#'+m.id]||!!(cfg.nota||{})['#'+m.id]||!chaveL(m);
// o que foi a compra, escrito pela pessoa
const notaDe=m=>{const A=cfg.nota||{},[,,k,v]=partesDe(m.t);return A['#'+m.id]||A[k]||v&&A[v]||''}, tituloM=m=>m.nota||m.nome||bonito(m.t), ondeM=m=>m.nota&&m.nome&&limpa(m.nome)!==limpa(m.nota)?m.nome:'';

// dias do mês que um documento cobre, em pedaços [de, até]. Quase sempre é um só. tr existe quando faltam dias no meio
const faixas=d=>{const i=iniMes(d.mes);return Array.isArray(d.tr)?d.tr:[[d.de?num(d.de)-i+1:1,num(d.ate)-i+1]]}, cobreDia=(F,k)=>F.some(f=>k>=f[0]&&k<=f[1]);
const costura=F=>{const O=[];for(const[a,z]of[...F].sort((x,y)=>x[0]-y[0])){const u=O.at(-1);if(u&&a<=u[1]+1)u[1]=Math.max(u[1],z);else O.push([a,z])}return O};
// nome próprio de cada movimento, usado nas respostas da pessoa. O último número separa os iguais no mesmo dia
const idsDe=d=>{const V=new Map,a=iniMes(d.mes);return d.mov.map(m=>{const c=m[0]+'|'+m[1],k=V.get(c)||0;V.set(c,k+1);return`${d.conta}.${iso(a+m[0]-1)}.${Math.round(m[1]*100)}.${k}`})};

// ---------- as contas da pessoa. Junta todos os extratos, cruza os bancos e devolve o que entrou e saiu por dia
const TROCA=new Set(['xp','rico','clear']), mesmoGrupo=(a,b)=>a===b||TROCA.has(a)&&TROCA.has(b);
const cruza=L=>{ // o mesmo valor que sai de uma conta e entra em outra, com alguma prova de que é da mesma pessoa
  const E=new Map;for(const m of L)if(m.v>0&&['renda','propria','aporte','volta'].includes(m.tp)){const k=Math.round(m.v*100);(E.get(k)||E.set(k,[]).get(k)).push(m)}
  const P=[];for(const a of L){if(a.v>=0||!['gasto','propria'].includes(a.tp))continue;for(const b of E.get(Math.round(-a.v*100))||[]){if(b.c===a.c)continue;const d=b.n-a.n;if(d<-1||d>4)continue;
    const A=bancoDa(a.c),B=bancoDa(b.c),na=a.eu||!a.quem||!!a.o&&mesmoGrupo(a.o,B),nb=b.eu||!b.quem||!!b.o&&mesmoGrupo(b.o,A);let s=(a.eu?4:0)+(b.eu?4:0)+(a.o?mesmoGrupo(a.o,B)?3:-4:0)+(b.o?mesmoGrupo(b.o,A)?3:-4:0)+(PASSA.test(limpa(a.t))&&PASSA.test(limpa(b.t))?1:0)+(d===0?1:0)-Math.abs(d)*.25;
    if(!na&&bancoEm(limpa(a.quem))!==B||!nb&&bancoEm(limpa(b.quem))!==A)s-=6;const z=(cfg.par||{})[a.id+'>'+b.id];if(z===0)continue;if(z===1)s=99;if(s>=1)P.push([s,Math.abs(d),a,b])}}
  P.sort((x,y)=>y[0]-x[0]||x[1]-y[1]||x[2].n-y[2].n);for(const[s,,a,b]of P){if(a.par||b.par)continue;a.par=b;b.par=a;a.sg=b.sg=s;a.tp=b.tp='propria'}};
let XD=[], CT=[], MV=[], GX={}, AN=[]; // documentos crus, contas, movimentos, gastos por mês e categoria e as anotações que ainda valem
// ---------- o que a pessoa anotou pela IA dela. Cada anotação é [número, dia, valor, texto, categoria, banco] e vale até chegar o extrato daquele dia
const GIRO=/^(investi(mentos?)?|acoes|fiis?|cripto\w*|bitcoin)\b|\bminhas? (outras? )?contas?\b|\bmim mesm[oa]\b/;
const daNota=([i,d,v,t,k,b])=>{const m={n:num(d),v,t:t||'',o:null,k:'',c:'anotado',id:'a'+i,an:i,b:b||'',quem:quemDe(t||''),iof:false,eu:false},A=(cfg.cat||{})['#'+m.id],tp=m.t&&!CATS[k]?tipoDe(m,''):'',giro=['invest','propria','rende'].includes(tp)||!!tp&&GIRO.test(limpa(m.t)),q=m.t?catDe(m,m.quem):['outros',0];
  // o que a pessoa disse vem antes. A fatura do cartão e o dinheiro que só troca de lugar são reconhecidos pelo texto, como no extrato
  const[c,s]=CATS[A]?[A,2]:v<0&&(tp==='fatura'||ehFatura(m.t))?['cartao',2]:CATS[k]?[k,2]:q[1]===2||!giro?q:['fora',1];
  // a renda de sempre já entra sozinha na conta, então a anotação dela não soma
  m.tp=v<0?c==='fora'?'fora':'gasto':[semanaDe(m.n),bolsaDe(m.n)?.valor].some(f=>f>0&&Math.abs(f-v)<.006)?'fixa':ESTORNA.test(limpa(m.t))?'volta':giro?'fora':'renda';m.gasto=m.tp==='gasto'||m.tp==='volta';if(m.gasto||m.tp==='fora'){m.cat=c;m.certo=s;m.nome=m.t||CATS[c][0];m.nota=notaDe(m)}return m};
// o mesmo movimento no extrato, que pode cair até 3 dias depois. Valor redondo de categoria diferente pode ser outra compra. Se a pessoa arredondou, vale o do mesmo dia ou do vizinho, com o mesmo nome ou a mesma categoria
const casa=(N,L=MV)=>{const D=new Map,P=[],R=new Map,foi=new Set,tem=new Set(CT.map(c=>bancoDa(c.c)));if(!N.length)return R;for(const m of L)if(!m.an)D.has(m.n)?D.get(m.n).push(m):D.set(m.n,[m]);
  for(const a of N){const W=palavras(limpa(a.t)).filter(w=>w.length>3),b=bancoDa(a.b);for(let k=-3;k<4;k++)for(const m of D.get(a.n+k)||[]){if(m.v*a.v<=0||tem.has(b)&&bancoDa(m.c)!==b)continue;
    const d=Math.abs(m.v-a.v),q=Math.abs(k),x=d<.006;if(!x&&(q>1||d>Math.max(1,Math.abs(a.v)*.1)))continue;const t=limpa(m.t+' '+(m.nome||'')),n=W.some(w=>t.includes(w)),c=!!a.cat&&a.cat!=='outros'&&a.cat===m.cat;
    if(x){if(c||n||!a.certo||!m.certo||q<2&&a.v%5)P.push([q+!c+!n,a,m])}else if(c||n)P.push([9+q+9*d/Math.abs(a.v),a,m])}}
  for(const[s,a,m]of P.sort((x,y)=>x[0]-y[0]))if(!R.has(a)&&!foi.has(m)){R.set(a,[m,s<9]);foi.add(m)}return R};
// as contas em que a anotação apareceria. Sem o banco, são a principal e os cartões em uso. Se o extrato daquele banco nunca veio, nenhum outro diz que ela não existe. A compra no cartão que o app não tem aparece na fatura, que sai da principal
const contasDe=a=>{const b=bancoDa(a.b),dona=(X.find(x=>x.mes===mesN(a.n)&&x.dona)||X.findLast(x=>x.dona))?.dona,card=a.v<0&&ehCartao(a.b);let L=b?CT.filter(c=>bancoDa(c.c)===b):[];if(!L.length&&(!b||card))L=dona||card?CT.filter(c=>c.c===dona||ehCartao(c.c)&&hoje()-c.ate<120):[];const S=L.filter(c=>ehCartao(c.c)===card);return a.v>0||card?S.length?S:L:L};
// quando todas trazem inteiros os dias em que ela poderia cair, quem manda é o extrato. No mês digitado, ela já está no total
const passou=a=>{const L=contasDe(a);return L.length>0&&L.every(c=>[0,1,2,3].every(i=>c.cob.has(a.n+i)))}, noDigitado=a=>X.some(x=>x.fonte==='mao'&&x.mes===mesN(a.n)&&a.n<=x.ate);
const anotadas=()=>{if(!cfg.anota?.length)return[];const N=cfg.anota.map(daNota),P=casa(N);
  // a compra que chegou no extrato fica com o nome e a categoria que a pessoa anotou, se ela ainda não respondeu
  for(const[a,[m,exato]]of P)if(exato&&a.tp==='gasto'&&m.gasto&&m.tp!=='fatura'){if(a.certo===2&&m.certo<2){m.cat=a.cat;m.certo=2}if(!m.nota&&a.t&&(cfg.nota||{})['#'+m.id]!==''&&!limpa(m.nome).includes(limpa(a.t))&&limpa(a.t)!==limpa(CATS[m.cat][0])){m.nota=a.nota||a.t;m.da=a.an}}
  return N.filter(a=>!P.has(a)&&!noDigitado(a)&&!passou(a))};
const ultX={k:'',v:null};
const reune=()=>{const D=XD.filter(d=>Array.isArray(d.mov)),V=XD.filter(d=>!Array.isArray(d.mov)),k=JSON.stringify([XD.map(d=>[d.id,d.ate,d.em,d.mov?.length,d.sai]),cfg.nome,cfg.repasse,cfg.cat,cfg.nota,cfg.par,cfg.bolsa,cfg.semana,cfg.antes,cfg.anota,hoje()]);if(ultX.k===k){X=ultX.v;return}ultX.k=k;
  const C=new Map,conta=c=>C.get(c)||C.set(c,{c,cob:new Set,dias:new Map,det:new Set}).get(c),dia=(c,n)=>conta(c).dias.get(n)||conta(c).dias.set(n,{e:0,s:0,p:0,b:0,f:0}).get(n);MV=[];
  for(const d of D){const c=conta(d.conta),a=iniMes(d.mes),I=idsDe(d);for(const[p,q]of faixas(d))for(let n=a+p-1;n<a+q;n++){c.cob.add(n);c.det.add(n)}d.mov.forEach((m,i)=>{const n=a+m[0]-1,x={n,v:m[1],t:m[2],o:m[3]||null,k:m[4]||'',c:d.conta,id:I[i]};x.quem=quemDe(x.t);x.iof=/^iof /i.test(x.t)&&semIof(x.t)!==x.t;x.eu=souEu(x.t);x.tp=tipoDe(x,d.conta);MV.push(x)})}
  MV.sort((a,b)=>a.n-b.n);cruza(MV);
  // fatura paga fica de fora quando as compras do cartão estão nos extratos
  const F=[...C.values()].filter(c=>ehCartao(c.c)),FT=MV.filter(m=>m.tp==='fatura');for(const m of FT)if(!ehCartao(m.c))m.no=F.some(c=>FT.some(x=>x.c===c.c&&Math.abs(x.v+m.v)<.006&&Math.abs(x.n-m.n)<5)||bancoDa(c.c)===bancoDa(m.c)&&c.det.has(m.n-20));
  // bolsa que caiu de verdade em um dos bancos
  const BV=[cfg.bolsa?.valor,...(cfg.bolsa?.antes||[]).map(a=>a.valor)].filter(Boolean);if(BV.length)for(const m of MV)if((m.tp==='renda'||m.tp==='aporte')&&(BV.some(b=>Math.abs(m.v-b)<.006)||/\bbolsa\b|fapesp|\bfusp\b|cnpq|capes|provento/.test(limpa(m.t))&&BV.some(b=>Math.abs(m.v/b-1)<.06)))m.tp='bolsa';
  // dinheiro que vai e volta com a mesma pessoa, no mesmo valor e em até 15 dias, não é gasto nem renda. O valor fixo da semana fica de fora
  const R=new Map;for(const m of MV){const q=limpa(m.quem),s=m.tp==='renda'?1:m.tp==='gasto'?-1:0;if(!s||!q)continue;const j=m.c+q+Math.round(Math.abs(m.v)*100),A=R.get(j)||R.set(j,[]).get(j),i=A.findIndex(x=>x.s!==s&&m.n-x.n<=15);if(i>=0&&!(s>0&&Math.abs(m.v-semanaDe(m.n))<.006)){if(s>0)A.splice(i,1);m.tp=s<0?'devolve':'volta'}else A.push({s,n:m.n})}
  for(const m of MV){const d=dia(m.c,m.n);if(m.tp==='renda'||m.tp==='devolve')d.e+=m.v;else if(m.tp==='bolsa')d.b+=m.v;else if(m.tp==='repasse')d.p-=m.v;else if(m.tp==='gasto'||m.tp==='volta'||m.tp==='fatura'&&!m.no&&!ehCartao(m.c)){if(m.tp!=='fatura'&&catDe(m,m.quem)[0]==='fora'){m.tp='fora';m.nome=nomeDe(m,m.quem);m.cat='fora';m.certo=2;continue}d.s-=m.v;if(m.tp==='fatura')d.f-=m.v;m.gasto=true}
    if(m.gasto){const[k,s]=m.tp==='fatura'?['cartao',1]:catDe(m,m.quem);m.cat=k;m.certo=s;m.nome=m.tp==='fatura'?'Fatura do cartão':nomeDe(m,m.quem);m.nota=notaDe(m)}}
  // estorno volta para a categoria da compra que ele desfez
  const PN=new Map;for(const m of MV)if(m.tp==='gasto'&&m.gasto)(PN.get(m.nome)||PN.set(m.nome,[]).get(m.nome)).push(m);
  for(const m of MV)if(m.tp==='volta'&&m.gasto){const a=PN.get(m.nome)?.findLast(x=>x.n<=m.n&&m.n-x.n<120);if(a)m.cat=a.cat}
  // documentos antigos só têm o total de cada dia
  for(const d of V){if(d.fonte==='mao')continue;const c=conta('nubank'),a=iniMes(d.mes);if([...Array(num(d.ate)-a+1)].some((_,i)=>c.det.has(a+i)))continue;for(let n=a;n<=num(d.ate);n++)c.cob.add(n);for(const x of d.dias||[]){const o=dia('nubank',a+x.d-1);o.e+=x.e;o.s+=x.s;o.p+=x.p||0}}
  // a conta principal é a que mais movimentou dinheiro de verdade, nunca um cartão. A renda cai nela, e ela diz até que dia o mês está completo
  CT=[...C.values()].map(c=>{const N=[...c.cob].sort((a,b)=>a-b);c.ini=N[0];c.ate=N.at(-1);c.mm=new Set(N.map(mesN));c.fl=ehCartao(c.c)?0:soma([...c.dias.values()].map(d=>Math.abs(d.e)+Math.abs(d.s)));return c}).filter(c=>c.cob.size).sort((a,b)=>b.fl-a.fl||b.cob.size-a.cob.size);
  const M=new Map,u=CT[0]?.fl>0?CT[0]:null,mesX=m=>M.get(m)||M.set(m,{mes:m,fonte:'extrato',ate:0,sai:0,dias:new Map}).get(m),nm=m=>+m.slice(0,4)*12+ +m.slice(5);
  // se ela parou de ter extrato há mais de um mês, a pessoa pode ter mudado de banco, e a segunda que mais movimenta assume
  for(const m of new Set(CT.flatMap(c=>[...c.mm]))){const c=!u?null:u.mm.has(m)?u:nm(m)-nm(mesN(u.ate))>1?CT.find(c=>c.fl>0&&c.mm.has(m)):null;if(c)mesX(m).dona=c.c}
  for(const c of CT)for(const[n,o]of c.dias){const x=M.get(mesN(n));if(!x)continue;const j=x.dias.get(n)||x.dias.set(n,{d:dom(n),e:0,s:0,p:0,b:0}).get(n);j.e+=o.e;j.s+=o.s;j.p+=o.p;j.b+=o.b}
  for(const x of M.values()){const c=C.get(x.dona);let n=iniMes(x.mes)-1;while(c.cob.has(n+1)&&n+1<=fimMes(x.mes))n++;if(n<iniMes(x.mes))n=Math.max(...[...c.cob].filter(k=>mesN(k)===x.mes));x.ate=n;x.dias=[...x.dias.values()].map(d=>({d:d.d,e:cent2(d.e),s:cent2(d.s),p:cent2(d.p),b:cent2(d.b)})).sort((a,b)=>a.d-b.d)}
  for(const d of V)if(d.fonte==='mao'&&!M.has(d.mes))M.set(d.mes,{mes:d.mes,fonte:'mao',ate:num(d.ate),sai:+d.sai||0,dias:[]});
  X=ultX.v=[...M.values()].sort((a,b)=>a.mes<b.mes?-1:1);AN=anotadas();if(AN.length){MV.push(...AN);MV.sort((a,b)=>a.n-b.n)}
  GX={};for(const m of MV)if(m.gasto){const a=mesN(m.n);(GX[a]??={})[m.cat]=(GX[a][m.cat]||0)-m.v}};
const cent2=v=>Math.round(v*100)/100;

// ---------- gravura. As linhas finas saem dos números da pessoa, como no desenho de uma cédula
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim(), VOLTA=Math.PI*2;
// os efeitos seguem a escolha da pessoa em Ajustes e o pedido de menos movimento do aparelho
let efeito=true;try{efeito=localStorage.getItem('pat-efeitos')!=='0'}catch{}if(!efeito)document.documentElement.dataset.ef='0';
const vivo=()=>efeito&&!matchMedia('(prefers-reduced-motion:reduce)').matches, treme=n=>{if(vivo())try{navigator.vibrate?.(n)}catch{}};
const BASES=new Set, DENTE=new WeakMap; // desenhos prontos, que podem receber luz, e desenhos com um dedo em cima
const parado=()=>document.hidden||matchMedia('(prefers-reduced-motion:reduce)').matches;
const quadro=(c,W,H)=>{const d=Math.min(3,devicePixelRatio||1),w=Math.round(W*d),h=Math.round(H*d);if(c.width!==w||c.height!==h){c.width=w;c.height=h}const x=c.getContext('2d');x.restore();x.save();x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,W,H);BASES.delete(c);return x};
// ---------- luz. Ao inclinar o celular um brilho corre pelas linhas, como na faixa holográfica de uma nota. No computador ele segue o mouse
const luz={x:0,y:0,tx:0,ty:0,id:0,zero:null,varre:new Map};
// a cópia sem luz só é feita quando a luz chega, porque copiar custa caro
const pronto=c=>{if(!vivo()||!c.width||DENTE.has(c))return;BASES.add(c);c.aceso=0;c.temCopia=false;if(!c.varreu&&c.clientWidth){c.varreu=true;luz.varre.set(c,performance.now()+60);acende()}};
// só as linhas brilham, porque a luz é pintada por cima do que já está desenhado. Ela clareia e não troca a cor, que diz se o número é bom ou ruim
const clareia=(c,p,f)=>{const x=c.getContext('2d'),W=c.width,H=c.height;if(!c.temCopia){const b=c.copia??=document.createElement('canvas');if(b.width!==W||b.height!==H){b.width=W;b.height=H}const y=b.getContext('2d');y.globalCompositeOperation='copy';y.drawImage(c,0,0);c.temCopia=true}x.save();x.setTransform(1,0,0,1,0,0);x.globalAlpha=1;x.globalCompositeOperation='copy';x.drawImage(c.copia,0,0);
  if(f>.02){const m=W*(.5+p*.8),l=Math.max(W*.26,H*.5),g=x.createLinearGradient(m-l,H*.25,m+l,H*.75);[[0,'#ffffff00'],[.3,'#ffffff40'],[.46,'#fffffff0'],[.54,'#fffffff0'],[.7,'#ffffff40'],[1,'#ffffff00']].forEach(([a,k])=>g.addColorStop(a,k));x.globalCompositeOperation='source-atop';x.globalAlpha=f*.92;x.fillStyle=g;x.fillRect(0,0,W,H)}x.restore();c.aceso=f};
const passoLuz=t=>{luz.id=0;if(!vivo())return;luz.x+=(luz.tx-luz.x)*.16;luz.y+=(luz.ty-luz.y)*.16;const anda=Math.abs(luz.tx-luz.x)+Math.abs(luz.ty-luz.y)>.004;if(!anda){luz.x=luz.tx;luz.y=luz.ty}const f=Math.min(1,Math.max(0,Math.abs(luz.x)-.03)*2);
  for(const c of BASES){if(!c.isConnected||!c.clientWidth)continue;const q=c.getBoundingClientRect();if(q.bottom<0||q.top>innerHeight)continue;const v=luz.varre.get(c);if(v!=null){const k=(t-v)/1150;if(k>=1){luz.varre.delete(c);clareia(c,luz.x,f)}else if(k>0)clareia(c,-1.25+2.5*k,Math.sin(Math.PI*k));continue}if(f>.02||c.aceso>.02)clareia(c,luz.x,f)}
  for(const e of document.querySelectorAll('.ver.on .gira,dialog[open] .gira')){e.style.setProperty('--lx',luz.x.toFixed(3));e.style.setProperty('--ly',luz.y.toFixed(3));e.style.setProperty('--lf',f.toFixed(3))}
  if(anda||luz.varre.size)acende()};
const acende=()=>{if(!luz.id&&!document.hidden)luz.id=requestAnimationFrame(passoLuz)};
const mira1=v=>Math.max(-1,Math.min(1,v));
addEventListener('deviceorientation',e=>{if(e.gamma==null||document.hidden||!vivo())return;const z=luz.zero;if(!z||Math.abs(e.gamma-z.g)>55||Math.abs(e.beta-z.b)>70){luz.zero={g:e.gamma,b:e.beta};return}z.g+=(e.gamma-z.g)*.012;z.b+=(e.beta-z.b)*.012;luz.tx=mira1((e.gamma-z.g)/15);luz.ty=mira1((e.beta-z.b)/15);if(Math.abs(luz.tx-luz.x)+Math.abs(luz.ty-luz.y)>.03)acende()});
addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!vivo())return;luz.tx=mira1((e.clientX/innerWidth-.5)*2);luz.ty=mira1((e.clientY/innerHeight-.5)*2);acende()},{passive:true});

// ---------- cordas. As linhas abrem caminho para o dedo e balançam quando ele sai. A linha dos dados nunca se mexe
const abreLinha=(d,X,y)=>{if(!d)return 0;const a=(X-d.x)/64,b=y-d.y;if(a>2.6||a<-2.6||b>150||b<-150)return 0;return d.a*30*b/(Math.abs(b)+16)*Math.exp(-a*a-b*b/3600)};
const cordas=(alvo,c,risca)=>{let d=null,T=null,v=0,id=0;const anda=()=>{id=0;if(!d)return;if(T){d.x+=(T.x-d.x)*.4;d.y+=(T.y-d.y)*.4;v=(v+(1-d.a)*.2)*.64;d.a+=v}else{v=(v-d.a*.15)*.885;d.a+=v;if(Math.abs(d.a)<.014&&Math.abs(v)<.014){d=null;DENTE.delete(c);risca();return}}DENTE.set(c,d);risca();id=requestAnimationFrame(anda)},liga=()=>{if(!id)id=requestAnimationFrame(anda)};
  const em=e=>{const q=c.getBoundingClientRect();return{x:e.clientX-q.left,y:e.clientY-q.top}},poe=e=>{if(!vivo())return;T=em(e);if(!d){d={...T,a:0};v=0}liga()},solta=()=>{T=null;liga()};
  alvo.addEventListener('pointerdown',poe);alvo.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'||T)poe(e)});for(const n of['pointerup','pointercancel','pointerleave'])alvo.addEventListener(n,e=>{if(n!=='pointerup'||e.pointerType!=='mouse')solta()})};

// leva uma medida de 0 a 1. Devolve como parar no meio
const anima=(ms,f)=>{if(parado()){f(1);return null}let id,t0=null;const para=()=>{cancelAnimationFrame(id);clearTimeout(z)},p=t=>{t0??=t;const k=Math.min(1,Math.max(0,(t-t0)/ms));f(1-(1-k)**3);if(k<1)id=requestAnimationFrame(p);else clearTimeout(z)},z=setTimeout(()=>{cancelAnimationFrame(id);f(1)},ms+300);f(0);id=requestAnimationFrame(p);return para};
// curva que passa por todos os registros sem inventar pico entre eles
const suave=P=>{const n=P.length,d=[],m=[];if(n<2)return()=>P[0]?.[1]??0;for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]||1));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
  return x=>{if(x<=P[0][0])return P[0][1];if(x>=P[n-1][0])return P[n-1][1];let i=0;while(x>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(x-P[i][0])/h,a=t*t*t,b=t*t;return(2*a-3*b+1)*P[i][1]+(a-2*b+t)*h*m[i]+(3*b-2*a)*P[i+1][1]+(a-b)*h*m[i+1]}};
const iris=(x,a,b,c,d)=>{const g=x.createLinearGradient(a,b,c,d);['--i1','--i2','--i3'].forEach((k,i)=>g.addColorStop(i/2,css(k)));return g};
// v é a altura da curva a cada passo da largura, w a do CDI. As outras linhas repetem a curva e se soltam aos poucos
const gravaCurva=(c,W,H,v,w,fim,r=1)=>{
  const x=quadro(c,W,H),n=v.length-1,K=44,q=i=>i/n*W,d=DENTE.get(c);x.lineJoin=x.lineCap='round';x.strokeStyle=iris(x,0,0,W,0);
  if(r<1){x.beginPath();x.rect(0,0,W*r,H);x.clip()}x.lineWidth=.85;
  for(let k=1;k<=K;k++){const t=k/K,a=(3+9*t)*Math.min(1,t*8);x.beginPath();for(let i=0;i<=n;i++){let y=v[i]+(H+6-v[i])*t**1.15+Math.sin(q(i)/30-k*.3)*a;if(d)y=Math.max(v[i]+2,y+abreLinha(d,q(i),y));i?x.lineTo(q(i),y):x.moveTo(0,y)}x.globalAlpha=(1-t)**.9*.6+.07;x.stroke()}
  if(!w)return pronto(c);const f=(y,l,al,tr)=>{x.beginPath();for(let i=0;i<=n;i++){if(q(i)>fim){const u=(fim-q(i-1))/(W/n);x.lineTo(fim,y[i-1]+(y[i]-y[i-1])*u);break}i?x.lineTo(q(i),y[i]):x.moveTo(0,y[i])}x.setLineDash(tr);x.lineWidth=l;x.globalAlpha=al;x.stroke()};
  const cor=x.strokeStyle;x.strokeStyle='#fff';f(w,2.1,.92,[.1,5.6]);x.strokeStyle=cor;f(v,3.6,1,[]);if(r===1)pronto(c)};
// uma pétala por ponto de saúde. Inteira quando está em ordem, curta quando pede atenção
const gravaFlor=(c,S,est,r=1)=>{const x=quadro(c,S,S),R=S/2-1.5,n=est.length,K=11;x.translate(S/2,S/2);x.lineWidth=.9;
  est.forEach((e,i)=>{x.save();x.rotate(i/n*VOLTA);const L=R*({bom:1,ale:.68}[e]||.5)*(.35+.65*r),W=R*(e==='bom'?.3:.25)*r,o=R*.07;x.strokeStyle=e==='bom'?iris(x,0,0,0,-R*1.5):e==='ale'?css('--alerta'):'#fff';x.globalAlpha=e==='sem'?.4:.92;
    for(let k=1;k<=K;k++){x.beginPath();for(let j=0;j<=90;j++){const t=j/90*VOLTA,a=(1-Math.cos(t))/2,X=Math.sin(t)*W*k/K*a**.6*1.6,Y=-(o+(L-o)*a);j?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()}x.restore()});if(r===1)pronto(c)};
// anel trançado que se completa quando a meta chega
const gravaAnel=(c,S,p,r=1)=>{const x=quadro(c,S,S),m=S/2,R=m-1.5,K=13,g=x.createConicGradient(-Math.PI/2,m,m),q=p*r;[[0,'--i1'],[.45,'--i2'],[.92,'--i3'],[1,'--i3']].forEach(([a,k])=>g.addColorStop(a,css(k)));x.lineWidth=.9;
  const f=(a,b)=>{for(let k=0;k<K;k++){x.beginPath();const N=Math.max(2,Math.round((b-a)*640));for(let j=0;j<=N;j++){const t=(a+(b-a)*j/N)*VOLTA,l=R*(.81+.19*Math.sin(9*t+k/K*VOLTA)),X=m+l*Math.sin(t),Y=m-l*Math.cos(t);j?x.lineTo(X,Y):x.moveTo(X,Y)}x.stroke()}};
  if(q<1){x.strokeStyle='#fff';x.globalAlpha=.2;f(q,1)}if(q>0){x.strokeStyle=g;x.globalAlpha=.95;f(0,q)}if(r===1)pronto(c)};
// linhas que entram juntas e se separam. O imposto sai primeiro, depois a inflação, e o que chega ao outro lado é o juro real
const geoFluxo=(W,H,v)=>{const T=v.r+v.i+v.t||1,B=H-12,a=(B-56)*Math.min(1,T/(v.mx||T)),y=q=>B-a*q/T,n=Math.max(8,Math.round(a/3.15)),p=2.1;return{T,B,a,y,n,p,x:[W*.2,W*.38,W*.42,W*.67],st:Math.round(n*v.t/T)*p,si:Math.round(n*v.i/T)*p}};
const gravaFluxo=(c,W,H,v,k=1)=>{const x=quadro(c,W,H),d=DENTE.get(c),g=geoFluxo(W,H,v),nr=v.r/g.T,ni=(v.r+v.i)/g.T,L=Array.from({length:g.n},(_,j)=>{const q=(j+.5)/g.n;return{y:g.y(q*g.T),k:q<=nr?0:q<=ni?1:2}}),grad=(...s)=>{const d=x.createLinearGradient(0,0,W,0);for(const[p,q]of s)d.addColorStop(p,q);return d},i1=css('--i1');
  const cor=[iris(x,0,0,W,0),grad([0,i1],[.4,'#fff'],[1,'#fff']),grad([0,i1],[.26,css('--perde')],[1,css('--perde')])],conta=[0,0,0];x.lineJoin=x.lineCap='round';if(k<1){x.beginPath();x.rect(0,0,W*k,H);x.clip()}
  for(let j=g.n-1;j>=0;j--){const l=L[j],o=conta[l.k]++,a=l.k?(l.k===2?g.x[0]:g.x[2])+o*g.p:0,b=l.k?(l.k===2?g.x[1]:g.x[3])+o*g.p:0;x.beginPath();
    for(let X=0;X<=W+4;X+=4){let y=l.y+Math.sin(X/23-j*.3)*1.06;if(l.k&&X>a)y-=(l.y+22)*((X-a)/(b-a))**2.15;if(d)y+=abreLinha(d,X,y);X?x.lineTo(X,y):x.moveTo(0,y);if(y<-16)break}
    x.strokeStyle=cor[l.k];x.lineWidth=l.k?1.06:1.75;x.globalAlpha=l.k===1?.62:.95;x.stroke()}
  x.globalAlpha=1;x.globalCompositeOperation='destination-out';const f=x.createLinearGradient(0,0,0,52);f.addColorStop(0,'rgba(0,0,0,.95)');f.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=f;x.fillRect(0,0,W,52);x.globalCompositeOperation='source-over';if(k===1)pronto(c)};
const notaFluxo=(W,H,v,bo)=>{const g=geoFluxo(W,H,v),yr=Math.max(g.y(v.r)-27,64),q=n=>(n<0?'−':'')+F1.format(Math.abs(n))+'%',t=(x,y,a,b,e)=>`<text class="n" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${e}">${a}</text><text x="${x.toFixed(1)}" y="${(y+17).toFixed(1)}" text-anchor="${e}">${b}</text>`;
  return t(bo,g.y(g.T)-28,q(v.r+v.i+v.t),'ao ano','start')+(v.t>.04?t(g.x[1]+g.st+7,21,q(v.t),'imposto','start'):'')+t(W-bo,21,q(v.i),'inflação','end')+t(W-bo,yr,q(v.real),'juro real','end')};
// relevo do rendimento. Cada período é um patamar da altura que rendeu por mês, e todas as linhas se encontram no zero
const gravaRelevo=(c,W,H,o,k=1)=>{const x=quadro(c,W,H),d=DENTE.get(c),n=o.v.length-1,q=i=>i/n*W,K=19;x.lineJoin=x.lineCap='round';x.strokeStyle='#fff';x.globalAlpha=.34;x.lineWidth=1;x.beginPath();x.moveTo(0,o.y0);x.lineTo(W,o.y0);x.stroke();
  const ir=iris(x,0,0,W,0),pe=css('--perde');
  for(const f of o.f){const a=Math.max(0,Math.floor(f.a/W*n)-1),b=Math.min(n,Math.ceil(f.b/W*n)+1),fraco=o.f.some(z=>z.on)&&!f.on?.3:1;x.save();x.beginPath();x.rect(f.a,0,f.b-f.a,H);x.clip();x.strokeStyle=f.ruim?pe:ir;
    for(let j=K-1;j>=0;j--){const s=1-j/K;x.beginPath();for(let i=a;i<=b;i++){const y=o.y0+(o.v[i]-o.y0)*s*k+Math.sin(q(i)/17-j*.34)*3.4*s*(1-s)*Math.min(1,Math.abs(o.v[i]-o.y0)/34)+(d&&j?abreLinha(d,q(i),o.y0+(o.v[i]-o.y0)*s)*Math.min(1,4*s*(1-s)+.15):0);i>a?x.lineTo(q(i),y):x.moveTo(q(i),y)}x.lineWidth=j?1:3;x.globalAlpha=(j?.22+.62*s:1)*fraco;x.stroke()}x.restore()}
  x.save();x.beginPath();x.rect(o.a,0,(o.b-o.a)*k,H);x.clip();x.strokeStyle='#fff';x.globalAlpha=.95;x.lineWidth=2;x.setLineDash([.1,5.4]);x.beginPath();for(let i=0;i<=n;i++)i?x.lineTo(q(i),o.w[i]):x.moveTo(0,o.w[i]);x.stroke();x.restore();if(k===1)pronto(c)};
// patamares com a passagem suave de um para o outro. X são as divisas, V o valor entre elas
const patamar=(X,V,folga=8)=>x=>{let i=0;while(i<X.length&&x>=X[i])i++;const v=V[i],m=j=>j<0||j>=X.length?folga:Math.min(folga,.32*Math.min(j?X[j]-X[j-1]:1e9,j<X.length-1?X[j+1]-X[j]:1e9)),s=t=>t*t*(3-2*t);
  if(i<X.length&&X[i]-x<m(i)){const t=(x-(X[i]-m(i)))/(2*m(i));return v+(V[i+1]-v)*s(t)}if(i&&x-X[i-1]<m(i-1)){const t=(x-(X[i-1]-m(i-1)))/(2*m(i-1));return V[i-1]+(v-V[i-1])*s(t)}return v};
// pilhas de notas. Cada linha é uma nota, apagada se foi gasta e colorida se sobrou. A última é cortada no tamanho do que falta para a nota inteira
const gravaPilhas=(c,W,H,o,k=1)=>{const x=quadro(c,W,H),n=o.m.length,cw=W/n,al=H-o.pe,p=al/(o.mx/o.u),ir=iris(x,0,0,W,0),pe=css('--perde');x.lineCap='round';x.lineWidth=Math.min(2.3,Math.max(1.1,p*.56));const fo=x.lineWidth/2;
  o.m.forEach((m,i)=>{const topo=Math.max(m.rl,m.sl)/o.u,q=k>=1?topo:topo*Math.max(0,Math.min(1,k*1.5-i/n*.5)),a=i*cw+Math.min(4,cw*.14)+fo,b=(i+1)*cw-Math.min(4,cw*.14)-fo,ga=Math.min(m.sl,m.rl)/o.u;
    for(let j=0;j<q;j++){const inteiro=Math.min(1,topo-j),v=j+.5*inteiro;x.strokeStyle=v<ga?'#fff':v<m.rl/o.u?ir:pe;x.globalAlpha=v<ga?(o.on===i?.62:.3):o.on==null||o.on===i?1:.42;x.setLineDash(m.est&&v>=ga?[.1,x.lineWidth*2.1]:[]);const y=al-(j+.5)*p;x.beginPath();x.moveTo(a,y);x.lineTo(a+(b-a)*Math.max(.02,inteiro),y);x.stroke()}});x.setLineDash([]);if(k===1)pronto(c)};
// o que foi gasto escorre da pilha do mês e se divide pelas categorias. Cada linha continua sendo uma nota
const gravaDerrama=(c,W,H,o,k=1)=>{const x=quadro(c,W,H),d=DENTE.get(c),N=soma(o.L.map(l=>l.n)),g=Math.min(2.6,o.larg/Math.max(1,N)),g0=Math.min(g,o.cw/Math.max(1,N)),ir=iris(x,0,0,0,H),s=t=>t*t*(3-2*t),dv=d&&{x:d.y,y:d.x,a:d.a};x.lineCap=x.lineJoin='round';x.strokeStyle=ir;
  if(k<1){x.beginPath();x.rect(0,0,W,H*k);x.clip()}let j=0;
  o.L.forEach((l,i)=>{const p=Math.min(g,(l.h-14)/l.n),fraco=o.on!=null&&o.on!==i;for(let t=0;t<l.n;t++,j++){const xt=o.xr-(N-1-j)*g,x0=o.xc+(j-(N-1)/2)*g0,y=l.y+(t-(l.n-1)/2)*p,R=Math.min(22+t*g,xt-l.x-2);x.beginPath();
    for(let Y=0;Y<=o.yb;Y+=3){let X=x0+(xt-x0)*s(Y/o.yb);if(dv)X+=abreLinha(dv,Y,X);Y?x.lineTo(X,Y):x.moveTo(X,Y)}
    let X=xt;for(let Y=o.yb+4;Y<y-R;Y+=5){X=xt+Math.sin(Y/25-j*.34)*Math.min(1,(Y-o.yb)/40)*Math.min(1,(y-R-Y)/30)*1.06;if(dv)X+=abreLinha(dv,Y,X);x.lineTo(X,Y)}
    x.lineTo(xt,y-R);x.quadraticCurveTo(xt,y,xt-R,y);for(let q=xt-R-4;q>l.x;q-=4)x.lineTo(q,y+Math.sin(q/13-j*.32)*.55);x.lineTo(l.x,y);
    x.lineWidth=Math.min(1.5,Math.max(.75,g*.56))*(t%3?1:1.3);x.globalAlpha=fraco?.2:t%3?.82:1;x.stroke()}});if(k===1)pronto(c)};
// roseta de um título, como a de uma apólice. A trança de fora tem n pontas e a de dentro tem m
const gravaSelo=(c,W,H,o,k=1)=>{const x=quadro(c,W,H),R=o.R,cx=o.x,cy=o.y;x.lineJoin='round';
  const g=x.createLinearGradient(cx-R,cy-R,cx+R,cy+R);g.addColorStop(0,o.cor);g.addColorStop(.55,'#fff');g.addColorStop(1,css('--i3'));x.strokeStyle=g;const tr=(K,n,a,b,s,al)=>{x.lineWidth=.85;x.globalAlpha=al*k;for(let j=0;j<K;j++){x.beginPath();const N=Math.max(240,n*26);for(let i=0;i<=N;i++){const t=i/N*VOLTA,l=R*(.55+.45*k)*(a+b*Math.sin(n*t+s*j/K*VOLTA)),u=t+s*(1-k)*.7;i?x.lineTo(cx+l*Math.cos(u),cy+l*Math.sin(u)):x.moveTo(cx+l*Math.cos(u),cy+l*Math.sin(u))}x.stroke()}};
  tr(Math.max(3,Math.min(14,Math.round(110/o.n))),o.n,.84,.15,1,.86);tr(Math.max(5,Math.min(11,Math.round(88/o.m))),o.m,.5,.15,-1,.8);tr(6,3,.2,.1,1,.8);
  // o desenho some aos poucos do lado do texto, e as linhas do papel entram por baixo
  const m=x.createLinearGradient(cx-R*.98,cy+R*.5,cx-R*.1,cy-R*.1);m.addColorStop(0,'#000000eb');m.addColorStop(.45,'#00000096');m.addColorStop(1,'#00000000');x.globalAlpha=1;x.globalCompositeOperation='destination-out';x.fillStyle=m;x.fillRect(0,0,W,H);x.globalCompositeOperation='destination-over';
  x.strokeStyle=o.cor;x.lineWidth=.8;x.globalAlpha=.15;for(let j=0;j<13;j++){x.beginPath();for(let q=0;q<=W;q+=5){const y=H*(.06+j/12*.98)+Math.sin(q/31-j*.42)*4.2;q?x.lineTo(q,y):x.moveTo(q,y)}x.stroke()}if(k===1)pronto(c)};
// guarda o que está na tela para ir de um cenário ao outro sem piscar
const fluxoDe=(c,s)=>{let v=null,t=null,para=null,viu=false,obs=null,tam='',andando=false;const W=()=>c.clientWidth,H=()=>c.clientHeight,mix=(a,b,k)=>Object.fromEntries(Object.keys(b).map(q=>[q,a[q]+(b[q]-a[q])*k])),risca=(a,k)=>{t=a;gravaFluxo(c,W(),H(),a,k)};
  const vai=mudou=>{if(!v||!W())return;tam=W()+'x'+H();s.setAttribute('viewBox',`0 0 ${W()} ${H()}`);s.innerHTML=notaFluxo(W(),H(),v,parseFloat(getComputedStyle(s).getPropertyValue('--bo'))||20);s.setAttribute('aria-label',`Rende ${F1.format(v.r+v.i+v.t)}% ao ano. O imposto leva ${F1.format(v.t)}, a inflação leva ${F1.format(v.i)} e o juro real é ${v.real<0?'negativo em ':''}${F1.format(Math.abs(v.real))}%.`);
    if(!viu){risca(v,0);obs??=new IntersectionObserver(E=>{if(!E.some(e=>e.isIntersecting))return;obs.disconnect();viu=andando=true;para=anima(1050,k=>{risca(v,k);if(k===1)andando=false})},{threshold:.3});obs.observe(c);return}
    if(!mudou||!t){if(!andando)risca(v,1);return}para?.();const de=t,ate=v;andando=true;para=anima(460,k=>{risca(mix(de,ate,k),1);if(k===1)andando=false})};cordas(s,c,()=>{if(v&&viu&&!andando&&W())risca(v,1)});
  new ResizeObserver(()=>{if(v&&W()&&W()+'x'+H()!==tam)vai(false)}).observe(c);return n=>{const m=JSON.stringify(n)!==JSON.stringify(v);v=n;vai(m)}};
// na primeira vez que um desenho aparece na tela ele se forma, depois só muda
const jaViu=new WeakMap, forma=(c,f,ms=800)=>{jaViu.get(c)?.para?.();const o={f};if(jaViu.has(c)&&jaViu.get(c).viu){o.viu=true;jaViu.set(c,o);return f(1)}jaViu.set(c,o);f(parado()?1:0);o.obs=new IntersectionObserver(E=>{if(!E.some(e=>e.isIntersecting))return;o.obs.disconnect();o.viu=true;const p=anima(ms,k=>jaViu.get(c)===o&&f(k));o.para=()=>{o.obs.disconnect();p?.()}},{threshold:.35});o.para=()=>o.obs.disconnect();o.obs.observe(c)};

// largura de um texto, para só escrever o que cabe
const regua=document.createElement('canvas').getContext('2d'), mede=(t,px,p=700)=>{regua.font=`${p} ${px}px Archivo,sans-serif`;return regua.measureText(t).width};
// reparte um retângulo em pedaços do tamanho de cada valor, o mais perto de quadrados que dá
const reparteArea=(L,x,y,w,h)=>{const S=[],T=soma(L.map(o=>o.v)),k=w*h/(T||1);let i=0;
  while(i<L.length){const lado=Math.min(w,h);let F=[],s=0,pior=Infinity;
    while(i+F.length<L.length){const a=L[i+F.length].v*k,t=s+a,q=Math.max(...[...F,a].map(z=>Math.max(lado*lado*z/(t*t),t*t/(lado*lado*z))));if(q>pior)break;F.push(a);s=t;pior=q}
    const e=lado?s/lado:0;let p=0;F.forEach((a,j)=>{const c=e?a/e:0;S.push(w>=h?{o:L[i+j],x,y:y+p,w:e,h:c}:{o:L[i+j],x:x+p,y,w:c,h:e});p+=c});if(w>=h){x+=e;w-=e}else{y+=e;h-=e}i+=F.length}
  return S};

// ---------- cor do app, com as cores das notas de real
const CORES=['100','2','5','10','20','50','200'];
const notaAtual=()=>{const n=document.documentElement.dataset.nota;return CORES.includes(n)?n:'100'};
const poeNota=n=>{const r=document.documentElement;if(n&&n!=='100')r.dataset.nota=n;else delete r.dataset.nota;document.querySelector('meta[name=theme-color]')?.setAttribute('content',css('--tinta'))};
try{poeNota(localStorage.getItem('pat-nota'))}catch{}

// ---------- tela
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const poe=(i,t)=>{$(i).textContent=t};
const ic=(n,c='')=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS('http://www.w3.org/2000/svg','use');s.setAttribute('class','i '+c);s.setAttribute('aria-hidden','true');u.setAttribute('href','#i-'+n);s.append(u);return s};
const selo=(s,n=s)=>{const e=el('span','sel '+s);e.append(ic(n));return e};
const quad=c=>{const q=el('i','quad');q.style.setProperty('--cor',c);return q};
// a parte de cada grupo no patrimônio, na cor do tipo de investimento
// com a mesma trama que o tipo tem no mapa
const TR_COR={'var(--c1)':'onda','var(--c2)':'sobe','var(--c3)':'mar','var(--c4)':'mar','var(--c5)':'reta','var(--c6)':'ponto'};
const parte=(p,c)=>{const e=el('span','parte',p>0&&p<.005?'<1%':F0.format(p*100)+'%');if(c){e.style.setProperty('--cor',c);if(TR_COR[c])e.dataset.t=TR_COR[c]}return e};
// medidor redondo. As linhas acesas são quanto a pessoa tem e o traço é o limite da regra
const arco=(m,v,s)=>{const X=(r,a)=>(66+r*Math.cos(a)).toFixed(2)+' '+(62+r*Math.sin(a)).toFixed(2),A=Math.PI*.83,T=Math.PI*1.34,n=document.createElementNS('http://www.w3.org/2000/svg','svg'),d=r=>`M${X(r,A)}A${r} ${r} 0 1 1 ${X(r,A+T)}`,R=[56,52.6,49.2,45.8,42.4,39];n.setAttribute('viewBox','0 0 132 100');n.setAttribute('class','arco');n.setAttribute('aria-hidden','true');
  let o=R.map(r=>`<path class="a" d="${d(r)}"/>`).join('');if(m){const p=Math.max(.012,Math.min(1,m.v/m.max)),k=A+T*Math.min(1,m.lim/m.max);o+=R.map((r,i)=>`<path class="b" pathLength="1" style="--p:${p.toFixed(4)};--w:${i*.05}s" d="${d(r)}"/>`).join('')+`<line x1="${X(35.5,k).replace(' ','" y1="')}" x2="${X(60,k).replace(' ','" y2="')}"/>`}
  n.innerHTML=o;const t=(y,c,x)=>{const e=document.createElementNS('http://www.w3.org/2000/svg','text');e.setAttribute('x',66);e.setAttribute('y',y);if(c)e.setAttribute('class',c);e.textContent=x;n.append(e)};t(s?65:70,'',v);if(s)t(81,'s',s);return n};
// as barras de uma lista são riscadas quando ela aparece na tela pela primeira vez. Sem isso, elas já nascem prontas
const riscadas=new Set, espia=new IntersectionObserver(E=>{for(const e of E)if(e.isIntersecting){espia.unobserve(e.target);riscadas.add(e.target.id);requestAnimationFrame(()=>e.target.classList.remove('espera'))}},{threshold:.15});
const entra=(...I)=>{if(!vivo())return;for(const i of I){const e=$(i);if(!riscadas.has(i)&&!e.classList.contains('espera')){e.classList.add('espera');espia.observe(e)}}};
for(const c of document.querySelectorAll('.cab')){if(!c.querySelector('p'))continue;const b=el('button','ajd');b.type='button';b.setAttribute('aria-label','O que é isso');b.setAttribute('aria-expanded','false');b.onclick=()=>b.setAttribute('aria-expanded',c.classList.toggle('ab'));c.append(b)}
const mil=v=>oculto?TAPA:Math.abs(v)<999.5?F0.format(v):F01.format(v/1e3)+NB+'mil', dcurta=n=>dmy(n).slice(0,6)+dmy(n).slice(8);
const par=(t,sub)=>{const e=el('span','nm');e.append(el('b','',t));e.firstChild.style.whiteSpace='normal';if(sub)e.append(el('small','',sub));return e};
// linha de uma lista com cor, nome, detalhe e valor
const lin=(t,v,o={})=>{const d=el('div',o.c),a=el('dt'),b=el('dd');if(o.cor)a.append(quad(o.cor));a.append(par(t,o.s));b.append(el('b',o.ruim?'ruim':'',v));if(!o.cor)d.style.gridTemplateColumns='minmax(0,1fr) auto';d.append(a,b);return d};
const barra=(id,G)=>$(id).replaceChildren(...G.filter(g=>g.v>0).map(g=>{const i=el('i');i.style.flex=g.v+' 1 0';i.style.setProperty('--cor',g.cor);return i}));
// só refaz uma lista quando ela muda, para não perder o toque de quem acabou de editar um campo
const muda=(i,...k)=>{const e=$(i),s=JSON.stringify(k);return e.dataset.k!==s&&!!(e.dataset.k=s)};
const P1=v=>sinal(Math.round(v*1e3))+F1.format(Math.abs(v)*100)+'%', P0=v=>v>0&&v<.005?'menos de 1%':F0.format(v*100)+'%', mais=v=>(Math.round(v)>0?'+':'')+rs(v), junta=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' e '+l.at(-1);

const semDados=(t,s='')=>{document.body.classList.add('cru');for(const i of['dH','juH','sH','bH','eH'])poe(i,t);for(const i of['dP','juP','sP','bP','eP'])poe(i,s);$('chips2').hidden=true;$('fig').hidden=false;ondasSoltas()};
const ganchos=[], maisAjustes=[], maisAvisos=[], notas={cdi:()=>''};let arq=null; // a versão fora do Claude pendura funções aqui
const mostra=()=>{pinta();for(const f of ganchos)f()};
const pinta=()=>{
  const n=R.length;$('bReg').disabled=!(temR&&temC&&temX);
  if(!temR||!temC||!temX)return;
  reune();FL=fluxo();$('fig').hidden=$('chips').hidden=n<2;
  if(n<2){poe('tRot',n?'Falta mais um registro':'Comece pelo seu total de hoje');poe('tTot',n?rs2(R[0].total):'R$'+NB+'0,00');poe('tSub',n?'Com o segundo total a análise começa.':'Toque em Registrar.');semDados('Registre dois totais para começar','Toque em Registrar.');return}
  document.body.classList.remove('cru');
  if(!PER.some(p=>p[0]===per))per='ano';
  an=analisa();if(!an.chips.some(p=>p[0]===per)){per='tudo';an=analisa()}
  montaK();const P=pontos();
  cabeca();periodo();resumoTela(P);meta();desempenho();ganhos();impostos();frente();juros();periodos();saude(P);carteira();plano();meses();numeros();
};

// ---------- abas
const ABAS={resumo:'Resumo',desempenho:'Desempenho',juros:'Juros',saude:'Saúde',carteira:'Carteira',meses:'Meses'};
const vai=()=>{const h=location.hash.slice(1),a=ABAS[h]?h:'resumo';for(const k in ABAS)$('v-'+k).classList.toggle('on',k===a);
  document.querySelector('.abas').style.setProperty('--n',Object.keys(ABAS).indexOf(a));document.querySelectorAll('.abas a').forEach(l=>l.hash==='#'+a?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'));poe('aba',ABAS[a]);scrollTo(0,0);if(a==='juros'&&an)juros()};
// a troca de aba e a peça que vira título são a mesma transição, em que uma coisa se transforma na outra
const passa=f=>{if(!vivo()||!document.startViewTransition||document.hidden)return f();const t=document.startViewTransition(f);for(const p of[t.ready,t.finished,t.updateCallbackDone])p.catch(()=>{});return t};
addEventListener('hashchange',()=>passa(vai));vai();

// ---------- topo do resumo
// os algarismos giram como em um contador. O texto de verdade fica junto, para o leitor de tela e para copiar
const gira=(h,t,rapido)=>{const C=[...t],n=c=>/\d/.test(c);let z=h.querySelector('.rolo');if(!vivo()){if(h.textContent!==t||z)h.textContent=t;return}
  if(!z||z.children.length!==C.length||[...z.children].some((e,i)=>(e.tagName==='I')!==n(C[i]))){z=el('span','rolo');z.setAttribute('aria-hidden','true');z.append(...C.map((c,i)=>{const e=el(n(c)?'i':'u');if(n(c)){const b=el('b');b.style.setProperty('--d',0);b.style.transitionDelay=i*26+'ms';e.append(b)}return e}));h.replaceChildren(el('span','dito',t),z);void z.offsetWidth}
  h.firstChild.textContent=t;z.classList.toggle('rapido',!!rapido);[...z.children].forEach((e,i)=>{if(n(C[i]))e.firstChild.style.setProperty('--d',C[i]);else e.dataset.c=C[i]})};
const total=(v,rapido)=>{const t=rs2(v);gira($('tTot'),t,rapido);$('tTot').style.setProperty('--l',oculto?12:Math.max(9,t.length))};
const cabeca=()=>{const u=R.at(-1),p=R.at(-2),d=u.total-p.total;poe('tRot','Meu patrimônio em '+dmy(u.n));total(u.total);poe('tSub',Math.abs(d)<.5?`Igual a ${dmy(p.n)}`:`${d>0?'+':'−'}${rs(Math.abs(d))} desde ${dmy(p.n)}`)};
const periodo=()=>{for(const i of['chips','chips2']){const c=$(i);c.hidden=an.chips.length<2;if(!muda(i,an.chips.map(x=>x[0]),per))continue;
  c.replaceChildren(...an.chips.map(([k,t])=>{const b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',k===per);b.onclick=()=>{per=k;try{localStorage.setItem('pat-periodo2',k)}catch{}mostra();c.querySelector('[aria-pressed=true]').focus({preventScroll:true})};return b}))}desenha()};

// ---------- gráfico
let esc=null,curva=null,naTela=null,indo=null,perVisto=null; // curva é o alvo, naTela é o que está desenhado agora
const passoBom=r=>{const e=10**Math.floor(Math.log10(r)),m=r/e;return(m<=1?1:m<=2?2:m<=2.5?2.5:m<=5?5:10)*e};
const desenha=()=>{
  const s=$('svg'),W=s.clientWidth,H=s.clientHeight;if(!an||!W)return;
  const P=an.pts,x0=P[0].n,x1=P.at(-1).n,vs=P.flatMap(p=>[p.v,p.w]);let lo=Math.min(...vs),hi=Math.max(...vs);
  // com crescimento grande a escala parte do zero. Em período curto ela aproxima, para a mudança aparecer
  if(hi-lo>hi*.3)lo=0;else{const q=passoBom((hi-lo||hi*.1||1)/2.6);lo=Math.max(0,Math.floor(lo/q)*q-q)}
  const bo=parseFloat(getComputedStyle($('tRot')).marginLeft)||20,m={r:Math.max(22,bo+2),t:34,b:140},X=n=>(n-x0)/(x1-x0)*(W-m.r),Y=v=>m.t+(hi-v)/(hi-lo||1)*(H-m.t-m.b);
  let o='';const ms=[];for(let n=x0;n<=x1;n++)if(iso(n).endsWith('-01'))ms.push(n);const pula=Math.max(1,Math.ceil(ms.length/Math.max(2,Math.floor(W/82))));
  ms.forEach((n,i)=>{if(i%pula)return;const x=X(n);if(x<24||x>W-26)return;o+=`<text x="${x.toFixed(1)}" y="${H-116}" text-anchor="middle">${MES[mes(n)].slice(0,3)}${mes(n)===0||i===0?' '+String(ano(n)).slice(2):''}</text>`});
  // o valor inicial fica acima das duas linhas. Se elas sobem muito rápido, vai para baixo delas
  const fv=suave(P.map(p=>[X(p.n),Y(p.v)])),fw=suave(P.map(p=>[X(p.n),Y(p.w)])),a=P[0],z=P.at(-1),ys=[0,.25,.5,.75,1].flatMap(t=>[fv(bo-6+t*70),fw(bo-6+t*70)]),em=Math.min(...ys)-11,ya=Y(a.v)-em>42?Math.max(...ys)+26:em;
  o+=`<text class="f" x="${bo}" y="${ya.toFixed(1)}">${mil(a.v)}</text>`;
  {const c=z.w>=z.v;o+=`<text x="${W-bo}" y="${(c?Math.min(Y(z.w)-12,Y(z.v)-19):Y(z.w)+24).toFixed(1)}" text-anchor="end">no CDI, ${mil(z.w)}</text>`}
  for(let i=an.i0+1;i<R.length;i++){const r=R[i];if(!r.aporte)continue;const p=P[i-an.i0-1],q=P[i-an.i0],x=(X(p.n)+X(q.n))/2-9,y=Y(p.v+(q.v-p.v)*.55);o+=x>74&&r.aporte>0&&(Math.abs(y-ya)>15||x-mede('+'+mil(r.aporte),13,650)>bo+mede(mil(a.v),13,650)+8)?`<text class="f" x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="end">+${mil(r.aporte)}</text>`:`<text class="f" x="${Math.max(20,X(q.n)+8).toFixed(1)}" y="${(Y(q.v)+(r.aporte>0?26:-14)).toFixed(1)}">${r.aporte>0?'+':'−'}${mil(Math.abs(r.aporte))}</text>`}
  P.forEach((p,i)=>{const u=i===P.length-1;o+=u?`<circle cx="${X(p.n)}" cy="${Y(p.v)}" r="13" fill="var(--i3)" opacity=".25"/><circle cx="${X(p.n)}" cy="${Y(p.v)}" r="6.500" fill="var(--i3)" stroke="var(--tinta)" stroke-width="2.500"/>`:i?`<circle cx="${X(p.n)}" cy="${Y(p.v)}" r="2.800" fill="#fff" stroke="var(--tinta)" stroke-width="1.500"/>`:''});
  s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.innerHTML=`<g id="notas">${o}</g><g id="mira"></g>`;
  s.setAttribute('aria-label',`Patrimônio de ${rs(P[0].v)} em ${dmy(x0)} a ${rs(P.at(-1).v)} em ${dmy(x1)}. O mesmo dinheiro no CDI seria ${rs(P.at(-1).w)}. Use as setas para ler cada registro.`);
  const N=Math.ceil(W/2.5),v=Array.from({length:N+1},(_,i)=>fv(i/N*W)),w=v.map((_,i)=>fw(i/N*W)),k=per+'|'+oculto,de=naTela,novo=perVisto!==k;
  curva={v,w,W,H,fim:W-m.r};const poe=(a,b,r)=>{naTela={v:a,w:b};gravaCurva($('ondas'),curva.W,curva.H,a,b,curva.fim,r)},aos=f=>parado()||$('notas').animate([{opacity:0},{opacity:1}],{duration:260,delay:f,fill:'backwards'});
  if(!de){aos(650);indo=anima(1050,r=>{poe(curva.v,curva.w,r);if(r===1)indo=null})}
  else if(novo&&de.v.length===v.length){indo?.();aos(300);indo=anima(500,r=>{const i=(p,q)=>p.map((y,j)=>y+(q[j]-y)*r);poe(i(de.v,curva.v),i(de.w,curva.w));if(r===1)indo=null})}
  else if(!indo)poe(v,w);
  perVisto=k;esc={X,Y,W,H,m,P};mira(null);
};
// sem registros ainda não há curva. Ficam só as linhas, paradas e retas
const ondasSoltas=()=>{const s=$('svg'),W=s.clientWidth,H=s.clientHeight;esc=null;naTela=null;s.replaceChildren();if(W)gravaCurva($('ondas'),W,H,Array(Math.ceil(W/2.5)+1).fill(H*.2),null,W)};
let alvo=null;
const mira=i=>{ // enquanto o dedo está no gráfico, o topo mostra aquele registro
  const antes=alvo;alvo=i;const g=$('mira');if(i==null||!esc){g?.replaceChildren();if(antes!=null)cabeca();return}
  const{X,Y,H,m,P}=esc,p=P[i],x=X(p.n),k=p.v-p.w;
  g.innerHTML=`<line x1="${x}" x2="${x}" y1="${m.t-18}" y2="${H-m.b}" stroke="#fff" stroke-opacity=".75" stroke-width="1.500"/><circle cx="${x}" cy="${Y(p.w)}" r="5" fill="#fff" stroke="var(--tinta)" stroke-width="2"/><circle cx="${x}" cy="${Y(p.v)}" r="8" fill="var(--i3)" stroke="var(--tinta)" stroke-width="2.500"/>`;
  poe('tRot',`T${an.i0+i}, em ${dmy(p.n)}`);total(p.v,true);if(i!==antes)treme(8);poe('tSub',i?`${k<0?'−':'+'}${rs(Math.abs(k))} contra o CDI`:'Ponto de partida');
};
cordas($('svg'),$('ondas'),()=>{if(curva&&naTela&&!indo)gravaCurva($('ondas'),curva.W,curva.H,naTela.v,naTela.w,curva.fim,1)});
{const s=$('svg'),acha=e=>{if(!esc)return;const x=e.clientX-s.getBoundingClientRect().left;let b=0,m=1e9;esc.P.forEach((p,i)=>{const d=Math.abs(esc.X(p.n)-x);if(d<m){m=d;b=i}});if(b!==alvo)mira(b)};
s.addEventListener('pointermove',acha);s.addEventListener('pointerdown',acha);s.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')mira(null)});s.addEventListener('pointercancel',()=>mira(null));document.addEventListener('pointerdown',e=>{if(alvo!=null&&!s.contains(e.target))mira(null)});s.addEventListener('blur',()=>mira(null));
s.addEventListener('keydown',e=>{const n=esc?.P.length;if(!n)return;const v={ArrowLeft:Math.max(0,(alvo??n)-1),ArrowRight:Math.min(n-1,(alvo??-1)+1),Home:0,End:n-1}[e.key];if(v!=null){e.preventDefault();mira(v)}else if(e.key==='Escape')mira(null)});
const olha=new ResizeObserver(()=>document.body.classList.contains('cru')?ondasSoltas():desenha());olha.observe(s)}

// ---------- pontos de saúde. Cada um tem a conta e a regra usada
const fechados=()=>X.filter(x=>x.ate===fimMes(x.mes)).map(x=>mesDe(x.mes));
const ANO=()=>{const q=an.chips.some(c=>c[0]==='ano')?'ano':'tudo';return q===per?an:analisa(q)};
const CVM='https://conteudo.cvm.gov.br/export/sites/cvm/legislacao/resolucoes/anexos/100/resol175.pdf';
const NOMES={reserva:'Reserva',banco:'Um banco só',empresa:'Uma empresa só',inflacao:'Inflação',cdi:'Rendimento',guardar:'Guardado'};
const pontos=()=>{
  const A=ANO(),q=tempo(A.dias),F=fechados(),G=F.slice(-12),gm=G.length?soma(G.map(t=>t.sl))/G.length:0,P=[],falta=(id,v)=>P.push({id,s:'sem',t:NOMES[id],v,c:'?',x:[]});
  // c e u são o número e a legenda do medidor, x são os pares da conta, n é um aviso curto e r é a regra
  const add=(id,ok,v,c,u,x,r,l,m,n='')=>P.push({id,s:ok?'bom':'ale',t:NOMES[id],v,c,u,x:x.filter(Boolean),r,l,m,n});
  if(!K)falta('reserva','Falta a planilha da B3');else if(!gm)falta('reserva','Falta ler o extrato');else{
    const se=soma(K.I.filter(x=>/^tesouro selic/i.test(x.n)).map(x=>x.v)),fo=Math.max(0,K.fora||0),pt=K.pt,li=pt?pt.livre:(se+fo)/gm<6?fo:0,me=(se+li)/gm,mx=Math.floor((se+fo)/gm),dv=fo>0&&!pt&&mx>=6&&mx>Math.floor(me),sp=['Separar o que está fora da B3',abreFora],x=[['Tesouro Selic',rs(se)],dv?['Fora da B3, sem separar',rs(fo)]:li>=1&&[pt?'Caixinhas e contas':'Fora da B3',rs(li)],['Você gasta por mês',rs(gm)]],m={v:me,lim:6,max:Math.max(12,me*1.15)};
    if(dv&&me<6)P.push({id:'reserva',s:'sem',t:NOMES.reserva,v:`Entre ${F1.format(me)} e ${mx} meses, falta separar`,c:`${Math.floor(me)} a ${mx}`,u:'meses',x,a:sp});else
    add('reserva',me>=6,dv?`Cobre de ${Math.floor(me)} a ${mx} meses de gastos`:`Cobre ${me<6?F1.format(me):Math.floor(me)} ${Math.floor(me)===1&&me>=6?'mês':'meses'} de gastos`,dv?`${Math.floor(me)} a ${mx}`:me<6?F1.format(me):String(Math.floor(me)),'meses',x,'A CVM recomenda de 6 a 12 meses de gastos.',['Ver','https://investidor10.com.br/conteudo/reserva-de-emergencia-o-que-e-como-criar-a-sua-114310/'],m,pt&&pt.cripto+pt.outros>=1?`Os ${rs(pt.cripto+pt.outros)} em cripto e outros não contam.`:dv?'Cripto não conta como reserva.':'');if(dv&&me>=6)P.at(-1).a=sp}
  if(!K){falta('banco','Falta a planilha da B3');falta('empresa','Falta a planilha da B3')}else{
    const g=agrupa(K.I.filter(x=>x.b),x=>x.b)[0];
    if(g){const s=g.v/K.base,vb=soma(K.I.filter(x=>x.b===g.n).map(x=>x.vb)),ok=vb<=25e4;
      add('banco',s<=.2&&ok,`${P0(s)} no ${g.n}`,P0(s).replace('menos de ','<'),g.n,[[`Em ${g.k} ${g.k>1?'títulos':'título'}`,rs(g.v)],['Pelo contrato',rs(vb)],['O FGC cobre até',rs(25e4)]],'Fundos comuns não passam de 20% em um banco.',['Regra da CVM',CVM],{v:s*100,lim:20,max:Math.max(40,s*115)},'Se o banco quebrar, o dinheiro trava até o FGC pagar.')}
    const e=agrupa(K.I.filter(x=>x.x.startsWith('Bolsa')&&x.c!=='ETF'&&x.c!=='Fundos'),x=>x.k.replace(/\d+$/,''))[0];
    if(e){const s=e.v/K.base;add('empresa',s<=.1,`${P0(s)} em ${e.x.k}`,P0(s).replace('menos de ','<'),e.x.k,[[`Em ${e.x.k}`,rs(e.v)],['Se cair pela metade',P1(-s/2)]],'Fundos comuns não passam de 10% em uma empresa.',['Regra da CVM',CVM],{v:s*100,lim:10,max:Math.max(20,s*115)})}}
  const lq=liquido(A),eu=lq?.eu??A.eu,real=(1+eu)/(1+A.ip)-1;
  add('inflacao',real>0,`${P1(Math.abs(real))} ${real>0?'acima':'abaixo'} em ${q}`,(real>0?'+':'')+P1(real),real>0?'acima':'abaixo',[['Você',P1(A.eu)],lq&&lq.ir>=1&&['Líquido de imposto',P1(lq.eu)],['IPCA',P1(A.ip)]],'Abaixo dela, o dinheiro compra menos mesmo com o saldo subindo.',null,{v:Math.max(0,eu),lim:Math.max(0,A.ip),max:Math.max(eu,A.ip,.01)*1.5});
  add('cdi',A.k>=1,`${A.re>0?F0.format(A.k*100)+'% do CDI':'Perdeu dinheiro'} em ${q}`,A.re>0?F0.format(A.k*100)+'%':'−'+mil(-A.re),A.re>0?'do CDI':'perdeu',[[A.re<0?'Perdeu':'Rendeu',rs(Math.abs(A.re))],['No CDI seria',rs(A.cdi)]],'O CDI é o que o Tesouro Selic paga, quase sem risco.',['Ver o desempenho','#desempenho'],{v:Math.max(0,A.k*100),lim:100,max:Math.max(130,A.k*110)});
  if(!F.length)falta('guardar','Falta ler o extrato');else{
    const d=cfg.bolsa?.valor&&cfg.bolsa.desde?.slice(0,7),D=F.filter(t=>d&&t.m>=d),L=D.length>1?D:F.slice(-3),t=soma(L.map(t=>t.n))/Math.max(1,soma(L.map(t=>t.rl))),ms=junta(L.map(t=>MES[+t.m.slice(5)-1]));
    add('guardar',t>=.2,t>0?`Sobram ${P0(t)} da renda`:'Está faltando dinheiro',(t<0?'−':'')+P0(Math.abs(t)),'da renda',[[`Entrou em ${ms}`,rs(soma(L.map(t=>t.rl)))],[t<0?'Faltou':'Sobrou',rs(Math.abs(soma(L.map(t=>t.n))))]],'A regra 50/30/20 sugere guardar 20%. Warren e Tyagi, 2005.',null,{v:Math.max(0,t*100),lim:20,max:100})}
  return P};

// ---------- resumo
const linhaLink=(s,t,sub,href,n)=>{const a=el('a');a.href=href;a.style.cssText='color:inherit;text-decoration:none;font-weight:400;grid-template-columns:auto minmax(0,1fr) 20px';a.append(selo(s,n||s),par(t,sub),ic('seta','seta'));return a};
const medidorLink=(p,href)=>{const a=el('a','ponto '+p.s);a.href=href;a.setAttribute('aria-label',`${p.t}. ${p.v}. ${p.s==='ale'?'Pede atenção':'Em ordem'}`);a.append(arco(p.m,p.c,p.u),par(p.t),selo(p.s));return a};
// de onde veio o crescimento, em degraus do primeiro ao último total
let exato=false; // um toque troca o valor arredondado pelo exato
const escada=()=>{const mil=v=>oculto?TAPA:exato?F0.format(v):Math.abs(v)<999.5?F0.format(v):F01.format(v/1e3)+NB+'mil',{pts,aporte,gu,re}=an,a=pts[0],z=pts.at(-1),L=[];let n=a.v;const d=(t,v,c)=>{L.push([t,Math.min(n,n+v),Math.abs(v),c,n+v,(v<0?'−':'+')+mil(Math.abs(v))]);n+=v};
  if(aporte)d(aporte>0?'Veio de fora':'Saiu',aporte,'var(--c6)');d(gu<0?'Você tirou':'Você guardou',gu,'var(--c3)');d(re<0?'Perdeu':'Rendeu',re,re<0?'var(--cor-ruim)':'var(--c1)');
  const mx=Math.max(a.v,z.v,...L.map(l=>l[1]+l[2]));$('oB').replaceChildren(...[[dcurta(a.n),0,a.v,'',a.v,mil(a.v),1],...L,[dcurta(z.n),0,z.v,'',z.v,mil(z.v),1]].map(([t,b,h,c,e,x,tot],i,A)=>{const l=el('li',tot?'total':'');l.style.cssText=`--a:${b/mx};--h:${h/mx};--e:${(i?A[i-1][4]:e)/mx};--cor:${c||'var(--ink)'}`;l.append(el('i'),el('b','',x),el('span','',t));return l}))};
$('oB').onclick=()=>{exato=!exato;treme(8);escada()};
const resumoTela=P=>{
  const{cresceu,aporte,gu,re,dias}=an,sb=sobraMes(),q=tempo(dias),A=P.filter(p=>p.s==='ale'),B=P.filter(p=>p.s==='bom'),I=[];
  poe('aH',A.length?`${A.length} ${A.length>1?'pontos pedem':'ponto pede'} atenção`:P.some(p=>p.s==='sem')?'Até aqui, tudo em ordem':'Nada pede atenção agora');
  // o que pede atenção vem primeiro, e os que estão em ordem completam a dupla
  const M=[...A,...['reserva','guardar','inflacao','empresa','banco','cdi'].map(i=>B.find(p=>p.id===i)).filter(Boolean)].slice(0,Math.max(2,A.length+A.length%2,4)),onde=p=>p.id==='cdi'?'#desempenho':p.id==='guardar'?'#meses':'#saude';
  if(muda('aT',M))$('aT').replaceChildren(...M.map(p=>medidorLink(p,onde(p))));entra('aT');
  $('cB3').hidden=!!K;const mf=fecha(),sr=P.find(p=>p.a&&p.s==='sem');if(sr){const b=linhaLink('info','Separe o que está fora da B3','Falta para a reserva','#saude','ajuste');b.onclick=e=>{e.preventDefault();sr.a[1]()};I.push(b)}
  const ab=mesAberto(),cp=copomPendente(),ip=ipcaFalta();
  if(!X.length)I.push(linhaLink('info','Leia um extrato','Mostra quanto você guarda e para onde vai o resto','#meses','abrir'));else if(ab&&ab<iso(hoje()).slice(0,7)&&ab!==mf)I.push(linhaLink('info',`Falta o extrato de ${MES[+ab.slice(5)-1]}`,'O gasto está estimado','#meses','abrir'));
  if(cp||ip){const b=linhaLink('info',cp?`O Copom decidiu em ${dmy(cp)}`:`Saiu a inflação de ${MES[+ip.slice(5)-1]}`,cp?'Confira se o CDI mudou':'Digite o número do IBGE','#resumo','ajuste');b.onclick=e=>{e.preventDefault();cp?abreCdi(cp):abreIpca()};I.push(b)}
  for(const f of maisAvisos){const a=f();if(a)I.push(a)}
  $('aL').hidden=!I.length;$('aL').replaceChildren(...I);
  const t=cresceu+aporte;poe('oH',`${t<0?'Caiu':'Cresceu'} ${curto(Math.abs(t))} em ${q}`);
  poe('oP',gu>0&&re>0?`Fora os aportes, ${F0.format(gu/cresceu*100)}% saiu do seu bolso e ${F0.format(100-Math.round(gu/cresceu*100))}% dos investimentos.`:re<0?'O que você guardou segurou o crescimento, porque os investimentos caíram.':'');
  escada();entra('oB')};

// ---------- meta
const MARCOS=[1e3,5e3,1e4,2.5e4,5e4,1e5,1.5e5,2e5,2.5e5,3e5,4e5,5e5,7.5e5,1e6,1.5e6,2e6,3e6,5e6,1e7];
const meta=()=>{
  const u=R.at(-1),T=taxas(),t0=T.at(-1)[1],t=cfg.taxa??t0,alvo=cfg.meta??MARCOS.find(m=>m>u.total*1.02)??u.total*2,c=diaria(t);
  const chega=s=>{let V=u.total,n=u.n;const F=n+21915;while(V<alvo&&n<F){if(util(n))V*=1+c;V+=s/30;n++}return V>=alvo?n:null};
  const G=Math.max(0,Math.round(ritmo())),S=[...new Set([0,G,1000,2500])].sort((a,b)=>a-b),v=S.map(s=>[s,chega(s)]),eu=v.find(x=>x[0]===G)[1],mx=Math.max(...v.map(x=>x[1]==null?0:x[1]-u.n),1);
  poe('mH',alvo<=u.total?`Você já passou de ${curto(alvo)}`:eu==null?`${curto(alvo)} fica a mais de 60 anos`:`${curto(alvo)} em ${MES[mes(eu)]} de ${ano(eu)}`);
  poe('mP',alvo>u.total?`Faltam ${rs(alvo-u.total)}`:'');$('mP').hidden=alvo<=u.total;poe('mN',`${G?`Guardando ${rs(G)} por mês, seu ritmo,`:'Sem guardar nada,'} e rendendo ${F02.format(t)}% ao ano, ${t===t0?'o CDI de hoje':'taxa que você escolheu'}. Sem imposto nem inflação.`);
  {const f=Math.min(1,u.total/alvo);poe('mB',F0.format(Math.floor(f*100))+'%');forma($('mC'),k=>gravaAnel($('mC'),132,f,k),1000)}
  $('cen').hidden=alvo<=u.total;$('cen').replaceChildren(...v.map(([s,n])=>{const l=el('li',s===G?'eu':''),i=el('i');i.style.width=n==null?'100%':(n-u.n)/mx*100+'%';l.append(el('span','',s?`${rs(s)} por mês${s===G?', seu ritmo':''}`:'Sem guardar'),el('b','',n==null?'mais de 60 anos':tempo(n-u.n)),i);return l}));
  if(document.activeElement!==$('mV'))$('mV').value=escreve(alvo);if(document.activeElement!==$('mT'))$('mT').value=F02.format(t);
};
$('mV').addEventListener('change',e=>{const v=le(e.target.value);salvaCfg({meta:v>0?v:null})});
$('mT').addEventListener('change',e=>{const v=le(e.target.value);salvaCfg({taxa:v!=null&&v>=0&&v<100&&v!==taxas().at(-1)[1]?v:null})});

// ---------- desempenho
const desempenho=()=>{
  const{i0,re,cdi,k,dias,eu,bm,ip}=an,q=tempo(dias),lq=liquido(an),real=(1+(lq?.eu??eu))/(1+ip)-1;
  poe('dH',re<=0?`Os investimentos perderam ${curto(-re)} em ${q}`:`Rendeu ${P1(eu)} em ${q}, ${F0.format(k*100)}% do CDI`);
  $('dP').replaceChildren(...[['Você',re],['No CDI',cdi]].map(([t,v])=>{const s=el('span');s.append(el('i'),t,el('b','',mais(v)));return s}));
  poe('kH',`${P1(Math.abs(real))} ${real>=0?'acima':'abaixo'} da inflação`);poe('kP',`${lq?'Já sem imposto. ':''}${real<0?'O dinheiro compra menos do que comprava.':k>=1?'O dinheiro ganhou poder de compra e passou do CDI.':'O dinheiro ganhou poder de compra, mas menos do que ganharia no CDI.'} A parte pontilhada é o imposto.`);
  const L=[['Você',eu,'eu',lq?.eu],['CDI',bm,'',lq?.bm],['Inflação',ip,'']],mx=Math.max(...L.map(x=>Math.abs(x[1])));
  colunas();
  entra('kL');$('kL').replaceChildren(...L.map(([t,v,c,l2])=>{const l=el('li',c+(v<0?' neg':'')),i=el('i'),s=el('span','nm');i.style.width=Math.abs(v)/mx*100+'%';s.append(el('b','',t));if(l2!=null&&v>0){s.append(el('small','',`${P1(l2)} líquido`));const u=el('u');u.style.width=Math.max(0,1-l2/v)*100+'%';i.append(u)}l.append(s,el('b',v<0?'ruim':'',(v>0?'+':'')+P1(v)),i);return l}));
};
// cada patamar é um período. A largura é o tempo, a altura é quanto rendeu por mês, e a área é o rendimento
let colAberta=null,rlvAlvo=null,rlvTela=null,rlvVivo=null,rlvViu=null;
const colunas=()=>{const{ps,i0}=an,x0=R[i0].n,L=R.at(-1).n-x0;
  const diz=p=>{const a=$('pGl');if(!p)return a.replaceChildren('Toque em um período');a.replaceChildren(`${dm(R[p.i-1].n)} a ${dm(R[p.i].n)}, `,el('b','',`${p.re<0?'perdeu':'rendeu'} ${rs(Math.abs(p.re))}`),`, no CDI ${rs(p.cd)}`)};
  if(!ps.some(p=>p.i===colAberta))colAberta=null;
  const B=ps.map(p=>{const b=el('button',p.ruim?'ruim':'');b.type='button';b.style.left=(R[p.i-1].n-x0)/L*100+'%';b.style.width=p.dias/L*100+'%';b.setAttribute('aria-pressed',p.i===colAberta);b.setAttribute('aria-label',`${dmy(R[p.i-1].n)} a ${dmy(R[p.i].n)}, ${p.re<0?'perdeu':'rendeu'} ${rs(Math.abs(p.re))}, CDI ${rs(p.cd)}`);
    b.onclick=()=>{treme(10);colAberta=colAberta===p.i?null:p.i;for(const o of B)o.setAttribute('aria-pressed',o===b&&colAberta===p.i);diz(colAberta===p.i?p:null);relevo()};return b});
  const M=[];for(let n=x0;n<x0+L;n++)if(iso(n).endsWith('-01'))M.push(n);const k=Math.max(1,Math.ceil(M.length/5));
  $('pB').replaceChildren(...B,...M.filter((_,i)=>i%k===0).filter(n=>(n-x0)/L>.04&&(n-x0)/L<.95).map(n=>{const t=el('small','',MES[mes(n)].slice(0,3));t.style.left=(n-x0)/L*100+'%';return t}));diz(ps.find(p=>p.i===colAberta));relevo()};
const relevo=()=>{const c=$('pC'),W=c.clientWidth,H=c.clientHeight;if(!an||!W)return;const{ps,i0}=an,x0=R[i0].n,L=R.at(-1).n-x0,g=$('pB').offsetLeft,X=n=>g+(n-x0)/L*(W-2*g),lo=Math.min(0,...ps.map(p=>p.rm)),hi=Math.max(1,...ps.map(p=>Math.max(p.rm,p.cm))),t=30,b=H-(lo<0?46:28),Y=v=>t+(hi-v)/(hi-lo)*(b-t),D=[x0,...ps.map(p=>R[p.i].n)].map(X),N=Math.ceil(W/2),fv=patamar(D,[0,...ps.map(p=>p.rm),0]),fw=patamar(D,[ps[0].cm,...ps.map(p=>p.cm),ps.at(-1).cm]);
  const o={v:Array.from({length:N+1},(_,i)=>Y(fv(i/N*W))),w:Array.from({length:N+1},(_,i)=>Y(fw(i/N*W))),y0:Y(0),a:D[0],b:D.at(-1),f:ps.map((p,i)=>({a:D[i]-(i?0:9),b:D[i+1]+(i===ps.length-1?9:0),ruim:p.ruim,on:p.i===colAberta}))};
  // só o melhor e o pior período levam o valor escrito
  const S=ps.slice().sort((a,b)=>b.re-a.re),E=ps.length>2?[S[0],S.at(-1)]:S,s=$('pN');s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.innerHTML=E.map(p=>{const i=ps.indexOf(p),tx=(p.re>0?'+':'')+rs(p.re),w=mede(tx,13.5,650)/2+6,x=Math.max(w+6,Math.min(W-w-6,(D[i]+D[i+1])/2)),y=p.rm<0?Y(p.rm)+19:Y(Math.max(p.rm,0))-10;return`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle">${tx}</text>`}).join('');
  const k=per+'|'+W,novo=rlvViu!==k,de=rlvTela;rlvAlvo=o;const risca=(q,r)=>{rlvTela=q;gravaRelevo(c,W,H,q,r)};
  if(!de){rlvVivo=anima(900,r=>{risca(rlvAlvo,r);if(r===1)rlvVivo=null})}
  else if(novo&&de.v.length===o.v.length){rlvVivo?.();const m=(p,q,r)=>p.map((y,j)=>y+(q[j]-y)*r);rlvVivo=anima(460,r=>{const z=rlvAlvo;risca({...z,v:m(de.v,z.v,r),w:m(de.w,z.w,r),y0:de.y0+(z.y0-de.y0)*r});if(r===1)rlvVivo=null})}
  else if(!rlvVivo)risca(o,1);rlvViu=k};
new ResizeObserver(relevo).observe($('pC'));cordas($('pB'),$('pC'),()=>{const c=$('pC');if(rlvAlvo&&!rlvVivo&&c.clientWidth)gravaRelevo(c,c.clientWidth,c.clientHeight,rlvAlvo,1)});
// ganho de cada ativo desde a compra
const GRUPOS={'Renda fixa':['CDBs','CDBs',1],'Ações':['Ações','ações',1],BDR:['BDRs','BDRs',1],ETF:['ETF','ETF',0],Fundos:['Fundos','fundos',1]};
const divi=(v,mx)=>{const d=el('span','div'),i=el('i',v<0?'neg':''),z=el('s'),w=Math.abs(v)/mx.t*100;i.style.left=(v<0?mx.z-w:mx.z)+'%';i.style.width=w+'%';z.style.left=mx.z+'%';d.append(i,z);return d};
const ganhos=()=>{
  $('sGan').hidden=!K;if(!K)return;
  const G=new Map;for(const x of K.I){const g=x.c==='Tesouro Direto'?x.n:x.c;let o=G.get(g);if(!o)G.set(g,o={n:GRUPOS[g]?.[0]||g,o:GRUPOS[g]?.[1]||g.replace(/^Tesouro /,''),p:GRUPOS[g]?.[2]??0,g:0,pg:0,fv:0,fk:0,L:[]});o.L.push(x);if(x.g==null){o.fv+=x.v;o.fk++}else{o.g+=x.g;o.pg+=x.pago}}
  const L=[...G.values()].sort((a,b)=>b.g-a.g),com=L.filter(o=>o.pg),lo=Math.min(0,...com.map(o=>o.g)),hi=Math.max(0,...com.map(o=>o.g)),mx={t:hi-lo||1,z:-lo/(hi-lo||1)*100},T=soma(com.map(o=>o.g)),a=com[0],b=com.at(-1),fk=soma(L.map(o=>o.fk)),fv=soma(L.map(o=>o.fv)),f=o=>`${o.o} ${o.g<0?o.p?'perdem':'perde':o.p?'ganham':'ganha'} ${curto(Math.abs(o.g))}`,M=s=>s[0].toUpperCase()+s.slice(1);
  poe('gH',!com.length?'Quanto cada ativo rendeu':a===b||a.g*b.g>=0?`Desde a compra, ${mais(T)}`:M(`${f(a)}, ${f(b)}`));
  {const s=semPreco().length;poe('gP',`Desde a compra, sem dividendos nem imposto.${fk?` ${fk>1?`${fk} posições estão`:'1 posição está'} sem preço de compra, ${rs(fv)}.`:''}`);$('bPre').hidden=!s;poe('bPre',s>1?`Digitar ${s} preços`:'Digitar 1 preço')}entra('gL');$('dNeg').hidden=!fk;
  $('gL').replaceChildren(...L.map(o=>{const cd=o.L.filter(x=>x.ep||x.p),m=cd.length?soma(cd.map(x=>x.v*(x.ep||x.p)))/soma(cd.map(x=>x.v)):0;
    return pasta('g'+o.n,o.n,o.pg?`${o.g>0?'+':''}${P1(o.g/o.pg)}${m?`, ${F0.format(m*100)}% do CDI`:''}`:'sem preço de compra',o.pg?mais(o.g):'',o.fk&&o.pg?`${o.fk} sem preço`:'',o.L.slice().sort((a,b)=>(b.g??-1e9)-(a.g??-1e9)).map(x=>folha(x,'g')),null,o.pg?divi(o.g,mx):null)}));
};
// parte contratada e parte de mercado
const aoAno=x=>x.ep||x.p?(1+diaria(taxas().at(-1)[1])*(x.ep||x.p))**252-1:x.ea??x.a??(/^tesouro selic/i.test(x.n)?taxas().at(-1)[1]/100:x.b&&(x.er??x.r)!=null?(1+ipca12()/100)*(1+(x.er??x.r))-1:null);
const frente=()=>{
  const F=fechados().slice(-12),gm=F.length?soma(F.map(t=>t.sl))/F.length:0,c=K?.I.filter(x=>aoAno(x)!=null)||[],C=soma(c.map(x=>x.v)),M=K?K.T-C:0;$('sFre').hidden=!K||!C;if(!K||!C)return;
  const i=soma(c.map(x=>x.v*aoAno(x)))/C,cd=taxas().at(-1)[1]/100,p=((1+i)**(1/252)-1)/diaria(cd*100),prec=(cd*(C+M)-C*i)/M;
  poe('qH',`${curto(C)} já rendem ${F0.format(p*100)}% do CDI`);
  const pm=C*((1+i)**(1/12)-1),pg=gm>0?`, ${P0(pm/gm)} dos gastos`:'';
  poe('qP',`CDBs e Tesouro Selic rendem isso com a bolsa subindo ou caindo.${M<1?'':prec>0?` Para a carteira toda empatar com o CDI, o resto precisa render ${P1(prec)} ao ano.`:' Mesmo com o resto parado, a carteira passa do CDI.'}`);entra('qB');
  barra('qB',[{v:C,cor:'var(--c1)'},{v:M,cor:'var(--c2)'}]);
  $('qL').replaceChildren(lin('Contratado',rs(C),{cor:'var(--c1)',s:`${rs(pm)} por mês${pg}`}),...M>=1?[lin('Do mercado',rs(M),{cor:'var(--c2)',s:junta(agrupa(K.I.filter(x=>aoAno(x)==null),x=>x.x.startsWith('Bolsa')?'bolsa':x.n.replace(/^Tesouro /,'')).map(g=>g.n))})]:[]);
};

// ---------- períodos
const dia=i=>{const d=el('span','d');d.append(el('i','','T'+i),dmy(R[i].n));return d};
// quanto a renda fixa que está na carteira rendeu entre duas datas
const ganhoFixo=(x,a,b)=>{const p=x.ep||x.p||(/^tesouro selic/i.test(x.n)?1:null),t=x.ea??x.a,z=x.b?x.er??x.r:null;if(p==null&&t==null&&z==null)return null;const i=Math.max(a,x.dc??(x.em?num(x.em):a));if(i>=b)return 0;
  const em=n=>z!=null?x.v*((1+z)**(uteis(Math.min(n,K.n),Math.max(n,K.n))/252)*(1+ipcaDe(Math.min(n,K.n),Math.max(n,K.n))))**(n<K.n?-1:1):p!=null?(n<K.n?x.v/cresce(segs(n,K.n),p):x.v*cresce(segs(K.n,n),p)):x.v*(1+t)**((n<K.n?-uteis(n,K.n):uteis(K.n,n))/252);return em(b)-em(i)};
const rendeuFixa=(a,b)=>soma(K.I.map(x=>ganhoFixo(x,a,b)||0));
const periodos=()=>{
  const{ps,i0,estranho}=an,b=ps.filter(p=>p.ruim).length,n=ps.length;
  poe('pH',n===1?(b?'O período rendeu menos que o CDI':'O período rendeu mais que o CDI'):b===0?`Os ${n} períodos passaram do CDI`:b===n?`Os ${n} períodos ficaram abaixo do CDI`:`${b} de ${n} períodos abaixo do CDI`);
  const o=$('obs');o.hidden=!estranho;if(estranho){const p=estranho,A=R[p.i-1],B=R[p.i],al=p.sobra>0?A:B,fx=K&&p.sobra<0&&Math.abs(B.n-K.n)<=10?rendeuFixa(A.n,B.n):0;
    o.firstElementChild.textContent=`${dm(A.n)} a ${dm(B.n)} destoa`;o.children[1].textContent=p.sobra>0?`Rendeu ${rs(p.re)}, ${F1.format(p.re/p.cd)} vezes o CDI. Entrou dinheiro de fora, ou faltou uma conta em ${dm(A.n)}?`:`Guardou ${rs(p.gu)} e o total ${p.g>=0?`subiu só ${rs(p.g)}`:`caiu ${rs(-p.g)}`}. ${fx>50?`Ou bolsa e Renda+ caíram ${rs(fx-p.re)}, ou faltou uma conta no total.`:'Os investimentos caíram, ou faltou uma conta no total?'}`;
    poe('bObs',`Corrigir ${dmy(al.n)}`);$('bObs').onclick=()=>abre(al,'fTotal')}
  if(!muda('per',ps,todos,R))return;
    const linhas=ps.map(p=>{const r=R[p.i],B=el('button','reg');B.type='button';B.onclick=()=>abre(R.find(x=>x.id===r.id));
    B.setAttribute('aria-label',`${dmy(r.n)}, total de ${rs2(r.total)}. ${p.re<0?'Perdeu':'Rendeu'} ${rs(Math.abs(p.re))}, o CDI daria ${rs(p.cd)}. Corrigir registro`);
    const f=el('span','f'+(p.ruim?' ruim':''),`${p.re<0?'perdeu':'rendeu'} ${rs(Math.abs(p.re))}`);
    B.append(dia(p.i),el('span','t',rs2(r.total)),el('span','c',`${p.gu<0?'Tirou':'Guardou'} ${rs(Math.abs(p.gu))} em ${p.dias} ${p.dias>1?'dias':'dia'}${r.aporte?`, mais aporte de ${rs(r.aporte)}`:''}`),f);
    const l=el('li');l.append(B);return l}).reverse();
  const r=R[i0],B=el('button','reg');B.type='button';B.onclick=()=>abre(R.find(x=>x.id===r.id));B.append(dia(i0),el('span','t',rs2(r.total)),el('span','c','Ponto de partida'));const l=el('li');l.append(B);linhas.push(l);
  const corta=!todos&&linhas.length>7;$('per').replaceChildren(...(corta?linhas.slice(0,5):linhas));$('bMais').hidden=!corta;poe('bMais',`Ver os ${linhas.length} registros`);
};
$('bMais').onclick=()=>{todos=true;periodos();$('per').children[5]?.firstElementChild.focus()};

// ---------- saúde
const pagos=x=>{ // pagamentos de um título do Tesouro, em anos a partir da posição, com o peso de cada um
  const A=(num(x.t)-K.n)/365.25,n=limpa(x.n);
  if(/renda\+/.test(n))return Array.from({length:240},(_,i)=>[A-i/12,1]).filter(p=>p[0]>0);
  if(/educa\+/.test(n))return Array.from({length:60},(_,i)=>[A-i/12,1]).filter(p=>p[0]>0);
  const L=[[A,1]];if(/juros semestrais/.test(n)){const c=(x.x==='IPCA'?1.06:1.1)**.5-1;for(let t=A;t>0;t-=.5)L.push([t,c])}return L};
const juro1=x=>{const r=x.x==='IPCA'?.07:.135,P=pagos(x),pv=r=>soma(P.map(([t,w])=>w*(1+r)**-t));return pv(r+.01)/pv(r)-1};
const oscila=()=>K.I.filter(x=>x.c==='Tesouro Direto'&&x.t&&!/^tesouro selic/i.test(x.n));
const saude=P=>{
  const ok=P.filter(p=>p.s==='bom').length,al=P.filter(p=>p.s==='ale'),n=P.filter(p=>p.s!=='sem').length;
  poe('sH',`${ok} de ${n} pontos em ordem`);poe('sP',al.length?`Olhe ${junta(al.map(p=>({banco:'o banco',cdi:'o CDI',inflacao:'a inflação',reserva:'a reserva',empresa:'a empresa',guardar:'a sobra do mês'})[p.id]))}`:n<P.length?'Falta a planilha ou o extrato':'Tudo dentro do limite');
  {const E=P.map(p=>p.s);forma($('sC'),k=>gravaFlor($('sC'),152,E,k),900)}
  if(muda('sL',P))$('sL').replaceChildren(...P.map(p=>{const d=el('details','ponto '+p.s),s=el('summary'),c=el('div','mais');d.open=abertas.has('s'+p.id);d.ontoggle=()=>d.open?abertas.add('s'+p.id):abertas.delete('s'+p.id);s.append(arco(p.m,p.c,p.u),par(p.t,p.v),selo(p.s==='sem'?'info':p.s));
    s.onclick=e=>{treme(8);const T=[...$('sL').children],f=()=>{for(const o of T)if(o!==d)o.open=false;d.open=!d.open};e.preventDefault();if(!temVira())return f();T.forEach((t,i)=>t.style.viewTransitionName='pt'+i);const z=()=>{for(const t of T)t.style.viewTransitionName=''};passa(f).finished.then(z,z)};
    if(p.s==='sem'&&!p.a)c.append(el('p','',p.v==='Falta ler o extrato'?'Leia um extrato na aba Meses.':'Abra a planilha na aba Carteira.'));
    if(p.x.length){const f=el('dl','fichas');f.append(...p.x.map(([a,b],i)=>ficha(a,b,{larga:p.x.length%2&&i===p.x.length-1})));c.append(f)}if(p.n)c.append(el('p','',p.n));if(p.a){const b=el('button','bt fio',p.a[0]);b.type='button';b.onclick=p.a[1];b.style.justifySelf='start';c.append(b)}
    if(p.r){const r=el('p','',p.r+' ');if(p.l){const a=el('a','',p.l[0]);a.href=p.l[1];r.append(a)}c.append(r)}d.append(s,c);return d}));entra('sL');
  for(const i of['sQue','sLiq'])$(i).hidden=!K;faltas();if(!K)return;
  // quedas
  const base=K.base,B=soma(K.I.filter(x=>x.x.startsWith('Bolsa')).map(x=>x.v)),T=oscila(),j=soma(T.map(x=>-juro1(x)*x.v)),b=B*.299,cr=(K.pt?.cripto||0)*.642,t=b+j+cr,g=ritmo(),nq=(B>0)+(T.length>0)+(cr>=1);
  poe('wH',`Uma queda forte tiraria ${curto(t)}`);poe('wP',`Seria ${P0(t/base)} do patrimônio.${g>100?` Guardando ${rs(g)} por mês, você repõe em ${tempo(t/g*30.4375)}.`:''}`);entra('wL');
  $('wL').replaceChildren(...[B>0&&['Bolsa cai 30%','como em março de 2020',b],T.length&&['Juro real sobe 1 ponto',`${junta([...new Set(T.map(x=>x.n.replace(/^Tesouro /,'')))])} ${T.length>1?'caem':'cai'} ${P0(j/soma(T.map(x=>x.v)))}`,j],cr>=1&&['Cripto cai 64%','como o bitcoin em 2022',cr],nq>1&&[nq>2?'Tudo junto':'Os dois juntos',g>100?`${tempo(t/g*30.4375)} guardando para repor`:`sobrariam ${rs(base-t)}`,t]].filter(Boolean).map(([a,s,v])=>{const l=el('li'),x=el('div','barrao'),i=el('i'),k=el('i');i.style.flex=(base-v)+' 1 0';k.style.flex=v+' 1 0';x.append(i,k);l.append(par(a,s),el('b','','−'+rs(v)),x);return l}));
  // liquidez
  const se=soma(K.I.filter(x=>/^tesouro selic/i.test(x.n)).map(x=>x.v)),fo=Math.max(0,K.fora||0),pr=K.I.filter(x=>x.b),p=soma(pr.map(x=>x.v)),me=base-se-fo-p,V=agrupa(pr.filter(x=>x.t),x=>x.t.slice(0,4)).sort((a,b)=>a.n<b.n?-1:1);
  poe('lH',p?`${P0(p/base)} está preso até ${V[0]?.n||'o vencimento'} ou depois`:'Nada está preso até o vencimento');poe('lP',p?'Sair de um CDB antes da hora exige vender com desconto, se houver comprador.':'');entra('lB','lC');
  const pt=K.pt,ri=pt?pt.cripto+pt.outros:0,mv=[B>0&&'bolsa',pt?.cripto>=1&&'cripto',T.length&&junta([...new Set(T.map(x=>x.n.replace(/^Tesouro /,'')))])].filter(Boolean),S=[['Sai em 1 dia',se+(pt?pt.livre:0),'var(--c1)',pt&&pt.livre>=1?'Tesouro Selic, caixinhas e contas':'Tesouro Selic'],['Fora da B3',pt?0:fo,'var(--c6)','sem separar'],['Sai em poucos dias',me+ri,'var(--c2)',junta(mv)],['Só no vencimento',p,'var(--c5)','CDBs']].filter(s=>s[1]>=1);
  barra('lB',S.map(s=>({v:s[1],cor:s[2]})));$('lL').replaceChildren(...S.map(s=>lin(s[0],rs(s[1]),{cor:s[2],s:`${P0(s[1]/base)}, ${s[3]}`})));
  $('lV').hidden=$('lC').hidden=!V.length;const mx=Math.max(...V.map(v=>v.v),1);const A=V.length?Array.from({length:+V.at(-1).n-+V[0].n+1},(_,i)=>String(+V[0].n+i)):[];$('lC').replaceChildren(...A.map(a=>{const v=V.find(v=>v.n===a),l=el('li',v?'':'nada'),i=el('i');i.style.height=(v?v.v/mx*104:3)+'px';l.append(el('b','',v?mil(v.v).replace(NB+'mil',''):''),i,el('span','',A.length>7?a.slice(2):a));return l}));
  const pv=pr.map(x=>[x,noFim(x)]).filter(([,f])=>f).sort((a,b)=>a[1].ve-b[1].ve).slice(0,3);$('lN').hidden=$('lNt').hidden=!pv.length;poe('lV','Quando os CDBs vencem, em mil reais');poe('lNt',pv.every(([,f])=>f.l!=null)?'Próximos, já sem imposto':'Próximos a vencer');$('lN').replaceChildren(...pv.map(([x,f])=>lin(x.n,`≈ ${rs(f.l??f.b)}`,{s:dmy(f.ve)})));
};
const faltas=()=>document.querySelectorAll('.falta').forEach(s=>{s.hidden=!!K;if(K||s.childElementCount)return;const d=el('div','vazio'),o=el('ol'),b=el('label','bt','Abrir planilha da B3');b.htmlFor='fPos';b.prepend(ic('abrir'));
  const a=el('span','','Entre na ');const k=el('a','','Área do Investidor da B3');k.href='https://www.investidor.b3.com.br/';a.append(k,'.');for(const t of[a,'Abra Posição e baixe em Excel.','Volte aqui e abra o arquivo.']){const l=el('li');l.append(typeof t==='string'?el('span','',t):t);o.append(l)}
  d.append(el('h2','','Traga sua carteira da B3'),el('p','nota','É lida só no seu aparelho.'),o,b);s.append(d)});

// ---------- carteira em pastas
const COR={'CDI e Selic':'var(--c1)',IPCA:'var(--c2)','Bolsa exterior':'var(--c3)','Bolsa Brasil':'var(--c4)',Prefixado:'var(--c5)'},cor=n=>COR[n]||'var(--c6)';
const abertas=new Set;let vista='x';
const pasta=(k,t,sub,val,sub2,F,c,d,p)=>{const e=el('details','pasta'),s=el('summary'),b=el('span','val',val);if(sub2)b.append(el('small','sub',sub2));if(p!=null)s.append(parte(p,c));s.append(par(t,sub),b,ic('seta','seta'));if(d)s.append(d);const n=el('div','dentro');n.append(...F);e.append(s,n);e.open=abertas.has(k);e.ontoggle=()=>e.open?abertas.add(k):abertas.delete(k);return e};
const nomeAt=x=>x.x.startsWith('Bolsa')?x.k:x.n;
const taxaTxt=x=>x.ep||x.p?F01.format((x.ep||x.p)*100)+'% do CDI':x.ea??x.a?F2.format((x.ea??x.a)*100)+'% ao ano':(x.er??x.r??x.mr)!=null?txTxt(tipoRF(x),x.er??x.r??x.mr):'';
const folha=(x,modo,t)=>{const b=el('button','folha'),v=el('span','val',modo==='g'?x.g==null?'pôr preço':mais(x.g):rs(x.v)),bo=x.x.startsWith('Bolsa'),tx=taxaTxt(x);b.type='button';
  const s2=modo==='g'?x.g==null?rs(x.v):P1(x.g/x.pago):x.g!=null&&(bo||x.ap)?`${x.g>=0?'ganha':'perde'} ${rs(Math.abs(x.g))}`:t?'':x.i;if(modo==='g'&&x.g<0)v.classList.add('ruim');if(modo==='g'&&x.g==null)v.style.color='var(--marca)';if(s2)v.append(el('small','sub',s2));
  b.append(par(t||nomeAt(x),bo?`${F02.format(x.q)} a ${rs2(x.vb/x.q)}${x.e?', emprestada':''}`:[tx&&tx+(x.ep&&Math.abs(x.ep-x.p)>.004?` para você, ${F01.format(x.p*100)}% no contrato`:''),x.t&&!t&&`vence em ${x.b?dmy(num(x.t)):x.t.slice(0,4)}`].filter(Boolean).join(', ')||x.x),v);b.onclick=()=>abreAt(x.orig||x);return b};
const ramos=(L,k,tot,modo)=>agrupa(L,nomeAt).map(g=>{const f=L.filter(x=>nomeAt(x)===g.n);return f.length===1?folha(f[0],modo):pasta(k+g.n,g.n,f[0].x.startsWith('Bolsa')?junta(f.map(x=>x.i)):`${f.length} títulos`,rs(g.v),P0(g.v/tot),f.sort((a,b)=>b.v-a.v).map(x=>folha(x,modo,x.x.startsWith('Bolsa')?x.i:`Vence em ${dmy(num(x.t))}`)))});
const mudou=(a,b)=>{const J=I=>{const m=new Map;for(const x of I){const o=m.get(x.k);if(o){o.q+=x.q;o.v+=x.v}else m.set(x.k,{...x})}return m},A=J(a),B=J(b),m=new Map;
  for(const k of new Set([...A.keys(),...B.keys()])){const x=A.get(k),y=B.get(k),n=nomeAt(y||x),o=m.get(n)||{n,r:0,m:0,a:0,b:0};
    if(x&&y){const q=Math.min(x.q,y.q)||1,r=q*(y.v/(y.q||1)-x.v/(x.q||1));o.r+=r;o.m+=y.v-x.v-r}else o.m+=y?y.v:-x.v;o.a+=x?.v||0;o.b+=y?.v||0;m.set(n,o)}
  return[...m.values()]};
const foraB3=()=>{const p=K.pt,b=el('button','bt fio',p?'Corrigir':'Separar'),n=el('p','nota',`É o seu total de ${dmy(K.r.n)} menos a soma da B3.`),f=(t,v,s)=>{const d=el('div','folha'),x=el('span','val',rs(v));d.append(par(t,s),x);return d};b.type='button';b.onclick=abreFora;b.style.margin='6px 0 10px';
  return[...p?[f('Caixinhas e contas',p.livre,'conta como reserva'),...p.cripto>=1?[f('Cripto',p.cripto,'não conta como reserva')]:[],...p.outros>=1?[f('Outros investimentos',p.outros,'não conta como reserva')]:[]]:[],n,b]};
// mapa da carteira. Cada peça é uma posição, do tamanho do valor dela, na cor do tipo. Trocar a organização move as peças
let MAPA=null;const PECAS=new Map;
// a peça tocada cresce até virar o título, e volta para o lugar dela quando a janela fecha
let pecaAb=null,nVira=0;const temVira=()=>vivo()&&!!document.startViewTransition&&!document.hidden;
const vira=(f,m)=>{const h=document.documentElement,b=pecaAb,id=++nVira;h.classList.remove('abre','fecha');h.classList.add('virando',m);const z=()=>{if(id!==nVira)return;h.classList.remove('virando',m);for(const e of[$('tCert'),b,...document.querySelectorAll('dialog')])if(e)e.style.viewTransitionName=''};passa(f).finished.then(z,z)};
const viraTitulo=(b,f)=>{treme(10);if(!temVira())return f();pecaAb=b;b.style.viewTransitionName='titulo';vira(()=>{b.style.viewTransitionName='';f();const D=document.querySelector('dialog[open]');if(D)D.style.viewTransitionName='janela';if(D===$('dAt'))$('tCert').style.viewTransitionName='titulo';else pecaAb=null},'abre')};
const fechaTitulo=()=>{const b=pecaAb,D=$('dAt'),q=b?.isConnected&&b.offsetWidth?b.getBoundingClientRect():null;pecaAb=null;if(!q||q.bottom<70||q.top>innerHeight-90||!temVira())return D.close();pecaAb=b;D.style.viewTransitionName='janela';if($('tCert').getBoundingClientRect().bottom>90)$('tCert').style.viewTransitionName='titulo';vira(()=>{D.style.viewTransitionName=$('tCert').style.viewTransitionName='';D.close();b.style.viewTransitionName='titulo'},'fecha');pecaAb=null};
const apelido=x=>x.x.startsWith('Bolsa')?[x.k]:x.b?[`${x.b} ${x.t.slice(0,4)}`,x.b,x.b.split(' ')[0]]:[x.n.replace(/^Tesouro /,''),x.n.replace(/^Tesouro /,'').split(' ')[0]];
// a trama de cada tipo imita o jeito dele. Prefixado é reta, CDI é onda calma, IPCA sobe e bolsa balança
const TRAMA={'CDI e Selic':'onda',IPCA:'sobe',Prefixado:'reta','Bolsa Brasil':'mar','Bolsa exterior':'mar',Cripto:'raio'};
const CURTO={'Bolsa exterior':'Exterior','Bolsa Brasil':'Brasil','Fora da B3':'Fora','Sem vencimento':'Sem prazo','BTG Pactual':'BTG','Rico, XP ou Clear':'Grupo XP'};
const mapa=()=>{const c=$('bB'),W=c.clientWidth,H=c.clientHeight;if(!K||!MAPA||!W)return;const vi=new Set,f=[];c.style.setProperty('--W',W+'px');c.style.setProperty('--H',H+'px');
  for(const g of reparteArea(MAPA.filter(g=>g.v>0).sort((a,b)=>b.v-a.v),0,0,W,H)){const x=g.x+3,y=g.y+3,w=g.w-6,h=g.h-6,rot=w>44&&h>44?18:0;if(w<=0||h<=0)continue;
    const poePeca=(k,tag,x,y,w,h)=>{let e=PECAS.get(k);const novo=!e;if(novo){e=el(tag);if(tag==='button')e.type='button';PECAS.set(k,e)}e.style.cssText+=`;left:${x}px;top:${y}px;width:${Math.max(0,w)}px;height:${Math.max(0,h)}px`;vi.add(k);f.push(e);return e};
    if(rot){const t=P0(g.o.v/K.base),n=g.o.n,q=CURTO[n]||n;poePeca('g'+n,'span',x,y,w,16).textContent=[n+' '+t,q+' '+t,q,t].find(k=>mede(k,12.5,600)<=w)||''}
    for(const p of reparteArea(g.o.L.slice().sort((a,b)=>b.v-a.v),x,y+rot,w,h-rot)){const o=p.o,pw=p.w-2,ph=p.h-2,b=poePeca('p'+o.k,'button',p.x+1,p.y+1,pw,ph);b.style.setProperty('--x',p.x+1+'px');b.style.setProperty('--y',p.y+1+'px');b.style.setProperty('--cor',o.cor);b.dataset.t=o.t;b.onclick=()=>viraTitulo(b,o.abre);b.setAttribute('aria-label',`${o.nome[0]}, ${rs(o.v)}, ${P0(o.v/K.base)}`);
      let q=null;for(const[c,px,fator,folga]of pw>100&&ph>58?[['gde',16,1,18]]:[['',13,1,12],['',12,1,12],['fino',12.5,.83,7],['fino',11.5,.83,6.5]]){const n=ph>=px*1.2+6&&o.nome.find(n=>mede(n,px)*fator<=pw-folga);if(n){q=[c,px,n];break}}
      b.className=q?.[0]||'';b.style.fontSize=(q?.[1]||12)+'px';b.replaceChildren(...q?[el('b','',q[2]),...ph>=q[1]*2.5+8?[el('small','',P0(o.v/K.base))]:[]]:[])}}
  for(const[k,e]of PECAS)if(!vi.has(k)){e.remove();PECAS.delete(k)}for(const e of f)if(e.parentNode!==c)c.append(e);};
new ResizeObserver(mapa).observe($('bB'));document.fonts?.ready.then(()=>mapa());
const montaMapa=G=>{const n=new Map(K.I.map((x,i)=>[x,i])),pc=(x,i)=>{const o=x.orig||x;return{k:n.get(o)+(x.orig&&i?'.'+i:''),nome:apelido(x),v:x.v,cor:cor(x.x),t:TRAMA[x.x]||'ponto',abre:()=>abreAt(o)}},vt=new Map;
  MAPA=G.map(([nm,L])=>({n:nm,v:soma(L.map(x=>x.v)),L:L.map(x=>{const o=x.orig||x,i=vt.get(o)||0;vt.set(o,i+1);return pc(x,i)})}));
  if(K.fora>0){const p=K.pt,L=(p?[[['Caixinhas e contas','Caixinhas'],p.livre],[['Cripto'],p.cripto],[['Outros'],p.outros]]:[[['Fora da B3','Fora'],K.fora]]).filter(x=>x[1]>=1).map(([t,v],i)=>({k:'fora'+(i||''),nome:t,v,cor:'var(--c6)',t:TRAMA[t[0]]||'ponto',abre:abreFora}));MAPA.push({n:'Fora da B3',v:K.fora,L})}mapa()};
const carteira=()=>{
  for(const i of['sPas','sArq','bB','bVis'])$(i).hidden=!K;faltas();
  if(!K){MAPA=null;poe('bH','Sua carteira, organizada');poe('bP','Falta só a planilha da B3');return}
  const{p,I,T,Tb,fora,base}=K,n=K.n,G=agrupa(I,x=>x.x).map(g=>({...g,cor:cor(g.n)})),cd=G.find(g=>g.n==='CDI e Selic')?.v||0,i=POS.indexOf(p),ant=POS[i-1];
  if(fora>0)G.push({n:'Fora da B3',v:fora,k:0,cor:'var(--c6)'});
  poe('bH',`${P0(cd/base)} do patrimônio acompanha o CDI`);
  poe('bP',`${rs(T)} na B3 em ${dmy(n)}`);
  const V=[['x','Índice'],['i','Corretora'],['a','Ano'],['t','Prazo'],...ant?[['m','Mudança']]:[]];if(!V.some(v=>v[0]===vista))vista='x';
  $('bVis').replaceChildren(...V.map(([k,t])=>{const b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',k===vista);b.onclick=()=>{vista=k;carteira();$('bVis').querySelector('[aria-pressed=true]').focus({preventScroll:true})};return b}));
  let L,nota='';const c=(v,k)=>`${k} ${k>1?'posições':'posição'}`,porTipo=()=>agrupa(I,x=>x.x).map(g=>[g.n,I.filter(x=>x.x===g.n)]);let Z=porTipo();
  if(vista==='x')L=G.map(g=>g.k?pasta('x'+g.n,g.n,c(g.v,g.k),rs(g.v),'',ramos(I.filter(x=>x.x===g.n),'x'+g.n,base),g.cor,null,g.v/base):pasta('xfora',g.n,K.pt?'caixinhas e o resto':'sem separar',rs(g.v),'',foraB3(),g.cor,null,g.v/base));
  if(vista==='i'){L=agrupa(I,x=>x.i).map(g=>pasta('i'+g.n,g.n,c(g.v,g.k),rs(g.v),'',ramos(I.filter(x=>x.i===g.n),'i'+g.n,base),'',null,g.v/base));Z=agrupa(I,x=>x.i).map(g=>[g.n,I.filter(x=>x.i===g.n)]);if(I.some(x=>x.i===GXP))nota='Na renda fixa, a B3 não diz se é Rico, XP ou Clear.'}
  if(vista==='a'){const A=porAno(I);L=A.map(o=>pasta('a'+o.n,o.n==='Sem data'?o.n:'Compras de '+o.n,o.n==='Sem data'?`${o.L.length} ${o.L.length>1?'posições':'posição'}, toque para pôr a data`:`${rs(o.pg)} em ${o.L.length} ${o.L.length>1?'posições':'posição'}`,rs(o.v),o.pg&&o.n!=='Sem data'?mais(o.g):'',o.L.slice().sort((a,b)=>b.v-a.v).map(x=>folha(x)),'',null,o.v/base));Z=A.map(o=>[o.n,o.L]);nota=''}
  if(vista==='t'){const f=I.filter(x=>x.t),s=I.filter(x=>!x.t);L=agrupa(f,x=>x.t.slice(0,4)).sort((a,b)=>a.n<b.n?-1:1).map(g=>{const M=f.filter(x=>x.t.startsWith(g.n)).sort((a,b)=>a.t<b.t?-1:1);return pasta('t'+g.n,g.n,`${junta([...new Set(M.map(nomeAt))])}, em ${tempo(Math.max(1,num(M[0].t)-hoje()))}`,rs(g.v),'',M.map(x=>folha(x)),'',null,g.v/base)});Z=agrupa(f,x=>x.t.slice(0,4)).map(g=>[g.n,f.filter(x=>x.t.startsWith(g.n))]);if(s.length){L.push(pasta('tsem','Sem vencimento',c(soma(s.map(x=>x.v)),s.length),rs(soma(s.map(x=>x.v))),'',ramos(s,'tsem',base),'',null,soma(s.map(x=>x.v))/base));Z.push(['Sem vencimento',s])}}
  if(vista==='m'){const M=mudou(calcula(ant),I),re=soma(M.map(o=>o.r)),mv=soma(M.map(o=>o.m)),F=M.filter(o=>Math.abs(o.r)>=.5||Math.abs(o.m)>=.5).sort((a,b)=>Math.abs(b.r)-Math.abs(a.r)),lo=Math.min(0,...F.map(o=>o.r)),hi=Math.max(0,...F.map(o=>o.r)),mx={t:hi-lo||1,z:-lo/(hi-lo||1)*100};
    nota=`Desde ${dmy(num(ant.d))}, ${re<0?'perdeu':'rendeu'} ${rs(Math.abs(re))}. Compras menos vendas, ${rs(mv)}.`;
    L=F.map(o=>{const d=el('div','folha'),v=el('span','val'+(o.r<0?' ruim':''),Math.abs(o.r)<.5?mais(o.m):mais(o.r));v.append(el('small','sub',`${rs(o.a)} viraram ${rs(o.b)}`));d.append(par(o.n,o.a<.5?'entrou na carteira':o.b<.5?'saiu da carteira':o.m>.5?`mais ${rs(o.m)} em compras`:o.m<-.5?`menos ${rs(-o.m)} em vendas`:'só mudança de preço'),v);if(Math.abs(o.r)>=.5)d.append(divi(o.r,mx));return d})}
  $('bN').hidden=!nota;poe('bN',nota);$('bL').className='pastas'+(vista==='m'?' semq':'');$('bL').replaceChildren(...L);montaMapa(Z);
  poe('aqP',`A de ${dmy(n)} está ${p.conta?'na sua conta, e o Claude consegue ler se você pedir':'só neste aparelho'}.${Tb-T>50?` Ela soma ${rs(Tb-T)} a mais, porque conta pelo contrato os CDBs que você comprou com desconto.`:''}`);
  $('bDl').hidden=POS.length<2;$('bD').replaceChildren(...POS.map(x=>{const o=el('option','',dmy(num(x.d)));o.value=x.d;o.selected=x.d===posD;return o}).reverse());
};
$('bD').onchange=e=>{posD=e.target.value;mostra()};

// ---------- meses
const mesDe=m=>{const a=iniMes(m),h=Math.min(fimMes(m),Math.max(hoje(),R.at(-1)?.n??0)),x=X.find(x=>x.mes===m),t={m,x,f:0,b:0,x2:0,s:0,g:0};
  for(let n=a;n<=h;n++){const d=doDia(n);t.f+=d.f;t.b+=d.b;t.x2+=d.x;t.s+=d.s;t.g+=d.g}t.fixa=t.f+t.b;t.r=t.fixa+t.x2;t.s+=t.g;t.n=t.r-t.s;
  // dinheiro que outra pessoa mandou para pagar uma conta abate o gasto, até o tamanho dele
  t.ab=Math.min(t.s,Math.max(0,t.x2));t.sl=t.s-t.ab;t.rl=t.r-t.ab;return t};
// quanto sobra por mês desde que a bolsa começou e quanto sobrava antes, só com meses de extrato completo
const sobraMes=()=>{const F=fechados(),d=cfg.bolsa?.valor&&cfg.bolsa.desde?cfg.bolsa.desde.slice(0,7):null,md=l=>l.length?soma(l.map(t=>t.n))/l.length:null;return{d:md(F.filter(t=>d&&t.m>=d)),a:md(F.filter(t=>!d||t.m<d)),u:md(F.slice(-3)),n:F.length}};
const mesAberto=()=>{if(!X.length)return iso(hoje()).slice(0,7);const n=Math.max(...X.map(x=>x.ate))+1;return n<=hoje()?iso(n).slice(0,7):X.at(-1).fonte==='mao'?X.at(-1).mes:null};
const nomeMes=m=>MES[+m.slice(5)-1]+' de '+m.slice(0,4);
const meses=()=>{
  const u=hoje(),M=[];for(let n=Math.min(...X.slice(0,1).map(x=>iniMes(x.mes)),...AN.map(a=>iniMes(mesN(a.n))));n<=u;n=fimMes(iso(n).slice(0,7))+1)M.push(mesDe(iso(n).slice(0,7)));
  const sb=sobraMes(),dois=sb.d!=null&&sb.a!=null,ab=mesAberto();
  const folga=v=>`${v<0?'Faltam':'Sobram'} ${rs(Math.abs(v))} por mês`;
  poe('eH',!sb.n?'Leia seu extrato para ver quanto sobra':dois?`${folga(sb.d)} desde a bolsa`:folga(sb.u));
  poe('eP',!X.length?'De qualquer banco, em PDF, CSV, OFX ou Excel.':dois?`Antes ${sb.a<0===sb.d<0?'eram':sb.a<0?'faltavam':'sobravam'} ${rs(Math.abs(sb.a))}`:'Renda menos o que saiu do seu bolso');
  $('bGasto').hidden=!ab||!X.length;$('mCol').hidden=!M.length;if(!X.some(x=>x.mes===mesAb)&&!GX[mesAb])mesAb=mesesDet().filter(m=>X.some(x=>x.mes===m)||AN.some(a=>mesN(a.n)===m)).at(-1)||mesesDet().at(-1)||null;$('mColl').hidden=!M.length||!!GX[mesAb];if(ab)poe('bGasto',`Digitar ${MES[+ab.slice(5)-1]}`);
  if(!muda('mes',M,todosM,mesAb))return destino();
  colunasMes(M);const L=M.map(t=>{
    const semX=!t.x,toca=semX||t.x.fonte==='mao'||t.x.ate<Math.min(u,fimMes(t.m)),B=el(toca?'button':'div','reg');if(toca){B.type='button';B.onclick=()=>abreMes(t.m)}
    const n=t.n,nm=nomeMes(t.m).replace(' de ',' ');B.append(el('span','d',nm[0].toUpperCase()+nm.slice(1)),el('span','t'+(n<0?' ruim':''),(n<0?'faltou ':semX?'':'sobrou ')+(semX?'cerca de ':'')+rs(Math.abs(n))),el('span','c',`renda ${nu(t.rl)}`),el('span','f',`gastos ${semX?'de cerca de ':''}${nu(t.sl)}${!semX&&t.g>=1?', parte estimada':''}`));
    const l=el('li');l.append(B);return l}).reverse();
  const corta=!todosM&&L.length>8;$('mes').replaceChildren(...(corta?L.slice(0,6):L));$('bMeses').hidden=!corta;poe('bMeses',`Ver os ${L.length} meses`);destino();
};
// cada linha da pilha é uma nota. A pilha inteira é a renda do mês, embaixo o que foi gasto e em cima o que sobrou
let mesAb=null,plh=null,plhViu='';const NOTAS=[2,5,10,20,50,100,200,500,1e3,2e3,5e3,1e4,2e4,5e4,1e5];
const cabeMes=()=>Math.max(6,Math.min(14,Math.floor(($('mCol').clientWidth||innerWidth-40)/26)));
// as pilhas mostram os últimos meses que cabem, ou recuam até o mês escolhido
const colunasMes=M=>{const cb=cabeMes(),ki=M.findIndex(t=>t.m===mesAb),ff=ki>=0&&ki<M.length-cb?ki+cb:M.length,L=M.slice(Math.max(0,ff-cb),ff),mx=Math.max(1,...L.map(t=>Math.max(t.rl,t.sl))),u=NOTAS.find(n=>mx/n<=50)||mx/50,nm=t=>{const n=nomeMes(t.m);return n[0].toUpperCase()+n.slice(1)};if(!L.some(t=>t.m===mesAb)&&!GX[mesAb])mesAb=null;
  const diz=t=>{const a=$('mColl');if(!t)return a.replaceChildren(`${oculto?'A pilha é a sua renda':`Cada linha é ${u<=200?'uma nota de ':''}${rs(u)}`}, as coloridas sobraram`);a.replaceChildren(`${nm(t).replace(' de ',' ')}, `,el('b','',`${t.n<0?'faltaram':'sobraram'} ${rs(Math.abs(t.n))}`),` de ${rs(t.rl)}${t.x?'':', estimado'}`)};
  const B=L.map(t=>{const b=el('button',t.x?'':'est');b.type='button';b.setAttribute('aria-pressed',t.m===mesAb);b.setAttribute('aria-label',`${nm(t)}, ${t.n<0?'faltaram':'sobraram'} ${rs(Math.abs(t.n))}`);
    b.append(el('small','',MES[+t.m.slice(5)-1][0].toUpperCase()));b.onclick=()=>{treme(10);if(GX[t.m])return escolheMes(t.m);mesAb=mesAb===t.m?null:t.m;for(const o of B)o.setAttribute('aria-pressed',o===b&&mesAb===t.m);diz(mesAb===t.m?t:null);plh.on=mesAb===t.m?L.indexOf(t):null;pilhas()};return b});
  plh={M,m:L.map(t=>({rl:Math.max(0,t.rl),sl:Math.max(0,t.sl),est:!t.x})),mx,u,pe:24,on:L.some(t=>t.m===mesAb)?L.findIndex(t=>t.m===mesAb):null};$('mBt').replaceChildren(...B);diz(L.find(t=>t.m===mesAb));pilhas()};
const pilhas=()=>{const c=$('mCv'),W=c.clientWidth,H=c.clientHeight;if(!plh||!W)return;const k=plh.m.length+'|'+W;if(!plhViu){plhViu=k;return anima(1000,r=>gravaPilhas(c,W,H,plh,r))}plhViu=k;gravaPilhas(c,W,H,plh,1)};
// com a aba escondida não dá para medir, então ao aparecer confere se cabem mais meses
new ResizeObserver(()=>{if(plh&&$('mCv').clientWidth&&Math.min(plh.M.length,cabeMes())!==plh.m.length){colunasMes(plh.M);destino()}else pilhas()}).observe($('mCv'));
$('bMeses').onclick=()=>{todosM=true;meses()};

// ---------- tabela completa
const numeros=()=>{const n=v=>oculto?TAPA:sinal(Math.round(v))+F0.format(Math.abs(v));$('tab').tBodies[0].replaceChildren(...an.pts.map((p,i)=>{const r=el('tr'),a=R[an.i0+i],q=an.ps[i-1];[dmy(p.n).slice(0,6)+dmy(p.n).slice(8),oculto?TAPA:F2.format(p.v),i&&a.aporte?n(a.aporte):'',q?n(q.gu):'',q?n(q.re):'',q?n(q.cd):''].forEach(x=>r.append(el('td','',x)));return r}))};
$('bCop').onclick=async()=>{const t=['Data','Total','Aporte','Guardou','Rendeu','No CDI'].join('\t')+'\n'+an.pts.map((p,i)=>{const a=R[an.i0+i],q=an.ps[i-1];return[dmy(p.n),F2.format(p.v),F2.format(i?a.aporte:0),q?F2.format(q.gu):'',q?F2.format(q.re):'',q?F2.format(q.cd):''].join('\t')}).join('\n');
  try{await navigator.clipboard.writeText(t);avisa('Tabela copiada')}catch{const s=getSelection();s.selectAllChildren($('tab'));avisa('Não deu para copiar. A tabela ficou selecionada.')}};

// ---------- avisos e gravação
let relogio;const avisa=(t,desfaz)=>{const a=$('aviso'),b=a.lastElementChild,H=[...document.querySelectorAll('dialog[open]')].at(-1)||document.body;if(a.parentNode!==H)H.append(a);b.textContent='Desfazer';a.firstElementChild.textContent=t;b.hidden=!desfaz;b.onclick=()=>{a.hidden=true;desfaz?.()};a.hidden=false;clearTimeout(relogio);relogio=setTimeout(()=>a.hidden=true,desfaz?9000:4500)};
const textoErro=e=>e?.code==='invalid_argument'?'Você está só vendo esta página, então nada foi salvo.':'Não deu para salvar agora. Tente de novo em instantes.', falhou=e=>avisa(textoErro(e));
let fila=Promise.resolve(),pend=0;
const salvaCfg=p=>{if(!cfgRef)return;cfg={...cfg,...p};mostra();const c=JSON.parse(JSON.stringify(cfg));pend++;fila=fila.then(()=>cfgRef.set(c)).catch(falhou).finally(()=>pend--)};
const doc=r=>({data:iso(r.n),total:r.total,aporte:r.aporte||0,dia:r.dia==null?null:iso(r.dia),guardado:r.guardado??null});

// ---------- registrar, corrigir, apagar
const dlg=$('dlg');let editando=null,B3=0,lidaReg=null;
const vizinhos=()=>{ // período a que os campos se referem
  const d=$('fData').value,n=d?num(d):null,a=n==null?null:R.filter(r=>r!==editando&&r.n<n).at(-1);
  $('bUsaB3').hidden=!(K&&n!=null&&Math.abs(n-K.n)<=10)||!$('b3').hidden;if(K)poe('bUsaB3',`Usar a B3 de ${dmy(K.n)}, ${rs(K.T)}`);
  $('fFluxo').hidden=!a;if(!a)return;poe('fSum',`Entrou dinheiro novo desde ${dm(a.n)}?`);$('fDia').min=iso(a.n);$('fDia').max=d;
  let t=0;for(let k=a.n+1;k<=n;k++)t+=doDia(k).t;poe('fGuS',`Vazio, a conta usa o extrato, ${rs(t)}.`)};
const abre=(r=null,foco)=>{
  editando=r;poe('fT',r?'Corrigir registro':'Registrar total');$('bApaga').hidden=!r;$('fErro').hidden=true;
  $('fData').value=iso(r?r.n:hoje());$('fData').max=iso(hoje());$('fTotal').value=r?escreve(r.total):'';$('fAporte').value=r?.aporte?escreve(r.aporte):'';$('fDia').value=r?.dia!=null?iso(r.dia):'';$('fGuard').value=r?escreve(r.guardado):'';
  B3=0;lidaReg=null;$('b3').hidden=true;$('fB3').value=$('fFora').value='';{const f=cfg.fora;$('fCri').value=f?.cripto?escreve(f.cripto):'';$('fOut').value=f?.outros?escreve(f.outros):''}vizinhos();$('fFluxo').open=!!(foco&&foco!=='fTotal'||r?.aporte||r?.guardado!=null);dlg.showModal();$(foco||(r?'fT':'fTotal')).focus();
};
for(const k of['fTotal','fAporte','fGuard','tV'])$(k).addEventListener('blur',e=>{const v=le(e.target.value);if(v!=null&&!isNaN(v))e.target.value=escreve(v)});
const campos=()=>Object.fromEntries(['fData','fTotal','fAporte','fDia','fGuard'].map(k=>[k,$(k).value]));
const repoe=v=>{for(const k in v)$(k).value=v[k];vizinhos();$('fFluxo').open=!!(v.fAporte||v.fDia||v.fGuard)};
$('fData').addEventListener('change',vizinhos);$('bReg').onclick=()=>abre();
const fechaJ=d=>d.id==='dAt'?fechaTitulo():d.close();
document.querySelectorAll('[data-fecha]').forEach(b=>b.onclick=()=>fechaJ(b.closest('dialog')));
document.querySelectorAll('[data-abre]').forEach(b=>b.onclick=()=>$(b.dataset.abre).showModal());
document.querySelectorAll('dialog').forEach(d=>d.addEventListener('click',e=>{if(e.target===d)fechaJ(d)}));
$('form').addEventListener('submit',async e=>{
  e.preventDefault();const erro=(t,i)=>{poe('fErro',t);$('fErro').hidden=false;$(i).focus()};
  const d=$('fData').value,total=le($('fTotal').value),aporte=le($('fAporte').value)??0,gu=le($('fGuard').value),flux=!$('fFluxo').hidden,di=$('fDia').value;
  if(!d||d<'2025-01-02')return erro('Escolha uma data a partir de 02/01/2025.','fData');
  if(num(d)>hoje())return erro('Escolha uma data até hoje.','fData');
  if(total==null||!(total>=0))return erro('Digite o total, por exemplo 12.345,67.','fTotal');
  if(R.some(r=>r!==editando&&r.n===num(d)))return erro('Já existe um registro nessa data. Toque nele em Desempenho para corrigir.','fData');
  if(flux&&isNaN(aporte))return erro('O valor que entrou não parece um número.','fAporte');
  if(flux&&gu!=null&&isNaN(gu))return erro('O valor guardado não parece um número.','fGuard');
  if(flux&&aporte&&di&&(di<$('fDia').min||di>d))return erro(`O dia do aporte fica entre ${dmy(num($('fDia').min))} e ${dmy(num(d))}.`,'fDia');
  const r={n:num(d),total,aporte:flux?aporte:0,dia:flux&&aporte&&di?num(di):null,guardado:flux?gu:null},novo=!editando,ref=novo?col.doc():col.doc(editando.id);
  const v=campos(),ed=editando,l=lidaReg,ok=!l||await guardaPos(l.d,l.itens,true);if(!$('b3').hidden){const c=valor('fCri'),o=valor('fOut');if(c||o||cfg.fora||valor('fFora'))salvaCfg({fora:{...cfg.fora?.tx?{tx:cfg.fora.tx}:{},d,cripto:c||0,outros:o||0}})}dlg.close();avisa((novo?'Registro salvo':'Registro corrigido')+(ok?'':', mas este aparelho não deixou guardar a carteira.'));
  try{await ref.set(doc(r));if(l&&ok){const g=await arq?.guarda([[l.f,fichaPos(l,l.d,{id:ref.id,total})]]);if(g?.falta)avisa(comArq('Registro salvo',g))}}catch(x){$('aviso').hidden=true;abre(ed);repoe(v);erro(textoErro(x),'fTotal')}
});
$('bApaga').onclick=()=>{const r=editando;dlg.close();apagaReg(r)};
const apagaReg=async r=>{
  const i=R.indexOf(r),p=R[i+1],passa=p&&i>0&&r.aporte;
  try{await gravaVarios([...passa?[[p.id,doc({...p,aporte:p.aporte+r.aporte,dia:p.dia??r.dia})]]:[],[r.id,null]],col);
    avisa(`Registro de ${dmy(r.n)} apagado.${passa?' O aporte passou para o seguinte.':''}`,async()=>{try{await gravaVarios([[r.id,doc(r)],...passa?[[p.id,doc(p)]]:[]],col)}catch(x){falhou(x)}})}catch(x){falhou(x)}
};
const somaB3=()=>{const v=['fFora','fCri','fOut'].map(valor);if(v.some(isNaN))return;$('fTotal').value=F2.format(B3+soma(v))};
const usaB3=I=>{B3=Math.round(soma(I.map(x=>x.v))*100)/100;resumoB3('b3L',I);$('b3').hidden=false;$('bUsaB3').hidden=true;somaB3();$('fFora').focus()};
$('bUsaB3').onclick=()=>usaB3(K.I);
$('fB3').addEventListener('change',async e=>{const a=e.target.files[0];if(!a)return;$('fErro').hidden=true;
  try{const f=await naMao(a),P=await leB3(await f.arrayBuffer());if(P.neg)throw 0;const dia=diaDa(P.itens,a.name),d=dia[0];if(d==null){poe('fErro','Essa planilha é antiga. Abra a mais nova.');$('fErro').hidden=false;e.target.value='';return}lidaReg={...P,d:iso(d),dia,f};usaB3(calcula(lidaReg))}catch{poe('fErro','Esse arquivo não é a Posição da B3. Na Área do Investidor, abra Posição e baixe em Excel.');$('fErro').hidden=false}e.target.value=''});
for(const i of['fFora','fCri','fOut'])$(i).addEventListener('input',somaB3);

// ---------- inflação, IPCA do IBGE em % ao mês
const IPCA=Object.fromEntries(Object.entries({2023:[.53,.84,.71,.61,.23,-.08,.12,.23,.26,.24,.28,.56],2024:[.42,.83,.16,.38,.46,.21,.38,-.02,.44,.56,.39,.52],2025:[.16,1.31,.56,.43,.26,.24,.26,-.11,.48,.09,.18,.33],2026:[.33,.7,.88,.67,.58,.16,.07,-.32,.82,.14,.36]}).flatMap(([a,v])=>v.map((x,i)=>[`${a}-${String(i+1).padStart(2,'0')}`,x])));
const ipcas=()=>({...IPCA,...Object.fromEntries(cfg.ipca||[])}), prox=m=>iso(fimMes(m)+1).slice(0,7);
const ipcaDe=(a,b)=>{const M=ipcas(),u=Object.keys(M).sort().slice(-12),med=u.reduce((f,k)=>f*(1+M[k]/100),1)**(1/u.length);let f=1;
  for(let n=a;n<b;){const m=iso(n).slice(0,7),z=fimMes(m)+1,fim=Math.min(b,z);f*=(M[m]==null?med:1+M[m]/100)**((fim-n)/(z-iniMes(m)));n=fim}return f-1};
const ipcaUlt=()=>prox(Object.keys(ipcas()).sort().at(-1)), ipcaFalta=()=>{const m=ipcaUlt();return iso(hoje())>=prox(m)+'-12'?m:null};
// acumulado em 12 meses. O número do IBGE vem pronto e, se faltar, a conta junta os meses
const ipca12=()=>{const M=ipcas(),u=Object.keys(M).sort(),f=u.at(-1),p=[...(cfg.ipca12?[cfg.ipca12]:[]),['2026-11',4.82]].find(x=>x[0]===f);return p?p[1]:Math.round((u.slice(-12).reduce((a,k)=>a*(1+M[k]/100),1)-1)*1e4)/100};

// ---------- taxa dos títulos
// dias úteis entre duas datas, separados pela taxa do CDI de cada trecho
let SG=new Map;
// dias úteis acumulados desde 2020, para contar um trecho sem andar dia a dia
const UA=num('2020-01-01'),UP=[0],UN=[0],ate=n=>{const k=n-UA;if(k>=0){for(let i=UP.length;i<=k;i++)UP.push(UP[i-1]+(util(UA+i-1)?1:0));return UP[k]}for(let i=UN.length;i<=-k;i++)UN.push(UN[i-1]+(util(UA-i)?1:0));return-UN[-k]};
const segs=(a,b)=>{const k=a+'_'+b;let r=SG.get(k);if(!r){const T=taxas();r=[];for(let j=0;j<T.length;j++){const i=j?Math.max(a,T[j][0]):a,f=j+1<T.length?Math.min(b,T[j+1][0]):b,q=f>i?ate(f)-ate(i):0;if(q)r.push([diaria(T[j][1]),q])}SG.set(k,r)}return r};
const uteis=(a,b)=>segs(a,b).reduce((k,x)=>k+x[1],0), cresce=(S,p)=>S.reduce((v,[c,n])=>v*(1+c*p)**n,1);
const acha=(f,alvo,lo,hi)=>{for(let i=0;i<55;i++){const m=(lo+hi)/2;f(m)>alvo?hi=m:lo=m}return(lo+hi)/2};
// fração do CDI que leva 1 até o alvo, por Newton no logaritmo
const fracao=(S,alvo)=>{const la=Math.log(alvo);let p=la/soma(S.map(([c,n])=>c*n));for(let i=0;i<6;i++){let f=-la,g=0;for(const[c,n]of S){f+=n*Math.log1p(c*p);g+=n*c/(1+c*p)}p-=f/g}return p};
// taxa do contrato, pelo preço desde a emissão. p é a fração do CDI e a é a taxa ao ano
const contrato=(x,d)=>{if(!x.em||!(x.u>0))return{};const em=num(x.em),al=x.u/10**Math.floor(Math.log10(x.u)+1e-9);if(em>=d||al<1||al>6)return{};
  if(x.x==='CDI e Selic'&&em>=taxas()[0][0]){const p=fracao(segs(em,d),al);return p>.5&&p<3.5?{p}:{}}
  if(x.x==='Prefixado'){const k=uteis(em,d);return k?{a:al**(252/k)-1}:{}}
  if(x.x==='IPCA'&&x.em>='2023-01-01'){const k=uteis(em,d);return k>=20?{r:(al/(1+ipcaDe(em,d)))**(252/k)-1,rc:1}:{}}return{}};
// Tesouro. A taxa é a que leva o preço da planilha até os pagamentos, pela fórmula oficial. VNA é R$ 1.000 de julho de 2000 corrigidos pelo IPCA, pelos índices 1.614,62 e 7.734,33 do IBGE. PREV é a projeção da Anbima para o mês que ainda não saiu
const VNA0=[num('2026-12-15'),4790.186], PREV={'2026-12':.78}, dia15=(n,k=0)=>{const D=new Date(n*DIA);return Date.UTC(D.getUTCFullYear(),D.getUTCMonth()+k,15)/DIA};
const vna=d=>{const M=ipcas(),u=Object.keys(M).sort().slice(-12),med=u.reduce((f,k)=>f*(1+M[k]/100),1)**(1/u.length),t=n=>{const k=iso(n).slice(0,7),m=M[k]??PREV[k];return m==null?med:1+m/100};let[s,v]=VNA0;while(d>=dia15(s,1)){v*=t(s);s=dia15(s,1)}while(d<s){s=dia15(s,-1);v/=t(s)}return v*t(s)**((d-s)/(dia15(s,1)-s))};
// pagamentos de um título, com o peso de cada um e o prazo em anos de 252 dias úteis. c marca cupom, que é todo ganho
const pagaTD=(x,d)=>{const n=limpa(x.n),D=new Date(num(x.t)*DIA),v=k=>Date.UTC(D.getUTCFullYear(),D.getUTCMonth()-k,D.getUTCDate())/DIA,q=/renda\+/.test(n)?240:/educa\+/.test(n)?60:0,F=q?Array.from({length:q},(_,i)=>({n:v(i),w:1/q})).filter(f=>f.n>d):[{n:v(0),w:1}];
  if(!q&&/juros semestrais/.test(n)){const c=(x.x==='IPCA'?1.06:1.1)**.5-1;for(let k=0;v(k)>d;k+=6)F.push({n:v(k),w:c,c:1})}
  F.sort((a,b)=>a.n-b.n);let j=0,k=0;for(let n=d;j<F.length;n++){while(j<F.length&&F[j].n<=n)F[j++].t=k/252;if(util(n))k++}return F};
const guardaTD=new Map, taxaTD=(x,pu,d)=>{const k=[x.k,x.t,pu.toFixed(6),d,ipcaUlt()].join('|');let o=guardaTD.get(k);if(!o){const F=pagaTD(x,d),alvo=pu/(x.x==='IPCA'?vna(d):1e3);o={F,r:F.length?acha(r=>-soma(F.map(f=>f.w*(1+r)**-f.t)),-alvo,-.05,.6):null};guardaTD.set(k,o)}return o};
const custos=k=>[MAN[k],MED[k],(cfg.custos||{})[k]].filter(Boolean);
// valor, custo, ganho e taxa de cada linha. vb é o valor da planilha e v é o valor pelo que a pessoa pagou
const calcula=p=>{const d=num(p.d),qt=new Map;for(const x of p.itens)if(x.x.startsWith('Bolsa'))qt.set(x.k,(qt.get(x.k)||0)+x.q);
  return p.itens.map(x=>{const r={...x,vb:x.v};
    if(x.x.startsWith('Bolsa')){r.qt=qt.get(x.k);const c=custos(x.k).find(c=>c.p>0&&Math.abs(c.q-r.qt)<1e-6);if(c){r.pm=c.p;r.pago=x.q*c.p;r.g=x.v-r.pago;if(c.d)r.dc=num(c.d)}return r}
    if(x.c==='Tesouro Direto'&&x.t&&x.q>0&&num(x.t)>d&&(x.x==='IPCA'||x.x==='Prefixado')){const o=taxaTD(x,x.v/x.q,d);if(o.r!=null){r.mr=o.r;r.F=o.F}}
    if(x.ap>0){r.pago=x.ap;r.g=x.v-x.ap;const c=custos(x.k).find(c=>c.d);if(c){r.dc=num(c.d);if(r.mr!=null&&r.dc<d)r.m0=taxaTD(x,x.ap/x.q,r.dc).r}return r}
    Object.assign(r,contrato(x,d));{const c=custos(x.k).find(c=>c.t!=null);if(c&&x.x==='IPCA'){r.r=c.t;r.rc=0}}const c=custos(x.k).find(c=>c.v>0&&c.d)||(x.pg>0?{v:x.pg,d:x.em}:null);
    if(c&&x.t){const dc=num(c.d),ve=num(x.t);r.pago=c.v;r.dc=dc;
      if(dc<d&&ve>d){if(r.p!=null){r.ep=acha(k=>cresce(segs(dc,ve),k),x.v*cresce(segs(d,ve),r.p)/c.v,0,9);r.v=c.v*cresce(segs(dc,d),r.ep)}
        else if(r.a!=null){r.ea=(x.v*(1+r.a)**(uteis(d,ve)/252)/c.v)**(252/uteis(dc,ve))-1;r.v=c.v*(1+r.ea)**(uteis(dc,d)/252)}
        else if(r.r!=null){const i=1+ipcaDe(dc,d);r.er=(x.v*(1+r.r)**(uteis(d,ve)/252)/(c.v*i))**(252/uteis(dc,ve))-1;r.v=c.v*i*(1+r.er)**(uteis(dc,d)/252)}}
      if(Math.abs(r.v-x.v)<1)r.v=x.v;r.g=r.v-c.v}
    return r})};

// ---------- posições da B3. Ficam no aparelho, a não ser que a pessoa peça para guardar na conta
const guarda=(k,v)=>{if(window.claude?.guarda)return claude.guarda(k,v);try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}, pega=(k,d)=>{if(window.claude?.pega)return claude.pega(k,d);try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let POS=[], daConta=[], doAparelho=pega('pat-b3',[]).filter(p=>p?.d&&Array.isArray(p.itens)), posD=null, colB, K=null, MAN=pega('pat-custos',{}), NEG=pega('pat-b3-neg',[]), MED={};
const agrupa=(I,f)=>{const m=new Map;for(const x of I){const k=f(x);let o=m.get(k);if(!o)m.set(k,o={n:k,v:0,k:0,x});o.v+=x.v;o.k++}return[...m.values()].sort((a,b)=>b.v-a.v)};
const montaK=()=>{acertaDias();SG.clear();const m=new Map;for(const p of daConta)m.set(p.d,{...p,conta:true});for(const p of doAparelho)m.set(p.d,p);POS=[...m.values()].sort((a,b)=>a.d<b.d?-1:1);if(!POS.some(p=>p.d===posD))posD=POS.at(-1)?.d??null;
  const p=POS.find(x=>x.d===posD);if(!p){K=null;return}
  const I=calcula(p),T=soma(I.map(x=>x.v)),Tb=soma(I.map(x=>x.vb)),n=num(p.d),r=R.reduce((a,b)=>!a||Math.abs(b.n-n)<Math.abs(a.n-n)?b:a,null),perto=r&&Math.abs(r.n-n)<=10,fora=perto?r.total-T:null;
  K={p,I,T,Tb,n,r:perto?r:null,fora,base:fora>0?r.total:T,pt:partes(fora),ir:poeImposto(I,n)}};
const SEMLUGAR='Este aparelho não deixou guardar. A carteira some quando você fechar a página.';
const guardaVarias=async(L,so)=>{const N=L.map(([d,itens])=>({d,itens,v:1}));let ok=true;
  if(so){const M=new Map([...doAparelho,...N].map(p=>[p.d,p]));doAparelho=[...M.values()].sort((a,b)=>a.d<b.d?-1:1);ok=guarda('pat-b3',doAparelho)}
  else for(const p of N)await colB.doc(p.d).set(p);posD=null;if(an)mostra();return ok}, guardaPos=(d,itens,so)=>guardaVarias([[d,itens]],so);
// preço médio por dia. Compra e venda no mesmo dia se anulam até a menor quantidade, como na conta do imposto
const medios=N=>{const m={},D=new Map;for(const[d,k,q,p]of N){const c=d+k;let o=D.get(c);if(!o)D.set(c,o={d,k,c:0,v:0,s:0});q>0?(o.c+=q,o.v+=q*p):o.s-=q}
  for(const o of[...D.values()].sort((a,b)=>a.d<b.d?-1:1)){const x=m[o.k]??={q:0,p:0},l=o.c-o.s;if(l>0){const a=Math.max(0,x.q);x.p=(a*x.p+l*o.v/o.c)/(a+l)}x.q+=l}return m};
MED=medios(NEG);

// ---------- ler as planilhas da B3 no próprio aparelho
const abreZip=b=>{const v=new DataView(b),u=new Uint8Array(b),T=x=>new TextDecoder().decode(x),f={};let e=u.length-22;while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;if(e<0)throw Error('zip');
  let p=v.getUint32(e+16,true);for(let i=v.getUint16(e+10,true);i--;){const met=v.getUint16(p+10,true),tam=v.getUint32(p+20,true),n=v.getUint16(p+28,true),o=v.getUint32(p+42,true);
    f[T(u.subarray(p+46,p+46+n))]=async()=>{const q=o+30+v.getUint16(o+26,true)+v.getUint16(o+28,true),d=u.subarray(q,q+tam);return T(met?await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer():d)};
    p+=46+n+v.getUint16(p+30,true)+v.getUint16(p+32,true)}return f};
// deixa nomes legíveis e junta as corretoras escritas de jeitos diferentes
const nomeBom=t=>t.replace(/ - banco multiplo.*$/i,'').replace(/[\s.,]*\b(s\/a|s\.a|sa|ltda|cctvm|ctvm|dtvm)\b\.?/gi,'').replace(/^banco (?!d[oa]s? )/i,'').replace(/[\s.,\-–]+$/,'').toLowerCase().split(/\s+/).map((p,i)=>i&&/^(de|da|do|das|dos|e)$/.test(p)?p:/^(xp|btg|brb|bmg|bv|c6|ftse|etf|bco|cia)$/.test(p)?p.toUpperCase().replace('CIA','Cia'):p==='picpay'?'PicPay':p.charAt(0).toUpperCase()+p.slice(1)).join(' ');
const GXP='Rico, XP ou Clear', CORR=[[/\brico\b/,'Rico'],[/\bclear\b/,'Clear'],[/\bxp\b/,'XP'],[/\bbtg\b/,'BTG Pactual'],[/^nu\b|nubank|nuinvest|easynvest/,'Nubank'],[/picpay/,'PicPay'],[/banco do brasil|^bb\b/,'Banco do Brasil'],[/itau/,'Itaú'],[/\binter\b/,'Inter']];
const corretora=(t,conta)=>{const l=limpa(t),n=CORR.find(c=>c[0].test(l))?.[1]||nomeBom(t);if(n!=='XP')return n;const c=String(conta||'').slice(-3);return c?cfg.contas?.[c]||'XP, conta final '+c:GXP};
const CLA={acoes:'Ações',bdr:'BDR',etf:'ETF','fundo de investimento':'Fundos','renda fixa':'Renda fixa','tesouro direto':'Tesouro Direto'};
const INDEX=t=>{t=limpa(t||'');return/^(di|cdi|selic)$/.test(t)?'CDI e Selic':/ipca/.test(t)?'IPCA':/pre/.test(t)?'Prefixado':'Outro índice'};
const VAL=['valor atualizado','valor atualizado curva','valor atualizado mtm','valor atualizado fechamento'];
const leB3=async b=>{
  const z=abreZip(b),Y=async p=>z[p]?new DOMParser().parseFromString(await z[p](),'text/xml'):null,tg=(x,t)=>x?[...x.getElementsByTagNameNS('*',t)]:[],txt=x=>tg(x,'t').map(t=>t.textContent).join('');
  const S=tg(await Y('xl/sharedStrings.xml'),'si').map(txt),rel=Object.fromEntries(tg(await Y('xl/_rels/workbook.xml.rels'),'Relationship').map(r=>[r.getAttribute('Id'),r.getAttribute('Target').replace(/^\/?(xl\/)?/,'xl/')]));
  const I=[],neg=[],avisos=[],colunas=[];let abas=0,conferidas=0,mov=false,nego=false;
  const N=x=>{if(typeof x==='number')return x;x=le(x??'');return x==null||isNaN(x)?null:x};
  const D=x=>{if(typeof x==='number')return x>20000&&x<90000?Math.round(x)-25569:null;const m=String(x??'').match(/^(\d\d)\/(\d\d)\/(\d{4})/);return m?num(`${m[3]}-${m[2]}-${m[1]}`):null};
  for(const s of tg(await Y('xl/workbook.xml'),'sheet')){const aba=s.getAttribute('name'),id=s.getAttribute('r:id')||[...s.attributes].find(a=>a.localName==='id')?.value;
    const L=tg(await Y(rel[id]),'row').map(r=>{const o={};tg(r,'c').forEach((c,i)=>{const t=c.getAttribute('t'),v=tg(c,'v')[0]?.textContent,k=(c.getAttribute('r')||'').replace(/\d/g,'')||i;o[k]=t==='s'?S[v]:t==='inlineStr'?txt(c):t==='str'?v:v===undefined?'':+v});return o});
    colunas.push(aba+' tem '+Object.values(L[0]||{}).filter(v=>typeof v==='string'&&v&&!/\d{3}/.test(v)).slice(0,24).join(', '));
    const h=L.slice(0,30).findIndex(r=>Object.values(r).some(v=>/^(produto|codigo de negociacao)$/.test(limpa(String(v))))),cab={};if(h>=0)for(const k in L[h])cab[limpa(String(L[h][k]))]??=k;
    const c=(r,n)=>cab[n]===undefined?'':r[cab[n]];
    if(cab['entrada/saida']){mov=true;continue}
    if(cab['data do negocio']){nego=true;for(const r of L.slice(h+1)){const d=D(c(r,'data do negocio')),m=String(c(r,'codigo de negociacao')).trim().match(/^([A-Z0-9]{4}\d{1,2})F?$/),q=N(c(r,'quantidade')),p=N(c(r,'preco'));if(d&&m&&q&&p)neg.push([iso(d),m[1],/venda/.test(limpa(String(c(r,'tipo de movimentacao'))))?-q:q,p])}continue}
    const V=VAL.map(n=>cab[n]).filter(Boolean),tipo=limpa(aba).replace(/^posicao\s*-\s*/,'');if(h<0||!V.length){if(L.length>1)avisos.push(`A aba ${aba} não tem valor de posição e ficou de fora.`);continue}
    const emp=/^empr/.test(tipo);let soma=0,total=null,sem=0,tom=0;abas++;
    for(const r of L.slice(h+1)){const prod=String(c(r,'produto')??'').trim();
      if(!prod||limpa(prod)==='total'){if(soma)for(const k in r)if(typeof r[k]==='number'&&r[k]>0)total=total==null||Math.abs(r[k]-soma)<Math.abs(total-soma)?r[k]:total;continue}
      const q=N(c(r,'quantidade')),pf=N(c(r,'preco de fechamento'));let v=V.map(k=>N(r[k])).find(v=>v>0);if(!v&&q&&pf)v=q*pf;if(!v){sem++;continue}soma+=v;
      if(emp&&/tomador/.test(limpa(String(c(r,'natureza'))))){tom+=v;continue}
      const p=prod.split(' - '),venc=D(c(r,'vencimento')),rf=cab.emissor!==undefined,td=tipo==='tesouro direto',cod=String(rf?c(r,'codigo')||prod:td?prod:c(r,'codigo de negociacao')||p[0]).trim(),em=rf?D(c(r,'data de emissao')):null,u=rf?N(c(r,'preco atualizado curva'))||(q?v/q:null):null,ap=td?N(c(r,'valor aplicado')):null,banco=rf?nomeBom(String(c(r,'emissor')||p.slice(1).join(' - '))):'',
        pg=rf&&em&&u&&q&&/registrado/.test(limpa(String(c(r,'tipo de regime'))))?Math.round(q*10**Math.floor(Math.log10(u)+1e-9)*100)/100:0; // CDB feito direto no banco, pago no dia da emissão
      const cl=emp?/3[2-9]$/.test(cod)?'BDR':/11$/.test(cod)?'ETF':'Ações':CLA[tipo]||aba,fora=cl==='BDR'||/internacional/.test(limpa(String(c(r,'tipo'))));
      I.push({c:cl,k:cod,n:rf?p[0]+' '+banco:td?prod.replace('Aposentadoria Extra ',''):cod,s:rf||td?'':nomeBom(p.slice(1).join(' ')),x:rf||td?INDEX(c(r,'indexador')):fora?'Bolsa exterior':'Bolsa Brasil',i:corretora(String(c(r,'instituicao')),c(r,'conta')),q:q||0,v:Math.round(v*100)/100,...venc?{t:iso(venc)}:{},...em?{em:iso(em)}:{},...u?{u}:{},...ap?{ap}:{},...banco?{b:banco}:{},...pg?{pg}:{},...emp?{e:1}:{}})}
    if(total!=null)Math.abs(total-soma)<=.05+.01*L.length?conferidas++:avisos.push(`A aba ${aba} soma ${rs2(soma)}, mas a planilha diz ${rs2(total)}.`);
    if(sem)avisos.push(`${sem} ${sem>1?'linhas':'linha'} da aba ${aba} sem valor.`);if(tom)avisos.push(`${rs2(tom)} em ações que você tomou emprestado ficaram de fora, porque não são suas.`)}
  if(neg.length)return{neg};if(!I.length)throw Object.assign(Error('vazia'),{colunas,mov,nego});
  const m=new Map;for(const x of I){const k=[x.k,x.i,x.e].join('|'),o=m.get(k);if(o){o.q+=x.q;o.v=Math.round((o.v+x.v)*100)/100;if(x.ap)o.ap+=x.ap}else m.set(k,x)}
  return{itens:[...m.values()],avisos,abas,conferidas}};
// dia da posição. A planilha não diz, mas só no dia certo a taxa dos CDBs fecha redonda, de meio em meio ponto do CDI
// procura primeiro nos últimos dias e depois até a emissão do CDB mais novo. Sem certeza, devolve null e a pessoa escolhe
const diaDa=(I,nome,hj=hoje())=>{const m=nome.match(/(\d{4}-\d\d-\d\d)/),f=m&&num(m[1])<=hj?num(m[1]):hj,C=I.filter(x=>x.x==='CDI e Selic'&&x.em&&x.u),r=[];SG.clear();
  const olha=(a,b)=>{for(let d=a;d>b;d--){if(!util(d))continue;const e=C.map(x=>contrato(x,d).p).filter(p=>p!=null).map(p=>Math.abs(p*200-Math.round(p*200))/2).sort((a,b)=>a-b),m=Math.max(2,Math.ceil(e.length*.8));if(e.length>1)r.push([soma(e.slice(0,m))/m,d])}r.sort((a,b)=>a[0]-b[0]);return r.length>1&&r[0][0]<.02&&r[1][0]>r[0][0]*4+.02};
  if(C.length>1){if(olha(f,f-20))return[r[0][1],C.length];if(C.length>3&&olha(f-20,Math.max(f-1500,...C.map(x=>num(x.em)))))return[r[0][1],C.length];return[null,0]}
  let d=f-1;while(!util(d))d--;return[d,0]};
// planilhas antigas já guardadas com o dia errado voltam para o dia delas, uma vez só
const acertaDias=()=>{if(doAparelho.every(p=>p.v))return;const N=new Map(doAparelho.filter(p=>p.v).map(p=>[p.d,p]));for(const p of doAparelho.filter(p=>!p.v)){let d=p.d;try{const[q,k]=diaDa(p.itens,p.d);if(k>3&&q!=null)d=iso(q)}catch{}const q=d!==p.d&&(N.get(d)||doAparelho.find(x=>x.d===d));if(!q)N.set(d,{...p,d,v:1});else if(JSON.stringify(q.itens)!==JSON.stringify(p.itens))N.set(p.d,{...p,v:1})}
  const D=new Set(doAparelho.map(p=>p.d)),k=[...N.keys()].filter(d=>!D.has(d)).length;doAparelho=[...N.values()].sort((a,b)=>a.d<b.d?-1:1);guarda('pat-b3',doAparelho);if(k)setTimeout(()=>avisa(k>1?`${k} planilhas antigas voltaram para o dia certo`:'Uma planilha antiga voltou para o dia certo'),1200)};
// até 29/12/2026 o app podia registrar como atual o total de uma planilha antiga. Reconhece pelo valor, refeito com a conta daquele dia, e oferece apagar
let regV=null,regK='';const achaReg=()=>{const k=JSON.stringify([R.map(r=>[r.id,r.n,r.total]),POS.map(p=>p.d),cfg.fora,cfg.custos,MAN,pega('pat-reg-ok',[])]);if(k===regK)return regV;regK=k;regV=null;if(R.length<2)return null;const ok=new Set(pega('pat-reg-ok',[])),f=cfg.fora,X=[0,(f?.cripto||0)+(f?.outros||0)];
  const bate=(r,p)=>{const T=soma(calcula({d:iso(r.n),itens:p.itens}).map(x=>x.v));return X.some(e=>Math.abs(r.total-T-e)<1)};
  for(const r of R){if(r.n<num('2026-12-24')||r.n>num('2027-01-31')||ok.has(r.id)||POS.some(q=>num(q.d)===r.n&&bate(r,q)))continue;const p=POS.find(p=>r.n-num(p.d)>5&&p.itens.filter(x=>x.x==='CDI e Selic'&&x.em&&x.u).length>3&&bate(r,p));if(p)return regV={r,p}}return null};
const resumoB3=(id,I)=>$(id).replaceChildren(...agrupa(I,x=>x.c).map(o=>lin(`${o.n}, ${o.k} ${o.k>1?'linhas':'linha'}`,rs2(o.v))),lin('Soma',rs2(soma(I.map(x=>x.v))),{c:'tot'}));
const ruimB3=e=>{const c=e?.colunas?.some(c=>c.length>12)&&!e.mov&&!e.nego;poe('xP',e?.mov?PORQUE.movb3:e?.nego?PORQUE.negvazia:c?'É uma planilha, mas não achei a coluna Valor Atualizado. Se for mesmo da B3, copie os nomes das colunas e mande no chat. Vão só os títulos, sem nenhum valor.':'Na Área do Investidor da B3, abra Menu, Extratos e Posição, e baixe em Excel.');$('xC').hidden=!c;$('xC').onclick=async()=>{try{await navigator.clipboard.writeText(e.colunas.join('\n'));avisa('Nomes das colunas copiados')}catch{poe('xP',e.colunas.join('. '))}};$('dRuim').showModal();$('xT').focus()};
// a mesma negociação em dois arquivos conta uma vez, e duas iguais no mesmo arquivo contam duas. O 1 no fim marca as que já entraram por esta regra.
// nas antigas não dá para saber o que foi contado em dobro, então o arquivo novo refaz os dias e papéis que ele traz
const chaveN=t=>t.slice(0,4).join('|'), uneNeg=(A,B)=>{const h=new Map,v=new Map;for(const t of A)h.set(chaveN(t),(h.get(chaveN(t))||0)+1);return A.concat(B.filter(t=>{const c=chaveN(t),i=(v.get(c)||0)+1;v.set(c,i);return i>(h.get(c)||0)}))};
const somaNeg=async F=>{const n=F.reduce((A,x)=>uneNeg(A,x.neg),[]),D=n.map(t=>t[0]).sort(),P=new Set(n.map(t=>t[0]+t[1]));NEG=uneNeg(NEG.filter(t=>t.length>4||!P.has(t[0]+t[1])),n.map(t=>[...t.slice(0,4),1]));MED=medios(NEG);const ok=guarda('pat-b3-neg',NEG);mostra();
  const g=ok?await arq?.guarda(F.map(x=>[x.f,{tipo:'negociacao',dia:x.hj,sai:x.neg}])):null,f=K?K.I.filter(x=>x.x.startsWith('Bolsa')&&x.g==null).length:0;avisa(comArq(`${n.length} negociações lidas, de ${dmy(num(D[0]))} a ${dmy(num(D.at(-1)))}.${f?` ${f} ${f>1?'posições seguem':'posição segue'} sem preço, porque a compra é de outra data.`:''}${ok?'':' Este aparelho não deixou guardar.'}`,g))};
// o que o app precisa saber para ler esta planilha de novo. auto é o dia que ele achou sozinho, e bate diz se as somas fecharam
const fichaPos=(l,d,reg)=>({tipo:'posicao',dia:l.hj,auto:l.dia[0]==null?null:iso(l.dia[0]),bate:l.conferidas===l.abas?1:0,sai:{d,itens:l.itens},...reg?{reg}:{}});
let lida=null;
const abreB3=e=>{const F=[...e.target.files];e.target.value='';leArquivosB3(F)};
// F traz arquivos, ou o arquivo em f com a leitura já feita em b3. Um que não abre não impede os outros
const leArquivosB3=async F=>{if(!F.length||!an)return;const pos=[],neg=[];let ruim=null;
  for(const a of F)try{const f=a.f||await naMao(a),P=a.b3||await leB3(await f.arrayBuffer());P.neg?neg.push({f,hj:a.hj,neg:P.neg}):pos.push({...P,f,hj:a.hj,dia:diaDa(P.itens,f.name,a.hj)})}catch(x){ruim??=x||Error()}
  if(neg.length)await somaNeg(neg);
  if(pos.length>1){const S=pos.filter(p=>p.dia[0]==null),C=pos.filter(p=>p.dia[0]!=null),B=C.length;if(B){const ok=await guardaVarias(C.map(p=>[iso(p.dia[0]),p.itens]),true);const g=ok?await arq?.guarda(C.map(p=>[p.f,fichaPos(p,iso(p.dia[0]))])):null;
    avisa(ok?comArq(`${B>1?`${B} posições guardadas`:'1 posição guardada'}${S.length?`. Abra ${S.length>1?`as outras ${S.length} uma por vez`:'a outra sozinha'} para dizer o dia`:''}`,g):SEMLUGAR)}pos.splice(0,pos.length,...S.slice(0,1))}
  if(!pos.length)return ruim&&ruimB3(ruim);
  lida=pos[0];const[d,k]=lida.dia;poe('pR',`${lida.itens.length} ${lida.itens.length>1?'posições':'posição'} em ${lida.abas} ${lida.abas>1?'abas':'aba'}. ${lida.conferidas===lida.abas?'As somas batem com a planilha.':`${lida.conferidas} de ${lida.abas} abas batem com a planilha.`}`);
  resumoB3('pL',lida.itens);$('pA').hidden=!lida.avisos.length;poe('pA',lida.avisos.join(' '));poe('pDs',k?'Achado pelas taxas dos seus CDBs.':d==null?'Parece antiga. Escolha o dia da posição.':'O dia que você escolheu no site da B3.');
  $('pE').hidden=true;$('pD').value=d==null?'':iso(d);$('pS').checked=true;const f=cfg.fora;$('pLiv').value=$('pAp').value='';$('pCri').value=f?.cripto?escreve(f.cripto):'';$('pOut').value=f?.outros?escreve(f.outros):'';$('pMais').open=false;$('pReg').dataset.mexeu='';diaPos();$('dPos').showModal();$('pT').focus();if(ruim)ruimB3(ruim)};
// a mesma planilha já registra o total do dia
const somaPos=()=>{const d=$('pD').value;if(!lida||!d)return;const T=soma(calcula({d,itens:lida.itens}).map(x=>x.v)),f=['pLiv','pCri','pOut'].map(valor);poe('pTot',f.some(isNaN)?'':`Total de ${rs2(Math.round((T+soma(f))*100)/100)}, com ${rs2(T)} na B3.`)};
const diaPos=()=>{const d=$('pD').value,r=d?R.find(r=>r.n===num(d)):null,u=R.at(-1);if(!$('pReg').dataset.mexeu)$('pReg').checked=!!d&&!r&&(!u||num(d)>u.n);poe('pRegS',r?`Já existe um de ${rs(r.total)}. Marque para corrigir.`:'Some abaixo o que está fora da B3.');$('pFora').hidden=!$('pReg').checked;somaPos()};
$('pReg').addEventListener('change',()=>{$('pReg').dataset.mexeu='1';diaPos()});$('pD').addEventListener('change',diaPos);for(const i of['pLiv','pCri','pOut'])$(i).addEventListener('input',somaPos);
$('fPos').addEventListener('change',abreB3);$('fNeg').addEventListener('change',abreB3);
$('fmPos').addEventListener('submit',async e=>{e.preventDefault();const d=$('pD').value;if(!d||d<'2020-01-01'||num(d)>hoje()){poe('pE','Escolha o dia da posição, até hoje.');$('pE').hidden=false;return}
  const so=$('pS').checked||!colB,reg=$('pReg').checked,[li,cr,ou,ap]=['pLiv','pCri','pOut','pAp'].map(valor),T=reg?Math.round((soma(calcula({d,itens:lida.itens}).map(x=>x.v))+li+cr+ou)*100)/100:0;
  if(reg&&[li,cr,ou].some(v=>!(v>=0))||reg&&isNaN(ap)){poe('pE','Digite valores como 1.250,00, ou deixe vazio.');$('pE').hidden=false;return}if(reg&&d<'2025-01-02'){poe('pE','O total só pode ser registrado a partir de 02/01/2025.');$('pE').hidden=false;return}
  $('dPos').close();const l=lida;try{const ok=await guardaPos(d,l.itens,so);let rg=null;if(reg){const v=R.find(r=>r.n===num(d));if(cr||ou||cfg.fora||li)salvaCfg({fora:{...cfg.fora?.tx?{tx:cfg.fora.tx}:{},d,cripto:cr,outros:ou}});const ref=v?col.doc(v.id):col.doc();await ref.set(doc({n:num(d),total:T,aporte:ap||(v?.aporte??0),dia:v?.dia??null,guardado:v?.guardado??null}));rg={id:ref.id,total:T}}
    location.hash=reg?'resumo':'carteira';const nv=POS.at(-1)?.d,g=ok?await arq?.guarda([[l.f,fichaPos(l,d,rg)]]):null;avisa(comArq(!ok?reg?`Total de ${rs(T)} registrado, mas este aparelho não deixou guardar a carteira.`:SEMLUGAR:reg?`Carteira atualizada e total de ${rs(T)} registrado`:nv>d?`Guardada em ${dmy(num(d))}. A tela segue na mais nova, de ${dmy(num(nv))}`:'Carteira atualizada',g))}catch(x){falhou(x)}});
$('bApPos').onclick=async()=>{const p=POS.find(x=>x.d===posD);if(!p)return;const c=daConta.find(x=>x.d===p.d),l=doAparelho.find(x=>x.d===p.d);
  try{if(l){doAparelho=doAparelho.filter(x=>x!==l);guarda('pat-b3',doAparelho)}if(c)await colB.doc(c.d).delete()}catch(x){return falhou(x)}
  if(c)daConta=daConta.filter(x=>x!==c);mostra();const volta=await arq?.tiraPos(p.d);avisa(comArq(`Posição de ${dmy(num(p.d))} apagada`,volta),()=>{guardaPos(p.d,p.itens,!c).catch(falhou);volta?.()})};

// ---------- detalhe de um ativo e quanto a pessoa pagou
let atv=null;
// cada ativo abre como uma apólice. A roseta tem uma ponta por ano até o vencimento, ou um desenho próprio da ação
const ficha=(a,b,o={})=>{const d=el('div',o.larga?'larga':'');d.append(el('dt','',a),el('dd',o.ruim?'ruim':'',b));return d};
const selo2=x=>{const c=$('tC'),W=c.clientWidth,H=c.clientHeight;if(!W)return;let h=7;for(const l of x.k)h=(h*31+l.charCodeAt(0))%9973;const an2=x.t?Math.round((num(x.t)-K.n)/365.25):0,z=tipoRF(x)?conta(x,cenHoje()):null,cor=getComputedStyle($('tCert')).getPropertyValue(/--c\d/.exec(TIPO_COR(x))[0]).trim(),o={x:W-74,y:H*.47,R:Math.min(104,H*.52),n:x.t?Math.max(3,Math.min(40,an2)):5+h%9,m:z?Math.max(4,Math.min(16,Math.round(Math.abs(z.rl)*100))):4+h%7,cor};
  anima(850,k=>gravaSelo(c,W,H,o,k))}, TIPO_COR=x=>cor(x.x);
const abreAt=x=>{atv=x;const bo=x.x.startsWith('Bolsa'),rf=!!x.b,L=[],t=(a,b,o)=>b&&L.push(ficha(a,b,o));$('tE').hidden=true;
  poe('tT',x.n);poe('tP',[bo&&x.s,x.t&&!(rf&&x.dc!=null)&&`Vence em ${dmy(num(x.t))}`,x.i,rf&&`código ${x.k}`].filter(Boolean).join(', '));poe('tVh',rf&&Math.abs(x.vb-x.v)>1?'Vale hoje para você':'Vale hoje');poe('tVg',rs2(x.v));
  $('tGa').hidden=x.g==null;if(x.g!=null)$('tGa').replaceChildren(el('span','','Ganho'),el('b',x.g<0?'ruim':'',`${x.g>0?'+':''}${rs2(x.g)}, ${P1(x.g/x.pago)}`));
  // do dia da compra ao vencimento, com o ponto de hoje
  const fim=noFim(x),lp=$('tPz');lp.hidden=!(rf&&x.dc!=null&&x.pago&&fim);if(!lp.hidden){const p=Math.max(.015,Math.min(.985,(K.n-x.dc)/(fim.ve-x.dc)));lp.style.setProperty('--p',p);poe('tPa',`Você pagou em ${dmy(x.dc)}`);poe('tPb',rs2(x.pago));poe('tPc',`Em ${dmy(fim.ve)} paga${fim.l!=null?', já sem imposto':''}`);poe('tPd',`cerca de ${rs(fim.l??fim.b)}`);poe('tPe',`faltam ${tempo(fim.ve-K.n)}`)}
  if(bo){t('Quantidade'+(x.qt!==x.q?' nesta corretora':''),F02.format(x.q));t('Preço',rs2(x.vb/x.q));if(x.pago)t('Preço médio',rs2(x.pm))}else if(x.pago&&lp.hidden)t(x.dc?`Você pagou em ${dmy(x.dc)}`:'Você aplicou',rs2(x.pago));
  if(x.ep&&Math.abs(x.ep-x.p)>.004){t('Taxa para você',F01.format(x.ep*100)+'% do CDI');t('Taxa do contrato',F01.format(x.p*100)+'% do CDI')}else if(x.er!=null&&Math.abs(x.er-x.r)>.0004){t('Taxa para você',txTxt('ipca',x.er));t('Taxa do contrato',txTxt('ipca',x.r)+(x.rc?', estimada':''))}else t(x.mr!=null?'Taxa pelo preço de hoje':'Taxa',taxaTxt(x)&&taxaTxt(x)+(x.rc?', estimada':''));if(x.m0!=null)t('Taxa quando você comprou',txTxt(tipoRF(x),x.m0));
  {const z=conta(x,cenHoje());if(z){t('Rende ao ano, hoje',p1(z.y));t('Juro real, já sem imposto',p1(z.rl),{ruim:z.rl<0})}}
  if(x.ir>=.5){t('Imposto se sair hoje',`${rs2(x.ir)}, ${tx(x.al)}`);t('Sobraria',rs2(x.v-x.ir))}if(fim&&lp.hidden)t(`Em ${dmy(fim.ve)} paga${fim.l!=null?', já sem imposto':''}`,`cerca de ${rs(fim.l??fim.b)}`);if(fim)t('No vencimento, em dinheiro de hoje',`cerca de ${rs((fim.l??fim.b)/(1+cenHoje().ipca/100)**((fim.ve-K.n)/365.25))}`);
  if(rf&&Math.abs(x.vb-x.v)>1)t('Pelo contrato, como na planilha',rs2(x.vb));if(!bo&&!rf&&x.t&&!/^tesouro selic/i.test(x.n))t('Se o juro real subir 1 ponto',`${P1(juro1(x))}`,{ruim:true});if(L.length%2)L.at(-1).className='larga';
  const td=!bo&&!rf;$('tL').replaceChildren(...L);$('tCa').hidden=$('tS').hidden=td&&!(x.ap>0);$('tXb').hidden=!rf||x.x!=='IPCA';$('tX').value=!$('tXb').hidden&&x.r!=null&&!x.rc?F2.format(x.r*100):'';$('tVb').hidden=td;poe('tDt',bo?'Comprado em, opcional':'Comprado em');poe('tVl',bo?'Preço médio de compra':'Quanto você pagou');$('tV').value=!td&&x.pago&&(bo||x.dc)?F2.format(bo?x.pm:x.pago):'';$('tD').value=x.dc?iso(x.dc):'';$('tD').max=iso(K.n);
  poe('tN',rf?'Comprou com desconto? Use o valor da nota.':bo?`Preço médio das ${F02.format(x.qt)} unidades, somando as corretoras.`:'A data define o imposto. Comprou aos poucos? Use a do meio.');$('tN').hidden=$('tCa').hidden;$('dAt').showModal();selo2(x);$('tT').focus()};
$('fAt').addEventListener('submit',e=>{e.preventDefault();const bo=atv.x.startsWith('Bolsa'),td=!bo&&!atv.b,v=td?null:le($('tV').value),d=$('tD').value,er=(t,i)=>{poe('tE',t);$('tE').hidden=false;$(i).focus()};
  if((td||bo)&&d&&num(d)>K.n)return er(`Escolha um dia até ${dmy(K.n)}.`,'tD');
  if(v!=null&&!(v>0))return er('Digite um valor, por exemplo 1.250,00.','tV');if(v!=null&&!bo&&(!d||num(d)>K.n||atv.em&&d<atv.em))return er(`Escolha o dia da compra, entre ${dmy(num(atv.em||'2020-01-01'))} e ${dmy(K.n)}.`,'tD');
  const tx=$('tXb').hidden?null:le($('tX').value);if(tx!=null&&!(tx>-20&&tx<60))return er('Digite a taxa acima do IPCA, por exemplo 7,90.','tX');
  const base=td?(d?{d}:null):v==null?null:bo?{q:atv.qt,p:v,...d?{d}:{}}:{v,d},c=tx!=null?{...base,t:tx/100}:base;$('dAt').close();guardaCustos({[atv.k]:c});
  avisa(td?(c?'Data de compra salva':'Data de compra apagada'):!c?'Preço de compra apagado':base?'Preço de compra salvo':'Taxa salva')});

// total que veio de uma planilha antiga, com a saída a um toque
const cReg=el('div','convite'),hReg=el('h2'),pReg2=el('p');cReg.id='cReg';cReg.hidden=true;
{const b=el('div','bts'),s=el('button','bt','Apagar'),n=el('button','lk','Está certo');s.type=n.type='button';s.style.margin='0';b.style.alignItems='center';s.onclick=()=>regV&&apagaReg(regV.r);n.onclick=()=>{if(regV)guarda('pat-reg-ok',[...pega('pat-reg-ok',[]),regV.r.id]);mostra()};b.append(s,n);cReg.append(hReg,pReg2,b);$('cFec').before(cReg)}
ganchos.push(()=>{const x=achaReg();cReg.hidden=!x;if(x){hReg.textContent=`Total errado em ${dmy(x.r.n)}`;pReg2.textContent=`${rs(x.r.total)} veio de uma planilha antiga, de ${dmy(num(x.p.d))}.`}});
// ---------- imposto de renda sobre o ganho, se tudo saísse no dia da posição. Lei 11.033 de 2004 e Lei 15.588 de 2026
const ISENTO=/^(lci|lca|lig|lcd|cri|cra)\b/, NOVO5=/^(lci|lca|lig|cri|cra)\b/, aliq=d=>d<=180?.225:d<=360?.2:d<=720?.175:.15, tx=a=>F01.format(a*100)+'%';
const IOF=[96,93,90,86,83,80,76,73,70,66,63,60,56,53,50,46,43,40,36,33,30,26,23,20,16,13,10,6,3];
// há quantos dias o dinheiro está no título. No Tesouro Selic sem data, o próprio ganho diz
const idade=(x,n)=>{if(x.dc!=null)return n-x.dc;if(!/^tesouro selic/i.test(x.n)||!(x.v>x.ap))return null;
  const g=x.v/x.ap;let a=0,b=3650;while(b-a>1){const m=(a+b)>>1;cresce(segs(n-m,n),1)<g?a=m:b=m}return b};
const aliqDe=(x,dias)=>ISENTO.test(limpa(x.n))?(x.em>='2027-01-01'&&NOVO5.test(limpa(x.n))?.05:0):dias==null?.225:aliq(dias);
const poeImposto=(I,n)=>{
  for(const x of I){if(x.x.startsWith('Bolsa')||x.g==null)continue;x.id=idade(x,n);x.al=aliqDe(x,x.id);const g=Math.max(0,x.g),o=x.id>0&&x.id<30&&x.al?g*IOF[x.id-1]/100:0;x.ir=o+(g-o)*x.al}
  const B=I.filter(x=>x.x.startsWith('Bolsa')&&x.g!=null),s=(...c)=>soma(B.filter(x=>c.includes(x.c)).map(x=>x.g)),ga=s('Ações'),gb=s('BDR','ETF'),fi=s('Fundos'),livre=soma(I.filter(x=>x.c==='Ações').map(x=>x.v))<=2e4;
  const base=livre?gb+Math.min(0,ga):ga+gb,rv=Math.max(0,base)*.15+Math.max(0,fi)*.2,rf=soma(I.map(x=>x.ir||0));
  return{rf,rv,t:rf+rv,base,livre,n:B.length}};
// quanto um título paga no vencimento, com o CDI de hoje parado, antes e depois do imposto
const noFim=x=>{if(!x.b||!x.t)return null;const ve=num(x.t),b=x.p!=null?x.vb*cresce(segs(K.n,ve),x.p):x.a!=null?x.vb*(1+x.a)**(uteis(K.n,ve)/252):x.r!=null?x.vb*(1+x.r)**(uteis(K.n,ve)/252)*(1+ipca12()/100)**((ve-K.n)/365.25):null;if(b==null||ve<=K.n)return null;
  const al=x.dc==null?null:aliqDe(x,ve-x.dc);return{ve,b,al,l:x.pago!=null&&al!=null?b-Math.max(0,b-x.pago)*al:null}};
// o período depois do imposto. Só entra o ganho que aconteceu dentro dele
const irJanela=(a,b)=>soma(K.I.filter(x=>x.ir>0).map(x=>{const g=ganhoFixo(x,a,b);return g==null?x.ir:Math.max(0,g)*x.al}))+K.ir.rv;
const liquido=A=>{const b=R.at(-1).n;if(!K||Math.abs(b-K.n)>45)return null;const ir=irJanela(R[A.i0].n,b),bm=A.bm*(1-aliq(A.dias));if(ir<1)return{ir:0,eu:A.eu,bm};
  let lo=-25,hi=60;for(let i=0;i<60;i++){const m=(lo+hi)/2;leva(A.L,m)>A.fim-ir?hi=m:lo=m}return{ir,eu:rent(A.L,(lo+hi)/2),bm}};
const impostos=()=>{
  $('sIr').hidden=!K;if(!K)return;const q=K.ir,F=K.I.filter(x=>x.ir>0),fk=K.I.filter(x=>x.g==null).length,L=[];
  poe('irH',q.t<1?'Hoje não há imposto a pagar':`O imposto levaria ${rs(q.t)} hoje`);
  const V=K.I.filter(x=>x.b&&x.t&&x.dc!=null&&!ISENTO.test(limpa(x.n))),b=V.filter(x=>aliq(num(x.t)-x.dc)===.15).length;
  poe('irP',[q.t>=1&&`Se tudo saísse de uma vez, sobrariam ${rs(K.base-q.t)}.`,V.length&&b&&(b===V.length?'No vencimento, todos os CDBs pagam só 15%.':`No vencimento, ${b} de ${V.length} CDBs pagam só 15%.`),fk&&`Fora da conta, ${fk>1?`${fk} posições`:'1 posição'} sem preço de compra.`].filter(Boolean).join(' '));
  for(const g of agrupa(F,x=>x.c==='Tesouro Direto'?x.n:GRUPOS[x.c]?.[0]||x.c).map(g=>({n:g.n,M:F.filter(x=>(x.c==='Tesouro Direto'?x.n:GRUPOS[x.c]?.[0]||x.c)===g.n)}))){const A=[...new Set(g.M.map(x=>x.al))].sort(),e=g.M.some(x=>x.dc==null);
    L.push(lin(g.n,rs(soma(g.M.map(x=>x.ir))),{s:(A.length>1?`${tx(A[0])} a ${tx(A.at(-1))} do ganho`:`${tx(A[0])} do ganho`)+(e&&g.M[0].id==null?', falta a data':'')}))}
  if(q.n)L.push(lin('Ações, BDRs e ETF',rs(q.rv),{s:q.base<0?`no prejuízo de ${rs(-q.base)}`:q.rv?'15% do ganho':q.livre?'isento até R$ 20 mil por mês':'sem ganho'}));
  $('irL').replaceChildren(...L)};

// ---------- o que está fora da B3. A pessoa diz quanto é cripto e quanto é outro investimento, o resto é caixinha e conta
const partes=fo=>{const f=cfg.fora;if(!f||!(fo>0))return null;const c=Math.min(fo,f.cripto||0),o=Math.min(fo-c,f.outros||0);return{livre:fo-c-o,cripto:c,outros:o}};
const valor=i=>{const v=le($(i).value);return v==null?0:v};
const sobraFora=()=>{$('oE').hidden=true;const c=valor('oCri'),o=valor('oOut'),s=(K?.fora||0)-c-o;poe('oS',isNaN(s)?'':s<-.5?`Passa do que está fora da B3 em ${rs(-s)}.`:`${rs(s)} em caixinhas e contas, que contam como reserva`)};
const abreFora=()=>{if(!(K?.fora>0))return;const f=cfg.fora;poe('oP2',`${rs(K.fora)}, o seu total menos a soma da B3.`);$('oCri').value=f?.cripto?escreve(f.cripto):'';$('oOut').value=f?.outros?escreve(f.outros):'';$('oTx').value=f?.tx?F02.format(f.tx):'';$('oE').hidden=true;sobraFora();$('dFora').showModal();$('oT').focus()};
for(const i of['oCri','oOut'])$(i).addEventListener('input',sobraFora);
$('fmFora').addEventListener('submit',e=>{e.preventDefault();const c=valor('oCri'),o=valor('oOut'),tx=le($('oTx').value),er=t=>{poe('oE',t);$('oE').hidden=false};if(!(c>=0&&o>=0))return er('Digite valores como 1.250,00, ou deixe vazio.');if(c+o>K.fora+.5)return er(`Os dois juntos passam dos ${rs(K.fora)} que estão fora da B3.`);
  if(tx!=null&&!(tx>=0&&tx<400))return er('Digite quanto as caixinhas rendem em % do CDI, por exemplo 100.');
  $('dFora').close();salvaCfg({fora:{d:iso(K.r.n),cripto:c,outros:o,...tx>0?{tx}:{}}});avisa('Separado')});

// ---------- aplicações por ano da compra
// quanto de cada ano ainda está na carteira. Venda tira de todos os anos na mesma proporção, como no preço médio
const lotes=(k,qt)=>{const A=new Map;let q=0;for(const[d,t,n,p]of NEG.filter(t=>t[1]===k).sort((a,b)=>a[0]<b[0]?-1:1)){if(n>0){const a=d.slice(0,4),o=A.get(a)||{q:0,v:0};o.q+=n;o.v+=n*p;A.set(a,o);q+=n}else if(q>0){const f=Math.max(0,1+n/q);for(const o of A.values()){o.q*=f;o.v*=f}q+=n}}
  return q>0&&Math.abs(q-qt)<1e-6?[...A].filter(([,o])=>o.q>1e-9).map(([a,o])=>[a,o.q/q,o.v/o.q]):null};
const porAno=I=>{const M=new Map,mete=(a,x)=>{let o=M.get(a);if(!o)M.set(a,o={n:a,v:0,pg:0,g:0,L:[]});o.v+=x.v;if(x.g!=null){o.pg+=x.pago;o.g+=x.g}o.L.push(x)};
  for(const x of I){const l=x.x.startsWith('Bolsa')?lotes(x.k,x.qt):null;if(l)for(const[a,w,p]of l){const q=x.q*w;mete(a,{...x,q,v:x.v*w,vb:x.vb*w,pago:q*p,pm:p,g:x.v*w-q*p,orig:x})}else mete(x.dc!=null?String(ano(x.dc)):'Sem data',x)}
  return[...M.values()].sort((a,b)=>a.n==='Sem data'?1:b.n==='Sem data'?-1:a.n<b.n?1:-1)};

// ---------- plano de carteira. As metas são da pessoa, o app só mostra para onde vai o próximo dinheiro
const CLASSES=['CDI e Selic','IPCA','Prefixado','Bolsa Brasil','Bolsa exterior','Outro índice'];
const classes=()=>{const m=new Map(CLASSES.map(n=>[n,0]));for(const x of K.I)m.set(x.x,(m.get(x.x)||0)+x.v);if(K.fora>0){const p=K.pt;if(p){m.set('Caixinhas e contas',p.livre);m.set('Cripto',p.cripto);m.set('Outros fora da B3',p.outros)}else m.set('Fora da B3',K.fora)}
  for(const k in cfg.plano||{})if(!m.has(k))m.set(k,0);return[...m].map(([n,v])=>({n,v,p:(cfg.plano?.[n]||0)/100}))};
// divide o dinheiro novo entre o que está abaixo da meta, sem vender nada
const reparte=(v,C)=>{const T=soma(C.map(c=>c.v))+v,f=C.map(c=>Math.max(0,c.p*T-c.v)),s=soma(f);return f.map(x=>s?x/s*v:0)};
let novo=null;
const plano=()=>{
  $('sPla').hidden=!K;if(!K)return;const tem=!!cfg.plano;$('plA').hidden=$('plL').hidden=!tem;poe('bPla',tem?'Mudar o plano':'Definir meu plano');
  if(!tem){poe('plH','Para onde vai o próximo dinheiro');poe('plP','Você diz quanto quer em cada tipo, e o app mostra onde pôr o próximo dinheiro, sem vender nada.');return}
  const C=classes().filter(c=>c.v>=1||c.p>0),v=novo??Math.max(100,Math.round(ritmo()/50)*50),D=reparte(v,C),T=soma(C.map(c=>c.v)),B=C.map((c,i)=>({...c,d:D[i]})).sort((a,b)=>b.d-a.d||b.v-a.v),N=B.filter(c=>c.d>=1);
  if(document.activeElement!==$('plV'))$('plV').value=escreve(v);
  poe('plH',`Onde pôr os próximos ${rs(v)}`);
  const pior=C.map(c=>({n:c.n,f:c.v/T-c.p})).sort((a,b)=>Math.abs(b.f)-Math.abs(a.f))[0];
  poe('plP',Math.abs(pior.f)<.02?'Sua carteira está a menos de 2 pontos do plano em tudo.':`O mais longe do plano é ${pior.n}, ${F0.format(Math.abs(pior.f)*100)} pontos ${pior.f>0?'acima':'abaixo'}.`);
  $('plL').replaceChildren(...B.map(c=>{const l=lin(c.n,c.d>=1?'+'+rs(c.d):c.v/T>c.p+.005?'acima':'no plano',{cor:cor(c.n),s:`tem ${P0(c.v/T)}, plano ${P0(c.p)}`}),m=el('div','medida alvo'),i=el('i'),u=el('u'),mx=Math.max(...B.map(x=>Math.max(x.v/T,x.p)));i.style.width=c.v/T/mx*100+'%';i.style.background=cor(c.n);u.style.left=c.p/mx*100+'%';m.append(i,u);l.append(m);if(c.d<1)l.querySelector('dd b').style.color='var(--mute)';return l}))};
$('plV').addEventListener('input',e=>{const v=le(e.target.value);if(v>0){novo=v;plano()}});$('plV').addEventListener('blur',()=>plano());
const somaPla=()=>{const s=soma([...$('paL').querySelectorAll('input')].map(i=>le(i.value)||0));poe('paS',`Soma ${F01.format(s)}%${Math.abs(s-100)<.05?'':s<100?`, faltam ${F01.format(100-s)}%`:`, passou ${F01.format(s-100)}%`}`);return s};
const abrePla=()=>{const C=classes().filter(c=>c.n!=='Outro índice'||c.v>=1||c.p>0),T=soma(C.map(c=>c.v)),q=C.map(c=>Math.round(c.v/T*100)),i=q.indexOf(Math.max(...q));q[i]+=100-soma(q);
  $('paL').replaceChildren(...C.map((c,j)=>{const l=el('label','lp'),s=el('span','nm'),x=el('span','cx'),n=el('input');n.inputMode='decimal';n.autocomplete='off';n.id='pa'+j;l.htmlFor=n.id;n.dataset.n=c.n;n.value=cfg.plano?F01.format(c.p*100):String(q[j]);n.oninput=somaPla;s.append(el('b','',c.n),el('small','',`hoje ${P0(c.v/T)}`));x.append(n,el('span','','%'));l.append(s,x);return l}));
  $('paE').hidden=true;$('bPaX').hidden=!cfg.plano;somaPla();$('dPla').showModal();$('paT').focus()};
$('bPla').onclick=abrePla;
$('fmPla').addEventListener('submit',e=>{e.preventDefault();const o={};for(const i of $('paL').querySelectorAll('input')){const v=le(i.value)||0;if(!(v>=0)){poe('paE','Digite só números, por exemplo 40.');$('paE').hidden=false;i.focus();return}if(v)o[i.dataset.n]=v}
  if(Math.abs(somaPla()-100)>=.05){poe('paE','As partes precisam somar 100%.');$('paE').hidden=false;return}$('dPla').close();salvaCfg({plano:o});avisa('Plano salvo')});
$('bPaX').onclick=()=>{const a=cfg.plano;$('dPla').close();salvaCfg({plano:null});avisa('Plano apagado',()=>salvaCfg({plano:a}))};

// ---------- preços de compra que faltam, todos na mesma tela
const semPreco=()=>{const m=new Map;for(const x of K?.I||[])if(x.g==null&&x.x.startsWith('Bolsa')&&!m.has(x.k))m.set(x.k,x);return[...m.values()].sort((a,b)=>a.k<b.k?-1:1)};
const abrePre=()=>{const S=semPreco();$('prL').replaceChildren(...S.map((x,j)=>{const l=el('label','lp'),s=el('span','nm'),c=el('span','cx'),n=el('input');n.inputMode='decimal';n.autocomplete='off';n.id='pr'+j;l.htmlFor=n.id;n.dataset.k=x.k;n.dataset.q=x.qt;s.append(el('b','',x.k),el('small','',`${F02.format(x.qt)} ${x.qt===1?'unidade':'unidades'}, hoje a ${rs2(x.vb/x.q)}`));c.append(el('span','','R$'),n);l.append(s,c);return l}));$('prE').hidden=true;$('dPre').showModal();$('prT').focus()};
$('bPre').onclick=abrePre;
const guardaCustos=o=>{if(K.p.conta){const c={...(cfg.custos||{})};for(const k in o){if(o[k])c[k]=o[k];else delete c[k];delete MAN[k]}guarda('pat-custos',MAN);salvaCfg({custos:c})}else{for(const k in o)if(o[k])MAN[k]=o[k];else delete MAN[k];guarda('pat-custos',MAN);mostra()}};
$('fmPre').addEventListener('submit',e=>{e.preventDefault();const o={};for(const i of $('prL').querySelectorAll('input')){const v=le(i.value);if(v==null)continue;if(!(v>0)){poe('prE',`O preço de ${i.dataset.k} não parece um número.`);$('prE').hidden=false;i.focus();return}o[i.dataset.k]={q:+i.dataset.q,p:v}}
  const n=Object.keys(o).length;$('dPre').close();if(n){guardaCustos(o);avisa(n>1?`${n} preços salvos`:'Preço salvo')}});

// ---------- fechamento do mês
const fechaMes=()=>{const h=hoje(),a=iso(h).slice(0,7),m=h>=fimMes(a)-2?a:iso(iniMes(a)-1).slice(0,7),f=fimMes(m);if(h>f+20||!R.length||m<iso(R[0].n).slice(0,7))return null;
  const r=R.find(r=>r.n>=f-4&&r.n<=f+20),x=X.some(x=>x.mes===m&&x.ate>=f);return r&&x?null:{m,f,r,x,cedo:h<=f}};
const fecha=()=>{const q=fechaMes(),c=$('cFec');c.hidden=!q;if(!q)return null;const n=MES[+q.m.slice(5)-1];poe('feH',`Feche ${n}`);poe('feP',q.r||q.x?'Falta um passo.':'São dois passos.');
  const li=(ok,t,s,i)=>{const e=el(ok?'div':'label');if(!ok)e.htmlFor=i;e.style.cssText='grid-template-columns:auto minmax(0,1fr) 20px;font-weight:400;cursor:'+(ok?'default':'pointer');e.append(selo(ok?'bom':'info',ok?'bom':'abrir'),par(t,s),ok?el('span'):ic('seta','seta'));return e};
  $('feL').replaceChildren(li(!!q.r,'Planilha da B3 e total',q.r?`${rs(q.r.total)} em ${dmy(q.r.n)}`:'Abra o Excel da Posição','fPos'),li(q.x,'Extrato '+(CT.length?artigo(CT[0].c):'do banco'),q.x?'Lido até o fim do mês':q.cedo?`Peça o de ${n} a partir de ${dm(q.f+1)}`:'Em PDF, CSV, OFX ou Excel','fExt'));return q.m};

// ---------- juros. A renda fixa inteira vira taxa ao ano, separada em prefixado e pós-fixado, antes e depois do imposto e da inflação
// Boletim Focus do Banco Central, medianas. ipca é a inflação de cada ano e selic é a taxa no fim dele
const FOCO={d:'2026-12-18',ipca:{2026:5.2,2027:5.38,2028:4.07,2029:4,2030:3.95},selic:{2027:12.75,2028:11,2029:10.5,2030:10,2031:10}}, foco=()=>cfg.foco?.d>FOCO.d?cfg.foco:FOCO;
const cent=v=>Math.round(v*100)/100, selicHoje=()=>taxas().filter(t=>t[0]<=hoje()).at(-1)[1]+.1;
// média dos próximos 4 anos. A Selic vai em linha reta de uma projeção à outra e o CDI fica 0,10 ponto abaixo dela, como hoje
let guardaM=null;const mercado=()=>{const F=foco(),h=hoje(),k=[F.d,h,selicHoje()].join();if(guardaM?.k===k)return guardaM.v;const P=[[h,selicHoje()],...Object.entries(F.selic).map(([a,v])=>[num(a+'-12-31'),+v]).filter(p=>p[0]>h).sort((a,b)=>a[0]-b[0])],A=Object.keys(F.ipca).sort(),ip=a=>F.ipca[a]??F.ipca[a<A[0]?A[0]:A.at(-1)];
  const sel=n=>{let i=0;while(i<P.length-1&&n>P[i+1][0])i++;if(i===P.length-1)return P[i][1];const[a,x]=P[i],[b,y]=P[i+1];return x+(y-x)*(n-a)/(b-a)};let c=0,i=0;
  for(let n=h;n<h+1461;n++){c+=Math.log(1+(sel(n)-.1)/100);i+=Math.log(1+ip(ano(n))/100)}guardaM={k,v:{cdi:cent((Math.exp(c/1461)-1)*100),ipca:cent((Math.exp(i/1461)-1)*100)}};return guardaM.v};
const cenHoje=()=>({cdi:cent(selicHoje()-.1),ipca:ipca12()});
const CENS={hoje:['Hoje',cenHoje],mercado:['Mercado',mercado],meu:['Meu',()=>({cdi:cfg.cen.cdi,ipca:cfg.cen.ipca})]}, cenK=()=>{const k=cfg.cen?.k;return k==='mercado'||k==='meu'&&cfg.cen.cdi!=null?k:'hoje'}, cen=()=>CENS[cenK()][1]();

const TIPOS={pre:{n:'Prefixado',m:'prefixado',c:'Pré',cor:'var(--c5)'},cdi:{n:'CDI e Selic',m:'CDI',c:'CDI',cor:'var(--c1)'},ipca:{n:'IPCA mais taxa',m:'IPCA mais taxa',c:'IPCA',cor:'var(--c2)'}};
const tipoRF=x=>({Prefixado:'pre','CDI e Selic':'cdi',IPCA:'ipca'})[x.x]||null;
// a taxa que vale para a pessoa. No Tesouro que oscila é a do preço de hoje, porque o valor também é o de hoje
const taxaDe=x=>{const g=tipoRF(x);if(!g)return null;const t=g==='cdi'?x.ep??x.p??(/^tesouro selic/i.test(x.n)?1:null):g==='pre'?x.ea??x.a??x.mr:x.er??x.r??x.mr;return t==null||!isFinite(t)?null:{g,t}};
const txTxt=(g,t,D=F2)=>g==='cdi'?F01.format(t*100)+'% do CDI':g==='pre'?D.format(t*100)+'% ao ano':`IPCA ${t<0?'−':'+'} ${D.format(Math.abs(t)*100)}%`;
// c é o cenário, com CDI e IPCA em % ao ano. t é a taxa do título, em fração
const bruto=(g,t,c)=>g==='cdi'?(1+diaria(c.cdi)*t)**252-1:g==='pre'?t:(1+c.ipca/100)*(1+t)-1;
const desfaz=(g,y,c)=>g==='cdi'?((1+y)**(1/252)-1)/diaria(c.cdi):g==='pre'?y:(1+y)/(1+c.ipca/100)-1;
// taxa ao ano depois do imposto, para quem leva n anos até o fim. O imposto cai de uma vez, sobre o ganho inteiro
const semIR=(y,n,al)=>{const g=(1+y)**n-1;return n>0?(1+g-Math.max(0,g)*al)**(1/n)-1:y}, comIR=(l,n,al)=>(1+((1+l)**n-1)/(1-al))**(1/n)-1;
// título que paga aos poucos. O imposto cai sobre o ganho de cada pagamento e a taxa é a que traz todos de volta ao valor de hoje
const guardaFx=new Map;
const fluxos=(x,c,liq=true)=>{const ip=x.x==='IPCA'?1+c.ipca/100:1,P=soma(x.F.map(f=>f.w*(1+x.mr)**-f.t)),S=soma(x.F.filter(f=>!f.c).map(f=>f.w)),de=x.dc??K.n;return{P,L:x.F.map(f=>{const v=f.w*ip**f.t,cu=f.c?0:P*f.w/S;return[f.t,liq?v-Math.max(0,v-cu)*aliq(f.n-de):v]})}};
const semIRfluxo=(x,c)=>{const k=[x.k,x.mr.toFixed(7),x.n,c.ipca.toFixed(5)].join('|');if(guardaFx.has(k))return guardaFx.get(k);
  const{P,L}=fluxos(x,c),r=acha(y=>-soma(L.map(([t,v])=>v*(1+y)**-t)),-P,-.5,2);guardaFx.set(k,r);return r};
// y é a taxa cheia, l depois do imposto, rb e rl são as mesmas acima da inflação
const conta=(x,c)=>{const q=taxaDe(x);if(!q)return null;const y=bruto(q.g,q.t,c),i=1+c.ipca/100;let l;
  if(x.F?.length>1)l=semIRfluxo(x,c);else{const de=x.dc??(x.id!=null?K.n-x.id:K.n),ate=x.t?num(x.t):K.n+365;l=semIR(y,(ate-de)/365.25,aliqDe(x,ate-de))}
  return{...q,y,l,rb:(1+y)/i-1,rl:(1+l)/i-1}};
// média ponderada. Cada taxa pesa o valor que está nela, e por isso é exata para os próximos 12 meses com as taxas paradas
const media=(L,c)=>{const v=soma(L.map(x=>x.v)),A=L.map(x=>[x.v,conta(x,c)]),m=k=>soma(A.map(([p,r])=>p*r[k]))/v;return{v,n:L.length,t:m('t'),y:m('y'),l:m('l'),rb:m('rb'),rl:m('rl')}};
const rendaFixa=()=>{if(!K)return{com:[],sem:[]};const L=K.I.filter(tipoRF),com=L.filter(taxaDe),tx=cfg.fora?.tx;if(K.pt?.livre>=1&&tx>0)com.push({n:'Caixinhas e contas',k:'fora',c:'Fora da B3',x:'CDI e Selic',v:K.pt.livre,p:tx/100,cx:1});return{com,sem:L.filter(x=>!taxaDe(x))}};
// a mesma pergunta até o último pagamento. É a taxa única que leva o valor de hoje a tudo o que ainda vai cair na conta.
// Depois do imposto, o valor de hoje também é o que sobraria se a pessoa saísse agora
const aReceber=(x,c,liq)=>{if(x.F?.length>1){const{P,L}=fluxos(x,c,liq);return L.map(([t,v])=>[t,v*x.v/P])}const q=taxaDe(x),ve=num(x.t),n=(ve-K.n)/365.25,f=x.v*(1+bruto(q.g,q.t,c))**n,de=x.dc??(x.id!=null?K.n-x.id:K.n);return[[n,liq?f-Math.max(0,f-(x.pago||x.v))*aliqDe(x,ve-de):f]]};
const ateOFim=(L,c)=>{const r=liq=>{const v=soma(L.map(x=>x.v-(liq?x.ir||0:0))),Q=L.flatMap(x=>aReceber(x,c,liq));return acha(y=>-soma(Q.map(([n,a])=>a*(1+y)**-n)),-v,-.5,2)},l=r(true);return{y:r(false),l,rl:(1+l)/(1+c.ipca/100)-1}};
const doTipo=(L,g)=>L.filter(x=>tipoRF(x)===g);
const zeroDe=(f,lo,hi)=>{const s=f(lo)>0;if(f(hi)>0===s)return null;for(let i=0;i<36;i++){const m=(lo+hi)/2;if(f(m)>0===s)lo=m;else hi=m}return(lo+hi)/2};

// ---------- a aba
const p1=v=>P1(v), pt=v=>F1.format(Math.abs(v)*100), acima=v=>v<0?`perde ${p1(-v)} para a inflação`:`${p1(v)} de juro real`;
let jSujo=true, verJ='tipo';abertas.add('jpos');
const rio=fluxoDe($('juF'),$('juS'));
// barra de uma taxa. Cheio é o juro real, claro é a inflação, listrado é o imposto
const fat=(m,mx,c)=>{const d=el('span','fat');d.style.setProperty('--cor',c);for(const[k,v]of[['r',m.rl],['n',Math.min(m.l,m.l-m.rl)],['t',m.y-m.l]]){const i=el('i',k);i.style.width=Math.max(0,v)/mx*100+'%';d.append(i)}return d};
const juros=()=>{if(!an)return;if(!$('v-juros').classList.contains('on')){jSujo=true;return}jSujo=false;
  const c=cen(),k=cenK(),{com,sem}=rendaFixa(),tem=com.length>0,T=tem?media(com,c):null;
  $('juG').hidden=!tem;for(const i of['sJt','sAlc','sMat'])$(i).hidden=!tem;
  if(tem){poe('juH',`Rende ${p1(T.y)} ao ano, ${acima(T.rl)}`);poe('juP',`${rs(T.v)} em ${T.n} ${T.n>1?'aplicações':'aplicação'}`);
    rio({r:Math.max(0,T.rl)*100,i:Math.min(T.l,T.l-T.rl)*100,t:(T.y-T.l)*100,mx:Math.max(T.y,media(com,cenHoje()).y)*100,real:T.rl*100})}
  else{poe('juH','Quanto sobra depois do imposto e da inflação');poe('juP',K?'Nenhuma renda fixa na planilha':'Falta a planilha da B3')}
  if(muda('juC',k))$('juC').replaceChildren(...Object.entries(CENS).map(([q,[t]])=>{const b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',q===k);b.onclick=()=>{simX=null;q==='meu'?abreCen():salvaCfg({cen:{...cfg.cen,k:q}});$('juC').querySelector('[aria-pressed=true]').focus({preventScroll:true})};return b}));
  poe('juX',`CDI ${F2.format(c.cdi)}% e inflação ${F2.format(c.ipca)}%${k==='mercado'?`, Focus de ${dmy(num(foco().d))}`:''}`);
  if(tem){porTipo(com,sem,c,T);alcance(com,c,T);matriz(com)}empates(com);simular()};
const linhaJ=(x,m,mx)=>{const b=el('button','folha'),v=el('span','val'+(m.rl<0?' ruim':''),p1(m.rl));b.type='button';v.append(el('small','sub',mx?txTxt(m.g,m.t):`rende ${p1(m.y)}`));b.append(par(nomeAt(x),[mx?`rende ${p1(m.y)} ao ano`:txTxt(m.g,m.t),x.t&&`até${NB}${x.b?dmy(num(x.t)):x.t.slice(0,4)}`].filter(Boolean).join(', ')),v);if(mx)b.append(fat(m,mx,TIPOS[m.g].cor));b.onclick=()=>x.cx?abreFora():abreAt(x);return b};
const porTipo=(com,sem,c,T)=>{
  const G=Object.fromEntries(['pre','cdi','ipca'].map(g=>[g,doTipo(com,g)]).filter(([,L])=>L.length)),M=Object.fromEntries(Object.entries(G).map(([g,L])=>[g,media(L,c)])),pos=[...(G.cdi||[]),...(G.ipca||[])],Mp=pos.length?media(pos,c):null,mx=Math.max(...com.map(x=>conta(x,c).y));
  entra('juL');poe('juTh',M.pre&&Mp?`Pré rende ${p1(M.pre.rl)} real, pós ${p1(Mp.rl)}`:M.pre?'Tudo o que você tem é prefixado':'Tudo o que você tem é pós-fixado');
  $('juV').replaceChildren(...[['tipo','Pré e pós'],['real','Do maior ao menor']].map(([k,t])=>{const b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',k===verJ);b.onclick=()=>{verJ=k;juros();$('juV').querySelector('[aria-pressed=true]').focus({preventScroll:true})};return b}));
  const dentro=L=>L.map(x=>[x,conta(x,c)]).sort((a,b)=>b[1].rl-a[1].rl).map(([x,m])=>linhaJ(x,m)), mt=Math.max(...Object.values(M).map(m=>m.y));
  const f=(k,n,s,m,F,cor,sh)=>pasta(k,n,s,p1(m.rl),'real',F,cor,fat(m,mt,cor||'var(--marca)'),sh), un=(g,m)=>`${txTxt(g,m.t)}, `;let L;
  if(verJ==='real')L=com.map(x=>[x,conta(x,c)]).sort((a,b)=>b[1].rl-a[1].rl).map(([x,m])=>linhaJ(x,m,mx));
  else L=[M.pre&&f('jpre','Prefixado',un('pre',M.pre)+rs(M.pre.v),M.pre,dentro(G.pre),TIPOS.pre.cor,M.pre.v/T.v),Mp&&f('jpos','Pós-fixado',`${p1(Mp.y)} ao ano, ${rs(Mp.v)}`,Mp,['cdi','ipca'].filter(g=>M[g]).map(g=>f('j'+g,TIPOS[g].n,un(g,M[g])+rs(M[g].v),M[g],dentro(G[g]),TIPOS[g].cor,null)),'',Mp.v/T.v)].filter(Boolean);
  $('juL').className='pastas'+(verJ==='real'?' semq':'');$('juL').replaceChildren(...L);
  const A=[];for(const x of sem){const b=el('button','folha');b.type='button';b.append(par(nomeAt(x),'fora da média'),el('span','val','pôr taxa'));b.lastChild.style.color='var(--marca)';b.onclick=()=>abreAt(x);A.push(b)}
  if(K.fora>=1&&!(K.pt&&cfg.fora?.tx>0)&&!(K.pt&&K.pt.livre<1)){const b=el('button','folha');b.type='button';b.append(par(K.pt?'Caixinhas e contas':'Fora da B3',`${rs(K.pt?K.pt.livre:K.fora)} fora da média`),el('span','val','pôr taxa'));b.lastChild.style.color='var(--marca)';b.onclick=abreFora;A.push(b)}
  $('juA').hidden=!A.length;$('juA').replaceChildren(...A);
};
// ---------- até onde a média vale. Ela é o ritmo de hoje, muda sem o título que oscila e muda até o último vencimento
const alcance=(com,c,T)=>{const M=com.filter(x=>x.mr!=null),S=com.filter(x=>x.mr==null),N=[...new Set(M.map(x=>x.n.replace(/^Tesouro /,'')))],m=N.length>1,A=junta([...new Set(M.map(x=>x.t.slice(0,4)))].sort()),V=com.filter(x=>x.t&&num(x.t)>K.n),L=[[cenK()==='hoje'?'Hoje':'Nesse cenário',T,'eu']];
  if(M.length&&S.length)L.push([`Sem ${m?'':'o '}${junta(N)}`,media(S,c)]);
  const F=new Set(V.map(x=>x.t)).size>1?ateOFim(V,c):null;if(F)L.push([`Até o último vencimento, ${V.map(x=>x.t).sort().at(-1).slice(0,4)}`,F]);
  $('sAlc').hidden=L.length<2;poe('juZh',F?Math.abs(F.rl-T.rl)<5e-4?`Até o fim, o juro real fica em ${p1(F.rl)}`:F.rl<0?`Até o fim, perde ${p1(-F.rl)} para a inflação`:`Até o fim, o juro real ${F.rl<T.rl?'cai':'sobe'} para ${p1(F.rl)}`:'Até onde essa média vale');
  poe('juZp',`A média é o ritmo de hoje e vale para os próximos 12 meses.${M.length?` ${junta(N)} ${m?'são':'é'} ${P0(soma(M.map(x=>x.v))/T.v)} do valor, e a taxa ${m?'deles':'dele'} só vale para quem fica até ${A}.`:''} Até o fim, as aplicações curtas acabam antes e param de contar.`);
  const mx=Math.max(...L.map(x=>Math.abs(x[1].rl)),.001);$('juZ').replaceChildren(...L.map(([t,q,k])=>{const l=el('li',(k||'')+(q.rl<0?' neg':'')),i=el('i');i.style.width=Math.abs(q.rl)/mx*100+'%';l.append(par(t,`rende ${p1(q.y)}`),el('b',q.rl<0?'ruim':'',p1(q.rl)),i);return l}));entra('juZ')};

// ---------- a mesma carteira em outros anos. CDI e IPCA que aconteceram, do Banco Central e do IBGE
const ANOS=[['Como em 2015',{cdi:13.24,ipca:10.67}],['Como em 2018',{cdi:6.42,ipca:3.75}],['Como em 2021',{cdi:4.42,ipca:10.06}]];
const matriz=com=>{const g=['pre','cdi','ipca'].filter(g=>doTipo(com,g).length),C=[['Hoje',cenHoje()],['Mercado',mercado()],...(cfg.cen?.cdi!=null?[['Meu cenário',CENS.meu[1]()]]:[]),...ANOS],R=C.map(([n,c])=>({n,c,v:[...g.map(q=>media(doTipo(com,q),c).rl),media(com,c).rl]})),pior=R.reduce((a,b)=>b.v.at(-1)<a.v.at(-1)?b:a),mx=Math.max(...R.flatMap(r=>r.v),.01);
  const v=pior.v.at(-1),q=pior.n.replace('Como em','Em um cenário como').replace(/^Hoje$/,'No cenário de hoje').replace(/^Mercado$/,'Se vier o que o mercado espera').replace(/^Meu/,'No meu');
  poe('juMh',v<0?`${q}, perderia ${p1(-v)} por ano`:`${q}, sobrariam ${p1(v)} por ano`);
  const t=$('juM'),h=el('tr'),z=el('th');z.append(el('span','oc','Cenário'));h.append(z,...g.map(q=>el('th','',TIPOS[q].c)),el('th','','Tudo'));t.tHead.replaceChildren(h);
  t.tBodies[0].replaceChildren(...R.map(r=>{const l=el('tr'),a=el('th');a.scope='row';a.append(el('b','',r.n),el('small','',`CDI${NB}${F2.format(r.c.cdi)}, IPCA${NB}${F2.format(r.c.ipca)}`));l.append(a,...r.v.map((v,i)=>{const d=el('td',v<0?'neg':'',(v<0?'−':'')+pt(v));d.style.setProperty('--k',Math.round(Math.min(1,Math.abs(v)/mx)*46)+'%');if(i===r.v.length-1)d.classList.add('tudo');return d}));return l}));
  const F=foco(),Y=Object.keys(F.ipca).filter(a=>+a>ano(hoje())||F.selic[a]).sort();$('juY').tBodies[0].replaceChildren(...Y.map(a=>{const l=el('tr');l.append(el('td','',a),el('td','',F2.format(F.ipca[a])+'%'),el('td','',F.selic[a]!=null?F2.format(F.selic[a])+'%':''));return l}));{const t=pega('pat-foco',0);poe('juYs',`Medianas do Boletim Focus de ${dmy(num(F.d))}, do Banco Central${t?`, conferidas em ${dmy(diaDo(t))}`:''}.`)}};

// ---------- onde o prefixado empata com o pós-fixado, com as médias da pessoa
// régua com dois lados. A cor diz quem ganha de cada lado e a emenda é o empate
const faixaE=(z,A,B,P,C,D)=>{const vs=[z,...P.map(p=>p[1])],a=Math.min(...vs),b=Math.max(...vs),f=Math.max(1.2,(b-a)*.32),lo=a-f,hi=b+f,X=v=>(v-lo)/(hi-lo)*100,d=el('div','regua'),e=el('i'),g=el('i'),u=el('u');
  e.style.cssText=`left:0;width:calc(${X(z)}% - 2px);--cor:${A}`;g.style.cssText=`left:calc(${X(z)}% + 2px);right:0;--cor:${B}`;u.style.left=X(z)+'%';d.append(e,g,u,el('b','',`${C} ganha`),el('b','',`${D} ganha`));
  const Q=P.slice().sort((a,b)=>a[1]-b[1]).map(([t,v])=>{const q=`${t} ${F02.format(v)}%`;return{q,x:X(v),w:Math.ceil(mede(q,13,400))+2}}),jun=Q.length>1&&(Q[1].x-Q[0].x)/100*($('juE').clientWidth||320)<(Q[0].w+Q[1].w)/2+10;
  // os nomes ficam dentro da régua e, quando os dois pontos são vizinhos, um vai para cada lado
  Q.forEach((o,i)=>{const m=el('em'),s=el('small','',o.q);m.style.left=o.x+'%';s.style.left=!jun?`clamp(0px,calc(${o.x}% - ${o.w/2}px),calc(100% - ${o.w}px))`:i?`clamp(${Q[0].w+10}px,calc(${o.x}% - 10px),calc(100% - ${o.w}px))`:`clamp(0px,calc(${o.x}% - ${o.w-10}px),calc(100% - ${o.w+Q[1].w+10}px))`;d.append(m,s)});return d};
const empates=com=>{const c=cen(),h=cenHoje(),m=mercado(),L={};for(const g of['pre','cdi','ipca']){const l=doTipo(com,g);if(l.length)L[g]=l}
  const O=[['pre','cdi','cdi',1.5,30],['pre','ipca','ipca',-2,25],['ipca','cdi','cdi',1.5,30]].filter(([a,b])=>L[a]&&L[b]).map(([a,b,e,lo,hi])=>{const f=v=>media(L[a],{...c,[e]:v}).rl-media(L[b],{...c,[e]:v}).rl;return{a,b,e,z:zeroDe(f,lo,hi),f}}).filter(o=>o.z!=null);
  $('sEmp').hidden=!O.length;if(!O.length)return;const nm=g=>g==='ipca'?'IPCA mais taxa':TIPOS[g].m,M=s=>s[0].toUpperCase()+s.slice(1),o0=O[0],g0=(o,v)=>o.f(v)>0?o.a:o.b;
  {const o=o0,eh=g0(o,h[o.e]),em=g0(o,m[o.e]);poe('juEh',eh===em?`Entre ${nm(o.a)} e ${nm(o.b)}, ganha o ${nm(eh)}`:`${M(nm(em))} ganha se vier o que o mercado espera`)}
  entra('juE');$('juE').replaceChildren(...O.map(o=>{const q=o.e==='cdi'?'CDI':'inflação',l=el('li');
    const g1=g0(o,o.z-.5),g2=g0(o,o.z+.5),t=el('div','tt');t.append(`${TIPOS[o.a].c==='Pré'?'Prefixado':TIPOS[o.a].c} ou ${TIPOS[o.b].c}`,el('span','',`empate com ${q} de ${F1.format(o.z)}%`));l.append(t,faixaE(o.z,TIPOS[g1].cor,TIPOS[g2].cor,[['hoje',h[o.e]],['mercado',m[o.e]]],TIPOS[g1].c,TIPOS[g2].c));return l}))};

// ---------- cenário digitado
const abreCen=()=>{const c=cen();$('ceI').value=F2.format(cfg.cen?.ipca??c.ipca);$('ceC').value=F2.format(cfg.cen?.cdi??c.cdi);$('ceE').hidden=true;$('dCen').showModal();$('ceT').focus()};
$('fmCen').addEventListener('submit',e=>{e.preventDefault();const i=le($('ceI').value),c=le($('ceC').value);if(!(i>-5&&i<100)||!(c>0&&c<100)||i==null||c==null){poe('ceE','Digite as duas taxas, por exemplo 4,50 e 12,00.');$('ceE').hidden=false;return}$('dCen').close();salvaCfg({cen:{k:'meu',ipca:i,cdi:c}});avisa('Cenário salvo')});

// ---------- simulador de uma aplicação
const TIT={sim:['CDB ou Tesouro',d=>aliq(d)],novo:['LCI ou LCA nova',()=>.05],nao:['Isento',()=>0]};
let sim=(s=>({g:TIPOS[s?.g]?s.g:'ipca',t:{pre:null,cdi:null,ipca:null,...s?.t},n:s?.n>0?s.n:3,ve:s?.ve||null,ir:TIT[s?.ir]?s.ir:'sim',v:s?.v>0?s.v:1000}))(pega('pat-sim',null)), simX=null;
const guardaSim=()=>{guarda('pat-sim',sim);simular()};
const rioS=fluxoDe($('simF'),$('simS'));
const simDias=()=>sim.ve&&num(sim.ve)>hoje()?num(sim.ve)-hoje():Math.round(sim.n*365.25);
// taxa que começa no campo. É a média do que a pessoa tem daquele tipo, ou uma comum no mercado
const simTaxa=g=>{if(sim.t[g]!=null)return sim.t[g];const L=doTipo(rendaFixa().com,g);return L.length?cent(media(L,cenHoje()).t*100):{pre:13.4,cdi:110,ipca:7.4}[g]};
const simConta=(g,t,c,d,al)=>{const n=d/365.25,y=bruto(g,t,c),l=semIR(y,n,al),i=1+c.ipca/100;return{g,t,y,l,rb:(1+y)/i-1,rl:(1+l)/i-1,n,al}};
const simular=()=>{const c=cen(),d=simDias(),g=sim.g,t=simTaxa(g)/100,al=TIT[sim.ir][1](d),m=simConta(g,t,c,d,al),n=m.n,at=document.activeElement;
  if(muda('simT',g))$('simT').replaceChildren(...Object.entries({pre:'Prefixado',cdi:'% do CDI',ipca:'IPCA mais'}).map(([k,n])=>{const b=el('button','',n);b.type='button';b.setAttribute('aria-pressed',k===g);b.onclick=()=>{sim.g=k;simX=null;guardaSim();$('simT').querySelector('[aria-pressed=true]').focus({preventScroll:true})};return b}));
  poe('simTl',{pre:'Taxa ao ano',cdi:'Quanto do CDI',ipca:'Acima do IPCA'}[g]);if(at!==$('simTx'))$('simTx').value=F02.format(simTaxa(g));
  $('simNc').hidden=!!sim.ve;$('simD').hidden=!sim.ve;if(sim.ve){if(at!==$('simD'))$('simD').value=sim.ve}else if(at!==$('simN'))$('simN').value=F02.format(sim.n);poe('simB',sim.ve?'Digitar em anos':'Digitar a data');
  if(at!==$('simV'))$('simV').value=escreve(sim.v);$('simI').value=sim.ir;
  poe('simH',m.rl<0?`Perde ${pc(-m.rl)} ao ano para a inflação`:`Sobram ${pc(m.rl)} ao ano acima da inflação`);
  const po=(v,s='')=>`${F2.format(Math.abs(v)*100)} ${Math.abs(v)*100<1.995?'ponto':'pontos'}${s}`, ali=F01.format(al*100)+'%';
  let ex=!al?g==='ipca'?'Sem imposto, sobra exatamente a taxa do contrato.':`Rende ${pc(m.y)} ao ano. Sem imposto, só a inflação desconta.`:g==='ipca'?`O imposto de ${ali} cai também sobre a parte da inflação e leva ${po(m.rb-m.rl)}.`:`Rende ${pc(m.y)} ao ano. O imposto de ${ali} leva ${po(m.y-m.l)} e a inflação leva ${po(m.l-m.rl)}.`;
  rioS({r:Math.max(0,m.rl)*100,i:Math.min(m.l,m.l-m.rl)*100,t:(m.y-m.l)*100,mx:Math.max(m.y,.16)*100,real:m.rl*100});
  const f=sim.v*(1+m.l)**n,hj=f/(1+c.ipca/100)**n,qd=sim.ve?dmy(num(sim.ve)):`Em ${tempo(d)}`;$('simR').replaceChildren(...[['Hoje',sim.v],[qd,f],['No preço de hoje',hj]].map(([a,b])=>{const e=el('div');e.append(el('dt','',a),el('dd','',rs(b)));return e}));
  // o que mais dá o mesmo resultado, no mesmo prazo e no mesmo cenário
  const E=[],dv=(g2,ir)=>{const a=TIT[ir][1](d);return desfaz(g2,comIR(m.l,n,a),c)};for(const g2 of['pre','cdi','ipca'])if(g2!==g||sim.ir!=='sim')E.push([`CDB ${{pre:'prefixado',cdi:'do CDI',ipca:'de IPCA'}[g2]}`,txTxt(g2,dv(g2,'sim')),TIPOS[g2].cor]);if(sim.ir!=='novo')E.push(['LCI ou LCA nova',txTxt(g,dv(g,'novo')),TIPOS[g].cor]);if(sim.ir!=='nao')E.push(['Isento',txTxt(g,dv(g,'nao')),TIPOS[g].cor]);
  $('simL').replaceChildren(...E.map(([a,b,q])=>lin(a,b,{cor:q})));
  const{com}=rendaFixa(),o=$('simM');o.hidden=!com.length;if(com.length){const T=media(com,c),v=sim.v,w=(T.v*T.rl+v*m.rl)/(T.v+v),y=(T.v*T.y+v*m.y)/(T.v+v),dif=Math.round((w-T.rl)*1e4);poe('simM',`${Math.abs(m.rl-T.rl)<5e-5?'Igual à':m.rl>T.rl?'Acima da':'Abaixo da'} sua média, ${pc(T.rl)} real`);ex+=` Com ${rs(v)} nela, a sua média ${dif?`iria a ${pc(w)} real e ${pc(y)} ao ano`:'quase não muda'}.`}poe('simP',ex);
  grafSim(m,c,d)};
// juro real que sobra conforme a inflação. A linha fina é o outro tipo, com a taxa que hoje empata
const grafSim=(m,c,d)=>{const s=$('simG'),W=s.clientWidth,H=s.clientHeight;if(!W)return;const g2=m.g==='ipca'?'pre':'ipca',t2=desfaz(g2,comIR(m.l,m.n,TIT.sim[1](d)),c),al2=TIT.sim[1](d),x1=15,f=(g,t,a)=>i=>simConta(g,t,{...c,ipca:i},d,a).rl*100,A=f(m.g,m.t,m.al),B=f(g2,t2,al2);
  const L=Array.from({length:61},(_,i)=>i/60*x1),va=L.map(A),vb=L.map(B),topo=Math.max(...va,...vb),fundo=Math.min(...va,...vb,0),p=passoBom((topo-fundo)/3.2),hi=Math.ceil(topo/p)*p,lo=Math.floor(fundo/p)*p,e=34,X=v=>e+(W-e-10)*v/x1,Y=v=>14+(H-44)*(hi-v)/(hi-lo),cam=V=>V.map((v,i)=>(i?'L':'M')+X(L[i]).toFixed(1)+' '+Y(v).toFixed(1)).join('');
  let o='';for(let v=lo;v<=hi+1e-9;v+=p)o+=`<line x1="${e}" x2="${W-10}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}" class="${Math.abs(v)<1e-9?'z':''}"/><text x="${e-7}" y="${(Y(v)+4.5).toFixed(1)}" text-anchor="end">${v<-1e-9?'−':''}${F01.format(Math.abs(v))}</text>`;
  for(const v of[0,5,10,15])o+=`<text x="${X(v).toFixed(1)}" y="${H-6}" text-anchor="${v===15?'end':'middle'}">${v}%</text>`;
  const xi=simX??c.ipca,ya=A(xi),yb=B(xi);
  s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.innerHTML=`${o}<line class="m" x1="${X(xi).toFixed(1)}" x2="${X(xi).toFixed(1)}" y1="8" y2="${H-24}"/><path d="${cam(vb)}" style="stroke:${TIPOS[g2].cor}" class="b"/><path d="${cam(va)}" style="stroke:${TIPOS[m.g].cor}"/><circle cx="${X(xi).toFixed(1)}" cy="${Y(yb).toFixed(1)}" r="4.500" style="fill:${TIPOS[g2].cor}"/><circle cx="${X(xi).toFixed(1)}" cy="${Y(ya).toFixed(1)}" r="6.500" style="fill:${TIPOS[m.g].cor}"/>`;
  s.setAttribute('aria-label',`Juro real conforme a inflação. Com inflação zero sobram ${F1.format(va[0])}% e com 15% sobram ${F1.format(va.at(-1))}%.`);if(document.activeElement!==$('simX')||simX==null)$('simX').value=xi;$('simX').setAttribute('aria-valuetext',`inflação de ${F1.format(xi)}%`);
  const nm={pre:'Prefixado',cdi:'CDI',ipca:'IPCA'},r=v=>(v<0?'−':'')+F1.format(Math.abs(v))+'%',X0=$('simXl');if(simX==null)X0.textContent=`Os dois dão ${r(ya)} real. Arraste para mudar a inflação.`;
  else X0.replaceChildren('Inflação de ',el('b','',F1.format(xi)+'%'),`. ${nm[m.g]} `,el('b',ya<0?'ruim':'',r(ya)),`, ${nm[g2]} `,el('b',yb<0?'ruim':'',r(yb)));
  $('simK').replaceChildren(...[[m.g,m.t],[g2,t2]].map(([g,t],i)=>{const a=el('span',i?'b':''),q=el('i');q.style.background=TIPOS[g].cor;a.append(q,txTxt(g,t)+(i?', que empata':''));return a}))};
new ResizeObserver(()=>{if($('simG').clientWidth&&an)simular()}).observe($('simG'));
const simCampo=(i,f)=>$(i).addEventListener('input',e=>{const v=le(e.target.value);if(v!=null&&isFinite(v)&&f(v)!==false)guardaSim()});
simCampo('simTx',v=>v>0&&v<(sim.g==='cdi'?500:100)&&(sim.t[sim.g]=v,true));simCampo('simN',v=>v>=.09&&v<=60&&(sim.n=v,true));simCampo('simV',v=>v>0&&v<1e10&&(sim.v=v,true));
for(const i of['simTx','simN','simV'])$(i).addEventListener('blur',()=>simular());
$('simD').addEventListener('change',e=>{if(e.target.value&&num(e.target.value)>hoje()+29){sim.ve=e.target.value;guardaSim()}});$('simI').addEventListener('change',e=>{sim.ir=e.target.value;guardaSim()});
$('simB').onclick=()=>{if(sim.ve){sim.n=cent(simDias()/365.25);sim.ve=null}else sim.ve=iso(hoje()+Math.round(sim.n*365.25));guardaSim();$(sim.ve?'simD':'simN').focus()};
$('simX').addEventListener('input',e=>{simX=+e.target.value;const c=cen(),d=simDias();grafSim(simConta(sim.g,simTaxa(sim.g)/100,c,d,TIT[sim.ir][1](d)),c,d)});

// ---------- guardar um extrato lido. Cada conta tem um documento por mês, e um arquivo novo troca os dias que ele cobre
// os dias que um extrato traz inteiros. O último pode ter sido baixado no meio do dia, e sem período escrito o primeiro também pode estar pela metade
const inteiros=o=>{const[a,z]=o.certo||[o.de,o.ate];return[a+!!o.certo,z-1]};
const emMeses=(o,c)=>{const M=new Map,[x,y]=inteiros(o),mete=(m,f)=>{let g=M.get(m);if(!g)M.set(m,g={F:[],L:[]});if(f)g.F.push(f);return g};for(let a=o.de;a<=o.ate;a=fimMes(mesN(a))+1)mete(mesN(a),[dom(a),dom(Math.min(o.ate,fimMes(mesN(a))))]);
  // a parcela antiga entra sozinha no dia dela
  for(const m of o.mov)mete(mesN(m.n),m.n<o.de?[dom(m.n),dom(m.n)]:null).L.push(m);
  return[...M].sort((x,y)=>x[0]<y[0]?-1:1).map(([mes,{F,L}])=>{const i=iniMes(mes),S=costura(F);return{mes,conta:c,fonte:'extrato',de:iso(i+S[0][0]-1),ate:iso(i+S.at(-1)[1]-1),mov:L.sort((x,y)=>x.n-y.n).map(m=>{const r=[m.n-i+1,m.v,m.t];if(m.o||m.k)r.push(m.o||'');if(m.k)r.push(m.k);return r}),...S.length>1?{tr:S}:{},...o.ia?{ia:S}:{},...o.certo?{certo:o.certo.map(n=>n-i+1)}:{},...x<=y&&x<=fimMes(mes)&&y>=i?{ok:[[Math.max(x-i+1,1),Math.min(y,fimMes(mes))-i+1]]}:{}}})};
// o que A tem a mais que B, contando os repetidos. Parcelas de números diferentes são lançamentos diferentes, mesmo com o mesmo dia e valor
const chaveM=m=>m[1]+'|'+LE.parcela(m[2]), aMais=(A,B)=>{const c=B.map(chaveM);return A.filter(m=>{const j=c.indexOf(chaveM(m));if(j<0)return true;c.splice(j,1);return false})};
// quando um dos lados veio de um print, o mesmo texto no mesmo dia com outro valor é o mesmo lançamento lido errado, e não mais um
const letras=t=>limpa(t||'').replace(/[^a-z0-9]/g,''), maisPrint=(A,B)=>{const c=aMais(B,A).map(m=>letras(m[2]));return aMais(A,B).filter(m=>{const j=c.indexOf(letras(m[2]));if(j<0)return true;c.splice(j,1);return false})};
// junta o mês novo com o que já havia. Nos dias dos dois vale o novo. No dia em que um termina e o outro começa, cada um pode ter só uma parte, então os dois se somam. Nos dias que o novo não garante, fica o que havia e entra só o que faltava. A fatura do mês da compra só traz a primeira parcela, então as outras, que vieram nas faturas seguintes, ficam. ia são os dias que só vieram de um print lido pela IA. Eles não somam nada ao dia que o arquivo do banco já traz inteiro, e saem quando ele chega
const misturaMes=(v,n)=>{const{tr,furo,certo,ok,...r}=n,K=costura([...v?.ok||[],...ok||[]]);if(K.length)r.ok=K;if(!v?.mov)return{...r,...tr?{tr}:{}};const i=iniMes(n.mes),A=faixas(n),B=faixas(v),F=costura([...A,...B]),borda=new Set([...A,...B,certo||[]].flat()),igual=JSON.stringify(A)===JSON.stringify(B),pega=(d,k)=>d.mov.filter(m=>m[0]===k),mov=[],print=(d,k)=>cobreDia(d.ia||[],k),I=[],pontas=new Set(A.flat());
  for(let k=F[0][0];k<=F.at(-1)[1];k++){const N=pega(n,k),V=pega(v,k),dN=cobreDia(A,k),dV=cobreDia(B,k);if((dN||dV)&&(!dN||print(n,k))&&(!dV||print(v,k)))I.push([k,k]);if(!dN||!dV)mov.push(...dN?N:V);else if(print(n,k))mov.push(...!print(v,k)?[...V,...cobreDia(v.ok||[],k)?[]:maisPrint(N,V)]:[...N,...pontas.has(k)?maisPrint(V,N):[]]);else if(print(v,k))mov.push(...N,...borda.has(k)&&!cobreDia(ok||[],k)?maisPrint(V,N):[]);else if(certo&&(k<certo[0]||k>certo[1]))mov.push(...V,...aMais(N,V));else mov.push(...N,...borda.has(k)&&(!igual||!aMais(N,V).length)?aMais(V,N):ehCartao(n.conta)?V.filter(m=>LE.parcela(m[2])>1&&!N.some(x=>x[2]===m[2])):[])}
  if(I.length)r.ia=costura(I);else delete r.ia;
  // dias sem extrato no meio do mês ficam anotados, para não contarem como dias sem gasto
  return{...r,de:iso(i+F[0][0]-1),ate:iso(i+F.at(-1)[1]-1),mov,...F.length>1?{tr:F}:{}}};
const vizinhas=(o,base)=>{const b=(o.banco||'conta')+(o.cartao?'-cartao':'');return{b,T:[...new Set(base.filter(d=>d.mov).map(d=>d.conta))].filter(c=>c===b||c.startsWith(b+'-')&&/^\d+$/.test(c.slice(b.length+1))).sort()}};
const contaNova=(o,base)=>{const{b,T}=vizinhas(o,base);if(!T.includes(b))return b;let k=2;while(T.includes(b+'-'+k))k++;return b+'-'+k};
// um monte de movimentos, pronto para comparar com outro. Centavos de rendimento batem por acaso, e a parcela de uma compra antiga fica no dia da compra sem estar na fatura dele, então não provam nada
const monte=(M,ok)=>({ok,L:M.filter(m=>Math.abs(m.v)>=1&&LE.parcela(m.t)<2)}), monteDe=D=>{const M=[],ok=[];for(const d of D){const i=iniMes(d.mes)-1;for(const m of d.mov)M.push({n:i+m[0],v:m[1],t:m[2],ia:!!d.ia&&cobreDia(d.ia,m[0])});for(const[a,z]of d.ok||[])ok.push([i+a,i+z])}return monte(M,ok)};
const pares=(A,B,f)=>{const M=new Map,P=[];for(const m of A){const k=f(m);M.has(k)?M.get(k).push(m):M.set(k,[m])}const R=B.filter(m=>{const q=M.get(f(m));if(!q?.length)return true;P.push(q.pop());return false});return[P,[...M.values()].flat(),R]};
// o que um monte diz do outro. b são os movimentos que batem no dia e no valor, e x os que um tem e o outro não, num dia que o outro traz inteiro. Quem reenvia um arquivo que foi lido errado traz os mesmos textos com outros valores, e isso também bate
// no que a IA copiou de um print, um valor ou um dia pode vir errado. Basta um movimento que bata, ou quase, para a conta ser a mesma, e o resto não prova o contrário
const prova=(A,B)=>{const t=m=>limpa(m.t||''),[P,a,b]=pares(A.L,B.L,m=>m.n+'|'+m.v),[Q,c,d]=pares(a,b,m=>m.n+'|'+t(m)),z=new Set(Q.map(t)).size>2,q=b.filter(m=>a.some(k=>(k.ia||m.ia)&&(k.v===m.v&&Math.abs(k.n-m.n)<4||k.n===m.n&&letras(k.t)===letras(m.t)))).length,falta=(X,L)=>L.filter(m=>!(m.ia&&P.length+q)&&X.ok.some(f=>m.n>=f[0]&&m.n<=f[1])).length;
  return{b:P.length+(z?Q.length:q),x:Math.max(falta(B,z?c:a),falta(A,z?d:b))}};
// é da mesma conta quando o que bate pesa pelo menos tanto quanto o que falta. Com muitos movimentos basta perto de um terço, porque o mesmo banco pode contar o dia de um jeito em cada tipo de arquivo
const pesa=({b,x})=>b-(x<2?x:3+.3*x), combina=p=>pesa(p)>=0;
const contaDe=(o,base=XD,fora=[])=>{const T=vizinhas(o,base).T.filter(c=>!fora.includes(c)),O=monte(o.ia?o.mov.map(m=>({...m,ia:true})):o.mov,[inteiros(o)]),N=o.mov.map(m=>m.n),p=mesN(Math.min(o.de,...N)),q=mesN(Math.max(o.ate,...N)),S=T.map(c=>({c,...prova(monteDe(base.filter(d=>d.mov&&d.conta===c&&d.mes>=p&&d.mes<=q)),O)})).filter(combina);if(!S.length)return contaNova(o,base);
  // mais de uma pode ser. Fica a que mais bate, e depois a que tem mais nomes iguais aos deste extrato
  if(S.length>1){const t=new Set(o.mov.map(m=>limpa(m.t)));for(const s of S)s.k=new Set(base.filter(d=>d.conta===s.c&&d.mov).flatMap(d=>d.mov.map(m=>limpa(m[2]||''))).filter(x=>t.has(x))).size;S.sort((x,y)=>pesa(y)-pesa(x)||y.k-x.k)}return S[0].c};
// um mês que só tinha totais dá lugar ao extrato que vem do começo do mês, sem falhar nenhum dia, até onde ele ia
const substitui=(x,d)=>{if(x.mes!==d.mes||ehCartao(x.conta)||d.fonte==='nubank'&&bancoDa(x.conta)!=='nubank')return false;const[a,z]=faixas(x)[0];return a<=5&&iniMes(d.mes)+z-1>=num(d.ate)};
// lista do que muda na gaveta de extratos. Vazio quer dizer apagar
const mudancas=(L,base=XD)=>{const M=new Map,pega=id=>M.has(id)?M.get(id):base.find(d=>d.id===id)||null;for(const{o,conta}of L)for(const d of emMeses(o,conta)){const id=conta+'.'+d.mes,v=pega(id);M.set(id,{...misturaMes(v,d),em:Date.now()})}
  const D=[...base.filter(d=>!M.has(d.id)),...[...M].map(([id,d])=>({id,...d}))].filter(d=>d.mov);
  for(const d of base)if(!d.mov&&D.some(x=>substitui(x,d)))M.set(d.id,null);return[...M]};
const semId=({id,...d})=>d, comMud=(N,b=XD)=>{const M=new Map(N);return[...b.filter(d=>!M.has(d.id)),...N.filter(x=>x[1]).map(([id,d])=>({id,...d}))]};
// mostra como tudo ficaria, sem guardar nada
const ensaia=N=>{const v=[XD,CT,MV,GX,AN,X,ultX.k,ultX.v];XD=comMud(N);ultX.k='';try{reune();return{MV,CT,X}}finally{[XD,CT,MV,GX,AN,X,ultX.k,ultX.v]=v}};
const gravaVarios=async(L,c=colX)=>{if(c.varios)return c.varios(L);for(const[id,d]of L)d?await c.doc(id).set(JSON.parse(JSON.stringify(d))):await c.doc(id).delete()};
// conta no aviso o que houve com o arquivo original, quando a pessoa precisa saber
const comArq=(t,v)=>{const x=v?.falta?'Não deu para guardar o arquivo original':v?.n>1?'Os arquivos originais continuam em Ajustes':v?.n?'O arquivo original continua em Ajustes':'';return x?`${t.replace(/\.$/,'')}. ${x}`:t};
// junto guarda ou tira os arquivos originais, e devolve como desfazer
const guardaMud=async(N,txt,junto)=>{const antes=N.map(([id])=>{const d=XD.find(d=>d.id===id);return[id,d?semId(d):null]});try{await gravaVarios(N)}catch(x){falhou(x);return false}const volta=await junto?.();avisa(comArq(txt,volta),async()=>{try{await gravaVarios(antes);await volta?.()}catch(x){falhou(x)}});return true};

// ---------- abrir arquivos. O app olha o conteúdo e descobre sozinho se é extrato, planilha da B3 ou backup
const dLei=$('dLei'), corpoLei=$('leC');let LT=[], leNum=0;
const PORQUE={foto:'Foto não dá para ler. No app do banco, baixe o extrato em PDF, CSV ou OFX.',imagem:'Este PDF é uma foto, sem texto dentro. Baixe em CSV ou OFX, ou o PDF direto do app do banco.',embaralhado:'Este PDF vem com os números embaralhados. Baixe em CSV, Excel ou OFX.',vazio:'O arquivo está vazio.',semmov:'Este extrato não tem nenhum movimento.',formato:'Não é um extrato que eu conheça.',pdf:'Não deu para abrir este PDF.',rede:'O primeiro PDF precisa de internet. Conecte e tente de novo.',senhaerrada:'Senha errada.',senha:'Este arquivo pede senha.',colunas:'Não reconheci as colunas.',movb3:'Esse é o extrato de Movimentação. Abra o de Posição ou o de Negociação.',negvazia:'Essa planilha de Negociação não tem nenhuma compra ou venda.'};
const siglaB=n=>n.length<4?n:/ /.test(n)?n.split(/[ ,]+/).filter(p=>!PEQ.has(p.toLowerCase())).slice(0,2).map(p=>p[0].toUpperCase()).join(''):n.slice(0,2);
const seloB=c=>{const e=el('span','selB',siglaB(nomeBanco(bancoDa(c))));if(ehCartao(c))e.classList.add('cart');return e};
// o arquivo vai inteiro para a memória de uma vez, porque no celular o que vem de outro app pode deixar de abrir logo depois
const naMao=async f=>f.size>3e7?f:new File([await f.arrayBuffer()],f.name,{type:f.type,lastModified:f.lastModified});
const abreArquivos=async(F,hj)=>{F=[...F];if(!F.length||!colX)return;const k=++leNum;LT=F.map(f=>({f,hj,L:null,e:null}));mostraLei();if(!dLei.open){dLei.showModal();$('leT').focus({preventScroll:true})}
  const B3=[];for(const t of LT){await leUm(t);if(k!==leNum)return;if(t.fim){dLei.close();return t.fim()}if(t.b3)B3.push(t);mostraLei()}
  if(B3.length){LT=LT.filter(t=>!t.b3);if(!LT.length)dLei.close();if(!an)avisa('Registre dois totais ou restaure um backup antes de abrir a planilha.');else await leArquivosB3(B3)}mostraLei()};
// lê um extrato, já com as colunas que a pessoa ensinou. hj é o dia em que o arquivo foi aberto pela primeira vez
const leExt=async(f,senha,lePdf,hj)=>{try{const r=await LE.abre(f,senha,lePdf,hj);if(r.L)r.L=r.L.flatMap(o=>o.linhas&&porCol(o.linhas,f.name,hj)||[o]);return r}catch(x){const L=x?.message==='colunas'&&x.R?.length&&porCol(x.R,f.name,hj);if(L)return{L};throw x}};
const leUm=async(t,senha)=>{t.e=null;t.R=null;t.pg=null;try{t.f=await naMao(t.f);const b=new Uint8Array(await t.f.slice(0,4).arrayBuffer());
    if(b[0]===80&&b[1]===75)try{t.b3=await leB3(await t.f.arrayBuffer());return}catch(x){if(x?.mov||x?.nego)throw Error(x.mov?'movb3':'negvazia')}
    // PDF com senha abre só agora. As páginas lidas ficam para o app poder ler de novo sem guardar a senha
    const r=await leExt(t.f,senha,senha?async(b,s)=>{const P=await LE._.pdfTexto(b,s);(t.pg??=[]).push(P);return P}:undefined,t.hj);
    if(r.json||r.texto){const o=r.json||await leTexto(r.texto);if(o?.app==='patrimonio'&&o.tipo==='extratos'){t.fim=()=>juntaPacote(o,t.f);return}if(o?.app==='patrimonio'){t.fim=()=>restauraBackup(t.f);return}throw Error('formato')}
    if(r.ia){t.ia=r.ia;if(!r.L.length){t.fim=()=>confereIa(r.ia);return}}poeL(t,r.L)}
  catch(x){const c=x?.message;t.e=PORQUE[c]?c:'formato';if(c==='colunas'&&x.R?.length)t.R=x.R}};
// cada extrato aberto conta para os seguintes, porque dois do mesmo banco abertos juntos podem ser de contas diferentes. No mesmo arquivo, dois números de conta são duas contas
const outroNum=(a,b)=>!!a&&!!b&&a!==b;
const juntos=()=>{const J=LT.flatMap(t=>t.L||[]).filter(j=>j.conta);return J.length?comMud(mudancas(J)):XD};
const contaJ=(o,t)=>contaDe(o,juntos(),t.L.filter(j=>j.o!==o&&j.conta&&outroNum(j.o.ofx?.conta,o.ofx?.conta)).map(j=>j.conta));
const poeL=(t,L)=>{t.L=[];for(const o of L)t.L.push({o,auto:o.banco||null,conta:o.banco?contaJ(o,t):null})};
const porCol=(R,nome,hj)=>{const P=cfg.col?.[assina(R)],L=P&&LE.comColunas(R,P,nome,hj);if(L)for(const o of L)o.linhas=R;return L||null};
// o mesmo arquivo do mesmo banco vem sempre com as mesmas colunas, então a resposta da pessoa vale para os próximos
const assina=R=>{const r=R.find(r=>r.filter(c=>LE.texto(c)).length>2)||[];return r.length+'|'+r.map(c=>/\d/.test(LE.texto(c))?'':LE.chave(c)).join('|').slice(0,160)};
const statusDe=o=>{const c=o.conf,x=o.ia?'Peça para a IA conferir.':'Tente outro formato.';if(c?.ok)return['bom',c.como==='fatura'?'Confere com o total da fatura':c.como==='totais'?'Confere com os totais':'Confere com o saldo'];if(c&&c.R?.length){const d=soma(c.R.map(r=>Array.isArray(r)?r.at(-1):0));return['ale',Math.abs(d)>=.005?`${rs2(Math.abs(d))} de diferença para o saldo. ${x}`:`Não bate com o saldo. ${x}`]}return['info',o.ia?'Sem saldo para conferir. Compare com o que você mandou.':'Sem saldo para conferir']};
const perTx=(a,b)=>dom(a)===1&&b===fimMes(mesN(a))?nomeMes(mesN(a)).replace(' de ',' '):`${dcurta(a)} a ${dcurta(b)}`;
const mostraLei=()=>{const lendo=LT.some(t=>!t.L&&!t.e&&!t.b3),J=LT.flatMap(t=>t.L||[]),semB=J.filter(j=>!j.conta),tudo=!lendo&&J.length>0&&!semB.length&&!J.some(j=>j.o.semSinal&&!j.o.conf?.ok&&!j.o.disse),O=[];
  poe('leT',lendo?'Lendo':J.length?`${J.length>1?`${J.length} extratos lidos`:'Extrato lido'}`:'Não deu para ler');
  // extratos da mesma conta viram uma linha só
  const G=new Map;for(const j of J){const c=j.conta||Symbol();(G.get(c)||G.set(c,[]).get(c)).push(j)}
  for(const[c,A]of G){const os=A.map(a=>a.o),S=os.map(statusDe),r=S.find(s=>s[0]==='ale')||(S.every(s=>s[0]==='bom')?S[0]:S.find(s=>s[0]==='info')),a=Math.min(...os.map(o=>o.de)),b=Math.max(...os.map(o=>o.ate)),n=soma(os.map(o=>o.mov.length)),d=el('div','leL'),nm=typeof c==='string';
    d.append(nm?seloB(c):selo('info'),par(nm?nomeBanco(c):'De qual banco é?',`${perTx(a,b)}, ${n} ${n>1?'movimentos':'movimento'}`),selo(r[0]));d.lastChild.title=r[1];const w=el('p','leS '+r[0],r[1]);d.append(w);
    if(!nm){const s=el('select'),z=new Option('Escolha','');s.append(z,...BANCOS.slice(0,17).map(b=>new Option(b[1],b[0])),new Option('Outro banco','outro'));s.setAttribute('aria-label','Banco deste extrato');const poeB=v=>{for(const j of A){j.o.banco=v;j.conta=contaJ(j.o,LT.find(t=>t.L?.includes(j)))}mostraLei()},f=el('form','leP'),i=el('input'),cx=el('span','cx');f.hidden=true;i.placeholder='Nome do banco';i.setAttribute('aria-label','Nome do banco');i.autocomplete='off';i.maxLength=24;cx.append(i);f.append(cx,el('button','bt','Pronto'));
      // o banco que a pessoa escreve vira uma conta com nome próprio, sem traço para não se confundir com cartão ou segunda conta
      f.onsubmit=e=>{e.preventDefault();const n=i.value.trim(),c=bancoEm(limpa(n))||limpa(n).replace(/[^a-z0-9]/g,'').slice(0,20);if(!c)return i.focus();if(!BANCOS.some(b=>b[0]===c))salvaCfg({bancos:{...cfg.bancos,[c]:n}});poeB(c)};
      s.onchange=()=>{f.hidden=s.value!=='outro';if(s.value==='outro')i.focus();else if(s.value)poeB(s.value)};d.append(s,f)}
    const U=A.filter(j=>j.o.semSinal&&!j.o.conf?.ok);if(U.length)d.append(semLado(U));if(A.some(j=>j.o.ia)&&!U.length)d.append(lidosIa(A));
    const tt=LT.find(t=>t.L?.some(j=>A.includes(j)&&j.o.linhas));if(tt&&!r[2]&&(!nm||U.length)&&!A.some(j=>j.o.conf?.ok)){const j=tt.L.find(j=>j.o.linhas),b=el('button','lk','As colunas estão erradas?');b.type='button';b.onclick=()=>{tt.R=j.o.linhas;b.replaceWith(mapaCol(tt))};d.append(b)}
    O.push(d)}
  for(const t of LT)if(t.e){const d=el('div','leL'),r=t.e==='senha'||t.e==='senhaerrada';d.append(selo(r||t.R?'info':'ale',r?'senha':t.R?'info':'ale'),par(t.f.name||'Arquivo',PORQUE[t.e]));if(r){const f=el('form','leP'),i=el('input'),b=el('button','bt','Abrir'),c=el('span','cx');i.type='password';i.autocomplete='off';i.setAttribute('aria-label','Senha do arquivo');i.placeholder='Senha do arquivo';c.append(i);f.append(c,b);f.onsubmit=async e=>{e.preventDefault();if(!i.value)return;b.disabled=true;await leUm(t,i.value);mostraLei()};d.append(f)}else if(t.R)d.append(mapaCol(t));O.push(d)}
    else if(!t.L&&!t.b3){const d=el('div','leL lendo');d.append(selo('info','abrir'),par(t.f.name||'Arquivo','Lendo'),el('i'));O.push(d)}
  for(const t of LT)O.push(...(t.ia?.X||[]).slice(0,30).map(naoIa));
  const R=[];if(tudo){const N=mudancas(J),e=ensaia(N),ids=new Set(J.map(j=>j.conta)),dentro=m=>J.some(j=>j.conta===m.c&&(m.n>=j.o.de?m.n<=j.o.ate:j.o.mov.some(x=>x.n===m.n&&x.v===m.v&&x.t===m.t))),M=e.MV.filter(dentro),g=soma(M.filter(m=>m.gasto).map(m=>-m.v)),ent=soma(M.filter(m=>['renda','bolsa','aporte'].includes(m.tp)).map(m=>m.v)),pr=M.filter(m=>m.tp==='propria'),li=pr.filter(m=>m.par&&(m.v<0||!dentro(m.par))),dl=el('dl','fichas fic3'),pv=soma(pr.filter(m=>m.v<0||!m.par||!dentro(m.par)).map(m=>Math.abs(m.v))),fv=soma(M.filter(m=>m.tp==='invest').map(m=>Math.abs(m.v)));
    dl.append(...[['Gastos',g],['Entrou',ent],['Entre contas',pv],['Investido ou resgatado',fv]].filter(([,v],i)=>v>=.5&&(i<3||g+ent+pv<.5)).map(([a,v])=>ficha(a,rs(v))));if(dl.children.length)R.push(dl);
    const some=soma(N.map(([id,d])=>{const v=XD.find(x=>x.id===id);return d&&v?.mov?Math.max(0,v.mov.length-d.mov.length):0}));if(some>2)R.push(el('p','nota',`${some} movimentos já guardados não estão neste arquivo e vão sair.`));
    if(li.length){const l=el('div','rotas');l.append(...li.slice(-4).reverse().map(m=>{const a=m.v<0?m:m.par,b=a.par;return rotaL(a.c,b.c,rs(-a.v),a.n===b.n?`Saiu e entrou em ${dm(a.n)}`:`Saiu em ${dm(a.n)} e entrou em ${dm(b.n)}`,true)}));R.push(l)}
    const ap=M.filter(m=>m.tp==='aporte'&&!R0(m));if(ap.length)R.push(el('p','nota',`${rs(ap[0].v)} de ${dmy(ap[0].n)} ficou de fora. Registre como aporte.`));
    if(!cfg.nome){const l=el('label','','Seu nome no extrato'),c=el('span','cx'),i=el('input');i.autocomplete='name';i.onchange=()=>{salvaCfg({nome:i.value.trim()});mostraLei()};c.append(i);l.append(c,el('small','','Serve para reconhecer transferência sua.'));R.push(l)}
    $('leG').onclick=async()=>{const fm=fechaMes();dLei.close();leNum++;{const B=J.filter(j=>!ehCartao(j.conta)&&j.o.mov.length);mesAb=mesN(Math.max(...(B.length?B:J).map(j=>j.o.ate)))}const Q=LT;if(await guardaMud(N,J.length>1?`${J.length} extratos guardados`:'Extrato guardado',()=>arq?.extratos(Q))){location.hash='meses';for(const t of Q)if(t.ia?.P.length)return confereIa(t.ia);if(fm&&!fechaMes())setTimeout(()=>avisa(`${MES[+fm.m.slice(5)-1][0].toUpperCase()+MES[+fm.m.slice(5)-1].slice(1)} está fechado`),4600)}}}
  $('leG').hidden=!tudo;corpoLei.replaceChildren(...O,...R)};
const R0=m=>R.some(r=>r.aporte>=m.v&&Math.abs(r.n-m.n)<45);
// o aviso de fechada chega um pouco depois, quando a janela já pode estar aberta com outro arquivo
dLei.addEventListener('close',()=>{if(!dLei.open)leNum++});
// extrato que não diz se o valor entrou ou saiu. A pessoa responde para todos e troca um ou outro com um toque
const semLado=U=>{const Q=U.flatMap(j=>j.o.mov.filter(m=>m.u)),sabe=U.every(j=>j.o.disse),w=el('div','ladoC'),s=el('div','seg'),l=el('div','ladoL');w.append(el('p','',sabe?'Toque em um valor para trocar.':Q.length>1?`${Q.length} valores não dizem se saíram ou entraram.`:'Um valor não diz se saiu ou entrou.'));s.setAttribute('role','group');
  s.append(...[['Saíram',-1],['Entraram',1]].map(([t,k])=>{const b=el('button','',t);b.type='button';b.setAttribute('aria-pressed',sabe&&Q.every(m=>Math.sign(m.v)===k));b.onclick=()=>{for(const m of Q)m.v=k*Math.abs(m.v);for(const j of U)j.o.disse=1;mostraLei()};return b}));w.append(s);
  if(sabe){l.append(...Q.slice(0,200).map(m=>{const b=el('button'),v=el('b'),p=()=>{v.className=m.v>0?'volta':'';v.textContent=(m.v>0?'+':'−')+rs2(Math.abs(m.v))};b.type='button';p();b.append(par(m.t||'Sem descrição',dmy(m.n)),v);b.onclick=()=>{m.v=-m.v;const y=l.scrollTop;mostraLei();const n=corpoLei.querySelector('.ladoL');if(n)n.scrollTop=y};return b}));w.append(l)}return w};
// quando nada foi reconhecido, a pessoa diz o que é cada coluna. Fica guardado para os próximos arquivos iguais
const PAPEIS=[['','Ignorar'],['n','Data'],['x','Descrição'],['v','Valor'],['c','Entrou'],['d','Saiu'],['s','Saldo']];
const mapaCol=t=>{const R=t.R.filter(r=>r.filter(c=>LE.texto(c)).length>2),k=Math.max(0,Math.floor(R.length/2)-2),A=R.slice(k,k+3),n=Math.min(9,Math.max(...A.map(r=>r.length))),w=el('div','mapaC'),T=el('table'),h=el('tr'),S=[],b=el('button','bt fio','Ler com estas colunas'),e=el('p','erro','Escolha pelo menos a data e um valor.');e.hidden=true;
  for(let i=0;i<n;i++){const s=el('select'),d=el('th'),v=A.map(r=>r[i]).filter(c=>LE.texto(c));s.append(...PAPEIS.map(([a,b])=>new Option(b,a)));s.setAttribute('aria-label',`O que é a coluna ${i+1}`);s.value=!v.length?'':v.every(c=>LE.data(c)!=null)?'n':v.every(c=>LE.din(c,typeof c!=='number'))?'v':v.every(c=>/[a-z]{3}/i.test(LE.texto(c)))?'x':'';if(s.value&&s.value!=='x'&&S.some(q=>q.value===s.value))s.value=s.value==='v'?'s':'';S.push(s);d.append(s);h.append(d)}
  T.append(h,...A.map(r=>{const l=el('tr');for(let i=0;i<n;i++)l.append(el('td','',LE.texto(r[i])));return l}));b.type='button';b.onclick=()=>{const P=S.map(s=>s.value),L=P.includes('n')&&['v','c','d'].some(p=>P.includes(p))&&LE.comColunas(t.R,P,t.f.name,t.hj);if(!L){e.hidden=false;return}salvaCfg({col:{...cfg.col,[assina(t.R)]:P}});for(const o of L)o.linhas=t.R;t.e=null;t.R=null;poeL(t,L);mostraLei()};
  const q=el('div','rolaC');q.append(T);w.append(q,e,b);return w};
// o que a pessoa escolheu fica. O que veio de um arquivo anterior dá lugar ao novo
const mescla=(novo={},meu={},velho={})=>{const r={...meu};for(const k in velho)if(r[k]===velho[k]&&!(k in novo))delete r[k];for(const k in novo)if(!(k in r)||r[k]===velho[k])r[k]=novo[k];return r};
// pacote com vários meses, as categorias e o nome de cada compra. Soma ao que existe, sem trocar o resto
const juntaPacote=async(o,f)=>{const N=Object.entries(o.extrato||{}).filter(([,d])=>/^\d{4}-\d\d$/.test(d?.mes)&&Array.isArray(d.mov)),M=new Map;if(!N.length)return avisa('Esse arquivo não tem extratos.');for(const[id,d]of N)M.set(id,{...misturaMes(XD.find(x=>x.id===id),d),em:Date.now()});
  {const D=[...M.values()];for(const d of XD)if(!d.mov&&D.some(x=>substitui(x,d)))M.set(d.id,null)}
  const k=[...new Set(N.map(([,d])=>d.mes))].sort();if(o.cat||o.nota)salvaCfg({cat:mescla(o.cat,cfg.cat,o.antes?.cat),nota:mescla(o.nota,cfg.nota,o.antes?.nota)});mesAb=k.at(-1);if(await guardaMud([...M],`${new Set(N.filter(([,d])=>d.mov.length).map(([,d])=>d.mes)).size} meses de gastos prontos`,()=>f&&arq?.pacote(f,N)))location.hash='meses'};

// ---------- para onde o dinheiro foi, mês a mês
const mesesDet=()=>Object.keys(GX).sort(), somaCat=(m,k)=>k?GX[m]?.[k]||0:soma(Object.values(GX[m]||{}));
// a média conta só os meses com extrato completo
const mediaCat=k=>{const F=mesesDet().filter(m=>X.some(x=>x.mes===m&&x.ate===fimMes(m)));return F.length?soma(F.map(m=>Math.max(0,somaCat(m,k))))/F.length:0};
const nomeM=m=>{const n=nomeMes(m).replace(' de ',' ');return n[0].toUpperCase()+n.slice(1)};
let der=null,derViu='',derPara=null;
const destino=()=>{const D=mesesDet(),m=GX[mesAb]?mesAb:null,cx=$('deX'),lido=MV.length>AN.length;cx.hidden=!m;$('sMxm').hidden=D.length<2;$('sDuv').hidden=!MV.length;$('sCon').hidden=!lido;$('sLeva').hidden=lido||!X.length;contas();duvidas();if(D.length>1)gradeMes();if(!m){der=null;return}
  const L=Object.entries(GX[m]).filter(([,v])=>v>=.5).sort((a,b)=>(a[0]==='outros')-(b[0]==='outros')||b[1]-a[1]),T=somaCat(m),t=mesDe(m),F=mesesDet().length>3;
  poe('deM',nomeM(m));gira($('deV'),rs(T));{const A=AN.filter(a=>a.gasto&&mesN(a.n)===m),so=A.length>0&&!MV.some(x=>!x.an&&x.gasto&&mesN(x.n)===m);$('deS').replaceChildren(`de gastos${so?' anotados':''}${t.g>=1&&t.x?` até ${dm(Math.max(t.x.ate,...A.map(a=>a.n)))}`:''}${t.x?`, ${t.n<0?'faltaram':'sobraram'} ${rs(Math.abs(t.n))}`:''}`,...t.ab>=1?[el('br'),`Pix que te mandaram cobriram ${rs(t.ab)}`]:[])}
  if(muda('deL',m,L,oculto,F))$('deL').replaceChildren(...L.map(([k,v],i)=>{const b=el('button'),a=mediaCat(k),n=el('span','nm');b.type='button';b.style.setProperty('--i',i);n.append(el('b','',CATS[k][0]));if(F&&v>a*1.7&&v-a>50)n.append(el('small','','acima do normal'));b.append(ic(CATS[k][1]),n,el('b','vl',rs(v)));b.setAttribute('aria-label',`${CATS[k][0]}, ${rs(v)}`);b.onclick=()=>{treme(10);abreCat(k,m)};
    const on=v=>()=>{if(der&&!derPara){der.on=v;risca()}};b.addEventListener('pointerdown',on(i));for(const e of['pointerup','pointercancel','pointerleave'])b.addEventListener(e,on(null));return b}));
  derrama(L)};
const risca=(k=1)=>{const c=$('deC');if(der&&c.clientWidth)gravaDerrama(c,c.clientWidth,c.clientHeight,der,k)};
// as linhas nascem embaixo da pilha escolhida e terminam ao lado de cada valor
const derrama=L=>{const c=$('deC'),W=c.clientWidth,H=c.clientHeight;if(!W||!plh)return;const q=c.getBoundingClientRect(),B=[...$('deL').children],p=$('mBt').querySelector('[aria-pressed=true]')?.getBoundingClientRect();if(!B.length||B.length!==L.length||!p)return;
  const T=soma(L.map(l=>l[1])),u=NOTAS.find(n=>T/n<=54)||T/54,fim=W-(parseFloat(getComputedStyle(B[0]).paddingInlineEnd)||W*.3)+10;der={xc:p.left-q.left+p.width/2,cw:Math.max(6,p.width-8),yb:46,xr:W-3,larg:Math.min(72,W*.195),on:null,L:B.map((b,i)=>{const r=b.getBoundingClientRect();return{n:Math.max(1,Math.round(L[i][1]/u)),y:r.top-q.top+r.height/2,h:r.height,x:fim}})};
  const k=mesAb+'|'+L.length,novo=derViu!==k;derPara?.();derPara=null;if(!novo)return risca();derViu=k;risca(0);const vai=()=>{derPara=anima(900,r=>{risca(r);if(r===1)derPara=null})};if(c.dataset.viu)return vai();const o=new IntersectionObserver(E=>{if(!E.some(e=>e.isIntersecting))return;o.disconnect();c.dataset.viu=1;vai()},{threshold:.12});o.observe(c)};
{let w=0;new ResizeObserver(()=>{const n=$('deC').clientWidth;if(n&&n!==w){w=n;if(GX[mesAb]){derViu='';destino()}}}).observe($('deC'));cordas($('deX'),$('deC'),()=>{if(der&&!derPara)risca()})}

// ---------- cada linha é uma categoria e cada coluna é um mês
const gradeMes=()=>{const D=mesesDet(),W=($('mxG').clientWidth||innerWidth-40)-(innerWidth<380?192:214),n=Math.max(5,Math.min(D.length,Math.floor(W/11))),M=D.slice(-n),m=M.includes(mesAb)?mesAb:M.at(-1),K=Object.keys(CATS).map(k=>[k,soma(M.map(x=>Math.max(0,somaCat(x,k))))]).filter(([,v])=>v>=1).sort((a,b)=>(a[0]==='outros')-(b[0]==='outros')||b[1]-a[1]),V=K.flatMap(([k])=>M.map(x=>somaCat(x,k))).filter(v=>v>=1).sort((a,b)=>a-b),mx=Math.max(1,V[Math.floor((V.length-1)*.95)]||1),corta=!todasC&&K.length>8;
  poe('mxM',nomeM(m).replace(/^(\w{3})\w* (\d\d)(\d\d)$/,'$1 $3'));$('bMxm').hidden=!corta;poe('bMxm',`Ver as ${K.length} categorias`);if(!muda('mxG',M,m,K,oculto,corta))return;const G=$('mxG');G.style.setProperty('--n',n);
  const L=(corta?K.slice(0,7):K).map(([k])=>{const r=el('div','mxr'),q=el('button','q'),b=el('div','mxb'),v=el('span','mxv'),x=somaCat(m,k);q.type='button';q.append(ic(CATS[k][1]),el('b','',CATS[k][0]));q.onclick=()=>{treme(10);abreCat(k,m)};
    // a raiz da fração deixa ver os valores pequenos ao lado dos grandes
    b.append(...M.map(y=>{const i=el('i',y===m?'on':''),w=Math.max(0,somaCat(y,k));if(w>mx*1.02)i.classList.add('mais');i.style.setProperty('--h',w<.5?0:Math.min(1,Math.max(.08,Math.sqrt(w/mx))));return i}));b.setAttribute('aria-hidden','true');if(x>=.5)v.append(el('b','',rs(x)));v.append(el('small','',`média ${rs(mediaCat(k))}`));r.append(q,b,v);return r});
  const c=el('div','mxc');c.append(...M.map(y=>{const b=el('button',y===m?'on':'');b.type='button';b.setAttribute('aria-label',nomeM(y));b.setAttribute('aria-pressed',y===m);b.append(el('small','',MES[+y.slice(5)-1][0].toUpperCase()));b.onclick=()=>{treme(8);escolheMes(y)};return b}));G.replaceChildren(...L,c);entra('mxG')};
let todasC=false;$('bMxm').onclick=()=>{todasC=true;gradeMes()};
const escolheMes=m=>{mesAb=m;const f=()=>{delete $('mes').dataset.k;meses()};f()};

// ---------- o que há dentro de uma categoria
const dCat=$('dCat');let catAb=null;
const abreCat=(k,m)=>{catAb=[k,m];montaCat();if(!dCat.open){dCat.showModal();$('caT').focus({preventScroll:true})}};
// o IOF de uma compra aparece somado nela
// a parcela e o total, como 3 e 10. Em cartão vale o último 3/10 do texto, menos quando ele é o próprio dia do movimento. Em conta pode ser data, então só vale com a palavra
const PARC=/(?<![\d/,.])(\d{1,2}) ?(?:\/|\bde\b) ?(\d{1,2})(?![\d/,.])/gi;
const parcDe=m=>{if(m.pc!==undefined)return m.pc;let r=null;const fala=/\bparc/.test(limpa(m.t));if(fala||ehCartao(m.c))for(const[,a,b]of m.t.matchAll(PARC)){const k=+a,n=+b;if(k>0&&k<=n&&n>1&&(fala||k!==dom(m.n)||n!==mes(m.n)+1))r=[k,n]}return m.pc=r};
const anotado=m=>[m.b&&nomeNota(m.b),'anotado'].filter(Boolean).join(', ');
const linhaMov=(m,i)=>{const b=el('button'),p=parcDe(m),s=[ondeM(m),dmy(m.n),m.an?anotado(m):new Set(CT.map(c=>bancoDa(c.c))).size>1?nomeBanco(m.c):ehCartao(m.c)?'cartão':'',p?`parcela ${p[0]} de ${p[1]}`:'',i?'com IOF':''].filter(Boolean).join(', ');b.type='button';b.append(par(tituloM(m),s),el('b',m.v>0?'volta':'',(m.v>0?'+':'')+rs2(Math.abs(m.v+(i?.v||0)))));b.onclick=()=>abreEsc([m]);return b};
// uma barra por mês, com o mês escolhido aceso
const barrasM=(onde,D,vale,on,faz)=>{const V=D.map(d=>Math.max(0,vale(d)||0)),mx=Math.max(1,...V);$(onde).style.setProperty('--n',D.length);$(onde).replaceChildren(...D.map((d,j)=>{const b=el('button',d===on?'on':''),i=el('i'),x=V[j];b.type='button';b.setAttribute('aria-label',`${nomeM(d)}, ${rs(x)}`);b.setAttribute('aria-pressed',d===on);i.style.setProperty('--h',x<.5?0:Math.max(.03,x/mx));b.append(i,el('small','',MES[+d.slice(5)-1][0].toUpperCase()));b.onclick=()=>{treme(8);faz(d)};return b}))};
const montaCat=()=>{const[k,m]=catAb,Q=mesesDet(),q0=Math.max(0,Math.min(Q.indexOf(m),Q.length-12)),D=Q.slice(q0,q0+12),L=MV.filter(x=>x.gasto&&x.cat===k&&mesN(x.n)===m).sort((a,b)=>b.n-a.n),v=somaCat(m,k);poe('caT',CATS[k][0]);$('caI').setAttribute('href','#i-'+CATS[k][1]);poe('caV',rs(v));poe('caS',`em ${nomeMes(m).split(' de ')[0]}, média de ${rs(mediaCat(k))} por mês`);
  barrasM('caB',D,d=>somaCat(d,k),m,d=>{catAb=[k,d];mesAb=d;montaCat();escolheMes(d)});
  const J=new Map;for(const x of L)if(x.iof){const y=L.find(y=>!y.iof&&y.v<0&&y.n===x.n&&y.c===x.c&&!J.has(y)&&chaveL(y)===chaveL(x));if(y)J.set(y,x)}
  const I=new Set(J.values());$('caL').replaceChildren(...L.filter(x=>!I.has(x)).map(x=>linhaMov(x,J.get(x))));$('caN').hidden=!!L.length&&k!=='cartao';poe('caN',k==='cartao'?'Abra também o extrato do cartão para ver cada compra.':'Nada neste mês.')};

// ---------- dizer o que é. A resposta vale para todas as compras do mesmo lugar, e o app lembra
const dEsc=$('dEsc');let fila2=[],escI=0,escM=null,escN=0;
const grupoDe=m=>{const k=!m.an&&chaveL(m);return k?MV.filter(x=>!x.an&&(x.gasto||x.tp==='fora')&&x.tp!=='fatura'&&chaveL(x)===k):[m]};
const abreEsc=L=>{fila2=L;escI=0;escN=0;montaEsc();if(!dEsc.open){dEsc.showModal();$('esT').focus({preventScroll:true})}};
const montaEsc=()=>{const m=escM=fila2[escI];if(!m)return dEsc.close();const G=soEsta(m)?[m]:grupoDe(m),v=-soma(G.map(x=>x.v)),q=fila2.length>1,o=ondeM(m);poe('esT',tituloM(m));poe('esP',(o?o+', ':'')+(G.filter(x=>!x.iof).length>1?`${G.filter(x=>!x.iof).length} vezes, ${rs2(v)}`:`${rs2(Math.abs(m.v))} em ${dmy(m.n)}`));$('esQ').hidden=!q;poe('esF',`${escI+1} de ${fila2.length}`);$('esO').value=m.nota||'';bTira.hidden=!m.an;
  $('esG').replaceChildren(...Object.entries(CATS).filter(([k])=>k!=='cartao').map(([k,[n,i]],j)=>{const b=el('button',m.certo&&m.cat===k?'on':'');b.type='button';b.style.setProperty('--i',j);b.append(ic(i),el('span','',n));b.onclick=()=>diz2(k);return b}));$('esG').scrollTop=0};
// o nome que a pessoa dá aparece no lugar do texto do banco
const nomeia=()=>{const m=escM,n=$('esO').value.trim().replace(/\s+/g,' '),A={...cfg.nota};if(!m||n===(m.nota||''))return;const k=soEsta(m)?'#'+m.id:chaveL(m);if(n)A[k]=n;else{for(const q of[k,'#'+m.id,partesDe(m.t)[3]])delete A[q];if(m.da)A['#'+m.id]=''}salvaCfg({nota:A});const x=MV.find(x=>x.id===m.id);if(x){fila2[escI]=escM=x;poe('esT',tituloM(x))}if(dCat.open)montaCat()};
$('esO').onchange=nomeia;$('esN').onsubmit=e=>{e.preventDefault();$('esO').blur()};
const passo=()=>{escI++;if(escI>=fila2.length)return dEsc.close();const f=$('esX');if(!vivo())return montaEsc();f.animate([{transform:'none',opacity:1},{transform:'translateX(-34px)',opacity:0}],{duration:130,easing:'ease-in'}).finished.catch(()=>{}).then(()=>{montaEsc();f.animate([{transform:'translateX(34px)',opacity:0},{transform:'none',opacity:1}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'})})};
const diz2=k=>{nomeia();const m=escM,ch=chaveL(m),so=soEsta(m),antes=cfg.cat,G=grupoDe(m),A={...antes},n=so?1:G.filter(x=>x===m||!A['#'+x.id]).length,nome=CATS[k][0];treme(12);A[so||!ch?'#'+m.id:ch]=k;salvaCfg({cat:A});if(dCat.open)montaCat();
  if(fila2.length>1){escN++;passo();if(!dEsc.open)avisa(escN>1?`${escN} respostas guardadas`:'Guardado');return}
  // a resposta vale para o lugar todo ou só para esta compra, e o outro jeito fica a um toque
  const muda=c=>()=>{salvaCfg({cat:c()});if(dCat.open)montaCat()},b=$('aviso').lastElementChild,outra=ch&&G.length>1;dEsc.close();
  if(outra&&!so){avisa(`${nome}, nas ${n} vezes`,()=>{muda(()=>({...antes,['#'+m.id]:k}))();avisa('Só nesta')});b.textContent='Só esta'}
  else if(outra&&!m.nota){avisa(`${nome}, só nesta`,()=>{muda(()=>{const B={...cfg.cat,[ch]:k};for(const x of G)delete B['#'+x.id];return B})();avisa(`Nas ${G.length} vezes`)});b.textContent=`Nas ${G.length}`}
  else avisa(nome,muda(()=>antes))};
$('bPula').onclick=passo;
// gastos sem categoria e transferências com pouca prova
const semCat=()=>{const V=new Set,L=[];for(const m of MV.filter(m=>m.gasto&&m.cat==='outros'&&!m.certo&&m.v<0).sort((a,b)=>b.n-a.n)){const k=soEsta(m)?m.id:chaveL(m);if(V.has(k))continue;V.add(k);L.push(m)}const t=m=>-soma((soEsta(m)?[m]:grupoDe(m)).map(x=>x.v));return L.sort((a,b)=>t(b)-t(a))};
// a mesma loja, o mesmo valor e o mesmo dia, duas vezes. Quem faz isso com frequência não é perguntado, e o que já voltou também não
const REPETE=new Set(['transporte','saque','tarifas','pessoas','doacoes','cartao','boletos','fora']);
const dobra=m=>m.v<=-20&&m.tp==='gasto'&&m.gasto&&!m.an&&!m.iof&&!REPETE.has(m.cat)&&!(parcDe(m)?.[0]>1)&&!!chaveL(m), mesma=(a,b)=>a.v===b.v&&a.c===b.c&&chaveL(a)===chaveL(b)&&parcDe(a)?.[1]===parcDe(b)?.[1];
let dobV=[],dobK=[];const dobradas=()=>{const h=hoje();if(dobK[0]===MV&&dobK[1]===cfg.dobro&&dobK[2]===h)return dobV;dobK=[MV,cfg.dobro,h];dobV=[];
  // os movimentos estão em ordem de dia, então basta comparar cada compra com as outras do mesmo dia
  const G=new Map,r=cfg.dobro||{};for(let i=0,z=0;i<MV.length;i=z){for(z=i+1;z<MV.length&&MV[z].n===MV[i].n;)z++;if(z-i<2)continue;const D=MV.slice(i,z).filter(dobra);
    for(let a=0;a<D.length;a++){const m=D[a];if(D.slice(0,a).some(x=>mesma(x,m)))continue;const L=D.filter(x=>mesma(x,m)),k=chaveL(m)+'|'+m.c;if(L.length>1)(G.get(k)||G.set(k,[]).get(k)).push({m,n:L.length,k:m.id+'>'+L[1].id})}}
  const voltou=({m,n})=>MV.filter(x=>x.tp==='volta'&&x.c===m.c&&x.n>=m.n&&Math.abs(x.v+m.v)<.006&&chaveL(x)===chaveL(m)).length>n-2;
  for(const D of G.values()){const costuma=D.filter(x=>r[x.k]!==1).length>1;for(const x of D){const a=r[x.k];if(a!==0&&(a||!costuma)&&x.m.n>=h-(a?180:60)&&!voltou(x))dobV.push({...x,a})}}
  dobV.sort((a,b)=>b.m.n-a.m.n);return dobV};
// um cartão de pergunta, com o que é e as respostas
const pergunta=(oque,...B)=>{const c=el('div','duvP'),b=el('div','bts');b.append(...B.map(([t,f],i)=>{const x=el('button',i||B.length<2?'bt fio':'bt',t);x.type='button';x.onclick=()=>{treme(10);f()};return x}));c.append(oque,b);return c};
const duvidas=()=>{const L=semCat(),P=MV.filter(m=>m.par&&m.v<0&&m.sg<3),W=dobradas(),d=$('duL');$('sDuv').hidden=!MV.length||!L.length&&!P.length&&!W.length;if(!muda('duL',L.map(m=>m.id),P.map(m=>m.id),W.map(w=>[w.k,w.a]),oculto))return;const O=[];
  for(const m of P.slice(0,3)){const r=v=>()=>salvaCfg({par:{...cfg.par,[m.id+'>'+m.par.id]:v}});O.push(pergunta(rotaL(m.c,m.par.c,rs(-m.v),`Saiu em ${dm(m.n)} e entrou em ${dm(m.par.n)}`),['É a mesma',r(1)],['Não é',r(0)]))}
  for(const{m,k,a,n}of W.slice(0,Math.max(1,3-O.length))){const r=v=>salvaCfg({dobro:{...cfg.dobro,[k]:v}}),v=rs2(-m.v),t=tituloM(m);
    O.push(a?pergunta(par(`Esperando ${v} de volta`,`${t}, cobrado em dobro em ${dm(m.n)}. Quando o estorno aparecer no extrato, este aviso sai sozinho`),['Já resolvi',()=>r(0)])
      :pergunta(par(`${n} cobranças de ${v} no mesmo dia`,`${t}, em ${dm(m.n)}, ${nomeBanco(m.c)}`),[`Comprei ${n} vezes`,()=>r(0)],[n>2?'Cobrou a mais':'Cobrou em dobro',()=>{r(1);avisa('Peça o estorno à loja ou ao banco')}]))}
  if(L.length){const b=el('button','duvB');b.type='button';b.append(selo('info','pergunta'),par(L.length>1?`${L.length} gastos sem categoria`:'1 gasto sem categoria',L.slice(0,3).map(tituloM).join(', ')),ic('seta','seta'));b.onclick=()=>abreEsc(L);O.push(b)}d.replaceChildren(...O)};

// ---------- as contas e o dinheiro que passa de uma para a outra
const rotaL=(a,b,v,s,ok)=>{const d=el('div','rota'+(ok?' ok':'')),l=el('span','fioR');l.append(el('i'));const t=el('span','nm');t.append(el('b','',v),el('small','',s));d.append(seloB(a),l,seloB(b),t);d.setAttribute('aria-label',`De ${nomeBanco(a)} para ${nomeBanco(b)}, ${v}. ${s}`);return d};
const contas=()=>{const h=hoje(),Ms=[];for(let n=iniMes(mesN(h)),i=0;i<12;i++){Ms.unshift(mesN(n));n=iniMes(mesN(n-1))}
  const T=new Map;for(const m of MV)if(m.tp==='propria'&&(m.v<0||!m.par)){const o=m.par?.c||m.o||'?',a=m.v<0?m.c:o,b=m.v<0?o:m.c;if(bancoDa(a)===bancoDa(b)&&!m.par)continue;const k=a+'>'+b,r=T.get(k)||T.set(k,{a,b,v:0,n:0,ok:0,so:0}).get(k);r.v+=Math.abs(m.v);r.n++;if(m.par)r.ok++;else if(CT.some(c=>c.c!==m.c&&bancoDa(c.c)===bancoDa(o)&&c.cob.has(m.n)&&c.cob.has(m.n+1))){r.so++;r.fal=o}}
  const R=[...T.values()].filter(r=>r.a!=='?'&&r.b!=='?').sort((a,b)=>b.v-a.v),tem=new Set(CT.map(c=>bancoDa(c.c)));
  if(!muda('coL',CT.map(c=>[c.c,c.ini,c.ate,c.cob.size]),Ms,cfg.bancos))return rotas(R,tem);
  $('coL').replaceChildren(...CT.map(c=>{const b=el('button','conta'),u=el('span','cobre');b.type='button';for(const m of Ms){let q=0;const a=iniMes(m),z=Math.min(fimMes(m),h);for(let n=a;n<=z;n++)if(c.cob.has(n))q++;const i=el('i',q>=z-a+1?'t':q?'p':'');u.append(i)}b.append(seloB(c.c),par(nomeBanco(c.c),`até ${dmy(c.ate)}`),ic('seta','seta'),u);b.onclick=()=>abreConta(c.c);return b}));rotas(R,tem)};
const rotas=(R,tem)=>{if(!muda('roL',R,[...tem],oculto))return;$('roT').hidden=!R.length;$('roL').replaceChildren(...R.map(r=>{const f=!tem.has(bancoDa(r.a))?r.a:!tem.has(bancoDa(r.b))?r.b:null,s=`${r.n>1?`${r.n} vezes`:'1 vez'}${r.ok===r.n?', conferido dos dois lados':f?`, falta o extrato ${artigo(f)}`:r.so?`, ${r.n>1?`${r.so} ${r.so>1?'não apareceram':'não apareceu'}`:'não apareceu'} no extrato ${artigo(r.fal)}`:r.ok?`, ${r.ok} conferidas`:''}`;return rotaL(r.a,r.b,rs(r.v),s,r.ok===r.n)}))};
const artigo=c=>{const n=nomeBanco(bancoDa(c));return(/^(Nubank|XP|Caixa|Rico|Clear|Avenue|Binance|Stone|Cora|Warren|Toro|Órama|Genial)$/.test(n)?'da ':'do ')+n};
// parcelas que ainda vão chegar. Cada compra vira uma corrente de parcelas, 1, 2, 3, e só conta se ainda corria na última fatura aberta aqui. Uns bancos repetem o dia da compra em todas e outros põem o dia de cada fatura
const maisMes=(n,k)=>{const[a,m]=iso(n).split('-').map(Number);return Math.min(Date.UTC(a,m-1+k,1)/DIA+dom(n)-1,Date.UTC(a,m+k,0)/DIA)};
const porVir=c=>{const C=CT.find(x=>x.c===c),G=new Map;if(!C)return[];
  for(const m of MV)if(m.c===c&&m.tp==='gasto'&&!m.iof&&m.v<0){const p=parcDe(m);if(!p)continue;const k=chaveL(m)+'|'+p[1];(G.get(k)||G.set(k,[]).get(k)).push({m,k:p[0],n:p[1]})}
  const F=[];for(const L of G.values()){const A=[];for(const x of L.sort((a,b)=>a.m.n-b.m.n||a.k-b.k)){const i=A.findIndex(f=>f.at(-1).k===x.k-1&&Math.abs(f.at(-1).m.v-x.m.v)<=Math.max(.05,-x.m.v*.02));if(i<0)A.push([x]);else A[i].push(x)}F.push(...A)}
  const anda=F.some(f=>f.length>1&&f.at(-1).m.n-f[0].m.n>19),para=F.some(f=>f.length>1&&f.at(-1).m.n===f[0].m.n),passou=Math.max(0,Math.floor((hoje()-C.ate)/30.4375));
  const corre=({m,k})=>(anda||!para)&&C.ate-m.n<=40||(para||!anda)&&Math.abs(C.ate-maisMes(m.n,k-1))<=40;
  return F.map(f=>f.at(-1)).filter(corre).map(({m,k,n})=>({m,n,f:n-k-passou,v:-m.v})).filter(x=>x.f>0).sort((a,b)=>b.f*b.v-a.f*a.v)};
const abreConta=c=>{const C=CT.find(x=>x.c===c),L=MV.filter(m=>m.c===c&&m.tp==='propria').sort((a,b)=>b.n-a.n).slice(0,40);if(!C)return;poe('cnT',nomeBanco(c));poe('cnS',`${dmy(C.ini)} a ${dmy(C.ate)}, ${MV.filter(m=>m.c===c).length} movimentos`);$('cnI').replaceChildren(seloB(c));
  {const F=ehCartao(c)?porVir(c):[];$('cnP').hidden=!F.length;$('cnF').replaceChildren(...F.length?[lin('Ainda vão chegar',rs2(soma(F.map(x=>x.f*x.v))),{s:`${rs2(soma(F.map(x=>x.v)))} na próxima fatura`}),...F.map(x=>lin(tituloM(x.m),rs2(x.f*x.v),{s:`${x.f>1?'faltam':'falta'} ${x.f} de ${x.n}, ${rs2(x.v)} cada`}))]:[])}
  $('cnL').replaceChildren(...L.map(m=>{const a=m.v<0?m:m.par,b=m.v<0?m.par:m;return lin(m.v<0?`Para ${m.par?nomeBanco(m.par.c):m.o?nomeBanco(m.o):'outra conta sua'}`:`De ${m.par?nomeBanco(m.par.c):m.o?nomeBanco(m.o):'outra conta sua'}`,rs2(Math.abs(m.v)),{s:m.par?a.n===b.n?`${dmy(m.n)}, saiu e entrou`:`Saiu em ${dm(a.n)}, entrou em ${dm(b.n)}`:dmy(m.n)})}));$('cnH').hidden=!L.length;
  $('bApCon').onclick=async()=>{dCon.close();await guardaMud(XD.filter(d=>d.mov&&d.conta===c).map(d=>[d.id,null]),`${nomeBanco(c)} apagado`,()=>arq?.tiraConta(c))};dCon.showModal();$('cnT').focus({preventScroll:true})}, dCon=$('dCon');

$('fExt').addEventListener('change',e=>{const F=[...e.target.files];e.target.value='';abreArquivos(F)});
// no computador, soltar um arquivo na página abre como extrato. Sem isto o navegador sairia do app para mostrar o arquivo
for(const t of['dragover','drop'])addEventListener(t,e=>{if(!e.dataTransfer?.types.includes('Files'))return;e.preventDefault();if(t==='drop'&&!document.querySelector('dialog[open]'))abreArquivos(e.dataTransfer.files)});

// ---------- retrospectiva. O ano em números, com as mesmas contas do resto do app
const dRet=$('dRet'), NAOLUGAR=new Set(['pessoas','cartao','boletos','tarifas','saque','fora']), SEMANA=['Domingo','Segunda-feira','Terça-feira','Quarta-feira','Quinta-feira','Sexta-feira','Sábado'];
const mesesAno=y=>Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`);
// do registro mais perto da virada até o mais perto do fim do ano, ou de hoje. Um registro muito longe da virada é de outro ano
const pertoDe=(n,a,z)=>R.reduce((b,r,i)=>r.n>=a&&r.n<=z&&(b<0||Math.abs(r.n-n)<Math.abs(R[b].n-n))?i:b,-1);
const trechoAno=y=>{const a=num(y+'-01-01'),z=num(y+'-12-31'),i0=pertoDe(a-1,a-61,z),i1=pertoDe(Math.min(z,hoje()),a,z+45);return i0>=0&&i1>i0&&R[i1].n-R[i0].n>27?[i0,i1]:null};
const temAno=y=>!!trechoAno(y)||mesesDet().some(m=>m.startsWith(y+'-'));
// em dezembro é o ano que termina. Depois, o que terminou, se houver dados dele
const anoDaVez=()=>{const h=iso(hoje()),y=+h.slice(0,4);return h.slice(5)>='12-01'&&temAno(y)?y:[y-1,y].find(temAno)??null};
// o nome que a pessoa deu ao lugar todo, ou o do lugar
const lugarM=m=>{const[,,k,v]=partesDe(m.t),A=cfg.nota||{};return A[k]||v&&A[v]||m.nome};
const doAno=y=>{const h=hoje(),a=num(y+'-01-01'),z=Math.min(num(y+'-12-31'),h),M=mesesAno(y),t=trechoAno(y),o={y,M};
  if(t){const L=linha(...t),r=resumo(L),k=vezesCdi(L,r.fim),A=R[t[0]],B=R[t[1]];let topo=Math.max(...R.slice(0,t[0]+1).map(r=>r.total));const passou=[];for(const r of R.slice(t[0]+1,t[1]+1)){for(const v of MARCOS)if(v>topo&&v<=r.total)passou.push([v,r.n]);topo=Math.max(topo,r.total)}
    
    // o registro mais perto do fim do mês, ou o último dentro dele
    o.pat={...r,A,B,k,eu:rent(L,k),ip:ipcaDe(A.n,B.n),passou,cego:!!r.gu&&L.conta.dias===L.N,parte:L.conta.dias>L.N*.1,fimDe:m=>{const f=fimMes(m);return R.slice(t[0],t[1]+1).filter(r=>Math.abs(r.n-f)<16||mesN(r.n)===m).sort((a,b)=>Math.abs(a.n-f)-Math.abs(b.n-f))[0]}}}
  const C=M.filter(m=>GX[m]);if(!C.length)return o;
  const cheio=m=>X.some(x=>x.mes===m&&x.ate===fimMes(m)),F=C.filter(cheio),P=F.map(m=>`${y-1}-${m.slice(5)}`).filter(m=>GX[m]&&cheio(m)),S=F.map(mesDe).sort((a,b)=>b.n-a.n),K=new Map;
  for(const m of C)for(const[k,v]of Object.entries(GX[m]))K.set(k,(K.get(k)||0)+v);
  const g=o.gas={T:soma(C.map(m=>somaCat(m))),C,F,media:F.length?soma(F.map(m=>somaCat(m)))/F.length:0,K:[...K].filter(([,v])=>v>=1).sort((a,b)=>(a[0]==='outros')-(b[0]==='outros')||b[1]-a[1]),melhor:S[0],pior:S.at(-1),falta:M.filter(m=>iniMes(m)<=z&&!GX[m])};
  if(P.length>2){const Q=P.map(m=>`${y}-${m.slice(5)}`);g.antes=[soma(Q.map(m=>somaCat(m))),soma(P.map(m=>somaCat(m))),P.length]}
  // lugares, compras e dias. Pix para pessoas, boleto, taxa e saque não são lugar
  const Lu=new Map,W=Array(7).fill(0),dias=new Set;let n=0;for(const m of MV)if(m.gasto&&m.n>=a&&m.n<=z){const p=parcDe(m),nova=m.v<0&&m.tp==='gasto'&&!m.iof&&!(p&&p[0]>1);if(nova&&m.cat!=='tarifas')dias.add(m.n);if(NAOLUGAR.has(m.cat))continue;const q=lugarM(m),k=limpa(q),l=Lu.get(k)||Lu.set(k,{q,v:0,n:0,L:[]}).get(k);l.v-=m.v;if(!nova)continue;l.L.push(m);l.n++;n++;W[(m.n+4)%7]++}
  const LL=[...Lu.values()];g.n=n;g.vezes=LL.slice().sort((a,b)=>b.n-a.n||b.v-a.v)[0];g.mais=LL.slice().sort((a,b)=>b.v-a.v)[0];
  // banco que só lança em dia útil não diz em que dia da semana foi a compra
  const w=Math.max(...W);g.sem=n>49&&W[0]+W[6]>n*.04?[SEMANA[W.indexOf(w)],w]:null;
  // a maior compra não é conta que se repete, como aluguel e escola. Parcelada, vale o preço inteiro
  let mc=null;for(const l of LL)for(const m of l.L){const p=parcDe(m),v=-m.v*(p?p[1]:1);if(mc&&v<=mc.v||!p&&l.L.filter(x=>x.v>=m.v*1.15&&x.v<=m.v*.85&&mesN(x.n)!==mesN(m.n)).length>2)continue;mc={m,v,p}}g.maior=mc;
  let c=0,s=0,mx=0,mf=0,q=0;for(let d=a;d<=z;d++){if(!FL.tem.has(d)){s=0;continue}c++;if(dias.has(d))s=0;else{q++;if(++s>mx){mx=s;mf=d}}}g.livres=c>59?{q,c,mx,mf}:null;return o};
let retAb=null;
const abreRetro=y=>{retAb=y;montaRetro();if(!dRet.open){dRet.showModal();$('rtT').focus({preventScroll:true})}dRet.scrollTop=0};
const montaRetro=()=>{const y=retAb,{pat:p,gas:g,M}=doAno(y),h=iso(hoje()),aqui=+h.slice(0,4)===y&&h.slice(5)<'12-20',B=[],bloco=(t,...L)=>{L=L.filter(Boolean);if(!L.length)return;const d=el('div'),l=el('dl','linhas');l.append(...L);d.append(el('h3','',t),l);B.push(d)},mesE=m=>nomeM(m).split(' ')[0];
  poe('rtT',aqui?`${y} até aqui`:`Retrospectiva de ${y}`);
  const total=p?mais(p.cresceu+p.aporte):g?rs(g.T):'',diz=p?`De ${rs(p.A.total)} em ${dmy(p.A.n)} a ${rs(p.B.total)} em ${dmy(p.B.n)}`:g?`de gastos${g.F.length?`, média de ${rs(g.media)} por mês`:''}`:'';
  poe('rtV',total);poe('rtS',diz);$('rtB').setAttribute('aria-label',p?'Patrimônio no fim de cada mês':'Quanto saiu em cada mês');
  const vale=m=>p?p.fimDe(m)?.total||0:g?somaCat(m):0,barras=on=>barrasM('rtB',M,vale,on,m=>{const de=m===on;barras(de?null:m);const f=p?.fimDe(m);poe('rtS',de?diz:p?f?`${rs(f.total)} em ${dmy(f.n)}`:`Sem registro perto do fim de ${mesE(m).toLowerCase()}`:`${mesE(m)}, ${rs(somaCat(m))} de gastos`);$('rtB').children[M.indexOf(m)].focus({preventScroll:true})});barras(null);
  if(p)bloco('De onde veio',p.aporte&&lin(p.aporte>0?'Veio de fora':'Saiu',mais(p.aporte)),!p.cego&&Math.abs(p.gu)>=1&&lin(p.gu<0?'Você tirou':'Você guardou',mais(p.gu),{s:`Renda menos gastos${p.parte?', parte estimada':''}`}),!p.cego&&lin(p.re<0?'Perdeu':'Rendeu',mais(p.re),{s:p.re>0?`${P1(p.eu)}, ${F0.format(p.k*100)}% do CDI. A inflação foi de ${P1(p.ip)}`:`No CDI seriam ${mais(p.cdi)}`}),...p.passou.slice(-3).map(([v,n])=>lin(`Passou de ${curto(v)}`,dm(n),{s:'Pela primeira vez'})));
  if(g){const f=g.antes&&g.antes[1]>0?g.antes[0]/g.antes[1]-1:null,fim=g.F.length>2&&g.melhor.m!==g.pior.m,sobrou=t=>`${t.n<0?'Faltaram':'Sobraram'} ${rs(Math.abs(t.n))}`;
    bloco('Mês a mês',p&&lin('Saíram',rs(g.T),{s:g.F.length?`Média de ${rs(g.media)} por mês`:''}),f!=null&&lin(Math.abs(f)<.005?`Igual a ${y-1}`:`${f>0?'Mais':'Menos'} que em ${y-1}`,F0.format(Math.abs(f)*100)+'%',{s:`Nos mesmos ${g.antes[2]} meses`}),fim&&lin('Mês mais folgado',mesE(g.melhor.m),{s:sobrou(g.melhor)}),fim&&lin('Mês mais apertado',mesE(g.pior.m),{s:sobrou(g.pior)}));
    bloco('Para onde foi',...g.K.slice(0,5).map(([k,v])=>lin(CATS[k][0],rs(v),{s:`${P0(v/g.T)} do que saiu`})));
    const L=g.livres,mc=g.maior;bloco('Seus lugares e dias',g.vezes?.n>2&&lin(g.vezes.q,`${g.vezes.n} vezes`,{s:'Onde você mais comprou'}),g.mais&&lin(g.mais.q,rs(g.mais.v),{s:'Onde ficou mais dinheiro'}),mc&&lin(tituloM(mc.m),rs(mc.v),{s:`Maior compra, em ${dm(mc.m.n)}${mc.p?`, ${mc.p[1]} vezes`:''}`}),g.sem&&lin(g.sem[0],`${g.sem[1]} compras`,{s:'Dia da semana com mais compras'}),L&&L.q>0&&lin('Dias sem gastar nada',F0.format(L.q),{s:`De ${L.c} com extrato${L.mx>1?`. Recorde de ${L.mx} seguidos, em ${MES[mes(L.mf)]}`:''}`}))}
  $('rtL').replaceChildren(...B);
  const nomes=L=>junta(L.map(m=>MES[+m.slice(5)-1])),n=!g?'Com seus extratos, aparece aqui também para onde o dinheiro foi.':g.falta.length>g.C.length?`Só entram os gastos de ${nomes(g.C)}, que ${g.C.length>1?'têm':'tem'} extrato.`:g.falta.length?`Sem extrato de ${nomes(g.falta)}, então os gastos ${g.falta.length>1?'desses meses':'desse mês'} não entram.`:!p?'Com seus totais registrados, aparece aqui também quanto seu patrimônio cresceu.':'';poe('rtN',n);$('rtN').hidden=!n;
  $('rtA').replaceChildren(...[y-1,y+1].filter(temAno).map(a=>{const b=el('button','bt fio',`Ver ${a}`);b.type='button';b.onclick=()=>{treme(10);abreRetro(a);$('rtT').focus({preventScroll:true})};return b}))};
maisAjustes.push(()=>{const y=anoDaVez();return y!=null&&['Seus dados','meses','Retrospectiva',`${y} em números`,()=>abreRetro(y)]});
ganchos.push(()=>{if(dRet.open)montaRetro();if(dBus.open)busca()});
// na virada do ano ela aparece no Resumo, até ser aberta
maisAvisos.push(()=>{const h=iso(hoje()),y=+h.slice(0,4)-(h.slice(5)<'02-01'?1:0);return(h.slice(5)>='12-20'||h.slice(5)<'02-01')&&cfg.retro!==y&&temAno(y)&&botaoLinha(`Sua retrospectiva de ${y}`,'O ano em números',()=>{abreRetro(y);dRet.addEventListener('close',()=>{salvaCfg({retro:y});avisa('A retrospectiva fica em Ajustes')},{once:true})},'meses')});

// ---------- procurar um movimento pelo nome, valor, dia, mês, banco ou categoria
const dBus=$('dBus'), LADO={fixa:'já conta na sua renda',propria:'entre suas contas',invest:'investimento',rende:'rendimento',renda:'entrou',aporte:'entrou',bolsa:'bolsa',repasse:'repasse',fatura:'fatura'};
const palheiro=m=>m.bu??=[m.t,m.nome||'',m.nota||'',m.cat?CATS[m.cat][0]:'',nomeBanco(m.c),nomeMes(mesN(m.n))].map(limpa).join(' ');
// 25/12 é dia. Número é valor, exato se tiver centavos, ou um número solto no texto, como 99 ou 2026. O resto é pedaço de nome
const termo=p=>{const d=/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2}|\d{4}))?$/.exec(p);if(d){const q=`${d[1].padStart(2,'0')}/${d[2].padStart(2,'0')}`+(d[3]?'/'+d[3].padStart(4,'20'):'');return m=>dmy(m.n).startsWith(q)}
  const v=/^(\d{1,3}(\.\d{3})+|\d+)(,\d{1,2})?$|^\d+\.\d{1,2}$/.test(p)?le(p):null;if(v==null)return m=>palheiro(m).includes(p);
  const exato=/[,.]\d{1,2}$/.test(p),solto=new RegExp(`(?<![\\d.,/])${p.replace(/\./g,'\\.')}(?![\\d/]|[.,]\\d)`);return m=>{const a=Math.abs(m.v);return exato?Math.abs(a-v)<.006:Math.floor(a+.001)===v||solto.test(palheiro(m))}};
const procura=q=>{const T=limpa(q).replace(/r\$/g,' ').split(/\s+/).filter(Boolean).map(termo);return T.length?MV.filter(m=>T.every(t=>t(m))).reverse():[]};
const linhaBusca=m=>{if(m.gasto||m.tp==='fora')return linhaMov(m);const d=el('div');d.append(par(m.nota||nomeDe(m,m.quem),[dmy(m.n),m.an?anotado(m):nomeBanco(m.c),LADO[m.tp]].filter(Boolean).join(', ')),el('b',m.v>0?'volta':'',(m.v>0?'+':'')+rs2(Math.abs(m.v))));return d};
const busca=()=>{const q=$('buQ').value.trim(),L=procura(q),s=-soma(L.filter(m=>m.gasto).map(m=>m.v));$('buL').replaceChildren(...L.slice(0,60).map(linhaBusca));$('buL').hidden=!L.length;poe('buS',!q?'Nome, valor, dia, mês ou categoria. Pode juntar, como mercado outubro.':!L.length?'Nada encontrado.':`${L.length>1?`${F0.format(L.length)} movimentos`:'1 movimento'}${s>=.005?`, ${rs2(s)} de gastos`:''}${L.length>60?'. Aqui estão os 60 mais novos':''}`)};
$('buQ').oninput=busca;$('fBus').onsubmit=e=>{e.preventDefault();$('buQ').blur()};
$('bBus').onclick=()=>{$('buQ').value='';busca();dBus.showModal();$('buQ').focus()};

// ---------- digitar o gasto e mudar a renda
let mesG=null;const dMes=$('dMes');
const abreMes=m=>{mesG=m;const x=X.find(x=>x.mes===m&&x.fonte==='mao');$('gCampo').hidden=!m;$('gRenda').hidden=!!m;poe('mesT',m?`Quanto saiu em ${MES[+m.slice(5)-1]}`:'Minha renda');$('gErro').hidden=true;
  if(m){const f=Math.min(hoje(),fimMes(m));let s=0;for(let n=iniMes(m);n<=f;n++)if(semanaEm(n))s++;poe('gVl',`Saiu até ${dm(f)}`);poe('gS','O extrato do mês substitui este valor quando você abrir.');$('gV').value=x?.fonte==='mao'?escreve(x.sai):''}
  $('gSem').value=escreve(cfg.semana??null);$('gBol').value=escreve(cfg.bolsa?.valor??null);$('gDes').value=cfg.bolsa?.desde||'';$('gNom').value=cfg.nome||'';$('gRep').value=(cfg.repasse||[]).join(', ');dMes.showModal();$(m?'gV':'mesT').focus()};
$('bGasto').onclick=()=>abreMes(mesAberto());$('bRenda').onclick=()=>abreMes(null);
$('fMes').addEventListener('submit',async e=>{e.preventDefault();const er=(t,i)=>{poe('gErro',t);$('gErro').hidden=false;$(i).focus()},v=le($('gV').value),s=le($('gSem').value),b=le($('gBol').value),d=$('gDes').value;
  if(mesG){if(!(v>=0&&v!=null))return er('Digite quanto saiu, por exemplo 950.','gV');dMes.close();
    try{await colX.doc(mesG).set({mes:mesG,fonte:'mao',ate:iso(Math.min(hoje(),fimMes(mesG))),sai:v});avisa(`Gasto de ${MES[+mesG.slice(5)-1]} salvo`)}catch(x){falhou(x)}return}
  if(s!=null&&!(s>=0))return er('O valor por semana não parece um número.','gSem');if(b!=null&&!(b>=0))return er('O valor da bolsa não parece um número.','gBol');if(b&&!d)return er('Escolha desde quando você recebe a bolsa.','gDes');
  const B=cfg.bolsa,a=cfg.semana||0,w=s??0,y=b||0,mS=a>0&&w!==a,mB=B?.valor>0&&y!==B.valor,data=mB&&y>0&&num(d)>num(B.desde),pB=mB&&!data,resto={nome:$('gNom').value.trim(),repasse:$('gRep').value.split(',').map(t=>t.trim()).filter(Boolean)},velho=Object.fromEntries(['semana','antes','bolsa','nome','repasse'].map(k=>[k,cfg[k]??null])),
    guarda=p=>{salvaCfg({...p,...resto});avisa('Renda salva',()=>salvaCfg(velho))},p={semana:w,...novaBolsa(y,y?num(d):hoje(),data)};
  // a data nova da bolsa já diz desde quando. Nos outros casos só a pessoa sabe se o valor mudou ou se estava errado
  dMes.close();if(!mS&&!pB)return guarda(p);const q=quandoBolsa(y);
  menuS([['Mudou agora',`O que já passou continua igual${pB&&y?`. A bolsa nova conta desde ${dmy(q)}`:''}`,()=>guarda({...p,...mS?novaRenda(w,hoje()):{},...pB?novaBolsa(y,q):{}})],['Sempre foi esse valor','Corrige também tudo o que já passou',()=>guarda({...p,...mS?{antes:null}:{},...pB?{bolsa:y?{valor:y,desde:d}:null}:{}})]],'Desde quando?',[mS&&`Era ${rs2(a)} por semana${w?` e agora é ${rs2(w)}`:''}.`,pB&&`A bolsa era ${rs2(B.valor)}${y?` e agora é ${rs2(y)}`:''}.`].filter(Boolean).join(' '),'Cancelar')});

// ---------- CDI, inflação e ajustes
let copomAberto=null;
const abreCdi=n=>{copomAberto=n??null;let d=n==null?hoje():n+1;while(!util(d))d++;poe('cT',n==null?'Atualizar o CDI':`O Copom decidiu em ${dmy(n)}`);poe('cP',n==null?'':'Digite o CDI novo, que fica 0,10 ponto abaixo da Selic. Se nada mudou, só salve.');
  $('cDia').value=iso(d);$('cTaxa').value=F02.format(taxas().filter(t=>t[0]<=d).at(-1)[1]);$('cErro').hidden=true;$('dCdi').showModal()};
$('fCdi').addEventListener('submit',e=>{e.preventDefault();const d=$('cDia').value,t=le($('cTaxa').value);if(!d||d<'2025-01-02'||!(t>0&&t<100)){poe('cErro','Confira a data e a taxa, por exemplo 13,65.');$('cErro').hidden=false;return}
  const v=taxas().filter(x=>x[0]<=num(d)).at(-1),igual=v&&v[1]===t,p={};if(!igual)p.cdi=(cfg.cdi||[]).filter(x=>x[0]!==d).concat([[d,t]]);if(copomAberto!=null)p.cdiVisto=iso(copomAberto);
  $('dCdi').close();salvaCfg(p);avisa(igual?'CDI conferido':'CDI atualizado')});
let mesI=null;
const abreIpca=()=>{mesI=ipcaUlt();poe('iL',`IPCA de ${nomeMes(mesI)}`);$('iV').value='';$('iE').hidden=true;$('dIpca').showModal();$('iV').focus()};
$('fIpca').addEventListener('submit',e=>{e.preventDefault();const v=le($('iV').value);if(v==null||!(Math.abs(v)<5)){poe('iE','Digite a variação do mês, por exemplo 0,36.');$('iE').hidden=false;return}$('dIpca').close();salvaCfg({ipca:(cfg.ipca||[]).filter(x=>x[0]!==mesI).concat([[mesI,v]])});avisa('Inflação atualizada')});
// a cor sai das notas de real. Cada amostra é uma cédula pequena com as linhas da curva da pessoa
const amostras=L=>{const pinta=()=>{for(const b of L.children)b.setAttribute('aria-pressed',b.dataset.nota===notaAtual())};
  L.replaceChildren(...CORES.map(n=>{const b=el('button'),c=el('canvas');b.type='button';b.dataset.nota=n;b.setAttribute('aria-label',`Nota de ${n} reais`);b.append(c,el('span','',n));b.onclick=()=>{treme(10);passa(()=>{poeNota(n);try{localStorage.setItem('pat-nota',n)}catch{}pinta();perVisto=null;mostra()})};return b}));pinta();
  for(const b of L.children){const c=b.firstChild,W=c.clientWidth,H=c.clientHeight,s=getComputedStyle(b),x=quadro(c,W,H),g=x.createLinearGradient(0,0,W,0);['--i1','--i2','--i3'].forEach((k,i)=>g.addColorStop(i/2,s.getPropertyValue(k).trim()));x.strokeStyle=g;
    for(let k=0;k<13;k++){const t=k/12;x.globalAlpha=k?.7*(1-t)+.12:1;x.lineWidth=k?.8:2.2;x.beginPath();for(let q=0;q<=W;q+=2){const e=1/(1+Math.exp(-(q/W-.34)*22)),y=H*(.9-.3*e-.05*q/W)+t*H*.6+Math.sin(q/13-k*.3)*(k?2.4*t+.6:0);q?x.lineTo(q,y):x.moveTo(q,y)}x.stroke()}}
  L.querySelector('[aria-pressed=true]')?.scrollIntoView({inline:'center',block:'nearest'})};
const poeEfeito=v=>{efeito=v;document.documentElement.dataset.ef=v?'1':'0';try{localStorage.setItem('pat-efeitos',v?'1':'0')}catch{}if(!v){luz.varre.clear();for(const c of BASES)if(c.temCopia&&c.isConnected)clareia(c,0,0)}mostra()};
// cada ajuste diz o grupo, o ícone, o título, o detalhe e o que faz
$('bAju').onclick=()=>{const t=taxas().filter(x=>x[0]<=hoje()).at(-1),u=Object.keys(ipcas()).sort().at(-1),D=$('dAju'),I=[['Seus dados','renda','Minha renda',`${rs(cfg.semana||0)} por semana${cfg.bolsa?.valor?`, mais ${rs(cfg.bolsa.valor)} de bolsa`:''}`,()=>abreMes(null)],['Taxas','juros','CDI',`${F2.format(t[1])}% ao ano desde ${dmy(t[0])}${notas.cdi()}`,()=>abreCdi(copomPendente())],['Taxas','preco','Inflação',`IPCA até ${nomeMes(u)}`,abreIpca],['App','conta','Como as contas são feitas','Regras e fontes',()=>$('dMet').showModal()],['App','brilho','Efeitos',efeito?'Ligados':'Desligados',()=>{poeEfeito(!efeito);avisa(efeito?'Efeitos ligados':'Efeitos desligados')}],...maisAjustes.map(f=>f()).filter(Boolean)];
  const faz=f=>()=>{D.close();f()},G=[...new Set(I.map(i=>i[0]))].sort((a,b)=>['Seus dados','Taxas','App','Backup'].indexOf(a)-['Seus dados','Taxas','App','Backup'].indexOf(b));
  $('jL').replaceChildren(...G.map(g=>{const s=el('section'),l=el('div',g==='Backup'?'ladrilhos':'linhas');s.append(el('h3','',g),l);for(const[,ico,a,b,f]of I.filter(i=>i[0]===g)){const x=el('button');x.type='button';x.append(...g==='Backup'?[ic(ico),el('b','',a),el('small','',b)]:[selo('info',ico),par(a,b),ic('seta','seta')]);x.onclick=faz(f);l.append(x)}return s}));D.showModal();amostras($('corL'));$('jT').focus()};

// ---------- esconder os valores com um toque
oculto=!!pega('pat-oculto',0);
const olho=()=>{const b=$('bOlho');b.setAttribute('aria-label',oculto?'Mostrar valores':'Esconder valores');b.querySelector('use').setAttribute('href',oculto?'#i-olhonao':'#i-olho')};olho();
$('bOlho').onclick=()=>{oculto=!oculto;guarda('pat-oculto',oculto?1:0);olho();document.querySelectorAll('[data-k]').forEach(e=>{delete e.dataset.k});if(temR&&temC&&temX)mostra();avisa(oculto?'Valores escondidos':'Valores à mostra')};

// ---------- só na versão fora do Claude. Backup, instalação, taxas do Banco Central e arquivos recebidos
$('pS').closest('.mar').hidden=true;
// a marca desta versão do app. Só vale se o texto que veio for o que está rodando
const AQ=claude.arquivos, VERSAO=fetch('app.js').then(r=>r.text()).then(t=>AQ&&[leB3,LE.abre,LE.comColunas,...Object.values(LE._),emMeses,misturaMes].every(f=>t.includes(String(f)))?AQ.resumo(t):null).catch(()=>null);
// um objeto como texto curto, e a volta
const aperta=async o=>{const b=new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());let s='';for(const x of b)s+=String.fromCharCode(x);return btoa(s)};
const solta=async t=>JSON.parse(await new Response(new Blob([Uint8Array.from(atob(t),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text());
const baixa=f=>{const a=el('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),2e4)};
// o Android recusa compartilhar arquivo .json e aceita .txt. Se o compartilhar falhar por qualquer motivo, o arquivo é baixado
const salvaBackup=async()=>{try{
  const b=await claude.backup({tudo:true}).catch(()=>claude.backup()),falta=b.faltou?` ${b.faltou>1?`${b.faltou} arquivos originais não couberam`:'Um arquivo original não coube'} nele.`:'',t=JSON.stringify(b),nome=`patrimonio-${iso(hoje())}`,f=new File([t],nome+'.txt',{type:'text/plain'});let foi=false;
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f],title:'Backup do patrimônio'});foi=true}catch(e){if(e?.name==='AbortError')return}
  if(!foi)baixa(new File([t],nome+'.json',{type:'application/json'}));
  guarda('pat-salvo',Date.now());mostra();avisa(foi?falta?`Backup enviado.${falta}`:'Backup enviado':'Backup baixado. Procure na pasta Downloads.'+falta)}catch{avisa('Não deu para salvar o backup. Use Copiar backup.')}};
// o mesmo backup como texto, para colar no app em outro aparelho
const copiaBackup=async()=>{try{await navigator.clipboard.writeText('PAT1.'+(await aperta(await claude.backup())).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''));avisa(`Backup copiado. No outro aparelho, toque em Colar.${nArq?' Os arquivos originais só vão no Salvar backup.':''}`)}catch{avisa('Este aparelho não deixou copiar. Use Salvar backup.')}};
const fBack=el('input','oc');fBack.type='file';fBack.id='fBack';fBack.setAttribute('aria-label','Restaurar backup');fBack.accept='.json,application/json,text/plain,application/octet-stream';document.body.append(fBack);
// o backup também pode vir como texto copiado. PAT1 é o mesmo conteúdo comprimido
const leTexto=async t=>{t=String(t||'').trim();if(t.startsWith('{'))return JSON.parse(t);const m=/PAT1\.([\w-]+)/.exec(t.replace(/\s+/g,''));if(!m)throw Error('formato');return solta(m[1].replace(/-/g,'+').replace(/_/g,'/'))};
// o que havia antes fica guardado até a página abrir de novo, para dar para desfazer
const recomeca=async(antes,m)=>{if(antes)try{await claude.guardaDesfaz(antes)}catch{try{sessionStorage.setItem('pat-antes',JSON.stringify(antes))}catch{}}sessionStorage.setItem('pat-volta',m);location.replace(location.pathname)};
const restauraDe=async(o,s)=>recomeca(await claude.restaura(o,s),'Backup restaurado'), PQB={backup:'Esse texto é um backup. Em Ajustes, toque em Colar backup.',pedido:'Essas são as instruções. Cole na conversa com a sua IA e copie a resposta dela.',novo:'Esse backup é de uma versão mais nova do app. Atualize e tente de novo.',espaco:'Não coube neste aparelho. Nada mudou.'};
const restauraTexto=async t=>{const o=await leTexto(t);try{await restauraDe(o)}catch(e){if(e?.message!=='senha')throw e;dCola.close();abreSenha('backup',o)}};
const restauraBackup=async a=>{try{await restauraTexto(await a.text())}catch(e){avisa(PQB[e?.message]||'Esse arquivo não é um backup deste app.')}};
const dCola=el('dialog'),fCola=el('form'),tCola=el('textarea'),eCola=el('p','erro','Esse texto não é um backup. Copie de novo, inteiro.');dCola.id='dCola';fCola.noValidate=true;tCola.id='tCola';tCola.rows=5;tCola.autocomplete='off';tCola.spellcheck=false;tCola.style.cssText='width:100%;border:1.5px solid var(--cinza);border-radius:16px;padding:12px 15px;background:var(--bg);font-size:15px;line-height:1.4;resize:none';eCola.hidden=true;eCola.setAttribute('role','alert');
{const h=el('h2','','Colar backup'),l=el('label','','Texto do backup'),b=el('div','bts'),ok=el('button','bt','Carregar'),no=el('button','bt fio','Cancelar');h.tabIndex=-1;h.id='colT';dCola.setAttribute('aria-labelledby','colT');l.append(tCola);no.type='button';no.onclick=()=>dCola.close();b.append(ok,no);fCola.append(h,el('p','','Toque no campo, segure e escolha Colar.'),l,eCola,b);dCola.append(fCola);document.body.append(dCola)}
let modoCola='backup';const COLA={backup:['Colar backup','Texto do backup','Carregar','Esse texto não é um backup. Copie de novo, inteiro.'],ia:['Colar a resposta da IA','Texto que a IA escreveu','Conferir','Não achei nenhuma mudança nesse texto. Copie de novo a resposta inteira.']}, ehBackup=t=>/^\s*\{|PAT1\./.test(t);
const erroCola=e=>{eCola.textContent=PQB[e?.message]||COLA[modoCola][3];eCola.hidden=false};
// o texto da IA também entra pela janela do backup. O contrário não, porque um backup troca tudo
const usaCola=async t=>{if(modoCola==='ia'||!ehBackup(t)&&temIa(t)){if(ehBackup(t))throw Error('backup');if(!temIa(t))throw Error(ehPedido(t)?'pedido':'');dCola.close();return recebeIa(t)}await restauraTexto(t)};
fCola.onsubmit=async e=>{e.preventDefault();try{await usaCola(tCola.value)}catch(x){erroCola(x)}};
// o campo abre na hora. Se o navegador deixar ler o que foi copiado, o backup entra sem precisar colar
const abreCola=async m=>{modoCola=m;const[h,l,b]=COLA[m];poe('colT',h);tCola.parentNode.firstChild.data=l;fCola.querySelector('.bt').textContent=b;tCola.value='';eCola.hidden=true;dCola.showModal();tCola.focus();let t='';try{t=await navigator.clipboard.readText()}catch{return}if(!dCola.open||tCola.value||(m==='ia'?ehBackup(t)||!/patrim[oô]nio|#ia=/i.test(t)||!temIa(t):!ehBackup(t)))return;tCola.value=t;try{await usaCola(t)}catch(x){erroCola(x)}}, colaBackup=()=>abreCola('backup');
fBack.addEventListener('change',e=>{const a=e.target.files[0];e.target.value='';if(a)restauraBackup(a)});

// instalar na tela inicial
let convite=null;const instalado=()=>matchMedia('(display-mode: standalone)').matches;
const instala=async()=>{const c=convite;convite=null;await c?.prompt();mostra()};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e;mostra()});addEventListener('appinstalled',()=>{convite=null;guarda('pat-inst',1);mostra();avisa('App instalado na tela inicial')});
if(instalado())guarda('pat-inst',1);
// o convite some quando o app já abriu pelo ícone ou quando a pessoa dispensa. Sem o botão do navegador, ensina o caminho do menu
const cInst=el('div','convite'),pInst=el('p'),bInst=el('button','bt','Instalar'),nInst=el('button','lk','Agora não');let esperou=false;cInst.id='cInst';cInst.hidden=true;bInst.type=nInst.type='button';bInst.style.margin='0';
{const b=el('div','bts');b.style.alignItems='center';b.append(bInst,nInst);cInst.append(el('h2','','Deixe o app na tela inicial'),pInst,b);$('cB3').before(cInst)}
bInst.onclick=instala;nInst.onclick=()=>{guarda('pat-inst',1);mostra()};setTimeout(()=>{esperou=true;mostra()},4e3);
ganchos.push(()=>{cInst.hidden=!R.length||instalado()||!!pega('pat-inst',0)||!(convite||esperou);bInst.hidden=!convite;pInst.textContent=convite?'Ele abre com um toque e funciona sem internet.':'No menu de três pontos do Chrome, toque em Adicionar à tela inicial.'});

// primeira abertura
const zero=el('div','bts');zero.style.marginTop='14px';{const l=el('label','bt','Restaurar backup');l.htmlFor='fBack';l.prepend(ic('abrir'));const c=el('button','bt b2','Colar');c.type='button';c.onclick=colaBackup;zero.append(l,c)}$('tSub').after(zero);
ganchos.push(()=>{zero.hidden=R.length>0});

// senha do app
const SN=claude.senha, dSen=el('dialog'), fSen=el('form'), CS={}, ERS=el('p','erro'), tSen=el('h2'), pSen=el('p'), oSen=el('button','bt'), vSen=el('button','lk','Mostrar senha');let modoS='cria', backS=null;
dSen.id='dSen';fSen.noValidate=true;tSen.id='senT';tSen.tabIndex=-1;dSen.setAttribute('aria-labelledby','senT');ERS.setAttribute('role','alert');vSen.type='button';
{const u=el('input'),b=el('div','bts'),no=el('button','bt fio','Cancelar');u.name='username';u.autocomplete='username';u.value='Patrimônio';u.hidden=true;fSen.append(tSen,pSen,u);
  for(const[k,a]of[['atual','current-password'],['nova','new-password'],['repete','new-password']]){const l=el('label'),t=el('span'),c=el('span','cx'),i=el('input');i.type='password';i.id='sen-'+k;i.autocomplete=a;l.htmlFor=i.id;c.append(i);l.append(t,c);CS[k]={l,t,i};fSen.append(l)}
  no.type='button';no.onclick=()=>dSen.close();b.append(oSen,no);fSen.append(vSen,ERS,b);dSen.append(fSen);document.body.append(dSen)}
const MODOS={cria:['Criar senha','Protege o app e os backups. Não há como recuperar, então guarde bem.',['nova','repete'],'Criar senha'],troca:['Trocar senha','Os backups antigos continuam com a senha que tinham.',['atual','nova','repete'],'Trocar'],tira:['Desligar senha','Quem usar este celular vai ver seus números.',['atual'],'Desligar'],backup:['Senha do backup','Use a senha que o app tinha quando este backup foi salvo.',['atual'],'Abrir']};
const mostraS=v=>{for(const k in CS)CS[k].i.type=v?'text':'password';vSen.textContent=v?'Esconder senha':'Mostrar senha'};vSen.onclick=()=>mostraS(CS.nova.i.type==='password');
const abreSenha=(m,o)=>{modoS=m;backS=o;const[t,p,c,b]=MODOS[m];tSen.textContent=t;pSen.textContent=p;oSen.textContent=b;ERS.hidden=true;mostraS(false);for(const k in CS){CS[k].l.hidden=!c.includes(k);CS[k].i.value=''}CS.atual.t.textContent=m==='backup'?'Senha':'Senha atual';CS.nova.t.textContent=m==='cria'?'Senha':'Senha nova';CS.repete.t.textContent='Repita a senha';dSen.showModal();CS[c[0]].i.focus()};
fSen.onsubmit=async e=>{e.preventDefault();const v=k=>CS[k].i.value,er=(t,k)=>{ERS.textContent=t;ERS.hidden=false;CS[k].i.focus()},m=modoS;ERS.hidden=true;
  if((m==='cria'||m==='troca')){if(v('nova').length<8)return er('Use pelo menos 8 caracteres.','nova');if(v('nova')!==v('repete'))return er('As duas senhas estão diferentes.','repete')}
  if(oSen.disabled)return;const t=oSen.textContent;oSen.disabled=true;oSen.textContent='Aguarde';
  try{if(m==='backup'){try{await restauraDe(backS,v('atual'))}catch(x){er(PQB[x?.message]||(x?.message==='formato'?'A senha está certa, mas esse backup está danificado.':'Senha errada.'),'atual')}return}
    if(m!=='cria'&&!await SN.confere(v('atual')))return er('Senha errada.','atual');
    if(m==='tira'){await SN.tira();dSen.close();mostra();return avisa('Senha desligada')}
    await SN.cria(v('nova'));dSen.close();mostra();avisa(m==='cria'?'Senha criada':'Senha trocada');if(m==='cria'&&await SN.podeDigital())menuS([['Usar a digital','Abre o app com um toque no sensor',ligaD]],'Abrir com a digital','A senha continua valendo.','Agora não')
  }catch{er('Não deu para salvar. Nada mudou.',m==='cria'?'nova':'atual')}finally{oSen.disabled=false;oSen.textContent=t}};
const ligaD=async()=>{try{await SN.ligaDigital();avisa('Digital ligada')}catch(e){avisa(e?.message==='semprf'?'Este celular não oferece a digital para sites. Use a senha.':e?.name==='NotAllowedError'?'A digital não foi confirmada.':'Não deu para ligar a digital.')}};
const dMen=el('dialog'), menuS=(L,t,p,f)=>{const d=el('div','folheto'),h=el('h2','',t),l=el('div','linhas'),b=el('div','bts'),x=el('button','bt fio',f||'Fechar');h.id='menT';h.tabIndex=-1;x.type='button';x.onclick=()=>dMen.close();b.append(x);
  l.append(...L.map(([a,s,g])=>{const y=el('button');y.type='button';y.style.gridTemplateColumns='minmax(0,1fr) 20px';y.append(par(a,s),ic('seta','seta'));y.onclick=()=>{dMen.close();g()};return y}));d.append(h);if(p)d.append(el('p','',p));d.append(l,b);dMen.replaceChildren(d);dMen.showModal();h.focus()};
dMen.id='dMen';dMen.setAttribute('aria-labelledby','menT');document.body.append(dMen);
const ajusteS=async()=>{if(!SN.ligada())return abreSenha('cria');const L=[['Trocar senha','Pede a senha atual',()=>abreSenha('troca')]];
  if(SN.digital())L.push(['Não usar mais a digital','Fica só a senha',async()=>{await SN.tiraDigital();avisa('Digital desligada')}]);else if(await SN.podeDigital())L.push(['Usar a digital','Abre o app com um toque no sensor',ligaD]);
  L.push(['Desligar senha','Pede a senha atual',()=>abreSenha('tira')]);menuS(L,'Senha do app','Pede ao abrir e depois de 5 minutos fora.')};
maisAjustes.push(()=>{const t=pega('pat-foco',0);return['Taxas','mercado','Projeções do mercado',`Focus de ${dmy(num(foco().d))}${t?`, conferido em ${dmy(diaDo(t))}`:''}`,()=>{location.hash='juros'}]});
maisAjustes.push(()=>['App','senha','Senha do app',SN.ligada()?'Ligada'+(SN.digital()?', com digital':''):'Desligada',ajusteS]);
addEventListener('pat-falhou',()=>avisa('Este aparelho não deixou guardar. Faça um backup.'));
notas.cdi=()=>{const t=pega('pat-taxas',0);return t?`, conferido em ${dmy(diaDo(t))}`:''};
// convite para proteger, depois que a instalação se resolveu
const cSen=el('div','convite');cSen.id='cSen';cSen.hidden=true;{const b=el('div','bts'),s=el('button','bt','Criar senha'),n=el('button','lk','Agora não');s.type=n.type='button';s.style.margin='0';s.onclick=()=>abreSenha('cria');n.onclick=()=>{guarda('pat-semsenha',1);mostra()};b.append(s,n);cSen.append(el('h2','','Proteja com senha'),el('p','','Com ela, nem quem pegar seu celular desbloqueado vê seus números.'),b);cInst.after(cSen)}
ganchos.push(()=>{cSen.hidden=!R.length||SN.ligada()||!!pega('pat-semsenha',0)||!cInst.hidden||!(esperou||instalado()||pega('pat-inst',0))});

const botaoLinha=(t,s,f,n)=>{const a=linhaLink('info',t,s,'#resumo',n);a.onclick=e=>{e.preventDefault();f()};return a};
maisAvisos.push(()=>{const s=pega('pat-salvo',0),m=pega('pat-mudou',0);return m>s&&Date.now()-s>(claude.firme===false?7:30)*864e5&&botaoLinha('Faça um backup','Seus dados só existem neste aparelho',salvaBackup,'abrir')});
maisAjustes.push(()=>convite&&!instalado()&&['App','instala','Instalar na tela inicial','Abre com um toque e funciona sem internet',instala]);
maisAjustes.push(()=>{const s=pega('pat-salvo',0);return['Backup','salva','Salvar backup',s?`Último em ${dmy(diaDo(s))}`:'Um arquivo com tudo',salvaBackup]});
maisAjustes.push(()=>['Backup','copia','Copiar backup','Como texto, para outro aparelho',copiaBackup]);
maisAjustes.push(()=>['Backup','volta','Restaurar backup','Troca tudo pelo que está no arquivo',()=>fBack.click()]);
maisAjustes.push(()=>['Backup','cola','Colar backup','O mesmo, com o texto copiado',colaBackup]);

// ---------- arquivos originais. O que a pessoa abre fica inteiro neste aparelho. A ficha de cada arquivo traz a leitura de hoje em sai, a marca dela em h, as anteriores em ant e o que a pessoa respondeu em resp
// REC é a receita dos dados, com os arquivos na ordem em que entraram. Fica junto dos dados, então acompanha cópias e backups. h diz qual leitura entrou, fora o que a pessoa apagou, c a conta de cada extrato quando não é a que está na ficha, d o dia da carteira e reg o total registrado com ela
let REC=pega('pat-arqs',[]), nArq=0, nCop=0, PL=null; // PL é a correção que o app oferece
const TETO=2e7, poeRec=L=>{REC=L;return guarda('pat-arqs',L)}, marcaDe=o=>AQ.resumo(JSON.stringify(o)), deExtrato=f=>f.tipo==='extrato'||f.tipo==='pacote', fichas=async()=>new Map((await AQ.lista()).map(f=>[f.id,f]));
const contaG=async()=>{nArq=await AQ?.quantos().catch(()=>0)||0;nCop=await claude.copias?.quantas().catch(()=>0)||0;if(PL)await reve()}, confere=async p=>{const d=await p;folga().then(reve);return d};
const docsDe=(o,c,i)=>emMeses(o,c).map(d=>[c+'.'+d.mes,d,i]);
// as leituras de antes de h. Ficam as 3 últimas e a que está nos dados
const lembra=(a,h)=>{if(!a?.h)return{};const u=REC.find(e=>e.id===a.id)?.h,L=Object.entries({...a.ant,[a.h]:a.sai}).filter(([k])=>k!==h);return Object.fromEntries(L.filter(([k],i)=>k===u||i>=L.length-3))};
// a leitura que entrou nos dados, sem o que a pessoa apagou e com cada extrato na sua conta
const emConta=(L,c)=>L.map(x=>c&&c!==x[1].conta?[c+'.'+x[1].mes,{...x[1],conta:c},x[2]]:x), crua=(f,h)=>f&&(f.h===h?f.sai:f.ant?.[h])||null;
const leitura=(f,e)=>{const s=crua(f,e.h);return s&&deExtrato(f)?s.filter(x=>!e.fora?.includes(x[2])).flatMap(x=>emConta([x],e.c?.[x[2]])):s};
// guardar não pode travar nem derrubar o que a pessoa está fazendo
const comPrazo=p=>Promise.race([p.catch(()=>{}),new Promise(k=>setTimeout(k,4e3))]), desfazArq=(f,x)=>Object.assign(async()=>{try{await f()}catch{}await contaG()},x);
if(AQ)arq={
  // L traz [arquivo, ficha]. A resposta é a função que desfaz, e nela falta diz quantos não couberam
  guarda:async L=>{const V=[],antes=REC;let falta=0,fim=null;const vai=(async()=>{const lido=await VERSAO;
      for(const[f,{reg,...p}]of L)try{if(f.size>TETO)throw 0;const b=await f.arrayBuffer(),id=await AQ.id(b),a=await AQ.pega(id).catch(()=>null),h=await marcaDe(p.sai),d=p.tipo==='posicao'?p.sai.d:null;
        await AQ.guarda({nome:f.name,mod:f.lastModified,em:Date.now(),lido,h,ant:lembra(a,h),...p,dia:p.dia??hoje()},b);V.push([id,a]);if(!poeRec([...REC.filter(x=>x.id!==id&&(!d||x.d!==d)),{id,h,...d?{d}:{},...reg?{reg}:{}}]))throw 0}catch{falta++}
      fim=REC;await contaG()})();
    await comPrazo(vai);return desfazArq(async()=>{await vai;for(const[id,a]of V)await(a?AQ.poe(a):AQ.tira(id));poeRec(REC===fim?antes:REC.filter(x=>!V.some(v=>v[0]===x.id)))},{falta})},
  extratos:async T=>{try{return await confere(arq.guarda(await Promise.all(T.filter(t=>t.L).map(async t=>[t.f,{tipo:'extrato',dia:t.hj,sai:t.L.flatMap((j,i)=>docsDe(j.o,j.conta,i)),resp:t.L.map(({o,auto,conta})=>({conta,auto,ok:o.conf?.ok?1:0,...o.ofx?.conta?{num:o.ofx.conta}:{},...o.disse?{lado:ladoDe(o)}:{}})),...t.pg?{pg:await aperta(t.pg)}:{}}]))))}catch{return desfazArq(async()=>{},{falta:1})}},
  pacote:(f,N)=>confere(arq.guarda([[f,{tipo:'pacote',sai:N.map(([id,d])=>[id,d,d.conta])}]])),
  // quando os dados saem do app, o arquivo continua guardado para poder ser lido de novo. Quem quiser apaga em Ajustes
  tiraPos:async d=>{const antes=REC,L=REC.filter(x=>x.d!==d),n=REC.length-L.length;if(n)poeRec(L);return desfazArq(async()=>{if(n)poeRec(antes)},{n})},
  tiraConta:async c=>{const antes=REC;let n=0;const vai=(async()=>{const F=await fichas(),L=[];for(const e of REC){const f=F.get(e.id),s=f&&deExtrato(f)?leitura(f,e)||[]:[],k=[...new Set(s.filter(x=>x[1].conta===c).map(x=>x[2]))];if(k.length)n++;if(!k.length||s.some(x=>!k.includes(x[2])))L.push(k.length?{...e,fora:[...e.fora||[],...k]}:e)}if(n)poeRec(L)})();
    await comPrazo(vai);return desfazArq(async()=>{await vai;if(n)poeRec(antes)},{n})}};

// ---------- ler de novo. Quando sai uma versão que lê diferente, o app refaz as contas com os arquivos guardados e pergunta antes de mudar qualquer número
const ladoDe=o=>o.mov.filter(m=>m.u).map(m=>[m.n,m.v,m.t]);
// lê como se fosse o dia em que a pessoa abriu e com as respostas que ela deu. Nulo quer dizer que a leitura de agora não serve, e aí vale a antiga. Em outro, só a pessoa pode responder
const relida=async f=>{const F=await arquivoDe(f),hj=f.dia;
  if(!deExtrato(f)){const P=await leB3(await F.arrayBuffer());if(f.tipo==='negociacao')return P.neg?{sai:P.neg}:null;if(!P.itens||f.bate&&P.conferidas!==P.abas)return null;const n=f.auto===f.sai.d?diaDa(P.itens,f.nome,hj)[0]:null,d=n==null?f.sai.d:iso(n);return{sai:{d,itens:P.itens},...n==null?{}:{auto:d}}}
  const pg=f.pg&&await solta(f.pg),L=(await leExt(F,null,pg?async()=>pg.shift():undefined,hj)).L,sai=[],resp=[];if(!L?.some(o=>o.mov.length))return null;if(L.length!==f.resp.length)return{outro:1};
  for(const[i,o]of L.entries()){const r=f.resp[i],Q=[...r.lado||[]];if(r.ok&&!o.conf?.ok)return null;
    if(o.semSinal&&!o.conf?.ok)for(const m of o.mov)if(m.u){let k=Q.findIndex(x=>x[0]===m.n&&x[2]===m.t&&Math.abs(x[1])===Math.abs(m.v));if(k<0)k=Q.findIndex(x=>x[0]===m.n&&x[2]===m.t);if(k<0)return{outro:1};m.v=Math.sign(Q.splice(k,1)[0][1])*Math.abs(m.v)}
    const igual=(!r.auto||!o.banco||r.auto===o.banco)&&!!o.cartao===ehCartao(r.conta),conta=igual?r.conta:(r.auto&&o.banco||bancoDa(r.conta))+(o.cartao?'-cartao':''),U=ladoDe(o);sai.push(...docsDe(o,conta,i));resp.push({conta,auto:r.auto&&(o.banco||r.auto),ok:o.conf?.ok?1:0,...o.ofx?.conta?{num:o.ofx.conta}:{},...r.lado?{lado:U.length?U:r.lado}:{}})}
  return{sai,resp}};
const refaz=(b,L)=>L.reduce((v,d)=>misturaMes(v,d),b), igualM=(a,b)=>{const k=d=>d?JSON.stringify([costura(faixas(d)),d.mov.map(m=>JSON.stringify(m)).sort()]):'';return k(a)===k(b)};
// tudo que está em algum dos arquivos L, contando cada movimento quantas vezes ele aparece no que mais repete
const uniao=L=>({mes:L[0].mes,de:L[0].de,ate:L[0].ate,tr:costura(L.flatMap(faixas)),mov:L.reduce((T,d)=>{const J=T.map(m=>JSON.stringify(m));return T.concat(d.mov.filter(m=>{const j=J.indexOf(JSON.stringify(m));if(j<0)return true;J.splice(j,1);return false}))},[])});
// o que o mês c tem além do que veio em V
const alem=(c,V)=>{const J=V.mov.map(m=>JSON.stringify(m)),mov=c.mov.filter(m=>{const j=J.indexOf(JSON.stringify(m));if(j<0)return true;J.splice(j,1);return false}),D=new Set,anda=(F,f)=>{for(const[a,z]of F)for(let k=a;k<=z;k++)f(k)};
  anda(faixas(c),k=>D.add(k));anda(faixas(V),k=>D.delete(k));for(const m of mov)D.add(m[0]);if(!D.size)return null;const F=costura([...D].map(k=>[k,k])),i=iniMes(c.mes);return{mes:c.mes,conta:c.conta,fonte:c.fonte,de:iso(i+F[0][0]-1),ate:iso(i+F.at(-1)[1]-1),mov,...F.length>1?{tr:F}:{}}};
// itau, itau-2 e itau-3 são a mesma família
const fam=c=>c.replace(/-\d+$/,'');
// de que conta é cada extrato, olhando de uma vez todos os do mesmo banco, porque a prova pode ter chegado depois. U são os montes, com a conta de hoje em c. Os fixos não mudam, e os que vieram sem arquivo, marcados com sem, só trocam de conta com prova
const deQuem=(U,b)=>{const P=U.map(()=>[]),ordem=(a,b)=>a.length-b.length||(a<b?-1:a>b?1:0),peso=(g,c)=>soma(g.M.filter(i=>!c||U[i].c===c).map(i=>U[i].L.length+1)),deHoje=g=>[...new Set(g.M.map(i=>U[i].c).filter(Boolean))].sort(ordem);let G=U.map((u,i)=>({M:[i],fixo:u.fixo?u.c:null,sem:u.sem}));
  U.forEach((u,i)=>{for(let j=0;j<i;j++){const w=U[j],s=u.sem&&w.sem,p=u.a>w.z||w.a>u.z?{b:0,x:0}:prova(s?{...u,ok:u.vao}:u,s?{...w,ok:w.vao}:w),v=u.x&&u.x===w.x&&outroNum(u.num,w.num)?-9:pesa(p)+(u.num&&u.num===w.num?1:0);if(p.b||p.x||v)P[i][j]=P[j][i]={b:p.b,v}}});
  // v é a soma do que um grupo prova do outro
  const entre=(A,B)=>{let v=0,b=0;for(const i of A.M)for(const j of B.M)if(P[i][j]){v+=P[i][j].v;b+=P[i][j].b}return{v,b}}, une=(A,B)=>{A.M.push(...B.M);A.fixo||=B.fixo;A.sem&&=B.sem;G=G.filter(g=>g!==B)};
  // primeiro se juntam os que batem, do par mais forte para o mais fraco
  const Q=[];P.forEach((L,i)=>L.forEach((p,j)=>{if(j<i&&p.v>0)Q.push([p.v,i,j])}));for(const[,i,j]of Q.sort((x,y)=>y[0]-x[0])){const A=G.find(g=>g.M.includes(i)),B=G.find(g=>g.M.includes(j));if(A!==B&&!(A.fixo&&B.fixo&&A.fixo!==B.fixo)&&entre(A,B).v>0)une(A,B)}
  // depois cada grupo vai para uma conta. Quem já tem conta passa na frente, e depois o que já não cabe em mais delas, e ele fica na que mais bate, na de hoje ou na que tem mais nomes iguais. Conta nova, só quando ele contradiz todas
  const nomes=g=>new Set(g.M.flatMap(i=>[...U[i].nomes])), iguais=(A,B)=>{const n=nomes(A);return[...nomes(B)].filter(t=>n.has(t)).length}, C=[], cabe=g=>C.map(h=>({h,...entre(h,g)})).filter(x=>g.fixo?x.h.c===g.fixo:x.v>=0&&(!g.sem||peso(x.h,g.c)>0||x.v>0&&x.b>2));
  for(const g of G)g.c=g.fixo||deHoje(g).sort((x,y)=>peso(g,y)-peso(g,x))[0];
  for(const F=[...G];F.length;){const n=new Map(F.map(g=>[g,C.length-cabe(g).length]));F.sort((x,y)=>!!y.fixo-!!x.fixo||!!y.c-!!x.c||n.get(y)-n.get(x)||peso(y)-peso(x));const g=F.shift(),h=cabe(g).map(x=>({...x,k:iguais(x.h,g)})).sort((x,y)=>y.v-x.v||peso(y.h,g.c)-peso(x.h,g.c)||y.k-x.k||ordem(x.h.c,y.h.c))[0]?.h;
    if(h){une(h,g);continue}let k=1,c=b;while(C.some(h=>h.c===c)||F.some(f=>f.c===c))c=b+'-'+ ++k;if(!g.c||C.some(h=>h.c===g.c))g.c=c;C.push(g)}
  for(const g of C)if(!g.fixo)g.c=deHoje(g).find(c=>ordem(c,g.c)<0&&!C.some(h=>h.c===c))||g.c;
  // só vale mudar se explica melhor os arquivos do que hoje, ou igual com menos contas
  const R=U.map((u,i)=>C.find(g=>g.M.includes(i)).c),vale=q=>{let v=0;for(let i=0;i<U.length;i++)for(let j=0;j<i;j++)if(P[i][j]&&q[i]===q[j])v+=P[i][j].v;return v},hoje=U.map(u=>u.c),m=vale(R)-vale(hoje);
  return hoje.every(Boolean)&&(m<0||!m&&new Set(R).size>=new Set(hoje).size)?hoje:R};
// o que a pessoa respondeu acompanha a compra e o nome quando a leitura nova muda o dia, o valor, o nome ou a conta. x são os meses que mudam e D todos os meses como vão ficar
const segue=(x,D)=>{const I=L=>L.flatMap(d=>d?.mov?idsDe(d).map((k,i)=>({k,c:d.conta,m:d.mes,n:iniMes(d.mes)+d.mov[i][0],v:d.mov[i][1],t:d.mov[i][2]})):[]), nome=o=>partesDe(o.t)[2], dito=q=>!!q&&(cfg.cat?.[q]!=null||cfg.nota?.[q]!=null), usado=o=>{const[,,k,v]=partesDe(o.t);return!dito(k)&&dito(v)?v:k}, usa=JSON.stringify([cfg.cat,cfg.nota,cfg.par,cfg.dobro]);
  const V=I(x.map(([id])=>XD.find(d=>d.id===id))).sort((a,b)=>a.n-b.n),G=I(D),K=new Map(G.map(o=>[o.k,o])),tinha=new Set(V.map(o=>o.k)),tem=new Set(I(x.map(y=>y[1])).map(o=>o.k)),contas=new Set(G.map(o=>o.c)),T=new Map,foi=new Set;
  // entre as que não existiam, ou as que já estavam na outra conta quando a repetida deixa de existir. Vale a de mesmo nome, com a mesma conta, o mesmo valor e o dia mais perto. Longe dali, só se for a única de mesmo nome e valor, como quando o dia e o mês vieram trocados. Com outro nome, só se for a única de mesmo valor por perto
  const vale=o=>Math.abs(o.v), custo=(a,b)=>(a.c===b.c?0:fam(a.c)===fam(b.c)?1e6:2e6)+(a.v===b.v?0:vale(a)===vale(b)?1e3:2e3)+Math.abs(a.n-b.n), perto=(a,b)=>Math.abs(a.n-b.n)<4, unica=L=>L.length===1?L[0]:null;
  const por=f=>{const M=new Map;for(const o of G)M.has(f(o))?M.get(f(o)).push(o):M.set(f(o),[o]);return k=>M.get(k)||[]}, comNome=por(o=>o.t), comValor=por(vale), pode=o=>b=>!foi.has(b.k)&&(tinha.has(b.k)?!contas.has(o.c)&&fam(b.c)===fam(o.c)&&!usa.includes(b.k):tem.has(b.k));
  const acha=o=>{const M=comNome(o.t);if(K.has(o.k))return M.find(b=>!custo(o,b))||null;const L=M.filter(pode(o)).sort((a,b)=>custo(o,a)-custo(o,b));
    return L.find(b=>b.m===o.m||perto(b,o))||unica(L.filter(b=>vale(b)===vale(o)))||(L.length?null:unica(comValor(vale(o)).filter(b=>perto(b,o)&&pode(o)(b))))};
  for(const o of V)if(usa.includes(o.k)&&K.get(o.k)?.t!==o.t){const b=acha(o);if(b){T.set(o.k,b.k);foi.add(b.k)}}
  // o nome que é novo, ou que ficou no lugar de um que sumiu, recebe o que foi dito do nome antigo
  const N=new Map;for(const o of V){const q=usado(o);if(!dito(q))continue;const b=K.get(T.get(o.k)||o.k)||acha(o),z=b&&nome(b);if(z&&z!==q&&b.t!==o.t)N.set(z,q)}
  if(N.size){const antes=new Set(I(XD).map(nome)),depois=new Set(G.flatMap(o=>partesDe(o.t).slice(2)));for(const[z,q]of N)if(antes.has(z)&&depois.has(q))N.delete(z)}
  if(!T.size&&!N.size)return null;const novo=k=>k[0]==='#'&&T.has(k.slice(1))?'#'+T.get(k.slice(1)):k, re=(o,f)=>o&&Object.fromEntries(Object.entries(o).map(([k,v])=>[f(k),v])), poe=o=>{const r=re(o,novo);for(const[z,q]of N)if(o?.[q]!=null&&r[z]==null)r[z]=o[q];return r};
  const dois=k=>k.split('>').map(k=>T.get(k)||k).join('>');return{cat:poe(cfg.cat),nota:poe(cfg.nota),par:re(cfg.par,dois),dobro:re(cfg.dobro,dois)}};
// monta tudo que muda quando a leitura de hoje entra no lugar da que está nos dados. F são as fichas. m marca o que mudou e a pessoa ainda não recusou, s é a leitura que está nos dados e n a de hoje
const remendo=F=>{const P={x:[],r:[],nao:[],diz:[],rec:REC},troca=new Map,marca=f=>f.outro?'outro':f.h,T=REC.filter(e=>F.has(e.id)).map(e=>{const f=F.get(e.id),s=leitura(f,e),m=(!!f.outro||f.h!==e.h)&&f.recusa!==marca(f);return{e,f,s,m,n:m&&s&&!f.outro?leitura(f,{...e,h:f.h,c:null}):null}}),E=T.filter(x=>x.s),da=t=>E.filter(x=>x.f.tipo===t), certa=(x,p)=>troca.set(x.e.id,{...x.e,h:x.f.h,...p});
  P.vistos=T.filter(x=>x.m).map(x=>[x.e.id,marca(x.f)]);for(const x of T)if(x.m&&!x.s)P.nao.push(x.f);
  // extratos. Tirando do mês o que os arquivos puseram, sobra o que veio por outro caminho
  const EX=E.filter(x=>deExtrato(x.f)),junta=(V,[id,d])=>V.has(id)?V.get(id).push(d):V.set(id,[d]),atual=id=>XD.find(d=>d.id===id)||null,velho=new Map,depois=new Map,B=new Map;for(const x of EX)for(const y of x.s)junta(velho,y);
  // o mês pode ter começado vazio, ou já cobrindo os dias que cobre hoje, e isso muda o que acontece nas pontas de cada arquivo. Se nada disso dá o que está guardado, foi a forma de juntar que mudou, e aí sobra só o que não está em nenhum arquivo. Nas contas que a pessoa pediu para deixar como estão, o app não mexe
  const fica=new Set(cfg.fica), outroJeito=new Set;
  const base=id=>{if(!B.has(id)){const c=atual(id),L=velho.get(id),v={...c,mov:[]},b=!L||!c?[c]:[alem(c,refaz(null,L)),{...v,mov:alem(c,refaz(v,L))?.mov||[]}];let r=L?c?b.find(b=>igualM(refaz(b,L),c)):undefined:c;if(r===undefined&&c&&!fica.has(c.conta)){r=alem(c,uniao(L));outroJeito.add(id)}B.set(id,r)}return B.get(id)};
  // de que conta é cada extrato. Cada um entrou na que parecia certa na hora, com o que havia e com a regra daquela versão
  const preso=id=>base(id)===undefined, W=[], poe=(D,c,x)=>{const m=monteDe(x.velha?[]:D),N=[...m.L.map(q=>q.n),...m.ok.flat()];W.push({...m,c,b:fam(c||x.k),a:Math.min(...N),z:Math.max(...N),nomes:new Set(D.flatMap(d=>d.mov.map(q=>limpa(q[2]||'')))),fixo:!!c&&fica.has(c),D,...x})};
  // o arquivo que a pessoa não quis corrigir fica na conta em que está, e a leitura antiga dele não prova nada
  for(const x of EX){const velha=!x.m&&(x.f.h!==x.e.h||!!x.f.outro);x.ok=!velha&&(!x.m||!!x.n)&&!x.s.some(y=>preso(y[0]));if(x.m&&!x.ok)P.nao.push(x.f);const L=x.ok&&x.n||x.s;for(const i of new Set(L.map(y=>y[2]))){const Y=L.filter(y=>y[2]===i),k=Y[0][1].conta,r=x.s.find(y=>y[2]===i)?.[1].conta;poe(Y.map(y=>y[1]),r&&fam(r)===fam(k)?r:x.f.tipo==='extrato'?null:k,{x,i,k,velha,num:velha||x.f.tipo!=='extrato'?null:x.f.resp?.[i]?.num,...x.ok&&x.f.tipo==='extrato'?{}:{fixo:true}})}}
  // o que sobrou num mês e já está nos arquivos de outra conta do mesmo banco pode ter ido parar ali quando o app confundiu as duas. Sai dali se o resto do mês contradiz esses arquivos, ou se não resta nada e o mês tem arquivo próprio ou se divide entre várias contas. Fora isso as duas podem ser a mesma, e quem resolve é a escolha logo abaixo
  const vale1=L=>L.filter(m=>Math.abs(m[1])>=1).length, limpo=[];for(const d of XD){const q=d.mov&&base(d.id);if(!q?.mov.length||fica.has(d.conta))continue;let R=q.mov,Z=R,uma=false;
    for(const c of new Set(W.filter(u=>u.b===fam(d.conta)).map(u=>u.c||u.k))){const D=c===d.conta?[]:W.filter(u=>(u.c||u.k)===c).flatMap(u=>u.D).filter(y=>y.mes===d.mes);if(!D.length)continue;const tira=L=>pares(D.flatMap(y=>y.mov),L,m=>m.slice(0,3).join('|')),{b,x}=prova(monteDe([{...q,ok:null}]),monteDe(D)),[J,,r]=tira(R);if(vale1(J)>2&&10*x>b)R=r;Z=tira(Z)[2];uma||=!vale1(tira(q.mov)[2])}
    if(!vale1(Z)&&(velho.has(d.id)||!uma))R=Z;if(R.length<q.mov.length){B.set(d.id,R.length||velho.has(d.id)?{...q,mov:R}:null);limpo.push(d.id)}}
  // o que veio sem arquivo. Dele não se sabe que dias estão inteiros, então o app supõe que são os que têm movimento antes e depois
  for(const d of XD)if(d.mov){const p=preso(d.id),q=p?d:base(d.id);if(!q?.mov.length)continue;const i=iniMes(d.mes)-1,k=q.mov.map(m=>m[0]);poe([{...q,ok:null}],d.conta,{sem:1,vao:[[i+Math.min(...k)+1,i+Math.max(...k)-1]],...p?{fixo:true}:{}})}
  for(const b of new Set(W.map(u=>u.b))){const U=W.filter(u=>u.b===b),R=deQuem(U,b),vale=!U.some((u,i)=>R[i]!==u.c&&u.D.some(d=>preso(R[i]+'.'+d.mes)));U.forEach((u,i)=>u.n=vale?R[i]:u.c||u.k)}
  const BN=new Map,muda1=W.filter(u=>u.sem&&u.n!==u.c);for(const u of muda1)for(const d of u.D)BN.set(u.c+'.'+d.mes,null);for(const u of muda1)for(const d of u.D){const t=u.n+'.'+d.mes;BN.set(t,{...misturaMes(BN.has(t)?BN.get(t):base(t),{...d,conta:u.n,certo:[99,0],ok:undefined}),id:t})}
  // uma conta que ficou sem nada some inteira
  const vivas=new Set(W.map(u=>u.n));for(const d of XD)if(d.mov&&W.length&&!vivas.has(d.conta)&&!preso(d.id)&&(velho.has(d.id)||BN.has(d.id)))BN.set(d.id,null);
  const baseN=id=>BN.has(id)?BN.get(id):base(id);
  for(const x of EX)x.u=W.filter(u=>u.x===x).flatMap(u=>emConta(u.D.map(d=>[d.conta+'.'+d.mes,d,u.i]),u.n));
  {
    for(const x of EX){for(const y of x.u)junta(depois,y);if(!x.ok)continue;const h=x.m?x.f.h:x.e.h,c={};for(const[,d,i]of x.u)if(d.conta!==crua(x.f,h).find(y=>y[2]===i)[1].conta)c[i]=d.conta;if(x.m||JSON.stringify(c)!==JSON.stringify(x.e.c||{}))troca.set(x.e.id,{...x.e,h,c:Object.keys(c).length?c:undefined})}
    for(const id of new Set([...velho.keys(),...depois.keys(),...BN.keys(),...limpo])){if(preso(id))continue;const c=atual(id),n=refaz(baseN(id),depois.get(id)||[]);if(igualM(n,c))continue;P.x.push([id,n&&{...n,em:Date.now()}]);const q=c?.mov.length||0,z=n?.mov.length||0,[k,m]=[(n||c).conta,(n||c).mes];P.diz.push(()=>[`${nomeBanco(k)}, ${nomeMes(m)}`,z===1?'1 movimento':`${z} movimentos`,z===q?'com valor ou nome diferente':`antes ${q}`])}}
  // as contas que o app mudaria sem que nenhuma leitura tenha mudado. Se a pessoa pedir para deixar como está, ele não mexe mais nelas
  P.contas=W.some(u=>u.c&&u.n!==u.c);P.fica=[...new Set([...W.filter(u=>u.c&&u.n!==u.c).flatMap(u=>[u.c,u.n]),...P.x.filter(([id])=>outroJeito.has(id)).map(([id])=>atual(id).conta)])].filter(c=>XD.some(d=>d.mov&&d.conta===c));P.leu=T.some(x=>x.m&&!P.nao.includes(x.f));
  if(P.x.length){const D=comMud(P.x).filter(d=>d.mov);for(const d of XD)if(!d.mov&&D.some(x=>substitui(x,d)))P.x.push([d.id,null]);
    const r=segue(P.x,D);if(r)P.cfg=r}
  // negociações. a é quantas iguais há hoje, v quantas a leitura antiga dava e z quantas ficam
  const G=da('negociacao');if(G.some(x=>x.m)){const conta=L=>{const h=new Map;for(const t of L)h.set(chaveN(t),(h.get(chaveN(t))||0)+1);return h},une=q=>conta(G.reduce((A,x)=>uneNeg(A,q(x)),[])),A=conta(NEG.filter(t=>t.length>4)),V=une(x=>x.s),N=une(x=>x.n||x.s),tira=new Map,poe=[];
    for(const k of new Set([...V.keys(),...N.keys()])){const a=A.get(k)||0,v=V.get(k)||0,n=N.get(k)||0,z=a===v?n:Math.max(a,n);if(v===n||a<v)continue;if(z<a)tira.set(k,a-z);for(let i=a;i<z;i++)poe.push(k)}
    for(const x of G)if(x.m)certa(x);
    if(tira.size||poe.length){const O=poe.map(k=>{const[d,t,q,p]=k.split('|');return[d,t,+q,+p,1]}),D=new Set(O.map(t=>t[0]+t[1])),q=NEG.length;P.neg=NEG.filter(t=>{if(t.length<5)return!D.has(t[0]+t[1]);const k=chaveN(t),r=tira.get(k)||0;if(r)tira.set(k,r-1);return!r}).concat(O);const z=P.neg.length;P.diz.push(()=>['Compras e vendas',`${z} negociações`,z===q?'com dia, quantidade ou preço diferente':`antes ${q}`])}}
  // carteiras, e o total que foi registrado com elas
  for(const x of da('posicao'))if(x.m){const{e,s,n}=x,L=P.pos||doAparelho,p=L.find(p=>p.d===e.d);if(!p){troca.set(e.id,null);continue}if(JSON.stringify(p.itens)!==JSON.stringify(s.itens)){P.nao.push(x.f);continue}
    const d=n.d===s.d||[...POS,...L].some(q=>q.d===n.d)?p.d:n.d,T=(d,I)=>soma(calcula({d,itens:I}).map(x=>x.v)),a=T(p.d,p.itens),z=T(d,n.itens),r=e.reg&&R.find(r=>r.id===e.reg.id&&Math.abs(r.total-e.reg.total)<.005);let reg=e.reg;
    if(r){const total=cent(r.total+z-a),k=r.n===num(p.d)&&!R.some(q=>q!==r&&q.n===num(d))?num(d):r.n;if(total!==r.total||k!==r.n)P.r.push([r.id,doc({...r,n:k,total})]);reg={...reg,total}}
    certa(x,{d,...reg?{reg}:{}});if(d===p.d&&JSON.stringify(n.itens)===JSON.stringify(p.itens))continue;
    P.pos=[...L.filter(q=>q!==p),{...p,d,itens:n.itens,v:1}].sort((a,b)=>a.d<b.d?-1:1);P.diz.push(()=>[`Carteira de ${dmy(num(d))}`,rs(z),d!==p.d?`antes no dia ${dmy(num(p.d))}`:Math.abs(z-a)>=.5?`antes ${rs(a)}`:'mesmo total, com outros detalhes'])}
  if(troca.size)P.rec=REC.flatMap(e=>{const n=troca.has(e.id)?troca.get(e.id):e;return n?[n]:[]});P.n=troca.size;P.vale=P.x.length+P.r.length>0||!!P.neg||!!P.pos;return P};
const contrario=P=>({x:P.x.map(([id])=>{const d=XD.find(d=>d.id===id);return[id,d?semId(d):null]}),r:P.r.map(([id])=>[id,doc(R.find(r=>r.id===id))]),neg:P.neg&&NEG,pos:P.pos&&doAparelho,cfg:P.cfg&&{cat:cfg.cat,nota:cfg.nota,par:cfg.par,dobro:cfg.dobro},rec:REC});
const poePlano=async P=>{if(P.x.length)await gravaVarios(P.x);if(P.r.length)await gravaVarios(P.r,col);if(P.neg){NEG=P.neg;MED=medios(NEG);if(!guarda('pat-b3-neg',NEG))throw Error('espaco')}if(P.pos){doAparelho=P.pos;if(!guarda('pat-b3',doAparelho))throw Error('espaco')}if(P.cfg)salvaCfg(P.cfg);poeRec(P.rec);await reve()};
// vê se há o que corrigir. O que não muda nenhum número entra sem perguntar
const reve=async()=>{try{const P=remendo(await fichas());if(!P.vale&&P.rec!==REC)poeRec(P.rec);PL=P.vale||P.nao.length?P:null}catch{PL=null}mostra()};
const cRel=el('div','convite'),tRel=el('h2'),pRel=el('p'),lRel=el('div','linhas'),sRel=el('button','bt'),nRel=el('button','lk','Deixar como está');cRel.id='cRel';lRel.id='reL';cRel.hidden=true;cRel.style.justifyItems='stretch';lRel.style.fontSize='15px';sRel.type=nRel.type='button';sRel.style.margin='0';
{const b=el('div','bts');b.style.alignItems='center';b.append(sRel,nRel);cRel.append(tRel,pRel,lRel,b);cReg.before(cRel)}
ganchos.push(()=>{cRel.hidden=!PL;if(!PL||!muda('reL',PL.vale,PL.leu,PL.contas,PL.diz.map(f=>f()),PL.nao.map(f=>f.id),oculto))return;const{vale,diz:D,nao:N}=PL,n=N.length;
  tRel.textContent=vale?'Dá para corrigir seus dados':n>1?`Leia de novo ${n} arquivos`:'Leia de novo um arquivo';pRel.textContent=vale?(PL.leu?'O app melhorou e leu de novo os arquivos que você já enviou.':PL.contas?'O app comparou os extratos que você já enviou e viu que a conta de alguns estava errada.':'O app melhorou e juntou de novo os arquivos que você já enviou.')+' Isto ficaria diferente, sem você enviar nada.':'O app melhorou e hoje entende de outro jeito o que você já enviou, mas não consegue trocar sozinho.';sRel.textContent=vale?'Corrigir':'Ver arquivos';
  const L=vale?D.map(f=>{const[t,v,s]=f();return lin(t,v,{s})}):N.map(f=>lin(dizArq(f),'',{s:f.nome}));lRel.replaceChildren(...L.length>5?[...L.slice(0,4),lin(`E mais ${L.length-4}`,'')]:L,...vale&&n?[lin(n>1?`Mais ${n} arquivos`:'Mais um arquivo','',{s:'para ler de novo em Ajustes, Arquivos guardados'})]:[])});
const recusa=async({vistos,fica})=>{for(const[id,k]of vistos)await AQ.muda(id,{recusa:k}).catch(()=>{});if(fica.length)salvaCfg({fica:[...new Set([...cfg.fica||[],...fica])]});await reve()};
sRel.onclick=async()=>{if(!PL?.vale)return verArquivos();sRel.disabled=true;try{const P=remendo(await fichas());if(!P.vale){await reve();return avisa('Seus dados já estão certos')}
    await claude.copias.agora('antes de corrigir').catch(()=>{});const A=contrario(P),V=P.vistos.filter(([id])=>!P.nao.some(f=>f.id===id));try{await poePlano(P)}catch(x){await poePlano(A).catch(()=>{});return falhou(x)}
    avisa(P.n>1?`${P.n} arquivos corrigidos`:'Dados corrigidos',()=>recusa({vistos:V,fica:P.fica}).then(()=>poePlano(A)).catch(falhou))}catch(x){falhou(x)}finally{sRel.disabled=false}};
nRel.onclick=async()=>{const P=PL;PL=null;mostra();if(P)await recusa(P)};
const folga=()=>new Promise(k=>{const vai=()=>document.hidden?document.addEventListener('visibilitychange',vai,{once:true}):self.requestIdleCallback?requestIdleCallback(()=>k(),{timeout:4e3}):setTimeout(k,300);vai()});
// um arquivo por vez, com o app parado, e só quando a versão ou a receita mudou
const releitura=async()=>{const v=await VERSAO,k=async()=>v+await marcaDe(REC);if(!v||pega('pat-lido','')===await k())return;const parou=pega('pat-lendo',null),F=await fichas();let falta=false;
  for(const{id,h:dado}of REC){const f=F.get(id);if(!f||f.lido===v)continue;await folga();
    // se o app fechou duas vezes no meio do mesmo arquivo, ele fica como está
    const vez=parou?.id===id?parou.n+1:1;let n=null;if(vez<3&&f.tipo!=='pacote'){guarda('pat-lendo',{id,n:vez});try{n=await relida(f)}catch(x){n=x?.message==='rede'?0:null}localStorage.removeItem('pat-lendo')}
    if(n===0){falta=true;continue}
    // se a leitura de agora não serve, vale a que está nos dados
    const h=n?.sai?await marcaDe(n.sai):!n&&f.ant?.[dado]?dado:null;await AQ.muda(id,{lido:v,outro:n?.outro,...h?{...n||{sai:f.ant[dado]},h,ant:lembra(f,h)}:{}},f.em)}
  await reve();if(!falta&&!PL)guarda('pat-lido',await k())};

// ---------- ver, ler de novo, baixar e apagar os originais
const arquivoDe=async f=>new File([await AQ.bytes(f.id)],f.nome,{lastModified:f.mod}), semArq=()=>avisa('Não deu para abrir esse arquivo.');
const dizArq=(f,e=REC.find(e=>e.id===f.id))=>{if(f.tipo==='posicao')return`Posição de ${dmy(num(e?.d||f.sai.d))}`;if(f.tipo==='negociacao'){const D=f.sai.map(t=>t[0]).sort();return`Negociações de ${dmy(num(D[0]))} a ${dmy(num(D.at(-1)))}`}
  const S=e&&leitura(f,e)||f.sai,C=[...new Set(S.map(([,d])=>nomeBanco(d.conta)))],M=[...new Set(S.map(([,d])=>d.mes))].sort();return`${C.join(', ')}, ${nomeMes(M[0])}${M.length>1?` a ${nomeMes(M.at(-1))}`:''}`};
const verArquivo=f=>menuS([['Ler de novo','Como se você enviasse outra vez',async()=>{let a;try{a=await arquivoDe(f)}catch{return semArq()}await abreArquivos([a],f.dia)}],
  ['Baixar','Uma cópia do original',async()=>{try{baixa(await arquivoDe(f))}catch{semArq()}}],
  ['Apagar','Seus números continuam no app',async()=>{try{const b=await AQ.bytes(f.id);await AQ.tira(f.id);await contaG();avisa('Arquivo apagado',()=>AQ.guarda(f,b).then(contaG).catch(falhou))}catch(x){falhou(x)}}]],dizArq(f),`${f.nome}, de ${f.tam<1048576?`${Math.ceil(f.tam/1024)} KB`:`${F01.format(f.tam/1048576)} MB`}. Você abriu em ${dmy(diaDo(f.em))}.`);
const verArquivos=async()=>{let L;try{L=(await AQ.lista()).reverse()}catch{L=[]}if(!L.length)return avisa('Nenhum arquivo guardado.');
  menuS([...L.map(f=>{const e=REC.find(e=>e.id===f.id);return[dizArq(f,e),`${f.nome}, ${!e?'fora dos seus dados':f.outro||f.h!==e.h?'hoje o app lê de outro jeito':`aberto em ${dmy(diaDo(f.em))}`}`,()=>verArquivo(f)]}),
    ...L.length>1?[['Apagar todos','Seus números continuam no app',()=>menuS([[`Apagar os ${L.length} arquivos`,'Não dá para desfazer',async()=>{for(const f of L)await AQ.tira(f.id).catch(()=>{});await contaG();avisa('Arquivos apagados')}]],'Apagar todos os arquivos?','Se o app ler algo errado, você vai precisar enviar de novo.','Cancelar')]]:[]],'Arquivos guardados','São os originais que você abriu. Se o app ler algo errado, dá para ler de novo sem procurar o arquivo. Ficam só neste aparelho e no backup.')};
// ---------- voltar para uma cópia que o app fez sozinho
const quando=e=>`${dmy(diaDo(e))} às ${new Date(e).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}`, plural=(n,a,b)=>`${n} ${n===1?a:b}`;
const verCopias=async()=>{let L;try{L=await claude.copias.lista()}catch{L=[]}if(!L.length)return avisa('Nenhuma cópia guardada.');
  menuS(L.map(({em,n})=>{const d=[plural(n.r,'registro','registros'),n.e&&plural(n.e,'mês de gastos','meses de gastos'),n.p&&plural(n.p,'carteira','carteiras')].filter(Boolean).join(', ');return[quando(em),d,()=>menuS([['Voltar para esta cópia','Troca tudo pelo que havia nessa hora',async()=>{try{await recomeca(await claude.copias.volta(em),'Cópia restaurada')}catch(x){avisa(PQB[x?.message]||'Não deu para abrir essa cópia.')}}]],quando(em),`${d}. O que está no app agora também fica guardado como cópia.`,'Cancelar')]}),'Cópias automáticas','O app guarda uma quando algo muda. Se você perder o aparelho, elas vão junto, então não substituem o backup.')};
maisAjustes.push(()=>nArq>0&&['Backup','gaveta','Arquivos guardados',nArq>1?`Os ${nArq} originais que você abriu`:'O original que você abriu',verArquivos]);
maisAjustes.push(()=>nCop>0&&['Backup','relogio','Cópias automáticas','Para voltar no tempo',verCopias]);
// o que estava estragado e voltou de uma cópia. A pessoa precisa saber, porque pode faltar o que veio depois dela
{const S=claude.socorro||[],c=el('div','convite'),b=el('div','bts'),ok=el('button','bt','Entendi'),t=el('button','lk','Baixar o que não abriu'),em=Math.max(0,...S.map(x=>x.em||0)),falta=S.some(x=>x.em==null);c.id='cSos';ok.type=t.type='button';ok.style.margin='0';b.style.alignItems='center';b.append(ok);if(falta&&claude.copias)b.append(t);
  c.append(el('h2','',em?'Seus dados voltaram de uma cópia':'Uma parte dos seus dados não abriu'),el('p','',em?`O que estava guardado se danificou, e o app voltou para a cópia de ${quando(em)}. Confira se falta algo que você fez depois.${falta?' Uma parte não tinha cópia.':''}`:'Ela se danificou neste aparelho e não havia cópia. Se você tem um backup, restaure.'),b);
  ok.onclick=()=>c.remove();t.onclick=async()=>{try{const E=await claude.copias.estragado();baixa(new File([JSON.stringify(E)],`patrimonio-danificado-${iso(hoje())}.txt`,{type:'text/plain'}))}catch{semArq()}};if(S.length)cRel.before(c)}

// Boletim Focus, que é a pesquisa do Banco Central com o mercado. Pede as medianas mais novas de IPCA e Selic
const buscaFoco=async()=>{const c=new AbortController,t=setTimeout(()=>c.abort(),12e3);try{const q="$top=40&$filter=(Indicador eq 'IPCA' or Indicador eq 'Selic') and baseCalculo eq 0&$orderby=Data desc&$format=json&$select=Indicador,Data,DataReferencia,Mediana",r=await fetch('https://olinda.bcb.gov.br/olinda/servico/Expectativas/versao/v1/odata/ExpectativasMercadoAnuais?'+encodeURI(q),{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(!r.ok)return null;
  const L=(await r.json()).value.filter(x=>/^\d{4}-\d\d-\d\d$/.test(x.Data)&&/^\d{4}$/.test(x.DataReferencia)&&x.Mediana>-5&&x.Mediana<50),d=L.map(x=>x.Data).sort().at(-1),o={d,ipca:{},selic:{}};for(const x of L)if(x.Data===d)o[x.Indicador==='IPCA'?'ipca':'selic'][x.DataReferencia]=Math.round(x.Mediana*100)/100;
  return d&&num(d)<=hoje()&&Object.keys(o.ipca).length>2&&Object.keys(o.selic).length>2?o:null}catch{return null}finally{clearTimeout(t)}};
// CDI e IPCA direto do Banco Central. O app só pergunta a taxa e não envia nenhum dado. Cada uma vale por si, e se faltar alguma ele tenta de novo na próxima vez
let buscando=false;const taxasBC=async()=>{if(buscando||!temC||navigator.onLine===false||Date.now()-pega('pat-taxas',0)<432e5)return;buscando=true;let falta=false;
  const busca=async(s,a)=>{if(a>hoje())return[];const c=new AbortController,t=setTimeout(()=>c.abort(),9e3);try{const r=await fetch(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${s}/dados?formato=json&dataInicial=${encodeURIComponent(dmy(a))}&dataFinal=${encodeURIComponent(dmy(hoje()))}`,{signal:c.signal,credentials:'omit',referrerPolicy:'no-referrer'});if(r.status===404)return[];if(!r.ok)throw Error(r.status);return(await r.json()).map(x=>[num(String(x.data).split('/').reverse().join('-')),+x.valor]).filter(x=>isFinite(x[0])&&isFinite(x[1]))}finally{clearTimeout(t)}}, tenta=(s,a)=>busca(s,a).catch(()=>{falta=true;return[]});
  try{const u=taxas().at(-1),d=await tenta(12,u[0]);let at=u[1];const novas=[];
    for(const[n,v]of d){const t=Math.round(((1+v/100)**252-1)*1e4)/100;if(t>0&&t<60&&Math.abs(t-at)>.011){novas.push([iso(n),t]);at=t}}
    const i=(await tenta(433,num(ipcaUlt()+'-01'))).map(([n,v])=>[iso(n).slice(0,7),v]).filter(([m,v])=>Math.abs(v)<5&&ipcas()[m]==null),a=i.length?(await busca(13522,num(i.at(-1)[0]+'-01')).catch(()=>[])).at(-1):null,fo=await buscaFoco(),p={};
    if(novas.length)p.cdi=(cfg.cdi||[]).filter(x=>!novas.some(y=>y[0]===x[0])).concat(novas);const cp=copomPendente(),fim=d.at(-1)?.[0];if(cp!=null&&fim>cp)p.cdiVisto=iso(fim-1);
    if(i.length){p.ipca=(cfg.ipca||[]).filter(x=>!i.some(y=>y[0]===x[0])).concat(i);if(a&&iso(a[0]).slice(0,7)===i.at(-1)[0]&&Math.abs(a[1])<100)p.ipca12=[i.at(-1)[0],a[1]]}
    if(fo&&fo.d>foco().d)p.foco=fo;if(fo)guarda('pat-foco',Date.now());
    if(!falta)guarda('pat-taxas',Date.now());if(Object.keys(p).length){salvaCfg(p);if(novas.length||i.length)avisa(`${novas.length&&i.length?'CDI e inflação atualizados':novas.length?'CDI atualizado':'Inflação atualizada'} pelo Banco Central`)}
  }catch{}finally{buscando=false}};

// ---------- mudanças que a IA da pessoa escreve. Cada linha é uma mudança, com os campos separados por ponto e vírgula. Nada é adivinhado. O que não der para entender aparece na tela e fica de fora
const QUAL=Object.fromEntries(Object.entries({gasto:'gastos gastei paguei despesa compra comprei saida',entrou:'entrada recebi recebido receita ganhei',total:'patrimonio',corrige:'corrigir correcao',lugar:'loja',renda:'',bolsa:'salario',mes:'',apaga:'apagar remover',extrato:'fatura'}).flatMap(([k,l])=>[[k,k],...l.split(' ').filter(Boolean).map(s=>[s,k])]));
const NOMEC=new Map(Object.entries(CATS).flatMap(([k,[n]])=>[...k==='cartao'||k==='fora'?[]:[[k,k]],[limpa(n),k]]));
const catIa=t=>{const q=limpa(t||'');if(!q||q==='outros')return'';const N=[...NOMEC],L=q.length>3;return NOMEC.get(q)||L&&(N.find(([n])=>n.startsWith(q))||q!=='cartao'&&q!=='gasto'&&q!=='fora'&&N.find(([n])=>n.split(' ').includes(q)))?.[1]||(/invest|aplicac|poupanca/.test(q)?'fora':[...RAMOS,...DOBANCO].find(([,r])=>r.test(q))?.[0]||'')};
// o banco como a pessoa fala. Sem o nome, ainda dá para saber que foi no cartão
const bancoIa=t=>{const q=limpa(t||''),p=q.replace(/\b(cartao|credito|debito|conta|corrente|banco|de|do|da|no|na)\b/g,' ').replace(/\s+/g,' ').trim(),j=p.replace(/ /g,''),B=cfg.bancos||{};if(!q)return'';
  return(bancoEm(q)||p&&(Object.keys(B).find(k=>k===j||limpa(B[k])===p)||BANCOS.find(x=>x[0]===j||limpa(x[1])===p)?.[0])||'')+(/\bcart|\bcredito\b/.test(q)&&!/\bdebito\b/.test(q)?'-cartao':'')};
// o que não aparece na tela, ou inverte a ordem das letras, sai do texto
const SUJO=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
const camposIa=l=>{l=l.replace(/^\s*>\s?/,'').replace(/\*\*|`/g,'').replace(/^\s*(?:[-*•–]|\d{1,3}[.)])\s+/,'');const s=[';','|','\t'].find(s=>l.includes(s));if(!s)return null;if(s==='|')l=l.replace(/^\s*\||\|\s*$/g,'');
  return l.split(s).map(c=>{c=c.replace(SUJO,' ').replace(/\s+/g,' ').trim().replace(/^["'“”‘’«»]+|["'“”‘’«»]+$/g,'').trim();return/^[-–—?]+$|^(n\/?a|null|vazio)$/i.test(c)?'':c.slice(0,80)})};
const diaIa=(t,hj)=>{const k=['hoje','ontem','anteontem'].indexOf(limpa(t||''));return k<0?LE.data(t||'',hj):hj-k}, valorIa=t=>{const v=LE.din(String(t||'').replace(/\b(reais|real|brl)\b/gi,'').trim());return v&&v[0]<1e8?v:null}, realIa=v=>v[0]*(v[1]||1);
const mesIa=(t,hj)=>{const q=limpa(t||''),a=/^(\d{4})[-/](\d{1,2})$/.exec(q),b=/^(\d{1,2})[-/](\d{4})$/.exec(q),c=/^([a-z]{3,9})\.?(?: ?(?:de|\/|-)? ?(\d{4}))?$/.exec(q),h=iso(hj).slice(0,7);let y,m;if(a)[y,m]=[+a[1],+a[2]];else if(b)[y,m]=[+b[2],+b[1]];else if(c){m=MES.findIndex(n=>limpa(n).startsWith(c[1]))+1;y=c[2]?+c[2]:+h.slice(0,4)-(m>+h.slice(5)?1:0)}return m>=1&&m<=12?`${y}-${String(m).padStart(2,'0')}`:null};
const cabIa=l=>l.length<40&&limpa(l.replace(/[^\p{L}]/gu,''))==='patrimonio';
// o link leva as mesmas linhas depois de #ia=, com + no lugar do espaço. Alguns apps codificam duas vezes
const deLink=s=>{let t=s.replace(/\+/g,' ');for(let i=0;i<2&&(!i||/%(0a|20|3b)/i.test(t));i++)try{t=decodeURIComponent(t.replace(/%(?![\da-f]{2})/gi,'%25'))}catch{t=t.replace(/%([\da-f]{2})/gi,(x,h)=>String.fromCharCode(parseInt(h,16)))}return t};
// o texto que a pessoa colou, sempre com a primeira linha que diz o que ele é. Se só veio o link, vale o que está nele
const textoIa=t=>{t=String(t||'').slice(0,3e5);if(t.split(/\r?\n/).some(cabIa))return t;const L=[...t.matchAll(/#ia=([^\s)>\]"']+)/g)].map(m=>deLink(m[1]));return'PATRIMONIO\n'+(L.length?L.join('\n'):t)};
// P são as mudanças, E os extratos lidos de um print e X as linhas que ninguém entendeu
const ehPedido=t=>/(atualizar o|sem categoria no) meu app Patrim/.test(t);
const leIa=(t,hj)=>{if(!/patrim[oô]nio/i.test(t)||ehPedido(t))return null;const T=t.slice(0,3e5).replace(/\r\n?|[\u2028\u2029]/g,'\n').replace(/\u00a0/g,' ').split('\n'),i=T.findIndex(cabIa);if(i<0)return null;const r={P:[],E:[],X:[]};let ex=null;
  for(const l of T.slice(i+1)){if(r.P.length+r.X.length>=400)break;const C=/#ia=/.test(l)?null:camposIa(l);if(!C||C.length<2)continue;const q=QUAL[limpa(C[0]).replace(/[.: ]+$/,'')],[,a='',b='']=C,erro=()=>r.X.push(l.replace(SUJO,' ').trim().slice(0,160));
    if(/^(dia|data|valor|banco|mes|quanto recebo.*|como aparece.*)$/.test(limpa(a))||!C[0]&&C.every(c=>!c))continue; // o modelo copiado sem preencher
    if(!q){const n=diaIa(C[0],hj);if(!ex||n==null){if(C.length>2&&!/^(tipo|dia|data)$/.test(limpa(C[0])))erro();continue}
      let v=valorIa(a),x=b;if(!v&&valorIa(b)){v=valorIa(b);x=a}if(!v){erro();continue}if(!v[0]||ex.mov.length>=3e3)continue;const k=catIa(C[3]);ex.mov.push({n,v:realIa(v),s:v[1],t:x,...k&&k!=='outros'&&k!=='fora'?{k:k==='comer'?'Restaurante':CATS[k][0]}:{}});continue}
    if(q==='extrato'){if(diaIa(b,hj)!=null)C.splice(2,0,'');const c=bancoIa(a),d=ehCartao(c)||/\bcart|\bcred|\bfatura/.test(limpa(C[2]||''))||limpa(C[0])==='fatura',S=[5,6].map(i=>valorIa(C[i]));ex={mov:[],marcos:[],tot:{},cab:'',ia:1,cartao:d,b:bancoDa(c),per:[diaIa(C[3],hj),diaIa(C[4],hj)],l};if(d){const f=S[1]||S[0];if(f)ex.tot.fat=f[0]}else{if(S[0])ex.tot.ini=realIa(S[0]);if(S[1])ex.tot.fim=realIa(S[1])}r.E.push(ex);continue}
    const poe=p=>r.P.push({q,...p});
    if(q==='lugar'){const k=catIa(C[3]);if(!a||!b&&!k){erro();continue}poe({t:a,nome:b,k});continue}
    if(q==='renda'||q==='bolsa'){const v=valorIa(a),n=b?diaIa(b,hj):null;if(!v||v[1]<0||b&&n==null){erro();continue}poe({v:v[0],n});continue}
    if(q==='mes'){const m=mesIa(a,hj),v=valorIa(b);if(!m||!v){erro();continue}poe({m,v:v[0]});continue}
    // o dia e o valor podem vir trocados. Sem o dia, vale hoje, e a pessoa confere na tela
    let n=a?diaIa(a,hj):hj,v=valorIa(b);if((n==null||!v)&&valorIa(a)&&diaIa(b,hj)!=null){n=diaIa(b,hj);v=valorIa(a)}if(n==null||!v||!v[0]&&q!=='total'||v[1]<0&&q==='total'){erro();continue}
    if(q==='gasto'){const k=catIa(C[4]),b=bancoIa(C[5]),s=!k&&!b&&bancoIa(C[4]);poe({n,v:v[0],t:C[3]||'',k,b:b||s||''})}
    else if(q==='entrou')poe({n,v:v[0],t:C[3]||'',b:bancoIa(C[4])});
    else if(q==='total'){const x=C[3]?valorIa(C[3]):null,d=C[4]?diaIa(C[4],hj):null;if(C[3]&&!x||C[4]&&d==null){erro();continue}poe({n,v:v[0],ap:x?realIa(x):null,d})}
    else if(q==='corrige'){const k=catIa(C[4]);if(!C[3]&&!k){erro();continue}poe({n,v:v[0],nome:C[3]||'',k})}
    else poe({n,v:v[0]})}
  for(const o of r.E)if(!o.mov.length)r.X.push(o.l.replace(SUJO,' ').trim().slice(0,160));r.E=r.E.filter(o=>o.mov.length);return r};

// o que cada mudança faria hoje. on diz se ela entra, fixo que a pessoa não pode pôr de volta e r o motivo. f escreve no rascunho, e nada é gravado antes do botão
const planoIa=P=>{const hj=hoje(),h=iso(hj),A=(cfg.anota||[]).map(daNota),usa=new Map,vez=k=>{const n=usa.get(k)||0;usa.set(k,n+1);return n},foi=new Set,emD=(v,n)=>`${rs2(v)} em ${dmy(n)}`;
  const N=new Map(P.filter(p=>p.q==='gasto'||p.q==='entrou').map((p,i)=>[p,daNota([-1-i,iso(p.n),p.q==='gasto'?-p.v:p.v,p.t,p.k||'',p.b])])),C=casa([...A,...N.values()]),card=CT.some(c=>ehCartao(c.c)&&hj-c.ate<120)||[...A,...N.values()].some(m=>ehCartao(m.b));
  let LG=null;const lugares=()=>{if(!LG){const M=new Map;for(const m of MV)if((m.gasto||m.tp==='fora')&&!m.an&&chaveL(m)){const o=M.get(m.t);if(o)o.v++;else M.set(m.t,{k:chaveL(m),cat:m.cat,v:1,n:[m.t,bonito(m.t),m.quem||'',m.nome||'',m.nota||'',nomeDe(m,m.quem)].map(limpa)})}LG=[...M.values()]}return LG};
  const nota=p=>{const m=N.get(p),x=C.get(m)?.[0],g=p.q==='gasto',o={i:g?CATS[m.cat][1]:'renda',t:p.t||(g?CATS[m.cat][0]:'Dinheiro que entrou'),s:[(g?'':'entrou ')+emD(p.v,p.n),g&&p.t?CATS[m.cat][0]:'',p.b&&nomeNota(p.b)].filter(Boolean).join(', '),m:mesN(p.n),feito:g?'Gasto anotado':'Entrada anotada',f:D=>D.anota.push([Math.max(0,...D.anota.map(a=>a[0]))+1,iso(p.n),m.v,p.t,p.k||(m.tp==='fora'?'outros':''),p.b])},fora=(r,a)=>({...o,r,a,fixo:true}),tira=r=>({...o,r,a:true,on:false});
    const ja=vez(p.n+'|'+m.v)<A.filter(a=>a.n===p.n&&a.v===m.v).length;
    if(p.n>hj)return fora('Esse dia ainda não chegou',true);if(m.tp==='fora')return p.k?fora('Não é gasto, então não entra na conta'):tira(`Parece dinheiro que só trocou de lugar. Toque se for ${g?'gasto':'dinheiro novo'}`);if(m.tp==='fixa')return fora('Já conta na sua renda');if(noDigitado(m))return fora(`Já está no total que você digitou em ${MES[mes(p.n)]}`);
    if(x)return fora(`Já está no extrato, como ${tituloM(x)}${Math.abs(x.v-m.v)<.006?'':` de ${rs2(Math.abs(x.v))}`}`);if(passou(m))return fora('O extrato desse dia já está no app e não traz isso',true);
    if(ja)return tira('Já anotado. Toque se for outro');if(g&&m.cat==='cartao'&&card)return tira('As compras do cartão já entram, então a fatura contaria em dobro');if(p.n<hj-370)return tira('Faz mais de um ano. Toque se o dia estiver certo');return{...o,on:true}};
  const faz={gasto:nota,entrou:nota,
    total:p=>{const r=R.find(x=>x.n===p.n),a=R.filter(x=>x.n<p.n).at(-1),z=a||R.find(x=>x.n>p.n),ap=p.ap??r?.aporte??0,d=p.d??(p.ap==null?r?.dia:null)??null,o={i:'resumo',t:`Total de ${rs2(p.v)}`,s:`em ${dmy(p.n)}${p.ap?`, com ${rs2(p.ap)} de dinheiro novo${p.d!=null?` em ${dmy(p.d)}`:''}`:''}`,feito:'Total registrado',f:D=>D.reg.push([r?.id||crypto.randomUUID(),doc({n:p.n,total:p.v,aporte:a?ap:0,dia:a&&ap?d:null,guardado:r?.guardado??null})])},fora=(r,a)=>({...o,r,a,fixo:true});
      if(p.n>hj)return fora('Esse dia ainda não chegou',true);if(iso(p.n)<'2025-01-02')return fora('Só dá para registrar a partir de 02/01/2025',true);if(vez('total'+p.n))return fora('Já tem outro total para esse dia aqui em cima',true);if(p.ap&&a&&d!=null&&(d<a.n||d>p.n))return fora(`O dia do dinheiro novo fica entre ${dmy(a.n)} e ${dmy(p.n)}`,true);
      if(r&&r.total===p.v&&(r.aporte||0)===ap&&(r.dia??null)===d)return fora('Já registrado');if(z&&Math.abs(p.v-ap-z.total)>z.total*.5)return{...o,r:`Bem diferente dos ${rs2(z.total)} de ${dmy(z.n)}. Toque se estiver certo`,a:true,on:false};return{...o,...r?{r:`No lugar de ${rs2(r.total)}`}:{},on:true}},
    corrige:p=>{const m=MV.filter(m=>(m.gasto||m.tp==='fora')&&!foi.has(m.id)&&Math.abs(Math.abs(m.v)-p.v)<.006&&Math.abs(m.n-p.n)<4).sort((a,b)=>Math.abs(a.n-p.n)-Math.abs(b.n-p.n))[0],k=p.k||m?.cat;if(!m)return{i:'pergunta',t:p.nome||CATS[p.k][0],s:emD(p.v,p.n),r:'Não achei essa compra no app',a:true,fixo:true};foi.add(m.id);
      const o={i:CATS[k][1],t:p.nome&&p.nome!==tituloM(m)?`${tituloM(m)} vira ${p.nome}`:tituloM(m),s:`${emD(Math.abs(m.v),m.n)}, ${CATS[k][0]}`,m:mesN(m.n),feito:'Compra corrigida',f:D=>{if(p.nome)D.nota['#'+m.id]=p.nome;if(p.k)D.cat['#'+m.id]=p.k}};return(!p.nome||p.nome===tituloM(m))&&(!p.k||m.cat===p.k&&m.certo===2)?{...o,r:'Já está assim',fixo:true}:{...o,on:true}},
    lugar:p=>{const q=limpa(p.t),T=lugares();let L=T.filter(o=>o.n.includes(q));if(!L.length&&q.length>3)L=T.filter(o=>o.n.some(n=>n.includes(q)));const K=[...new Set(L.map(o=>o.k))],n=soma(T.filter(o=>K.includes(o.k)).map(o=>o.v)),k=p.k||L[0]?.cat;
      if(!L.length)return{i:'pergunta',t:p.t,s:[p.nome,p.k&&CATS[p.k][0]].filter(Boolean).join(', '),r:'Não achei esse lugar nos seus extratos',a:true,fixo:true};return{i:CATS[k][1],t:p.nome&&limpa(p.nome)!==q?`${p.t} vira ${p.nome}`:p.t,s:`${n} ${n>1?'compras':'compra'}, ${CATS[k][0]}`,feito:'Lugar corrigido',f:D=>{for(const c of K){if(p.nome)D.nota[c]=p.nome;if(p.k)D.cat[c]=p.k}},on:true}},
    renda:p=>{const v=cfg.semana||0,o={i:'renda',t:`Renda de ${rs2(p.v)} por semana`,s:v?`a partir de ${dmy(p.n??hj)}, antes ${rs2(v)}`:'',feito:'Renda salva',f:D=>{Object.assign(D,novaRenda(p.v,p.n??hj))}};return v===p.v?{...o,r:'Já é esse valor',fixo:true}:vez('renda')?{...o,r:'Já tem outra renda aqui em cima',a:true,fixo:true}:{...o,on:true}},
    bolsa:p=>{const v=cfg.bolsa?.valor||0,d=p.n??quandoBolsa(p.v),o={i:'renda',t:p.v?`Bolsa de ${rs2(p.v)} por mês`:'Sem bolsa',s:`a partir de ${dmy(d)}${v?`, antes ${rs2(v)}`:''}`,feito:'Bolsa salva',f:D=>{Object.assign(D,novaBolsa(p.v,d))}};return v===p.v&&(!v||p.n==null||num(cfg.bolsa.desde)<=d)?{...o,r:'Já é esse valor',fixo:true}:vez('bolsa')?{...o,r:'Já tem outra bolsa aqui em cima',a:true,fixo:true}:{...o,on:true}},
    mes:p=>{const x=X.find(x=>x.mes===p.m),o={i:'meses',t:`Saíram ${rs2(p.v)} em ${nomeMes(p.m)}`,s:x?.fonte==='mao'?`no lugar de ${rs2(x.sai)}`:'o total do mês, sem extrato',m:p.m,feito:`Gasto de ${MES[+p.m.slice(5)-1]} salvo`,f:D=>D.mes.push([p.m,{mes:p.m,fonte:'mao',ate:iso(Math.min(hj,fimMes(p.m))),sai:p.v}])},fora=(r,a)=>({...o,r,a,fixo:true});return p.m>h.slice(0,7)?fora('Esse mês ainda não chegou',true):x&&x.fonte!=='mao'?fora('Esse mês já tem extrato, e vale o que está nele'):x&&x.sai===p.v?fora('Já é esse valor'):vez('mes'+p.m)?fora('Já tem outro total desse mês aqui em cima',true):{...o,on:true}},
    apaga:p=>{const a=A.find(a=>a.n===p.n&&Math.abs(Math.abs(a.v)-p.v)<.006&&!foi.has(a.id));if(!a)return{i:'pergunta',t:`Apagar ${emD(p.v,p.n)}`,r:'Não achei isso no que você anotou',a:true,fixo:true};foi.add(a.id);return{i:a.cat?CATS[a.cat][1]:'renda',t:`Apagar ${a.nota||a.t||'anotação'}`,s:emD(p.v,p.n),m:mesN(a.n),feito:'Anotação apagada',f:D=>{D.anota=D.anota.filter(x=>x[0]!==a.an);delete D.cat['#'+a.id];delete D.nota['#'+a.id]},on:true}}};
  return P.map(p=>({s:'',on:false,...faz[p.q](p)}))};
const nomeNota=b=>bancoDa(b)?nomeBanco(b):'cartão';

// grava tudo de uma vez e desfaz só o que mudou, sem mexer no que a pessoa fez depois
const guardaIa=async L=>{const C0=cfg,D={anota:[...cfg.anota||[]],cat:{...cfg.cat},nota:{...cfg.nota},reg:[],mes:[]};for(const x of L)x.f(D);const{reg,mes:meses,...p}=D,antes=(N,b)=>N.map(([id])=>{const d=b.find(d=>d.id===id);return[id,d?b===R?doc(d):semId(d):null]}),r0=antes(reg,R),m0=antes(meses,XD);
  for(const k of['anota','cat','nota'])if(JSON.stringify(p[k])===JSON.stringify(k==='anota'?C0.anota||[]:{...C0[k]}))delete p[k];
  try{if(reg.length)await gravaVarios(reg,col);if(meses.length)await gravaVarios(meses)}catch(x){try{if(reg.length)await gravaVarios(r0,col)}catch{}return falhou(x)}if(Object.keys(p).length)salvaCfg(p);
  const volta=async()=>{const q={};for(const k in p)if(k==='anota'){const de=new Set((C0.anota||[]).map(a=>a[0])),ate=new Set(p.anota.map(a=>a[0]));q.anota=[...(cfg.anota||[]).filter(a=>de.has(a[0])||!ate.has(a[0])),...(C0.anota||[]).filter(a=>!ate.has(a[0]))].sort((a,b)=>a[0]-b[0])}
      else if(k==='cat'||k==='nota'){const a=C0[k]||{},o={...cfg[k]};for(const s of new Set([...Object.keys(a),...Object.keys(p[k])]))if(a[s]!==p[k][s])if(a[s]===undefined)delete o[s];else o[s]=a[s];q[k]=o}else q[k]=C0[k]??null;
    try{if(r0.length)await gravaVarios(r0,col);if(m0.length)await gravaVarios(m0);if(Object.keys(q).length)salvaCfg(q)}catch(x){falhou(x)}};
  const M=L.map(x=>x.m).filter(Boolean).sort();if(M.length){mesAb=M.at(-1);location.hash='meses'}else if(reg.length)location.hash='resumo';avisa(L.length>1?`${L.length} mudanças guardadas`:L[0].feito,volta)};
const linhaIa=x=>{const d=el(x.fixo?'div':'button','leL');if(!x.fixo){d.type='button';d.style.width='100%';d.setAttribute('aria-pressed',x.on);d.onclick=()=>{treme(10);x.on=!x.on;const n=linhaIa(x);d.replaceWith(n);n.focus({preventScroll:true});$('leG').hidden=!corpoLei.querySelector('[aria-pressed=true]')}}d.append(selo('info',x.i),par(x.t,x.s),selo(x.on?'bom':'info',x.on?'bom':'fora'));if(x.r)d.append(el('span','leS'+(x.a&&!x.on?' ale':''),x.r));return d};
const naoIa=l=>{const d=el('div','leL');d.append(selo('ale'),par('Não entendi esta linha',l));return d};
const confereIa=r=>{const L=planoIa(r.P),b=$('leG'),X=r.X.slice(0,30);LT=[];leNum++;poe('leT',L.some(x=>!x.fixo)?'Confira antes de guardar':'Nada novo para guardar');b.hidden=!L.some(x=>x.on);b.onclick=()=>{const S=L.filter(x=>x.on);dLei.close();if(S.length)guardaIa(S)};
  corpoLei.replaceChildren(...L.length>1&&L.some(x=>!x.fixo)?[el('p','nota','Toque em uma linha para tirar ou pôr de volta.')]:[],...L.map(linhaIa),...X.map(naoIa));if(!dLei.open)dLei.showModal();$('leT').focus({preventScroll:true})};
// as linhas que a IA copiou do print, para comparar
const lidosIa=A=>{const Q=A.flatMap(j=>j.o.mov),w=el('div','ladoC'),l=el('div','ladoL');l.append(...Q.slice(0,200).map(m=>{const d=el('div');d.append(par(m.t||'Sem descrição',dmy(m.n)),el('b',m.v>0?'volta':'',(m.v>0?'+':'−')+rs2(Math.abs(m.v))));return d}));w.append(l);return w};
// as mudanças vão direto para a conferência. O extrato lido de um print entra pelo mesmo caminho de um arquivo, então também fica guardado e pode ser lido de novo
const recebeIa=t=>{t=textoIa(t);const r=leIa(t,hoje());return r.E.length?abreArquivos([new File([t],'Lido pela IA.txt',{type:'text/plain'})]):confereIa(r)};
const temIa=t=>{const r=leIa(textoIa(t),hoje());return!!r&&(r.P.length>0||r.E.length>0)};
const pegaLink=()=>{const h=location.hash;if(!h.startsWith('#ia='))return;history.replaceState(null,'',location.pathname+location.search);if(self!==top)return;const t=deLink(h.slice(4));if(!temIa(t))return avisa('Esse link não traz nenhuma mudança que eu entenda.');
  // no iPhone o ícone da tela inicial guarda os dados separado do navegador, então o link abre um app vazio
  if(R.length||XD.length||cfg.anota?.length||cfg.semana)return recebeIa(t);
  menuS([['Copiar para colar no app','Abra o Patrimônio pelo ícone. Em Ajustes, toque em Atualizar pela IA',()=>copiaTx(textoIa(t),'Copiado. Agora abra o app pelo ícone')],['Usar aqui mesmo','Começa do zero neste navegador',()=>recebeIa(t)]],'Seus dados não estão neste navegador','O link abriu em um lugar que não tem o seu app.')};
addEventListener('hashchange',()=>{if(partiu)pegaLink()});
const copiaTx=async(t,m)=>{try{await navigator.clipboard.writeText(t);avisa(m)}catch{avisa('Este aparelho não deixou copiar.')}};

// ---------- o que a pessoa cola na IA dela. Não leva nenhum dado do app
const CATSIA=()=>Object.entries(CATS).filter(([k])=>k!=='outros').map(([,[n]])=>n).join(', '), siteIa=()=>location.origin+location.pathname.replace(/index\.html$/,'');
const instrIa=()=>`Você vai me ajudar a atualizar o meu app Patrimônio. Quando eu contar um gasto, pedir uma mudança ou mandar um print do banco, responda com as mudanças no formato abaixo.

REGRAS
1. Escreva só o que eu pedi agora. Não repita mudanças que você já mandou.
2. Não invente nada. Se faltar o valor, ou se você não conseguir ler algum número, me pergunte antes.
3. Cada linha é uma mudança, com os campos separados por ponto e vírgula. Deixe vazio o campo que eu não disser.
4. Dia como 2026-12-28. Se você não tiver certeza da data de hoje, escreva hoje ou ontem. Valor como 1234,56.
5. Pagar a fatura do cartão, investir, resgatar e passar dinheiro entre as minhas contas não são gasto.
6. Em compra parcelada, use o valor da parcela. Nota fiscal ou comprovante é um gasto só, com o total pago.
7. As categorias são ${CATSIA()}. Na dúvida, deixe vazia.

MUDANÇAS
gasto; dia; valor; onde foi; categoria; banco
entrou; dia; valor; de quem veio; banco
total; dia; todo o meu patrimônio; dinheiro novo que coloquei; dia em que coloquei
corrige; dia; valor; nome certo; categoria
lugar; como aparece no app; nome certo; categoria
renda; quanto recebo por semana; desde que dia
bolsa; quanto recebo por mês; desde que dia
mes; 2026-11; tudo que saiu no mês
apaga; dia; valor

corrige muda uma compra que já está no app. lugar muda todas as compras daquele lugar. apaga só tira um gasto que você anotou. Se foi no cartão, escreva cartão depois do nome do banco.

PRINT COM VÁRIOS LANÇAMENTOS DO BANCO
Copie todos, um por linha, com o texto igual ao do banco. O valor é negativo quando saiu e positivo quando entrou. No cartão, compra é negativa. Só escreva os saldos se eles aparecerem.
extrato; banco; conta ou cartão; primeiro dia; último dia; saldo antes; saldo depois
2026-12-28; -50,00; texto do banco; categoria

RESPOSTA
Mande um bloco de código que começa com a linha PATRIMONIO, como este.
\`\`\`
PATRIMONIO
gasto; 2026-12-28; 52,30; Padaria Central; Comer fora; Nubank cartão
gasto; ontem; 30,00; Farmácia; Saúde e beleza;
\`\`\`
Se não for extrato e tiver até 8 linhas, mande também o link pronto para eu tocar. Ele leva as mesmas linhas, com + no lugar de cada espaço, %0A entre as linhas e nenhum parêntese.
[Abrir no Patrimônio](${siteIa()}#ia=gasto;2026-12-28;52,30;Padaria+Central;Comer+fora;Nubank+cartão%0Agasto;ontem;30,00;Farmácia;Saúde+e+beleza)`;
// só os nomes dos lugares, sem dia nem valor
const lugaresIa=()=>[...new Set(semCat().filter(m=>!soEsta(m)&&chaveL(m)).map(tituloM))].slice(0,80);
const pedeLugar=L=>`Estes lugares estão sem categoria no meu app Patrimônio. Para cada um que você reconhecer, escreva uma linha assim.
lugar; como aparece; nome certo; categoria

Copie o nome igual ao da lista. Deixe de fora os que você não reconhecer, sem inventar. As categorias são ${CATSIA()}. Responda com um bloco de código que começa com a linha PATRIMONIO.

${L.join('\n')}`;
const tiraAnota=i=>{const a=cfg.anota.find(x=>x[0]===i),q='#a'+i,V=['cat','nota'].map(k=>[k,cfg[k]?.[q]]).filter(x=>x[1]!=null),sem=k=>{const o={...cfg[k]};delete o[q];return o};if(!a)return;salvaCfg({anota:cfg.anota.filter(x=>x[0]!==i),...Object.fromEntries(V.map(([k])=>[k,sem(k)]))});
  avisa('Anotação apagada',()=>salvaCfg({anota:[...cfg.anota||[],a].sort((x,y)=>x[0]-y[0]),...Object.fromEntries(V.map(([k,v])=>[k,{...cfg[k],[q]:v}]))}))};
const bTira=el('button','bt txt','Apagar');bTira.type='button';bTira.id='bTira';bTira.hidden=true;dEsc.querySelector('.bts').append(bTira);bTira.onclick=()=>{const m=escM;dEsc.close();tiraAnota(m.an)};
const verIa=()=>{const N=(cfg.anota||[]).map(daNota),V=[...N].sort((a,b)=>b.n-a.n||b.an-a.an),C=casa(N),vale=new Set(AN.map(a=>a.id)),diz=m=>m.tp==='fora'?'não é gasto':m.tp==='fixa'?'já conta na sua renda':vale.has(m.id)?'conta até chegar o extrato':C.has(m)?'já está no extrato':noDigitado(m)?'já está no total digitado':'o extrato do dia não trouxe';
  menuS(V.slice(0,80).map(m=>[m.nota||m.t||(m.cat?CATS[m.cat][0]:'Dinheiro que entrou'),`${m.v>0?'+':''}${rs2(Math.abs(m.v))} em ${dmy(m.n)}, ${diz(m)}`,()=>m.gasto||m.tp==='fora'?abreEsc([MV.find(x=>x.id===m.id)||m]):menuS([['Apagar','Dá para desfazer',()=>tiraAnota(m.an)]],m.t||'Dinheiro que entrou',`${rs2(m.v)} em ${dmy(m.n)}`)]),'O que você anotou','Toque para mudar ou apagar.')};
const menuIa=()=>{const L=lugaresIa(),n=cfg.anota?.length||0;menuS([['Colar a resposta da IA','Você confere tudo antes de guardar',()=>abreCola('ia')],['Copiar as instruções','Cole uma vez em uma conversa com a sua IA',()=>copiaTx(instrIa(),'Instruções copiadas. Cole em uma conversa com a sua IA')],
  ...L.length?[[L.length>1?`Copiar ${L.length} lugares sem categoria`:'Copiar 1 lugar sem categoria','Só os nomes, para a IA dizer o que são',()=>copiaTx(pedeLugar(L),'Copiado. Cole em uma conversa com a sua IA')]]:[],...n?[['Ver o que você anotou',n>1?`${n} anotações`:'1 anotação',verIa]]:[]],'Atualizar pela IA','Conte um gasto ou mande um print para o Claude, o ChatGPT ou o Gemini. A resposta entra aqui.')};
maisAjustes.push(()=>['Seus dados','brilho','Atualizar pela IA','Conte um gasto ou mande um print',menuIa]);

// arquivos que chegam pelo botão compartilhar do Android
let partiu=false;ganchos.push(()=>{if(partiu||!temR||!temC||!temX)return;partiu=true;setTimeout(async()=>{
  const q=new URLSearchParams(location.search);if(location.search)history.replaceState(null,'',location.pathname+location.hash);
  const m=sessionStorage.getItem('pat-volta');if(m){let a=null;try{a=await claude.pegaDesfaz()||JSON.parse(sessionStorage.getItem('pat-antes'))}catch{}for(const k of['pat-volta','pat-antes'])sessionStorage.removeItem(k);avisa(m,a?()=>{claude.desfaz(a);location.reload()}:null)}
  if(q.get('acao')==='registrar')abre();
  {const F=await claude.recebidos();if(F.length)await abreArquivos(F)}
  pegaLink();
  taxasBC();contaG();
  // com o app aberto e parado, lê de novo o que uma versão nova leria diferente e depois arruma a gaveta
  setTimeout(()=>{if(claude.firme===false)mostra();const l=claude.sozinho(releitura).catch(()=>{});setTimeout(()=>l.then(()=>claude.faxina()).then(contaG).catch(()=>{}),57e3)},3e3)},60)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&partiu)taxasBC()});
if('serviceWorker'in navigator){const tinha=!!navigator.serviceWorker.controller;navigator.serviceWorker.register('sw.js').catch(()=>{});let ja=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(tinha&&!ja){ja=true;avisa('O app tem uma versão nova',()=>location.reload());$('aviso').lastElementChild.textContent='Atualizar'}})}

// ---------- partida
const inicio=async d=>{
  const demora=setTimeout(()=>{if(!temR){poe('tRot','Seus registros estão demorando');poe('tSub','')}},10000);
  const fora=()=>{clearTimeout(demora);poe('tRot','Abra pelo claude.ai para ver seus registros');poe('tSub','Os dados ficam guardados na sua conta, e só você tem acesso.');semDados('Abra pelo claude.ai para ver seus dados')};
  if(!window.claude?.use)return fora();
  const[a,b]=await Promise.all([claude.use('db'),claude.use('user')]),id=await b?.id();
  if(!a||!id)return fora();
  db=a;col=db.collection(`data/users/${id}/lists/registros`);colX=db.collection(`data/users/${id}/lists/extrato`);colB=db.collection(`data/users/${id}/lists/b3`);cfgRef=db.doc(`data/users/${id}/ajustes`);
  const caiu=()=>{clearTimeout(demora);if(!temR){poe('tRot','Não deu para carregar');poe('tSub','Feche e abra a página de novo em alguns minutos.');semDados('Não deu para carregar','Feche e abra a página de novo em alguns minutos.')}else avisa('A conexão caiu. O que está na tela pode estar desatualizado.')};
  let voltou=false;const volta=()=>{if(voltou||!temR||!temC||!temX)return;voltou=true;if(d?.v){abre(R.find(r=>r.id===d.id)||null);repoe(d.v)}else if(d?.g){abreMes(d.g.m);for(const k in d.g.v)$(k).value=d.g.v[k]}};
  col.onSnapshot(s=>{if(s.docs.length||!s.metadata.fromCache){clearTimeout(demora);temR=true}
    R=s.docs.map(x=>{const v=x.data();return{id:x.id,n:/^\d{4}-\d\d-\d\d$/.test(v.data)?num(v.data):NaN,total:+v.total,aporte:+v.aporte||0,dia:v.dia?num(v.dia):null,guardado:v.guardado==null?null:+v.guardado}}).filter(r=>isFinite(r.n)&&isFinite(r.total)).sort((a,b)=>a.n-b.n);mostra();volta()},caiu);
  colX.onSnapshot(s=>{if(s.docs.length||!s.metadata.fromCache)temX=true;
    XD=s.docs.map(x=>({...x.data(),id:x.id})).filter(x=>/^\d{4}-\d\d$/.test(x.mes)&&/^\d{4}-\d\d-\d\d$/.test(x.ate));mostra();volta()},caiu);
  colB.onSnapshot(s=>{daConta=s.docs.map(x=>x.data()).filter(p=>/^\d{4}-\d\d-\d\d$/.test(p.d)&&Array.isArray(p.itens));if(an)mostra()},()=>{});
  cfgRef.onSnapshot(s=>{if(s.exists||!s.metadata.fromCache)temC=true;if(s.exists&&!pend)cfg={...s.data()};mostra();volta()},caiu);
};
const hot=window.claude?.hot;
hot?.snapshot?.(()=>dlg.open?{id:editando?.id??null,v:campos()}:dMes.open?{g:{m:mesG,v:Object.fromEntries(['gV','gSem','gBol','gDes','gNom','gRep'].map(k=>[k,$(k).value]))}}:{});
hot?.ready?hot.ready(inicio):inicio(hot?.data??{});
}
