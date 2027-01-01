let model,variant;
self.onmessage=async({data})=>{
 try{
  const chosen=data.variant==='1B'?'1B':'3B';
  if(!model||variant!==chosen){
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
   env.allowLocalModels=false;
   env.backends.onnx.wasm.numThreads=1;
   const options={dtype:'q4',progress_callback:p=>{
     if(p.status==='progress'&&p.file.endsWith('.onnx'))self.postMessage({progress:Math.floor(p.progress)});
   }};
   const name='onnx-community/Llama-3.2-'+chosen+'-Instruct-ONNX';
   if(self.navigator?.gpu){
    try{model=await pipeline('text-generation',name,{...options,device:'webgpu'})}catch{model=null}
   }
   model??=await pipeline('text-generation',name,{...options,device:'wasm'});
   variant=chosen;
  }
  if(!data.messages)return self.postMessage({ready:true});
  const input=[data.messages[0],...data.messages.slice(-5).filter(m=>m.role!=='system')];
  const output=await model(input,{max_new_tokens:data.messages[0]?.content?.includes('especialista em Excel')?900:384,do_sample:false,return_full_text:false,repetition_penalty:1.1});
  const reply=output[0].generated_text;
  const answer=typeof reply==='string'?reply:reply.at(-1)?.content;
  if(!answer?.trim())throw Error();
  self.postMessage({answer:answer.trim()});
 }catch{self.postMessage({error:true})}
};
