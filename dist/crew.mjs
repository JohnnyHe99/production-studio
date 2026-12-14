export const permissions=['overview','edit','quote','profit','report'];
export const fields=['done','block','change','money','next','decision'];
export function overtime(shift,now=Date.now()){
 const elapsed=Math.max(0,Date.parse(shift.end)||now)-Date.parse(shift.start);
 const minutes=Math.max(0,Math.ceil(elapsed/60000)+shift.extra);
 const hours=Math.max(0,Math.ceil((minutes-shift.base*60)/60));
 const fee=Math.round(shift.rate*shift.qty*shift.percent*hours)/100;
 return {minutes,hours,fee,remaining:shift.base*60-minutes};
}
export function isApproved(item,q){
 return !!q&&item?.decisions?.some(x=>x.qid===q.id&&x.status==='approved');
}
