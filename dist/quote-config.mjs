import {profile,codeFor,comparable} from './resource-grade.mjs';
import {resources,levels,service} from './config-resources.mjs';
import {calculateProduction} from './production-quote.mjs';
import {convertRate} from './rate-store.mjs';
import {combinedBrief} from './followup.mjs';

export function budgetHint(p){
 if(p.finance.clientCap!=null)return String(p.finance.clientCap);
 const fact=p.business.outreach?.facts.find(f=>f.topic==='budget'&&!f.pending);
 if(!fact)return '';
 const s=fact.evidence.replace(/[,，\s]/g,'');
 if(/[-~至〜～]|美元|USD/i.test(s))return '';
 const c=/人民币|CNY|RMB|위안|元/i.test(s),k=/韩元|KRW|원|₩/i.test(s);
 const nums=s.match(/\d+(\.\d+)?/g);
 if(!nums||nums.length!==1||!(p.finance.currency==='KRW'?k:c&&!k))return '';
 const n=Number(nums[0])*(/[万萬만]/.test(s)?10000:/[亿억]/.test(s)?100000000:1);
 return n>0&&n<=999999999999?String(n):'';
}
// Restrict the network boundary to client inputs, deliberately standardized codes and a guidance budget.
export function configRequest(p,lang,budget,index){
 const brief=combinedBrief(p.brief,p.business.messages,lang);
 const scope=[...p.deliverables.map(v=>[v.title,v.category,v.aspect,v.platform,v.seconds?v.seconds+'s':'','× '+(v.quantity??'?')+(v.quantityMax?'-'+v.quantityMax:'')].filter(Boolean).join(' · ')),
 p.otherDeliverables,...Object.entries(p.business.requirements||{}).filter(([,v])=>v).map(([k,v])=>k+' '+v),
 p.reviewDate&&'Review '+p.reviewDate,p.deliveryDate&&'Delivery '+p.deliveryDate].filter(Boolean).join('\n');
 if(brief.length>32000||scope.length>16000)throw Error('length');
 return {brief,scope,budget:budget===''?null:Number(budget),currency:p.finance.currency,availableCodes:[...index.keys()].sort()};
}
export function rateIndex(entries,currency,fx){
 const index=new Map();
 for(const entry of entries){
  const code=codeFor(entry);
  if(!code)continue;
  const price=convertRate(entry,currency,fx);
  if(price==null)continue;
  if(!index.has(code))index.set(code,{sale:[],cost:[]});
  index.get(code)[entry.kind==='cost'?'cost':'sale'].push({entry,price,spec:profile(entry)});
 }
 for(const pool of index.values())for(const set of Object.values(pool)){
  set.sort((a,b)=>(b.entry.date||b.entry.at).localeCompare(a.entry.date||a.entry.at)||a.entry.id.localeCompare(b.entry.id));
 }
 return index;
}
// A quote is not a purchase invoice. Ambiguous rates require a human decision.
// Illustrative review threshold for this demo. It never adjusts a price.
const demoReviewFactor=2.2;
export function offersFor(pool,side,row,level,settings){
 return comparable(pool?.[side]||[],row,level,settings);
}
function match(pool,side,row,level,settings){
 const offers=offersFor(pool,side,row,level,settings);
 if(!offers.length)return {type:pool?.[side]?.length?'mismatch':'missing'};
 const manual=offers.filter(v=>v.entry.kind==='manual');
 const eligible=manual.length?manual:offers;
 if(new Set(eligible.map(v=>v.price)).size!==1)return {type:'conflict'};
 const offer=eligible[0];
 if(offer.entry.kind==='quoted'&&(offer.price>demoReviewFactor*row.illustration||demoReviewFactor*offer.price<row.illustration))return {type:'range'};
 return {type:'book',price:offer.price,id:offer.entry.id};
}
export function makeConfigs(result,index,settings={}){
 const data=structuredClone(result);
 for(const k of levels)for(const row of data.plans[k].lines){
  const pool=index.get(row.code);
  for(const side of ['sale','cost'])row[side]=match(pool,side,row,k,settings);
 }
 return data;
}
export function reprice(data,index,settings={},only=null){
 for(const k of levels)for(const row of data.plans[k].lines){
  if(only&&row!==only)continue;
  for(const side of ['sale','cost'])if(row[side].type!=='typed')row[side]=match(index.get(row.code),side,row,k,settings);
 }
}
export function resolved(row,side,settings){
 const item=row[side],raw=item.price;
 if(raw!==''&&raw!=null)return item;
 if(item.type==='typed')return {type:'missing'};
 if(side==='sale'&&settings.simulate)return {type:'ai',price:row.illustration};
 if(side==='cost'&&settings.percent!==''&&Number(settings.percent)>0&&Number(settings.percent)<=100){
  const sale=resolved(row,'sale',settings).price;
  if(sale!=null&&Number.isFinite(Number(sale))){
   const scale=settings.currency==='KRW'?1:100;
   const a=BigInt(Math.round(Number(sale)*scale)),b=BigInt(Math.round(Number(settings.percent)*100));
   return {type:'ratio',price:Number((a*b+5000n)/10000n)/scale};
  }
 }
 return {type:'missing'};
}
export function bill(rows,side,settings,lang){
 let matched=0,estimates=0;
 const lines=rows.map(row=>{
  const [section,day,unit]=resources[row.code];
  const price=resolved(row,side,settings);
  if(price.type==='book')matched++;
  if(['ai','ratio'].includes(price.type))estimates++;
  const item={name:service(row.code,lang),unit,day,section,qty:row.qty,duration:row.duration,rate:price.price??''};
  try{return calculateProduction({lines:[item],percent:0},settings.currency).lines[0];}
  catch{return {...item,subtotal:null};}
 });
 const known=lines.filter(v=>v.subtotal!=null),missing=rows.length-known.length;
 const partial=known.length?calculateProduction({lines:known,percent:0},settings.currency).amount:0;
 return {lines,partial,missing,amount:missing||!rows.length?null:partial,matched,estimates};
}
export function totals(rows,settings,lang){
 const sale=bill(rows,'sale',settings,lang),cost=bill(rows,'cost',settings,lang);
 const difference=(x,y)=>x==null||y==null?null:Math.round((x-y)*100)/100;
 return {sale,cost,profit:difference(sale.amount,cost.amount),balance:difference(settings.budget===''?null:Number(settings.budget),sale.amount)};
}
