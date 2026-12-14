// Never transfer workbook contents, cached notes, formulas or client fields out of the reader.
import {read,utils} from 'xlsx/xlsx.mjs';
import {ZipReader,BlobReader} from '@zip.js/zip.js';
import {alias,excluded,usageHint} from '../dist/resource-grade.mjs';
import {resources} from '../dist/config-resources.mjs';
import {sections} from '../dist/production-quote.mjs';

const norm=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'');
const positive=v=>typeof v==='number'&&Number.isFinite(v)&&v>0;
const pos=(s,r,c)=>s[utils.encode_cell({r,c})];
const val=(s,r,c)=>pos(s,r,c)?.v;
async function digest(bytes){
 const data=await crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(data),x=>x.toString(16).padStart(2,'0')).join('');
}
const hash=value=>digest(new TextEncoder().encode(JSON.stringify(value)));
const codes=Object.keys(sections);
const currency=s=>/krw|韩元|韩币|원화|한화|₩|\(원\)/i.test(s)?'KRW':/cny|rmb|人民币|위안|元\)|￥/i.test(s)?'CNY':'';
const isRate=s=>/^(rate|unitprice|单价|단가)(\((krw|韩元|원|cny|rmb|人民币|위안)\)|krw|cny)?$/i.test(s);
const isName=s=>/^(detail|details|description|item|报价项目|内容|明细|明细名称|项目名称|品名|费用名称|세부항목명|세부내역|내역|품명|항목)$/i.test(s);
const isPackage=s=>/^(perproject|lumpsum|package|每个项目|按项目计|整包|包干|일괄|프로젝트당)$/i.test(s);
const summary=/(^total|subtotal|grandtotal|total$|소계|총계|합계|小计|合计|总计|总价|[%％])/i;
function guess(name,section,pack,explicit){
 if(pack)return {unit:'job',day:'once'};
 const s=norm(name),u=norm(explicit);
 const day=/预打灯|pre-?light|사전조명/.test(s)?'light':/后期|postproduction|후반/.test(s)||['post','music','animation'].includes(section)?'post':
 /勘景|前期|筹备|prep|scout|준비/.test(s)||['planning','boards'].includes(section)?'prep':'shoot';
 const unit=/加班|超时|시간외|overtime|^ot$/.test(s)||/^(hr|hour|小时|시간)$/.test(u)?'hour':
  /^(人|명|person)$/.test(u)?'person':/^(个|件|ea|개)$/.test(u)?'piece':/^(套|set|세트)$/.test(u)?'kit':
  ['production','crew','direction','talent'].includes(section)?'person':section==='equipment'?'kit':'job';
 return {day,unit};
}
function heading(s){
 const title=s.replace(/^[0-9.、)]+/,'');
 return [
 ['crew',/^(技术部门|技术团队|技术组|techteam|technicalcrew|director&tech|촬영팀)/],
 ['equipment',/^(拍摄设备|器材|equipment|장비)/],
 ['location',/^(摄影棚|场地|场所|studio|스튜디오)/],
 ['production',/^(制片部门|制片人员|productionstaff|제작팀)/],
 ['direction',/^(导演部门|导演及|director&ad|연출팀)/],
 ['art',/^(美术|artdepartment|미술)/],
 ['logistics',/^(拍摄当日制作|差旅|前期筹备与拍摄|前期制作&)/],
 ['post',/^(后期制作|postproduction|후반제작)/],
 ['talent',/^(演员|模特|talents)/]
 ].find(([,re])=>re.test(title))?.[0];
}
function scan(ws,sheet){
 const range=utils.decode_range(ws['!fullref']||ws['!ref']||'A1');
 if(range.e.r>=6000)throw Error('limits');
 let section='production',header=null,skipped=0,markers=[];
 const rows=[];
 for(let i=0;i<=range.e.r;i++){
  if(ws['!rows']?.[i]?.hidden)continue;
  const line=Array.from({length:Math.min(48,range.e.c+1)},(_,c)=>norm(val(ws,i,c)));
  const rate=line.findIndex(isRate),name=line.findIndex(isName);
  const code=/^[a-o]$/.test(line[0])?line[0].charCodeAt(0)-97:-1;
  // Some blocks repeat their column titles, or replace the detail title with a number.
  if((name>=0||code>=0)&&(rate>=0||name>=0&&line.some(currency))){
   if(code>=0){
    const title=[0,1,2].map(c=>norm(val(ws,i-1,c))).join('');
    section=heading(title)||codes[code];markers.push([i,code]);
   }
   const total=line.findIndex(x=>/estimate|报价|견적|금액|amount|合计|金额/.test(x)&&currency(x));
   const cur=currency(line[rate]||'')||currency(line[total]||'');
   header=rate>=0&&cur?{name:name>=0?name:2,rate,currency:cur,total,
    days:line.findIndex(x=>/^(天数|天|days|일수)$/.test(x)),unit:line.findIndex(x=>/^(计费单位|单位|단위|unit)$/.test(x))}:null;
   continue;
  }
  if(!header)continue;
  const text=val(ws,i,header.name);
  if(typeof text!=='string'||!text.trim())continue;
  const item=text.replace(/\s+/g,' ').trim();
  const price=pos(ws,i,header.rate),total=header.total<0?null:val(ws,i,header.total);
  const pack=isPackage(line[header.rate])&&positive(total);
  const value=pack?total:price?.v;
  if(!positive(value))continue;
  if(summary.test(norm(item))||price.f||item.length>160||value>999999999999||
    !Number.isSafeInteger(Math.round(value*100))||Math.round(value*100)/100!==value||
    (header.currency==='KRW'&&!Number.isInteger(value))){skipped++;continue;}
  const kind=pack?'package':positive(total)?'quoted':'reference';
  const explicit=(header.unit>=0?line[header.unit]:line[9]||line[10]||'').replace(/\/(天|일|day)$/,'');
  const known=alias(item),canonical=known&&resources[known],part=canonical?canonical[0]:section;
  const guessed=guess(item,part,pack,explicit);
  if(!pack&&canonical&&(!explicit||/^\d+$|^(ea|天|day|일)$/.test(explicit)))guessed.unit=canonical[2];
  const n=header.days>=0?val(ws,i,header.days):null;
  const review=excluded(item)||(part==='post'&&positive(n)&&n>1)||/元\/分钟|每分钟|분당|每条|每集/.test(item);
  rows.push({name:item,row:i+1,sheet,section:part,currency:header.currency,rate:value,kind,...guessed,...(review?{profile:{review:true}}:{})});
 }
 return {rows,markers,skipped};
}
async function inspect(file){
 const ext=file.name.split('.').pop().toLowerCase();
 if(!['xlsx','xls'].includes(ext)||!file.size)throw Error('format');
 if(file.size>32*1024*1024)throw Error('limits');
 const bytes=new Uint8Array(await file.arrayBuffer());
 if(bytes[0]===80&&bytes[1]===75){
  const zip=new ZipReader(new BlobReader(file),{useWebWorkers:false});
  let size=0,count=0,valid=false;
  try{for await(const entry of zip.getEntriesGenerator()){
   size+=entry.uncompressedSize;
   if(entry.encrypted||size>96*1024*1024||++count>3000)throw Error('limits');
   if(entry.filename==='xl/workbook.xml')valid=true;
  }}finally{await zip.close()}
  if(!valid)throw Error('format');
 }else if(![208,207,17,224,161,177,26,225].every((b,i)=>bytes[i]===b))throw Error('format');
 const fileId=await digest(bytes);
 const book=read(bytes,{type:'array',cellStyles:true,cellHTML:false,cellText:false,cellFormula:true,sheetRows:6001});
 const visible=book.SheetNames.filter((n,i)=>!book.Workbook?.Sheets[i]?.Hidden);
 const summarySheet=visible.find(s=>norm(s)==='summary');
 const index=book.Sheets[visible.find(s=>norm(s)==='index')];
 const sheets=summarySheet?[summarySheet]:visible.filter(n=>norm(n)!=='index');
 if(sheets.length>20)throw Error('limits');
 const entries=[];let skipped=0;
 const use=usageHint(file.name);
 for(const sheet of sheets){
  const ws=book.Sheets[sheet];if(!ws)continue;
  const {rows,markers,skipped:n}=scan(ws,sheet);skipped+=n;
  // Match translated versions only within the same project AND the same section layout.
  // The two identity fields are used for a one-way local grouping key only.
  const identity=index&&summarySheet?[10,25].map(c=>norm(val(index,1,c))):[];
  const family=identity.length===2&&identity.every(Boolean)&&markers.length>=8?await hash([identity,markers]):fileId;
  for(const row of rows)entries.push({...row,...(use?{profile:{...row.profile,use}}:{}),family,source:fileId,id:fileId+'-'+book.SheetNames.indexOf(sheet)+'-'+row.row});
 }
 if(!entries.length)throw Error('template');
 return {entries,skipped,alias:ext.toUpperCase()+' · '+fileId.slice(0,6).toUpperCase()};
}
self.onmessage=async({data})=>{
 try{self.postMessage(await inspect(data));}
 catch(e){self.postMessage({error:['limits','template'].includes(e.message)?e.message:'format'});}
};
