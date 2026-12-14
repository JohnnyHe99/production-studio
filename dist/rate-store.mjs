import {sections,days,units,calculateProduction} from './production-quote.mjs';
import {cleanProfile} from './resource-grade.mjs';
import {validDate} from './model.mjs';

// The local price book is deliberately outside project sync, AI input and customer exports.
const TABLE='rates';
const kinds=['quoted','package','reference','manual','cost'];
const hex=/^[a-f0-9]{64}$/;
function checked(x){
 const str=(s,n)=>typeof s==='string'&&s.trim().length>0&&s.length<=n;
 if(!x||!hex.test(x.source)||!hex.test(x.family)||typeof x.id!=='string'||!x.id.startsWith(x.source+'-')||
  !/^\d{1,5}-\d{1,5}$/.test(x.id.slice(65))||!str(x.name,160)||!str(x.alias,100)||
  !Number.isInteger(x.row)||x.row<1||x.row>6000||!x.id.endsWith('-'+x.row)||!str(x.sheet,64)||
  !kinds.includes(x.kind)||!validDate(x.at)||(x.date!==''&&!validDate(x.date))||
  ![sections,units,days].every((map,i)=>{const k=x[['section','unit','day'][i]];return typeof k==='string'&&Object.hasOwn(map,k)})||
  typeof x.rate!=='number'||!(x.rate>0)||x.rate>999999999999||
  (x.kind==='package'&&(x.unit!=='job'||x.day!=='once')))throw Error('invalid');
 calculateProduction({percent:0,lines:[{...x,qty:1,duration:1}]},x.currency);
 const {id,source,family,alias,name,row,sheet,section,day,unit,rate,currency,kind,date,at}=x;
 return {id,source,family,alias,name,row,sheet,section,day,unit,rate,currency,kind,date,at,...(x.profile?{profile:cleanProfile(x.profile)}:{})};
}
export function readBackup(json){
 if(json?.format!=='studio-rates-v1'||!Array.isArray(json.entries)||!json.entries.length||json.entries.length>50000)throw Error('invalid');
 return json.entries.map(checked);
}
function open(){
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('production-studio:rates',1);
  request.onupgradeneeded=()=>request.result.createObjectStore(TABLE,{keyPath:'id'});
  request.onsuccess=()=>resolve(request.result);
  request.onblocked=request.onerror=()=>reject(Error('storage'));
 });
}
async function transaction(mode,run){
 const db=await open();
 try{
  return await new Promise((resolve,reject)=>{
   const tx=db.transaction(TABLE,mode);
   tx.onabort=()=>reject(Error('storage'));
   const getResult=run(tx.objectStore(TABLE));
   tx.oncomplete=()=>resolve(getResult());
  });
 }finally{db.close()}
}
export const listRates=()=>transaction('readonly',store=>{
 const q=store.getAll();return ()=>q.result;
});
export function saveRates(entries){
 const unique=new Map(entries.map(x=>[x.id,checked(x)]));
 return transaction('readwrite',store=>{
  let added=0;
  for(const [id,value] of unique){
   const q=store.getKey(id);
   q.onsuccess=()=>{if(q.result===undefined){store.add(value);added++}};
  }
  return ()=>added;
 });
}
export function updateProfile(entry,spec){
 const next=checked({...entry,profile:spec});
 return transaction('readwrite',store=>{
  const row=store.get(next.id);
  row.onsuccess=()=>{if(row.result)store.put({...row.result,profile:next.profile})};
  return ()=>!!row.result;
 });
}
export const removeRates=ids=>transaction('readwrite',store=>{
 ids.forEach(id=>store.delete(id));return ()=>ids.length;
});

export function groupRates(entries){
 const groups=new Map();
 for(const e of entries){
  const k=[e.family,e.sheet.toLowerCase(),e.section,e.row,e.currency,e.kind==='package',e.kind==='cost'].join('|');
  if(!groups.has(k))groups.set(k,{section:e.section,items:[]});
  groups.get(k).items.push(e);
 }
 const order=Object.keys(sections);
 return Array.from(groups.values(),g=>{
  g.items.sort((a,b)=>(b.date||b.at).localeCompare(a.date||a.at)||a.alias.localeCompare(b.alias));
  g.changed=new Set(g.items.map(x=>x.rate)).size>1;
  return g;
 }).sort((a,b)=>order.indexOf(a.section)-order.indexOf(b.section)||a.items[0].row-b.items[0].row);
}

// Fixed quote convention for both directions: KRW per one CNY.
export function convertRate(entry,currency,fx){
 if(entry.currency===currency)return entry.rate;
 if(!/^\d{1,7}(\.\d{1,6})?$/.test(fx)||Number(fx)<=0)return null;
 const [a,b='']=String(fx).split('.');
 const scale=1000000n,n=BigInt(a+b.padEnd(6,'0'));
 const round=(v,d)=>(v+d/2n)/d;
 const result=currency==='CNY'?Number(round(BigInt(entry.rate)*100n*scale,n))/100:
  Number(round(BigInt(Math.round(entry.rate*100))*n,scale*100n));
 return result>0&&result<=999999999999?result:null;
}
export function readExcel(file,signal){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./reader-rates.mjs',import.meta.url),{type:'module'});
  const stop=()=>{clearTimeout(timer);worker.terminate();signal.removeEventListener('abort',cancel)};
  const cancel=()=>{stop();reject(Error('cancel'))};
  const timer=setTimeout(()=>{stop();reject(Error('limits'))},30000);
  signal.addEventListener('abort',cancel,{once:true});
  worker.onmessage=({data})=>{stop();data.error?reject(Error(data.error)):resolve(data)};
  worker.onerror=()=>{stop();reject(Error('format'))};
  worker.postMessage(file);
 });
}
