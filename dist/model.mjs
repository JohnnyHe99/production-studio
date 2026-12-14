import {assetFields,validAsset} from './assets.mjs';
import {normalizeMetrics} from './report.mjs';
import {normalizeReport} from './report.mjs';
import {MAX_BRIEF} from './brief-limits.mjs';
import {normalizeBusiness} from './business.mjs';
export const STORE_KEY='production-studio:data:v1';
export const DRAFT_KEY='production-studio:draft:v1';
export const STAGES=['requirements','planning','preparation','shooting','editing','review','delivery','archived'];
export const uid=()=>globalThis.crypto.randomUUID();
const text=(v,max=10000)=>typeof v==='string'?v.trim().slice(0,max):'';
const array=(v,max=500)=>Array.isArray(v)?v.slice(0,max):[];
const money=v=>v===''||v===null||v===undefined?null:typeof v==='number'&&Number.isFinite(v)&&v>=0?v:typeof v==='string'&&v.trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0?Number(v):null;
export const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!Number.isNaN(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function safeURL(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}}
export function emptyDraft(){return {id:uid(),name:'',client:'',brief:'',referenceText:'',reviewDate:'',deliveryDate:'',currency:'CNY',clientCap:'',otherDeliverables:'',unresolved:'',businessTasks:[],deliverables:[{id:uid(),title:'',seconds:'',aspect:'9:16',platform:''}],tasks:[{id:uid(),title:'',due:'',priority:2}]};}
export function normalizeProject(p){
 if(!p||typeof p!=='object'||!text(p.id,100)||!text(p.name,160)||!text(p.brief))throw new Error('INVALID_PROJECT');
 const f=p.finance||{};
 if(array(p.deliverables).some(v=>!validAsset(v)))throw Error('INVALID_BACKUP');
 return {phase:p.phase==='business'?'business':'execution',legacy:p.phase==null||p.legacy===true,business:normalizeBusiness(p.business),id:text(p.id,100),name:text(p.name,160),client:text(p.client,160),brief:text(p.brief,MAX_BRIEF),otherDeliverables:text(p.otherDeliverables,4000),stage:STAGES.includes(p.stage)?p.stage:'requirements',
  referenceText:text(p.referenceText,4000),reviewDate:validDate(p.reviewDate)?p.reviewDate:'',deliveryDate:validDate(p.deliveryDate)?p.deliveryDate:'',unresolved:text(p.unresolved,10000),
  aiRun:normalizeAIRun(p.aiRun),createdAt:text(p.createdAt,50)||new Date().toISOString(),updatedAt:text(p.updatedAt,50)||new Date().toISOString(),
  finance:{currency:['CNY','KRW'].includes(f.currency)?f.currency:'CNY',clientCap:money(f.clientCap),contract:money(f.contract),cost:money(f.cost),received:money(f.received),paid:money(f.paid)},
  deliverables:array(p.deliverables).map(d=>({...assetFields(d),id:text(d.id,100)||uid(),title:text(d.title,160),seconds:['film','shot'].includes(assetFields(d).category)?money(d.seconds):null,aspect:text(d.aspect,40),platform:text(d.platform,80),version:text(d.version,80),status:['planning','editing','review','delivery'].includes(d.status)?d.status:'planning',accepted:d.accepted===true,needsReacceptance:d.accepted!==true&&d.needsReacceptance===true,origin:d.origin==='ai'?'ai':'manual',evidence:text(d.evidence,500)})).filter(d=>d.title),
  tasks:array(p.tasks).map(t=>({id:text(t.id,100)||uid(),title:text(t.title,200),due:validDate(t.due)?t.due:'',priority:[1,2,3].includes(Number(t.priority))?Number(t.priority):2,done:t.done===true,origin:t.origin==='ai'?'ai':'manual',reason:text(t.reason,300)})).filter(t=>t.title)};
}
// A previous approval cannot carry over to a revised version or a return to editing.
export function requiresReacceptance(previous,next){
 return previous?.accepted===true&&(JSON.stringify(assetFields(previous))!==JSON.stringify(assetFields({...previous,...next}))||text(previous.version,80)!==text(next.version,80)||(previous.status!==next.status&&next.status==='editing'));
}
export function reviseDeliverable(previous,changes){
 const next={...previous,...changes};
 const invalidated=requiresReacceptance(previous,next);
 next.accepted=invalidated?false:next.accepted===true;
 next.needsReacceptance=!next.accepted&&(invalidated||previous?.needsReacceptance===true);
 return next;
}
export function fromDraft(d){return normalizeProject({...d,phase:'business',business:{status:'new',tasks:d.businessTasks,messages:d.messages,outreach:d.outreach},stage:'requirements',finance:{currency:d.currency,clientCap:d.clientCap},createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});}
export function validateDraft(d){
 if(d.deliverables?.some(v=>v.title?.trim()&&!validAsset(v)))return 'invalidQuantity';
 if(!text(d.name,160)||!text(d.brief))return 'required';
 if(d.reviewDate&&d.deliveryDate&&d.reviewDate>d.deliveryDate)return 'dateOrder';
 if(d.clientCap!==''&&d.clientCap!=null&&money(d.clientCap)===null)return 'badMoney';
 if(text(d.referenceText,4000).split('\n').map(v=>v.trim()).filter(Boolean).some(v=>!safeURL(v)))return 'badUrl';
 return null;
}
export function normalizeStore(raw){
 if(!raw||raw.version!==1||!Array.isArray(raw.projects)||raw.projects.length>2000)throw new Error('INVALID_BACKUP');
 const ids=new Set();const projects=raw.projects.map(normalizeProject);for(const p of projects){if(ids.has(p.id))throw new Error('DUPLICATE_PROJECT');ids.add(p.id);for(const items of [p.tasks,p.business.tasks,p.deliverables]){const rowIds=new Set();for(const item of items){if(rowIds.has(item.id))throw new Error('DUPLICATE_ITEM');rowIds.add(item.id);}}}
 return {version:1,projects};
}
export function readStore(storage){const raw=storage.getItem(STORE_KEY);return raw===null?{version:1,projects:[]}:normalizeStore(JSON.parse(raw));}
export function writeStore(storage,data){const normalized=normalizeStore(data);storage.setItem(STORE_KEY,JSON.stringify(normalized));return normalized;}
export function changeStore(storage,change){const current=readStore(storage);change(current);return writeStore(storage,current);}
export function commitDraft(storage,d){const err=validateDraft(d);if(err)throw new Error(err);return changeStore(storage,s=>{if(!s.projects.some(p=>p.id===d.id))s.projects.unshift(fromDraft(d));});}
export function removeProject(storage,id){
 return changeStore(storage,s=>{
  if(!s.projects.some(p=>p.id===id))throw new Error('MISSING_PROJECT');
  s.projects=s.projects.filter(p=>p.id!==id);
 });
}
export function mergeBackup(storage,raw){const incoming=normalizeStore(raw);return changeStore(storage,s=>{const ids=new Set(s.projects.map(p=>p.id));s.projects.push(...incoming.projects.filter(p=>!ids.has(p.id)));});}
export function finances(p){const {contract,cost,received,paid}=p.finance;return {profit:contract!==null&&cost!==null?contract-cost:null,balance:contract!==null&&received!==null?contract-received:null,cash:received!==null&&paid!==null?received-paid:null};}
export function rankedTasks(projects){return projects.filter(p=>p.phase!=='business'&&p.stage!=='archived').flatMap(p=>p.tasks.filter(t=>!t.done).map(t=>({...t,projectId:p.id,projectName:p.name}))).sort((a,b)=>(a.due||'9999').localeCompare(b.due||'9999')||a.priority-b.priority||a.title.localeCompare(b.title));}

export function normalizeAIRun(run){
 if(!run||typeof run!=='object')return null;
 return {metrics:normalizeMetrics(run.metrics),model:text(run.model,80),effort:text(run.effort,12),report:normalizeReport(run.report),responseId:text(run.responseId,160),generatedAt:text(run.generatedAt,50),acceptedAt:text(run.acceptedAt,50),toolChecks:Math.min(3,Math.max(0,Number(run.toolChecks)||0)),usage:{inputTokens:Math.max(0,Number(run.usage?.inputTokens)||0),outputTokens:Math.max(0,Number(run.usage?.outputTokens)||0)},trace:array(run.trace,3).map(x=>({step:'validate_production_plan',valid:x.valid===true,issueCount:Math.min(25,Math.max(0,Number(x.issueCount)||0))}))};
}
