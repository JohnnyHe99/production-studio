import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {Readable} from 'node:stream';
import {handleAPI} from './worker/agent.mjs';
import {buildReaders} from './scripts/build-readers.mjs';
await buildReaders();
const root=resolve('dist'),port=Number(process.env.PORT||4173);
const types={'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,`http://127.0.0.1:${port}`);
  if(url.pathname.startsWith('/api/')){
   const headers=new Headers(req.headers);headers.delete('oai-authenticated-user-id');
   const cancel=new AbortController();res.on('close',()=>{if(!res.writableEnded)cancel.abort()});
   const request=new Request(url,{signal:cancel.signal,method:req.method,headers,...(!['GET','HEAD'].includes(req.method)?{body:Readable.toWeb(req),duplex:'half'}:{})});
   const response=await handleAPI(request,process.env);res.writeHead(response.status,Object.fromEntries(response.headers));Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res);return;
  }
  const name=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  // Only explicitly supported top-level browser assets; never expose generated backend files or env files.
  if(!/^\/[A-Za-z0-9_-]+\.(html|mjs|css|svg)$/.test(name)){res.writeHead(404).end('Not found');return;}
  const file=await readFile(resolve(root,'.'+name));res.writeHead(200,{'Content-Type':types[extname(name)],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:file);
 }catch{res.writeHead(404).end('Not found');}
}).listen(port,'127.0.0.1',()=>console.log(`Local: http://127.0.0.1:${port}`));
