let model;
self.onmessage=async({data})=>{
 try{
  if(!model){
   const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
   env.allowLocalModels=false;
   env.backends.onnx.wasm.numThreads=1;
   model=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{
    dtype:'q8',device:'wasm',progress_callback:p=>{
     if(p.status==='progress'&&p.file.endsWith('.onnx'))self.postMessage({progress:Math.floor(p.progress)});
    }
   });
  }
  if(!data.messages)return self.postMessage({ready:true});
  const output=await model(data.messages,{max_new_tokens:128,do_sample:false,return_full_text:false});
  const reply=output[0].generated_text;
  const answer=typeof reply==='string'?reply:reply.at(-1)?.content;
  if(!answer?.trim())throw Error();
  self.postMessage({answer:answer.trim()});
 }catch{self.postMessage({error:true})}
};
