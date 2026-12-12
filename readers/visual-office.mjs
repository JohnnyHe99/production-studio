import {BlobReader,ZipReader,BlobWriter,TextWriter} from '@zip.js/zip.js/index-native.js';

function xml(s){
 if(/<!DOCTYPE/i.test(s))throw Error('invalid');
 const doc=new DOMParser().parseFromString(s,'application/xml');
 if(doc.querySelector('parsererror'))throw Error('invalid');
 return doc;
}
const tags=(node,name)=>Array.from(node.getElementsByTagNameNS('*',name));
const linkId=(tag,name)=>Array.from(tag.attributes).find(a=>a.localName===name&&a.namespaceURI?.endsWith('/relationships'))?.value;

// Walk relationships in document order. Never resolve remote images, comments,
// hidden slides or orphaned media from previous revisions.
export async function officePictures(file,word,signal){
 const zip=new ZipReader(new BlobReader(file),{useWebWorkers:false,checkSignature:true});
 const files=new Map(),pictures=[];
 let skipped=0,expanded=0;
 async function read(path){
  signal.throwIfAborted();
  const entry=files.get(path);
  if(!entry||entry.encrypted)throw Error('invalid');
  if(entry.uncompressedSize>8*1024**2||(expanded+=entry.uncompressedSize)>32*1024**2)throw Error('large');
  return xml(await entry.getData(new TextWriter(),{signal}));
 }
 async function relationships(path){
  const i=path.lastIndexOf('/')+1,rels=path.slice(0,i)+'_rels/'+path.slice(i)+'.rels';
  const ids=new Map();
  if(!files.has(rels))return ids;
  for(const r of tags(await read(rels),'Relationship')){
   const target=r.getAttribute('Target');
   if(!target||r.getAttribute('TargetMode')==='External')continue;
   const ref=new URL(target,'https://office.invalid/'+path);
   if(ref.origin==='https://office.invalid')ids.set(r.getAttribute('Id'),decodeURIComponent(ref.pathname.slice(1)));
  }
  return ids;
 }
 try{
  for await(const entry of zip.getEntriesGenerator()){
   signal.throwIfAborted();
   if(files.size>=10000)throw Error('large');
   files.set(entry.filename,entry);
  }
  let parts=['word/document.xml'];
  if(!word){
   const refs=await relationships('ppt/presentation.xml');
   parts=tags(await read('ppt/presentation.xml'),'sldId').map(node=>refs.get(linkId(node,'id')));
   if(parts.length>200)throw Error('pages');
  }
  for(const [index,part] of parts.entries()){
   if(!word&&!/^ppt\/slides\/slide\d+\.xml$/.test(part))continue;
   const doc=await read(part);
   if(['0','false'].includes(doc.documentElement.getAttribute('show')))continue;
   const rels=await relationships(part);
   const seen=new Set();
   for(const tag of [...tags(doc,'blip'),...tags(doc,'imagedata')]){
    let hidden=false;
    for(let p=tag.parentElement;p;p=p.parentElement){
     if(['del','moveFrom'].includes(p.localName)){hidden=true;break}
    }
    if(hidden)continue;
    const media=rels.get(linkId(tag,'embed')||linkId(tag,'id'));
    if(!media||seen.has(media))continue;
    seen.add(media);
    const entry=files.get(media);
    if(!/^(ppt|word)\/media\/[^/]+\.(jpe?g|png|webp)$/i.test(media)||!entry||entry.uncompressedSize>32*1024**2||entry.encrypted){skipped++;continue}
    const type=/\.png$/i.test(media)?'image/png':/\.webp$/i.test(media)?'image/webp':'image/jpeg';
    pictures.push({label:word?'Word · '+(pictures.length+1):'PPT '+(index+1)+' · '+seen.size,
     load:()=>entry.getData(new BlobWriter(type),{signal})});
    if(pictures.length>2000)throw Error('large');
   }
  }
  return {pictures,skipped,close:()=>zip.close()};
 }catch(e){await zip.close();throw e}
}
