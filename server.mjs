import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {Readable} from 'node:stream';
import {handleAPI} from './worker/agent.mjs';
import {buildReaders} from './scripts/build-readers.mjs';
import {localDB} from './scripts/local-company.mjs';
import {companyAPI} from './worker/company.mjs';
const personal=process.env.S_BROWSER_ONLY==='1',testing=process.env.S_TEAM_TEST==='1';
// The classroom server never imports company credentials or a deployed workspace.
const ai=process.argv.includes('--with-ai')&&!testing
 ? {OPENAI_API_KEY:process.env.OPENAI_API_KEY,OPENAI_MODEL:process.env.OPENAI_MODEL,
    FEISHU_APP_ID:process.env.FEISHU_APP_ID,FEISHU_APP_SECRET:process.env.FEISHU_APP_SECRET} : {};
const env=personal?null:{...ai,DB:localDB(testing),STUDIO_SPACE:'demo-v19',STUDIO_OWNER:'owner@studio.test'};
await buildReaders();
const root=resolve('dist'),port=Number(process.env.PORT||4319);
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,`http://127.0.0.1:${port}`);
  if(url.pathname.startsWith('/api/')){
   const headers=new Headers(req.headers);headers.delete('oai-authenticated-user-id');headers.delete('oai-authenticated-user-email');
   if(!personal){
    const who=testing?(/(?:^|; )demo=([a-z0-9]+)/.exec(headers.get('cookie'))?.[1]||'owner'):'owner';
    headers.set('oai-authenticated-user-id','demo-'+who);
    headers.set('oai-authenticated-user-email',who+'@studio.test');
   }
   const cancel=new AbortController();res.on('close',()=>{if(!res.writableEnded)cancel.abort()});
   const request=new Request(url,{signal:cancel.signal,method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
   const response=personal?(url.pathname==='/api/company'?Response.json({personal:true}):await handleAPI(request,ai)):await companyAPI(request,env);res.writeHead(response.status,Object.fromEntries(response.headers));Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res);return;
  }
  const name=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  // Only explicitly supported top-level browser assets; never expose generated backend files or env files.
  if(!/^\/[A-Za-z0-9_-]+\.(html|mjs|css|svg)$/.test(name)){res.writeHead(404).end('Not found');return;}
  const file=await readFile(resolve(root,'.'+name));res.writeHead(200,{'Content-Type':types[extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:file);
 }catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${port}`));
