import {attachVisual} from './visual-ui.mjs';
import {VISUAL} from './visual-copy.mjs';
import {isPicture} from './visual-media.mjs';
import {readBrief} from './brief-reader.mjs';
import {EXTENSIONS,MAX_BRIEF,MAX_FILE_MB} from './brief-limits.mjs';

const COPY={
  zh:{
    title:'上传客户 Brief',choose:'选择文件',drop:'或拖到这里',info:'PDF、PPT、Word · 单份 ' + MAX_FILE_MB + ' MB 以内 · 也可拖入图片',
    privacy:'文件在本机读取。可在下方选页识别扫描件、参考图片和分镜。',reading:'正在提取文字…',
    pagesRead:(n,t)=>'已读取 '+n+' / '+t+' 页',chars:n=>n.toLocaleString('zh-CN')+' 字符',
    check:'请核对下方原文，删除敏感信息后再用 AI 整理。',jump:'前往 AI 整理 ↓',
    existing:'已有客户需求，请选择如何放入新内容。',append:'追加到原文',replace:'替换原文',cancel:'取消',undo:'撤销导入',
    missing:'以下页面未读到文字，请手动补充',hidden:'已跳过隐藏页',preview:'预览提取文字',
    format:'请选择 PDF、PowerPoint 或 Word 文件。',many:'请一次选择一份文件，可分次追加。',
    oversize:'单份文件不能超过 '+MAX_FILE_MB+' MB，请拆分或压缩后再试。',large:'文档内部数据过大，请拆分文件或导出带文字的 PDF。',pages:'超过 200 页，请拆分后导入。',
    long:'总字数超过 32,000 字符，请先精简或分开导入。原文已保留。',
    empty:'未找到可读取的正文。请先识别扫描件或图片中的文字，再粘贴到下方。',
    invalid:'文件读取失败，请检查格式，或另存为 PDF、DOCX、PPTX 后再试。',
    timeout:'读取超时，请拆分文件或粘贴正文。',locked:'请使用已解除密码保护的副本。',
    legacy:'无法读取这份旧版文件，请另存为 DOCX、PPTX 或 PDF。'
  },
  ko:{
    title:'고객 브리프 불러오기',choose:'파일 선택',drop:'또는 여기에 놓기',info:'PDF, PPT, Word · 파일당 최대 ' + MAX_FILE_MB + ' MB · 이미지 드롭 지원',
    privacy:'기기에서 파일을 읽습니다. 아래에서 스캔 페이지, 이미지와 콘티를 선택해 인식하세요.',reading:'텍스트를 읽는 중…',
    pagesRead:(n,t)=>'총 '+t+'쪽 중 '+n+'쪽 읽음',chars:n=>n.toLocaleString('ko-KR')+'자',
    check:'아래 원문을 검토하고 민감한 정보를 지운 뒤 AI로 정리하세요.',jump:'AI 정리로 이동 ↓',
    existing:'기존 요청이 있습니다. 새 내용을 어떻게 반영할까요?',append:'기존 내용에 추가',replace:'원문 교체',cancel:'취소',undo:'불러오기 취소',
    missing:'텍스트가 없는 페이지를 직접 보완하세요',hidden:'숨겨진 페이지 제외',preview:'추출 내용 미리보기',
    format:'PDF, PowerPoint 또는 Word 파일을 선택하세요.',many:'한 번에 한 파일씩 추가하세요.',
    oversize:'파일당 최대 '+MAX_FILE_MB+' MB입니다. 파일을 나누거나 압축한 뒤 다시 시도하세요.',large:'문서 내부 데이터가 너무 큽니다. 나누거나 텍스트가 있는 PDF로 저장하세요.',pages:'200쪽을 초과했습니다. 나누어 불러오세요.',
    long:'32,000자를 초과했습니다. 내용을 줄이거나 파일을 나누세요. 기존 원문은 유지됩니다.',
    empty:'읽을 수 있는 본문이 없습니다. 스캔본이나 이미지의 문자를 인식한 뒤 아래에 붙여 넣으세요.',
    invalid:'파일을 읽지 못했습니다. 형식을 확인하거나 PDF, DOCX, PPTX로 다시 저장하세요.',
    timeout:'읽기 시간이 초과되었습니다. 파일을 나누거나 원문을 붙여 넣으세요.',locked:'암호를 해제한 사본을 선택하세요.',
    legacy:'이전 버전 파일을 읽지 못했습니다. DOCX, PPTX 또는 PDF로 다시 저장하세요.'
  }
};

export function uploadHTML(lang){
  const u=COPY[lang];
  return [
    '<section class="brief-upload" id="brief-upload" aria-label="'+u.title+'">',
    '<div class="brief-head"><div><h3>'+u.title+'</h3><div class="small muted">'+u.info+'</div></div>',
    '<div class="brief-pick"><button class="btn secondary" type="button" id="brief-choose">',
    '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6"/></svg>',
    u.choose+'</button><span class="small muted">'+u.drop+'</span></div></div>',
    '<input hidden type="file" multiple id="brief-file" accept=".jpg,.jpeg,.png,.webp,'+EXTENSIONS.map(x=>'.'+x).join(',')+'" aria-label="'+u.title+'">',
    '<div class="small muted">'+u.privacy+'</div>',
    '<div id="brief-state" role="status" aria-live="polite"></div><div id="brief-options"></div>',
    '<div id="brief-error" role="alert"></div></section>'
  ].join('');
}

export function attachUpload(form,lang,onChange){
  const box=form.querySelector('#brief-upload');
  if(!box)return;
  const visual=attachVisual(form,lang,onChange);
  const u=COPY[lang],get=id=>box.querySelector('#brief-'+id);
  const input=get('file'),choose=get('choose'),state=get('state'),actions=get('options'),error=get('error');
  const brief=form.elements.brief,name=form.elements.namedItem('name');
  const generate=form.querySelector('[data-action="ai-generate"]'),submit=form.querySelector('[type="submit"]');
  const lock=enabled=>{generate.disabled=submit.disabled=enabled};
  const button=(label,callback,primary=false)=>{
    const el=document.createElement('button');
    el.type='button';el.className=primary?'btn secondary':'text-button';el.textContent=label;
    el.onclick=callback;actions.append(el);
  };
  const clear=()=>{state.textContent=error.textContent='';actions.replaceChildren();lock(false)};
  const jump=()=>button(u.jump,()=>{generate.focus();generate.scrollIntoView({block:'center'})});
  const commit=(file,text,caption)=>{
    if(text.length>MAX_BRIEF){error.textContent=u.long;return}
    const previous=brief.value,originalName=name.value;
    if(!originalName.trim())name.value=file.name.replace(/\.[^.]+$/,'').slice(0,160);
    const autoName=name.value;
    brief.value=text;brief.scrollTop=0;
    onChange();clear();
    state.textContent=caption+'\n'+u.check;
    if(/\.(pdf|docx|pptx)$/i.test(file.name)){
      button(/\.pdf$/i.test(file.name)?VISUAL[lang].pages:VISUAL[lang].read,visual.view,true);
    }
    jump();
    button(u.undo,()=>{
      if(name.value===autoName)name.value=originalName;
      brief.value=previous;onChange();clear();
    });
    brief.addEventListener('input',()=>{if(!get('file').disabled&&!actions.querySelector('details')){
      actions.replaceChildren();jump();
    }},{once:true});
  };
  const load=async files=>{
    if(choose.disabled||visual.busy())return;
    if(files.length&&files.every(isPicture)){visual.add(files);return}
    if(files.length!==1){error.textContent=u.many;return}
    const file=files[0];
    let source;
    clear();lock(true);choose.disabled=input.disabled=true;state.textContent=u.reading;
    try{
      const controller=new AbortController();
      button(u.cancel,()=>controller.abort());
      const data=await readBrief(file,{signal:controller.signal,onPage:(index,total)=>{
        state.textContent=u.reading+' '+index+' / '+total;
      }});
      actions.replaceChildren();
      if(!box.isConnected)return;
      source={total:data.total,empty:false};
      const caption=[file.name,data.kind==='Word'?'Word':u.pagesRead(data.count,data.total),u.chars(data.text.length)].join(' · ')
        +(data.missing.length?'\n'+VISUAL[lang].missing+' · '+data.missing.join(', '):'')
        +(data.hidden.length?'\n'+u.hidden+' · '+data.hidden.join(', '):'');
      if(!brief.value.trim()){commit(file,data.text,caption);return}
      state.textContent=caption+'\n'+u.existing;
      const preview=document.createElement('details'),summary=document.createElement('summary'),content=document.createElement('div');
      summary.textContent=u.preview;content.textContent=data.text;
      preview.append(summary,content);actions.append(preview);
      button(u.append,()=>commit(file,brief.value.trimEnd()+'\n\n'+data.text,caption),true);
      button(u.replace,()=>commit(file,data.text,caption));
      button(u.cancel,clear);
    }catch(e){
      clear();
      if(e.message==='empty'&&e.total&&/\.(pdf|pptx|docx)$/i.test(file.name)){
        source={total:e.total,empty:true};state.textContent=VISUAL[lang].scanFound;return;
      }
      if(e.name==='AbortError')return;
      error.textContent=Object.hasOwn(u,e.message)&&typeof u[e.message]==='string'?u[e.message]:u.invalid;
    }finally{
      choose.disabled=input.disabled=false;
      if(source&&box.isConnected)visual.documentImages(file,source.total,source.empty);
    }
  };
  choose.onclick=()=>input.click();
  input.onchange=()=>{const files=Array.from(input.files);input.value='';if(files.length)load(files)};
  box.ondragover=e=>{e.preventDefault();box.classList.add('drag-over')};
  box.ondragleave=()=>box.classList.remove('drag-over');
  box.ondrop=e=>{e.preventDefault();box.classList.remove('drag-over');load(Array.from(e.dataTransfer.files))};
  return visual.reset;
}
