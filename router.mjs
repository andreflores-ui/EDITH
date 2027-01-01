// OpenRouter OAuth PKCE. Only free-router requests are allowed. No key in localStorage or GitHub.
const AUTH='https://openrouter.ai/auth',API='https://openrouter.ai/api/v1',PENDING='jarvis.router.pkce.v1';
const b64url=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
export async function startRouterAuth(location,storage,crypto){
 const verifier=b64url(crypto.getRandomValues(new Uint8Array(32))),state=b64url(crypto.getRandomValues(new Uint8Array(24)));
 const challenge=b64url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 const callback=new URL(location.origin+location.pathname);
 callback.searchParams.set('jarvis_router_state',state);
 storage.setItem(PENDING,JSON.stringify({verifier,state,expires:Date.now()+15*60e3}));
 const target=new URL(AUTH);
 target.searchParams.set('callback_url',callback.href);
 target.searchParams.set('code_challenge',challenge);
 target.searchParams.set('code_challenge_method','S256');
 return target.href;
}
export async function finishRouterAuth(location,history,storage,fetcher=fetch){
 const url=new URL(location.href),state=url.searchParams.get('jarvis_router_state');
 if(!state)return null;
 const code=url.searchParams.get('code');
 url.searchParams.delete('code');url.searchParams.delete('jarvis_router_state');url.searchParams.delete('error');
 history.replaceState(null,'',url.href);
 const pending=JSON.parse(storage.getItem(PENDING)||'null');storage.removeItem(PENDING);
 if(!code||!pending||pending.state!==state||pending.expires<Date.now())throw Error('Autorização expirada ou inválida. Conecte novamente.');
 const r=await fetcher(API+'/auth/keys',{method:'POST',redirect:'error',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,code_verifier:pending.verifier,code_challenge_method:'S256'}),signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('OpenRouter não autorizou a conexão. Tente novamente.');
 const data=await r.json();if(typeof data.key!=='string'||!data.key.startsWith('sk-or-v1-'))throw Error('Resposta de autorização inválida.');
 return data.key;
}
function errorStatus(status){
 if(status===401||status===403)return 'OpenRouter recusou a autorização. Conecte novamente.';
 if(status===429)return 'A cota gratuita do OpenRouter está cheia. Aguarde ou use o modo local.';
 if(status===402)return 'O OpenRouter pediu créditos. O JARVIS não vai usar modelos pagos.';
 return 'O OpenRouter não respondeu corretamente (HTTP '+status+').';
}
export async function routerChat(key,messages,{signal,onChunk,maxTokens=1200,validateAnswer,fetcher=fetch}={}){
 const stream=!!onChunk;
 const r=await fetcher(API+'/chat/completions',{method:'POST',redirect:'error',signal,headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify({
 model:'openrouter/free',messages,stream,max_tokens:Math.min(6000,maxTokens),
 provider:{max_price:{prompt:0,completion:0},allow_fallbacks:true}
 })});
 if(!r.ok){const e=Error(errorStatus(r.status));e.status=r.status;throw e}
 let answer='',model='openrouter/free',refused=false,complete=false;
 function read(data){
  if(data.error)throw Error('O modelo gratuito do OpenRouter retornou erro.');
  if(typeof data.model==='string')model=data.model;
  const c=data.choices?.[0];if(!c)return;
  if(c.finish_reason==='content_filter'||c.message?.refusal||c.delta?.refusal)refused=true;
  const value=c.delta?.content??c.message?.content;
  if(typeof value==='string'){answer+=value;onChunk?.(answer)}
  if(c.finish_reason&&c.finish_reason!=='error')complete=true;
  if(c.finish_reason==='length'&&validateAnswer)throw Error('A planilha ficou incompleta.');
 }
 if(stream&&r.body&&r.headers?.get('content-type')?.includes('text/event-stream')){
  const reader=r.body.getReader(),decoder=new TextDecoder();let buffer='';
  try{
   for(;;){const item=await reader.read();if(item.done)break;
    buffer+=decoder.decode(item.value,{stream:true});if(buffer.length>100000)throw Error('Resposta inválida.');
    let at;while((at=buffer.indexOf('\n'))>=0){
     const line=buffer.slice(0,at).trim();buffer=buffer.slice(at+1);
     if(!line.startsWith('data:'))continue;
     const value=line.slice(5).trim();if(value==='[DONE]'){complete=true;continue}
     if(value)read(JSON.parse(value));
    }
    if(answer.length>32000)throw Error('Resposta longa demais.');
   }
  }finally{reader.releaseLock()}
 }else{read(await r.json());complete=true}
 if(refused)return {refused:true};
 if(!answer.trim()||validateAnswer&&!complete)throw Error('O OpenRouter devolveu uma resposta vazia ou incompleta.');
 const text=answer.trim();
 return {provider:'OpenRouter · '+model,answer:text,...(validateAnswer?{plan:validateAnswer(text)}:{})};
}
