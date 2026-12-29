import { timingSafeEqual } from 'node:crypto';

export default async function voz(req,res){
  res.setHeader('Cache-Control','no-store');
  if(req.method!=='POST') return res.status(405).end();
  const {FISH_API_KEY,EDITH_ACCESS}=process.env;
  if(!FISH_API_KEY || !EDITH_ACCESS || EDITH_ACCESS.length<24) return res.status(503).end();
  const auth=Buffer.from(req.headers.authorization||'');
  const expected=Buffer.from('Bearer '+EDITH_ACCESS);
  if(auth.length!==expected.length || !timingSafeEqual(auth,expected)) return res.status(401).end();
  const text=req.body?.text;
  if(typeof text!=='string'|| !text.trim() || text.length>800) return res.status(400).end();
  try{
    const result=await fetch('https://api.fish.audio/v1/tts',{
      method:'POST',signal:AbortSignal.timeout(15000),
      headers:{Authorization:'Bearer '+FISH_API_KEY,'Content-Type':'application/json',model:'s3-pro'},
      body:JSON.stringify({text,format:'mp3',reference_id:'3768284a0d3e478fbeaf843b2d9262ef'})
    });
    if(!result.ok || !result.headers.get('content-type')?.startsWith('audio/')) return res.status(502).end();
    res.setHeader('Content-Type','audio/mpeg');
    res.status(200).end(Buffer.from(await result.arrayBuffer()));
  }catch{res.status(502).end()}
}
