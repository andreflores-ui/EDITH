// Runs only on the user's device; downloading and inference are separate stages.
let model,variant;
const models={
 lite:{id:'HuggingFaceTB/SmolLM2-360M-Instruct',dtype:'q8',bytes:365e6},
 '1B':{id:'onnx-community/Llama-3.2-1B-Instruct-ONNX',dtype:'q4',bytes:1700e6},
 '3B':{id:'onnx-community/Llama-3.2-3B-Instruct-ONNX',dtype:'q4',bytes:2000e6}
};
self.onmessage=async({data})=>{
 let stage='engine';
 try{
  const chosen=Object.hasOwn(models,data.variant)?data.variant:'lite',config=models[chosen];
  if(!model||variant!==chosen){
   self.postMessage({stage:'engine'});
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
   env.allowLocalModels=false;env.useBrowserCache=true;
   env.backends.onnx.wasm.numThreads=1;
   const files=new Map();
   let totalLoaded=0;
   const options={dtype:config.dtype,progress_callback:p=>{
    if(p.status==='initiate'||p.status==='download'){stage='download';self.postMessage({stage:'download',file:p.file});return}
    if(p.status==='progress'&&Number.isFinite(p.loaded)&&p.loaded>=0){
     const prev=files.get(p.file)||0;files.set(p.file,p.loaded);totalLoaded+=Math.max(0,p.loaded-prev);
     stage='download';self.postMessage({stage:'download',file:p.file,loaded:p.loaded,total:p.total,aggregate:totalLoaded,estimate:config.bytes});return
    }
    if(p.status==='done'){self.postMessage({stage:'initializing',file:p.file});stage='initializing'}
   }};
   // CPU is the safest default for the tiny model. For larger models use GPU when available.
   if(chosen!=='lite'&&self.navigator?.gpu){
    try{self.postMessage({stage:'initializing',device:'GPU'});model=await pipeline('text-generation',config.id,{...options,device:'webgpu'})}
    catch{model=null;self.postMessage({stage:'initializing',device:'CPU'})}
   }
   model??=await pipeline('text-generation',config.id,{...options,device:'wasm'});
   variant=chosen;stage='testing';
   self.postMessage({stage:'testing'});
   // Verify inference actually works, rather than declaring the model ready after download.
   const test=await model([{role:'user',content:'Reply with OK.'}],{max_new_tokens:4,do_sample:false,return_full_text:false});
   if(!test?.[0]?.generated_text)throw Error('empty inference');
  }
  if(!data.messages)return self.postMessage({ready:true});
  stage='generating';self.postMessage({stage});
  const input=[data.messages[0],...data.messages.slice(chosen==='lite'?-3:-5).filter(m=>m.role!=='system')];
  const output=await model(input,{max_new_tokens:data.messages[0]?.content?.includes('especialista em Excel')?chosen==='lite'?320:900:chosen==='lite'?160:384,do_sample:false,return_full_text:false,repetition_penalty:1.1});
  const reply=output[0].generated_text;
  const answer=typeof reply==='string'?reply:reply.at(-1)?.content;
  if(!answer?.trim())throw Error('empty inference');
  self.postMessage({answer:answer.trim()});
 }catch(e){
  model=null;variant=null;
  self.postMessage({error:true,stage,reason:/memory|allocate|out of memory|OOM/i.test(String(e))?'memory':/network|fetch|timeout|failed to load|404/i.test(String(e))?'network':'runtime'});
 }
};
