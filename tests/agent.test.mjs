import test from 'node:test';
import assert from 'node:assert/strict';
import {runAgent,validatePlan,parseInput,handleAPI} from '../worker/agent.mjs';
import {mergePlan} from '../dist/agent-ui.mjs';
import {emptyDraft,fromDraft} from '../dist/model.mjs';
const input=parseInput({brief:'制作30秒主片一条，9:16。拍摄日期待确认。',language:'zh'});
const plan=()=>({summary:'主片拍摄计划',deliverables:[{title:'主片',seconds:30,aspect:'9:16',platform:null,evidence:'制作30秒主片一条，9:16。'}],tasks:[{title:'确认拍摄日期',due:null,priority:1,reason:'原文说拍摄日期待确认'}],questions:['拍摄地点在哪里？']});
const call=p=>({status:'completed',id:'fixture-call',output:[{type:'function_call',name:'validate_production_plan',call_id:'call_fixture',arguments:JSON.stringify(p)}],usage:{input_tokens:100,output_tokens:200}});
const final=p=>({status:'completed',id:'fixture-final',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(p)}]}],usage:{input_tokens:200,output_tokens:300}});
function mockAPI(sequence){const bodies=[];return {bodies,fetchImpl:async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');bodies.push(JSON.parse(options.body));assert.ok(sequence.length,'no excess API retries');return Response.json(sequence.shift());}};}
const env={OPENAI_API_KEY:'test-only-not-a-real-key'};
const req=(body=input,origin='https://studio.test')=>new Request('https://studio.test/api/agent/plan',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
test('agent calls a real local validation tool and passes its result back before finalizing',async()=>{
 const api=mockAPI([call(plan()),final(plan())]);const result=await runAgent(input,env,api);
 assert.equal(result.plan.deliverables.length,1);assert.equal(result.run.toolChecks,1);assert.deepEqual(result.run.usage,{inputTokens:300,outputTokens:500});
 assert.equal(api.bodies.length,2);assert.equal(api.bodies[0].store,false);assert.equal(api.bodies[0].tool_choice.name,'validate_production_plan');
 const tool=api.bodies[1].input.find(x=>x.type==='function_call_output');assert.equal(JSON.parse(tool.output).valid,true);
 assert.ok(api.bodies.every(x=>x.max_output_tokens===5000&&x.parallel_tool_calls===false));
});
test('tool findings are fed back for correction, capped at three turns',async()=>{
 const wrong=plan();wrong.tasks[0].due='2027-01-01';const api=mockAPI([call(wrong),call(plan()),final(plan())]);
 const result=await runAgent(input,env,api);assert.equal(result.run.toolChecks,2);assert.equal(result.run.trace[0].valid,false);assert.equal(result.plan.tasks[0].due,null);
 assert.match(JSON.stringify(api.bodies[1].input),/not explicitly supplied/);assert.equal(api.bodies[2].tool_choice,'none');
});
test('grounding catches invented duration, aspect, evidence, date and duplicate titles',()=>{
 const wrong=plan();wrong.deliverables[0].seconds=60;wrong.deliverables[0].aspect='16:9';wrong.tasks[0].due='2026-02-30';
 const checked=validatePlan(wrong,input);assert.equal(checked.valid,false);assert.equal(checked.issues.length,3);
 wrong.deliverables[0].evidence='invented';wrong.deliverables.push({...wrong.deliverables[0]});assert.ok(validatePlan(wrong,input).issues.some(x=>x.includes('unique')));
 const empty={summary:'需要补充需求',deliverables:[],tasks:[],questions:['需要几条视频？']};assert.equal(validatePlan(empty,input).valid,true);
});
test('schema rejects extra financial fields and wrong types',()=>{
 const p=plan();p.contract=30000;assert.equal(validatePlan(p,input).valid,false);delete p.contract;p.tasks[0].priority='1';assert.equal(validatePlan(p,input).valid,false);
 p.tasks[0].priority=1;p.deliverables[0].seconds=30.5;assert.equal(validatePlan(p,input).valid,false);
});
test('rejects final output without tool call, malformed output, refusal and incomplete output',async()=>{
 await assert.rejects(runAgent(input,env,mockAPI([final(plan())])),/INVALID_RESPONSE/);
 await assert.rejects(runAgent(input,env,mockAPI([call(plan()),final({...plan(),contract:123})])),/INVALID_PLAN/);
 await assert.rejects(runAgent(input,env,mockAPI([{status:'completed',output:[{type:'message',content:[{type:'refusal',refusal:'cannot'}]}]}])),/REFUSED/);
 await assert.rejects(runAgent(input,env,mockAPI([{status:'incomplete',output:[]}])),/INCOMPLETE_RESPONSE/);
});
test('API errors are redacted and never automatically retried',async()=>{
 let calls=0;const fetchImpl=async()=>{calls++;return Response.json({error:{message:'secret-upstream-detail'}},{status:429});};
 const response=await handleAPI(req(),env,{fetchImpl});assert.equal(response.status,429);assert.equal(calls,1);assert.deepEqual(await response.json(),{error:{code:'QUOTA_OR_RATE_LIMIT'}});
});
test('missing key and invalid origin never contact OpenAI; status never exposes key',async()=>{
 const fetchImpl=()=>{throw Error('must not call upstream');};assert.equal((await handleAPI(req(),{},{fetchImpl})).status,503);assert.equal((await handleAPI(req(input,'https://attacker.test'),env,{fetchImpl})).status,403);
 const status=await handleAPI(new Request('https://studio.test/api/agent/status'),env);const text=await status.text();assert.ok(text.includes('true'));assert.ok(!text.includes(env.OPENAI_API_KEY));
});
test('input bounds and dates are validated before upstream calls',async()=>{
 assert.throws(()=>parseInput({brief:'x'.repeat(8001)}),/INVALID_INPUT/);assert.throws(()=>parseInput({brief:'test',reviewDate:'2026-12-17',deliveryDate:'2026-12-16'}),/INVALID_INPUT/);
 const response=await handleAPI(req({brief:'x'.repeat(41000)}),env,{fetchImpl:()=>{throw Error('unexpected');}});assert.equal(response.status,413);
});
test('adopting AI merges rather than replacing manual entries and preserves budget and approvals',()=>{
 const d=emptyDraft();d.name='测试';d.brief=input.brief;d.clientCap='20000';d.deliverables=[{id:'manual',title:'主片',seconds:45,aspect:'16:9',platform:'客户指定'}];d.tasks=[];d.unresolved='客户自己的问题';
 const original=structuredClone(d);const result={plan:plan(),run:{model:'test-fixture',toolChecks:1,usage:{inputTokens:1,outputTokens:2}}};
 const merged=mergePlan(d,result,()=>crypto.randomUUID());assert.deepEqual(d,original);assert.equal(merged.deliverables.length,1);assert.equal(merged.deliverables[0].seconds,45);assert.equal(merged.clientCap,'20000');assert.match(merged.unresolved,/客户自己的问题/);
 const persisted=fromDraft(merged);assert.equal(persisted.finance.contract,null);assert.equal(persisted.deliverables[0].accepted,false);assert.equal(persisted.tasks[0].origin,'ai');assert.equal(persisted.aiRun.model,'test-fixture');
 const again=mergePlan(merged,result,()=>crypto.randomUUID());assert.equal(again.tasks.length,1);
});
