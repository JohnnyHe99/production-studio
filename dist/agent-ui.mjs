import {assetFields,categoryOf,categories,grouped,assetHeading,quantityText} from './assets.mjs';
import {reportCopy,reportHTML,technical} from './report.mjs';
import {combinedBrief,cleanOutreach,reconcileTasks,updateQuestions,taskMeta} from './followup.mjs';
import {outreachHTML,groupHTML} from './outreach-ui.mjs';
export const AI_COPY={
 zh:{title:'让制片助手整理需求',intro:'将客户原始需求、已追加的回复及已填的审阅、交付日期发送给 OpenAI，分析报价条件、缺失信息和制作风险，分别整理客户沟通、内部制片、交付清单和开工后的执行计划，起草中韩文回复。预算栏和参考链接栏只发送是否已填写。请先去除不需要发送的个人或保密信息。',generate:'用 AI 整理需求',working:'正在整理并检查需求…',cancel:'取消等待',preview:'AI 建议 · 尚未采用',apply:'采用建议并核对',dismiss:'暂不采用',merge:'采用后更新草稿，保留手动条目。补充回复并重新分析后，未编辑的 AI 条目会更新。请核对数量、规格和日期，再保存为客户需求。制作需另行确认报价与启动。',source:'原文依据',reason:'建议原因',videos:'拟交付视频',other:'其他交付说明',tasks:'制作待办 · 待你确认',questions:'报价前待确认问题',unknown:'待确认',empty:'原文没有明确的视频交付项，请先补充需求。',ready:'AI 服务已配置，点击后调用',notReady:'AI 尚未配置密钥，仍可手动填写',statusUnknown:'正在确认 AI 配置状态',statusFailed:'暂时无法确认 AI 配置状态',added:'AI 建议已补入草稿，请核对后继续。',stale:'需求已发生变化，请重新生成建议。',failed:'暂时未能完成整理。草稿已保留，可以手动继续。',unverified:'请人工核对；工具检查不等于客户确认。',errors:{NOT_CONFIGURED:'尚未配置 OpenAI 密钥。可以先手动填写，配置后再生成。',INVALID_KEY:'OpenAI 密钥未通过认证，需要更新服务端配置。',QUOTA_OR_RATE_LIMIT:'OpenAI 额度不足或请求过于频繁。没有自动重试，请检查账户后再试。',MODEL_UNAVAILABLE:'当前账户无法使用所配置的模型，需要检查模型权限。',INVALID_INPUT:'请填写客户需求，控制在 32,000 字以内，并检查日期。',INPUT_TOO_LONG:'需求内容过长，请缩短后重试。',TIMEOUT:'本次整理超时，草稿已保留。',NETWORK_ERROR:'暂时无法连接 OpenAI，草稿已保留。',BUSY:'上一项整理还在进行，请稍后再试。',REFUSED:'模型未能处理这份需求，请调整内容或手动填写。',INVALID_PLAN:'生成结果没有通过检查，请补充需求后重试或手动填写。',INCOMPLETE_RESPONSE:'生成结果不完整，请缩短需求后重试。'}},
 ko:{title:'제작 에이전트로 요청 정리',intro:'고객 원문, 추가 답변과 입력한 검토·납품일을 OpenAI에 보내 견적 조건과 누락 정보, 제작 위험 요인을 분석하고 고객 문의와 내부 제작 검토, 납품 목록과 착수 후 업무를 구분하고 한국어와 중국어 답장을 작성합니다. 예산 및 참고 링크 입력란은 작성 여부만 전송합니다. 불필요한 개인정보와 기밀은 먼저 제외하세요.',generate:'AI로 요청 정리',working:'요청을 정리하고 검사하고 있습니다…',cancel:'대기 취소',preview:'AI 제안 · 아직 미반영',apply:'제안 반영 후 확인',dismiss:'이번에는 반영하지 않기',merge:'제안을 반영하면 직접 입력한 항목은 유지합니다. 추가 답변을 분석한 후에는 수정하지 않은 AI 항목을 갱신합니다. 수량, 규격, 일정을 확인한 뒤 고객 문의로 저장하세요. 견적과 착수는 별도로 확인합니다.',source:'원문 근거',reason:'제안 이유',videos:'납품 예정 영상',other:'기타 납품 참고 사항',tasks:'제작 업무 · 사용자 확인 대기',questions:'견적 전 확인 질문',unknown:'확인 대기',empty:'원문에 명확한 납품 항목이 없습니다. 요청을 보완해 주세요.',ready:'AI 설정 완료 · 클릭하면 호출',notReady:'AI 키 미설정 · 직접 입력 가능',statusUnknown:'AI 설정 상태 확인 중',statusFailed:'AI 설정 상태를 확인할 수 없습니다.',added:'제안을 초안에 추가했습니다. 확인 후 계속하세요.',stale:'요청이 변경되었습니다. 다시 생성해 주세요.',failed:'정리를 완료하지 못했습니다. 초안은 유지되며 직접 입력할 수 있습니다.',unverified:'직접 확인하세요. 도구 검사는 고객 승인을 뜻하지 않습니다.',errors:{NOT_CONFIGURED:'OpenAI 키가 아직 설정되지 않았습니다. 직접 입력하거나 설정 후 생성하세요.',INVALID_KEY:'OpenAI 키 인증에 실패했습니다. 서버 설정을 확인해야 합니다.',QUOTA_OR_RATE_LIMIT:'OpenAI 사용 한도 또는 요청 제한에 도달했습니다. 자동 재시도하지 않았습니다. 계정을 확인하세요.',MODEL_UNAVAILABLE:'이 계정에서 설정된 모델을 사용할 수 없습니다. 모델 권한을 확인하세요.',INVALID_INPUT:'32,000자 이내로 고객 요청을 입력하고 날짜를 확인하세요.',INPUT_TOO_LONG:'요청이 너무 깁니다. 줄여서 다시 시도하세요.',TIMEOUT:'정리 시간이 초과되었습니다. 초안은 유지됩니다.',NETWORK_ERROR:'OpenAI에 연결할 수 없습니다. 초안은 유지됩니다.',BUSY:'이전 정리가 진행 중입니다. 잠시 후 시도하세요.',REFUSED:'모델이 요청을 처리하지 못했습니다. 내용을 수정하거나 직접 입력하세요.',INVALID_PLAN:'검사를 통과하지 못했습니다. 요청을 보완하거나 직접 입력하세요.',INCOMPLETE_RESPONSE:'결과가 불완전합니다. 요청을 줄여서 다시 시도하세요.'}}
};
export const agentInput=(draft,language)=>({brief:combinedBrief(draft.brief,draft.messages,language),reviewDate:draft.reviewDate,deliveryDate:draft.deliveryDate,language,
 ...(String(draft.clientCap??'').trim()?{budgetProvided:true}:{}),
 ...(draft.referenceText?.trim()?{referenceProvided:true}:{})});
export function mergePlan(draft,result,uid){
 const next=structuredClone(draft);
 if(result.plan.outreach){
  next.outreach=cleanOutreach(result.plan.outreach);
  next.businessTasks=reconcileTasks(next.businessTasks||[],result.plan.businessTasks||[],next.outreach.facts,uid,draft.outreach?.facts);
 }
 for(const key of ['deliverables','businessTasks','tasks']){
  if(key==='businessTasks'&&result.plan.outreach)continue;
  const identify=x=>categoryOf(x)+'|'+x.title.trim().toLowerCase();
  const existing=(next[key]||[]).filter(x=>x.title.trim()&&(!result.plan.outreach||!draft.messages?.length||x.origin!=='ai')),names=new Set(existing.map(identify));
  const items=[...(result.plan[key]||[])];
  if(key==='deliverables')items.push(...(result.plan.otherDeliverables||[]).filter(v=>categories.includes(v.category)));
  for(const item of items){
   const title=item.title.trim();if(names.has(identify(item)))continue;names.add(identify(item));
   existing.push(key==='deliverables'?{...assetFields(item),id:uid(),title,seconds:item.seconds??'',aspect:item.aspect??'',platform:item.platform??'',evidence:item.evidence,origin:'ai'}:{...(key==='businessTasks'?taskMeta(item):{}),id:uid(),title,due:item.due??'',priority:item.priority,reason:item.reason,origin:'ai'});
  }
  next[key]=existing;
 }
 next.otherDeliverables=[...new Set([...(draft.otherDeliverables||'').split('\n'),...(result.plan.otherDeliverables||[]).filter(v=>!categories.includes(v.category)).map(x=>x.title)].map(x=>x.trim()).filter(Boolean))].join('\n');
 next.unresolved=updateQuestions(next.unresolved,next.aiRun?.report,result.plan.questions);
 next.aiRun={...result.run,acceptedAt:new Date().toISOString()};return next;
}
export function proposalHTML(result,language,esc,brief='',latest=''){
 const u=AI_COPY[language],p=result.plan,t=reportCopy(language);
 const duration=v=>{
  const upper=v.title.match(/(?:不超过|最多|최대|≤)\s*(\d+)\s*(?:秒|초)/)?.[1];
  return v.seconds!=null?v.seconds+'s':upper?'≤ '+upper+(language==='ko'?'초':' 秒'):u.unknown;
 };
 const source=v=>{
   const index=brief.indexOf(v.evidence);
   const marker=index<0?'':brief.slice(0,index).match(/^\[(?:PDF|PPT) \d+\]$/gm)?.at(-1);
   return [u.source,marker,v.evidence].filter(Boolean).join(' · ');
 };
 const typed=(p.otherDeliverables||[]).filter(v=>categories.includes(v.category));
 const extras=(p.otherDeliverables||[]).filter(v=>!categories.includes(v.category));
 const questions=(start,end)=>`<ol start="${start+1}">${p.questions.slice(start,end).map(q=>`<li>${esc(q)}</li>`).join('')}</ol>`;
 const row=(title,detail,source)=>`<article class="ai-item"><h3>${esc(title)}</h3><p>${esc(detail)}</p><p class="muted small">${esc(source)}</p></article>`;
 return `<section class="panel ai-preview" aria-label="${t.title}">
  <div class="report-heading"><h2>${t.title}</h2><span class="badge">${t.draftNote}</span></div>
  <p class="ai-error" id="report-stale" role="alert" hidden>${t.old}</p>
  <div class="report-content">
   ${reportHTML(result.run,language,esc)}
   <p>${esc(p.summary)}</p>${outreachHTML(p.outreach,language,esc,latest)}
   <h2>${u.questions} · ${p.questions.length}</h2>
   ${p.questions.length?questions(0,4):`<p>${t.none}</p>`}
   ${p.questions.length>4?`<details class="report-more"><summary>${t.moreQuestions(p.questions.length-4)}</summary>${questions(4)}</details>`:''}
   ${p.businessTasks?.length?`<section class="prequote-plan"><h2>${t.business} · ${p.businessTasks.length}</h2><p class="small muted">${t.now}</p>
    ${groupHTML(p.businessTasks,language,item=>row(item.title,'P'+item.priority,item.reason))}</section>`:''}
   <h2>${t.delivery}</h2>${grouped(p.deliverables,language,(_,rows,name,n)=>assetHeading(name,n))}
   ${p.deliverables.map(v=>row(v.title,[duration(v),v.aspect||u.unknown,v.platform||u.unknown].join(' · '),source(v))).join('')||(!typed.length?`<p>${u.empty}</p>`:'')}
   ${grouped(typed,language,(_,rows,name,n)=>assetHeading(name,n)+rows.map(v=>row(v.title,quantityText(v,language),source(v))).join(''))}
   ${extras.length?`<h2>${u.other} · ${extras.length}</h2>${extras.map(v=>row(v.title,'',source(v))).join('')}`:''}
   <details class="execution-plan" ${p.businessTasks?.length?'':'open'}><summary>${t.tasks} · ${p.tasks.length}</summary><p class="small muted">${t.later}</p>
   ${p.tasks.map(t=>row(t.title,t.due||u.unknown,u.reason+' · '+t.reason)).join('')}
   </details>
   <p class="small muted">${result.run.toolChecks>0?`✓ ${t.checked} · ${t.checkHint}`:u.unverified}</p>
   ${technical(result.run,language,esc)}
   <p>${u.merge}</p>
  </div>
  <div class="actions"><button type="button" class="btn" data-action="ai-apply">${u.apply}</button><button type="button" class="btn secondary" data-action="ai-dismiss">${u.dismiss}</button></div>
 </section>`;
}
