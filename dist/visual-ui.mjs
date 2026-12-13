import {metricsHTML} from './report.mjs';
import {VISUAL} from './visual-copy.mjs';
import {isPicture,visualSource,timestamp} from './visual-media.mjs';
import {AI_COPY} from './agent-ui.mjs';
import {MAX_BRIEF} from './brief-limits.mjs';

export function visualHTML(lang){
 const u=VISUAL[lang];
 return `<section class="visual-studio" aria-label="${u.title}">
  <div class="visual-links">
   <p class="small muted">${u.linkHint}</p>
   <div class="actions"><select class="link-select" id="visual-urls" aria-label="${u.select}" hidden></select>
    <button type="button" class="btn secondary" id="visual-link">${u.link}</button></div>
   <div id="visual-link-info"></div>
  </div>
  <div class="brief-head"><h3>${u.title}</h3><div class="actions">
   <button type="button" class="btn secondary" id="visual-doc" hidden></button>
   <button type="button" class="btn secondary" id="visual-pick">${u.pick}</button>
   <input type="file" hidden multiple id="visual-input" accept="image/png,image/jpeg,image/webp" aria-label="${u.pick}">
  </div></div>
  <p class="small muted">${u.hint}</p>
  <div id="visual-body"></div>
  <dialog id="visual-zoom"><div class="visual-tools"><span></span><button type="button" class="text-button">${u.close} ×</button></div><img></dialog>
  <div role="status" id="visual-state"></div><div id="visual-metrics"></div>
  <button type="button" class="text-button" id="visual-stop" hidden>${u.cancel}</button>
  <div id="visual-review" hidden>
   <label class="field"><span>${u.review}</span><textarea rows="10" id="visual-result"></textarea><small>${u.reviewHint}</small></label>
   <div class="actions"><button type="button" class="btn" id="visual-adopt">${u.adopt}</button>
    <button type="button" class="text-button" id="visual-discard">${u.discard}</button></div>
  </div>
  <div role="alert" id="visual-error"></div>
  <button type="button" class="text-button" id="visual-next" hidden>${u.nextAction}</button>
 </section>`;
}
const ref=text=>text.split(/\r?\n/).filter(x=>x.trim()).map(x=>'[REF] '+x.trim()).join('\n');
const clean=s=>String(s).replace(/[\n\r\[\]]/g,' ').slice(0,120);
function report(items,selected,mode,u){
 return items.map((v,i)=>{
  const lines=[],label=clean(selected[i].credit||selected[i].label);
  if(v.transcript.trim()){
   if(mode!=='scan')lines.push(ref(label+' · '+u.text+'\n'+v.transcript));
   else lines.push('[OCR] '+label+'\n'+v.transcript.trim());
  }
  const notes=['visual','shots','questions','uncertain'].filter(k=>v[k].trim()).map(k=>u[k]+' · '+v[k]);
  if(notes.length)lines.push(ref(label+'\n'+notes.join('\n')));
  return lines.join('\n');
 }).filter(Boolean).join('\n\n');
}
const validUrl=x=>{try{const url=new URL(x);return /^https?:$/.test(url.protocol)&&!url.username&&!url.password}catch{return false}};
const post=async(path,body,signal)=>{
 const response=await fetch('/api/agent/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal});
 const r=await response.json();
 if(!response.ok)throw Object.assign(Error(r.error?.code||'failed'),{metrics:r.metrics});
 return r;
};
export function attachVisual(form,lang,onChange){
 const u=VISUAL[lang],box=form.querySelector('.visual-studio'),get=k=>box.querySelector('#visual-'+k);
 const body=get('body'),review=get('review'),out=get('result'),error=get('error'),status=get('state'),next=get('next');
 const name=form.elements.namedItem('name'),brief=form.elements.brief,urls=form.elements.referenceText;
 const info=get('link-info'),options=get('urls'),upload=form.querySelector('#brief-choose');
 const generate=form.querySelector('[data-action="ai-generate"]'),submit=form.querySelector('[type=submit]');
 let source,controller,job,media,page=0,images=[],mode='scan',documentFile,closed=false;
 const chosen=new Map();
 const zoom=get('zoom');
 zoom.querySelector('button').onclick=()=>zoom.close();
 zoom.onclose=()=>zoom.querySelector('img').removeAttribute('src');
 const dirty=()=>!review.hidden;
 const busy=()=>!!job||dirty();
 function closeMedia(keepChoices=false){
  if(!keepChoices)chosen.clear();
  if(zoom.open)zoom.close();controller?.abort();media?.close?.();media=null;source=null;images=[];body.replaceChildren();
 }
 function reset(){
  job?.abort();closed=true;closeMedia();
 }
 function sync(){
  const blocked=busy();
  generate.disabled=submit.disabled=upload.disabled=blocked;
  for(const el of box.querySelectorAll('button,select,input,textarea')){
   if(el.closest('#visual-review,#visual-zoom')||el===get('stop')||el.classList.contains('visual-expand'))continue;
   el.disabled=blocked||el.dataset.off==='true';
  }
  get('stop').hidden=!job;
 }
 function ready(){
  if(busy()){error.textContent=u.pending;return false}
  if(upload.disabled||submit.disabled){error.textContent=u.editing;return false}
  return true;
 }
 async function run(label,action){
  if(!ready())return;
  const task=new AbortController();job=task;
  const timeout=setTimeout(()=>task.abort(Error('TIMEOUT')),105000);
  next.hidden=true;status.textContent=label;error.textContent='';sync();
  try{await action(task.signal)}
  catch(e){
   if(!closed&&!task.signal.aborted&&e.name!=='AbortError')error.textContent=AI_COPY[lang].errors[e.message]||
    (e.message==='VISION_UNAVAILABLE'?u.visionErr:e.message==='imageSize'?u.imageSize:u.retry);
   if(task.signal.reason?.message==='TIMEOUT')error.textContent=AI_COPY[lang].errors.TIMEOUT;
  }finally{
   clearTimeout(timeout);
   if(status.textContent===label)status.textContent='';
   job=null;if(!closed)sync();
  }
 }
 get('stop').onclick=()=>job?.abort();
 function append(text,title){
  const value=text.trim();
  if(!value){error.textContent=u.empty;return false}
  if(brief.value.includes(value)){error.textContent=u.same;return false}
  const combined=[brief.value.trimEnd(),value].filter(Boolean).join('\n\n');
  if(combined.length>MAX_BRIEF){error.textContent=u.tooLong;return false}
  if(!name.value.trim())name.value=(title||u.briefName).slice(0,160);
  brief.value=combined;
  brief.dispatchEvent(new Event('input',{bubbles:true}));
  onChange();error.textContent='';status.textContent=u.ready;next.hidden=false;
  return true;
 }
 get('next').onclick=()=>{generate.focus();generate.scrollIntoView({block:'center'})};
 get('adopt').onclick=()=>{
  if(!append(out.value,source?.title))return;
  review.hidden=true;out.value='';
  chosen.clear();
  body.querySelectorAll('input:checked').forEach(el=>el.checked=false);
  count();sync();
 };
 get('discard').onclick=()=>{out.value='';review.hidden=true;error.textContent='';sync()};
 function selected(){
  return [...chosen.keys()].sort((a,b)=>a-b).map(i=>chosen.get(i));
 }
 function count(){
  if(!get('send'))return;
  const n=chosen.size;
  for(const input of body.querySelectorAll('input[type=checkbox]')){
   input.dataset.off=String(n>=6&&!input.checked);
  }
  get('unselect').hidden=n===0;
  get('choices').textContent=selected().map(x=>x.label).join(' · ');
  get('send').dataset.off=String(n===0);
  get('count').textContent=u.selected+' '+n+' / 6';
  sync();
 }
 function show(){
  const first=page*6,last=Math.min(media.count,first+6);
  const message=media.kind==='office'?u.office:media.kind==='bili'?u.preview:'';
  body.innerHTML=`<div class="visual-tools">
    <select id="visual-mode" aria-label="${u.title}">
      ${['scan','storyboard','reference'].map(k=>`<option value="${k}" ${mode===k?'selected':''}>${u[k]}</option>`).join('')}
    </select>
    <button class="text-button" type="button" id="visual-clear">${u.clear}</button>
   </div>
   <p class="small muted visual-title"></p>
   ${message?`<p class="small muted">${message} ${media.skipped?u.skipped+' · '+media.skipped:''}</p>`:''}
   <div class="visual-grid"></div>
   <div class="visual-tools"><button class="text-button" type="button" id="visual-all">${u.selectAll}</button>
   ${media.count>6?`<button type="button" class="text-button" data-off="${page===0}" id="visual-prev">‹ ${u.prev}</button>
   <button type="button" class="text-button" data-off="${last>=media.count}" id="visual-more">${u.next} ›</button>`:''}</div>
   <p class="small muted" id="visual-choices"></p>
   <button type="button" class="text-button" id="visual-unselect">${u.unselect}</button>
   <p class="small muted">${u.batch} ${u.privacy}</p>
   <div class="actions"><button class="btn" id="visual-send" type="button">${u.recognize}</button><span class="small muted" id="visual-count"></span></div>`;
  body.querySelector('.visual-title').textContent=source.title+' · '+(first+1)+'–'+last+' / '+media.count;
  get('mode').dataset.off=String(media.kind==='bili');
  get('mode').onchange=e=>{mode=e.target.value};
  if(media.count>6){
   const group=document.createElement('select');
   group.id='visual-group';group.setAttribute('aria-label',u.range);
   for(let i=0;i<media.count;i+=6)group.add(new Option((i+1)+'–'+Math.min(i+6,media.count),i/6));
   group.value=page;group.onchange=()=>load(source,Number(group.value));
   get('prev').after(group);
  }
  for(const [i,x] of images.entries()){
   const tile=document.createElement('label'),caption=document.createElement('span');
   tile.className='visual-tile';
   if(x.data){
    const img=new Image();img.src=x.data;img.alt=x.label;
    const check=document.createElement('input');check.type='checkbox';check.value=i;
    const key=first+i;
    if(media.count===1)chosen.set(key,x);
    check.checked=chosen.has(key);
    check.onchange=()=>{
     if(check.checked&&chosen.size<6)chosen.set(key,x);
     else chosen.delete(key);
     check.checked=chosen.has(key);count();
    };
    tile.append(img,check);
   }
   caption.textContent=x.data?x.label:x.error==='imageSize'?u.imageSize:u.error;
   tile.append(caption);
   const container=document.createElement('div');container.className='visual-cell';container.append(tile);
   if(x.data){
    const expand=document.createElement('button');
    expand.type='button';expand.className='visual-expand';expand.textContent=u.zoom;
    expand.setAttribute('aria-label',u.zoom+' · '+x.label);
    expand.onclick=()=>{
     zoom.querySelector('span').textContent=x.label;
     const image=zoom.querySelector('img');image.alt=x.label;image.src=x.data;
     zoom.showModal();
    };
    container.append(expand);
   }
   body.querySelector('.visual-grid').append(container);
  }
  if(images.some(x=>!x.data))error.textContent=media.kind==='bili'?u.incomplete:u.error;
  get('clear').onclick=()=>{closeMedia();error.textContent=status.textContent='';next.hidden=true};
  get('unselect').onclick=()=>{
   chosen.clear();body.querySelectorAll('input').forEach(x=>x.checked=false);count();
  };
  get('all').onclick=()=>{
   const checks=Array.from(body.querySelectorAll('input'));
   const on=!checks.every(x=>x.checked)&&chosen.size<6;
   for(const x of checks){
    const i=Number(x.value);
    if(on&&chosen.size<6)chosen.set(first+i,images[i]);
    else if(!on)chosen.delete(first+i);
    x.checked=chosen.has(first+i);
   }
   count();
  };
  if(get('prev'))get('prev').onclick=()=>load(source,page-1);
  if(get('more'))get('more').onclick=()=>load(source,page+1);
  get('send').onclick=()=>run(u.processing,async signal=>{
   const set=selected();
   if(media.kind==='bili')mode='reference';
   const start=performance.now(),meter=get('metrics');meter.replaceChildren();
   let result;
   try{result=await post('vision',{language:lang,mode,images:set.map(x=>x.data)},signal)}
   catch(err){meter.innerHTML=metricsHTML(err.metrics||{elapsedMs:performance.now()-start,partial:true},lang);throw err}
   meter.innerHTML=metricsHTML(result.metrics,lang);
   signal.throwIfAborted();
   const value=report(result.items,set,mode,u);
   if(!value){error.textContent=u.empty;return}
   out.value=value;review.hidden=false;review.scrollIntoView({block:'center'});
  });
  count();
 }
 function load(item,n=0){
  return run(u.loading,async signal=>{
   const same=item===source;
   closeMedia(same);source=item;page=n;
   if(!same)mode=item.mode;
   controller=new AbortController();
   const stop=()=>controller.abort();
   signal.addEventListener('abort',stop,{once:true});
   try{
    media=await visualSource(item,controller.signal);
    signal.throwIfAborted();
    if(!media.count){error.textContent=u.noImages;return}
    images=await media.batch(page*6,Math.min(page*6+6,media.count));
    signal.throwIfAborted();if(closed)return;
    show();body.scrollIntoView({block:'nearest'});
   }finally{signal.removeEventListener('abort',stop)}
  });
 }
 function add(files,pasted=false){
  if(!files.length||!ready())return;
  if(!files.every(isPicture)){error.textContent=u.error;return}
  if(pasted&&media?.kind==='image'){
   source.files.push(...files);
   return load(source,Math.floor((source.files.length-1)/6));
  }
  return load({files,mode:'reference',prefix:u.image,title:files[0].name.replace(/\.[^.]+$/,'')||u.briefName});
 }
 get('pick').onclick=()=>get('input').click();
 get('input').onchange=e=>{const files=Array.from(e.target.files);e.target.value='';add(files)};
 const paste=e=>{
  const files=Array.from(e.clipboardData?.files||[]).filter(isPicture);
  if(files.length&&form.isConnected){e.preventDefault();add(files,true);return}
  if(e.target!==urls||!form.isConnected)return;
  // Chat apps often include a title alongside a shared link. Extract addresses
  // only in the dedicated link field, leaving the original brief untouched.
  const text=e.clipboardData?.getData('text/plain')||'';
  const links=(text.match(/https?:\/\/[^\s<>"，。；、【】]+/ig)||[])
   .map(x=>x.replace(/[)\]）.,]+$/g,'')).filter(validUrl);
  if(!links.length||links.join('\n')===text.trim()||text.trim().split(/\s+/).every(validUrl)&&links.length===1)return;
  const before=urls.value.slice(0,urls.selectionStart),after=urls.value.slice(urls.selectionEnd);
  const value=[before.trimEnd(),links.join('\n'),after.trimStart()].filter(Boolean).join('\n');
  if(value.length>4000)return;
  e.preventDefault();urls.value=value;urls.dispatchEvent(new Event('input',{bubbles:true}));
 };
 form.addEventListener('paste',paste);
 box.ondragover=e=>e.preventDefault();
 box.ondrop=e=>{e.preventDefault();add(Array.from(e.dataTransfer.files))};
 function documentImages(file,total,empty){
  closeMedia();error.textContent=status.textContent='';next.hidden=true;
  const pdf=/\.pdf$/i.test(file.name);
  if(!pdf&&!/\.(docx|pptx)$/i.test(file.name)){
   documentFile=null;get('doc').hidden=true;status.textContent=u.legacy;return;
  }
  documentFile={files:[file],total,mode:empty?'scan':'storyboard',title:file.name.replace(/\.[^.]+$/,'')};
  get('doc').textContent=pdf?u.pages:u.read;get('doc').hidden=false;
  if(empty)load(documentFile);
 }
 get('doc').onclick=()=>{if(documentFile)load(documentFile)};
 function linkList(){
  info.replaceChildren();options.replaceChildren();
  const list=urls.value.split('\n').map(x=>x.trim()).filter(validUrl);
  for(const url of list)options.add(new Option(url,url));
  options.hidden=list.length<2;
 }
 urls.addEventListener('input',linkList);linkList();
 options.onchange=()=>info.replaceChildren();
 function displayLink(url,data){
  info.replaceChildren();
  const paragraph=document.createElement('p');
  const open=document.createElement('a');
  open.href=url;open.textContent=u.open+' ↗';open.target='_blank';open.rel='noopener noreferrer';open.referrerPolicy='no-referrer';
  const actions=document.createElement('div');actions.className='actions';actions.append(open);
  info.append(paragraph,actions);
  const button=(label,fn)=>{
   const b=document.createElement('button');b.type='button';b.className='btn secondary';b.textContent=label;b.onclick=fn;actions.append(b);
  };
  if(data.kind==='bili'){
   const title=data.title+' · '+data.owner+' · '+timestamp(data.duration)+' · '+data.id+' P'+data.part;
   paragraph.textContent=u.bili+'\n'+title+'\n'+(data.frames.length?u.preview:u.metadata);
   if(data.frames.length||data.cover)button(data.frames.length?u.more:u.cover,()=>load({bili:data,mode:'reference',title:data.title}));
   button(u.asRef,()=>append(ref(u.bili+' · '+clean(title)),data.title));
  }else{
   paragraph.textContent=data.text?u.document:(u[data.reason]||u.unavailable)+' '+u.manualHelp;
   const text=document.createElement('textarea');text.rows=4;text.placeholder=u.manual;text.setAttribute('aria-label',u.manual);
   text.value=data.text||'';info.insertBefore(text,actions);
   button(u.addText,()=>{if(append(text.value,u.briefName))text.value=''});
  }
 }
 get('link').onclick=()=>{
  const url=options.value;
  if(!url){urls.focus();error.textContent=u.choose;return}
  run(u.loading,async signal=>{
   let result;
   try{result=await post('reference',{url},signal)}catch{result={reason:'unavailable'}}
   if(!signal.aborted&&url===options.value)displayLink(url,result);
  });
 };
 return {add,documentImages,busy,reset,view:()=>get('doc').click()};
}
