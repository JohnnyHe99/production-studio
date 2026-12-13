import {test} from 'node:test';
import assert from 'node:assert/strict';
import {emptyDraft,fromDraft,normalizeStore,writeStore,readStore,changeStore,rankedTasks,mergeBackup} from '../dist/model.mjs';
import {requirementSnapshot,invalidateRequirements,confirmRequirements,addQuote,acceptQuote,startProduction,changeBusinessStatus,quoteCurrent} from '../dist/business.mjs';
const day='2026-12-10',evidence={by:'测试客户',date:day,evidence:'仅自动化测试的确认记录'};
function inquiry(){return fromDraft({...emptyDraft(),name:'询价测试',brief:'制作30秒主片',deliverables:[{id:'v',title:'主片',seconds:30}],tasks:[{id:'t',title:'准备拍摄',due:'',priority:1}]});}
function confirmed(){const p=inquiry();Object.assign(p.business.requirements,{objective:'新品认知',channels:'小红书自然发布',scope:'拍摄及后期'});confirmRequirements(p,evidence);return p;}
function quoted(){const p=confirmed();addQuote(p,{kind:'formal',amount:'100000',currency:'CNY',cost:'70000',tax:'含税',scope:'主片一条',breakdown:'拍摄60000，后期40000',terms:'首款30%，余款验收后支付',validUntil:'2026-12-31'});return p;}
const checks={scopeOK:true,paymentOK:true,startOK:true,by:'测试制片',evidence:'测试启动记录',paymentNote:'测试条款，无需预付款'};
const memory=()=>{let raw=null;return {getItem:()=>raw,setItem:(_k,v)=>raw=v};};
test('new inquiries do not count as execution, budget/quote is not income',()=>{const p=inquiry();assert.equal(p.phase,'business');assert.equal(rankedTasks([p]).length,0);assert.equal(p.finance.contract,null);const q=quoted();assert.equal(q.finance.contract,null);assert.equal(q.finance.received,null);assert.equal(rankedTasks([q]).length,0);});
test('formal quote and startup require separate current human confirmations',()=>{const p=inquiry();assert.throws(()=>confirmRequirements(p,evidence),/scopeMissing/);assert.throws(()=>startProduction(p,checks,day));const q=quoted();assert.throws(()=>startProduction(q,checks,day),/acceptFirst/);acceptQuote(q,evidence,day);assert.throws(()=>startProduction(q,{...checks,paymentOK:false},day),/startChecks/);startProduction(q,checks,day);assert.equal(q.phase,'execution');assert.equal(q.stage,'planning');assert.equal(q.finance.contract,100000);assert.equal(q.finance.cost,70000);assert.equal(q.finance.received,null);assert.equal(q.finance.paid,null);assert.equal(rankedTasks([q]).length,1);assert.throws(()=>startProduction(q,checks,day),/alreadyStarted/);});
test('scope changes retain history and invalidate approval and quote for startup',()=>{const p=quoted();acceptQuote(p,evidence,day);const old=structuredClone(p.business.quotes[0]),before=requirementSnapshot(p);p.deliverables.push({id:'v2',title:'新增预热片',seconds:15,aspect:'9:16',platform:'小红书'});invalidateRequirements(p,before);assert.equal(p.business.revision,2);assert.equal(p.business.confirmedRevision,0);assert.equal(quoteCurrent(p),false);assert.deepEqual(p.business.quotes[0],old);assert.throws(()=>acceptQuote(p,evidence,day),/quoteStale/);assert.throws(()=>startProduction(p,checks,day));});
test('paused and lost remain stored with reasons; resuming does not create execution',()=>{const p=quoted();assert.throws(()=>changeBusinessStatus(p,{status:'lost'}),/reasonRequired/);for(const status of ['paused','lost']){changeBusinessStatus(p,{status,reason:'price',reasonNote:'报价超过测试预算',nextAction:'再谈范围',nextDate:'2026-12-12'});assert.throws(()=>acceptQuote(p,evidence,day),/inactive/);assert.equal(p.phase,'business');assert.equal(p.business.quotes.length,1);}changeBusinessStatus(p,{status:'negotiating',nextAction:'重谈预算'});assert.equal(p.business.status,'negotiating');assert.equal(p.business.history.filter(h=>h.reason==='price').length,2);});
test('estimate, expired quote and replacing an accepted quote cannot start production',()=>{const p=quoted();p.business.quotes[0].kind='estimate';assert.throws(()=>acceptQuote(p,evidence,day),/formalFirst/);p.business.quotes[0].kind='formal';p.business.quotes[0].validUntil='2026-12-09';assert.throws(()=>acceptQuote(p,evidence,day),/quoteExpired/);p.business.quotes[0].validUntil='2026-12-31';acceptQuote(p,evidence,day);addQuote(p,{...p.business.quotes[0],amount:90000});assert.equal(p.business.quotes[1].accepted,null);assert.throws(()=>startProduction(p,checks,day),/acceptFirst/);});
test('legacy backups preserve production state and money without inventing approvals',()=>{const p=quoted();delete p.phase;delete p.business;p.finance.contract=90000;p.tasks[0].done=true;const migrated=normalizeStore({version:1,projects:[p]}).projects[0];assert.equal(migrated.phase,'execution');assert.equal(migrated.legacy,true);assert.equal(migrated.finance.contract,90000);assert.equal(migrated.tasks[0].done,true);assert.equal(migrated.business.started,null);assert.equal(migrated.business.quotes.length,0);});
test('business backup roundtrip preserves versions and failed start write preserves phase',()=>{const s=memory(),p=quoted();acceptQuote(p,evidence,day);writeStore(s,{version:1,projects:[p]});const before=s.getItem();assert.equal(quoteCurrent(readStore(s).projects[0]),true);assert.throws(()=>changeStore({getItem:s.getItem,setItem:()=>{throw Error('full');}},s=>startProduction(s.projects[0],checks,day)),/full/);assert.equal(s.getItem(),before);const restored=memory();mergeBackup(restored,JSON.parse(before));assert.deepEqual(readStore(restored),readStore(s));changeStore(restored,s=>startProduction(s.projects[0],checks,day));assert.equal(readStore(restored).projects.length,1);assert.equal(readStore(restored).projects[0].id,p.id);});
test('non-video scope changes require a new confirmation and preserve prior quote history',()=>{
 const p=quoted();
 const before=requirementSnapshot(p);
 assert.ok(quoteCurrent(p));
 p.otherDeliverables='KV 3 张';
 invalidateRequirements(p,before);
 assert.equal(p.business.confirmation,null);
 assert.equal(quoteCurrent(p),false);
 assert.equal(p.business.quotes[0].snapshot,before);
});

import {calculateQuote} from '../dist/pricing.mjs';
import {reviseDeliverable} from '../dist/model.mjs';
const rows=[{id:'f',title:'Film'},{id:'s',title:'Footage',category:'shot',quantity:4,quantityMax:6},{id:'p',title:'Portraits',category:'still',quantity:7},{id:'c',title:'Posts',category:'carousel',quantity:7}];
const rates=rows.map(({id},i)=>({id,count:[1,5,7,7][i],unitPrice:[1000,100,50,25][i]}));
test('category quotes round-trip in backup and drive contract only after human approval',()=>{
 const p=fromDraft({...emptyDraft(),name:'test',brief:'test',deliverables:rows});
 Object.assign(p.business.requirements,{objective:'test',channels:'test',scope:'test'});confirmRequirements(p,evidence);
 const q=addQuote(p,{kind:'formal',currency:'CNY',amount:1,pricing:{lines:rates,shared:25},scope:'test',tax:'included',terms:'test',validUntil:'2099-01-02'});
 assert.equal(q.amount,2050);assert.deepEqual(q.pricing.totals,{film:1000,shot:500,still:350,carousel:175});
 acceptQuote(p,evidence,day);assert.equal(p.finance.contract,null);
 const [copy]=normalizeStore({version:1,projects:[p]}).projects;
 assert.deepEqual(copy.business.quotes[0].pricing,q.pricing);
 assert.equal(copy.deliverables[1].quantityMax,6);
 startProduction(copy,checks,day);
 assert.equal(copy.deliverables[1].quantity,5);
 assert.equal(copy.deliverables[1].quantityMax,null);
 assert.equal(JSON.parse(copy.business.quotes[0].snapshot).deliverables[1].quantityMax,6);
 assert.equal(copy.finance.contract,2050);assert.equal(copy.finance.received,null);
 const before=requirementSnapshot(p);p.deliverables[1].quantityMax=5;invalidateRequirements(p,before);
 assert.equal(quoteCurrent(p),false);assert.throws(()=>startProduction(p,checks,day));
 q.pricing.lines[2].unitPrice=1;assert.throws(()=>normalizeStore({version:1,projects:[p]}),/INVALID_BACKUP/);
});
test('no blank rate, fractional won, wrong fixed count, range overflow or duplicate lines',()=>{
 const quote=(i,v,c='CNY')=>calculateQuote(rows,rates.map((line,k)=>i===k?{...line,...v}:line),c);
 for(const [i,v,c] of [[3,{unitPrice:''}],[1,{count:7}],[1,{count:3}],[0,{count:2}],[2,{unitPrice:0.5},'KRW'],[2,{id:'c'}],[2,{unitPrice:-1}]]){
  assert.throws(()=>quote(i,v,c),/priceError/);
 }
 assert.equal(quote(2,{unitPrice:0.1}).totals.still,0.7);
 assert.equal(quote(1,{count:6,unitPrice:0}).totals.shot,0);
 assert.equal(reviseDeliverable({...rows[2],accepted:true},{quantity:4}).accepted,false);
});
test('legacy films and text notes remain compatible with existing snapshots',()=>{
 const p=quoted(),q=p.business.quotes[0];const v=JSON.parse(q.snapshot).deliverables[0];
 assert.ok(!('category' in v));delete p.deliverables[0].category;
 const copy=normalizeStore({version:1,projects:[p]}).projects[0];
 assert.ok(quoteCurrent(copy));assert.equal(copy.deliverables[0].category,'film');
});

import {calculateProduction,sanitizeDraft} from '../dist/production-quote.mjs';
import {inQuotes} from '../dist/quote-desk.mjs';
const feeInput={lines:[
 {name:'Prep',section:'crew',day:'light',unit:'person',qty:'2',duration:'0.5',rate:'400'},
 {name:'Camera',section:'equipment',day:'shoot',unit:'kit',qty:'3',duration:'1',rate:'200'},
 {name:'Edit',section:'post',day:'post',unit:'job',qty:'1',duration:'1',rate:'0'}
],percent:'10',fx:'USD',exchange:'8'};
test('production estimate sums only cost lines, hands over approved base currency and restores the saved quote',()=>{
 const p=inquiry();assert.equal(inQuotes(p),false);
 const b=confirmed();assert.ok(inQuotes(b));
 const q=addQuote(b,{kind:'formal',amount:'1',currency:'CNY',production:feeInput,cost:'700',tax:'as agreed',terms:'test',scope:'test',validUntil:'2099-01-01'});
 assert.equal(q.amount,1100);assert.equal(q.production.fee,100);assert.equal(q.production.converted,137.5);
 const restored=normalizeStore({version:1,projects:[b]}).projects[0];
 assert.deepEqual(restored.business.quotes[0].production,q.production);
 acceptQuote(restored,evidence,day);assert.equal(restored.finance.contract,null);
 restored.business.draft=sanitizeDraft({revision:1,production:feeInput});
 assert.throws(()=>startProduction(restored,checks,day),/draftPending/);
 restored.business.draft=null;startProduction(restored,checks,day);
 assert.equal(restored.finance.contract,1100);assert.equal(restored.finance.cost,700);
 assert.equal(restored.finance.received,null);assert.equal(inQuotes(restored),false);
 q.production.lines[0].rate=10;assert.throws(()=>normalizeStore({version:1,projects:[b]}),/INVALID_BACKUP/);
});
test('reject partial lines, invalid exchange, double pricing and fractional won',()=>{
 for(const opt of [{exchange:'0'},{fx:'KRW'},{percent:-1},{percent:101},{lines:[]}])
  assert.throws(()=>calculateProduction({...feeInput,...opt},'KRW'),/sheetError/);
 for(const line of [{qty:''},{rate:'0.01'},{name:'  '},{section:'none'},{duration:0}]){
  assert.throws(()=>calculateProduction({...feeInput,lines:[{...feeInput.lines[0],...line}]},'KRW'),/sheetError/);
 }
 assert.throws(()=>addQuote(confirmed(),{pricing:{},production:feeInput}),/sheetError/);
 const tiny={lines:[{...feeInput.lines[0],rate:0.01,qty:1}],percent:0};
 assert.equal(calculateProduction(tiny,'CNY').amount,0.01);
});
