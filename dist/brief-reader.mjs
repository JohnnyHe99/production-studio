import {MAX_BRIEF, MAX_FILE, MAX_PAGES, EXTENSIONS} from './brief-limits.mjs';

// Read only requested PDF ranges. A large, image-heavy pitch deck should
// not require an additional full-size copy of the PDF on the UI thread.
export async function withPdf(file,signal,use,visual=false) {
  const chunk=256*1024;
  const bytes=new Uint8Array(await file.slice(0,chunk).arrayBuffer());
  if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw Error('invalid');
  const pdf=await import('./reader-pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('./reader-pdf-worker.mjs',import.meta.url).href;
  signal.throwIfAborted();
  const failure=Promise.withResolvers();
  let closed=false;
  const range=new pdf.PDFDataRangeTransport(file.size,bytes,true);
  range.abort=()=>{closed=true};
  range.requestDataRange=async (begin,end)=>{
    try{
      const data=new Uint8Array(await file.slice(begin,end).arrayBuffer());
      if(data.length!==end-begin)throw Error('invalid');
      if(!closed)range.onDataRange(begin,data);
    }catch(e){if(!closed)failure.reject(e);}
  };
  const source=file.size<=chunk?{data:bytes}:{range,rangeChunkSize:chunk,disableStream:true,disableAutoFetch:true};
  const port=visual?new Worker(pdf.GlobalWorkerOptions.workerSrc,{type:'module',name:'studio-page-render'}):null;
  const worker=port?pdf.PDFWorker.create({port,verbosity:0}):undefined;
  const task=pdf.getDocument({...source,worker,maxImageSize:45000000,useWorkerFetch:false,useWasm:false,isEvalSupported:false,
    verbosity:0,enableXfa:false,disableFontFace:true,stopAtErrors:true});
  const cancel=()=>failure.reject(signal.reason);
  signal.addEventListener('abort',cancel,{once:true});
  const timer=setTimeout(()=>failure.reject(Error('timeout')),120000);
  const extract=async()=>{
    const doc=await task.promise;
    if(doc.numPages>MAX_PAGES)throw Error('pages');
    return use(doc);
  };
  try{
    return await Promise.race([extract(),failure.promise]);
  }catch(err){
    if(err.name==='PasswordException')throw Error('locked');
    throw err;
  }finally{
    closed=true;
    signal.removeEventListener('abort',cancel);
    clearTimeout(timer);
    await task.destroy().catch(()=>{});
    worker?.destroy();
    port?.terminate();
  }
}

function readPdf(file,signal,onPage) {
  return withPdf(file,signal,async doc=>{
    const pages=[];
    let size=0;
    for(let i=1;i<=doc.numPages;i++){
      signal.throwIfAborted();
      onPage(i,doc.numPages);
      const page=await doc.getPage(i);
      const chunks=page.streamTextContent().getReader();
      let text='';
      for(;;){
        const {done,value}=await chunks.read();
        if(done)break;
        for(const item of value.items){
          text+=(item.str||'')+(item.hasEOL?'\n':'');
          if(size+text.length>MAX_BRIEF*3)throw Error('long');
        }
      }
      page.cleanup();
      pages.push(text);size+=text.length;
    }
    return pages;
  });
}

function readOffice(file,ext,signal){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./reader-office.mjs',import.meta.url),{type:'module'});
    const cancel=()=>{stop();reject(signal.reason)};
    const stop=()=>{
      clearTimeout(timer);
      worker.terminate();
      signal.removeEventListener('abort',cancel);
    };
    signal.addEventListener('abort',cancel,{once:true});
    const timer=setTimeout(()=>{stop();reject(Error('timeout'))},120000);
    worker.onmessage=({data})=>{stop();data.error?reject(Error(data.error)):resolve(data.pages)};
    worker.onerror=()=>{stop();reject(Error('invalid'))};
    // File is a structured-cloned Blob handle; no 500 MB arrayBuffer().
    try{worker.postMessage({file,ext});}catch(e){stop();reject(e)}
  });
}

export async function readBrief(file,{signal=new AbortController().signal,onPage=()=>{}}={}){
  signal.throwIfAborted();
  const ext=file.name.split('.').pop().toLowerCase();
  if(!file.name.includes('.')||!EXTENSIONS.includes(ext))throw Error('format');
  if(!file.size)throw Error('empty');
  if(file.size>MAX_FILE)throw Error('oversize');
  const pages=ext==='pdf'?await readPdf(file,signal,onPage):await readOffice(file,ext,signal);
  signal.throwIfAborted();
  const kind=ext==='pdf'?'PDF':ext.startsWith('ppt')?'PPT':'Word';
  const missing=[],hidden=[],parts=[];
  pages.forEach((value,i)=>{
    if(value===null){hidden.push(i+1);return}
    const body=value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\u200b\ufeff]/g,'')
      .replace(/\r\n?/g,'\n').replace(/[ \t\u00a0]+/g,' ').replace(/ *\n */g,'\n')
      .replace(/\n{3,}/g,'\n\n').trim();
    if(!/[\p{L}\p{N}]/u.test(body)){missing.push(i+1);return}
    parts.push(kind==='Word'?body:'['+kind+' '+(i+1)+']\n'+body);
  });
  if(!parts.length)throw Object.assign(Error('empty'),{total:pages.length});
  const text=parts.join('\n\n');
  if(text.length>MAX_BRIEF)throw Error('long');
  return {text,kind,missing,hidden,count:parts.length,total:pages.length};
}
