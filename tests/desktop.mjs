import assert from 'node:assert/strict';
import http from 'node:http';
import {createJarvisServer} from '../desktop/server.mjs';
const calls=[];
const mock=http.createServer(async(req,res)=>{
 if(req.url==='/api/tags'){res.end(JSON.stringify({models:[{name:'llama3.2:1b'},{name:'llama3.2:3b'}]}));return}
 if(req.url==='/api/pull'){res.end('{"status":"success"}\n');return}
 const body=[];for await(const chunk of req)body.push(chunk);
 calls.push(JSON.parse(Buffer.concat(body)));
 res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({message:{content:calls.at(-1).format==='json'?'{"title":"Teste","sheets":[]}':'Resposta da IA local'}}));
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
const port=17893,origin='http://127.0.0.1:'+port;
const voiceCalls=[];
const server=createJarvisServer({port,upstream:'http://127.0.0.1:'+mock.address().port,voiceFetch:async(url,opts)=>{
 voiceCalls.push({url,opts});
 if(url.includes('/v2/voices'))return Response.json({voices:[{voice_id:'fakeVoice0001',name:'Not a match'},{voice_id:'fakeVoice0002',name:'Jarvis'},{voice_id:'fakeVoice0003',name:'Jarvis BR',labels:{language:'pt'}}]});
 return new Response(new Uint8Array([73,68,51,0]));
}});
await new Promise(r=>server.listen(port,'127.0.0.1',r));
try{
 assert.equal((await (await fetch(origin+'/api/desktop/status')).json()).model,'llama3.2:1b');
 assert.match(await (await fetch(origin)).text(),/CENTRAL DE OPERAÇÕES/i);
 assert.equal((await fetch(origin+'/desktop/setup.ps1')).status,404);
 const payload={messages:[{role:'user',content:'Ola'}],model:'malicious-cloud-model'};
 const send=(o,extra={})=>fetch(origin+'/api/desktop/chat',{method:'POST',headers:{'Content-Type':'application/json','X-Jarvis-Local':'1',Origin:o},body:JSON.stringify({...payload,...extra})});
 assert.equal((await send('https://other.example')).status,403);
 assert.equal(calls.length,0);
 assert.equal((await send(origin,{messages:[{role:'user',content:[{}]}]})).status,400);
 assert.equal((await (await send(origin)).json()).answer,'Resposta da IA local');
 assert.equal(calls[0].model,'llama3.2:1b');
 assert.equal(calls[0].stream,false);
 await send(origin,{purpose:'spreadsheet'});
 assert.equal(calls[1].format,'json');
 assert.equal(calls[1].options.num_ctx,4096);
 const post=(path,body,o=origin)=>fetch(origin+'/api/desktop/'+path,{method:'POST',headers:{'Content-Type':'application/json','X-Jarvis-Local':'1',Origin:o},body:JSON.stringify(body)});
 const key='sk_mock_key_only_12345';
 assert.equal((await post('voices',{key},'https://other.example')).status,403);
 assert.equal(voiceCalls.length,0);
 const voices=await (await post('voices',{key})).json();
 assert.equal(voices.voices[0].name,'Jarvis BR');assert.equal(voices.voices.length,2);
 const audio=await post('voice',{key,voice:voices.voices[0].id,text:'Olá, senhor.'});assert.equal(audio.headers.get('content-type'),'audio/mpeg');
 assert.deepEqual([...new Uint8Array(await audio.arrayBuffer())],[73,68,51,0]);
 assert.equal(JSON.parse(voiceCalls[1].opts.body).text,'Olá, senhor.');
 assert.equal((await post('voice',{key,voice:'../../evil',text:'a'})).status,400);
 assert.deepEqual((await (await post('models',{})).json()).models,['llama3.2:1b','llama3.2:3b']);
 assert.equal((await post('pull',{model:'not-allowed'})).status,400);
 assert.match(await (await post('pull',{model:'llama3.2:3b'})).text(),/success/);
 assert.equal((await (await send(origin,{model:'llama3.2:3b'})).json()).model,'llama3.2:3b');
 assert.equal(calls.at(-1).model,'llama3.2:3b');
 console.log('OK: named voice selection, single audio response, credential isolation, allowlisted 3B install and inference');
 console.log('OK: real loopback HTTP server, origin protection, fixed local model, static app and JSON spreadsheet mode');
}finally{server.closeAllConnections();server.close();mock.closeAllConnections();mock.close()}
