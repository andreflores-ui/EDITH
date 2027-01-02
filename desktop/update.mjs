// Updates only the desktop application files from the user's public GitHub repository.
// Ollama models, Node, shortcuts and browser profile data are never touched.
import {readFile,writeFile,mkdir,copyFile,rename,rm,stat} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const API='https://api.github.com/repos/andreflores-ui/EDITH';
const RAW='https://raw.githubusercontent.com/andreflores-ui/EDITH';
export const paths=['index.html','local.js','router.mjs','spreadsheet.mjs','armor.mjs','cinema.mjs','desktop/server.mjs','desktop/setup.ps1'];
const sha=/^[a-f0-9]{40}$/;
export function gitBlob(data){return createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex')}
async function request(url,fetcher,timeout=7000){
 const res=await fetcher(url,{signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'JARVIS-Desktop-Updater','Accept':'application/vnd.github+json'},redirect:'error'});
 if(!res.ok)throw Error('HTTP '+res.status);
 return res;
}
export async function update(root,{fetcher=fetch}={}){
 const app=join(root,'app'),pointer=join(root,'current.txt');
 const current=(await readFile(pointer,'utf8')).trim();
 if(current!=='bundled'&&!sha.test(current))throw Error('Versao local invalida.');
 const info=await (await request(API+'/commits/main',fetcher)).json();
 const revision=info.sha,treeSha=info.commit?.tree?.sha;
 if(!sha.test(revision)||!sha.test(treeSha))throw Error('Resposta do GitHub invalida.');
 if(revision===current)return {revision,changed:0};
 const tree=await (await request(API+'/git/trees/'+treeSha+'?recursive=1',fetcher)).json();
 if(tree.truncated||!Array.isArray(tree.tree))throw Error('Catalogo incompleto.');
 const entries=new Map(tree.tree.map(e=>[e.path,e]));
 const stage=join(app,'staging-'+randomUUID());
 let changed=0;
 await mkdir(stage,{recursive:true});
 try{
  for(const path of paths){
   const entry=entries.get(path);
   if(entry?.type!=='blob'||entry.mode!=='100644'||!sha.test(entry.sha)||!Number.isSafeInteger(entry.size)||entry.size<1||entry.size>4_000_000)throw Error('Arquivo invalido: '+path);
   const dest=join(stage,path);await mkdir(dirname(dest),{recursive:true});
   const old=join(app,current,path);
   let data;
   try{data=await readFile(old)}catch{}
   if(data&&data.length===entry.size&&gitBlob(data)===entry.sha){await copyFile(old,dest);continue}
   const res=await request(RAW+'/'+revision+'/'+path,fetcher,15000);
   const raw=Buffer.from(await res.arrayBuffer());
   if(raw.length!==entry.size||gitBlob(raw)!==entry.sha)throw Error('Integridade incorreta: '+path);
   await writeFile(dest,raw);changed++;
  }
  const final=join(app,revision);
  // A previously downloaded directory is safe to reuse only if every file still matches.
  let exists=false;
  try{exists=(await stat(final)).isDirectory()}catch{}
  if(exists){
   for(const path of paths){
    const entry=entries.get(path),data=await readFile(join(final,path));
    if(data.length!==entry.size||gitBlob(data)!==entry.sha)throw Error('Versao existente corrompida.');
   }
  }else await rename(stage,final);
  const next=join(root,'current-'+randomUUID()+'.tmp');await writeFile(next,revision+'\n','utf8');await rename(next,pointer);
  return {revision,changed};
 }finally{await rm(stage,{recursive:true,force:true})}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=dirname(fileURLToPath(import.meta.url));
 try{const result=await update(root);console.log(result.changed?'Atualizacao aplicada: '+result.changed+' arquivo(s) alterado(s).':'JARVIS atualizado.')}
 catch(e){console.log('Sem atualizacao agora; mantendo a versao instalada. '+e.message);process.exitCode=0}
}
