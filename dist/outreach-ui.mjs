import {stateOf,states} from './followup.mjs';

const labels={
 zh:{
  client:'客户沟通',internal:'内部制片',group:'跟进对象',state:'跟进状态',
  open:'尚未询问',waiting:'等待客户回复',review:'待内部核对',confirmed:'已确认',paused:'暂缓 / 取消',
  todo:'待处理',vendor:'等待协作方',received:'客户已说明',due:'等待补充',source:'原话',draft:'客户回复草稿',
  edit:'可直接修改。复制前请核对内容，系统不会代发。',copy:'复制中文',copyKo:'复制韩文',copied:'已复制，请核对后自行发送。',manual:'请选中文字手动复制。',
  cost:'制作建议与费用取舍',note:'以下供内部评估，不代表已承诺的报价或档期。',facts:'已知条件与待收资料',
  title:'补充客户回复',history:'沟通记录',hint:'粘贴新消息。系统会将原始需求、历次补充、本次消息及已填日期发给 OpenAI。请先删去保密信息。',example:'例如：模特由我们提供，参考视频稍后发。',
  preview:'分析补充内容',working:'正在更新建议…',accept:'核对后保存本轮',drop:'取消本次更新',current:'以下是本轮预览，保存前原记录保持不变。',
  saveHint:'保存会更新提问、跟进清单和分析记录，原需求和历次消息均保留。交付清单、执行计划及预算金额需你手动调整。已有需求确认和报价需重新核对。',
  message:'请输入新的客户回复，勿重复追加。',limit:'内容过长，请精简后再试。',invalid:'本次分析未保存，请核对后重试。',change:'本轮变化',pending:'待确认问题',update:'补充并重新分析',newInfo:'本轮新增',
  copyOnly:'在这里修改仅用于本次复制，不会覆盖已保存的草稿。',saved:'本轮已保存',reviewCopy:'已收到 · 待内部核对'
 },
 ko:{
  client:'고객과 확인할 일',internal:'제작사 내부 업무',group:'업무 구분',state:'진행 상태',
  open:'문의 전',waiting:'고객 회신 대기',review:'내부 검토 대기',confirmed:'확인 완료',paused:'보류 / 취소',
  todo:'진행 전',vendor:'협력사 회신 대기',received:'고객 답변',due:'자료 대기',source:'원문',draft:'고객 답장 초안',
  edit:'직접 수정할 수 있습니다. 복사 전에 확인하세요. 자동으로 전송하지 않습니다.',copy:'중국어 복사',copyKo:'한국어 복사',copied:'복사했습니다. 확인 후 직접 보내세요.',manual:'텍스트를 선택하여 직접 복사해 주세요.',
  cost:'제작 구성과 비용 조정안',note:'내부 검토용입니다. 견적과 일정은 별도 협의가 필요합니다.',facts:'고객이 제공한 정보와 대기 자료',
  title:'고객 답변 추가',history:'대화 기록',hint:'추가 답변을 붙여 넣으세요. 최초 요청, 이전 답변, 이번 답변과 입력한 일정을 OpenAI로 보냅니다. 기밀 정보는 먼저 삭제하세요.',example:'예: 모델은 저희가 섭외하고 참고 영상은 추후 전달하겠습니다.',
  preview:'추가 답변 분석',working:'새 답변을 반영하는 중…',accept:'검토 후 이번 답변 저장',drop:'이번 변경 취소',current:'검토용 초안입니다. 저장하기 전에는 기존 내용이 유지됩니다.',
  saveHint:'저장 시 질문, 후속 업무, 분석 기록을 갱신하고 원문과 이전 답변은 보존합니다. 납품 목록, 실행 계획과 예산은 직접 수정하세요. 기존 요구사항 승인과 견적을 다시 확인해야 합니다.',
  message:'중복되지 않은 새로운 답변을 입력해 주세요.',limit:'내용이 너무 깁니다. 줄여서 다시 시도하세요.',invalid:'분석을 저장하지 못했습니다. 확인 후 다시 시도하세요.',change:'이번 변경 사항',pending:'남은 질문',update:'답변 추가 및 재분석',newInfo:'새 정보',copyOnly:'여기서 수정한 문구는 복사용이며 저장된 초안은 바뀌지 않습니다.',saved:'이번 답변을 저장했습니다.',reviewCopy:'수신 · 내부 검토 대기'
 }
};
export const terms=language=>labels[language];
export const groups=language=>['client','internal'].map(k=>[k,terms(language)[k]]);
export function groupHTML(items,language,row){
 return groups(language).map(([key,name])=>{
  const xs=items.filter(item=>(item.group||'client')===key);
  return xs.length?`<section class="follow-section" data-group="${key}"><h3>${name} <span class="muted small">${xs.length}</span></h3>${xs.map(row).join('')}</section>`:'';
 }).join('');
}
export function followChecklist(items,lang,esc,locked){
 const t=terms(lang);
 return groupHTML(items,lang,item=>{
  const lock=locked?'disabled':'', s=stateOf(item), options=item.group==='internal'?{...t,open:t.todo,waiting:t.vendor}:{...t,review:t.reviewCopy};
  return `<div class="follow-line" data-state="${s}">
   <label class="checkbox"><input type="checkbox" data-commercial="${esc(item.id)}" ${item.done?'checked':''} ${lock}><span>${esc(item.title)}</span></label>
   ${item.reason?`<p class="small muted">${esc(item.reason)}</p>`:''}
   <div><select data-follow-state="${esc(item.id)}" aria-label="${t.state} · ${esc(item.title)}" ${lock}>${states.map(k=>`<option value="${k}" ${s===k?'selected':''}>${options[k]}</option>`).join('')}</select>
   <span class="small muted">P${item.priority} ${esc(item.due)}</span></div></div>`;
 });
}
export function outreachHTML(v,language,esc,latest='',readonly=false,saved=false){
 if(!v)return '';
 const t=terms(language);
 const facts=v.facts?.map(f=>`<div class="out-fact"><span class="small">${f.pending?t.due:latest&&latest.includes(f.evidence)?t.newInfo:t.received}</span><div>${esc(f.detail)}<small>${t.source} · ${esc(f.evidence)}</small></div></div>`).join('');
 const draft=k=>`<div class="reply-pane" data-pane="${k}" ${language===k?'':'hidden'}>
  <textarea lang="${k}" maxlength="1600" rows="5" data-reply="${k}" aria-label="${t.draft} · ${k==='ko'?'한국어':'中文'}" ${readonly?'readonly':''}>${esc(v[k])}</textarea>
  <button type="button" class="btn small" data-out="copy" data-copy="${k}">${k==='ko'?t.copyKo:t.copy}</button></div>`;
 return `<div class="outreach">
  ${facts?`<h3>${t.facts}</h3>${facts}`:''}
  <section class="reply-box"><div class="section-head"><h3>${t.draft}</h3><div class="language">${['zh','ko'].map(k=>`<button type="button" data-out="switch" data-switch="${k}" aria-pressed="${language===k}">${k==='ko'?'한국어':'中文'}</button>`).join('')}</div></div>
  ${draft('zh')}${draft('ko')}<p class="muted small">${saved?t.copyOnly:t.edit}</p></section>
  <div class="resource-note"><h3>${t.cost}</h3><p>${esc(v.recommendation)}</p><p>${esc(v.tradeoff)}</p><small>${t.note}</small></div>
 </div>`;
}
export function roundSummary(result,previous,language,esc,latest){
 const v=result.plan.outreach,t=terms(language);
 const prior=previous?.report?.gaps?.length;
 const factual=v.facts.filter(f=>!f.pending&&latest.includes(f.evidence)).map(f=>f.detail);
 const requested=v.facts.filter(f=>f.pending).map(f=>f.detail);
 return `<section class="round-summary"><h3>${t.change}</h3>
  ${factual.length?`<p><strong>${t.received}</strong> · ${esc(factual.join(' / '))}</p>`:''}
  ${requested.length?`<p><strong>${t.due}</strong> · ${esc(requested.join(' / '))}</p>`:''}
  <p><strong>${t.pending}</strong> · ${prior==null?'':prior+' → '}${result.plan.questions.length}</p></section>`;
}
export function messagesHTML(messages,language,esc){
 const t=terms(language);
 return messages?.length?`<details class="message-history"><summary>${t.history} · ${messages.length}</summary>${messages.map((m,i)=>`<p class="small muted">#${i+1} · ${esc(new Date(m.at).toLocaleString(language==='ko'?'ko-KR':'zh-CN',{timeZone:'Asia/Seoul'}))} KST</p><p class="source-text">${esc(m.body)}</p>`).join('')}</details>`:'';
}
export function messageHTML(language,esc,mode='saved'){
 const t=terms(language);
 return `<div class="message-input" data-mode="${mode}"><h3>${t.title}</h3>
 <textarea data-message rows="3" maxlength="4000" aria-label="${t.title}" placeholder="${esc(t.example)}"></textarea><p class="muted small">${t.hint}</p>
 <button type="button" class="btn secondary" data-out="analyze">${mode==='saved'?t.preview:t.update}</button>
 <p role="status" class="small"></p></div>`;
}
export function contactPanel(p,language,esc,locked){
 const b=p.business;
 return `<section class="panel contact-panel">${messagesHTML(b.messages,language,esc)}
 ${locked?'':messageHTML(language,esc)}
 <div class="contact-existing">${outreachHTML(b.outreach,language,esc,b.messages?.at(-1)?.body,locked,true)}</div>
 <div class="contact-preview" hidden></div></section>`;
}
export async function replyAction(button,lang,notify){
 const box=button.closest('.reply-box'),t=terms(lang);
 if(button.dataset.out==='switch'){
  box.querySelectorAll('[data-pane]').forEach(x=>x.hidden=x.dataset.pane!==button.dataset.switch);
  box.querySelectorAll('[data-switch]').forEach(x=>x.setAttribute('aria-pressed',String(x===button)));
 }else{
  const field=button.closest('[data-pane]').querySelector('textarea');
  try{await navigator.clipboard.writeText(field.value);notify(t.copied);}
  catch{field.focus();field.select();notify(t.manual);}
 }
}
