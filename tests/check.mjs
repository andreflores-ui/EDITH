import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import chat from '../api/chat.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const storage=new Map();
const noop=()=>{};
function app(puter){
 const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
 const el=()=>({dataset:{},style:{},value:'',getContext:()=>ctx,close:noop,setAttribute:noop,click(){this.onclick()}});
 const nodes={};
 for(const [,id] of html.matchAll(/ id="?([a-zA-Z]+)[" >]/g))nodes[id]=el();
 const document={addEventListener:noop,getElementById:id=>nodes[id],body:{classList:{add:noop,remove:noop}},querySelectorAll:()=>[],querySelector:el};
 const env=vm.createContext({document,location:{hostname:'test.github.io'},window:{puter},matchMedia:()=>({matches:false}),requestAnimationFrame:noop,cancelAnimationFrame:noop,
  localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},performance,confirm:()=>true,AbortSignal,AbortController,setTimeout,clearTimeout,
  fetch:async()=>({json:async()=>({current:{temperature_2m:22},daily:{temperature_2m_min:[14],temperature_2m_max:[24]}})})});
 const run=code=>vm.runInContext(code,env);
 run(html.split('<script>')[1].split('</script>')[0]);
 return {env,nodes,run};
}
let a=app();
await a.nodes.enter.onclick();assert.match(a.nodes.answer.textContent,/Bom dia|Boa tarde|Boa noite/);
a.run("run('me chame de Alex');run('anotar aula');run('lembre que adoro livros')");
a=app();
await a.run("brief()");
assert.match(a.nodes.answer.textContent,/Alex/);assert.match(a.nodes.answer.textContent,/aula/);
a.run("run('minhas memórias')");assert.match(a.nodes.answer.textContent,/livros/);
await a.run("profile.place={name:'Teste',lat:0,lon:0};brief()");
assert.match(a.nodes.answer.textContent,/22 °C/);
a.env.fetch=async()=>({ok:true,json:async()=>({provider:'Groq',answer:'um livro'})});
await a.run("access='mock';ask('recomende algo')");
a=app();
assert.match(a.run("messages('por quê?')[0].content"),/livros/);
assert.equal(a.run("messages('por quê?').at(-2).content"),'um livro');
a.nodes.forget.click();assert.equal(app().run('profile.turns.length+profile.notes.length'),0);
process.env.EDITH_ACCESS='x'.repeat(30);
process.env.GROQ_FREE_KEY='mock';process.env.OPENROUTER_API_KEY='mock';
const messages=[{role:'user',content:'oi'}],calls=[];
async function send(pass){
 const res={code:200,setHeader:noop,status(n){this.code=n;return this},json(x){this.data=x}};
 await chat({method:'POST',headers:{authorization:'Bearer '+pass},body:{messages}},res);
 return res;
}
global.fetch=async(url,options)=>{
 const payload=JSON.parse(options.body);
 calls.push(payload);
 return url.includes('groq')?new Response('',{status:429,headers:{'retry-after':'30'}}):Response.json({choices:[{message:{content:'Olá'}}]});
};
assert.equal((await send('wrong')).code,401);assert.equal(calls.length,0);
assert.equal((await send(process.env.EDITH_ACCESS)).data.provider,'OpenRouter');
assert.equal(calls.length,2);assert.deepEqual(calls[0].messages,calls[1].messages);
assert.equal(calls[1].model,'openrouter/free');assert.equal(calls[1].provider.max_price.completion,0);
await send(process.env.EDITH_ACCESS);assert.equal(calls.length,3);
global.fetch=async()=>new Response('',{status:503});
assert.equal((await send(process.env.EDITH_ACCESS)).code,503);
console.log('OK: greeting, weather, persistent memory, access, quota failover, cooldown and outage');
const b=app(),sent=[];
b.env.window.puter={auth:{isSignedIn:()=>true},ai:{
 listModels:async()=>[{id:'paid'},{id:'bad:free',costs:{input_tokens:5}},{id:'one:free'},{id:'two:free'}],
 chat:async(messages,{model})=>{
  sent.push({messages,model});
  if(model==='one:free')throw {status:429};
  return {message:{content:'Ok'}};
 }
}};
await b.nodes.online.onclick();
await b.run("ask('teste')");
assert.deepEqual(sent.map(x=>x.model),['one:free','two:free']);
assert.deepEqual(sent[0].messages,sent[1].messages);
await b.run("ask('novamente')");
assert.equal(sent.length,3);
await b.nodes.online.onclick();await b.run("ask('privado')");
assert.equal(sent.length,3);
console.log('OK: free-only models, fallback, memory, disconnect');

await b.nodes.online.onclick();
const restored=app(b.env.window.puter);
await restored.run('restoring');
assert.equal(restored.run('cloud'),true);
const ended=app({auth:{isSignedIn:()=>false}});
await ended.run('restoring');
assert.equal(ended.run('cloud'),false);
assert.equal(ended.nodes.online.textContent,'Entrar no Puter');
await restored.nodes.online.onclick();
const off=app(b.env.window.puter);
await off.run('restoring');
assert.equal(off.run('cloud'),false);
console.log('OK: active session, expired session and disconnect across page reloads');
const welcome=app();
await welcome.run('prepareOpening()');
welcome.env.window.OfflineAudioContext=class{decodeAudioData(){return {duration:3,sampleRate:22050,getChannelData:()=>new Float32Array(50)}}};
let spoken='',count=0;
welcome.env.tts={predict:async text=>{count++;spoken=text;return {arrayBuffer:async()=>null}}};
await welcome.run("engine=Promise.resolve(tts);profile.name='senhor';profile.place={name:'Castro',lat:-24.79,lon:-50.01};profile.tasks=[];prepared=null;prepareOpening()");
assert.match(spoken,/senhor! Em Castro, agora a temperatura é de 22 graus/);
assert.equal(welcome.nodes.enter.hidden,false);
welcome.run('context={state:"running"};playClip=(buffer,id)=>voiceStarted(id)');
welcome.nodes.enter.onclick();
assert.equal(welcome.nodes.mode.textContent,'FALANDO');
welcome.nodes.back.click();
welcome.nodes.enter.onclick();
assert.equal(count,1);
assert.equal(welcome.nodes.mode.textContent,'FALANDO');
console.log('OK: pre-rendered weather and immediate replay');
const sync=app();
await sync.run('prepareOpening()');
sync.run("speak=()=>{};show('TESTE','teste')");
assert.equal(sync.nodes.card.hidden,true);
sync.run('voiceStarted(version)');
assert.equal(sync.nodes.card.hidden,false);
sync.run("show('TESTE','segundo');stop();voiceStarted(version-1)");
assert.equal(sync.nodes.card.hidden,true);
sync.run("voiced=false;show('TESTE','silencioso')");
assert.equal(sync.nodes.card.hidden,false);
sync.run("voiced=true;playClip=(buffer,id)=>syncFirstClip(id,1);context={state:'running',currentTime:0};prepared.buffer={};requestAnimationFrame=f=>window.tick=f;brief();window.tick()");
assert.equal(sync.nodes.card.hidden,true);
sync.run("context.currentTime=1;window.tick()");
assert.equal(sync.nodes.card.hidden,false);
console.log('OK: deferred card, cancelled playback, mute, audio clock');
