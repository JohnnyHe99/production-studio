import test from 'node:test';
import assert from 'node:assert/strict';
import {STORE_KEY,emptyDraft,commitDraft,readStore,changeStore,mergeBackup,finances,validateDraft,safeURL,rankedTasks} from '../dist/model.mjs';
const memory=()=>{const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
function draft(){return {...emptyDraft(),name:'真实项目',brief:'客户的原始需求',tasks:[{id:'task-a',title:'确认拍摄日',done:false,priority:1,due:'2026-12-04'}],deliverables:[{id:'video-a',title:'主片',seconds:30,aspect:'9:16'}]};}
test('creation survives a fresh read and duplicate confirmation is idempotent',()=>{const store=memory(),d=draft();commitDraft(store,d);commitDraft(store,d);assert.equal(readStore(store).projects.length,1);assert.equal(readStore(store).projects[0].brief,d.brief);});
test('task completion never changes project stage, acceptance or finances',()=>{const store=memory(),d=draft();commitDraft(store,d);changeStore(store,s=>{s.projects[0].tasks[0].done=true;});const p=readStore(store).projects[0];assert.equal(p.stage,'requirements');assert.equal(p.deliverables[0].accepted,false);assert.equal(p.finance.contract,null);assert.equal(p.tasks[0].done,true);});
test('budget cap is not contract income and unknown differs from zero',()=>{const store=memory(),d={...draft(),clientCap:20000};commitDraft(store,d);const p=readStore(store).projects[0];assert.equal(finances(p).profit,null);p.finance.contract=30000;p.finance.cost=0;p.finance.received=0;p.finance.paid=1000;assert.deepEqual(finances(p),{profit:30000,balance:30000,cash:-1000});});
test('invalid dates and URLs block confirmation',()=>{const d=draft();d.reviewDate='2026-12-20';d.deliveryDate='2026-12-18';assert.equal(validateDraft(d),'dateOrder');d.reviewDate='';d.referenceText='javascript:alert(1)';assert.equal(validateDraft(d),'badUrl');assert.equal(safeURL('data:text/html,test'),null);});
test('import merges new ids and preserves edited versions',()=>{const store=memory(),d=draft();commitDraft(store,d);const backup=readStore(store);changeStore(store,s=>{s.projects[0].name='手动修改后';});mergeBackup(store,backup);assert.equal(readStore(store).projects[0].name,'手动修改后');assert.equal(readStore(store).projects.length,1);});
test('corrupt storage and failed writes cannot masquerade as a saved project',()=>{const store=memory();store.setItem(STORE_KEY,'corrupt');assert.throws(()=>commitDraft(store,draft()));assert.equal(store.getItem(STORE_KEY),'corrupt');const denied={getItem:()=>null,setItem:()=>{throw new Error('QuotaExceededError');}};assert.throws(()=>commitDraft(denied,draft()));});
test('archived and completed work do not appear in homepage priorities',()=>{const store=memory();commitDraft(store,draft());const p=readStore(store).projects[0];p.phase='execution';assert.equal(rankedTasks([p]).length,1);p.stage='archived';assert.equal(rankedTasks([p]).length,0);p.stage='planning';p.tasks[0].done=true;assert.equal(rankedTasks([p]).length,0);});

test('revising an approved version or returning to editing requires fresh approval',async()=>{
 const {reviseDeliverable}=await import('../dist/model.mjs');
 const approved={id:'video-a',title:'主片',version:'v1',status:'delivery',accepted:true};
 for(const changes of [{version:'v2'},{version:''},{status:'editing'}]){
  const changed=reviseDeliverable(approved,{...changes,accepted:true});
  assert.equal(changed.accepted,false);assert.equal(changed.needsReacceptance,true);
 }
 const unchanged=reviseDeliverable(approved,{version:' v1 ',title:'新标题',platform:'B站',status:'review'});
 assert.equal(unchanged.accepted,true);assert.equal(unchanged.needsReacceptance,false);
 assert.equal(reviseDeliverable({...approved,status:'editing'},{status:'editing'}).accepted,true);
 assert.equal(reviseDeliverable({...approved,accepted:false},{version:'v2'}).needsReacceptance,false);
});
test('reapproval reminder survives storage and backup; explicit fresh approval clears it',async()=>{
 const {reviseDeliverable}=await import('../dist/model.mjs');
 const store=memory();commitDraft(store,draft());
 changeStore(store,s=>Object.assign(s.projects[0].deliverables[0],{version:'v1',status:'delivery',accepted:true}));
 changeStore(store,s=>{const v=s.projects[0].deliverables[0];Object.assign(v,reviseDeliverable(v,{version:'v2',accepted:true}));});
 const backup=readStore(store),fresh=memory();mergeBackup(fresh,backup);
 const revised=readStore(fresh).projects[0].deliverables[0];assert.equal(revised.accepted,false);assert.equal(revised.needsReacceptance,true);
 assert.equal(reviseDeliverable(revised,{title:'更新标题'}).needsReacceptance,true);
 changeStore(fresh,s=>{const v=s.projects[0].deliverables[0];Object.assign(v,reviseDeliverable(v,{accepted:true}));});
 const accepted=readStore(fresh).projects[0].deliverables[0];assert.equal(accepted.accepted,true);assert.equal(accepted.needsReacceptance,false);
 assert.equal(readStore(store).projects[0].tasks[0].done,false);assert.equal(readStore(store).projects[0].stage,'requirements');
});

test('deletion removes only the chosen id and its records, preserving drafts and allowing backup restore',async()=>{
 const {removeProject,DRAFT_KEY}=await import('../dist/model.mjs');
 const store=memory(),first=draft(),second=draft();commitDraft(store,first);commitDraft(store,second);
 changeStore(store,s=>{s.projects.find(p=>p.id===first.id).finance.contract=100000;});
 store.setItem(DRAFT_KEY,'pending draft');const backup=readStore(store),kept=backup.projects.find(p=>p.id===second.id);
 removeProject(store,first.id);assert.deepEqual(readStore(store).projects,[kept]);assert.equal(store.getItem(DRAFT_KEY),'pending draft');assert.equal(rankedTasks(readStore(store).projects).length,0);
 assert.throws(()=>removeProject(store,'missing'));assert.deepEqual(readStore(store).projects,[kept]);
 mergeBackup(store,backup);assert.equal(readStore(store).projects.length,2);assert.deepEqual(readStore(store).projects.find(p=>p.id===first.id),backup.projects.find(p=>p.id===first.id));
});
test('a failed deletion write retains the entire saved project',async()=>{
 const {removeProject}=await import('../dist/model.mjs');
 const store=memory(),d=draft();commitDraft(store,d);const before=store.getItem(STORE_KEY);
 const denied={getItem:store.getItem,setItem:()=>{throw new Error('QuotaExceededError');}};
 assert.throws(()=>removeProject(denied,d.id));assert.equal(store.getItem(STORE_KEY),before);
});
