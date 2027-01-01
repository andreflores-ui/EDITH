// Runs only on the user's device. A cache-only retry never fetches missing model weights.
let model,variant,device;
const models={
 lite:{id:'HuggingFaceTB/SmolLM2-360M-Instruct',dtype:'q8',bytes:365e6},
 '1B':{id:'onnx-community/Llama-3.2-1B-Instruct-ONNX',dtype:'q4',bytes:1700e6},
 '3B':{id:'onnx-community/Llama-3.2-3B-Instruct-ONNX',dtype:'q4',bytes:3400e6,external:2}
};
function errorReason(e){
 const msg=String(e);
 if(/local_files_only|allowRemoteModels=false|not found locally|not available in cache|cache only/i.test(msg))return 'cache';
 if(/memory|allocate|out of memory|OOM|array buffer allocation|buffer size|allocation failed|memory access out of bounds/i.test(msg))return 'memory';
 if(/network|fetch|timeout|failed to load|404/i.test(msg))return 'network';
 return 'runtime';
}
let loadEngine=()=>import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
async function dispose(){
 const old=model;model=null;variant=null;device=null;
 try{await old?.dispose?.()}catch{}
}
self.onmessage=async({data})=>{
 let stage='engine',attempted='';
 try{
  const chosen=Object.hasOwn(models,data.variant)?data.variant:'lite',config=models[chosen];
  const requested=['wasm','webgpu'].includes(data.device)?data.device:'auto';
  if(!model||variant!==chosen||(requested!=='auto'&&requested!==device)){
   await dispose();
   self.postMessage({stage:'engine'});
   const {pipeline,env}=await loadEngine();
   env.allowLocalModels=false;env.useBrowserCache=true;
   env.backends.onnx.wasm.numThreads=1;
   const files=new Map();let totalLoaded=0;
   const options={dtype:config.dtype,...(config.external?{use_external_data_format:config.external}:{}),local_files_only:!!data.cachedOnly,progress_callback:p=>{
    if(p.status==='initiate'||p.status==='download'){stage='download';self.postMessage({stage:'download',file:p.file,cachedOnly:!!data.cachedOnly});return}
    if(p.status==='progress'&&Number.isFinite(p.loaded)&&p.loaded>=0){
     const prev=files.get(p.file)||0;files.set(p.file,p.loaded);totalLoaded+=Math.max(0,p.loaded-prev);
     stage='download';self.postMessage({stage:'download',file:p.file,loaded:p.loaded,total:p.total,aggregate:totalLoaded,estimate:config.bytes,cachedOnly:!!data.cachedOnly});return
    }
    if(p.status==='done'){self.postMessage({stage:'initializing',file:p.file,device:attempted});stage='initializing'}
   }};
   const devices=requested!=='auto'?[requested]:chosen!=='lite'&&self.navigator?.gpu?['webgpu','wasm']:['wasm'];
   let lastError;
   for(const candidate of devices){
    attempted=candidate==='webgpu'?'GPU':'CPU';
    try{
     stage='initializing';self.postMessage({stage,device:attempted});
     // Retry the same dtype and cached weights, not an alternative model.
     model=await pipeline('text-generation',config.id,{...options,device:candidate,local_files_only:!!data.cachedOnly||!!lastError});
     stage='testing';self.postMessage({stage,device:attempted});
     const test=await model([{role:'user',content:'Reply with OK.'}],{max_new_tokens:4,do_sample:false,return_full_text:false});
     const response=test?.[0]?.generated_text;
     if(!(typeof response==='string'?response.trim():response?.at(-1)?.content?.trim()))throw Error('empty inference');
     variant=chosen;device=candidate;lastError=null;break;
    }catch(e){
     lastError=e;await dispose();
     if(['cache','network'].includes(errorReason(e)))throw e;
    }
   }
   if(lastError)throw lastError;
  }
  if(!data.messages)return self.postMessage({ready:true,device});
  stage='generating';self.postMessage({stage,device});
  const input=[data.messages[0],...data.messages.slice(chosen==='lite'?-3:-5).filter(m=>m.role!=='system')];
  const output=await model(input,{max_new_tokens:data.messages[0]?.content?.includes('especialista em Excel')?chosen==='lite'?320:900:chosen==='lite'?160:384,do_sample:false,return_full_text:false,repetition_penalty:1.1});
  const reply=output[0].generated_text;
  const answer=typeof reply==='string'?reply:reply.at(-1)?.content;
  if(!answer?.trim())throw Error('empty inference');
  self.postMessage({answer:answer.trim(),device});
 }catch(e){
  await dispose();
  self.postMessage({error:true,stage,device:attempted,reason:errorReason(e),detail:String(e).replace(/https?:\/\/\S+/g,'[endereço]').slice(0,210)});
 }
};
