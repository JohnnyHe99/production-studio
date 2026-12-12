// A read-only MS-CFB view for Office 97–2003 files. This runs exclusively in
// the Office worker. Follow only the selected root streams, never Pictures,
// embedded objects, or unreferenced content from earlier revisions.
const END=0xfffffffe, NONE=0xffffffff;
function check(ok){if(!ok)throw Error('legacy')}
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);

function chain(start,length,blockSize,next,readBlock,count){
  check(length<=count*blockSize);
  const blocks=[],seen=new Set();
  function block(n){
    while(blocks.length<=n){
      const id=blocks.length?next(blocks.at(-1)):start;
      check(id<count&&!seen.has(id));
      seen.add(id);blocks.push(id);
    }
    return blocks[n];
  }
  function subarray(begin,end){
    check(begin>=0&&end>=begin&&end<=length);
    const size=end-begin,first=Math.floor(begin/blockSize),offset=begin%blockSize;
    if(!size)return new Uint8Array();
    if(offset+size<=blockSize)return readBlock(block(first)).subarray(offset,offset+size);
    const out=new Uint8Array(size);
    for(let pos=begin;pos<end;){
      const within=pos%blockSize,n=Math.min(end-pos,blockSize-within);
      const bytes=readBlock(block(Math.floor(pos/blockSize)));
      out.set(bytes.subarray(within,within+n),pos-begin);
      pos+=n;
    }
    return out;
  }
  return {length,subarray,
    getUint8:p=>subarray(p,p+1)[0],
    getUint32:p=>view(subarray(p,p+4)).getUint32(0,true),
    getUint16:p=>view(subarray(p,p+2)).getUint16(0,true)};
}

export function compoundStreams(file){
  const reader=new FileReaderSync();
  const read=(start,len)=>new Uint8Array(reader.readAsArrayBuffer(file.slice(start,start+len)));
  const header=view(read(0,512)),u32=p=>header.getUint32(p,true);
  const size=2**header.getUint16(30,true),count=file.size/size-1;
  check([512,4096].includes(size)&&Number.isInteger(count)&&count>0);
  check(header.getUint16(28,true)===0xfffe&&header.getUint16(32,true)===6&&u32(56)===4096);
  // Keep a small working set for repeated directory, table and record reads.
  const cache=new Map(),windowSize=65536;
  function sector(id){
    check(id<count);
    const pos=(id+1)*size,base=pos-pos%windowSize;
    if(!cache.has(base)){
      if(cache.size>=32)cache.delete(cache.keys().next().value);
      cache.set(base,read(base,windowSize));
    }
    return cache.get(base).subarray(pos-base,pos-base+size);
  }
  const fatCount=u32(44),fat=[],entries=size/4;
  check(fatCount<=count&&fatCount*entries>=count);
  for(let i=0;i<Math.min(109,fatCount);i++)fat.push(u32(76+i*4));
  let difat=u32(68);
  const visited=new Set();
  while(fat.length<fatCount){
    check(!visited.has(difat)&&visited.size<u32(72));visited.add(difat);
    const d=view(sector(difat));
    for(let j=0;j<entries-1&&fat.length<fatCount;j++)fat.push(d.getUint32(j*4,true));
    difat=d.getUint32(size-4,true);
  }
  const fatCache=new Map();
  function next(id){
    const index=Math.floor(id/entries);
    if(!fatCache.has(index))fatCache.set(index,view(sector(fat[index]).slice()));
    return fatCache.get(index).getUint32((id%entries)*4,true);
  }
  const regular=(first,length)=>chain(first,length,size,next,sector,count);
  const directory=regular(u32(48),count*size),decoder=new TextDecoder('utf-16le');
  function entry(id){
    const p=id*128,n=directory.getUint16(p+64);
    check(n>=2&&n<=64&&n%2===0);
    return {name:decoder.decode(directory.subarray(p,p+n-2)),type:directory.subarray(p+66,p+67)[0],
      left:directory.getUint32(p+68),right:directory.getUint32(p+72),child:directory.getUint32(p+76),
      first:directory.getUint32(p+116),length:directory.getUint32(p+120)};
  }
  const root=entry(0);check(root.type===5);
  const pending=[root.child],seen=new Set(),items=new Map();
  while(pending.length){
    const id=pending.pop();
    if(id===NONE)continue;
    check(id<END&&!seen.has(id)&&seen.size<10000);seen.add(id);
    const item=entry(id);
    if(item.type===2)items.set(item.name,item);
    pending.push(item.left,item.right);
  }
  const miniTable=regular(u32(60),u32(64)*size),miniData=regular(root.first,root.length);
  return name=>{
    const item=items.get(name);
    if(!item)return null;
    if(item.length>=4096)return regular(item.first,item.length);
    return chain(item.first,item.length,64,id=>miniTable.getUint32(id*4),
      id=>miniData.subarray(id*64,id*64+64),Math.floor(root.length/64));
  };
}
