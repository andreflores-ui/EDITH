import {timingSafeEqual} from 'node:crypto';

const cooldown=new Map();
function providers(){
 const {GROQ_FREE_KEY,OPENROUTER_API_KEY}=process.env;
 return [
  {id:'Groq',key:GROQ_FREE_KEY,url:'https://api.groq.com/openai/v1/chat/completions',
   config:{model:'openai/gpt-oss-20b',reasoning_effort:'low',max_completion_tokens:720}},
  {id:'OpenRouter',key:OPENROUTER_API_KEY,url:'https://openrouter.ai/api/v1/chat/completions',
   config:{model:'openrouter/free',provider:{max_price:{prompt:0,completion:0}},max_tokens:480}}
 ].filter(p=>p.key);
}
export default async function chat(req,res){
 res.setHeader('Cache-Control','no-store');
 const fail=(code,error)=>res.status(code).json({error});
 if(req.method!=='POST')return fail(405,'method');
 const services=providers(),pass=process.env.JARVIS_ACCESS||process.env.EDITH_ACCESS;
 if(!services.length||!pass||pass.length<24)return fail(503,'setup');
 const a=Buffer.from(req.headers.authorization||''),b=Buffer.from('Bearer '+pass);
 if(a.length!==b.length||!timingSafeEqual(a,b))return fail(401,'access');
 if(req.body?.check)return res.json({providers:services.map(p=>p.id)});
 const input=req.body?.messages;
 if(!Array.isArray(input)||!input.length||input.length>14||input.at(-1)?.role!=='user'||
    input.some((m,i)=>!(i===0&&m?.role==='system'||['user','assistant'].includes(m?.role))||
    typeof m.content!=='string'||!m.content.trim()||m.content.length>3200))return fail(400,'invalid');
 const messages=input.map(({role,content})=>({role,content}));
 const sheet=req.body?.purpose==='spreadsheet';
 for(const p of services){
  if(cooldown.get(p.id)>Date.now())continue;
  try{
   const r=await fetch(p.url,{method:'POST',redirect:'error',signal:AbortSignal.timeout(sheet?28000:11000),
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+p.key},
    body:JSON.stringify({...p.config,...(sheet?(p.id==='Groq'?{max_completion_tokens:6000}:{max_tokens:6000}):{}),messages})});
   if(r.status===429||r.status===402||r.status>=500||[401,404,408].includes(r.status)){
    const hint=r.headers.get('retry-after');
    const wait=hint&&/^\d+$/.test(hint)?Number(hint)*1000:Date.parse(hint)-Date.now();
    cooldown.set(p.id,Date.now()+(wait>0?wait:60000));
    continue;
   }
   if(!r.ok)return fail(422,'refused');
   const data=await r.json(),choice=data.choices?.[0];
   if(choice?.finish_reason==='content_filter'||choice?.message?.refusal)return fail(422,'refused');
   const content=choice?.message?.content;
   if(typeof content==='string'&&content.trim())return res.json({provider:p.id,answer:content.trim().slice(0,sheet?32000:2400)});
  }catch{cooldown.set(p.id,Date.now()+30000)}
 }
 return fail(503,'busy');
}
