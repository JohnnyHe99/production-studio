import test from 'node:test';
import assert from 'node:assert/strict';
import {runAgent,validatePlan,parseInput,handleAPI} from '../worker/agent.mjs';
import {mergePlan} from '../dist/agent-ui.mjs';
import {emptyDraft,fromDraft} from '../dist/model.mjs';
const input=parseInput({brief:'制作30秒主片一条，9:16。拍摄日期待确认。',language:'zh'});
const intake=()=>({facts:[],replyZh:'请问您希望什么时候交付？',replyKo:'언제까지 필요하신가요?',recommendation:'内部核算棚时',tradeoff:'比较截帧和另拍',needBrief:false,needReference:false,needBudget:false,division:null,purpose:null,needCoverMethod:false,costDrivers:'场地、摄影器材'});
const plan=()=>({intake:intake(),summary:'主片拍摄计划',otherDeliverables:[],deliverables:[{title:'主片',scope:'requested',seconds:30,aspect:'9:16',platform:null,evidence:'制作30秒主片一条，9:16。'}],tasks:[{title:'确认拍摄日期',due:null,priority:1,reason:'原文说拍摄日期待确认'}],risks:[],questions:[{gap:'拍摄地点',effect:'cost',question:'拍摄地点在哪里？'}]});
const call=p=>({status:'completed',id:'fixture-call',output:[{type:'function_call',name:'validate_production_plan',call_id:'call_fixture',arguments:JSON.stringify(p)}],usage:{input_tokens:100,output_tokens:200}});
const final=p=>({status:'completed',id:'fixture-final',output:[{type:'message',content:[{type:'output_text',text:JSON.stringify(p)}]}],usage:{input_tokens:200,output_tokens:300}});
function mockAPI(sequence){const bodies=[];return {bodies,fetchImpl:async(url,options)=>{assert.equal(url,'https://api.openai.com/v1/responses');bodies.push(JSON.parse(options.body));assert.ok(sequence.length,'no excess API retries');return Response.json(sequence.shift());}};}
const env={OPENAI_API_KEY:'mock-v19'};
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
 const empty={intake:intake(),summary:'需要补充需求',otherDeliverables:[],deliverables:[],tasks:[],risks:[],questions:[{gap:'视频数量',effect:'scope',question:'需要几条视频？'}]};assert.equal(validatePlan(empty,input).valid,true);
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
 assert.throws(()=>parseInput({brief:'x'.repeat(32001)}),/INVALID_INPUT/);assert.throws(()=>parseInput({brief:'test',reviewDate:'2026-12-17',deliveryDate:'2026-12-16'}),/INVALID_INPUT/);
 const response=await handleAPI(req({brief:'x'.repeat(140000)}),env,{fetchImpl:()=>{throw Error('unexpected');}});assert.equal(response.status,413);
});
test('adopting AI merges rather than replacing manual entries and preserves budget and approvals',()=>{
 const d=emptyDraft();d.name='测试';d.brief=input.brief;d.clientCap='20000';d.deliverables=[{id:'manual',title:'主片',seconds:45,aspect:'16:9',platform:'客户指定'}];d.tasks=[];d.unresolved='客户自己的问题';
 const original=structuredClone(d);const result={plan:{...plan(),questions:['拍摄地点在哪里？']},run:{model:'test-fixture',toolChecks:1,usage:{inputTokens:1,outputTokens:2}}};
 const merged=mergePlan(d,result,()=>crypto.randomUUID());assert.deepEqual(d,original);assert.equal(merged.deliverables.length,1);assert.equal(merged.deliverables[0].seconds,45);assert.equal(merged.clientCap,'20000');assert.match(merged.unresolved,/客户自己的问题/);
 const persisted=fromDraft(merged);assert.equal(persisted.finance.contract,null);assert.equal(persisted.deliverables[0].accepted,false);assert.equal(persisted.tasks[0].origin,'ai');assert.equal(persisted.aiRun.model,'test-fixture');
 const again=mergePlan(merged,result,()=>crypto.randomUUID());assert.equal(again.tasks.length,1);
});
test('tentative assets only become quotation questions and stills need their own evidence',async()=>{
 const p=plan();
 const brief=input.brief+' 另需两张KV，完整版暂定。';
 p.otherDeliverables=[{title:'KV',category:'still',quantity:2,quantityMax:null,evidence:'两张KV',scope:'requested'}];
 p.deliverables.push({title:'完整版',seconds:null,platform:null,aspect:null,evidence:'完整版暂定',scope:'tentative'});
 for(const language of ['zh','ko']){
  const result=await runAgent(parseInput({brief,language}),env,mockAPI([call(p),final(p)]));
  assert.deepEqual(result.plan.deliverables.map(x=>x.title),['主片']);
  assert.match(result.plan.questions[0],language==='ko'?/견적에 포함/:/纳入报价/);
  const saved=fromDraft(mergePlan({...emptyDraft(),brief,name:'A'},result,()=>crypto.randomUUID()));
  assert.equal(saved.otherDeliverables,'');assert.equal(saved.deliverables[1].category,'still');assert.equal(saved.deliverables[1].quantity,2);
  assert.match(saved.unresolved,/完整版暂定/);
  assert.equal(saved.phase,'business');
 }
 p.otherDeliverables[0].evidence='五张海报';
 assert.equal(validatePlan(p,{brief}).valid,false);
});
test('32k multilingual text and questions survive the draft and storage path',()=>{
 const brief='한字'.repeat(15999)+'结尾';
 assert.equal(parseInput({brief}).brief,brief);
 const unresolved='待确认\n'.repeat(1500).trim();
 const project=fromDraft({...emptyDraft(),name:'B',brief,unresolved});
 assert.equal(project.brief,brief);
 assert.equal(project.unresolved,unresolved);
});
test('video-only totals trigger a tool review and a visible reconciliation question, without fabricating rows',async()=>{
 const brief='V I D E O A S S E T S * 2\n'+input.brief+'\nSTILL ASSETS * 8\nTTL: 8';
 const result=await runAgent({brief,language:'zh'},env,mockAPI([call(plan()),final(plan())]));
 assert.equal(result.plan.deliverables.length,1);
 assert.match(result.plan.questions[0],/原文标注 2 条视频，当前清单列出 1 条/);
 assert.equal(validatePlan(plan(),{brief:brief.replace('* 2','* 1')}).review,undefined);
 assert.equal(validatePlan(plan(),{brief:'TTL:7\n'+input.brief}).review,undefined);
});

const postAsset=(kind,body,origin='https://studio.test')=>new Request('https://studio.test/api/agent/'+kind,{
 method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)
});
test('reference-only observations cannot establish a video, photo, date or number of deliverables',async()=>{
 const fixture={...input,brief:'[REF] '+input.brief+'\n[REF] 交付视频：5\n[REF] 2027-01-03'};
 const p=plan();
 p.tasks[0].due='2027-01-03';
 p.otherDeliverables.push({title:'额外材料',category:'other',quantity:null,quantityMax:null,scope:'requested',evidence:'拍摄日期待确认。'});
 assert.ok(validatePlan(p,fixture).issues.length>=4);
 const blank={...plan(),deliverables:[],tasks:[],questions:[{gap:'交付内容',effect:'scope',question:'需要交付哪些内容？'}]};
 const result=await runAgent(fixture,env,mockAPI([call(blank),final(blank)]));
 assert.deepEqual(result.plan.questions,blank.questions.map(x=>x.question));
 assert.equal(result.run.report.status,'hold');
 assert.ok(validatePlan(plan(),{...input,brief:'[OCR] PDF 3\n'+input.brief}).valid);
});
test('vision passes only bounded inline JPEGs to the model in order and rejects partial results',async()=>{
 const body={language:'ko',mode:'storyboard',images:['data:image/jpeg;base64,/9j/AAAA']};
 const item={index:1,visual:'외경',transcript:'01',shots:'산 전경',questions:'촬영 장소는?',uncertain:''};
 const api=mockAPI([final({items:[item]}),final({items:[]}),{status:'completed',output:[{type:'message',content:[{type:'refusal'}]}]}]);
 const send=(data=body)=>handleAPI(postAsset('vision',data),env,api);
 assert.equal((await handleAPI(postAsset('vision',body,'https://other.test'),env,api)).status,403);
 assert.equal((await handleAPI(postAsset('vision',body),{},api)).status,503);
 for(const images of [[],Array(7).fill(body.images[0]),['https://example.invalid/file.jpeg'],[body.images[0]+'x'.repeat(1450000)]]){
  assert.equal((await send({...body,images})).status,400);
 }
 const visual=await (await send()).json();assert.deepEqual(visual.items,[item]);assert.equal(visual.metrics.estimatedUSD,0.0017);
 assert.equal(api.bodies[0].store,false);
 assert.equal(api.bodies[0].input[1].content[1].image_url,body.images[0]);
 assert.match(api.bodies[0].input[1].content[0].text,/Korean/);
 assert.equal((await (await send()).json()).error.code,'INVALID_RESPONSE');
 assert.equal((await (await send()).json()).error.code,'REFUSED');
});
test('Feishu explicit opt-in, only readable docs, no arbitrary URL fetch or token in result',async()=>{
 const calls=[];
 const answers=[{code:0,tenant_access_token:'fake-token'},{data:{node:{obj_type:'docx',obj_token:'SampleDoc'}}},{code:0,data:{content:'获准的需求'}},{code:0,tenant_access_token:'fake-token'},{code:403}];
 const mock={fetchImpl:async(url,options)=>{calls.push({url,options});return Response.json(answers.shift())}};
 const get=async(url,settings={})=>(await handleAPI(postAsset('reference',{url}),settings,mock)).json();
 const link='https://example.feishu.cn/wiki/ExampleId?ignored=sensitive';
 const config={FEISHU_APP_ID:'fixture',FEISHU_APP_SECRET:'dummy'};
 for(const url of ['https://example.com/page','https://feishu.cn.example.org/docx/Example','https://bilibili.com@other.test/video/BV0000000000/']){
  assert.equal((await get(url,config)).reason,'unsupported');
 }
 assert.equal((await get(link)).reason,'setup');
 assert.equal(calls.length,0);
 assert.deepEqual(await get(link,config),{kind:'feishu',text:'获准的需求'});
 assert.equal(calls.length,3);
 assert.ok(calls.every(({url,options})=>url.startsWith('https://open.feishu.cn/open-apis/')&&!url.includes('sensitive')&&options.redirect==='error'));
 assert.equal(calls[2].options.headers.Authorization,'Bearer fake-token');
 assert.equal((await get('https://sample.feishu.cn/docx/Example',config)).reason,'denied');
});
test('public video metadata and sampled preview frames are distinct, restricted links have a fallback',async()=>{
 const id='BV0000000000';
 const data={bvid:id,cid:50,title:'fixture',duration:180,pic:'https://example.org/image.jpg'};
 const sheet={img_x_len:5,img_y_len:4,image:['//bimp.hdslb.com/videoshotpvhdboss/test.jpg'],index:Array.from({length:20},(_,i)=>i*8)};
 const mock=(...rows)=>({fetchImpl:async()=>Response.json(rows.shift())});
 const read=async(api)=>(await handleAPI(postAsset('reference',{url:'https://www.bilibili.com/video/'+id+'/'}),{},api)).json();
 const result=await read(mock({code:0,data},{code:0,data:sheet}));
 assert.equal(result.frames.length,12);
 assert.equal(result.cover,'');
 assert.deepEqual([result.frames.at(-1).x,result.frames.at(-1).y,result.frames.at(-1).time],[4,3,152]);
 assert.deepEqual((await read(mock({code:0,data},{code:403}))).frames,[]);
 assert.equal((await read(mock({code:403}))).reason,'unavailable');
});

test('deep analysis uses Astra Max across tool turns and does not leak client mode or accept arbitrary models',async()=>{
 const api=mockAPI([call(plan()),final(plan())]);
 const response=await handleAPI(req({...input,mode:'deep',model:'unsupported'}),env,api);
 assert.equal(response.status,200);
 const result=await response.json();
 assert.equal(result.run.model,'gpt-6.3-astra');
 assert.equal(result.run.effort,'max');
 assert.equal(api.bodies.length,1);
 assert.ok(api.bodies.every(b=>b.stream&&b.model==='gpt-6.3-astra'&&b.reasoning.effort==='max'&&!b.store&&b.max_output_tokens===22000));
 assert.equal(JSON.parse(api.bodies[0].input[1].content).mode,undefined);
 assert.throws(()=>parseInput({...input,mode:'ultra'}),/INVALID_INPUT/);
 const standard=mockAPI([call(plan()),final(plan())]);
 await runAgent(input,env,standard);
 assert.ok(standard.bodies.every(b=>b.model==='gpt-6.1-terra'&&b.reasoning.effort==='low'));
});
const assess=async (p,brief=input.brief,language='zh')=>runAgent(parseInput({brief,language}),env,mockAPI([call(p),final(p)]));
test('quotation status respects definite scope, uncertain versions, specification gaps and conflicts',async()=>{
 const p=plan();
 p.questions=[];
 assert.equal((await assess(p)).run.report.status,'estimate');
 p.deliverables[0].platform='小红书';
 const brief=input.brief+'小红书。';
 const ready=await assess(p,brief);
 assert.equal(ready.run.report.status,'draft');
 assert.equal(ready.run.report.risks.length,0);
 assert.equal((await assess(p,'交付视频：2\n'+brief)).run.report.status,'hold');
 p.otherDeliverables=[{title:'预告海报',category:'still',quantity:1,quantityMax:null,scope:'tentative',evidence:'海报暂定'}];
 const estimate=await assess(p,brief+'海报暂定');
 assert.equal(estimate.run.report.other,0);
 assert.equal(estimate.run.report.status,'estimate');
 assert.match(estimate.plan.questions[0],/是否也要纳入报价/);
 p.deliverables=[];
 assert.equal((await assess(p,brief+'海报暂定','ko')).run.report.status,'hold');
});
test('prioritize blockers and persist a bounded snapshot without confirming quote or production',async()=>{
 const p=plan();
 p.questions.push({gap:'客户分工',effect:'scope',question:'谁负责拍摄？'});
 p.risks.push({effect:'cost',issue:'档期冲突',impact:'可能产生改期费用',action:'确认拍摄日期',evidence:'拍摄日期待确认'});
 const result=await assess(p);
 assert.equal(result.run.report.status,'hold');
 assert.equal(result.run.report.gaps[0].gap,'客户分工');
 assert.equal(result.plan.questions[0],'谁负责拍摄？');
 const d=mergePlan({...emptyDraft(),name:'Mock',brief:input.brief},result,()=>crypto.randomUUID());
 assert.equal(d.unresolved,'谁负责拍摄？\n拍摄地点在哪里？');
 const project=fromDraft(d);
 assert.deepEqual(project.aiRun.report,result.run.report);
 assert.equal(project.business.confirmedRevision,0);
 assert.equal(project.business.quotes.length,0);
 assert.equal(project.phase,'business');
 p.risks[0].evidence='不存在的证据';
 assert.equal(validatePlan(p,input).valid,false);
 p.risks[0].evidence='';p.risks[0].action=' ';
 assert.equal(validatePlan(p,input).valid,false);
});
test('a cost exposure alone precludes a firm draft, a scope risk takes precedence',async()=>{
 const p=plan();p.deliverables[0].platform='TV';p.questions=[];
 const r={effect:'cost',issue:'档期未定',impact:'影响价格',action:'核实档期',evidence:'拍摄日期待确认'};
 p.risks=[r];
 assert.equal((await assess(p,input.brief+' TV')).run.report.status,'estimate');
 p.risks.push({...r,issue:'执行范围未定',effect:'scope',evidence:''});
 const result=await assess(p,input.brief+' TV');
 assert.equal(result.run.report.status,'hold');
 assert.equal(result.run.report.risks[0].effect,'scope');
});

import {meter} from '../worker/meter.mjs';
import {metricsHTML} from '../dist/report.mjs';
test('pricing counts cache reads, writes and reasoning once, and flags missing usage',()=>{
 const m=meter();
 for(const [input,cached,write,output] of [[4387,0,4253,1646],[6085,4384,1698,1623]]){
  m.begin();m.record({usage:{input_tokens:input,input_tokens_details:{cached_tokens:cached,cache_write_tokens:write,cache_write_tokens_details:{ttl_30m_tokens:write,ttl_12h_tokens:0}},output_tokens:output,output_tokens_details:{reasoning_tokens:81}}},'gpt-6.1-terra');
 }
 assert.equal(m.snapshot().estimatedUSD,0.02413995);
 m.begin();
 assert.equal(m.snapshot().partial,true);
 assert.match(metricsHTML(m.snapshot(),'ko'),/일부 사용량/);
 m.record({usage:{input_tokens:23,output_tokens:5}},'no-rate');
 assert.equal(m.snapshot().estimatedUSD,null);
 assert.match(metricsHTML(m.snapshot(),'zh'),/暂无法估算/);
});
test('deep stream skips duplicate call, validates repairs, never emits raw events',async()=>{
 const invalid=plan();invalid.deliverables[0].evidence='unsupported';
 let n=0;
 const fetchImpl=async()=>{
  const answer=call(n++?plan():invalid);
  const events='data: '+JSON.stringify({type:'response.created',extra:'private'})+'\r\n\r\ndata: '+JSON.stringify({type:'response.completed',response:answer})+'\n\n';
  return new Response(events,{headers:{'content-type':'text/event-stream'}});
 };
 const r=req({...input,mode:'deep'});
 r.headers.set('X-Analysis-Progress','1');
 const text=await (await handleAPI(r,env,{fetchImpl})).text();
 assert.ok(text.startsWith('\n'));assert.doesNotMatch(text,/private|unsupported/);
 const result=JSON.parse(text);
 assert.equal(n,2);assert.equal(result.run.toolChecks,2);
 assert.equal(result.run.metrics.estimatedUSD,0.0176);
 assert.equal(result.run.metrics.partial,false);
 assert.ok(result.run.metrics.elapsedMs>=0);
 assert.deepEqual(result.run.trace.map(x=>x.valid),[false,true]);
});
test('request abort releases streaming lock, invalid or interrupted calls cannot be adopted',async()=>{
 const r=req({...input,mode:'deep'});r.headers.set('X-Analysis-Progress','1');
 let aborted=false;
 const response=await handleAPI(r,env,{fetchImpl:async(_,opts)=>new Promise((_,reject)=>opts.signal.addEventListener('abort',()=>{aborted=true;reject(Error('aborted'))}))});
 await response.body.cancel();await new Promise(done=>setImmediate(done));assert.equal(aborted,true);
 const p=plan();p.tasks[0].due='2099-01-02';
 const next=await handleAPI(req({...input,mode:'deep'}),env,{fetchImpl:async(_,opts)=>JSON.parse(opts.body).input.length===2?Response.json(call(p)):new Response(null,{status:429})});
 const detail=await next.json();assert.equal(next.status,429);assert.equal(detail.metrics.partial,true);assert.equal(detail.plan,undefined);
});
test('still-only requests do not get fabricated film questions and typed counts survive adoption',async()=>{
 const single={...plan(),deliverables:[],tasks:[],questions:[],otherDeliverables:[{title:'KV',scope:'requested',category:'still',quantity:2,quantityMax:null,evidence:'KV x 2'}]};
 const result=await assess(single,'KV x 2','ko');
 assert.equal(result.run.report.status,'draft');assert.equal(result.plan.questions.length,0);
 const d=mergePlan({...emptyDraft(),brief:'KV x 2',name:'test'},result,crypto.randomUUID.bind(crypto));
 const saved=fromDraft(d);assert.equal(saved.aiRun.metrics.estimatedUSD,0.0028);assert.equal(saved.deliverables[0].category,'still');
 single.otherDeliverables[0].quantityMax=1;
 assert.equal(validatePlan(single,{brief:'KV x 2'}).valid,false);
});

test('deep estimate includes long cache writes and rejects unsupported service tiers',()=>{
 const result={model:'gpt-6.3-astra-2026-12-01',usage:{input_tokens:2000,input_tokens_details:{
  cached_tokens:500,cache_write_tokens:1000,cache_write_tokens_details:{ttl_30m_tokens:400,ttl_12h_tokens:600}
 },output_tokens:50}};
 const m=meter();m.begin();m.record(result);
 assert.equal(m.snapshot().estimatedUSD,0.0222);
 m.begin();m.record({...result,service_tier:'priority'});
 assert.equal(m.snapshot().estimatedUSD,null);
});

import {agentInput} from '../dist/agent-ui.mjs';
import {rankedTasks,normalizeStore} from '../dist/model.mjs';
import {nextFollowup} from '../dist/business.mjs';
test('first-contact questions lead in both languages, business actions stay out of production',async()=>{
 for(const ko of [false,true]){
  const lang=ko?'ko':'zh',p=plan();
  p.intake={...intake(),needBrief:true,needReference:true,needBudget:true,division:ko?'누가 맡나요?':'由谁负责？',purpose:ko?'어떤 목적이신가요?':'目标是什么？',needCoverMethod:true};
  const result=await assess(p,input.brief,lang),{plan:out,run}=result;
  assert.deepEqual(run.report.gaps.slice(0,4).map(g=>g.gap),ko?['상세 브리프','레퍼런스 영상','예산 범위','제작 분담']:['详细 Brief','参考视频','预算区间','制作分工']);
  assert.equal(run.report.status,'hold');
  assert.equal(out.questions[3],p.intake.division);
  assert.match(out.questions[5],ko?/별도 촬영/:/单独拍摄/);
  assert.equal(out.businessTasks.length,10);
  assert.equal(out.tasks.length,1);
  const d={...emptyDraft(),brief:input.brief,name:'Inquiry'};
  delete d.businessTasks; // old browser draft
  const adopted=mergePlan(mergePlan(d,result,()=>crypto.randomUUID()),result,()=>crypto.randomUUID());
  assert.equal(adopted.businessTasks.length,10);
  const saved=normalizeStore({version:1,projects:[fromDraft(adopted)]}).projects[0];
  assert.equal(saved.business.tasks.length,10);
  assert.equal(nextFollowup(saved),out.businessTasks[0].title);
  saved.business.tasks[0].done=true;
  assert.equal(nextFollowup(saved),out.businessTasks[1].title);
  assert.equal(saved.business.confirmedRevision,0);
  assert.deepEqual(rankedTasks([saved]),[]);
  saved.business.nextAction='manual';
  assert.equal(nextFollowup(saved),'manual');
  saved.phase='execution';
  assert.equal(nextFollowup(saved),'');
  assert.deepEqual(rankedTasks([saved]).map(t=>t.title),[p.tasks[0].title]);
 }
});
test('flags for a budget or reference avoid repeated asks without sending field contents',async()=>{
 const draft={...emptyDraft(),brief:input.brief,clientCap:'120001',referenceText:'https://example.invalid/private'};
 const req=agentInput(draft,'zh');
 assert.equal(req.budgetProvided,true);assert.equal(req.referenceProvided,true);
 assert.doesNotMatch(JSON.stringify(req),/120001|private/);
 const p=plan();p.intake.needBudget=p.intake.needReference=true;p.questions=[];p.deliverables[0].platform='TV';
 const api=mockAPI([call(p),final(p)]);
 const out=await runAgent(parseInput(req),env,api);
 assert.deepEqual(out.plan.questions,[]);
 assert.equal(out.run.report.status,'draft');
 assert.doesNotMatch(api.bodies[0].input[1].content,/120001|private/);
 const open=await assess(p);
 assert.equal(open.plan.questions.length,2);assert.equal(open.run.report.status,'draft');
 assert.equal(open.plan.businessTasks[1].due,null);
});
