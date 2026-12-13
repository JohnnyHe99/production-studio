import {rateText} from './rate-copy.mjs';
import {sections,units,days,label,calculateProduction,MAX_LINES} from './production-quote.mjs';

const copy={
 zh:{mode:'制作费用报价',lines:'制作费用明细',add:'添加费用',remove:'移除',group:'费用类别',name:'明细名称',phase:'制作环节',unit:'单位',duration:'天数',qty:'数量',rate:'单价',line:'小计',
  tip:'按单价 × 天数 × 数量计算。一次性费用填 1 天。已包含的费用填 0，留空表示尚未定价。',
  percent:'制作费加成（%）',fx:'参考币种',none:'不换算',exchange:'折算汇率',basis:'仅作参考。主币种与需求保持一致，税费按约定手动纳入单价。',total:'对客报价合计',
  sum:'费用汇总',base:'制作费用小计',fee:'制作费加成',ref:'参考金额',pending:'待补齐',limit:'每版最多 300 行费用。',error:'请检查明细名称、单价、天数、数量、加成和汇率。韩元单价用整数，其他金额最多两位小数。',
  internal:'内部测算',profit:'预计差额',remaining:'距预算上限',costNote:'差额按对客报价减去内部预计成本计算。请统一税费口径。',draft:'暂存报价草稿',saved:'报价草稿已保存，尚未生成新版本。',resumed:'已恢复本地草稿。保存新版本后将清除本草稿。',replace:'需求已变。用当前明细覆盖上一版草稿吗？',outdated:'需求已变，旧草稿未套用。请核对下方旧明细，舍弃旧草稿或重新暂存。',discard:'舍弃草稿',sure:'确定舍弃这份未提交的报价草稿？',hold:'还有报价草稿。请先保存新版本或舍弃草稿，再确认报价与启动。',review:'上次草稿明细（只读）',stale:'需求或报价已在其他页面修改。请刷新后重试。',confirmRemove:'确定移除这行制作费用？'},
 ko:{mode:'제작비 견적',lines:'제작비 세부 내역',add:'비용 추가',remove:'삭제',group:'비용 구분',name:'세부 항목명',phase:'제작 단계',unit:'단위',duration:'일수',qty:'수량',rate:'단가',line:'소계',
  tip:'단가 × 일수 × 수량으로 계산합니다. 일회성 비용은 1일로, 이미 포함된 비용은 단가를 0으로 입력하세요. 공란은 미정입니다.',
  percent:'제작 수수료율 (%)',fx:'참고 통화',none:'환산 안 함',exchange:'환산 환율',basis:'환산액은 참고용입니다. 문의 통화를 기준으로 계약하며 세금은 협의한 기준에 따라 단가에 직접 반영하세요.',total:'고객 견적 합계',
  sum:'견적 요약',base:'제작비 소계',fee:'제작 수수료',ref:'참고 금액',pending:'입력 필요',limit:'견적당 최대 300개 항목입니다.',error:'항목명, 단가, 일수, 수량, 수수료율 및 환율을 확인하세요. 원화 단가는 정수, 기타 금액은 소수점 둘째 자리까지 입력하세요.',
  internal:'내부 검토',profit:'예상 차액',remaining:'예산 잔액',costNote:'고객 견적에서 내부 예상 비용을 뺀 금액입니다. 세금 기준을 통일하세요.',draft:'견적 임시 저장',saved:'임시 저장했습니다. 새 버전은 아직 생성되지 않았습니다.',resumed:'임시 저장한 견적입니다. 새 버전으로 저장하면 초안이 삭제됩니다.',outdated:'요청이 변경되었습니다. 이전 초안의 비용을 다시 검토하세요.',discard:'초안 삭제',sure:'저장한 견적 초안을 삭제할까요?',hold:'견적 초안을 새 버전으로 저장하거나 삭제한 후 견적 승인과 착수를 진행하세요.',replace:'요구사항이 변경되었습니다. 이전 초안을 현재 내역으로 덮어쓸까요?',review:'이전 초안 내역 (읽기 전용)',stale:'다른 화면에서 요청 또는 견적이 변경되었습니다. 새로고침 후 다시 시도하세요.',confirmRemove:'이 비용 항목을 삭제할까요?'}
};
export const productionText=lang=>copy[lang];
export function rowHTML(v,currency,lang,{field,select,btn}){
 const t=copy[lang];
 const pick=(title,k,dict)=>select(title,'line-'+k,Object.keys(dict).map(x=>[x,label(dict,x,lang)]),v[k]);
 const number=(k,value,extra)=>field(t[k],'line-'+k,value??'','number','required '+extra);
 return `<div class="fee-row">
  ${pick(t.group,'section',sections)}
  ${pick(t.phase,'day',days)}
  ${field(t.name,'line-name',v.name||'','text','required maxlength="160"')}
  ${number('rate',v.rate,'min="0" step="'+(currency==='KRW'?'1':'0.01')+'"')}
  ${number('duration',v.duration??1,'min="0.01" max="9999" step="0.01"')}
  ${number('qty',v.qty??1,'min="0.01" max="9999" step="0.01"')}
  ${pick(t.unit,'unit',units)}
  <div class="fee-result"><small class="muted">${t.line}</small><output>—</output></div>
  ${btn(t.remove,'remove-fee',true)}
 </div>`;
}
export function productionForm(q,currency,lang,ui){
 const t=copy[lang],{field,select,btn}=ui,x=q?.production;
 const lines=x?.lines||[{section:'production',day:'prep',unit:'person'}];
 return `<div class="production-sheet" hidden>
  <div class="section-head"><h3>${t.lines} · ${currency}</h3>${btn(rateText[lang].picker,'use-rates',false)}</div><p class="small muted">${t.tip}</p>
  <div class="fee-lines">${lines.map(v=>rowHTML(v,currency,lang,ui)).join('')}</div>
  <div class="actions">${btn(t.add,'add-fee',true)}</div>
  <div class="fee-summary"><div>
  ${field(t.percent,'percent',x?.percent??0,'number','required min="0" max="100" step="0.01"')}
  ${select(t.fx,'fx',[['',t.none],...['USD','CNY','KRW'].filter(k=>k!==currency).map(k=>[k,k])],x?.fx||'')}
  <div class="fx-rate">${field(t.exchange,'exchange',x?.exchange??'','number','required min="0.000001" max="1000000" step="0.000001"')}</div>
  <p class="small muted">${t.basis}</p></div>
  <div><h3>${t.sum}</h3><div class="fee-totals" aria-live="polite"></div></div></div>
 </div>`;
}
export function readProduction(form){
 const e=form.elements;
 if(e.pricingMode?.value!=='production')return null;
 const lines=Array.from(form.querySelectorAll('.fee-row'),row=>Object.fromEntries(Array.from(row.querySelectorAll('input,select'),input=>[input.name.slice(5),input.value])));
 return {lines,percent:e.percent.value,fx:e.fx.value,exchange:e.exchange.value};
}
function grouping(lines){
 return Object.keys(sections).map(k=>[k,lines.filter(x=>x.section===k)]).filter(([,rows])=>rows.length);
}
function summary(x,currency,lang,money){
 const t=copy[lang],fmt=n=>money(n,currency);
 const line=(key,val)=>`<div class="summary-line"><span>${key}</span><strong>${val}</strong></div>`;
 return Object.keys(sections).filter(k=>Object.hasOwn(x.totals,k)).map(k=>line(label(sections,k,lang),fmt(x.totals[k]))).join('')+
  line(t.base,fmt(x.subtotal))+line(t.fee+' ('+x.percent+'%)',fmt(x.fee))+
  `<div class="asset-heading price-total"><b>${t.total}</b><strong>${fmt(x.amount)}</strong></div>`+
  (x.fx?line(t.ref+' · '+x.fx,money(x.converted,x.fx))+`<small class="muted">1 ${x.fx} = ${x.exchange} ${currency}</small>`:'');
}
export function productionHistory(q,lang,{money,esc}){
 const x=q.production;if(!x)return '';
 const t=copy[lang],fmt=n=>money(n,q.currency);
 return `<section class="fee-history"><h3>${t.sum}</h3>${summary(x,q.currency,lang,money)}
 <details><summary>${t.lines} (${x.lines.length})</summary>
 ${grouping(x.lines).map(([k,rows])=>`<div class="asset-heading"><b>${label(sections,k,lang)}</b><strong>${fmt(x.totals[k])}</strong></div>`+
 rows.map(v=>`<div class="summary-line"><span>${esc(v.name)} · ${label(days,v.day,lang)}<small class="muted">${fmt(v.rate)} × ${v.duration} ${lang==='ko'?'일':'天'} × ${v.qty} ${label(units,v.unit,lang)}</small></span><b>${fmt(v.subtotal)}</b></div>`).join('')).join('')}
 </details></section>`;
}

export function updateFees(form,currency,lang,money){
 const box=form.querySelector('.production-sheet'),t=copy[lang],active=form.elements.pricingMode.value==='production';
 box.hidden=!active;
 form.querySelector('.draft-quote-action').hidden=!active;
 for(const item of box.querySelectorAll('input,select,button'))item.disabled=!active;
 if(!active)return;
 const raw=readProduction(form),fx=box.querySelector('.fx-rate');
 fx.hidden=!raw.fx;form.elements.exchange.disabled=!raw.fx;
 fx.querySelector('span').textContent=`1 ${raw.fx} = ? ${currency}`;
 const rows=[...box.querySelectorAll('.fee-row')];
 rows.forEach((row,i)=>{
  let sum=null;
  try{sum=calculateProduction({lines:[raw.lines[i]],percent:0},currency).amount}catch{}
  row.querySelector('output').textContent=sum===null?'—':money(sum,currency);
  row.querySelector('button').disabled=rows.length===1;
 });
 box.querySelector('[data-action=add-fee]').disabled=rows.length>=MAX_LINES;
 const target=box.querySelector('.fee-totals');
 try{
  const result=calculateProduction(raw,currency);
  target.innerHTML=summary(result,currency,lang,money);
  form.elements.amount.value=result.amount;
 }catch{target.textContent=t.pending;form.elements.amount.value='';}
}
export function changeFeeRows(button,lang,ui){
 const form=button.closest('form'),list=form.querySelector('.fee-lines'),t=copy[lang];
 if(button.dataset.action==='add-fee'){
  if(list.children.length>=MAX_LINES)return;
  const last=readProduction(form).lines.at(-1);
  list.insertAdjacentHTML('beforeend',rowHTML({section:last.section,day:last.day,unit:last.unit},form.elements.currency.value,lang,ui));
  list.lastElementChild.querySelector('[name=line-name]').focus();
 }else{
  const row=button.closest('.fee-row');
  if(list.children.length<=1||row.querySelector('[name=line-name]').value&&!confirm(t.confirmRemove))return;
  row.remove();
 }
 form.elements.pricingMode.dispatchEvent(new Event('input',{bubbles:true}));
}
export function showMargin(form,p,lang,money){
 const target=form?.querySelector('.quote-margin');if(!target)return;
 const t=copy[lang],e=form.elements,total=e.amount.value===''?null:Number(e.amount.value),cap=p.finance.clientCap;
 const fmt=n=>n==null?'—':money(n,p.finance.currency);
 target.innerHTML=`<span>${t.profit} <b>${fmt(total===null||e.cost.value===''?null:total-Number(e.cost.value))}</b></span>`+
 (cap===null?'':`<span>${t.remaining} <b>${fmt(total===null?null:cap-total)}</b></span>`);
}
