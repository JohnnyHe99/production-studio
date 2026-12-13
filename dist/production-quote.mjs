// Stable ids stay the same when the working language changes.
export const sections={
 planning:['策划','기획'],boards:['导演阐述与分镜','연출안 및 콘티'],production:['制片组','제작팀'],
 direction:['导演组','연출팀'],crew:['技术团队','촬영 및 조명팀'],equipment:['器材','장비'],
 effects:['现场特效','현장 특수효과'],location:['摄影棚与外景','스튜디오 및 로케이션'],
 art:['美术与造型','미술 및 스타일링'],logistics:['现场与统筹','현장 운영 및 진행'],
 animation:['动画','애니메이션'],media:['介质与数据','저장 매체 및 데이터'],
 talent:['出演与授权','출연 및 사용권'],music:['音乐','음악'],post:['后期制作','후반 제작']
};
export const days={prep:['前期','사전 준비'],light:['预打灯与彩排','사전 조명 및 리허설'],shoot:['拍摄','촬영'],post:['后期','후반'],once:['按项目','프로젝트 단위']};
export const units={person:['人','명'],kit:['套','세트'],piece:['件','개'],film:['条','편'],still:['张','장'],group:['组','묶음'],hour:['小时','시간'],job:['项','건']};
export const label=(dict,key,lang)=>dict[key][lang==='ko'?1:0];
export const MAX_LINES=300;
const invalid=()=>{throw Error('sheetError')};
function fixed(value,digits=2){
 if(!['string','number'].includes(typeof value)||!/^\d{1,12}(?:\.\d+)?$/.test(String(value)))invalid();
 const [whole,fraction='']=String(value).split('.');
 if(fraction.length>digits&&/[1-9]/.test(fraction.slice(digits)))invalid();
 return BigInt(whole+fraction.slice(0,digits).padEnd(digits,'0'));
}
const round=(n,d)=>(n+d/2n)/d;
const money=(n,scale)=>{
 if(n>99999999999999n)invalid();
 return Number(n)/Number(scale);
};
export function calculateProduction(raw,currency){
 if(!['CNY','KRW'].includes(currency)||!Array.isArray(raw?.lines)||!raw.lines.length||raw.lines.length>MAX_LINES)invalid();
 const precision=currency==='KRW'?0:2,scale=10n**BigInt(precision);
 const amounts={},net=n=>money(n,scale);
 let base=0n;
 const lines=raw.lines.map(v=>{
  if(!v||!Object.hasOwn(sections,v.section)||!Object.hasOwn(days,v.day)||!Object.hasOwn(units,v.unit)||
    typeof v.name!=='string'||!v.name.trim()||v.name.length>160)invalid();
  const rate=fixed(v.rate,precision),qty=fixed(v.qty),duration=fixed(v.duration);
  if(!qty||!duration||qty>999900n||duration>999900n)invalid();
  const subtotal=round(rate*qty*duration,10000n);
  base+=subtotal;
  amounts[v.section]=(amounts[v.section]||0n)+subtotal;
  return {section:v.section,day:v.day,name:v.name.trim(),rate:net(rate),qty:Number(qty)/100,unit:v.unit,
   duration:Number(duration)/100,subtotal:net(subtotal)};
 });
 const percent=fixed(raw.percent);
 if(percent>10000n)invalid();
 const fee=round(base*percent,10000n),amount=base+fee;
 const result={lines,totals:Object.fromEntries(Object.entries(amounts).map(([k,v])=>[k,net(v)])),
  subtotal:net(base),percent:Number(percent)/100,fee:net(fee),amount:net(amount)};
 if(raw.fx){
  if(!['CNY','KRW','USD'].includes(raw.fx)||raw.fx===currency)invalid();
  const rate=fixed(raw.exchange,6);
  if(!rate||rate>1000000000000n)invalid();
  const minor=raw.fx==='KRW'?1n:100n;
  Object.assign(result,{fx:raw.fx,exchange:Number(rate)/1e6,converted:money(round(amount*1000000n*minor,scale*rate),minor)});
 }
 return result;
}
export function restoreProduction(q){
 if(!q?.production)return null;
 try{
  const result=calculateProduction(q.production,q.currency);
  if(q.pricing||q.amount!==result.amount)invalid();
  return result;
 }catch{throw Error('INVALID_BACKUP')}
}

const limit=(s,n=4000)=>typeof s==='string'?s.slice(0,n):'';
const formFields=['kind','cost','validUntil','tax','breakdown','scope','exclusions','terms'];
export function sanitizeDraft(x){
 if(!x)return null;
 const lines=x.production?.lines;
 if(!Array.isArray(lines)||!lines.length||lines.length>MAX_LINES)throw Error('INVALID_BACKUP');
 return {revision:Number(x.revision),currency:['KRW','CNY'].includes(x.currency)?x.currency:'',at:limit(x.at,40),...Object.fromEntries(formFields.map(k=>[k,limit(x[k])])),
  production:{lines:lines.map(row=>Object.fromEntries(['section','name','day','qty','duration','unit','rate'].map(key=>[key,limit(row[key],160)]))),
   percent:limit(x.production.percent,20),fx:limit(x.production.fx,3),exchange:limit(x.production.exchange,30)}};
}
