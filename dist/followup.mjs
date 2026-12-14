import {MAX_BRIEF} from './brief-limits.mjs';

const text=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
const list=x=>Array.isArray(x)?x:[];
export const states=['open','waiting','review','confirmed','paused'];
export function stateOf(t){
 return t.done?'confirmed':states.includes(t.state)&&t.state!=='confirmed'?t.state:'open';
}
export function setFollowup(t,state){
 if(!states.includes(state))throw Error('invalid');
 t.state=state;t.done=state==='confirmed';
}
export function nextItem(tasks=[]){
 return tasks.find(t=>['open','review'].includes(stateOf(t)))||tasks.find(t=>stateOf(t)==='waiting');
}
export function taskMeta(t){
 const legacy=t.group==null&&t.origin==='ai'&&Number(t.priority)>1;
 return {group:t.group==='internal'||legacy?'internal':'client',topic:text(t.topic,110),state:stateOf(t)};
}
export function cleanOutreach(v){
 if(!v||typeof v!=='object')return null;
 return {zh:text(v.zh,1600),ko:text(v.ko,1600),recommendation:text(v.recommendation,360),tradeoff:text(v.tradeoff,240),
 facts:list(v.facts).slice(0,16).map(f=>({topic:text(f?.topic,40),detail:text(f?.detail,130),evidence:text(f?.evidence,180),pending:f?.pending===true})).filter(f=>f.detail&&f.evidence)};
}
export function cleanMessages(rows){
 return list(rows).slice(0,100).map(m=>({at:text(m?.at,40),body:text(m?.body,4000)})).filter(m=>m.body);
}
export function combinedBrief(brief,messages,language){
 const tag=language==='ko'?'【고객 추가 답변】':'【客户补充】';
 return [brief.trim(),...cleanMessages(messages).map(m=>tag+'\n'+m.body)].join('\n\n');
}
export function appendMessage(brief,messages,value,language){
 const body=text(value,4000), prior=cleanMessages(messages);
 if(!body||value.length>4000||prior.at(-1)?.body===body)throw Error('message');
 const updated=[...prior,{at:new Date().toISOString(),body}];
 if(updated.length>100||combinedBrief(brief,updated,language).length>MAX_BRIEF)throw Error('limit');
 return updated;
}
export function updateQuestions(previous,priorReport,questions){
 const old=new Set(list(priorReport?.gaps).map(g=>g.question.trim()));
 const items=previous.split('\n').map(x=>x.trim()).filter(x=>x&&!old.has(x));
 const result=[...new Set([...items,...questions])].join('\n');
 if(result.length>10000)throw Error('limit');
 return result;
}
// A changed reply cannot mark a job complete. Keep manual edits and explicit
// follow-up decisions. A previously verified answer needs review only if changed.
export function reconcileTasks(existing,incoming,facts,uid,previousFacts=[]){
 const changed=f=>!previousFacts.some(old=>old.topic===f.topic&&old.evidence===f.evidence&&!!old.pending===!!f.pending);
 const overrides=existing.filter(t=>t.origin!=='ai');
 const old=existing.filter(t=>t.origin==='ai');
 const match=(a,b)=>a.topic&&b.topic?a.topic===b.topic:a.title===b.title;
 const rows=[];
 for(const t of incoming){
  if([...rows,...overrides].some(x=>match(t,x)))continue;
  const prev=old.find(x=>match(t,x));
  const item={id:prev?.id||uid(),title:t.title,reason:t.reason,origin:'ai',due:prev?.due||'',priority:prev?.priority||t.priority,...taskMeta(t)};
  if(prev){
   const status=stateOf(prev);
   if(status==='paused'||(status==='waiting'&&item.state==='open'&&item.group==='client'))setFollowup(item,status);
   else if(status==='confirmed'||status==='review'){
    const unchanged=prev.group==='client'&&prev.reason===item.reason&&!facts.some(f=>f.topic===item.topic&&changed(f));
    setFollowup(item,unchanged?status:'review');
   }
  }
  rows.push(item);
 }
 for(const prev of old){
  if(rows.some(t=>match(prev,t)))continue;
  const f=facts.find(x=>x.topic===prev.topic&&!x.pending);
  if(f||['paused','confirmed','waiting','review'].includes(stateOf(prev))){
   const item={...prev};
   if(f&&stateOf(prev)!=='paused'){
    item.reason=f.detail;
    if(stateOf(prev)!=='confirmed'||changed(f))setFollowup(item,'review');
   }
   rows.push(item);
  }
 }
 const merged=[...overrides,...rows];
 if(merged.length>100)throw Error('limit');
 return merged;
}
