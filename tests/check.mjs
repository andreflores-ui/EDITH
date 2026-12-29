import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import chat from '../api/chat.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// Test-only access fixture. The deployed password never enters the test suite.
const testPass='example-only';
const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));
async function fixture(password,plain){
 const input=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveKey']);
 const key=await crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},input,{name:'AES-GCM',length:256},false,['encrypt']);
 const data=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(plain));
 return JSON.stringify({salt:[...salt],iv:[...iv],data:[...new Uint8Array(data)]});
}
const loginScript=html.split('<script type="module">')[1].split('</script>')[0].replace(/const fixedGate=.*?;/,'const fixedGate='+await fixture(testPass,'JARVIS')+';')
 .replace(/const voiceGate=.*?;/,'const voiceGate='+await fixture('teste curto',testPass)+';');
const storage=new Map();
const noop=()=>{};
function app(puter,locked=false,SpeechRecognition){
 const ctx=new Proxy({createLinearGradient:()=>({addColorStop:noop}),measureText:t=>({width:t.length*35}),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]||noop});
 const el=()=>({dataset:{},style:{},value:'',getContext:()=>ctx,close:noop,setAttribute:noop,click(){this.onclick()}});
 const nodes={};
 for(const [,id] of html.matchAll(/ id="?([a-zA-Z]+)[" >]/g))nodes[id]=el();
 const document={addEventListener:noop,getElementById:id=>nodes[id],body:{classList:{add:noop,remove:noop}},querySelectorAll:()=>[],querySelector:el};
 const env=vm.createContext({document,location:{hostname:'test.github.io'},window:{puter,SpeechRecognition},matchMedia:()=>({matches:false}),requestAnimationFrame:noop,cancelAnimationFrame:noop,
  localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},performance,confirm:()=>true,AbortSignal,AbortController,setTimeout,clearTimeout,
  fetch:async()=>({json:async()=>({current:{temperature_2m:22},daily:{temperature_2m_min:[14],temperature_2m_max:[24]}})})});
 const run=code=>vm.runInContext(code,env);
 env.vault={profile:JSON.parse(storage.get('profile')||'{}'),save:p=>storage.set('profile',JSON.stringify(p)),lock:()=>env.locked=true};
 if(locked){
  Object.assign(env,{crypto:globalThis.crypto,TextEncoder,TextDecoder,addEventListener:noop});
  env.localStorage.removeItem=k=>storage.delete(k);
  env.location.reload=()=>env.reloaded=true;
  Object.assign(nodes.gate,{remove:noop,reset:noop});
  nodes.repeat.hidden=true;nodes.repeat.focus=nodes.password.focus=noop;
  run(loginScript);
 }else run(html.split('function boot(vault){')[1].split('</script>')[0].trim().slice(0,-1));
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
welcome.nodes.back.click();assert.equal(welcome.env.locked,true);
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
storage.clear();
storage.set('edith.personal.v1',JSON.stringify({notes:['oldNote'],muted:true}));
const login=async(a,password,confirm='')=>{
 a.nodes.password.value=password;
 a.nodes.repeat.value=confirm;
 await a.nodes.gate.onsubmit({preventDefault:noop});
};
const initial=app(null,true);
await login(initial,'invalid');
assert.match(initial.nodes.notice.textContent,/negado/);
assert(!initial.nodes.mic.onclick);
assert(!storage.has('jarvis.vault.v1'));
await login(initial,testPass);
assert(!storage.has('edith.personal.v1'));
initial.nodes.command.onsubmit({preventDefault:noop,target:{elements:[{value:'memorize newNote'}],reset:noop}});
await initial.nodes.back.onclick();
assert(initial.env.reloaded);
assert(!/oldNote|newNote|example-only/.test(storage.get('jarvis.vault.v1')));
const locked=app(null,true);
await login(locked,'wrong');
assert.match(locked.nodes.notice.textContent,/negado/);
assert(!locked.nodes.listen.onclick&&!locked.nodes.send.onclick&&!locked.nodes.menu);
await login(locked,testPass);
locked.nodes.command.onsubmit({preventDefault:noop,target:{elements:[{value:'minhas memórias'}],reset:noop}});
assert.match(locked.nodes.answer.textContent,/oldNote.*newNote/s);
console.log('OK: migration, encrypted persistence, lock, wrong and correct passwords');
const editor=app();
editor.nodes.studio.showModal=()=>editor.nodes.studio.open=true;
editor.run("run('Jarvis, crie uma publicação no Instagram sobre Natal')");
assert.equal(editor.nodes.idea.value,'Natal');
assert(editor.nodes.studio.open);
editor.nodes.headline.value='Natal';
let postsSent=0;
editor.env.confirm=()=>false;
editor.env.submitMock=async()=>{postsSent++;return {media:'123'}};
editor.run("connection={id:'1',username:'test'};instagram=submitMock");
editor.nodes.preview.toDataURL=()=>'/mock';
await editor.nodes.publish.onclick();
assert.equal(postsSent,0);
editor.env.confirm=()=>true;
await editor.nodes.publish.onclick();
await editor.nodes.publish.onclick();
assert.equal(postsSent,1);
console.log('OK: editor voice command, confirmation, no duplicate');
import {makeFilm,storyboard} from '../cinema.mjs';
const scenes=storyboard('Na floresta, ela correu e saltou. Ao anoitecer, uma luz surgiu na vila.');
assert.equal(scenes[0].place,'bosque');
assert.equal(scenes[0].action,'jump');
assert.equal(scenes[1].place,'vila');
const filmApp=app(),v=filmApp.nodes;
filmApp.run("profile.turns=[{q:'Escreva uma história',a:'Na praia os amigos correram juntos.'},{q:'quanto é 2+2?',a:'4'}]");
v.film.showModal=()=>v.film.open=true;
Object.assign(v.movie,{pause:noop,removeAttribute:noop,load:noop});
v.filmLink.removeAttribute=noop;
filmApp.run("run('Jarvis, cria um vídeo da historinha que a gente tá produzindo.')");
assert.match(v.story.value,/praia/);
assert(v.film.open);
const draw=makeFilm(Object.assign(v.frames,{width:540,height:960}));
for(let i=0;i<5;i++)draw(scenes[i%2],.8,3,i,1);
console.log('OK: story lookup, scene selection and camera shots');

const previous=await fixture('prior-password',JSON.stringify({notes:['preserved'],muted:true}));
storage.set('jarvis.vault.v1',previous);
const old=app(null,true);
await login(old,testPass);
assert.equal(old.nodes.repeat.hidden,false);
await login(old,testPass,'incorrect');
assert.equal(storage.get('jarvis.vault.v1'),previous);
await login(old,testPass,'prior-password');
assert.equal(JSON.parse(storage.get('jarvis.vault.v1')).format,3);
const migrated=app(null,true);
await login(migrated,testPass);
migrated.nodes.command.onsubmit({preventDefault:noop,target:{elements:[{value:'minhas memórias'}],reset:noop}});
assert.match(migrated.nodes.answer.textContent,/preserved/);
storage.clear();
const fresh=app(null,true);
await login(fresh,'unregistered');
assert.equal(storage.size,0);
await login(fresh,testPass);
assert(fresh.nodes.mic.onclick);
const settings=app();
let opened='';
settings.nodes.panel.showModal=()=>opened='settings';
settings.nodes.typing.showModal=()=>opened='keyboard';
settings.nodes.typed.focus=noop;
settings.nodes.type.click();
assert.equal(opened,'keyboard');
settings.run("run('Configurações!')");
assert.equal(opened,'settings');
assert(!settings.nodes.name&&!settings.nodes.menu);
let auto;
filmApp.env.probe=(text,flag=false)=>{auto=flag};
filmApp.run("openFilm=probe;run('Jarvis, vamos criar vídeos!')");
assert.equal(auto,false);
console.log('OK: fixed password on new devices, old profile migration, settings and video commands');

const v2=JSON.parse(await fixture('second-password',JSON.stringify({notes:['fromV2'],muted:true})));
v2.format=2;
storage.set('jarvis.vault.v1',JSON.stringify(v2));
const changed=app(null,true);
await login(changed,'second-password');
assert.match(changed.nodes.notice.textContent,/negado/);
await login(changed,testPass);
assert.equal(changed.nodes.repeat.hidden,false);
await login(changed,testPass,'second-password');
assert.equal(JSON.parse(storage.get('jarvis.vault.v1')).format,3);
const again=app(null,true);
await login(again,testPass);
assert(again.nodes.mic.onclick&&again.nodes.repeat.hidden);
again.nodes.command.onsubmit({preventDefault:noop,target:{elements:[{value:'minhas memórias'}],reset:noop}});
assert.match(again.nodes.answer.textContent,/fromV2/);
console.log('OK: rotation from v2 and subsequent sign-in');

let recognition;
class MockRecognition{
 start(){recognition=this}
 abort(){}
}
const voiceApp=app(null,true,MockRecognition);
const speak=async text=>{
 voiceApp.nodes.speakKey.click();
 assert.equal(recognition.lang,'pt-BR');
 await recognition.onresult({results:[[{transcript:text}]]});
};
await speak('outro comando');
assert(!voiceApp.nodes.mic.onclick);
voiceApp.nodes.speakKey.click();
const canceled=recognition;
voiceApp.nodes.speakKey.click();
await canceled.onresult({results:[[{transcript:'teste curto'}]]});
assert(!voiceApp.nodes.mic.onclick);
await speak('teste curto 42');
assert(!voiceApp.nodes.mic.onclick);
await speak('Teste curto!');
assert(voiceApp.nodes.mic.onclick);
assert.equal(voiceApp.nodes.password.value,'');
assert(locked.nodes.speakKey.hidden);
console.log('OK: voice gate, wrong phrase, cancel, fallback and exact phrase');
let finalResult;
class PausableMic extends MockRecognition{
 stop(){return this.onresult({results:[Object.assign([{transcript:finalResult}],{isFinal:true})]})}
 abort(){}
}
const micApp=app(null,true,PausableMic);
micApp.nodes.speakKey.click();
assert.equal(micApp.nodes.stopGate.hidden,false);
finalResult='teste curto';
await micApp.nodes.stopGate.onclick();
assert(micApp.nodes.listen.onclick);
micApp.nodes.panel.showModal=()=>micApp.env.settingsShown=true;
micApp.nodes.listen.click();
assert.equal(micApp.nodes.stopTalk.hidden,false);
assert.equal(micApp.nodes.stopTalk.textContent,'Parar de falar');
recognition.onresult({results:[Object.assign([{transcript:'configura'}],{isFinal:false})]});
assert(!micApp.env.settingsShown);
finalResult='configurações';
micApp.nodes.stopTalk.click();
assert(micApp.env.settingsShown);
assert(micApp.nodes.stopTalk.hidden);
sync.run('voiceStarted(version)');
assert.equal(sync.nodes.stopTalk.textContent,'Parar JARVIS');
sync.nodes.stopTalk.click();
assert.equal(sync.run('speaking'),false);
assert(sync.nodes.stopTalk.hidden);
console.log('OK: microphone stop submits final words and speech interruption works');
