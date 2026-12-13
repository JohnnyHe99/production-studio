import {productionText,productionForm,updateFees,showMargin} from './production-ui.mjs';
import {assetCopy,assetFields,grouped,quantityText} from './assets.mjs';
import {calculateQuote} from './pricing.mjs';

const copy={
 zh:{mode:'报价方式',flat:'整包报价',split:'分项报价',count:'计价数量',unit:'单价',total:'分项合计',shared:'另计的共用费用',sharedHint:'如场地、交通等。已包含在各项单价中的费用不要重复计算。',tip:'按数量 × 单价汇总。范围项目请选择本次报价使用的数量，留空表示尚未定价，填 0 表示已含。',note:'分项说明（选填）',incomplete:'待补齐',line:'小计'},
 ko:{mode:'견적 방식',flat:'일괄 견적',split:'항목별 견적',count:'견적 수량',unit:'단가',total:'견적 합계',shared:'별도 공통 비용',sharedHint:'장소비, 교통비 등 단가에 포함하지 않은 비용만 입력하세요.',tip:'수량에 단가를 곱해 합산합니다. 수량이 범위로 제시된 경우 견적에 적용할 수량을 정하세요. 단가가 미정이면 공란, 이미 포함된 경우 0을 입력하세요.',note:'항목별 설명 (선택)',incomplete:'입력 필요',line:'소계'}
};
export function priceForm(p,q,lang,ui){
 const {field,select,esc}=ui;
 const a=assetCopy(lang),t=copy[lang],rows=p.deliverables;
 const split=q?!!q.pricing:rows.some(v=>v.category&&v.category!=='film');
 const rates=q?.pricing?.lines||[];
 const items=grouped(rows,lang,(key,items,name,n)=>{
  const body=items.map(row=>{
   const i=rows.indexOf(row),{quantity:min,quantityMax:max}=assetFields(row);
   const last=rates.find(x=>x.id===row.id&&x.category===key);
   const fixed=min&&!max;
   const prev=last&&last.count>=(min||1)&&last.count<=(max||9999)?last.count:'';
   return `<div class="price-row" data-index="${i}">
    <div><strong>${esc(row.title)}</strong><p class="small muted">${quantityText(row,lang)}</p></div>
    ${field(t.count+' · '+a.units[key],'count-'+i,fixed?min:prev,'number',`required step="1" min="${min||1}" max="${max||min||9999}" ${fixed?'readonly':''}`)}
    ${field(t.unit+' / '+a.units[key],'rate-'+i,last?.unitPrice??'','number','required min="0" step="'+(p.finance.currency==='KRW'?'1':'0.01')+'"')}
    <div class="price-sum"><small>${t.line}</small><output>—</output></div>
   </div>`;
  }).join('');
  return `<div class="price-category" data-category="${key}"><div class="asset-heading"><h3>${name} · ${n}</h3><output>—</output></div>${body}</div>`;
 });
 const modes=[['production',productionText(lang).mode],['flat',t.flat]];
 if(rows.length)modes.push(['split',t.split]);
 return select(t.mode,'pricingMode',modes,q?.production?'production':split?'split':'flat')+productionForm(q,p.finance.currency,lang,ui)+`<div class="price-sheet" ${split?'':'hidden'}>
  <p class="small muted">${t.tip}</p>${items}
  ${field(t.shared,'shared',q?.pricing?.shared??0,'number','min="0" step="'+(p.finance.currency==='KRW'?'1':'0.01')+'"',t.sharedHint)}
  <div class="asset-heading price-total"><strong>${t.total} · ${p.finance.currency}</strong><output aria-live="polite"></output></div>
 </div>`;
}
export function priceInput(form,p){
 if(form.elements.pricingMode?.value!=='split')return null;
 return {shared:form.elements.shared.value||0,lines:p.deliverables.map((v,i)=>({
  id:v.id,count:form.elements['count-'+i].value,unitPrice:form.elements['rate-'+i].value
 }))};
}
export function refreshPrices(form,p,lang,money){
 if(!form||!p)return;
 refreshAmounts(form,p,lang,money);
 showMargin(form,p,lang,money);
}
function refreshAmounts(form,p,lang,money){
 const sheet=form?.querySelector('.price-sheet');if(!sheet)return;
 const t=copy[lang],input=priceInput(form,p),fields=form.elements;
 if(!fields.amount.readOnly)form.dataset.flat=fields.amount.value;
 sheet.hidden=!input;
 for(const item of sheet.querySelectorAll('input'))item.disabled=!input;
 const label=fields.breakdown.closest('label').querySelector('span');
 if(!label.dataset.flat)label.dataset.flat=label.textContent;
 const production=fields.pricingMode.value==='production';
 label.textContent=input||production?t.note:label.dataset.flat;
 fields.amount.readOnly=!!input||production;
 updateFees(form,p.finance.currency,lang,money);
 if(production){
  fields.currency.value=p.finance.currency;fields.currency.disabled=true;
  form.dataset.split='1';return;
 }
 if(!input){
  fields.currency.disabled=false;
  if(form.dataset.split==='1')fields.amount.value=form.dataset.flat.trim();
  form.dataset.split='0';return;
 }
 form.dataset.split='1';
 const currency=p.finance.currency,fmt=sum=>sum===null?t.incomplete:money(sum,currency);
 fields.currency.value=currency;
 fields.currency.disabled=true;
 for(const section of sheet.querySelectorAll('.price-category')){
  const items=[...section.querySelectorAll('.price-row')];
  const rows=[],lines=[];
  for(const el of items){
   const i=Number(el.dataset.index);
   rows.push(p.deliverables[i]);lines.push(input.lines[i]);
   let sum=null;
   try{sum=calculateQuote([p.deliverables[i]],[input.lines[i]],currency).amount}catch{}
   el.querySelector('output').textContent=fmt(sum);
  }
  let subtotal=null;
  try{subtotal=calculateQuote(rows,lines,currency).amount}catch{}
  section.querySelector('output').textContent=fmt(subtotal);
 }
 let total=null;
 try{total=calculateQuote(p.deliverables,input.lines,currency,input.shared).amount}catch{}
 fields.amount.value=total??'';
 sheet.querySelector('.price-total output').textContent=fmt(total);
}
export function priceHistory(q,lang,{esc,money}){
 if(!q.pricing)return '';
 const t=copy[lang],a=assetCopy(lang),fmt=n=>money(n,q.currency);
 return `<section class="price-history"><h3>${t.split}</h3>${grouped(q.pricing.lines,lang,(key,rows,name)=>
  `<div class="asset-heading"><strong>${name}</strong><strong>${fmt(q.pricing.totals[key])}</strong></div>`+
  rows.map(line=>`<div class="summary-line"><span>${esc(line.title)} · ${line.count} ${a.units[key]} × ${fmt(line.unitPrice)}</span><strong>${fmt(line.subtotal)}</strong></div>`).join(''))}
  <div class="summary-line"><span>${t.shared}</span><strong>${fmt(q.pricing.shared)}</strong></div>
  <div class="summary-line"><b>${t.total}</b><b>${fmt(q.amount)}</b></div></section>`;
}
