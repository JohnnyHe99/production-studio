// Never forward raw model events, reasoning, or an unvalidated plan to the UI.
export async function responseBody(res){
 if(!res.headers.get('content-type')?.includes('text/event-stream'))return res.json();
 const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();
 let buffer='';
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)throw Error('Incomplete stream');
   buffer+=value;
   const events=buffer.split(/\r?\n\r?\n/);
   buffer=events.pop();
   for(const event of events){
    const raw=event.split(/\r?\n/).filter(x=>x.startsWith('data:')).map(x=>x.slice(5)).join('\n');
    if(!raw||raw.trim()==='[DONE]')continue;
    const e=JSON.parse(raw);
    if(['response.completed','response.incomplete','response.failed'].includes(e.type))return e.response;
    if(e.type==='error')throw Error('Upstream failure');
   }
  }
 }finally{await reader.cancel().catch(()=>{});}
}

// Flush JSON whitespace while the model works. Even buffered clients can use
// response.json(). Once headers are sent, failures use the same error envelope.
export function liveJSON(work,abort,cleanup){
 let timer,cancelled=false;
 const encoder=new TextEncoder();
 return new Response(new ReadableStream({
  start(controller){
   const pulse=()=>controller.enqueue(encoder.encode('\n'));
   pulse();timer=setInterval(pulse,10000);
   work().then(data=>{
    if(cancelled)return;
    controller.enqueue(encoder.encode(JSON.stringify(data)));controller.close();
   }).catch(()=>{if(!cancelled)controller.error(Error('Stream failed'));})
    .finally(()=>{clearInterval(timer);cleanup()});
  },
  cancel(){cancelled=true;clearInterval(timer);abort()}
 }),{headers:{'Content-Type':'application/json','Cache-Control':'no-store, no-transform','X-Content-Type-Options':'nosniff'}});
}
