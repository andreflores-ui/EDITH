import assert from 'node:assert/strict';
import worker,{ImageStore} from '../instagram/worker.mjs';
const db=new Map();
db.setAlarm=async()=>{};
db.put=db.set;db.deleteAll=db.clear;db.list=()=>new Map([...db].filter(([k])=>k.startsWith('part')));
const image=new ImageStore({storage:db});
const env={IG_VERSION:'v24.0',IG_TOKEN:'mock',IG_ACCESS:'x'.repeat(28),IMAGES:{idFromName:k=>k,get:()=>({fetch:(url,opt)=>image.fetch(new Request(url,opt))})}};
let count=0;
const req=(body,key=env.IG_ACCESS)=>worker.fetch(new Request('https://test.invalid/',{method:'POST',body:JSON.stringify(body),headers:{Origin:'https://andreflores-ui.github.io',Authorization:'Bearer '+key}}),env);
globalThis.fetch=async(url,init)=>{
 assert.equal(init.headers.Authorization,'Bearer mock');
 if(url.includes('/me?'))return Response.json({user_id:'123',username:'test'});
 if(url.endsWith('/media')){
  const jpeg=await worker.fetch(new Request(init.body.get('image_url')),env);
  assert.equal((await jpeg.arrayBuffer()).byteLength,3);
  return Response.json({id:'456'});
 }
 if(url.includes('456?'))return Response.json({status_code:'FINISHED'});
 assert(url.endsWith('123/media_publish'));count++;
 return Response.json({id:'789'});
};
assert.equal((await req({action:'check'},'bad')).status,401);
assert.equal((await (await req({action:'check'})).json()).username,'test');
const body={action:'publish',caption:'Test',image:'data:image/jpeg;base64,/9j/',id:'124'};
assert.equal((await req(body)).status,400);
assert.equal(count,0);
body.id='123';
assert.equal((await (await req(body)).json()).media,'789');
assert.equal(count,1);assert.equal(db.size,0);
console.log('OK: simulated Instagram publishing, account check, cleanup');
