import assert from 'node:assert/strict';
import http from 'node:http';
import {createJarvisServer} from '../desktop/server.mjs';
const calls=[];
const mock=http.createServer(async(req,res)=>{
 const body=[];for await(const chunk of req)body.push(chunk);
 calls.push(JSON.parse(Buffer.concat(body)));
 res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({message:{content:calls.at(-1).format==='json'?'{"title":"Teste","sheets":[]}':'Resposta da IA local'}}));
});
await new Promise(r=>mock.listen(0,'127.0.0.1',r));
const port=17893,origin='http://127.0.0.1:'+port;
const server=createJarvisServer({port,upstream:'http://127.0.0.1:'+mock.address().port});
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
 console.log('OK: real loopback HTTP server, origin protection, fixed local model, static app and JSON spreadsheet mode');
}finally{server.closeAllConnections();server.close();mock.closeAllConnections();mock.close()}
