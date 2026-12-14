import {days,units,sections,label} from './production-quote.mjs';
import {assetCopy} from './assets.mjs';
import {productionText} from './production-ui.mjs';
import {latestQuote,quoteCurrent} from './business.mjs';

const texts={
 zh:{preview:'客户版预览',title:'制作报价单',client:'客户',detail:'项目',rate:'单价',qty:'数量',sum:'金额',shared:'共用费用',
  print:'打印 / 保存 PDF',close:'关闭',check:'预览仅显示已保存版本。请核对客户名称、金额和手填说明，确认没有内部信息。',
  stale:'历史或失效版本，仅供核对',draft:'另有未提交草稿。以下为已保存的版本。',day:'天',version:'版本',saved:'查看已存报价'},
 ko:{preview:'고객용 미리보기',title:'제작 견적서',client:'고객',detail:'항목',rate:'단가',qty:'수량',sum:'금액',shared:'공통 비용',
  print:'인쇄 / PDF 저장',close:'닫기',check:'저장된 견적만 표시합니다. 고객명, 금액 및 직접 입력한 내용에 내부 정보가 없는지 확인하세요.',
  stale:'이전 또는 만료된 버전입니다. 확인용으로만 사용하세요.',draft:'별도의 임시 저장본이 있습니다. 아래는 이미 저장된 버전입니다.',day:'일',version:'버전',saved:'저장된 견적 보기'}
};
export const clientText=lang=>texts[lang];
const style=`
 *{box-sizing:border-box}body{margin:0;color:#151515;background:white;font:15px/1.55 -apple-system,'PingFang SC','Apple SD Gothic Neo',sans-serif;overflow-wrap:anywhere}
 main{max-width:980px;margin:auto;padding:36px 5%}header{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:3px solid #171717;padding-top:12px}
 h1{font-size:27px;line-height:1.25;margin:24px 0 10px}h2{font-size:17px;margin:22px 0 6px;break-after:avoid}p{white-space:pre-wrap;margin:4px 0}
 table{width:100%;border-collapse:collapse;margin:10px 0;font-size:14px;table-layout:fixed;font-variant-numeric:tabular-nums}
 tr{break-inside:avoid}th,td{padding:8px 5px;border-bottom:1px solid #ddd;text-align:right;vertical-align:top}
 th{font-weight:500;color:#444;border-bottom:1px solid #222}th:first-child,td:first-child{text-align:left;width:36%;padding-left:0}
 .section td{font-weight:700;border-block:1px solid #777;background:#f5f5f5}.total{font-size:17px;font-weight:700;border-block:2px solid #181818}
 .sum{padding:7px 0;display:flex;justify-content:space-between;gap:12px;break-inside:avoid}
 small{display:block;color:#555;font-size:13px}footer{margin-top:28px;border-top:1px solid #222;padding-top:8px}
 @media screen and (max-width:520px){main{padding:20px 12px}table{font-size:12px}th,td{padding:7px 2px}h1{font-size:22px}small{font-size:12px}}
 @page{size:A4;margin:16mm}@media print{main{padding:0}table{font-size:10pt}body{font-size:11pt}thead{display:table-header-group}}`;

// Only build the public fields. Never clone the editor, notes, raw brief or budget.
export function customerDocument(q,lang,obsolete,{b,esc,money}){
 const t=texts[lang],fee=productionText(lang),files=assetCopy(lang),fmt=n=>money(n,q.currency);
 const sum=(name,value,cls='')=>`<div class="sum ${cls}"><span>${name}</span><span>${value}</span></div>`;
 const row=(name,type,price,count,total)=>`<tr><td>${esc(name)}<small>${type}</small></td><td>${fmt(price)}</td><td>${count}</td><td>${fmt(total)}</td></tr>`;
 const table=body=>`<table><thead><tr><th>${t.detail}</th><th>${t.rate}</th><th>${t.qty}</th><th>${t.sum}</th></tr></thead><tbody>${body}</tbody></table>`;
 const group=(name,value)=>`<tr class="section"><td colspan="3">${name}</td><td>${fmt(value)}</td></tr>`;
 const blocks=Object.keys(sections),x=q.production,y=q.pricing;
 let details='';
 if(x){
  details=table(blocks.filter(k=>Object.hasOwn(x.totals,k)).map(k=>group(label(sections,k,lang),x.totals[k])+
   x.lines.filter(l=>l.section===k).map(l=>row(l.name,label(days,l.day,lang),l.rate,
    l.duration+' '+t.day+' × '+l.qty+' '+label(units,l.unit,lang),l.subtotal)).join('')).join(''))+
   sum(fee.base,fmt(x.subtotal))+sum(fee.fee+' ('+x.percent+'%)',fmt(x.fee));
 }else if(y){
  details=table(Object.keys(files.names).map(k=>{
   const rows=y.lines.filter(l=>l.category===k);
   return rows.length?group(files.names[k],y.totals[k])+rows.map(l=>row(l.title,'',l.unitPrice,l.count+' '+files.units[k],l.subtotal)).join(''):'';
  }).join(''))+sum(t.shared,fmt(y.shared));
 }
 const terms=[['breakdown',b.breakdown],['scope',b.quoteScope],['exclusions',b.exclusions],['tax',b.tax],['terms',b.terms]];
 return `<!doctype html><html lang="${lang}"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta http-equiv="Content-Security-Policy" content="default-src 'none';style-src 'unsafe-inline';base-uri 'none';form-action 'none'">
 <title>${t.title} V${q.number}</title><style>${style}</style>
 <main><header><b>S / ${t.title}</b><span>${b[q.kind]} · V${q.number} · ${q.currency}</span></header>
 ${obsolete?`<p>${t.stale}</p>`:''}<h1>${esc(q.projectName||t.title)}</h1>
 ${q.customer?`<p>${t.client}　${esc(q.customer)}</p>`:''}${q.validUntil?`<p>${b.validUntil}　${esc(q.validUntil)}</p>`:''}
 ${details}${sum(b.amount,fmt(q.amount),'total')}
 ${x?.fx?sum(fee.ref+' (1 '+x.fx+' = '+x.exchange+' '+q.currency+')',money(x.converted,x.fx)):''}
 ${terms.filter(([k])=>q[k]).map(([k,name])=>`<h2>${name}</h2><p>${esc(q[k])}</p>`).join('')}
 <footer><small>${t.version} V${q.number}　/　${q.currency}</small></footer></main></html>`;
}

export function showCustomerVersion(p,id,lang,ui){
 const q=p.business.quotes.find(x=>x.id===id);if(!q)return;
 const old=q!==latestQuote(p)||q.validUntil&&q.validUntil<ui.today()||p.phase==='business'&&(!quoteCurrent(p,q)||['lost','paused'].includes(p.business.status));
 const t=texts[lang],dialog=document.querySelector('#editor');
 dialog.classList.add('print-dialog');
 dialog.setAttribute('aria-label',t.preview);
 dialog.innerHTML=`<div class="section-head"><h2>${t.preview} · V${q.number}</h2><div class="actions"><button type="button" class="btn secondary" data-dismiss>${t.close}</button><button type="button" class="btn" data-print disabled>${t.print}</button></div></div>
 <p class="small muted">${p.business.draft?t.draft+' ':''}${t.check}</p><iframe title="${t.preview}" sandbox="allow-same-origin allow-modals"></iframe>`;
 const frame=dialog.querySelector('iframe'),print=dialog.querySelector('[data-print]');
 dialog.querySelector('[data-dismiss]').onclick=()=>dialog.close();
 frame.onload=()=>{print.disabled=false};
 print.onclick=()=>frame.contentWindow.print();
 frame.srcdoc=customerDocument(q,lang,old,ui);
 dialog.onclose=()=>{dialog.classList.remove('print-dialog');dialog.replaceChildren();dialog.onclose=null;};
 dialog.showModal();
}
