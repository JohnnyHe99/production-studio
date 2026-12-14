import {assetFields,grouped,validAsset,categories} from './assets.mjs';

export function normalizeMetrics(m){
 if(!m||!Number.isFinite(m.elapsedMs)||m.elapsedMs<0)return null;
 const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
 return {elapsedMs:m.elapsedMs,estimatedUSD:Number.isFinite(m.estimatedUSD)&&m.estimatedUSD>=0?m.estimatedUSD:null,
  partial:m.partial===true,calls:count(m.calls),recorded:count(m.recorded)};
}
export function metricsHTML(value,lang){
 const m=normalizeMetrics(value);if(!m)return '';
 const ko=lang==='ko',amount=m.estimatedUSD;
 const price=amount===null?(ko?'산정 불가':'暂无法估算'):((amount>0&&amount<0.00001?'&lt; $0.00001':'$'+amount.toFixed(5))+' USD');
 return `<div class="ai-metrics">
  <div><span>${ko?'분석 시간':'分析耗时'}</span><strong>${(m.elapsedMs/1000).toFixed(1)} ${ko?'초':'秒'}</strong></div>
  <div><span>${ko?'예상 API 비용':'预估 API 费用'}</span><strong>${price}</strong></div>
  <small>${m.partial?(ko?'일부 사용량이 누락되어 전체 비용은 확인할 수 없습니다.':'有请求未返回用量，无法确认总费用。'):amount===null?(ko?'이 모델의 요금을 확인할 수 없습니다.':'暂无该模型的计价信息。'):(ko?'이번 분석의 사용량과 표준 단가 기준입니다. 실제 청구액과 다를 수 있습니다.':'按本次分析用量与标准单价估算，实际扣费以账单为准。')}</small>
 </div>`;
}
const labels={
 zh:{
  title:'AI 需求分析报告',moreQuestions:n=>`其余 ${n} 个报价前问题`,moreGaps:n=>`展开其余 ${n} 项缺失信息`,moreRisks:n=>`展开其余 ${n} 项风险`,draftNote:'待你核对',saved:'已采用的 AI 需求分析报告',archive:'以下是生成时的判断，后续修改请以当前需求和报价记录为准。',
  hold:'先补需求，暂缓报价',estimate:'可先报区间价',draft:'可以起草报价',
  reason:{hold:'交付范围还不明确，先确认影响工作量的关键问题。',estimate:'可按已明确的范围估算，把未定费用和备选版本单列。',draft:'暂未发现阻碍估价的缺口。请核对范围、成本和报价条款。'},
  topRisk:'优先留意',first:'先问客户',next:'下一步',formal:'正式报价前仍需人工确认需求。此报告不会启动制作。',
  videos:'视频',other:'其他',units:'按清单条目统计',delivery:'拟交付项',business:'报价前跟进',tasks:'执行待办',now:'询价和报价期间跟进，完成后不计入制作进度。',later:'开工后启用，目前仅作计划。',saveFirst:'请先保存正在编辑的内容，再更新跟进状态。',questions:'报价前问题',risks:'制作风险',
  missing:'还缺什么',riskTitle:'可能影响制作的风险',none:'暂未识别出缺失项，请对照原文核实。',noRisk:'暂未识别出具体风险，仍需人工复核。',
  impact:'可能影响',action:'建议做法',source:'依据',infer:'待核实',scope:'影响范围',cost:'影响价格',review:'细节核对',
  trace:'技术生成记录',model:'模型',effort:'推理档位',time:'生成时间（首尔）',checks:'工具检查次数',
  checked:'已完成自动检查',checkHint:'检查了原文依据、交付规格和日期等，仍需核实客户意图。',
  mode:'分析模式',standard:'常规分析',deep:'深度分析 · GPT-6.3 Astra / Max',
  usage:'常规分析适合日常询价。深度分析适合多版本、复杂授权或需求冲突，耗时和 API 费用更高。仅影响需求整理。',
  wait:'正在深度分析并核对原文，复杂文件可能需要几分钟。',old:'需求已修改，请重新分析后再判断是否可以报价。'
 },
 ko:{
  title:'AI 요청 분석 보고서',moreQuestions:n=>`견적 전 질문 ${n}개 더 보기`,moreGaps:n=>`추가 확인 사항 ${n}개 더 보기`,moreRisks:n=>`위험 요인 ${n}개 더 보기`,draftNote:'검토 대기',saved:'반영한 AI 요청 분석 보고서',archive:'생성 당시의 판단입니다. 변경 사항은 현재 요청과 견적 이력을 확인하세요.',
  hold:'요청 확인 후 견적 산출',estimate:'예상 견적 범위 안내 가능',draft:'견적 초안 작성 가능',
  reason:{hold:'납품 범위가 불분명합니다. 작업량을 정하기 위한 핵심 질문부터 확인하세요.',estimate:'확인된 범위에서 예상 금액을 산출하고 미정 비용과 선택 버전을 구분하세요.',draft:'견적 산출을 막는 누락 사항이 확인되지 않았습니다. 범위, 비용과 조건을 검토하세요.'},
  topRisk:'주요 위험',first:'고객에게 먼저 물어볼 질문',next:'다음 단계',formal:'정식 견적 전에 요청을 직접 확정해야 합니다. 보고서만으로 제작이 시작되지 않습니다.',
  videos:'영상',other:'기타',units:'목록 항목 기준',delivery:'예정 납품 항목',business:'견적 준비 업무',tasks:'제작 실행 업무',now:'문의와 견적 단계에서 진행합니다. 제작 진척률에는 포함되지 않습니다.',later:'착수 전에는 계획으로만 보관합니다.',saveFirst:'편집 중인 내용을 저장한 뒤 견적 준비 업무를 변경하세요.',questions:'견적 전 질문',risks:'제작 위험 요인',
  missing:'추가로 필요한 정보',riskTitle:'제작에 영향을 줄 수 있는 위험 요인',none:'파악된 누락 사항이 없습니다. 원문과 대조해 주세요.',noRisk:'파악된 위험 요인이 없습니다. 직접 다시 검토하세요.',
  impact:'예상 영향',action:'대응 방안',source:'근거',infer:'확인 필요',scope:'범위에 영향',cost:'비용에 영향',review:'세부 확인',
  trace:'AI 생성 기록 및 기술 정보',model:'모델',effort:'추론 수준',time:'생성 시각 (서울)',checks:'도구 검사 횟수',
  checked:'자동 검사 완료',checkHint:'원문 근거, 납품 규격과 일정 등을 검사했습니다. 고객의 의도는 직접 확인하세요.',
  mode:'분석 모드',standard:'일반 분석',deep:'심층 분석 · GPT-6.3 Astra / Max',
  usage:'일반 문의는 일반 분석으로 시작하세요. 여러 버전, 복잡한 권리나 상충하는 요청은 심층 분석이 유용하며 시간과 API 비용이 더 듭니다. 요청 정리에만 적용됩니다.',
  wait:'원문과 대조하며 심층 분석 중입니다. 복잡한 자료는 몇 분 정도 걸릴 수 있습니다.',old:'요청이 변경되었습니다. 다시 분석한 후 견적 가능 여부를 확인하세요.'
 }
};
export const reportCopy=lang=>labels[lang];
export function modePicker(lang,mode){
 const t=labels[lang];
 return `<label class="field report-mode"><span>${t.mode}</span><select id="analysis-mode">
 <option value="standard">${t.standard}</option><option value="deep" ${mode==='deep'?'selected':''}>${t.deep}</option>
 </select><small>${t.usage}</small></label>`;
}

// Retain a bounded snapshot only after the user adopts the suggestions.
// Never use this snapshot to change a quote, approval or production state.
export function normalizeReport(value){
 if(!value||!['hold','estimate','draft'].includes(value.status)||!Array.isArray(value.gaps)||!Array.isArray(value.risks))return null;
 const text=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
 const count=n=>Number.isInteger(n)?Math.min(20,Math.max(0,n)):0;
 const rows=(xs,max,fields)=>xs.slice(0,max).filter(x=>x&&['scope','cost','review'].includes(x.effect)).map(x=>({
  effect:x.effect,...Object.fromEntries(Object.entries(fields).map(([key,n])=>[key,text(x[key],n)]))
 }));
 const assets=Array.isArray(value.assets)?value.assets.filter(v=>categories.slice(1).includes(v?.category)&&validAsset(v)).slice(0,20).map(assetFields):[];
 return {assets,status:value.status,videos:count(value.videos),other:count(value.other),tasks:count(value.tasks),
  ...(Number.isInteger(value.businessTasks)?{businessTasks:Math.max(0,Math.min(100,value.businessTasks))}:{}),
  gaps:rows(value.gaps,54,{gap:180,question:360}),risks:rows(value.risks,6,{issue:90,impact:160,action:160,evidence:240})};
}
function seoul(iso,lang){
 const d=new Date(iso);
 if(!iso||!Number.isFinite(d.getTime()))return '—';
 return new Intl.DateTimeFormat(lang==='ko'?'ko-KR':'zh-CN',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(d);
}
export function technical(run,lang,esc){
 const t=labels[lang];
 const cells=[[t.model,run.model],[t.effort,run.effort],[t.time,seoul(run.generatedAt,lang)],[t.checks,run.toolChecks]];
 return `<details class="report-tech"><summary>${t.trace}</summary><dl>${cells.filter(([,x])=>x||x===0).map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></details>`;
}
export function reportHTML(run,lang,esc){
 const r=normalizeReport(run.report),t=labels[lang];
 if(!r)return '';
 const first=r.gaps[0],risk=r.risks[0];
 const priority={scope:0,cost:1,review:2};
 const leadRisk=risk&&(!first||(!r.businessTasks&&priority[risk.effect]<priority[first.effect]));
 const blockers=[...new Set([...r.gaps.filter(g=>g.effect==='scope').map(g=>g.gap),...r.risks.filter(g=>g.effect==='scope').map(g=>g.issue)])].filter(Boolean);
 const costs=r.gaps.filter(g=>g.effect==='cost').map(g=>g.gap).filter(Boolean);
 const focus=(label,items)=>items.length?`<div class="report-next"><strong>${label}</strong><span>${esc(items.slice(0,3).join(' · '))}</span></div>`:'';
 const next=leadRisk?risk.action:first?.question;
 const preview=(items,limit,more,render)=>render(items.slice(0,limit))+(items.length>limit?`<details class="report-more"><summary>${more(items.length-limit)}</summary>${render(items.slice(limit))}</details>`:'');
 const stats=[[t.delivery,r.videos+r.other],...(r.businessTasks?[[t.business,r.businessTasks]]:[]),[t.tasks,r.tasks],[t.questions,r.gaps.length],[t.risks,r.risks.length]];
 return `<div class="report-body">
  ${metricsHTML(run.metrics,lang)}
  <div class="report-lead" data-status="${r.status}">
   <h3>${t[r.status]}</h3><p>${t.reason[r.status]}</p>
   ${r.status==='hold'?focus(lang==='ko'?'먼저 확인할 범위':'报价前先定范围',blockers):''}
   ${focus(lang==='ko'?'금액에 영향을 주는 조건':'影响金额的条件',costs)}
   ${next?`<div class="report-next"><strong>${next===first?.question?t.first:t.next}</strong><span>${esc(next)}</span></div>`:''}
   ${risk?`<div class="report-next report-key-risk"><strong>${t.topRisk}</strong><span>${esc(risk.issue)}</span></div>`:''}
  </div>
  <dl class="report-stats${r.businessTasks?' with-business':''}">${stats.map(([k,n])=>`<div><dt>${k}</dt><dd>${n}</dd></div>`).join('')}</dl>
  ${r.assets.length?`<div class="asset-strip">${grouped([...Array.from({length:r.videos},()=>({category:'film'})),...r.assets],lang,(_,rows,name,n)=>`<span>${name} <b>${n}</b></span>`)}</div><p class="small muted">${t.units}</p>`:`<p class="small muted">${t.videos} ${r.videos} · ${t.other} ${r.other}　${t.units}</p>`}
  <h3>${t.missing}</h3>
  ${r.gaps.length?preview(r.gaps,4,t.moreGaps,list=>`<ul class="report-gaps">${list.map(g=>`<li><span>${t[g.effect]}</span>${esc(g.gap)}</li>`).join('')}</ul>`):`<p>${t.none}</p>`}
  <h3>${t.riskTitle}</h3>
  ${preview(r.risks,2,t.moreRisks,list=>list.map(x=>`<article class="report-risk">
   <h4><span>${t[x.effect]}</span>${esc(x.issue)}</h4>
   <p><strong>${t.impact}</strong> ${esc(x.impact)}</p>
   <p><strong>${t.action}</strong> ${esc(x.action)}</p>
   <p class="muted small">${x.evidence?`${t.source} · ${esc(x.evidence)}`:t.infer}</p></article>`).join(''))||`<p>${t.noRisk}</p>`}
  <p class="muted small">${t.formal}</p>
 </div>`;
}
export function savedReport(run,lang,esc){
 if(!run)return '';
 if(!run.report)return metricsHTML(run.metrics,lang)+technical(run,lang,esc);
 const t=labels[lang];
 return `<details class="panel report-saved"><summary>${t.saved} · ${seoul(run.generatedAt,lang)}</summary>
 <p class="small muted">${t.archive}</p>${reportHTML(run,lang,esc)}${technical(run,lang,esc)}</details>`;
}
