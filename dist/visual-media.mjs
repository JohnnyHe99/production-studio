import {withPdf} from './brief-reader.mjs';

const side=1800;
const cap=32*1024*1024;
export const isPicture=f=>/\.(jpe?g|png|webp)$/i.test(f.name)||/^image\/(jpeg|png|webp)$/.test(f.type);
export const timestamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

function canvas(w,h){
 const c=document.createElement('canvas');
 c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));
 return c;
}
function compress(c){
 try{
  for(const q of [.9,.78,.62,.45]){
   const data=c.toDataURL('image/jpeg',q);
   if(data.startsWith('data:image/jpeg;')&&data.length<=1450000)return data;
  }
  throw Error('large');
 }finally{c.width=c.height=1}
}
async function picture(blob,region){
 if(!blob||blob.size>cap)throw Error('imageSize');
 const image=await createImageBitmap(blob,{imageOrientation:'from-image'});
 try{
  const w=image.width/(region?.cols||1),h=image.height/(region?.rows||1);
  if(!w||!h||image.width*image.height>80000000)throw Error('imageSize');
  const scale=Math.min(side/Math.max(w,h),1);
  const c=canvas(w*scale,h*scale);
  const ctx=c.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
  ctx.drawImage(image,(region?.x||0)*w,(region?.y||0)*h,w,h,0,0,c.width,c.height);
  return compress(c);
 }finally{image.close()}
}
async function frameBlob(url,signal){
 const src=new URL(url);
 if(src.protocol!=='https:'||!src.hostname.endsWith('.hdslb.com'))throw Error('image');
 const r=await fetch(src,{signal,credentials:'omit',referrerPolicy:'no-referrer',redirect:'error'});
 if(!r.ok||!r.headers.get('content-type')?.startsWith('image/')||Number(r.headers.get('content-length'))>cap)throw Error('image');
 return r.blob();
}
export async function visualSource(source,signal){
 if(source.bili){
  const {frames,cover,id,part}=source.bili;
  const list=frames.length?frames:cover?[{src:cover}]:[];
  let last,blob;
  return {count:list.length,kind:'bili',batch:(from,to)=>collect(from,to,async i=>{
   const frame=list[i];
   if(last!==frame.src){blob=await frameBlob(frame.src,signal);last=frame.src}
   return {label:id+' P'+part+(frame.cols?' ≈ '+timestamp(frame.time):' · Cover'),data:await picture(blob,frame)};
  },signal)};
 }
 const [file]=source.files;
 if(isPicture(file)){
  return {count:source.files.length,kind:'image',batch:(from,to)=>collect(from,to,async i=>({
   label:source.files[i].name.slice(0,100),credit:source.prefix+' '+(i+1),data:await picture(source.files[i])
  }),signal)};
 }
 if(/\.pdf$/i.test(file.name)){
  return {count:source.total,kind:'pdf',batch:(from,to)=>withPdf(file,signal,async doc=>{
   return collect(from,Math.min(to,doc.numPages),async i=>{
    const page=await doc.getPage(i+1);
    try{
     const base=page.getViewport({scale:1});
     const viewport=page.getViewport({scale:Math.min(3,side/Math.max(base.width,base.height))});
     const c=canvas(viewport.width,viewport.height);
     await page.render({canvasContext:c.getContext('2d'),viewport,background:'white'}).promise;
     return {label:'PDF '+(i+1),data:compress(c)};
    }finally{page.cleanup()}
   },signal);
  },true)};
 }
 const {officePictures}=await import('./reader-embedded.mjs');
 const {pictures,skipped,close}=await officePictures(file,/\.docx$/i.test(file.name),signal);
 return {count:pictures.length,skipped,kind:'office',close,batch:(from,to)=>collect(from,to,async i=>({
  label:pictures[i].label,data:await picture(await pictures[i].load())
 }),signal)};
}

async function collect(from,to,read,signal){
 const set=[];
 for(let i=from;i<to;i++){
  signal.throwIfAborted();
  try{set.push(await read(i))}catch(e){signal.throwIfAborted();set.push({error:e.message,label:'#'+(i+1)})}
 }
 return set;
}
