// Local-only bridge: no cloud calls, no model downloads, no arbitrary paths or upstream URLs.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname,join} from 'node:path';
import {spawn} from 'node:child_process';
import {existsSync} from 'node:fs';
const here=dirname(fileURLToPath(import.meta.url));
const project=resolve(here,'..'), MODEL='llama3.2:1b', PORT=17892;
const files=new Map([['/','index.html'],['/index.html','index.html'],['/local.js','local.js'],['/router.mjs','router.mjs'],['/spreadsheet.mjs','spreadsheet.mjs'],['/armor.mjs','armor.mjs'],['/cinema.mjs','cinema.mjs']]);
const json=(res,status,data)=>{if(res.destroyed)return;res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))};
async function readJSON(req){
 let length=0;const parts=[];
 for await(const part of req){length+=part.length;if(length>128*1024)throw Error('Pedido muito grande.');parts.push(part)}
 return JSON.parse(Buffer.concat(parts).toString('utf8'));
}
export function createJarvisServer({port=PORT,upstream='http://127.0.0.1:11434',root=project}={}){
 const host='127.0.0.1:'+port, origin='http://'+host;
 const server=http.createServer(async(req,res)=>{
  if(req.headers.host!==host)return json(res,403,{error:'Endereço inválido.'});
  if(req.headers.origin&&req.headers.origin!==origin)return json(res,403,{error:'Origem não autorizada.'});
  const url=new URL(req.url,origin);
  if(url.pathname==='/api/desktop/status'&&req.method==='GET')return json(res,200,{jarvis:true,model:MODEL});
  if(url.pathname==='/api/desktop/chat'&&req.method==='POST'){
   if(req.headers['x-jarvis-local']!=='1'||!String(req.headers['content-type']).startsWith('application/json')||req.headers.origin!==origin)return json(res,403,{error:'Consulta externa bloqueada.'});
   let body;
   try{body=await readJSON(req)}catch{return json(res,400,{error:'Pedido inválido ou muito grande.'})}
   if(!Array.isArray(body.messages)||!body.messages.length||body.messages.length>30||body.messages.some(m=>!['system','user','assistant'].includes(m?.role)||typeof m.content!=='string'||m.content.length>30000))return json(res,400,{error:'Mensagens inválidas.'});
   const sheet=body.purpose==='spreadsheet';
   const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),sheet?235000:115000);
   const cancel=()=>{if(!res.writableEnded)ctrl.abort()};res.on('close',cancel);
   try{
    const messages=body.messages.map(({role,content})=>({role,content}));
    const reply=await fetch(upstream+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model:MODEL,stream:false,messages,keep_alive:'5m',...(sheet?{format:'json'}:{}),options:{num_ctx:4096,num_predict:sheet?2000:700,temperature:sheet?0:0.2}}),signal:ctrl.signal,redirect:'error'});
    const data=await reply.json();
    if(!reply.ok)throw Error(reply.status===404?'Modelo ausente. Feche o JARVIS e abra pelo iniciador para reparar a instalação.':String(data.error||'O Ollama não conseguiu executar o modelo.').slice(0,240));
    const answer=data.message?.content;
    if(typeof answer!=='string'||!answer.trim())throw Error('O modelo não gerou resposta.');
    json(res,200,{answer});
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
