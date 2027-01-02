// Local-only bridge: no cloud calls, no model downloads, no arbitrary paths or upstream URLs.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
import {totalmem} from 'node:os';
import {Readable} from 'node:stream';
const here=dirname(fileURLToPath(import.meta.url));
const project=resolve(here,'..'), MODEL='llama3.2:1b', PORT=17892;
const ADVANCED='llama3.2:3b';
const VALID_VOICE=/^[a-zA-Z0-9_-]{8,100}$/;
const files=new Map([['/','index.html'],['/index.html','index.html'],['/local.js','local.js'],['/router.mjs','router.mjs'],['/spreadsheet.mjs','spreadsheet.mjs'],['/armor.mjs','armor.mjs'],['/cinema.mjs','cinema.mjs']]);
const json=(res,status,data)=>{if(res.destroyed)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
async function readJSON(req){
 let length=0;const parts=[];
 for await(const part of req){length+=part.length;if(length>128*1024)throw Error('Pedido muito grande.');parts.push(part)}
 return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
export function createJarvisServer({port=PORT,upstream='http://127.0.0.1:11434',root=project,voiceFetch=fetch}={}){
 const host='127.0.0.1:'+port, origin='http://'+host;
 let pulling=false;
 const server=http.createServer(async(req,res)=>{
  if(req.headers.host!==host)return json(res,403,{error:'Endereço inválido.'});
  if(req.headers.origin&&req.headers.origin!==origin)return json(res,403,{error:'Origem não autorizada.'});
  const url=new URL(req.url,origin);
  if(url.pathname==='/api/desktop/status'&&req.method==='GET')return json(res,200,{jarvis:true,model:MODEL});
  // Optional cloud speech: the key is sent only to ElevenLabs, never stored or logged.
  if(['/api/desktop/voices','/api/desktop/voice','/api/desktop/pull','/api/desktop/models'].includes(url.pathname)&&req.method==='POST'){
   if(req.headers['x-jarvis-local']!=='1'||!String(req.headers['content-type']).startsWith('application/json')||req.headers.origin!==origin)return json(res,403,{error:'Consulta externa bloqueada.'});
   let body;try{body=await readJSON(req)}catch{return json(res,400,{error:'Pedido inválido.'})}
   if(!body||typeof body!=='object')return json(res,400,{error:'Pedido inválido.'});
   const ctrl=new AbortController(),cancel=()=>{if(!res.writableEnded)ctrl.abort()};
   res.on('close',cancel);
   const timer=setTimeout(()=>ctrl.abort(),url.pathname.endsWith('/pull')?3600000:45000);
   try{
    if(url.pathname.endsWith('/models')){
     const r=await fetch(upstream+'/api/tags',{signal:ctrl.signal,redirect:'error'});if(!r.ok)throw Error('Ollama indisponível.');
     const data=await r.json();return json(res,200,{models:(data.models||[]).map(x=>x.name||x.model).filter(x=>[MODEL,ADVANCED].includes(x)),ramGB:Math.round(totalmem()/1073741824)});
    }
    if(url.pathname.endsWith('/pull')){
     if(body.model!==ADVANCED)return json(res,400,{error:'Modelo não autorizado.'});
     if(pulling)return json(res,409,{error:'Já existe uma instalação em andamento.'});
     pulling=true;
     try{
      const r=await fetch(upstream+'/api/pull',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:ADVANCED,stream:true}),signal:ctrl.signal,redirect:'error'});
      if(!r.ok||!r.body)throw Error('Não foi possível iniciar o download.');
      res.writeHead(200,{'Content-Type':'application/x-ndjson','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});
      await new Promise((resolve,reject)=>{const stream=Readable.fromWeb(r.body);stream.on('error',reject);res.once('finish',resolve);res.once('close',()=>{stream.destroy();resolve()});stream.pipe(res)});
     }finally{pulling=false}
     return;
    }
    if(typeof body.key!=='string'||!/^[a-zA-Z0-9_-]{15,200}$/.test(body.key))return json(res,400,{error:'Informe uma chave ElevenLabs válida.'});
    const headers={'xi-api-key':body.key,'Content-Type':'application/json'};
    if(url.pathname.endsWith('/voices')){
     const r=await voiceFetch('https://api.elevenlabs.io/v2/voices?search=Jarvis&page_size=100', {headers,signal:ctrl.signal,redirect:'error'});
     if(!r.ok)throw Error(r.status===401||r.status===403?'Chave sem autorização para listar vozes.':'ElevenLabs indisponível.');
     const data=await r.json();
     const voices=(data.voices||[]).filter(v=>typeof v.name==='string'&&/\bjarvis\b/i.test(v.name)&&VALID_VOICE.test(v.voice_id)).map(v=>({id:v.voice_id,name:v.name.slice(0,100),pt:v.labels?.language==='pt'||v.verified_languages?.some?.(x=>x.language==='pt')||false}));
     voices.sort((a,b)=>Number(b.pt)-Number(a.pt)||Number(/^jarvis$/i.test(b.name))-Number(/^jarvis$/i.test(a.name)));
     return json(res,200,{voices});
    }
    if(!VALID_VOICE.test(body.voice||'')||typeof body.text!=='string'||!body.text.trim()||body.text.length>10000)return json(res,400,{error:'Voz ou texto inválido.'});
    const r=await voiceFetch('https://api.elevenlabs.io/v1/text-to-speech/'+body.voice+'?output_format=mp3_44100_128',{method:'POST',headers,body:JSON.stringify({text:body.text,model_id:'eleven_flash_v2_5',language_code:'pt',voice_settings:{stability:0.57,similarity_boost:0.75}}),signal:ctrl.signal,redirect:'error'});
    if(!r.ok)throw Error(r.status===401||r.status===403||r.status===429?'A voz não está autorizada ou os créditos do ElevenLabs acabaram.':'ElevenLabs indisponível.');
    const audio=Buffer.from(await r.arrayBuffer());
    if(!audio.length||audio.length>32*1024*1024)throw Error('Áudio inválido.');
    if(res.destroyed)return;
    res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(audio);
   }catch(e){if(res.headersSent){res.destroy();return}json(res,502,{error:e.name==='AbortError'?'Operação cancelada ou demorada.':e.message==='fetch failed'?'Serviço indisponível.':e.message||'Falha na operação.'})}
   finally{clearTimeout(timer);res.off('close',cancel)}
   return;
  }
  if(url.pathname==='/api/desktop/chat'&&req.method==='POST'){
   if(req.headers['x-jarvis-local']!=='1'||!String(req.headers['content-type']).startsWith('application/json')||req.headers.origin!==origin)return json(res,403,{error:'Consulta externa bloqueada.'});
   let body;
   try{body=await readJSON(req)}catch{return json(res,400,{error:'Pedido inválido ou muito grande.'})}
   if(!body||!Array.isArray(body.messages)||!body.messages.length||body.messages.length>30||body.messages.some(m=>!['system','user','assistant'].includes(m?.role)||typeof m.content!=='string'||m.content.length>30000))return json(res,400,{error:'Mensagens inválidas.'});
   const sheet=body.purpose==='spreadsheet',model=body.model===ADVANCED?ADVANCED:MODEL;
   const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),sheet?235000:175000);
   const cancel=()=>{if(!res.writableEnded)ctrl.abort()};res.on('close',cancel);
   try{
    const messages=body.messages.map(({role,content})=>({role,content}));
    const reply=await fetch(upstream+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,stream:false,messages,keep_alive:'5m',...(sheet?{format:'json'}:{}),options:{num_ctx:4096,num_predict:sheet?2000:model===ADVANCED?1000:700,temperature:sheet?0:0.2}}),signal:ctrl.signal,redirect:'error'});
    const data=await reply.json();
    if(!reply.ok)throw Error(reply.status===404?'Modelo ausente. Feche o JARVIS e abra pelo iniciador para reparar a instalação.':String(data.error||'O Ollama não conseguiu executar o modelo.').slice(0,240));
    const answer=data.message?.content;
    if(typeof answer!=='string'||!answer.trim())throw Error('O modelo não gerou resposta.');
    json(res,200,{answer,model});
   }catch(e){json(res,502,{error:e.name==='AbortError'?'A consulta local foi interrompida ou demorou demais.':e.message==='fetch failed'?'O Ollama não está em execução. Abra novamente o iniciador.':e.message})}
   finally{clearTimeout(timer);res.off('close',cancel)}
   return;
  }
  if(!['GET','HEAD'].includes(req.method)||!files.has(url.pathname))return json(res,404,{error:'Não encontrado.'});
  try{
   const file=files.get(url.pathname),buffer=await readFile(join(root,file));
   res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':'text/javascript; charset=utf-8','Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
   res.end(req.method==='HEAD'?undefined:buffer);
  }catch{json(res,404,{error:'Arquivo do JARVIS não encontrado.'})}
 });
 server.requestTimeout=250000;server.headersTimeout=15000;return server;
}
function openWindow(){
 const address='http://127.0.0.1:'+PORT+'/';
 const chrome=[process.env.ProgramFiles,process.env['ProgramFiles(x86)'],process.env.LOCALAPPDATA].filter(Boolean).map(p=>join(p,'Google','Chrome','Application','chrome.exe')).find(existsSync);
 try{
  const child=chrome?spawn(chrome,['--app='+address,'--window-size=1280,850'],{detached:true,stdio:'ignore'}):spawn('rundll32.exe',['url.dll,FileProtocolHandler',address],{detached:true,stdio:'ignore'});
  child.on('error',()=>console.log('Abra '+address+' no Chrome.'));child.unref();
 }catch{console.log('Abra '+address+' no Chrome.')}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const server=createJarvisServer();
 server.on('error',async e=>{
  if(e.code==='EADDRINUSE'){
   try{const r=await fetch('http://127.0.0.1:'+PORT+'/api/desktop/status',{signal:AbortSignal.timeout(1500)});if((await r.json()).jarvis){console.log('JARVIS ja esta aberto.');openWindow();return}}catch{}
  }
  console.error('Nao foi possivel abrir JARVIS:',e.message);process.exitCode=1;
 });
 server.listen(PORT,'127.0.0.1',()=>{console.log('JARVIS pronto em http://127.0.0.1:'+PORT+'/ — mantenha esta janela aberta.');if(process.platform==='win32')openWindow()});
}
