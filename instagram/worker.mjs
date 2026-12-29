import {timingSafeEqual} from 'node:crypto';
const origin='https://andreflores-ui.github.io';
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type','Cache-Control':'no-store'};
const json=(v,status=200)=>Response.json(v,{status,headers});
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export class ImageStore{
 constructor(ctx){this.db=ctx.storage}
 async fetch(request){
  if(request.method==='PUT'){
   const bytes=new Uint8Array(await request.arrayBuffer());
   await this.db.setAlarm(Date.now()+300000);
   for(let i=0;i<bytes.length;i+=60000)await this.db.put('part'+String(i).padStart(8,'0'),bytes.slice(i,i+60000));
   await this.db.put('expires',Date.now()+300000);
   return new Response('ok');
  }
  if(request.method==='DELETE'){await this.db.deleteAll();return new Response('ok')}
  if(!(await this.db.get('expires')>Date.now()))return new Response(null,{status:404});
  const parts=await this.db.list({prefix:'part'});
  return new Response(new Blob([...parts.values()]),{headers:{'Content-Type':'image/jpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }
 async alarm(){await this.db.deleteAll()}
}
export default {
 async fetch(request,env){
  const url=new URL(request.url);
  const store=name=>env.IMAGES.get(env.IMAGES.idFromName(name));
  if(['HEAD','GET'].includes(request.method)&&/^\/art\/[0-9a-f-]{36}\.jpg$/.test(url.pathname))return store(url.pathname).fetch(request);
  if(url.pathname!=='/'||request.headers.get('Origin')!==origin)return json({},403);
  if(request.method==='OPTIONS')return new Response(null,{headers});
  if(request.method!=='POST')return json({},405);
  const {IG_TOKEN,IG_ACCESS,IG_VERSION}=env;
  if(!IG_TOKEN||!IG_ACCESS||IG_ACCESS.length<24||!/^v\d+\.\d+$/.test(IG_VERSION))return json({},503);
  const encode=s=>new TextEncoder().encode(s);
  const a=encode(request.headers.get('Authorization')||''),b=encode('Bearer '+IG_ACCESS);
  if(a.length!==b.length||!timingSafeEqual(a,b))return json({},401);
  const graph=async(path,body)=>{
   const r=await fetch('https://graph.instagram.com/'+IG_VERSION+'/'+path,{headers:{Authorization:'Bearer '+IG_TOKEN},method:body?'POST':'GET',body:body?new URLSearchParams(body):undefined,redirect:'error',signal:AbortSignal.timeout(9000)});
   if(!r.ok)throw Error();
   return r.json();
  };
  let image;
  try{
   const {action,id,caption,image:jpeg}=await request.json();
   const user=await graph('me?fields=user_id,username');
   const uid=String(user.user_id||'');
   if(!/^\d+$/.test(uid)||!user.username)throw Error();
   if(action==='check')return json({id:uid,username:user.username});
   if(action!=='publish'||id!==uid||typeof caption!=='string'||caption.length>2200||typeof jpeg!=='string'||jpeg.length>4000000||!jpeg.startsWith('data:image/jpeg;base64,/9j/'))return json({},400);
   const path='/art/'+crypto.randomUUID()+'.jpg';
   image=store(path);
   const location=url.origin+path;
   const stored=await image.fetch(location,{method:'PUT',body:Uint8Array.from(atob(jpeg.split(',')[1]),ch=>ch.charCodeAt(0))});
   if(!stored.ok)throw Error();
   const container=await graph(uid+'/media',{caption,image_url:location});
   if(!/^\d+$/.test(container.id))throw Error();
   for(let i=0;i<8;i++){
    const {status_code}=await graph(container.id+'?fields=status_code');
    if(status_code==='FINISHED'){
     const post=await graph(uid+'/media_publish',{creation_id:container.id});
     if(!post.id)throw Error();
     return json({media:post.id});
    }
    if(status_code!=='IN_PROGRESS')break;
    await sleep(1500);
   }
   throw Error();
  }catch{return json({},502)}
  finally{if(image)await image.fetch(url.origin,{method:'DELETE'}).catch(()=>{})}
 }
};
