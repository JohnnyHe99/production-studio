import {assetFields,validAsset,categories} from './assets.mjs';

// Multiply in minor units so category totals and the signed project amount agree.
export function calculateQuote(rows,inputs,currency,shared=0){
 const factor=currency==='KRW'?1:100;
 const invalid=()=>{throw Error('priceError')};
 const minor=value=>{
  if(!/^\d+(?:\.\d{1,2})?$/.test(String(value)))invalid();
  const n=Number(value);
  if(!Number.isSafeInteger(Math.round(n*factor))||Math.round(n*factor)/factor!==n)invalid();
  return Math.round(n*factor);
 };
 if(!rows.length||!Array.isArray(inputs)||inputs.length!==rows.length)invalid();
 const overhead=minor(shared);
 const totals=Object.fromEntries(categories.map(k=>[k,0]));
 let sum=overhead;
 const lines=rows.map((row,i)=>{
  const {category,quantity,quantityMax}=assetFields(row);
  const item=inputs[i],n=Number(item?.count);
  if(!validAsset(row)||item?.id!==row.id||!Number.isInteger(n)||n<1||n>9999||
     (quantity!==null&&(n<quantity||n>(quantityMax??quantity))))invalid();
  const unitPrice=minor(item.unitPrice);
  const line=n*unitPrice;
  totals[category]+=line;sum+=line;
  if(!Number.isSafeInteger(sum))invalid();
  return {id:row.id,title:row.title,category,count:n,unitPrice:unitPrice/factor,subtotal:line/factor};
 });
 for(const k of categories)totals[k]/=factor;
 return {lines,shared:overhead/factor,totals,amount:sum/factor};
}
export function restorePricing(quote){
 if(!quote?.pricing)return null;
 // An invalid itemized backup must not silently become a flat, approvable quote.
 try{
  const rows=JSON.parse(quote.snapshot).deliverables;
  if(!Array.isArray(rows)||rows.length>500||rows.length!==quote.pricing.lines.length)throw Error();
  const restored=calculateQuote(rows.map((v,i)=>({...v,id:String(quote.pricing.lines[i].id).slice(0,100),title:String(v.title).slice(0,160)})),quote.pricing.lines,quote.currency,quote.pricing.shared);
  if(restored.amount!==Number(quote.amount))throw Error();
  return restored;
 }catch{throw Error('INVALID_BACKUP')}
}

