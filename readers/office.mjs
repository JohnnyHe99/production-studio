import {BlobReader,ZipReader,Uint8ArrayWriter} from '@zip.js/zip.js/index-native.js';
import {SaxesParser} from 'saxes';
import {compoundStreams} from './office-streams.mjs';
import {MAX_BRIEF, MAX_PAGES} from '../dist/brief-limits.mjs';
import {legacyText} from './office-binary.mjs';

function check(test, reason='invalid') {if(!test)throw Error(reason);}

// Only parse main document content and referenced visible slides. No external
// relationships, macros, embedded files, notes, comments or deleted Word runs.
function xml(bytes, onTag, onText=()=>{}, onEnd=()=>{}){
  check(bytes);
  const encoding=bytes[0]===255?'utf-16le':bytes[0]===254?'utf-16be':'utf-8';
  const parser=new SaxesParser({xmlns:true});
  parser.on('doctype',()=>{throw Error('invalid')});
  parser.on('opentag',onTag);
  parser.on('closetag',onEnd);
  parser.on('text',onText);
  parser.on('cdata',onText);
  parser.write(new TextDecoder(encoding,{fatal:true}).decode(bytes)).close();
}
function bodyText(bytes, word){
  let out='', capture=false, skip=0, hiddenSlide=false;
  const add=s=>{out+=s;check(out.length<MAX_BRIEF*3,'long')};
  const type=word?'wordprocessingml':'drawingml';
  const relevant=t=>t.uri.includes('/'+type+'/');
  xml(bytes,t=>{
    if(t.local==='sld'&&['0','false'].includes(t.attributes.show?.value))hiddenSlide=true;
    if(skip||['del','moveFrom','Fallback'].includes(t.local)){skip++;return}
    if(!relevant(t))return;
    if(t.local==='t')capture=true;
    if(['tab','br','cr'].includes(t.local))add(t.local==='tab'?'\t':'\n');
  },s=>{if(!skip&&capture)add(s)},t=>{
    if(skip){skip--;return}
    if(!relevant(t))return;
    if(t.local==='t')capture=false;
    if(['p','tr'].includes(t.local))add('\n');
    if(t.local==='tc')out=out.trimEnd()+' | ';
  });
  return hiddenSlide?null:out.trim();
}

// Only fetch selected XML entries from the central directory. Media and
// embedded video streams stay on disk, regardless of their compressed size.
async function openXml(file,word){
  const zip=new ZipReader(new BlobReader(file),{useWebWorkers:false,checkSignature:true});
  const files=Object.create(null);
  let total=0,entries=0;
  try{
    for await(const entry of zip.getEntriesGenerator()){
      check(++entries<=10000,'large');
      const name=entry.filename;
      const want=word?name==='word/document.xml':
        /^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml)$/.test(name);
      if(!want)continue;
      check(!entry.encrypted,'locked');
      check(!entry.directory&&!files[name]);
      total+=entry.uncompressedSize;
      check(entry.uncompressedSize<=8*1024*1024&&total<=24*1024*1024,'large');
      files[name]=await entry.getData(new Uint8ArrayWriter());
    }
  }finally{await zip.close()}
  if(word)return [bodyText(files['word/document.xml'],true)];
  const refs=new Map(), order=[];
  xml(files['ppt/_rels/presentation.xml.rels'],t=>{
    const {Target,Id,TargetMode}=t.attributes;
    if(t.local!=='Relationship'||TargetMode?.value==='External')return;
    const path=Target?.value.replace(/^\/ppt\//,'').replace(/^\.\//,'');
    if(/^slides\/slide\d+\.xml$/.test(path))refs.set(Id.value,'ppt/'+path);
  });
  xml(files['ppt/presentation.xml'],t=>{
    if(t.local!=='sldId')return;
    const link=Object.values(t.attributes).find(a=>a.local==='id'&&a.uri.endsWith('/relationships'));
    check(link&&refs.has(link.value));
    order.push(refs.get(link.value));
  });
  check(order.length>0);check(order.length<=MAX_PAGES,'pages');
  let n=0;
  return order.map(path=>{
    const value=bodyText(files[path],false);
    n+=value?.length||0;check(n<=MAX_BRIEF*2,'long');
    return value;
  });
}

self.onmessage=async ({data:{file,ext}})=>{
  try{
    const header=new Uint8Array(await file.slice(0,8).arrayBuffer());
    let pages;
    if(ext==='doc'||ext==='ppt'){
      check([208,207,17,224,161,177,26,225].every((v,i)=>header[i]===v));
      const stream=compoundStreams(file);
      check(!stream('EncryptedPackage'),'locked');
      pages=legacyText(stream,ext);
    }else{
      if(header[0]===208&&header[1]===207)throw Error('locked');
      check(header[0]===80&&header[1]===75);
      pages=await openXml(file,ext==='docx');
    }
    self.postMessage({pages});
  }catch(err){
    self.postMessage({error:['large','long','pages','locked','legacy'].includes(err.message)?err.message:'invalid'});
  }
};
