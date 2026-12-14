import {levels,service} from './config-resources.mjs';
import {configCopy} from './config-copy.mjs';
import {specForm,gradeText,gradeSelector,gradeLabel} from './resource-fields.mjs';
import {usageHint,roomFields} from './resource-grade.mjs';
import {offersFor,rateIndex,configRequest,budgetHint,totals,resolved,makeConfigs,reprice} from './quote-config.mjs';
import {units,days,label} from './production-quote.mjs';
import {rowHTML} from './production-ui.mjs';
import {listRates} from './rate-store.mjs';
import {metricsHTML} from './report.mjs';
import {AI_COPY} from './agent-ui.mjs';
const keyFor=(account,id)=>'studio:config:1:'+JSON.stringify([account||'personal',id]);
export function removeConfigs(actor,id){
 try{localStorage.removeItem(keyFor(actor,id));}catch{}
}
export async function mountConfigs(form,p,lang,ui){
 const {esc,money,notify,owner,profit,actor,current}=ui,t=configCopy[lang],g=gradeText[lang],currency=p.finance.currency;
 const root=document.createElement('section');
 root.className='panel config-studio';
 form.before(root);
 const key=keyFor(actor,p.id),rev=p.business.revision;
 const use=usageHint([p.brief,...p.deliverables.map(v=>v.platform||'')].join(' '));
 let state={currency,rev,use,budget:budgetHint(p),percent:'',simulate:false,fx:'',choice:'recommended'};
 let entries=[],index,readFailed=false,tab=profit?'internal':'external',controller=null;
 try{
  const saved=JSON.parse(localStorage.getItem(key)||'null');
  if(saved?.currency===currency&&saved.rev===rev&&saved.owner===owner&&saved.profit===profit&&levels.includes(saved.choice))state=saved;
 }catch{removeConfigs(actor,p.id);}
 if(!profit)state.percent='';
 state.use??=use;
 if(owner)try{entries=await listRates()}catch{readFailed=true}
 if(!root.isConnected)return;
 const db=new Map(entries.map(x=>[x.id,x]));
 const save=()=>{
  try{localStorage.setItem(key,JSON.stringify({...state,owner,profit}));}
  catch{notify(t.saveFail)}
 };
 const q=s=>root.querySelector(s),fmt=n=>n==null?t.unknown:money(n,currency);
 const step=currency==='KRW'?'1':'.01';
 const input=(k,title,precision,max)=>`<label class="field"><span>${title}</span><input type="number" data-setting="${k}" min="${precision}" max="${max}" step="${precision}" placeholder="${t.optional}" value="${esc(state[k])}"></label>`;
 const button=(action,title,extra='',cls='btn secondary small')=>`<button type="button" class="${cls}" data-config="${action}" ${extra}>${title}</button>`;
 const settings=()=>`<div class="config-heading"><div><span class="co-eyebrow">AI · PRODUCTION</span><h2>${t.title}</h2></div><span class="badge">R${rev} · ${currency}</span></div>
 <p>${t.intro}</p>
 <div class="config-fields">${input('budget',t.budget+' · '+currency,step,999999999999)}
 ${owner?input('fx',t.fx,'.000001',9999999):''}${profit?input('percent',t.percent,'.01',100):''}</div>
 <p class="small muted">${t.priceHelp}</p>
 <label class="checkbox"><input type="checkbox" data-setting="simulate" ${state.simulate?'checked':''}>${t.simulate}</label>
 <p class="small muted">${t.warning}</p>
 <div class="config-book"><span class="small" data-availability></span>${owner?' <a href="#rates">'+t.book+' ↗</a>':''}</div>
 ${owner?`<details class="cfg-filter"><summary>${g.heading} · ${g.match}</summary>
 <div class="spec-grid">${specForm(lang,state,ui,true)}</div><p class="small muted">${g.hint}</p></details>`:''}
 <p class="small muted">${t.privacy}</p>
 <div class="actions">${button('generate',state.result?t.again:t.action,'','btn')}${state.result?button('clear',t.clear,'','text-button'):''}</div>
 <p role="status" data-config-status></p><div data-results></div>`;
 const active=k=>state.result.plans[k].lines.filter(row=>!row.removed);
 const total=k=>totals(active(k),state,lang);
 const availability=()=>{
  index=rateIndex(entries,currency,state.fx);
  q('[data-availability]').textContent=!owner?t.noAccess:readFailed?t.noDb:!entries.length?t.noBook:entries.length+' '+t.count+' · '+index.size+' '+t.codes;
 };
 function card(k){
  const {sale,cost,profit:diff,balance}=total(k);
  const eligible=active(k).filter(row=>offersFor(index.get(row.code),'sale',row,k,state).length).length;
  const price=sale.missing?`${t.known} ${fmt(sale.partial)}`:fmt(sale.amount);
  const badge=sale.missing?'':balance==null?'':`<span class="cfg-balance" data-over="${balance<0}">${balance<0?t.over:t.left} ${fmt(Math.abs(balance))}</span>`;
  return `<button type="button" class="cfg-choice" data-config="pick" data-level="${k}" aria-pressed="${state.choice===k}">
   <span>${t[k]} · ${sale.estimates?t.unverified:t.draft.split(' · ')[0]}</span><strong>${price}</strong>
   <small>${sale.matched} ${t.matched}${sale.missing?' · '+sale.missing+' '+t.gap:''}${sale.estimates?' · '+t.ai+' '+sale.estimates:''}</small>${owner&&tab==='internal'?`<small>${g.coverage} ${eligible} / ${active(k).length}</small>`:''}${badge}
   ${profit&&tab==='internal'?`<span class="cfg-profit">${t.cost} ${fmt(cost.amount)}<br>${t.profit} ${fmt(diff)}${cost.estimates?' · '+t.ratio:''}</span>`:''}</button>`;
 }
 const fmtQty=v=>esc(v);
 function editInput(i,field,value,caption,unit=false){
  return `<input data-i="${i}" data-price="${field}" aria-label="${esc(caption)}" min="${unit?0:0.01}" max="${unit?999999999999:9999}" type="number" step="${unit?step:'.01'}" placeholder="—" value="${esc(value)}">`;
 }
 function editor(row,i,side){
  const value=resolved(row,side,state),source=row[side],opts=offersFor(index.get(row.code),side,row,state.choice,state);
  const caption=service(row.code,lang)+' · '+(side==='cost'?t.costRate:t.price);
  const v=db.get(source.id);
  const name=v?`${esc(v.alias)} · ${esc(v.name)} · #${v.row} · ${esc(v.date||v.at)} · ${money(v.rate,v.currency)}`:'';
  const flag=source.type==='mismatch'?' · '+g.excluded:source.type==='conflict'||source.type==='range'?' · '+t[source.type]:'';
  const options=opts.map(({entry:x,price})=>`<option value="${esc(x.id)}" ${source.id===x.id?'selected':''}>${esc(x.name)} · ${money(price,currency)} · ${esc(gradeLabel(x,lang))} · ${esc(x.alias)} · ${esc(x.sheet)} #${x.row}</option>`).join('');
  return `<div class="cfg-rate">${editInput(i,side,value.price??'',caption,true)}
   <small>${esc(value.type==='book'?t.from:t[value.type]||t.missing)}${flag}</small>
   ${opts.length||name?`<details><summary>${t.source} · ${opts.length}</summary>
    ${name?`<small>${name}</small>`:''}${opts.length?`<select aria-label="${esc(caption)} · ${t.source}" data-offer="${side}" data-i="${i}"><option value="">${t.choose}</option>${options}</select>`:''}
   </details>`:''}</div>`;
 }
 function review(k,rows){
  const flagged=rows.filter(([row])=>['conflict','range'].includes(row.sale.type)).map(([row,i])=>{
   const matches=offersFor(index.get(row.code),'sale',row,k,state);
   const prices=matches.map(v=>v.price);
   const other=state.use&&matches.every(v=>v.spec.use&&v.spec.use!==state.use);
   if(!prices.length)return '';
   const lo=Math.min(...prices),hi=Math.max(...prices);
   return `<li><button type="button" class="text-button" data-config="review" data-i="${i}">${service(row.code,lang)} ↗${other?`<small> · ${g.other}</small>`:''}</button><span>${fmt(lo)}${hi>lo?' – '+fmt(hi):''}</span></li>`;
  }).join('');
  if(!flagged)return '';
  return `<div class="cfg-review"><strong>${g.range}</strong><p class="small muted">${g.holdHint}</p><ul>${flagged}</ul></div>`;
 }
 function detail(k){
  const {lines,configuration,tradeoff}=state.result.plans[k];
  const {sale,cost}=total(k),internal=tab==='internal'&&profit;
  const rows=lines.map((row,i)=>[row,i]).filter(([r])=>!r.removed);
  const head=arr=>'<thead><tr>'+arr.map(x=>`<th>${x}</th>`).join('')+'</tr></thead>';
  const columns=internal?[t.resource,t.duration,t.qty,t.costRate,t.costSum,t.price,'']:[t.resource,t.duration,t.qty,t.price,t.sum];
  const table=`<div class="cfg-scroll" tabindex="0"><table class="cfg-table" data-sheet="${internal?'internal':'customer'}">${head(columns)}<tbody>${rows.map(([r,i],j)=>{
   const item=sale.lines[j],name=item.name;
   const intro=`<th scope="row">${esc(name)}<small>${label(days,item.day,lang)} · ${label(units,item.unit,lang)}</small>${internal&&owner?gradeSelector(lang,k,r,i,ui):''}</th>`;
   if(!internal)return `<tr>${intro}<td>${fmtQty(item.duration)}</td><td>${fmtQty(item.qty)}</td><td>${item.rate===''?'—':fmt(item.rate)}</td><td>${fmt(item.subtotal)}</td></tr>`;
   return `<tr>${intro}<td>${editInput(i,'duration',r.duration,name+t.duration)}</td><td>${editInput(i,'qty',r.qty,name+t.qty)}</td>
    <td>${editor(r,i,'cost')}</td><td>${fmt(cost.lines[j].subtotal)}</td><td>${editor(r,i,'sale')}</td>
    <td>${button('remove',t.removed,`data-i="${i}"`,'text-button')}</td></tr>`;
  }).join('')}</tbody>
  <tfoot><tr><th colspan="4">${internal?t.cost:t.total}</th><td colspan="${internal?3:1}">${fmt(internal?cost.amount:sale.amount)}</td></tr></tfoot></table></div>`;
  const restore=lines.map((r,i)=>r.removed?button('restore',t.restore+' · '+service(r.code,lang),`data-i="${i}"`):'').join('');
  return `<section class="cfg-notes"><h3>${t[k]}</h3><p>${esc(configuration[lang])}</p><p class="muted">${esc(tradeoff[lang])}</p></section>
   <div class="actions cfg-tabs">${(profit?['internal','external']:['external']).map(x=>button(x,t[x],`aria-pressed="${x===tab}"`)).join('')}</div>
   ${internal&&owner?review(k,rows):''}
   <div class="cfg-sheet"><h3>${internal?t.internal:t.external} · ${currency}</h3>
   <p class="small muted">${internal?t.discuss:t.draft}</p>${table}</div>
   ${!profit?`<details><summary>${t.provenance}</summary>${rows.map(([r,i])=>`<div class="config-fields"><b>${service(r.code,lang)}</b>${editor(r,i,'sale')}</div>`).join('')}</details>`:''}
   ${internal?`<div class="actions">${restore}</div><p class="small muted">${t.costNote} ${g.manual}</p>`:''}
   ${sale.missing?`<p class="small">${t.needs}</p>`:''}
   <div class="actions">${button('apply',t.apply,sale.amount==null?'disabled':'','btn')}${owner?button('match',t.refresh):''}</div>`;
 }
 function draw(){
  const target=q('[data-results]');
  root.classList.toggle('cfg-client',!!state.result&&tab==='external'&&profit);
  if(!state.result){target.innerHTML='';return;}
  const prev=q('.cfg-scroll')?.scrollLeft||0;
  const plan=state.result.plans;
  target.innerHTML=`${metricsHTML(state.result.metrics,lang)}<p class="small muted">${t.local} ${t.guide}</p>
    <div class="cfg-cards">${levels.map(card).join('')}</div>
    <div class="cfg-pending"><strong>${t.pending}</strong><p>${esc(plan.pending[lang])}</p></div>
    ${detail(state.choice)}`;
  q('.cfg-scroll').scrollLeft=prev;
 }
 const note=msg=>q('[data-config-status]').textContent=msg;
 function render(){
  root.innerHTML=settings();availability();draw();
 }
 function sync(){
  if(!current()||!root.isConnected)return;
  try{draw();save();note('');}catch{note(t.bad)}
 }
 function change(e){
  const el=e.target,{setting,i,price,offer,scale}=el.dataset;
  if(scale!=null){
   const row=state.result.plans[state.choice].lines[scale];
   row.grade=el.value;reprice(state.result,index,state,row);sync();return;
  }
  if(!setting&&!price&&!offer)return;
  if(!el.checkValidity()){el.reportValidity();return;}
  if(setting){
   state[setting]=el.type==='checkbox'?el.checked:el.value;
   if(['fx','use',...roomFields].includes(setting)){availability();if(state.result)reprice(state.result,index,state);}
  }else{
   const row=state.result.plans[state.choice].lines[i];
   if(offer){
    const choice=offersFor(index.get(row.code),offer,row,state.choice,state).find(x=>x.entry.id===el.value);
    if(!choice)return;
    row[offer]={type:'book',id:choice.entry.id,price:choice.price};
   }else if(price==='sale'||price==='cost')row[price]={type:'typed',price:el.value};
   else row[price]=el.value;
  }
  sync();
 }
 async function generate(){
  if(state.result&&!confirm(t.replace))return;
  const req=configRequest(p,lang,state.budget,index);
  controller=new AbortController();
  const live=controller;
  const timer=setTimeout(()=>live.abort(),90000);
  root.querySelectorAll('button,input,select').forEach(n=>n.disabled=true);
  q('[data-config-status]').innerHTML=t.busy+' '+button('cancel',t.cancel);
  try{
   const response=await fetch('/api/agent/configurations',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(req),signal:live.signal});
   const result=await response.json();
   if(!response.ok||!result.plans)throw Error(result.error?.code||'fail');
   if(!current()||!root.isConnected||live.signal.aborted)return;
   state.result=makeConfigs(result,index,state);state.choice='recommended';tab=profit?'internal':'external';
   render();save();
  }catch(err){
   render();note(live.signal.aborted?t.cancel:AI_COPY[lang].errors[err.message]||t.fail);
  }finally{clearTimeout(timer);controller=null;}
 }
 function apply(){
  const {sale,cost}=total(state.choice);
  if(sale.amount==null)return notify(t.needs);
  const simulated=sale.estimates||profit&&cost.estimates;
  if(!confirm((simulated?t.confirmAI+'\n':'')+t.confirm))return;
  const e=form.elements;
  e.pricingMode.value='production';e.kind.value='estimate';
  e.percent.value='0';e.fx.value='';e.exchange.value='';
  form.querySelector('.fee-lines').innerHTML=sale.lines.map(line=>rowHTML(line,currency,lang,ui)).join('');
  if(profit)e.cost.value=cost.amount??'';
  e.pricingMode.dispatchEvent(new Event('input',{bubbles:true}));
  form.scrollIntoView({block:'start'});notify(t.applied);
 }
 root.addEventListener('change',e=>{e.stopPropagation();change(e)});
 root.addEventListener('click',async e=>{
  const b=e.target.closest('[data-config]');if(!b)return;
  e.preventDefault();e.stopPropagation();
  const {config:a,level,i}=b.dataset;
  if(a==='cancel'){controller?.abort();return;}
  if(controller||!current()){notify(t.stale);return;}
  if(a==='clear'){
   if(!confirm(t.clearCheck))return;
   removeConfigs(actor,p.id);state.result=null;state.simulate=false;state.percent='';render();return;
  }
  for(const el of root.querySelectorAll('input'))if(!el.reportValidity())return;
  if(a==='generate'){
   try{await generate();}catch(err){note(t[err.message]||t.fail)}return;
  }
  if(a==='apply'){apply();return;}
  if(a==='review'){
   const select=q('select[data-offer=sale][data-i="'+i+'"]');
   if(select){select.closest('details').open=true;select.scrollIntoView({block:'center',inline:'nearest'});select.focus();}
   return;
  }
  if(a==='pick')state.choice=level;
  if(a==='external'||a==='internal'&&profit)tab=a;
  if(a==='match'){if(!confirm(t.refreshHint))return;
   root.inert=true;root.setAttribute('aria-busy','true');
   try{entries=await listRates();if(!current()||!root.isConnected)return;}
   catch{note(t.noDb);return;}
   finally{root.inert=false;root.removeAttribute('aria-busy');}
   db.clear();entries.forEach(x=>db.set(x.id,x));readFailed=false;availability();reprice(state.result,index,state);}
  if(a==='remove'||a==='restore'){
   if(a==='remove'&&active(state.choice).length<=1){notify(t.empty);return;}
   state.result.plans[state.choice].lines[i].removed=a==='remove';
  }
  sync();
 });
 try{render()}catch{removeConfigs(actor,p.id);state.result=null;render();note(t.bad)}
}
