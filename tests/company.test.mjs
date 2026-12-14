import test from 'node:test';
import assert from 'node:assert/strict';
import {localDB} from '../scripts/local-company.mjs';
import {companyAPI} from '../worker/company.mjs';
import {overtime} from '../dist/crew.mjs';
import {emptyDraft,today} from '../dist/model.mjs';

const p={...emptyDraft(),id:'demo',name:'Demo',brief:'private-scope',deliverables:[{id:'film',title:'test',platform:'web'}]};
const auth={by:'tester',evidence:'test',date:today()};
const quote={amount:'2000',cost:'1567',kind:'formal',scope:'test',terms:'test',tax:'test',breakdown:'test',currency:'CNY'};
function sandbox(){
 const DB=localDB();
 async function call(user='owner',body,opts={}){
  const headers={'Content-Type':'application/json',origin:opts.origin||'https://example.test'};
  if(user){headers['oai-authenticated-user-id']=user;headers['oai-authenticated-user-email']=(opts.email||user)+'@example.test';}
  const res=await companyAPI(new Request('https://example.test'+(opts.path||'/api/company'),{headers,...(body?{method:'POST',body:JSON.stringify({actor:user==='owner'?'owner':opts.id,...body})}:{})}),{DB,STUDIO_OWNER:'owner@example.test',STUDIO_SPACE:opts.org,OPENAI_API_KEY:opts.key},opts.fetcher);
  const data=await res.json();
  assert.equal(res.status,opts.status||200,JSON.stringify(data.error));return data;
 }
 const create=()=>call('owner',{op:'create',project:p,id:p.id});
 const op=async(type,args={},status=200)=>{
  const row=(await call()).work[0];
  return call('owner',{id:p.id,rev:row.rev,op:type,...args},{status});
 };
 const invite=async(rights)=>{
  await call('owner',{op:'invite',label:'Staff',role:'assistant',email:'staff@example.test',rights});
  return (await call('staff')).me;
 };
 return {call,op,create,invite};
}
test('owner bootstrap needs the configured identity; no anonymous or cross-origin writes, invitation binds once',async()=>{
 const {call,invite}=sandbox();
 await call(null,null,{status:401});await call('staff',null,{status:403});
 await call('owner',{op:'create'},{origin:'https://another.test',status:403});
 await invite([]);await call('second',null,{email:'staff',status:403});
 await call('owner2',null,{email:'owner',status:403});
});
test('company boundaries, summary, assignment, permission revocation and conflict',async()=>{
 const {call,create,invite,op}=sandbox();await create();
 const staff=await invite(['overview','report']);
 assert.equal((await call('owner',null,{org:'another'})).work.length,0);
 await call('staff',null,{org:'another',status:403});
 const summary=(await call('staff')).work[0];assert.equal(summary.assigned,false);assert.equal(summary.p,undefined);
 await call('staff',{op:'daily',id:p.id,rev:1,f:{date:today(),done:'ok'}},{id:staff.id,status:403});
 await op('assign',{team:[staff.id]});
 const item=(await call('staff')).work[0];assert.equal(item.rev,2);assert.equal(item.p.brief,'');
 for(const action of ['finance','decision','delete','assign','permissions','biz-quote']){
  await call('staff',{op:action,id:p.id,rev:2,f:quote},{id:staff.id,status:403});
 }
 await call('staff',{op:'daily',id:p.id,rev:2,f:{date:today(),done:'ok',money:'not allowed'}},{id:staff.id});
 await op('daily',{f:{date:today(),money:'hidden amount',block:'confirm camera'}});
 const state=await call('staff');assert.equal(state.daily.length,2);assert.ok(!JSON.stringify(state).includes('hidden amount'));
 assert.equal((await call()).daily.find(d=>d.actor===staff.id).detail.money,undefined);
 await op('delete',{rev:2},409);assert.equal((await call()).work.length,1);
 await call('owner',{op:'permissions',...staff,enabled:false});
 await call('staff',null,{status:403});
 await op('delete');assert.equal((await call()).daily.length,0);
});
test('formal quotes are immutable and approval is per version, internal amounts are server-redacted',async()=>{
 const {create,call,op,invite}=sandbox();await create();
 const staff=await invite(['quote','edit']);await op('assign',{team:[staff.id]});
 await op('biz-requirements',{f:{...p,scope:'test',objective:'test',channels:'web'}});
 await op('biz-confirm-requirements',{f:auth});
 await op('biz-quote',{f:quote});
 const get=async()=>(await call('staff')).work[0];
 let v=await get(),qid=v.p.business.quotes[0].id;
 assert.equal(v.p.business.quotes[0].cost,null);assert.equal((await call()).work[0].p.business.quotes[0].cost,1567);
 await op('preview',{qid},403);
 await op('biz-accept-quote',{f:auth},403);
 await call('staff',{op:'decision',id:p.id,qid,rev:v.rev,status:'approved'},{status:403,id:staff.id});
 await op('decision',{qid,status:'returned'});await op('decision',{qid,status:'approved'},400);
 await op('biz-quote',{f:quote});v=await get();qid=v.p.business.quotes[1].id;
 await op('decision',{qid,status:'approved'});await op('preview',{qid});await op('biz-accept-quote',{f:auth});
 await op('biz-quote',{f:{...quote,amount:2400}});await op('biz-accept-quote',{f:auth},403);
 await op('biz-start',{f:auth},403);
 assert.equal((await call()).work[0].phase,'business');
});
test('report suggestions send only notes to a stub and never auto-save',async()=>{
 const {call,create}=sandbox();await create();
 const result=await call('owner',{op:'summarize',id:'demo',text:'done',lang:'ko'},{key:'stub',fetcher:async(url,init)=>{
  const body=JSON.parse(init.body);assert.equal(body.input,'done');assert.equal(body.store,false);assert.ok(!init.body.includes(p.brief));
  return Response.json({output:[{content:[{type:'output_text',text:'{"done":"완료"}'}]}]});
 }});
 assert.equal(result.draft.done,'완료');assert.equal((await call()).daily.length,0);
});
test('overtime rounds up only after base, travel shifts the start, final wrap freezes billing',()=>{
 const start='2026-01-02T08:00:00+09:00';
 const s={start,extra:0,base:12,qty:1,rate:3000000,percent:10};
 const at=(minutes)=>Date.parse(start)+minutes*60000;
 assert.equal(overtime(s,at(720)).fee,0);
 assert.equal(overtime(s,at(720)+1).fee,300000);
 assert.equal(overtime(s,at(780)).hours,1);
 assert.equal(overtime(s,at(800)).fee,600000);
 assert.equal(overtime({...s,extra:240},at(800)).hours,6);
 assert.equal(overtime({...s,end:new Date(at(800)).toISOString()},at(1000)).fee,600000);
});

test('business checklist is quote-private and never advances execution, even after approval',async()=>{
 const {call,op,invite}=sandbox();
 const project={...p,businessTasks:[{id:'b1',title:'Request a brief'}],tasks:[{id:'e1',title:'Edit film'}]};
 await call('owner',{op:'create',project,id:p.id});
 const staff=await invite(['edit']);await op('assign',{team:[staff.id]});
 const v=(await call('staff')).work[0];
 assert.equal(v.p.business.tasks,undefined);
 assert.equal(v.tasks,0);
 await call('staff',{id:p.id,rev:v.rev,op:'biz-task',item:'b1',done:true},{id:staff.id,status:403});
 await op('toggle',{item:'e1',done:true},400);
 await op('biz-task',{item:'e1',done:true},400);
 await op('biz-task',{item:'b1',done:true});
 let doc=(await call()).work[0].p;
 assert.ok(doc.business.tasks[0].done);assert.equal(doc.tasks[0].done,false);
 assert.equal(doc.business.confirmedRevision,0);assert.equal(doc.phase,'business');
 await op('biz-requirements',{f:{...p,scope:'test',objective:'test',channels:'web'}});
 await op('biz-confirm-requirements',{f:auth});await op('biz-quote',{f:quote});
 const qid=(await call()).work[0].p.business.quotes[0].id;
 await op('decision',{qid,status:'approved'});await op('biz-accept-quote',{f:auth});
 await op('biz-start',{f:{...auth,paymentNote:'fixture',scopeOK:true,paymentOK:true,startOK:true}});
 await op('biz-task',{item:'b1',done:false},403);
 await op('toggle',{item:'e1',done:true});
 const after=(await call()).work[0];
 assert.equal(after.phase,'execution');assert.equal(after.p.business.tasks[0].done,true);
 assert.equal(after.tasks,0);assert.equal(after.p.tasks.length,1);
});

test('customer updates require quote permission and preserve the original, money, execution and old quote while reopening scope',async()=>{
 const {call,op,invite}=sandbox();
 const project={...p,unresolved:'Owner note',businessTasks:[
  {id:'budget',origin:'ai',topic:'budget',title:'Budget',state:'waiting'},
  {id:'ref',origin:'ai',topic:'reference',title:'Reference'},
  {id:'manual',title:'Check vendor',group:'internal',state:'paused'}
 ],tasks:[{id:'edit',title:'Edit'}]};
 await call('owner',{op:'create',project,id:p.id});
 const staff=await invite(['edit']);await op('assign',{team:[staff.id]});
 await op('biz-requirements',{f:{...project,scope:'test',objective:'test',channels:'web'}});
 await op('biz-confirm-requirements',{f:auth});await op('biz-quote',{f:quote});
 const get=async()=> (await call()).work[0];
 const qid=(await get()).p.business.quotes[0].id;
 await op('decision',{qid,status:'approved'});await op('biz-accept-quote',{f:auth});
 await op('biz-task',{item:'ref',state:'invented'},400);
 const old=await get(),message='Rough budget. Reference later.';
 const facts=[{topic:'budget',detail:'Approximate',evidence:'Rough budget'},{topic:'reference',detail:'Later',pending:true,evidence:'Reference later'}];
 const task={title:'Await reference',topic:'reference',group:'client',state:'waiting',priority:1};
 const result={plan:{outreach:{zh:'你好',ko:'안녕하세요',facts},businessTasks:[task],tasks:[],deliverables:[]},run:{report:{status:'hold',risks:[],gaps:[{question:'When?',effect:'cost',gap:'Date'}]}}};
 const data={revision:old.p.business.revision,message,language:'zh',result};
 await call('staff',{op:'biz-message',id:p.id,rev:old.rev,...data},{id:staff.id,status:403});
 await op('biz-message',{...data,message:'Mismatch'},400);
 await op('biz-message',{...data,rev:old.rev-1},409);
 await op('biz-message',data);
 const doc=(await get()).p;
 assert.equal(doc.business.messages[0].body,message);
 assert.equal(doc.unresolved,'Owner note\nWhen?');
 assert.equal(doc.brief,project.brief);
 assert.deepEqual(doc.finance,old.p.finance);
 assert.deepEqual(doc.business.quotes,old.p.business.quotes);
 assert.equal(doc.business.revision,data.revision+1);
 assert.equal(doc.business.confirmedRevision,0);
 assert.equal(doc.business.status,'negotiating');
 assert.equal(doc.phase,'business');
 assert.deepEqual(doc.deliverables,old.p.deliverables);assert.deepEqual(doc.tasks,old.p.tasks);
 const status=id=>doc.business.tasks.find(t=>t.id===id).state;
 assert.equal(status('ref'),'waiting');assert.equal(status('budget'),'review');assert.equal(status('manual'),'paused');
 assert.ok(!JSON.stringify((await call('staff')).work).includes(message));
 await op('biz-message',{...data,revision:doc.business.revision},400);
 await op('biz-start',{f:{...auth,paymentNote:'fixture',scopeOK:true,paymentOK:true,startOK:true}},400);
 await op('biz-task',{item:'budget',state:'confirmed'});
 await op('biz-message',{...data,revision:doc.business.revision,message:'Reference arrived.',result:{plan:{outreach:{zh:'已收到',ko:'수신',facts:[facts[0],{topic:'reference',detail:'Received',evidence:'Reference arrived'}]},businessTasks:[]},run:{report:{status:'estimate',gaps:[],risks:[]}}}});
 const d=(await get()).p;
 assert.equal(d.business.messages.length,2);
 assert.equal(d.business.tasks.find(t=>t.id==='budget').state,'confirmed');
 assert.equal(d.business.tasks.find(t=>t.id==='ref').state,'review');
 assert.equal(d.unresolved,'Owner note');
});

test('AI quote configuration requires edit and quote privileges together',async()=>{
 for(const rights of [[],['quote'],['edit'],['edit','quote']]){
  const {call,invite}=sandbox(),staff=await invite(rights);
  const res=await call('staff',{brief:''},{path:'/api/agent/configurations',id:staff.id,key:'test',status:rights.length===2?400:403});
  if(rights.length===2)assert.equal(res.error.code,'INVALID_INPUT');
 }
});
