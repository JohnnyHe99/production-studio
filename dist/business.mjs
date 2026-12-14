import {calculateProduction,restoreProduction,sanitizeDraft} from './production-quote.mjs';
import {assetFields} from './assets.mjs';
import {calculateQuote,restorePricing} from './pricing.mjs';
import {nextItem,taskMeta,cleanMessages,cleanOutreach} from './followup.mjs';
// Commercial facts remain separate from production until an explicit start.
export const BUSINESS_STATES=['new','clarifying','quoting','negotiating','accepted','paused','lost'];
export const REQUIREMENT_KEYS=['objective','audience','subjects','formats','channels','scope','success'];
const str=(x,n=4000)=>typeof x==='string'?x.trim().slice(0,n):'';
const amount=x=>x===''||x==null?null:Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!Number.isNaN(Date.parse(x+'T12:00:00Z'))&&new Date(x+'T12:00:00Z').toISOString().slice(0,10)===x?x:'';
const list=x=>Array.isArray(x)?x:[];
const now=()=>new Date().toISOString();
const id=()=>globalThis.crypto.randomUUID();
const approval=x=>x&&str(x.by,160)&&date(x.date)&&str(x.evidence)?{by:str(x.by,160),date:date(x.date),evidence:str(x.evidence)}:null;
export function nextFollowup(p){
 if(!activeInquiry(p))return '';
 return p.business.nextAction || nextItem(p.business.tasks)?.title || '';
}
export function normalizeBusiness(b={}){
 b=b&&typeof b==='object'?b:{};
 const tasks=list(b.tasks).slice(0,100).filter(t=>str(t?.title,200)).map(t=>({
  id:str(t.id,100)||id(),title:str(t.title,200),priority:[1,2,3].includes(+t.priority)?+t.priority:2,
  ...taskMeta(t),due:date(t.due),done:t.done===true,reason:str(t.reason,300),origin:t.origin==='ai'?'ai':'manual'
 })).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||a.priority-b.priority);
 return {tasks,messages:cleanMessages(b.messages),outreach:cleanOutreach(b.outreach),draft:sanitizeDraft(b.draft),status:BUSINESS_STATES.includes(b.status)?b.status:'new',reason:['price','schedule','cancelled','scope','other'].includes(b.reason)?b.reason:'',reasonNote:str(b.reasonNote),nextAction:str(b.nextAction,300),nextDate:date(b.nextDate),revision:Math.max(1,Number.isInteger(b.revision)?b.revision:1),confirmedRevision:Number.isInteger(b.confirmedRevision)?b.confirmedRevision:0,confirmation:approval(b.confirmation),requirements:Object.fromEntries(REQUIREMENT_KEYS.map(k=>[k,str(b.requirements?.[k])])),quotes:list(b.quotes).slice(0,100).map((q,i)=>({projectName:str(q.projectName,160),customer:str(q.customer,160),id:str(q.id,100)||id(),number:i+1,revision:Number(q.revision)||1,createdAt:str(q.createdAt,50),kind:q.kind==='formal'?'formal':'estimate',currency:q.currency==='KRW'?'KRW':'CNY',amount:amount(q.amount),cost:amount(q.cost),tax:str(q.tax,200),breakdown:str(q.breakdown),pricing:restorePricing(q),production:restoreProduction(q),scope:str(q.scope),exclusions:str(q.exclusions),terms:str(q.terms),validUntil:date(q.validUntil),snapshot:str(q.snapshot,200000),accepted:approval(q.accepted)})),started:b.started&&str(b.started.quoteId,100)?{quoteId:str(b.started.quoteId,100),at:str(b.started.at,50),by:str(b.started.by,160),evidence:str(b.started.evidence),paymentNote:str(b.started.paymentNote)}:null,history:list(b.history).slice(-300).map(h=>({at:str(h.at,50),type:str(h.type,50),status:BUSINESS_STATES.includes(h.status)?h.status:'',reason:str(h.reason,50),note:str(h.note),revision:Number(h.revision)||0,quoteNumber:Number(h.quoteNumber)||0}))};
}
export function latestQuote(p){return p.business.quotes.at(-1)||null;}
export function activeInquiry(p){return p.phase==='business'&&!['paused','lost'].includes(p.business.status);}
export function recordBusiness(p,type,extra={}){p.business.history.push({at:now(),type,...extra});}
export function requirementSnapshot(p){return JSON.stringify({currency:p.finance.currency,brief:p.brief,...(p.business.messages?.length?{messages:p.business.messages.map(m=>m.body)}:{}),...(p.otherDeliverables?{otherDeliverables:p.otherDeliverables}:{}),client:p.client,reviewDate:p.reviewDate,deliveryDate:p.deliveryDate,referenceText:p.referenceText,unresolved:p.unresolved,requirements:p.business.requirements,deliverables:p.deliverables.map(v=>({title:v.title,seconds:v.seconds===''||v.seconds==null?null:Number(v.seconds),aspect:v.aspect,platform:v.platform,...(assetFields(v).category==='film'?{}:assetFields(v))}))});}
export function invalidateRequirements(p,before){if(p.phase!=='business'||before===requirementSnapshot(p))return;p.business.revision++;p.business.confirmedRevision=0;p.business.confirmation=null;if(p.business.status==='accepted')p.business.status='negotiating';recordBusiness(p,'requirementsChanged',{revision:p.business.revision});}
export function confirmRequirements(p,input){
 if(p.phase!=='business'||!activeInquiry(p))throw Error('inactive');
 if(!['objective','channels','scope'].every(k=>p.business.requirements[k]?.trim())||!p.deliverables.length)throw Error('scopeMissing');
 const a=approval(input);if(!a)throw Error('approvalMissing');
 p.business.confirmedRevision=p.business.revision;p.business.confirmation=a;p.business.status='quoting';recordBusiness(p,'requirementsConfirmed',{revision:p.business.revision,note:a.by+' · '+a.date});
}
export function changeBusinessStatus(p,input){
 if(p.phase!=='business')throw Error('alreadyStarted');
 if(!BUSINESS_STATES.includes(input.status)||(input.status==='accepted'&&p.business.status!=='accepted'))throw Error('invalidStatus');
 if(['paused','lost'].includes(input.status)&&(!['price','schedule','cancelled','scope','other'].includes(input.reason)||!str(input.reasonNote)))throw Error('reasonRequired');
 Object.assign(p.business,{status:input.status,reason:['paused','lost'].includes(input.status)?input.reason:'',reasonNote:['paused','lost'].includes(input.status)?str(input.reasonNote):'',nextAction:str(input.nextAction,300),nextDate:date(input.nextDate)});
 recordBusiness(p,'followup',{status:p.business.status,reason:p.business.reason,note:[p.business.reasonNote,p.business.nextAction,p.business.nextDate].filter(Boolean).join(' · ')});
}
export function addQuote(p,input){
 if(!activeInquiry(p))throw Error('inactive');if(p.business.quotes.length>=100)throw Error('quoteLimit');
 if(input.production&&input.pricing)throw Error('sheetError');
 const production=input.production?calculateProduction(input.production,input.currency):null;
 if(production)input={...input,amount:production.amount};
 const pricing=input.pricing?calculateQuote(p.deliverables,input.pricing.lines,input.currency,input.pricing.shared):null;
 if(pricing)input={...input,amount:pricing.amount};
 if(amount(input.amount)===null||(input.validUntil&&!date(input.validUntil))||!str(input.tax)||!str(input.scope)||(!pricing&&!production&&!str(input.breakdown))||!str(input.terms)||(!['CNY','KRW'].includes(input.currency)))throw Error('quoteMissing');
 if(input.cost!==''&&input.cost!=null&&amount(input.cost)===null)throw Error('quoteMissing');
 if(input.currency!==p.finance.currency)throw Error('currencyMismatch');
 if(input.kind==='formal'&&p.business.confirmedRevision!==p.business.revision)throw Error('requirementsFirst');
 const q={...input,projectName:p.name,customer:p.client,pricing,production,id:id(),number:p.business.quotes.length+1,revision:p.business.revision,createdAt:now(),amount:amount(input.amount),cost:amount(input.cost),snapshot:requirementSnapshot(p),accepted:null};
 p.business.draft=null;p.business.quotes.push(q);p.business.status='negotiating';recordBusiness(p,'quoteCreated',{quoteNumber:q.number,revision:q.revision});return q;
}
export function quoteCurrent(p,q=latestQuote(p)){return !!q&&q.revision===p.business.revision&&q.snapshot===requirementSnapshot(p);}
export function acceptQuote(p,input,day){
 if(p.business.draft)throw Error('draftPending');
 if(!activeInquiry(p))throw Error('inactive');const q=latestQuote(p);
 if(!q||q.kind!=='formal')throw Error('formalFirst');if(!quoteCurrent(p,q))throw Error('quoteStale');if(q.validUntil&&q.validUntil<day)throw Error('quoteExpired');
 if(p.business.confirmedRevision!==p.business.revision)throw Error('requirementsFirst');
 const a=approval(input);if(!a)throw Error('approvalMissing');q.accepted=a;p.business.status='accepted';recordBusiness(p,'quoteAccepted',{quoteNumber:q.number,note:a.by+' · '+a.date});
}
export function startIssues(p,day){
 const issues=[],q=latestQuote(p);
 if(p.business.draft)issues.push('draftPending');
 if(p.phase!=='business')issues.push('alreadyStarted');
 if(!activeInquiry(p))issues.push('inactive');
 if(p.business.confirmedRevision!==p.business.revision)issues.push('requirementsFirst');
 if(!q||q.kind!=='formal')issues.push('formalFirst');
 else{if(!quoteCurrent(p,q))issues.push('quoteStale');if(q.validUntil&&q.validUntil<day)issues.push('quoteExpired');if(!q.accepted||p.business.status!=='accepted')issues.push('acceptFirst');}
 return issues;
}
export function startProduction(p,input,day){
 // Recheck persisted current data; never trust a previously rendered button.
 const issues=startIssues(p,day);if(issues.length)throw Error(issues[0]);
 if(!input.scopeOK||!input.paymentOK||!input.startOK||!str(input.by,160)||!str(input.evidence)||!str(input.paymentNote))throw Error('startChecks');
 const q=latestQuote(p);
 // The original range stays in the proposal snapshot. Only an approved start
 // promotes the chosen quantity to the production checklist.
 if(q.pricing){
  const {lines}=q.pricing;
  if(lines.length!==p.deliverables.length||lines.some((line,i)=>line.id!==p.deliverables[i].id))throw Error('quoteStale');
  p.deliverables.forEach((v,i)=>{
   if(v.quantityMax||!v.quantity)Object.assign(v,{quantity:lines[i].count,quantityMax:null});
  });
 }
 p.phase='execution';p.stage='planning';p.business.started={quoteId:q.id,at:now(),by:str(input.by,160),evidence:str(input.evidence),paymentNote:str(input.paymentNote)};
 p.finance.currency=q.currency;p.finance.contract=q.amount;p.finance.cost=q.cost;
 // Receipts/payments are not inferred from an accepted quote or a deposit agreement.
 recordBusiness(p,'started',{quoteNumber:q.number,note:p.business.started.by});
}
