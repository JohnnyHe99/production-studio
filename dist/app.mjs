import {mountRates,openRatePicker} from './rate-ui.mjs';
import {showCustomerVersion} from './client-sheet.mjs';
import {deskCopy,deskHTML,deskRows,inQuotes} from './quote-desk.mjs';
import {productionText,readProduction,changeFeeRows} from './production-ui.mjs';
import {sanitizeDraft} from './production-quote.mjs';
import {assetCopy,assetFields,validAsset,grouped,assetDescription,assetHeading,assetInputs,toggleAssetFields} from './assets.mjs';
import {priceInput,refreshPrices} from './pricing-ui.mjs';
import {modePicker,reportCopy,savedReport,metricsHTML} from './report.mjs';
import {visualHTML} from './visual-ui.mjs';
import {MAX_BRIEF} from './brief-limits.mjs';
import {uploadHTML,attachUpload} from './brief-ui.mjs';
import {BUSINESS_COPY,businessDetail} from './business-ui.mjs';
import {activeInquiry,latestQuote,REQUIREMENT_KEYS,requirementSnapshot,invalidateRequirements,confirmRequirements,changeBusinessStatus,addQuote,acceptQuote,startProduction} from './business.mjs';
import {AI_COPY,agentInput,mergePlan,proposalHTML} from './agent-ui.mjs';
import {COPY} from './i18n.mjs';
import {STORE_KEY,DRAFT_KEY,STAGES,uid,today,safeURL,emptyDraft,readStore,changeStore,commitDraft,mergeBackup,finances,rankedTasks,validateDraft,fromDraft,requiresReacceptance,reviseDeliverable,removeProject} from './model.mjs';
const app=document.querySelector('#app');let lang='zh',data={version:1,projects:[]},fatal=false,raw='',draft=null,step=0,tab='deliverables',filter='current',search='',toastTimer;
try{lang=localStorage.getItem('production-studio:language')==='ko'?'ko':'zh';data=readStore(localStorage);}catch{fatal=true;try{raw=localStorage.getItem(STORE_KEY)||'';}catch{}}
let workspace='business',quoteFilter='current',businessFilter='current',bizDirty=false;const dirtyBusinessForms=new Set();
let ai={mode:'standard',busy:false,result:null,error:'',configured:null,base:'',controller:null};
const c=()=>COPY[lang];
const bc=()=>BUSINESS_COPY[lang];
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const btn=(label,action,secondary=false,extra='')=>`<button type="button" class="btn ${secondary?'secondary':''}" data-action="${action}" ${extra}>${esc(label)}</button>`;
const field=(label,name,value='',type='text',extra='',hint='')=>`<label class="field"><span>${esc(label)}</span><input name="${name}" type="${type}" value="${esc(value)}" ${extra}>${hint?`<small>${esc(hint)}</small>`:''}</label>`;
const area=(label,name,value='',rows=4,hint='')=>`<label class="field"><span>${esc(label)}</span><textarea name="${name}" rows="${rows}" maxlength="${name==='brief'?MAX_BRIEF:name==='unresolved'?10000:4000}">${esc(value)}</textarea>${hint?`<small>${esc(hint)}</small>`:''}</label>`;
const options=(values,current)=>values.map(([v,l])=>`<option value="${esc(v)}" ${String(current)===String(v)?'selected':''}>${esc(l)}</option>`).join('');
const select=(label,name,values,current)=>`<label class="field"><span>${esc(label)}</span><select name="${name}">${options(values,current)}</select></label>`;
const priorities=()=>c().priorities.map((s,i)=>[i+1,s]);
const route=()=>location.hash.slice(1)||'home';
const quotePage=()=>route().startsWith('quote/')||route().endsWith('/quote');
const deskUI=()=>({u:c(),b:bc(),esc,btn,today,money});
const project=()=>data.projects.find(p=>p.id===route().split('/')[1]);
const money=(v,currency='CNY')=>v===null?c().unknown:new Intl.NumberFormat(lang==='ko'?'ko-KR':'zh-CN',{style:'currency',currency,maximumFractionDigits:currency==='KRW'?0:2}).format(v);
const lines=s=>esc(s).replaceAll('\n','<br>');
function notify(msg){clearTimeout(toastTimer);const t=document.querySelector('#toast');t.textContent=msg;t.classList.add('visible');toastTimer=setTimeout(()=>t.classList.remove('visible'),4200);}
function go(hash){if(route()===hash)render();else location.hash=hash;window.scrollTo({top:0});}
function storeChange(fn){try{data=changeStore(localStorage,fn);return true;}catch{notify(c().storageError);return false;}}
function updateProject(id,fn){return storeChange(s=>{const p=s.projects.find(p=>p.id===id);if(!p)throw new Error('MISSING');fn(p);p.updatedAt=new Date().toISOString();});}
function saveDraft(){try{localStorage.setItem(DRAFT_KEY,JSON.stringify(draft));return true;}catch{notify(c().storageError);return false;}}
function restoreDraft(){try{const x=JSON.parse(localStorage.getItem(DRAFT_KEY)||'null');if(x&&typeof x.id==='string'&&typeof x.name==='string'&&typeof x.brief==='string'&&Array.isArray(x.deliverables)&&Array.isArray(x.tasks)){draft=x;return;}}catch{}draft=emptyDraft();}
function startDraft(){ai.mode='standard';restoreDraft();step=0;ai.result=null;ai.error='';ai.lastMetrics=null;go('new');checkAIStatus();}
function sample(){const u=c();draft={...emptyDraft(),name:u.sampleName,client:u.sampleClient,brief:u.sampleBrief,clientCap:'20000',unresolved:u.sampleUnresolved,deliverables:u.sampleVideos.map((title,i)=>({id:uid(),title,seconds:i?15:30,aspect:'9:16',platform:u.samplePlatform})),tasks:u.sampleTasks.map(title=>({id:uid(),title,due:'',priority:2}))};saveDraft();render();}
function dueLabel(t){return !t.due?c().dueUnset:t.due<today()?`${c().overdue} · ${t.due}`:t.due===today()?c().todayDue:`${c().dueLabel} ${t.due}`;}
function header(){const u=c();return `<header class="topbar"><button class="brand" data-action="home"><span>STUDIO</span> / ${u.brand}</button><div class="top-actions">${route()==='rates'?'':`<button class="btn secondary small" data-action="export">${u.backup}</button><button class="btn secondary small" data-action="import">${u.restore}</button>`}<div class="language" role="group" aria-label="${u.lang}"><button data-language="zh" aria-pressed="${lang==='zh'}">中文</button><button data-language="ko" aria-pressed="${lang==='ko'}">한국어</button></div>${btn(u.newProject,'new')}</div></header>`;}
function footer(){const u=c();return `<footer class="local-note"><strong>${u.local}</strong><div><p>${u.localNote}</p><div class="actions"><button class="text-button" data-action="export">${u.backup}</button><button class="text-button" data-action="import">${u.restore}</button></div></div></footer>`;}
let disposeVisual,disposeRates;
const rateUI=()=>({field,select,btn,esc,money,download,notify,go});
const renderedQuotes=new WeakMap();
function quoteState(p){
 const q=latestQuote(p),v=p.business;
 return JSON.stringify([requirementSnapshot(p),v.revision,v.confirmedRevision,v.status,v.draft,
  p.finance.clientCap,q?.id,q?.amount,q?.accepted]);
}
function render(){disposeRates?.();disposeRates=null;disposeVisual?.();disposeVisual=null;document.documentElement.lang=lang==='ko'?'ko':'zh-CN';document.title='STUDIO · '+c().brand;if(fatal){app.innerHTML=header()+`<main><div class="error"><h1>${c().loadError}</h1><div class="spacer"></div>${btn(c().rawBackup,'raw')}</div></main>`;return;}
 let body;if(route()==='rates')body='<section class="rate-book"></section>';else if(route()==='new'){if(!draft)restoreDraft();body=wizard();}else if(route().startsWith('project/')||route().startsWith('business/')||quotePage()){body=project()?(project().phase==='business'||route().startsWith('business/')||quotePage()?businessDetail(project(),lang,quotePage()?'quote':['requirements','quote','start'].includes(route().split('/')[2])?route().split('/')[2]:'requirements',{esc,btn,field,area,select,money,baseFields,c,today}):detail(project())):`<div class="empty"><h2>${c().missing}</h2>${btn(c().backHome,'home')}</div>`;}else body=dashboard();
 app.innerHTML=header()+`<main>${body}${route()==='rates'?'':footer()}</main><input id="backup-file" class="sr-only" type="file" accept=".json,application/json"><dialog id="editor"></dialog>`;
 if(route()==='rates')disposeRates=mountRates(app.querySelector('.rate-book'),lang,rateUI());
 const quoteForm=app.querySelector('#biz-quote');
 for(const form of app.querySelectorAll('#biz-quote,#biz-accept-quote,#biz-start'))renderedQuotes.set(form,quoteState(project()));
 if(quoteForm){
  refreshPrices(quoteForm,project(),lang,money);
 }
 if(!ai.busy&&route()==='new'&&step===0)disposeVisual=attachUpload(app.querySelector('#wizard'),lang,()=>{
   collectDraft();saveDraft();ai.result=null;ai.error='';ai.lastMetrics=null;
   app.querySelector('.ai-preview')?.remove();app.querySelector('.ai-error')?.remove();
   app.querySelector('[data-action="sample"]')?.remove();
   app.querySelector('#form-error').textContent='';
 });
 if(ai.result&&document.querySelector('#report-stale'))document.querySelector('#report-stale').hidden=ai.base===JSON.stringify({id:draft.id,...agentInput(draft,lang)});
 if(ai.busy)app.querySelectorAll("button,input,textarea,select").forEach(x=>{if(x.dataset.action!=="ai-cancel")x.disabled=true;});
}
function dashboard(){
 const u=c(),b=bc(),tasks=rankedTasks(data.projects),inquiries=data.projects.filter(activeInquiry),active=data.projects.filter(p=>p.phase==='execution'&&p.stage!=='archived');workspace=route()==='home/execution'?'execution':route()==='home/quotes'?'quotes':'business';let hasDraft=false;try{hasDraft=!!localStorage.getItem(DRAFT_KEY);}catch{}
 const date=new Intl.DateTimeFormat(lang==='ko'?'ko-KR':'zh-CN',{timeZone:'Asia/Seoul',month:'long',day:'numeric',weekday:'long'}).format(new Date());
 const t=deskCopy(lang),quoteCount=data.projects.filter(inQuotes).length;
 const followups=inquiries.filter(p=>!inQuotes(p)&&p.business.nextAction).sort((a,b)=>(a.business.nextDate||'9999').localeCompare(b.business.nextDate||'9999'));
 return `<div class="intro dashboard-intro"><div><p class="studio-motto">${u.motto}</p><h1>${u.hero}</h1><p class="sub">${u.heroSub}</p></div><div class="actions">${hasDraft?btn(u.continueDraft,'new',true):''}<span class="muted small">${esc(date)}</span></div></div>
 <div class="stats"><div class="stat"><strong>${inquiries.length}</strong><span>${b.openCount}</span></div><div class="stat"><strong>${active.length}</strong><span>${b.productionCount}</span></div><div class="stat"><strong>${tasks.length}</strong><span>${b.taskCount}</span></div></div>
 <nav class="workspace-nav" aria-label="${u.home}">${['business','quotes','execution'].map(x=>`<button data-workspace="${x}" aria-pressed="${workspace===x}"><strong>${x==='quotes'?t.heading:b[x]} <small>${x==='quotes'?quoteCount:x==='business'?inquiries.length-quoteCount:active.length}</small></strong><span>${x==='quotes'?t.sub:b[x+'Sub']}</span></button>`).join('')}</nav>
 ${workspace==='quotes'?deskHTML(data.projects,lang,quoteFilter,search,deskUI()):`${workspace==='business'?`<section><div class="section-head"><h2>${b.followups}</h2></div><div class="cards">${followups.length?followups.slice(0,3).map(p=>`<article class="card"><span class="badge">${b.business}</span><p class="muted small">${esc(p.name)} · ${esc(p.business.nextDate||u.dueUnset)}</p><h3>${esc(p.business.nextAction)}</h3><div class="spacer"></div>${btn(b.open,'open',true,`data-id="${esc(p.id)}"`)}</article>`).join(''):`<p class="muted">${b.noFollowups}</p>`}</div></section>`:`<section><div class="section-head"><h2>${u.today}</h2><span class="muted small">${u.sortHint}</span></div><div class="cards">${tasks.length?tasks.slice(0,3).map(t=>`<article class="card task-card"><div class="inline"><span class="badge">${esc(dueLabel(t))}</span><span class="muted small">${u.priorities[t.priority-1]}</span></div><p class="muted small">${esc(t.projectName)}</p><h3>${esc(t.title)}</h3><div class="actions"><label class="checkbox"><input type="checkbox" data-task="${esc(t.id)}" data-project="${esc(t.projectId)}">${u.complete}</label><button class="text-button" data-action="open" data-id="${esc(t.projectId)}">${u.openProject}</button></div></article>`).join(''):`<p class="muted">${u.noTasks}</p>`}</div></section>`}
 <section class="projects-section"><div class="section-head"><h2>${b[workspace]}</h2><div class="filters">${(workspace==='business'?['current','all','paused','lost']:['current','all','archived']).map(x=>`<button class="${(workspace==='business'?businessFilter:filter)===x?'active':''}" ${workspace==='business'?'data-business-filter':'data-filter'}="${x}">${workspace==='business'?b[x]:u[x]}</button>`).join('')}</div></div><label class="field search"><span class="sr-only">${u.search}</span><input type="search" id="project-search" value="${esc(search)}" placeholder="${u.search}"></label><div class="project-list" id="project-list">${projectRows()}</div></section>`}`;
}
function projectRows(){if(workspace==='quotes')return deskRows(data.projects,lang,quoteFilter,search,deskUI());const u=c(),b=bc(),hasRecords=data.projects.some(p=>p.phase===workspace);const list=data.projects.filter(p=>p.phase===workspace&&`${p.name} ${p.client}`.toLowerCase().includes(search.toLowerCase())&&(workspace==='business'?(businessFilter==='all'||(businessFilter==='current'?activeInquiry(p)&&!inQuotes(p):p.business.status===businessFilter)):(filter==='all'||(filter==='archived'?p.stage==='archived':p.stage!=='archived'))));
 return list.length?list.map(p=>{const done=p.tasks.filter(t=>t.done).length,next=rankedTasks([p])[0],q=latestQuote(p);return `<article class="project-row"><div><h3><button class="title" data-action="open" data-id="${esc(p.id)}">${esc(p.name)}</button></h3><p class="muted small">${esc(p.client||u.emptyMeta)} · ${p.deliverables.length} ${u.items}</p><p class="muted small">${esc(p.deliveryDate||u.dateUnset)}</p></div><div>${workspace==='business'?`<span class="badge">${b.states[p.business.status]}</span><p class="small muted">${q?'V'+q.number+' · '+money(q.amount,q.currency):b.noQuote}</p><p class="small">${esc(p.business.nextAction||p.business.reasonNote||u.noNext)}</p>`:`<span class="badge">${u.stages[p.stage]}</span><div class="progress" aria-hidden="true"><span style="width:${p.tasks.length?Math.round(done/p.tasks.length*100):0}%"></span></div><p class="small muted">${u.taskProgress} ${done}/${p.tasks.length} · ${u.accepted} ${p.deliverables.filter(d=>d.accepted).length}/${p.deliverables.length}</p><p class="small">${esc(next?.title||u.noNext)}</p>`}</div><div class="actions">${btn(workspace==='business'?b.open:u.openProject,'open',true,`data-id="${esc(p.id)}"`)}${workspace==='business'&&activeInquiry(p)?btn(deskCopy(lang).action,'open-quote',true,`data-id="${esc(p.id)}"`):''}</div></article>`;}).join(''):`<div class="empty"><h2>${search?u.noResults:hasRecords?b.noFilteredRecords:workspace==='business'?b.noBusiness:b.noExecution}</h2><p class="muted">${search||hasRecords?b.filterEmpty:workspace==='business'?b.businessEmpty:b.executionEmpty}</p>${btn(b.newInquiry,'new')}</div>`;}
function baseFields(p,editing=false,upload=false){const u=c();return `${field(u.projectName+' · '+u.requiredMark,'name',p.name,'text','required maxlength="160" placeholder="'+u.projectNameHint+'"')}${field(u.client+' · '+u.optional,'client',p.client,'text','maxlength="160"')}${upload?uploadHTML(lang):''}${area(u.brief+' · '+u.requiredMark,'brief',p.brief,6)}${upload?'':area(assetCopy(lang).extras,'otherDeliverables',p.otherDeliverables,2)}${area(u.refs+' · '+u.optional,'referenceText',p.referenceText,2,u.refsHint)}${upload?visualHTML(lang):''}<div class="grid-2">${field(u.reviewDate,'reviewDate',p.reviewDate,'date')}${field(u.deliveryDate,'deliveryDate',p.deliveryDate,'date')}</div><p class="muted small">${u.dateHint}</p>${editing?select(u.stage,'stage',STAGES.map(x=>[x,u.stages[x]]),p.stage):''}`;}
function videoForm(v,i){const u=c();return `<div class="field-row" data-video-row="${i}"><div class="row-top"><strong>${u.deliverables} ${i+1}</strong><button type="button" class="text-button" data-action="remove-video" data-index="${i}">${u.remove}</button></div>${assetInputs(v,lang,{field,select,u},'video-','-'+i)}</div>`;}
function draftAssets(){
 const t=assetCopy(lang);
 return grouped(draft.deliverables,lang,(key,rows,name)=>`<section class="asset-group" data-asset-category="${key}">
  ${assetHeading(name,grouped(rows.filter(x=>x.title.trim()),lang,(_k,_r,_name,count)=>count)||'—')}
  ${rows.map(row=>videoForm(row,draft.deliverables.indexOf(row))).join('')}
  ${btn(lang==='ko'?name+' '+t.add:t.add+name,'add-video',true,`data-category="${key}"`)}
 </section>`,true);
}
function taskForm(t,i){const u=c();return `<div class="field-row" data-task-row="${i}"><div class="row-top"><strong>${u.tasks} ${i+1}</strong><button type="button" class="text-button" data-action="remove-task" data-index="${i}">${u.remove}</button></div>${field(u.taskTitle,`task-title-${i}`,t.title,'text','maxlength="200"')}<div class="grid-2">${field(u.due,`task-due-${i}`,t.due,'date')}${select(u.priority,`task-priority-${i}`,priorities(),t.priority)}</div></div>`;}
function wizard(){const u=c();return `<button class="text-button" data-action="home">${u.backHome}</button><div class="intro"><div><h1>${u.stepTitles[step]}</h1><p class="sub">${u.stepSub[step]}</p></div></div><div class="stepper">${u.steps.map((x,i)=>`<span class="${i===step?'active':''}" ${i===step?'aria-current="step"':''}>${x}</span>`).join('')}</div><div class="two-column"><form id="wizard" class="stack"><div id="form-error" class="error" role="alert"></div>
 ${step===0?`<div class="panel">${baseFields(draft,false,true)}<div class="spacer"></div><div class="grid-2">${field(u.clientCap+' · '+u.optional,'clientCap',draft.clientCap,'number','min="0" step="0.01"')}${select(u.currency,'currency',[['CNY',u.cny],['KRW',u.krw]],draft.currency)}</div>${!draft.name&&!draft.brief?btn(u.sample,'sample',true):''}</div>${aiPanel()}`:step===1?`<div class="panel"><h2>${u.deliverables}</h2><p class="muted small">${u.manualHint}</p><p class="muted">${assetCopy(lang).basis}</p>${draftAssets()}<hr>${area(assetCopy(lang).extras,'otherDeliverables',draft.otherDeliverables,3)}</div><div class="panel"><h2>${u.tasks}</h2>${draft.tasks.map(taskForm).join('')}${btn(u.addTask,'add-task',true)}</div><div class="panel">${area(AI_COPY[lang].questions,'unresolved',draft.unresolved,4,u.unresolvedHint)}</div>`:`<div class="panel"><h2>${u.summary}</h2><div class="summary-list"><div class="summary-line"><span>${u.projectName}</span><strong>${esc(draft.name)}</strong></div><div class="summary-line"><span>${u.deliverables}</span><strong>${draft.deliverables.filter(v=>v.title.trim()).length} ${assetCopy(lang).line}</strong></div><div class="summary-line"><span>${u.tasks}</span><strong>${draft.tasks.filter(v=>v.title.trim()).length} ${u.taskCount}</strong></div><div class="summary-line"><span>${u.initialStage}</span><strong>${u.stages.requirements}</strong></div><div class="summary-line"><span>${u.clientCap}</span><strong>${money(draft.clientCap===''?null:Number(draft.clientCap),draft.currency)}</strong></div></div></div><div class="panel"><h2>${u.deliverables}</h2>${grouped(draft.deliverables.filter(v=>v.title.trim()),lang,(_,rows,name,n)=>assetHeading(name,n)+rows.map(v=>`<div class="list-row"><div><h3>${esc(v.title)}</h3><p class="muted">${esc(assetDescription(v,lang))}</p></div></div>`).join(''))||`<p>${u.manualHint}</p>`}${draft.otherDeliverables?`<hr><h2>${assetCopy(lang).extras}</h2><p class="source-text">${esc(draft.otherDeliverables)}</p>`:''}<hr><h2>${u.tasks}</h2>${draft.tasks.filter(v=>v.title.trim()).map(v=>`<div class="list-row"><div><h3>${esc(v.title)}</h3><p class="muted">${esc(v.due||u.dueUnset)}</p></div></div>`).join('')||`<p>${u.manualHint}</p>`}</div><div class="panel"><h2>${u.pending}</h2><p class="source-text">${esc(draft.unresolved||u.noPending)}</p></div>`}
 <div class="form-actions">${step?btn(u.back,'wizard-back',true):btn(u.backHome,'home',true)}<button class="btn" type="submit">${step===0?u.nextReview:step===1?u.continue:u.create}</button></div><p class="muted small">${u.draftNotice}</p></form><aside class="panel side"><span class="badge">${u.storageOnly}</span><div class="spacer"></div><h2>${step===2?u.initialStage:u.aiTitle}</h2><p>${step===2?u.creationNote:u.aiNote}</p><p class="muted">${u.unknownNote}</p><hr><p class="small muted">${u.localNote}</p><button class="text-button" data-action="reset-draft">${u.clearDraft}</button></aside></div>`;}
function collectDraft(){const form=document.querySelector('#wizard');if(!form)return;const f=new FormData(form);if(step===0){for(const key of ['name','client','brief','referenceText','reviewDate','deliveryDate','clientCap','currency'])draft[key]=String(f.get(key)||'');}else if(step===1){draft.deliverables=draft.deliverables.map((v,i)=>({...v,category:f.get(`video-category-${i}`),quantity:f.get(`video-quantity-${i}`),quantityMax:f.get(`video-quantityMax-${i}`),title:String(f.get(`video-title-${i}`)||''),seconds:String(f.get(`video-seconds-${i}`)||''),aspect:String(f.get(`video-aspect-${i}`)||''),platform:String(f.get(`video-platform-${i}`)||'')}));draft.tasks=draft.tasks.map((v,i)=>({...v,title:String(f.get(`task-title-${i}`)||''),due:String(f.get(`task-due-${i}`)||''),priority:Number(f.get(`task-priority-${i}`)||2)}));draft.otherDeliverables=String(f.get('otherDeliverables')||'');draft.unresolved=String(f.get('unresolved')||'');}}
function detail(p){const u=c();return `<button class="text-button" data-action="home">${u.backHome}</button><div class="detail-header"><div><h1>${esc(p.name)}</h1><div class="project-meta"><span class="badge">${u.stages[p.stage]}</span><span class="muted">${esc(p.client||u.emptyMeta)} · ${p.deliverables.length} ${u.items}</span></div></div><div class="actions">${!p.legacy?btn(bc().readOnly,'commercial',true):''}${btn(u.editInfo,'edit-project',true)}<button type="button" class="btn secondary danger-outline" data-action="delete-project">${u.deleteProject}</button></div></div>${p.legacy?`<p class="small muted">${bc().legacy}</p>`:''}<div class="tabs" role="tablist">${['deliverables','tasks','finance'].map(x=>`<button role="tab" aria-selected="${tab===x}" class="${tab===x?'active':''}" data-tab="${x}">${u[x]}</button>`).join('')}</div><div class="two-column"><div class="stack">${tab==='deliverables'?deliveryPanel(p):tab==='tasks'?taskPanel(p):financePanel(p)}</div><aside class="stack"><section class="panel"><h2>${u.pending}</h2><div class="spacer"></div><p class="source-text muted">${esc(p.unresolved||u.noPending)}</p></section><section class="panel"><h2>${u.overview}</h2>${savedReport(p.aiRun,lang,esc)}<div class="summary-line"><span>${u.reviewDate}</span><strong>${esc(p.reviewDate||u.unknown)}</strong></div><div class="summary-line"><span>${u.deliveryDate}</span><strong>${esc(p.deliveryDate||u.unknown)}</strong></div><p class="small muted">${u.stageNote}</p></section><details class="panel source-details"><summary>${u.source}</summary><p class="source-text">${esc(p.brief)}</p></details><section class="panel"><h2>${u.references}</h2>${p.referenceText.trim()?`<ul class="refs">${p.referenceText.split('\n').filter(x=>safeURL(x.trim())).map(x=>`<li><a href="${esc(safeURL(x.trim()))}" target="_blank" rel="noopener noreferrer">${esc(x.trim())}</a><div class="small muted">${u.unverified}</div></li>`).join('')}</ul>`:`<p class="small muted">${u.noRefs}</p>`}</section></aside></div>`;}
function deliveryPanel(p){const u=c();return `<section class="panel"><div class="section-head"><h2>${u.deliverables}</h2>${btn(u.newVideo,'edit-video',true)}</div><p class="muted small">${u.accepted} ${p.deliverables.filter(d=>d.accepted).length}/${p.deliverables.length}</p>${grouped(p.deliverables,lang,(_,rows,name,n)=>assetHeading(name,n)+rows.map(v=>`<div class="list-row"><div class="row-content"><h3>${esc(v.title)}</h3><p class="muted">${esc([assetDescription(v,lang),v.version].filter(Boolean).join(' · '))}</p><p class="small"><span class="badge">${u.stages[v.status]}</span> ${v.accepted?u.accepted:u.unconfirmed}</p>${v.needsReacceptance?`<p class="small acceptance-notice">${u.reacceptanceRequired}</p>`:''}</div><button class="text-button" data-action="edit-video" data-id="${esc(v.id)}">${u.edit}</button></div>`).join(''))||`<p class="muted">${u.noDeliverables}</p>`}${p.otherDeliverables?`<hr><h3>${assetCopy(lang).extras}</h3><p class="source-text">${esc(p.otherDeliverables)}</p>`:''}<hr><p class="small muted">${u.videoNote}</p></section>`;}
function taskPanel(p){const u=c();return `<section class="panel"><div class="section-head"><h2>${u.tasks}</h2>${btn(u.newTask,'edit-task',true)}</div>${p.tasks.map(t=>`<div class="list-row ${t.done?'done':''}"><label class="checkbox"><input type="checkbox" data-task="${esc(t.id)}" data-project="${esc(p.id)}" ${t.done?'checked':''} aria-label="${t.done?u.reopen:u.complete}: ${esc(t.title)}"></label><div class="row-content"><h3>${esc(t.title)}</h3><p class="muted small">${esc(dueLabel(t))} · ${u.priorities[t.priority-1]}</p></div><button class="text-button" data-action="edit-task" data-id="${esc(t.id)}">${u.edit}</button></div>`).join('')||`<p class="muted">${u.noProjectTasks}</p>`}<hr><p class="small muted">${u.stageNote}</p></section>`;}
function financePanel(p){const u=c(),f=finances(p);return `<div class="money-grid"><div class="card"><span class="muted">${u.profit}</span><strong>${f.profit===null?u.notCalculated:money(f.profit,p.finance.currency)}</strong><p class="small muted">${u.profitNote}</p></div><div class="card"><span class="muted">${f.balance!==null&&f.balance<0?u.overpaid:u.balance}</span><strong>${f.balance===null?u.notCalculated:money(Math.abs(f.balance),p.finance.currency)}</strong><p class="small muted">${u.moneyScope}</p></div></div><form id="finance" class="panel"><h2>${u.finance}</h2><p class="muted small">${u.financeNote}</p><div class="spacer"></div>${select(u.currency,'currency',[['CNY',u.cny],['KRW',u.krw]],p.finance.currency)}<div class="grid-2">${['clientCap','contract','cost','received','paid'].map(k=>field(u[k],k,p.finance[k]??'','number','min="0" step="0.01"')).join('')}</div><div class="summary-line"><span>${u.cash}</span><strong>${f.cash===null?u.notCalculated:money(f.cash,p.finance.currency)}</strong></div><p class="muted small">${u.cashNote}</p><div class="form-actions"><button class="btn" type="submit">${u.save}</button></div></form>`;}
function deleteProjectDialog(){
 const p=project(),u=c(),dialog=document.querySelector('#editor');if(!p)return;
 dialog.setAttribute('aria-label',u.deleteProject);
 dialog.innerHTML=`<h2>${u.deleteTitle}</h2><p class="delete-project-name">${esc(p.name)}</p><p>${u.deleteScope}</p><ul class="delete-scope"><li>${u.deliverables}: ${p.deliverables.length}</li><li>${u.tasks}: ${p.tasks.length}</li><li>${u.finance}</li><li>${bc().business} · ${bc().quoteVersion}: ${p.business.quotes.length}</li></ul><p class="small muted">${u.deleteWarning}</p><button type="button" class="text-button" data-action="export">${u.backup}</button><div id="delete-error" class="error" role="alert"></div><div class="form-actions"><button type="button" class="btn secondary" data-action="close-dialog" autofocus>${u.cancel}</button><button type="button" class="btn danger" data-action="confirm-delete-project" data-id="${esc(p.id)}">${u.confirmDeleteProject}</button></div>`;
 dialog.showModal();dialog.querySelector('[data-action="close-dialog"]').focus();
}
function editDialog(kind,id){const p=project(),u=c(),dialog=document.querySelector('#editor');let content,title;
 if(kind==='project'){title=u.editInfo;content=baseFields(p,true)+area(u.pending,'unresolved',p.unresolved,3)+`<p class="muted small">${u.revisionHint}</p>`;}
 else if(kind==='task'){const t=p.tasks.find(t=>t.id===id)||{title:'',due:'',priority:2};title=id?u.edit:u.newTask;content=field(u.taskTitle,'title',t.title,'text','required maxlength="200"')+`<div class="grid-2">${field(u.due,'due',t.due,'date')}${select(u.priority,'priority',priorities(),t.priority)}</div>`;}
 else{const v=p.deliverables.find(v=>v.id===id)||{title:'',seconds:null,aspect:'9:16',platform:'',version:'',status:'planning',accepted:false};title=id?u.edit:u.newVideo;content=assetInputs(v,lang,{field,select,u})+field(u.version,'version',v.version,'text','maxlength="80"')+select(u.videoStage,'status',['planning','editing','review','delivery'].map(x=>[x,u.stages[x]]),v.status)+`<label class="checkbox"><input type="checkbox" name="accepted" ${v.accepted?'checked':''}>${u.approval}</label><p id="acceptance-notice" class="small acceptance-notice" role="status">${v.needsReacceptance?u.reacceptanceRequired:''}</p>`;}
 if(kind==='video'&&p.phase==='business')content=content.slice(0,content.indexOf('<label class="field"><span>'+u.version));
 dialog.innerHTML=`<form id="edit" data-kind="${kind}" data-id="${esc(id||'')}" data-project="${esc(p.id)}"><h2>${title}</h2><div class="error" id="edit-error" role="alert"></div>${content}<div class="form-actions">${btn(u.cancel,'close-dialog',true)}<button class="btn" type="submit">${u.save}</button></div></form>`;dialog.setAttribute('aria-label',title);dialog.showModal();}
function previewAcceptanceChange(form){
 if(form?.id!=='edit'||form.dataset.kind!=='video'||project()?.phase==='business')return;
 const previous=data.projects.find(p=>p.id===form.dataset.project)?.deliverables.find(v=>v.id===form.dataset.id);
 const checkbox=form.elements.accepted,notice=form.querySelector('#acceptance-notice');
 const invalidated=requiresReacceptance(previous,Object.fromEntries(new FormData(form)));
 if(invalidated){checkbox.checked=false;notice.textContent=c().reacceptanceOnSave;}
 else{if(checkbox.disabled)checkbox.checked=previous.accepted;notice.textContent=previous?.needsReacceptance?c().reacceptanceRequired:'';}
 checkbox.disabled=invalidated;
}
function download(value,name){const url=URL.createObjectURL(new Blob([value],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
app.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
 if(b.closest('.print-dialog,.rate-book'))return;
 if(b.dataset.action==='use-rates'){disposeRates=openRatePicker(b.closest('form'),lang,rateUI());return;}
 if(b.dataset.action==='preview-quote'){showCustomerVersion(project(),b.dataset.id,lang,deskUI());return;}
 if(b.dataset.action==='jump-quote'){
  const record=app.querySelector('.quote-record');
  if(record){record.open=true;record.scrollIntoView({block:'start'});}
  return;
 }
 if(bizDirty&&!b.closest('form[id^="biz-"]')){if(!confirm(lang==='ko'?'저장하지 않은 입력을 버리고 이동할까요?':'有尚未保存的内容，放弃这些修改并切换吗？'))return;bizDirty=false;dirtyBusinessForms.clear();}
 if(b.dataset.workspace){search='';quoteFilter='current';businessFilter='current';go(b.dataset.workspace==='execution'?'home/execution':b.dataset.workspace==='quotes'?'home/quotes':'home');return;}
 if(b.dataset.quoteFilter){quoteFilter=b.dataset.quoteFilter;search='';render();return;}
 if(b.dataset.businessFilter){businessFilter=b.dataset.businessFilter;render();return;}
 if(b.dataset.businessTab){go(b.dataset.businessTab==='quote'?'quote/'+project().id:'business/'+project().id+'/'+b.dataset.businessTab);return;}
 if(b.dataset.language){lang=b.dataset.language;
  if(ai.result)ai.base=JSON.stringify({...JSON.parse(ai.base),language:lang});try{localStorage.setItem('production-studio:language',lang);}catch{}render();return;}
 if(b.dataset.filter){filter=b.dataset.filter;render();return;}
 if(b.dataset.tab){tab=b.dataset.tab;render();return;}
 const a=b.dataset.action;
 if(a==='rates'){go('rates');return;}
 if(a==='open-quote'){go('quote/'+b.dataset.id);return;}
 if(a==='pick-quote'||a==='back-quotes'){quoteFilter=a==='pick-quote'?'new':'current';search='';go('home/quotes');return;}
 if(a==='add-fee'||a==='remove-fee'){changeFeeRows(b,lang,{field,select,btn});return;}
 if(a==='save-quote-draft'||a==='discard-quote-draft'){
  const form=b.closest('form'),discard=a==='discard-quote-draft',t=productionText(lang);
  if(discard&&!confirm(t.sure))return;
  const v=project().business;
  if(!discard&&v.draft&&v.draft.revision!==v.revision&&!confirm(t.replace))return;
  if([...dirtyBusinessForms].some(k=>k!==form.id)){notify(lang==='ko'?'먼저 후속 연락 내용을 저장하세요.':'请先保存商务跟进的修改。');return;}
  handleBusinessForm(form,Object.fromEntries(new FormData(form)),discard?'discard':'draft');return;
 }
 if(a==='remove-proposed'){if(confirm(c().confirmRemove)&&updateProject(project().id,p=>{if(p.phase!=='business')throw Error('alreadyStarted');const before=requirementSnapshot(p);p.deliverables=p.deliverables.filter(d=>d.id!==b.dataset.id);invalidateRequirements(p,before);})){render();notify(c().saved);}return;}
 if(a==='commercial'){go('business/'+project().id+'/start');return;}
 if(a==='delete-project'){deleteProjectDialog();return;}
 if(a==='confirm-delete-project'){
  try{data=removeProject(localStorage,b.dataset.id);}catch{document.querySelector('#delete-error').textContent=c().deleteFailed;return;}
  document.querySelector('#editor').close();tab='deliverables';filter='current';search='';go('home');notify(c().projectDeleted);return;
 }
 if(a==='ai-generate'){generateAI();return;}
 if(a==='ai-cancel'){ai.controller?.abort();ai.controller=null;ai.busy=false;render();return;}
 if(a==='ai-dismiss'){ai.result=null;ai.error='';ai.lastMetrics=null;render();return;}
 if(a==='ai-apply'){collectDraft();if(ai.base!==JSON.stringify({id:draft.id,...agentInput(draft,lang)})){notify(AI_COPY[lang].stale);return;}const previous=draft;draft=mergePlan(draft,ai.result,uid);if(!saveDraft()){draft=previous;return;}ai.result=null;step=1;render();notify(AI_COPY[lang].added);window.scrollTo({top:0});return;}

 if(a==='home'){
  if(quotePage()&&project()){quoteFilter=project().phase==='execution'||!activeInquiry(project())?'archive':inQuotes(project())?'current':'new';search='';go('home/quotes');}
  else go(project()?.phase==='execution'?'home/execution':'home');
 }else if(a==='new')startDraft();else if(a==='open'){tab='deliverables';go('project/'+b.dataset.id);}else if(a==='sample')sample();else if(a==='wizard-back'){collectDraft();saveDraft();step--;render();window.scrollTo({top:0});}
 else if(a==='reset-draft'){if(confirm(c().confirmClear)){draft=emptyDraft();step=0;ai.result=null;ai.error='';ai.lastMetrics=null;saveDraft();render();}}
 else if(a==='add-video'||a==='add-task'){collectDraft();if(a==='add-video')draft.deliverables.push({id:uid(),category:b.dataset.category||'film',title:'',seconds:'',aspect:'',platform:''});else draft.tasks.push({id:uid(),title:'',due:'',priority:2});saveDraft();const y=window.scrollY;render();window.scrollTo({top:y});}
 else if(a==='remove-video'||a==='remove-task'){collectDraft();const key=a==='remove-video'?'deliverables':'tasks';const row=draft[key][Number(b.dataset.index)];if(!row.title||confirm(c().confirmRemove)){draft[key].splice(Number(b.dataset.index),1);saveDraft();const y=window.scrollY;render();window.scrollTo({top:y});}}
 else if(a==='edit-project')editDialog('project');else if(a==='edit-task')editDialog('task',b.dataset.id);else if(a==='edit-video')editDialog('video',b.dataset.id);else if(a==='close-dialog')document.querySelector('#editor').close();
 else if(a==='export'){try{download(JSON.stringify({...readStore(localStorage),exportedAt:new Date().toISOString()},null,2),'studio-backup-'+today()+'.json');notify(c().exported);}catch{notify(c().loadError);}}
 else if(a==='raw')download(raw,'studio-original-data.json');else if(a==='import')document.querySelector('#backup-file')?.click();
});
app.addEventListener('input',e=>{if(e.target.closest('form[id^="biz-"]')){bizDirty=true;dirtyBusinessForms.add(e.target.closest('form').id);}if(e.target.form?.id==='biz-quote')refreshPrices(e.target.form,project(),lang,money);if(['version','status','category','quantity','quantityMax'].includes(e.target.name))previewAcceptanceChange(e.target.closest('form'));if(e.target.id==='project-search'){search=e.target.value;document.querySelector('#project-list').innerHTML=projectRows();}else if(e.target.closest('#wizard')){
 collectDraft();saveDraft();
 if(step===1&&/^video-(title|quantity|quantityMax)-/.test(e.target.name)){
  const section=e.target.closest('.asset-group');
  const rows=draft.deliverables.filter(x=>x.title.trim()&&x.category===section.dataset.assetCategory);
  section.querySelector('.asset-heading strong').textContent=rows.every(validAsset)&&grouped(rows,lang,(_k,_r,_name,count)=>count)||'—';
 }
 if(ai.result&&['brief','reviewDate','deliveryDate'].includes(e.target.name)){
  const stale=ai.base!==JSON.stringify({id:draft.id,...agentInput(draft,lang)});
  const note=document.querySelector('#report-stale');if(note)note.hidden=!stale;
 }
}});
app.addEventListener('change',async e=>{const el=e.target;
 if(el.form?.id==='biz-quote')refreshPrices(el.form,project(),lang,money);
 if(el.name==='category'){toggleAssetFields(el);previewAcceptanceChange(el.form);}
 if(el.name?.startsWith('video-category-')){
  const i=Number(el.name.slice('video-category-'.length));
  collectDraft();saveDraft();render();
  app.querySelector('[name="video-category-'+i+'"]')?.focus();return;
 }
 if(el.id==='analysis-mode'){ai.mode=el.value;return}
 if(['version','status'].includes(el.name))previewAcceptanceChange(el.closest('form'));
 if(el.dataset.task){const ok=updateProject(el.dataset.project,p=>{const t=p.tasks.find(t=>t.id===el.dataset.task);if(t&&p.phase==='execution')t.done=el.checked;});if(ok){render();notify(c().saved);}else el.checked=!el.checked;}
 if(el.id==='backup-file'&&el.files?.[0]){const f=el.files[0];if(f.size>10*1024*1024){notify(c().tooLarge);return;}try{data=mergeBackup(localStorage,JSON.parse(await f.text()));render();notify(c().imported);}catch{notify(c().importError);}}
});
app.addEventListener('submit',e=>{e.preventDefault();const form=e.target,u=c();
 if(form.id==='wizard'){if(form.querySelector('[type="submit"]').disabled)return;collectDraft();const err=validateDraft(draft);if(err){document.querySelector('#form-error').textContent=err==='invalidQuantity'?assetCopy(lang).invalid:u[err];return;}if(!saveDraft())return;
  if(step<2){step++;render();window.scrollTo({top:0});return;}
  try{data=commitDraft(localStorage,draft);const id=draft.id;try{localStorage.removeItem(DRAFT_KEY);}catch{}draft=null;tab='tasks';go('project/'+id);notify(u.created);}catch{notify(u.storageError);}return;
 }
 const f=Object.fromEntries(new FormData(form).entries());
 if(form.id.startsWith('biz-')){if([...dirtyBusinessForms].some(id=>id!==form.id)&&!confirm(lang==='ko'?'다른 입력 영역의 미저장 내용을 버리고 이 영역을 저장할까요?':'其他区域还有未保存的内容。放弃那些修改，只保存当前区域吗？'))return;handleBusinessForm(form,f);return;}
 if(form.id==='finance'){if(updateProject(project().id,p=>{p.finance={currency:f.currency,...Object.fromEntries(['clientCap','contract','cost','received','paid'].map(k=>[k,f[k]===''?null:Number(f[k])]))};})){render();notify(u.saved);}return;}
 if(form.id==='edit'){const kind=form.dataset.kind,id=form.dataset.id,pid=form.dataset.project;
  if(kind==='project'){const err=validateDraft({...f,clientCap:''});if(err){document.querySelector('#edit-error').textContent=u[err];return;}}
  else if(!f.title.trim()){document.querySelector('#edit-error').textContent=u.titleRequired;return;}
  if(kind==='video'&&!validAsset(f)){document.querySelector('#edit-error').textContent=assetCopy(lang).invalid;return;}
  let acceptanceReset=false;
  const ok=updateProject(pid,p=>{const before=requirementSnapshot(p);if(kind==='project')Object.assign(p,f);else if(kind==='task'){const item=p.tasks.find(t=>t.id===id);const changed={title:f.title,due:f.due,priority:Number(f.priority)};if(item)Object.assign(item,changed);else p.tasks.push({id:uid(),...changed,done:false});}else{const item=p.deliverables.find(v=>v.id===id);const changed={...assetFields(f),title:f.title,seconds:f.seconds?Number(f.seconds):null,aspect:f.aspect,platform:f.platform,version:f.version,status:f.status,accepted:f.accepted==='on'};if(p.phase==='business'){changed.version=item?.version||'';changed.status=item?.status||'planning';changed.accepted=false;}if(item){acceptanceReset=requiresReacceptance(item,changed);Object.assign(item,reviseDeliverable(item,changed));}else p.deliverables.push({id:uid(),...changed});}invalidateRequirements(p,before);});
  if(ok){document.querySelector('#editor').close();render();notify(acceptanceReset?u.reacceptanceSaved:u.saved);}
 }
});
window.addEventListener('beforeunload',e=>{if(bizDirty){e.preventDefault();e.returnValue='';}});
window.addEventListener('hashchange',()=>{bizDirty=false;dirtyBusinessForms.clear();ai.controller?.abort();ai.controller=null;ai.busy=false;render();window.scrollTo({top:0});});
window.addEventListener('storage',e=>{if(e.key===STORE_KEY){try{data=readStore(localStorage);if(route()!=='new'&&!bizDirty&&!document.querySelector('#editor')?.open)render();}catch{notify(c().loadError);}}});
render();

function aiPanel(){
 const u=AI_COPY[lang];
 return `<section class="panel ai-panel"><h2>${u.title}</h2><p>${u.intro}</p>${modePicker(lang,ai.mode)}<p class="small muted" id="ai-status">${ai.configured===true?u.ready:ai.configured===false?u.notReady:ai.configured==='error'?u.statusFailed:u.statusUnknown}</p><div class="actions">${btn(ai.busy?u.working:u.generate,'ai-generate')}${ai.busy?btn(u.cancel,'ai-cancel',true):''}</div><p role="status" class="ai-status">${ai.busy?(ai.mode==='deep'?reportCopy(lang).wait:u.working):''}</p>${ai.error?metricsHTML(ai.lastMetrics,lang):""}${ai.error?`<p class="ai-error" role="alert">${esc(u.errors[ai.error]||u.failed)}</p>`:''}</section>${ai.result?proposalHTML(ai.result,lang,esc,draft.brief):''}`;
}
async function checkAIStatus(){
 try{const r=await fetch('/api/agent/status');if(!r.ok)throw Error();const result=await r.json();ai.configured=result.configured===true;}catch{ai.configured='error';}
 const el=document.querySelector('#ai-status');if(el){const u=AI_COPY[lang];el.textContent=ai.configured===true?u.ready:ai.configured===false?u.notReady:u.statusFailed;}
}
async function generateAI(){
 if(ai.busy||app.querySelector('[data-action="ai-generate"]')?.disabled)return;collectDraft();const error=validateDraft(draft);if(error){document.querySelector('#form-error').textContent=c()[error];return;}if(!saveDraft())return;
 if(draft.brief.length>MAX_BRIEF){ai.error='INVALID_INPUT';render();return;}
 ai.busy=true;ai.result=null;ai.error='';ai.lastMetrics=null;const input=agentInput(draft,lang),base=JSON.stringify({id:draft.id,...input});ai.base=base;
 const deep=ai.mode==='deep';if(deep)input.mode='deep';
 const controller=new AbortController();ai.controller=controller;
 const stamp=performance.now();
 const elapsed=()=>Math.round(performance.now()-stamp);
 const tick=setInterval(()=>{
  if(ai.controller!==controller){clearInterval(tick);return;}
  const node=app.querySelector('.ai-panel .ai-status');
  if(node)node.textContent=(deep?reportCopy(lang).wait:AI_COPY[lang].working)+' · '+Math.floor(elapsed()/1000)+(lang==='ko'?'초':' 秒');
 },1000);
 const timer=setTimeout(()=>{controller.abort();if(ai.controller===controller){ai.error='TIMEOUT';ai.lastMetrics={elapsedMs:elapsed(),partial:true};ai.busy=false;ai.controller=null;render();}},deep?555000:95000);render();
 try{
  const response=await fetch('/api/agent/plan',{method:'POST',headers:{'Content-Type':'application/json','X-Analysis-Progress':'1'},body:JSON.stringify(input),signal:controller.signal});
  const result=await response.json();
  if(ai.controller!==controller)return;
  if(!response.ok||result.error){ai.lastMetrics=result.metrics||null;throw Error(result.error?.code||'UPSTREAM_ERROR');}
  if(!result.plan||!Array.isArray(result.plan.deliverables)||!Array.isArray(result.plan.tasks)||!Array.isArray(result.plan.questions)||!result.run)throw Error('INVALID_RESPONSE');
  if(ai.controller===controller&&route()==='new'&&draft&&base===JSON.stringify({id:draft.id,...agentInput(draft,lang)}))ai.result=result;
 }catch(e){if(!controller.signal.aborted&&ai.controller===controller){ai.error=e.message;ai.lastMetrics??={elapsedMs:elapsed(),partial:true};}}
 finally{clearInterval(tick);clearTimeout(timer);if(ai.controller===controller){ai.busy=false;ai.controller=null;if(route()==='new'){render();document.querySelector(ai.result?'.ai-preview':'.ai-panel')?.scrollIntoView({block:'start',behavior:'smooth'});}}}
}
if(route()==='new')checkAIStatus();

function handleBusinessForm(form,f,action='save'){
 const b=bc(),pid=project()?.id;if(!pid)return;
 try{
  data=changeStore(localStorage,s=>{
   const p=s.projects.find(p=>p.id===pid);if(!p)throw Error('MISSING');
   if(p.phase!=='business')throw Error('alreadyStarted');
   if(renderedQuotes.has(form)&&renderedQuotes.get(form)!==quoteState(p))throw Error('concurrent');
   if(form.id==='biz-requirements'){
    const err=validateDraft(f);if(err)throw Error(err);
    const before=requirementSnapshot(p);
    for(const k of ['name','client','brief','referenceText','reviewDate','deliveryDate','otherDeliverables','unresolved'])p[k]=String(f[k]||'').trim();
    p.business.requirements=Object.fromEntries(REQUIREMENT_KEYS.map(k=>[k,String(f[k]||'').trim()]));
    p.finance.clientCap=f.clientCap===''?null:Number(f.clientCap);p.finance.currency=f.currency;
    invalidateRequirements(p,before);
   }else if(form.id==='biz-confirm-requirements')confirmRequirements(p,f);
   else if(form.id==='biz-followup')changeBusinessStatus(p,f);
   else if(form.id==='biz-quote'){
    if(action==='discard')p.business.draft=null;
    else{
     if(!activeInquiry(p))throw Error('inactive');
     const production=readProduction(form),pricing=priceInput(form,p);
     if(action==='draft'){
      p.business.draft=sanitizeDraft({...f,production,currency:p.finance.currency,revision:p.business.revision,at:new Date().toISOString()});
     }else{
      if(p.business.draft&&(!production||p.business.draft.revision!==p.business.revision))throw Error('draftPending');
      addQuote(p,{...f,pricing,production,currency:production||pricing?p.finance.currency:f.currency});
     }
    }
   }
   else if(form.id==='biz-accept-quote')acceptQuote(p,f,today());
   else if(form.id==='biz-start')startProduction(p,f,today());
   p.updatedAt=new Date().toISOString();
  });
  bizDirty=false;dirtyBusinessForms.clear();
  if(form.id==='biz-start'){tab='tasks';go('project/'+pid);notify(b.startSaved);}else{render();notify(action==='draft'?productionText(lang).saved:b.saved);
   if(form.id==='biz-quote'&&action==='save')app.querySelector('.quote-record')?.scrollIntoView({block:'start'});
  }
 }catch(e){const t=productionText(lang),quoteErrors={sheetError:t.error,draftPending:t.hold,concurrent:t.stale};
 form.querySelector('.error').textContent=quoteErrors[e.message]||(e.message==='priceError'?assetCopy(lang).priceError:b.errors[e.message]||c()[e.message]||b.saveFailed);form.querySelector('.error').scrollIntoView({block:'center'});}
}
