// Read the active Word main story or PowerPoint slide records only, never
// scan the entire OLE file for strings (old revisions can still be present).
import {MAX_BRIEF,MAX_PAGES} from '../dist/brief-limits.mjs';
function ensure(ok,error='legacy'){if(!ok)throw Error(error)}
const view=bytes=>new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
const decode=(b,compressed)=>new TextDecoder(compressed?'windows-1252':'utf-16le').decode(b);

function wordText(stream){
  const doc=stream('WordDocument');ensure(doc);
  const fib=view(doc),flags=fib.getUint16(10,true);
  ensure(fib.getUint16(0,true)===0xa5ec&&fib.getUint16(2,true)>=0xc1);
  ensure(!(flags&0x8100),'locked');
  const table=stream(flags&0x200?'1Table':'0Table');ensure(table);
  // MS-DOC FibRgFcLcb97.fcClx, PlcPcd and ccpText.
  const main=fib.getUint32(76,true),t=view(table);
  ensure(main<=MAX_BRIEF*3,'long');
  let pos=fib.getUint32(418,true);
  const end=pos+fib.getUint32(422,true);
  ensure(end<=table.length);
  while(pos<end&&table[pos]===1)pos+=3+t.getUint16(pos+1,true);
  ensure(table[pos]===2);
  const size=t.getUint32(pos+1,true),count=(size-4)/12;
  pos+=5;ensure(Number.isInteger(count)&&count>0&&count<100000&&pos+size<=end);
  let text='',read=0;
  for(let i=0;i<count&&read<main;i++){
    const start=t.getUint32(pos+4*i,true),stop=Math.min(main,t.getUint32(pos+4*i+4,true));
    ensure(start===read&&stop>=start);
    const fc=t.getUint32(pos+(count+1)*4+i*8+2,true);
    const single=!!(fc&0x40000000),offset=(fc&0x3fffffff)/(single?2:1);
    const last=offset+(stop-start)*(single?1:2);
    ensure(last<=doc.length&&Number.isInteger(offset));
    text+=decode(doc.subarray(offset,last),single);
    read=stop;
  }
  ensure(read===main);
  return [text.replace(/\x13[^\x14\x15]*(?:\x14|\x15)/g,'').replace(/\x07/g,' | ').replace(/[\r\v\f]/g,'\n')];
}

function pptText(stream){
  const b=stream('PowerPoint Document'),user=stream('Current User');ensure(b&&user);
  const v=view(b),u32=p=>v.getUint32(p,true),u16=p=>v.getUint16(p,true);
  const records=(start,end,fn)=>{
    for(let p=start;p+8<=end;){
      const content=p+8,next=content+u32(p+4);
      ensure(next<=end);fn(u16(p+2),content,next,u16(p));p=next;
    }
  };
  const payload=(offset,type)=>{
    ensure(offset!=null&&u16(offset+2)===type&&offset+8+u32(offset+4)<=b.length);
    return [offset+8,offset+8+u32(offset+4)];
  };
  // CurrentUserAtom -> latest UserEditAtom -> active persist directory.
  let edit=view(user).getUint32(16,true),documentId,seen=new Set();
  const offsets=new Map();
  while(edit){
    ensure(!seen.has(edit)&&seen.size<512);seen.add(edit);
    const [e]=payload(edit,4085);
    documentId??=u32(e+16);
    const dir=u32(e+12);ensure([6001,6002].includes(u16(dir+2)));
    const [start,end]=payload(dir,u16(dir+2));
    for(let i=start;i<end;){
      const entry=u32(i),count=entry>>>20,base=entry&0xfffff;i+=4;
      ensure(i+4*count<=end&&offsets.size<100000);
      for(let n=0;n<count;n++,i+=4)if(!offsets.has(base+n))offsets.set(base+n,u32(i));
    }
    edit=u32(e+8);
  }
  const slides=[];
  let size=0;
  const append=(slide,type,start,end)=>{
    if(!slide||![4000,4008].includes(type))return;
    size+=end-start;ensure(size<=MAX_BRIEF*6,'long');
    const text=decode(b.subarray(start,end),type===4008).trim();
    if(text)slide.lines.add(text);
  };
  records(...payload(offsets.get(documentId),1000),(type,start,end,flags)=>{
    if(type!==4080||(flags>>4)!==0)return;
    let slide;
    records(start,end,(t,a,z)=>{
      if(t===1011){
        ensure(slides.length<MAX_PAGES,'pages');
        slide={id:u32(a),lines:new Set()};slides.push(slide);
      }else append(slide,t,a,z);
    });
  });
  ensure(slides.length);
  return slides.map(slide=>{
    function collect(start,end,depth=0){
      ensure(depth<32);
      records(start,end,(type,a,z,flags)=>{
        if((flags&15)===15||type===0xf00d)collect(a,z,depth+1);
        else append(slide,type,a,z);
      });
    }
    collect(...payload(offsets.get(slide.id),1006));
    return [...slide.lines].join('\n');
  });
}
export function legacyText(stream,ext){return ext==='doc'?wordText(stream):pptText(stream)}

