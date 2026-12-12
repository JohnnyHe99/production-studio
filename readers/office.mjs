import {unzipSync} from 'fflate';
import {SaxesParser} from 'saxes';
import * as CFB from 'cfb';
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

function openXml(data,word){
  check(data[0]===80&&data[1]===75);
  let total=0,entries=0;
  const files=unzipSync(data,{filter:entry=>{
    check(++entries<=10000,'large');
    const want=word?entry.name==='word/document.xml':
      /^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/slide\d+\.xml)$/.test(entry.name);
    if(!want)return false;
    total+=entry.originalSize;
    check(entry.originalSize<=8*1024*1024&&total<=24*1024*1024,'large');
    return true;
  }});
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

self.onmessage=({data:{bytes,ext}})=>{
  try{
    let pages;
    if(ext==='doc'||ext==='ppt'){
      check([208,207,17,224,161,177,26,225].every((v,i)=>bytes[i]===v));
      const container=CFB.read(bytes,{type:'array'});
      const stream=name=>{
        const b=CFB.find(container,'/'+name)?.content;
        return Array.isArray(b)?Uint8Array.from(b):b;
      };
      check(!stream('EncryptedPackage'),'locked');
      pages=legacyText(stream,ext);
    }else{
      if(bytes[0]===208&&bytes[1]===207)throw Error('locked');
      pages=openXml(bytes,ext==='docx');
    }
    self.postMessage({pages});
  }catch(err){
    self.postMessage({error:['large','long','pages','locked','legacy'].includes(err.message)?err.message:'invalid'});
  }
};
