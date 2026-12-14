import {normalizeAIRun,uid} from './model.mjs';
import {requirementSnapshot,invalidateRequirements,activeInquiry} from './business.mjs';
import {appendMessage,combinedBrief,reconcileTasks,cleanOutreach,updateQuestions} from './followup.mjs';

// Adopt a new client message only after preview. Existing delivery rows, manual
// requirements, production, approvals and financial records are not AI inputs.
export function adoptMessage(p,{message,language,result,revision}){
 if(!activeInquiry(p)||revision!==p.business.revision)throw Error('inactive');
 const before=requirementSnapshot(p),b=p.business;
 const messages=appendMessage(p.brief,b.messages,message,language);
 const outreach=cleanOutreach(result?.plan?.outreach);
 const run=normalizeAIRun(result?.run);
 if(!outreach?.zh||!outreach.ko||!run?.report||!Array.isArray(result?.plan?.businessTasks))throw Error('invalid');
 if(outreach.facts.some(f=>!combinedBrief(p.brief,messages,language).includes(f.evidence)))throw Error('invalid');
 const questions=updateQuestions(p.unresolved,p.aiRun?.report,run.report.gaps.map(g=>g.question));
 const tasks=reconcileTasks(b.tasks||[],result.plan.businessTasks,outreach.facts,uid,b.outreach?.facts);
 b.messages=messages;b.outreach=outreach;b.tasks=tasks;
 p.unresolved=questions;
 p.aiRun={...run,acceptedAt:new Date().toISOString()};
 invalidateRequirements(p,before);
}
