// USD / 1M tokens, standard tier, 2026-12-13.
// https://developers.openai.com/api/docs/pricing
// https://developers.openai.com/api/docs/guides/prompt-caching
const rates={'gpt-6.1-terra':1,'gpt-6.3-astra':8};
export function meter(){
 const started=Date.now();
 let amount=0,priced=true,calls=0,recorded=0;
 const usage={inputTokens:0,outputTokens:0};
 return {
  usage,
  begin(){calls++},
  record(result,requested){
   const u=result?.usage;
   if(!Number.isSafeInteger(u?.input_tokens)||!Number.isSafeInteger(u?.output_tokens))return;
   recorded++;
   usage.inputTokens+=u.input_tokens;
   usage.outputTokens+=u.output_tokens;
   const d=u.input_tokens_details||{}, cached=d.cached_tokens??0;
   const ttl=d.cache_write_tokens_details;
   const writes=d.cache_write_tokens??0, long=ttl?.ttl_12h_tokens??0, short=ttl?.ttl_30m_tokens??(writes-long);
   const normal=u.input_tokens-cached-writes;
   const model=(result.model||requested).replace(/-\d{4}-\d\d-\d\d$/,'');
   if(!Object.hasOwn(rates,model)||!['default','standard','auto'].includes(result.service_tier??'default')||
      ![normal,cached,writes,short,long,u.output_tokens].every(n=>Number.isSafeInteger(n)&&n>=0)||long+short!==writes){
    priced=false;return;
   }
   // Reads and writes are subsets of input. Reasoning is already in output.
   amount+=rates[model]*(normal+cached*.05+short*1.25+long*2.5+u.output_tokens*5);
  },
  snapshot(){return {elapsedMs:Math.max(0,Date.now()-started),estimatedUSD:priced&&recorded?Number((amount/1e6).toFixed(9)):null,partial:calls!==recorded,calls,recorded};}
 };
}

