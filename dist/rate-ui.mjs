import {gradeText,opts,gradeLabel,specForm} from './resource-fields.mjs';
import {grades,uses,profile,details} from './resource-grade.mjs';
import {listRates,saveRates,updateProfile,removeRates,groupRates,convertRate,readExcel,readBackup} from './rate-store.mjs';
import {days,sections,units,label,MAX_LINES,calculateProduction} from './production-quote.mjs';
import {productionText,rowHTML} from './production-ui.mjs';
import {today} from './model.mjs';
import {rateText} from './rate-copy.mjs';

const perPage=12;
const uniqueSources=rows=>[...new Map(rows.map(e=>[e.source,e])).values()];
const defaults=()=>({query:'',section:'',source:'',currency:'',kind:'',grade:'',use:'',page:0});
const reduced=s=>s.toLowerCase().normalize('NFKC').replace(/\s/g,'');
const manualId=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,'0')).join('');

export function openRatePicker(form,lang,ui){
 const dialog=document.querySelector('#editor');
 dialog.classList.add('rate-modal');
 dialog.setAttribute('aria-label',rateText[lang].picker);
 dialog.innerHTML='<div class="rate-book"></div>';
 const stop=mountRates(dialog.firstChild,lang,ui,form);
 dialog.onclose=()=>{
  stop();dialog.replaceChildren();dialog.classList.remove('rate-modal');
  dialog.removeAttribute('aria-label');dialog.onclose=null;
 };
 dialog.showModal();
 return stop;
}
function insert(form,v,lang,ui){
 const list=form.querySelector('.fee-lines');
 const first=list.firstElementChild;
 const blank=list.children.length===1&&[...first.querySelectorAll('input,select')].every(el=>
  el.tagName==='SELECT'?el.selectedOptions[0].defaultSelected||(!el.querySelector('[selected]')&&!el.selectedIndex):el.value===el.defaultValue)&&
  !first.querySelector('[name=line-name]').value&&!first.querySelector('[name=line-rate]').value;
 if(!blank&&list.children.length>=MAX_LINES)throw Error('limit');
 const html=rowHTML(v,form.elements.currency.value,lang,ui);
 if(blank)list.innerHTML=html;else list.insertAdjacentHTML('beforeend',html);
 form.elements.pricingMode.dispatchEvent(new Event('input',{bubbles:true}));
 form.dataset.rateFx=v.fx||form.dataset.rateFx||'';
 document.querySelector('#editor').close();
 list.lastElementChild.querySelector('[name=line-name]').focus();
 ui.notify(rateText[lang].inserted);
}

export function mountRates(root,lang,ui,form=null){
 const g=gradeText[lang],t=rateText[lang],p=productionText(lang),{esc,money,field,select}=ui;
 const controller=new AbortController(),{signal}=controller;
 let entries=[],batch=null,selected=new Set(),filters=defaults(),groups=[],shown=[],byID=new Map(),editing=null;
 const get=s=>root.querySelector(s);
 const button=(a,text,primary=false,id='')=>`<button type="button" data-rate="${a}" data-key="${esc(id)}" class="btn ${primary?'':'secondary'}">${esc(text)}</button>`;
 const choices=dict=>Object.keys(dict).map(k=>[k,label(dict,k,lang)]);
 const cur=['KRW','CNY'].map(k=>[k,k]);
 const title=form?t.picker:t.title;
 const heading=()=>`<div class="section-head"><div><h2>${title}</h2><p class="muted">${form?t.fix:t.intro}</p></div>${button('exit',form?t.close:t.back)}</div>`;
 const error=(e,prefix='')=>{
  if(signal.aborted)return;
  get('.error').textContent=prefix+(t.errors[e.message]||t.errors.storage);
  get('.error').scrollIntoView({block:'nearest'});
 };
 const alert='<div class="error" role="alert"></div>';
 function controls(){
  return `<div class="rate-upload"><div><h3>${t.import}</h3><p class="muted small">${t.supported}</p></div><div class="actions">
   ${button('import',t.import,true)}${button('new',t.manual)}</div>
   <input class="sr-only" type="file" id="price-files" multiple accept=".xlsx,.xls" aria-label="${t.import}"></div>`;
 }
 function management(){
  return `<details class="rate-sources"><summary>${t.manage}</summary>
   <div class="actions">${entries.length?button('backup',t.backup):''}${button('restore',t.restore)}
   <input class="sr-only" aria-label="${t.restore}" id="restore-rates" type="file" accept=".json"></div>${uniqueSources(entries).map(e=>`<div class="summary-line">
    <span>${esc(e.alias)} · ${entries.filter(x=>x.source===e.source).length} ${t.total} · ${t.at} ${esc(e.at)}</span>${button('drop',t.removeFile,false,e.source)}</div>`).join('')}</details>`;
 }
 function review(){
  const n=batch.books.reduce((total,b)=>total+b.skipped,0);
  return `<div class="panel rate-review"><h3>${t.review}</h3><p>${t.confidential}</p>
  ${batch.books.map((book,i)=>`<div class="rate-file">
    <span>${esc(book.name)}<small class="muted">${book.count} ${t.total}</small></span>
    ${field(t.alias,'alias-'+i,book.alias,'text','maxlength="100" required')}
    ${field(t.date,'date-'+i,book.date,'date')}
    ${select(g.use,'use-'+i,opts(uses,lang,g.unknown),book.use)}
    ${select(g.sourceGrade,'grade-'+i,opts(grades,lang,g.unknown),book.grade)}</div>`).join('')}
  <p class="muted small">${t.exclude} ${n} · ${t.kept} ${batch.duplicate}</p></div>`;
 }
 function browse(message=''){
  editing=null;
  const preview=!!batch;
  const records=preview?batch.fresh:entries;
  byID=new Map(records.map(e=>[e.id,e]));
  const sources=uniqueSources(records);
  const ids=new Set(records.map(e=>e.id));
  groups=groupRates(preview?[...records,...entries]:entries).filter(g=>g.items.some(e=>ids.has(e.id)));
  const statistic=(value,name)=>name===t.changed&&value?
   `<button type="button" data-rate="compare" aria-pressed="${filters.kind==='changed'}"><strong>${value}</strong>${name}</button>`:
   `<div><strong>${value}</strong>${name}</div>`;
  const kinds=['quoted','reference','package','manualLabel','cost','changed'];
  root.innerHTML=heading()+alert+`<p class="rate-status" role="status">${esc(message)}</p>`+
   (preview?review():controls())+
   `<div class="rate-stats">${statistic(sources.length,t.sources)}${statistic(groups.length,t.items)}${statistic(records.length,t.total)}${statistic(groups.filter(g=>g.changed).length,t.changed)}</div>
   ${preview||form?'':management()}
   <p class="muted small">${t.unitNote} ${t.merge}</p>
   ${records.length?`<div class="rate-tools">
    ${field(t.search,'query',filters.query,'search','autocomplete="off"')}
    ${select(p.group,'section',[['',t.section],...choices(sections)],filters.section)}
    ${select(t.filter,'kind',[['',t.all],...kinds.map(k=>[k==='manualLabel'?'manual':k,t[k]])],filters.kind)}
    ${select(t.currency,'currency',[['',t.all],...cur],filters.currency)}
    ${select(t.source,'source',[['',t.anySource],...sources.map(e=>[e.source,e.alias])],filters.source)}
    ${select(g.grade,'grade',opts(grades,lang,g.any).concat([['none',g.unknown]]),filters.grade)}
    ${select(g.use,'use',opts(uses,lang,g.any).concat([['none',g.unknown]]),filters.use)}
   </div>
   <div class="section-head rate-select"><span data-count></span><div class="actions">
   ${preview?button('select',t.pickAll)+button('unselect',t.pickNone):''}${button('clear',t.clear)}</div></div>
   <div class="rate-results"></div><div class="actions rate-pager"></div>`:
   `<div class="empty"><h3>${t.empty}</h3><p>${t.emptyHelp}</p></div>`}
   <p class="muted small">${t.privacy}</p>
   ${preview?`<div class="rate-commit"><strong data-selection></strong><div class="actions">${button('cancel',t.undo)}${button('commit',t.commit,true)}</div></div>`:''}`;
  if(records.length)results();
 }
 function count(){
  if(batch){
   get('[data-selection]').textContent=`${t.selected} ${selected.size} / ${batch.fresh.length}`;
   get('[data-rate=commit]').disabled=!selected.size;
  }
 }
 function results(){
  const f=filters,query=reduced(f.query);
  const matches=e=>(!f.grade||f.grade===(profile(e).grade||'none'))&&(!f.use||f.use===(profile(e).use||'none'))&&(!f.source||e.source===f.source)&&(!f.kind||f.kind==='changed'||e.kind===f.kind)&&
    (!f.currency||e.currency===f.currency);
  const search=g=>!query||g.items.some(v=>reduced([v.name,v.alias,v.sheet,gradeLabel(v,lang),label(sections,v.section,lang)].join(' ')).includes(query));
  get('[data-rate=compare]')?.setAttribute('aria-pressed',String(f.kind==='changed'));
  const filtered=groups.filter(g=>search(g)&&(!f.section||f.section===g.section)&&(f.kind!=='changed'||g.changed)&&g.items.some(e=>byID.has(e.id)&&matches(e)));
  shown=filtered.flatMap(g=>g.items.filter(e=>byID.has(e.id)&&matches(e)));
  const pages=Math.max(1,Math.ceil(filtered.length/perPage));
  f.page=Math.min(f.page,pages-1);
  get('[data-count]').textContent=`${t.filtered} · ${t.items} ${filtered.length} · ${t.total} ${shown.length}`;
  const item=e=>{
   const known=!byID.has(e.id);
   const note=`${esc(e.alias)} · ${e.kind==='manual'?'':esc(e.sheet)+' · '+(lang==='ko'?e.row+t.row:'第 '+e.row+' 行')+' · '}${esc(e.date||t.at+' '+e.at)}`;
   const action=batch?(known?t.known:`<input type="checkbox" aria-label="${esc(e.name)}" data-include="${e.id}" ${selected.has(e.id)?'checked':''}>`):
    form?button('use',t.use,true,e.id):button('grade',g.edit,false,e.id)+button('delete',t.remove,false,e.id);
   return `<div class="rate-line"><div><strong>${esc(e.name)}</strong><small class="muted">${note}</small><small class="rate-meta">${esc(gradeLabel(e,lang)||g.unknown)}</small></div>
    <span class="badge">${e.kind==='manual'?t.manualLabel:t[e.kind]}</span>
    <div class="rate-number"><strong>${money(e.rate,e.currency)}</strong><small class="muted">${e.currency} / ${label(units,e.unit,lang)} · ${label(days,e.day,lang)}</small></div>
    <div class="rate-action">${action}</div></div>`;
  };
  get('.rate-results').innerHTML=filtered.slice(f.page*perPage,(f.page+1)*perPage).map(g=>`<article class="rate-group">
   <div class="rate-caption"><span>${label(sections,g.section,lang)}</span>${g.changed?`<b>${t.changed}</b>`:''}</div>
   ${g.items.filter(e=>matches(e)||batch&&!byID.has(e.id)).map(item).join('')}</article>`).join('')||`<div class="empty">${t.none}</div>`;
  get('.rate-pager').innerHTML=pages>1?(f.page?button('prev',t.prev):'')+`<span>${f.page+1} / ${pages}</span>`+(f.page+1<pages?button('next',t.next):''):'';
  count();
 }
 async function load(message=''){
  const list=await listRates();
  if(signal.aborted)return;
  entries=form?list.filter(e=>e.kind!=='cost'):list;batch=null;filters=defaults();selected.clear();browse(message);
 }
 async function chooseFiles(files){
  if(!files.length)return;
  if(files.length>8)throw Error('limits');
  const known=new Set(entries.map(x=>x.id)),fresh=[],books=[];
  let duplicate=0;
  root.innerHTML=heading()+alert+`<div role="status" class="empty"></div>`;
  try{
   for(const [i,file] of files.entries()){
    get('[role=status]').textContent=`${t.reading} ${i+1} / ${files.length}`;
    const result=await readExcel(file,signal);
    if(signal.aborted)return;
    const existing=entries.find(x=>x.source===result.entries[0].source);
    const book={use:result.entries[0].profile?.use||'',grade:'',alias:existing?.alias||result.alias,date:existing?.date||'',count:0,skipped:result.skipped,name:file.name};
    for(const x of result.entries){
     if(known.has(x.id)){duplicate++;continue}
     known.add(x.id);book.count++;
     fresh.push({...x,alias:book.alias,at:today(),date:book.date,book:books.length});
    }
    books.push(book);
   }
   if(!fresh.length){browse(t.same);return}
   batch={fresh,books,duplicate};selected=new Set(fresh.map(x=>x.id));
   filters=defaults();browse(t.ready);
  }catch(e){if(!signal.aborted){browse();error(e)}}
 }
 async function save(rows){
  const added=await saveRates(rows);
  await load(`${t.written} ${added} · ${t.kept} ${rows.length-added+(batch?.duplicate||0)}`);
 }
 function edit(entry){
  editing=entry;
  const use=!!entry,pack=entry?.kind==='package',currency=use?form.elements.currency.value:'KRW';
  const fx=use&&entry.currency!==currency;
  const pick=(title,k,map,fallback)=>select(title,k,choices(map),entry?.[k]||fallback);
  root.innerHTML=heading()+alert+`<form class="panel rate-edit">
   <h3>${use?t.apply:t.manual}</h3>
   ${use?`<p class="rate-from">${t.from} · ${money(entry.rate,entry.currency)} ${entry.currency} · ${esc(entry.alias)}</p>
    ${entry.kind==='reference'?`<p class="badge">${t.warning}</p>`:''}
    ${pack?`<p>${t.scope}</p>`:''}
    ${fx?field(t.fx,'fx',form.dataset.rateFx||'','number','required min="0.000001" max="9999999" step="0.000001"',t.fxHint):''}
    <div class="summary-line"><b>${t.converted} · ${currency}</b><output></output></div>`:
    `${select(t.purpose,'kind',[['manual',t.sale],['cost',t.cost]],'manual')}<div class="grid-2">${field(t.alias,'alias',t.manualLabel,'text','required maxlength="100"')}${field(t.date,'date','','date')}</div>
     <div class="grid-2">${field(p.rate,'rate','','number','required min="0.01" max="999999999999" step="0.01"')}${select(t.currency,'currency',cur,currency)}</div>`}
   ${field(p.name,'name',entry?.name||'','text','required maxlength="160"')}
   ${pick(p.group,'section',sections,'production')}
   ${pack?'':`<div class="grid-2">${pick(p.phase,'day',days,'shoot')}${pick(p.unit,'unit',units,'person')}</div>`}
   ${use&&!pack?`<div class="grid-2">${['duration','qty'].map(k=>field(p[k],k,1,'number','required min=".01" max="9999" step=".01"')).join('')}</div>`:''}
   <div class="actions">${button('cancel',use?t.change:t.undo)}<button class="btn" type="submit">${use?t.apply:t.save}</button></div>
   </form>`;
  updateConversion();
  get('.rate-edit').scrollIntoView({block:'nearest'});
 }
 function updateConversion(){
  if(!editing)return;
  const currency=form.elements.currency.value;
  const v=convertRate(editing,currency,get('[name=fx]')?.value);
  get('output').textContent=v===null?'—':money(v,currency);
  get('[type=submit]').disabled=v===null;
 }
 let busy=false;
 async function run(fn){
  if(busy)return;
  busy=true;
  get('.error').textContent='';
  try{await fn()}catch(e){error(e)}finally{busy=false}
 }
 function submit(e){
  e.preventDefault();e.stopPropagation();
  run(async()=>{
   const values=Object.fromEntries(new FormData(e.target));
   if(e.target.dataset.profile){
    const row=byID.get(e.target.dataset.profile);
    if(!row||!await updateProfile(row,{...values,review:values.review==='on'}))throw Error('invalid');
    const fresh=await listRates();if(signal.aborted)return;
    entries=fresh;browse(g.saved);
    return;
   }
   const name=values.name.trim();
   if(!name)throw Error('invalid');
   if(editing){
    const currency=form.elements.currency.value;
    const v={day:'once',unit:'job',duration:'1',qty:'1',...values,name,rate:convertRate(editing,currency,values.fx)};
    try{calculateProduction({lines:[v],percent:0},currency)}catch{throw Error('invalid')}
    insert(form,v,lang,ui);
   }else{
    const source=manualId();
    const v={...values,name,rate:Number(values.rate),source,family:source,id:source+'-0-1',sheet:'Manual',row:1,kind:values.kind==='cost'?'cost':'manual',at:today()};
    try{readBackup({format:'studio-rates-v1',entries:[v]})}catch{throw Error('invalid')}
    await save([v]);
   }
  });
 }
 function change(e){
  const el=e.target;
  if(el.id==='price-files'){
   const files=Array.from(el.files);el.value='';
   run(()=>chooseFiles(files));
  }else if(el.id==='restore-rates'){
   const file=el.files[0];el.value='';
   if(file)run(async()=>{
    if(file.size>30*1024*1024)throw Error('limits');
    let rows;
    try{rows=readBackup(JSON.parse(await file.text()))}catch{throw Error('invalid')}
    if(confirm(`${t.restore} · ${rows.length} ${t.total}${lang==='ko'?'?':'？'}`))await save(rows);
   });
  }else if(el.dataset.include){
   if(el.checked)selected.add(el.dataset.include);else selected.delete(el.dataset.include);
   count();
  }else if(el.closest('.rate-tools')&&el.tagName==='SELECT'){
   filters[el.name]=el.value;filters.page=0;results();
  }else if(el.closest('.rate-review')){
   const [k,i]=el.name.split('-');
   batch.books[i][k]=el.value.trim();
   for(const x of batch.fresh)if(x.book===Number(i)){
    const val=batch.books[i][k];
    if(k==='use'||k==='grade'){
     if(k==='grade'&&(details(x.name).grade||details(x.name).area))continue;
     x.profile={...x.profile,[k]:val};
    }else x[k]=val;
   }
   const selector=get('.rate-tools [name=source]');
   for(const o of selector.options)if(o.value)o.textContent=batch.fresh.find(e=>e.source===o.value).alias;
   results();
  }
 }
 function click(e){
  const b=e.target.closest('[data-rate]');if(!b)return;
  const {rate:a,key}=b.dataset;
  if(a==='exit'){if(form)root.closest('dialog').close();else ui.go('home/quotes');return}
  if(a==='import'||a==='restore'){get(a==='import'?'#price-files':'#restore-rates').click();return}
  run(async()=>{
   if(a==='grade'&&!form&&!batch){
    const entry=byID.get(key),v=profile(entry);
    root.innerHTML=heading()+alert+`<form class="panel rate-edit" data-profile="${esc(key)}"><h3>${g.heading} · ${esc(entry.name)}</h3>
     <p>${esc(entry.alias)} · ${esc(entry.sheet)} #${entry.row} · ${money(entry.rate,entry.currency)}</p>
     <div class="spec-grid">${specForm(lang,{...v,section:entry.section},ui)}</div>
     <label class="checkbox"><input name="review" type="checkbox" ${v.review?'checked':''}>${g.hold}</label>
     <div class="actions">${button('cancel',t.undo)}<button class="btn" type="submit">${t.save}</button></div></form>`;
    get('.rate-edit').scrollIntoView({block:'nearest'});return;
   }
   if(a==='new'||a==='use'){edit(byID.get(key));return}
   if(a==='cancel'){if(get('[data-profile]')){browse();return;}if(batch)filters=defaults();batch=null;selected.clear();browse();return}
   if(a==='commit'){
    const rows=batch.fresh.filter(x=>selected.has(x.id));
    if(!rows.length||rows.some(x=>!x.alias))throw Error('invalid');
    await save(rows);root.scrollIntoView({block:'start'});return;
   }
   if(a==='backup'){
    const records=await listRates();
    ui.download(JSON.stringify({format:'studio-rates-v1',entries:records}),'studio-rates-'+today()+'.json');
    return;
   }
   if(a==='delete'||a==='drop'){
    const rows=entries.filter(x=>a==='drop'?x.source===key:x.id===key);
    if(rows.length&&confirm(`${t.sure}\n${a==='drop'?rows[0].alias:rows[0].name} · ${rows.length} ${t.total}`)){
     await removeRates(rows.map(x=>x.id));await load();
    }
    return;
   }
   if(a==='select'||a==='unselect'){
    for(const e of shown)if(a==='select')selected.add(e.id);else selected.delete(e.id);
    results();return;
   }
   if(a==='compare'){
    const was=filters.kind==='changed';filters=defaults();filters.kind=was?'':'changed';browse();
    get('.rate-tools').scrollIntoView({block:'start'});return;
   }
   if(a==='clear'){filters=defaults();browse();return}
   if(a==='prev'||a==='next'){filters.page+=a==='next'?1:-1;results();get('.rate-tools').scrollIntoView({block:'start'})}
  });
 }
 root.innerHTML=heading()+alert+`<p role="status">${t.loading}</p>`;
 root.addEventListener('input',e=>{
  if(e.target.name==='query'){filters.query=e.target.value;filters.page=0;results()}
  if(e.target.name==='fx')updateConversion();
 },{signal});
 root.addEventListener('change',change,{signal});
 root.addEventListener('click',click,{signal});
 root.addEventListener('submit',submit,{signal});
 load().catch(error);
 return ()=>controller.abort();
}
