// Only fixed public providers are allowed. Never fetch arbitrary user URLs,
// forward browser credentials, follow redirects or send a private URL to AI.
const checked=async (response,max)=>{
 if(!response.ok||!response.body||Number(response.headers.get('content-length'))>max)throw Error('link');
 const stream=response.body.getReader(),decoder=new TextDecoder();
 let n=0,raw='';
 for(;;){
  const {done,value}=await stream.read();
  if(done)break;
  if((n+=value.byteLength)>max){await stream.cancel();throw Error('large')}
  raw+=decoder.decode(value,{stream:true});
 }
 return raw+decoder.decode();
};
const identifier=/^[a-zA-Z0-9_-]{5,120}$/;
const cdn=src=>{
 try{
  const u=new URL(String(src).replace(/^\/\//,'https://'));
  if(!/^(?:bimp|i[0-9]+|i[0-9]+-hdslb)\.hdslb\.com$/.test(u.hostname)||u.username||u.password||u.port||!/^\/(?:videoshot[\w-]*|bfs\/(?:archive|videoshot))\/[\w\-/.]+\.(?:jpg|jpeg|png|webp)$/i.test(u.pathname))return '';
  return 'https://'+u.hostname+u.pathname;
 }catch{return ''}
};

async function bilibili(url,get){
 const id=url.pathname.match(/^\/video\/(BV[A-Za-z0-9]{10})\/?$/)?.[1];
 if(!id)return {kind:'fallback',reason:'unsupported'};
 const part=Number(url.searchParams.get('p')||1);
 const base='https://api.bilibili.com/x/';
 const {data,code}=await get(base+'web-interface/view?bvid='+id);
 if(code!==0||data?.bvid!==id||!Number.isSafeInteger(part)||part<1)throw Error('link');
 const item=data.pages?.[part-1]||(part===1?data:null);
 if(!item||!Number.isSafeInteger(item.cid))throw Error('link');
 const result={kind:'bili',id,part,title:String(data.title||'').slice(0,250),owner:String(data.owner?.name||'').slice(0,100),
   duration:Math.floor(item.duration||data.duration||0),cover:cdn(data.pic),frames:[]};
 // Deliberately use the public seek-preview sheets, never a video or audio stream.
 try{
  const {data:s,code}=await get(base+'player/videoshot?bvid='+id+'&cid='+item.cid+'&index=1');
  if(code!==0||!Array.isArray(s?.image)||!Array.isArray(s.index))return result;
  const {img_x_len:cols,img_y_len:rows}=s;
  if(![cols,rows].every(n=>Number.isInteger(n)&&n>0&&n<=25))return result;
  const times=s.index.slice(s.index[0]===0&&s.index[1]===0?1:0);
  const total=Math.min(times.length,s.image.length*rows*cols);
  const count=Math.min(12,total);
  for(let i=0;i<count;i++){
   const n=Math.round((total-1)*i/Math.max(count-1,1)),time=times[n];
   const src=cdn(s.image[Math.floor(n/(cols*rows))]);
   if(src&&Number.isFinite(time)&&time>=0&&time<=result.duration)
    result.frames.push({src,cols,rows,x:n%cols,y:Math.floor(n/cols)%rows,time});
  }
 }catch{/* Metadata and cover are still useful when a provider has no sheets. */}
 return result;
}

async function feishu(url,env,get){
 const match=url.pathname.match(/^\/(wiki|docx)\/([\w-]+)\/?$/);
 if(!match||!identifier.test(match[2]))return {kind:'feishu',reason:'unsupported'};
 const api='https://open.feishu.cn/open-apis/';
 if(!env.FEISHU_APP_ID||!env.FEISHU_APP_SECRET)return {kind:'feishu',reason:'setup'};
 try{
  const auth=await get(api+'auth/v3/tenant_access_token/internal',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({app_id:env.FEISHU_APP_ID,app_secret:env.FEISHU_APP_SECRET})});
  if(auth.code!==0||!auth.tenant_access_token)throw Error('auth');
  const headers={Authorization:'Bearer '+auth.tenant_access_token};
  let doc=match[2];
  if(match[1]==='wiki'){
   const node=(await get(api+'wiki/v2/spaces/get_node?token='+doc,{headers})).data?.node;
   if(!node)throw Error('denied');
   if(node.obj_type!=='docx'||!identifier.test(node.obj_token))return {kind:'feishu',reason:'unsupported'};
   doc=node.obj_token;
  }
  const response=await get(api+'docx/v1/documents/'+doc+'/raw_content',{headers});
  const content=response.data?.content;
  if(response.code!==0||typeof content!=='string'||!content.trim())throw Error('denied');
  if(content.length>32000)return {kind:'feishu',reason:'long'};
  return {kind:'feishu',text:content};
 }catch{return {kind:'feishu',reason:'denied'}}
}

export async function resolveLink(body,env,{fetchImpl=fetch,signal}={}){
 let url;
 const fallback=reason=>({kind:'fallback',reason});
 try{
  if(typeof body?.url!=='string'||body.url.length>2048)return fallback('unsupported');
  url=new URL(body.url);
  if(!['https:','http:'].includes(url.protocol)||url.username||url.password||url.port)return fallback('unsupported');
  const get=async (path,options={})=>JSON.parse(await checked(await fetchImpl(path,{...options,signal,credentials:'omit',redirect:'error'}),1500000));
  if(['www.bilibili.com','m.bilibili.com','bilibili.com'].includes(url.hostname))return await bilibili(url,get);
  if(/^(?:[a-z0-9-]+\.)?feishu\.cn$/.test(url.hostname))return await feishu(url,env,get);
  return fallback('unsupported');
 }catch{return fallback('unavailable')}
}
