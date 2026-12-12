import {MAX_BRIEF, MAX_FILE, MAX_PAGES, EXTENSIONS} from './brief-limits.mjs';

async function readPdf(bytes) {
  if(!new TextDecoder().decode(bytes.subarray(0,1024)).includes('%PDF-'))throw Error('invalid');
  const pdf=await import('./reader-pdf.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('./reader-pdf-worker.mjs',import.meta.url).href;
  const task=pdf.getDocument({data:bytes,useWorkerFetch:false,useWasm:false,isEvalSupported:false,
    verbosity:0,enableXfa:false,disableFontFace:true,stopAtErrors:true});
  let timer;
  const extract=async()=>{
    const doc=await task.promise;
    if(doc.numPages>MAX_PAGES)throw Error('pages');
    const pages=[];
    let size=0;
    for(let i=1;i<=doc.numPages;i++){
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
  };
  try{
    return await Promise.race([extract(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('timeout')),45000);
    })]);
  }catch(err){
    if(err.name==='PasswordException')throw Error('locked');
    throw err;
  }finally{clearTimeout(timer);await task.destroy().catch(()=>{});}
}

function readOffice(bytes,ext){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./reader-office.mjs',import.meta.url),{type:'module'});
    const stop=()=>{clearTimeout(timer);worker.terminate()};
    const timer=setTimeout(()=>{stop();reject(Error('timeout'))},25000);
    worker.onmessage=({data})=>{stop();data.error?reject(Error(data.error)):resolve(data.pages)};
    worker.onerror=()=>{stop();reject(Error('invalid'))};
    worker.postMessage({bytes,ext},[bytes.buffer]);
  });
}

export async function readBrief(file){
  const ext=file.name.split('.').pop().toLowerCase();
  if(!file.name.includes('.')||!EXTENSIONS.includes(ext))throw Error('format');
  if(!file.size)throw Error('empty');
  if(file.size>MAX_FILE)throw Error('large');
  const bytes=new Uint8Array(await file.arrayBuffer());
  const pages=ext==='pdf'?await readPdf(bytes):await readOffice(bytes,ext);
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
  if(!parts.length)throw Error('empty');
  const text=parts.join('\n\n');
  if(text.length>MAX_BRIEF)throw Error('long');
  return {text,kind,missing,hidden,count:parts.length,total:pages.length};
}
