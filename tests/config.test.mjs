import test from 'node:test';
import assert from 'node:assert/strict';
import {rateIndex,makeConfigs,budgetHint,configRequest,reprice,totals} from '../dist/quote-config.mjs';
import {levels,resources} from '../dist/config-resources.mjs';
import {handleAPI} from '../worker/agent.mjs';

const sample={name:'制片协调',id:'sale',section:'production',day:'shoot',unit:'person',currency:'CNY',kind:'quoted',at:'2026-01-01',rate:1200};
const settings={currency:'CNY',budget:5000,percent:'',simulate:false};
const mk=(code='coord')=>({code,qty:2,duration:2,illustration:1000});
const plan={plans:Object.fromEntries(levels.map(k=>[k,{lines:[mk()]}]))};
const priced=entries=>makeConfigs(plan,rateIndex(entries,'CNY','')).plans.recommended.lines;
test('customer quotes do not become costs; cost rows never populate customer price',()=>{
 const cost={...sample,id:'cost',name:'제작 코디네이터',kind:'cost',rate:900};
 const both=totals(priced([sample,cost]),settings,'ko');
 assert.equal(both.sale.amount,4800);assert.equal(both.cost.amount,3600);
 assert.equal(both.profit,1200);assert.equal(both.balance,200);
 assert.equal(both.sale.lines[0].name,cost.name);
 assert.doesNotMatch(JSON.stringify(both.sale.lines),/900|3600|cost|source|alias|book/);
 assert.equal(totals(priced([sample]),settings,'zh').profit,null);
 assert.equal(totals(priced([cost]),settings,'ko').sale.amount,null);
});
test('only like-for-like historical units are eligible, and exchange rates require explicit input',()=>{
 for(const change of [{unit:'hour'},{day:'light'},{section:'post'},{kind:'reference'},{kind:'package'},{currency:'KRW'}]){
  assert.equal(priced([{...sample,...change}])[0].sale.type,'missing');
 }
 assert.equal(rateIndex([{...sample,currency:'KRW',rate:130000}],'CNY','200').get('coord').sale[0].price,650);
 for(const [code,[section,day,unit,name]] of Object.entries(resources)){
  assert.ok(rateIndex([{...sample,section,day,unit,name}],'CNY','').has(code),code);
  const row={...mk(code),sale:{type:'missing'},cost:{type:'missing'}};
  assert.equal(totals([row],{...settings,simulate:true},'ko').sale.amount,4000,code);
 }
});
test('review disputed and distant prices, keep explicit overrides, only estimate with consent',()=>{
 const other={...sample,id:'other',rate:1400};
 const lines=priced([sample,other]);
 assert.equal(lines[0].sale.type,'conflict');
 assert.equal(priced([{...sample,rate:2500}])[0].sale.type,'range');
 assert.equal(priced([sample,{...other,kind:'manual'}])[0].sale.price,1400);
 assert.equal(totals(lines,settings,'zh').sale.amount,null);
 const test=totals(lines,{...settings,simulate:true,percent:'75'},'zh');
 assert.equal(test.sale.amount,4000);assert.equal(test.cost.amount,3000);assert.equal(test.sale.estimates,1);
 const drafts=makeConfigs(plan,new Map());
 drafts.plans.premium.lines[0].sale={type:'typed',price:'1800'};
 reprice(drafts,rateIndex([sample],'CNY',''));
 assert.equal(totals(drafts.plans.premium.lines,settings,'zh').balance,-2200);
 assert.equal(totals(drafts.plans.economy.lines,settings,'ko').balance,200);
});
test('request contains both client rounds and compatible codes, no local rates or internal margin',()=>{
 const p={brief:'제품 촬영',business:{messages:[{at:new Date().toISOString(),body:'세로 영상'}],outreach:{facts:[{topic:'budget',evidence:'预算大约3万元人民币'}]}},finance:{currency:'CNY',internalCost:8125},deliverables:[]};
 assert.equal(budgetHint(p),'30000');
 const r=configRequest(p,'ko',budgetHint(p),rateIndex([sample],'CNY',''));
 assert.match(r.brief,/세로 영상/);assert.deepEqual(r.availableCodes,['coord']);
 assert.doesNotMatch(JSON.stringify(r),/8125|1200|制片协调|internalCost/);
 p.business.outreach.facts[0].evidence='1万至3万元';assert.equal(budgetHint(p),'');
});
test('quotation endpoint rejects invalid, duplicate and incompatible configurations',async()=>{
 const input={scope:'Web',currency:'KRW',budget:null,brief:'제품',availableCodes:[]};
 const note={zh:'说明',ko:'설명'};
 const tier=(...codes)=>({configuration:note,tradeoff:note,lines:codes.map(mk)});
 const plans={pending:note,economy:tier('coord'),recommended:tier('coord','camera'),premium:tier('coord','cinema')};
 const run=async(body,output)=>handleAPI(new Request('https://example.test/api/agent/configurations',{method:'POST',headers:{origin:'https://example.test','content-type':'application/json'},body:JSON.stringify(body)}),{OPENAI_API_KEY:'test'},{fetchImpl:async()=>Response.json({output:[{content:[{type:'output_text',text:JSON.stringify(output)}]}]})});
 assert.equal((await run(input,plans)).status,200);
 for(const premium of [plans.economy,tier('studio','studioHours'),tier('coord','coord'),tier('misc'),tier()]){
  assert.equal((await run(input,{...plans,premium})).status,502);
 }
 assert.equal((await run({...input,availableCodes:['bad']},plans)).status,400);
});


import {codeFor,profile,cleanProfile,usageHint} from '../dist/resource-grade.mjs';
import {offersFor} from '../dist/quote-config.mjs';
import {readBackup} from '../dist/rate-store.mjs';

test('resource grading separates bodies, kits, charges, crew phases and per-project prices',()=>{
 const gear={...sample,unit:'piece',section:'equipment',name:'ARRI ALEXA 35 PACKAGE'};
 assert.equal(codeFor(gear),'cinema');
 for(const name of ['ARRI ALEXA 35 CAMERA BODY ONLY','摄影机单机身','摄影机套装+人工','灯光器材车','Rental for Shoot Days (1,000m²) OT','录音棚']){
  assert.equal(codeFor({...gear,name}),'');
 }
 const ac={...sample,section:'crew',name:'1st AC (Bilingual)'};
 assert.equal(codeFor(ac),'ac');
 for(const name of ['1st AC / Prep Day','1st AC + Pre-light','1st AC OT'])assert.equal(codeFor({...ac,name}),'');
 assert.equal(codeFor({...gear,kind:'package'}),'');
 assert.equal(codeFor({...gear,profile:{review:true}}),'');
 assert.equal(codeFor({...gear,name:'100mm Macro',unit:'kit'}),'macro');
 assert.equal(usageHint('세로 릴스'),'social');
});
test('studio grades, daylight, height, hours, set and purpose filter on both sides without guessing',()=>{
 const studio={...sample,name:'摄影棚',section:'location',unit:'job'};
 const exact={...studio,id:'b',rate:1500,profile:{area:160,height:5.5,sun:'yes',space:'set',hours:12,purpose:'mixed'}};
 const options=rateIndex([studio,exact,{...exact,kind:'cost',id:'c',rate:1100}],'CNY','').get('studio');
 const pick=(s,side='sale')=>offersFor(options,side,mk('studio'),'recommended',s);
 for(const v of [{sun:'no'},{area:170},{height:6},{space:'product'},{hours:13},{purpose:'detail'}]){
  assert.equal(pick(v).length,0);assert.equal(pick(v,'cost').length,0);
 }
 assert.equal(pick({area:150,sun:'yes',height:5.5,hours:11})[0].price,1500);
 assert.equal(pick({area:150},'cost')[0].price,1100);
 assert.equal(profile({name:'Rental for Shoot Days (Studio A: 1,650 SQM)'}).area,1650);
 assert.equal(profile({name:'无缝棚 1,000m²'}).grade,'large');
 assert.equal(profile({name:'제품 스튜디오 60㎡ 층고 4m 자연광 8시간'}).grade,'small');
 assert.equal(profile({name:'棚租',rate:9988999}).grade,undefined);
});
test('same use leads; strict size will not fall back to another grade, blank or low price',()=>{
 const entries=['ad','social','doc'].map((use,i)=>({...sample,id:use,rate:1000+i,profile:{use,grade:['large','large','small'][i]}}));
 const index=rateIndex(entries.concat(sample),'CNY','');
 const priced=makeConfigs(plan,index,{use:'social'}).plans;
 assert.equal(priced.premium.lines[0].sale.price,1001);
 assert.equal(priced.economy.lines[0].sale.price,1002);
 const row=priced.premium.lines[0];row.grade='standard';
 reprice({plans:priced},index,{use:'social'},row);
 assert.equal(row.sale.type,'mismatch');
 assert.equal(priced.economy.lines[0].sale.price,1002);
});
test('backups allow legacy entries and only validated profile metadata',()=>{
 const source='e'.repeat(64),entry={...sample,source,family:source,sheet:'Summary',row:1,id:source+'-0-1',alias:'demo',date:''};
 const restore=e=>readBackup({format:'studio-rates-v1',entries:[e]})[0];
 assert.deepEqual(restore(entry),entry);
 assert.deepEqual(restore({...entry,profile:{use:'mv',grade:'large',vendor:'private'}}).profile,{use:'mv',grade:'large'});
 for(const pair of [{grade:'?'},{hours:'25'},{area:-1},{height:'x'},{space:'<svg>'}])assert.throws(()=>cleanProfile(pair));
});
