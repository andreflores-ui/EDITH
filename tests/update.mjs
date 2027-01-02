import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {update,paths,gitBlob} from '../desktop/update.mjs';
const root=await mkdtemp(join(tmpdir(),'jarvis-update-')),current=join(root,'app','bundled');
const revision='a'.repeat(40),treeSha='b'.repeat(40),newRevision='c'.repeat(40);
const contents=new Map();
for(const path of paths){
 const target=join(current,path);await mkdir(dirname(target),{recursive:true});
 await writeFile(target,'old '+path);
 contents.set(path,Buffer.from(path==='index.html'?'new index':'old '+path));
}
await writeFile(join(root,'current.txt'),'bundled\n');
await writeFile(join(root,'memory.keep'),'do not modify');
const requests=[];
let rev=revision,bad=false;
const mock=async url=>{
 requests.push(url);
 if(url.endsWith('/commits/main'))return Response.json({sha:rev,commit:{tree:{sha:treeSha}}});
 if(url.includes('/git/trees/'))return Response.json({truncated:false,tree:paths.map(path=>({path,type:'blob',mode:'100644',size:contents.get(path).length,sha:gitBlob(contents.get(path))}))});
 const path=paths.find(p=>url.endsWith('/'+p));
 if(!path)throw Error(url);
 return new Response(bad?'corrupted':contents.get(path));
};
try{
 const result=await update(root,{fetcher:mock});
 assert.equal(result.revision,revision);assert.equal(result.changed,1);
 assert.equal(requests.filter(u=>u.includes('raw.githubusercontent')).length,1);
 assert.equal(await readFile(join(root,'app',revision,'index.html'),'utf8'),'new index');
 assert.equal((await readFile(join(root,'current.txt'),'utf8')).trim(),revision);
 requests.length=0;assert.equal((await update(root,{fetcher:mock})).changed,0);assert.equal(requests.length,1);
 rev=newRevision;bad=true;contents.set('index.html',Buffer.from('next index'));
 await assert.rejects(update(root,{fetcher:mock}),/Integridade/);
 assert.equal((await readFile(join(root,'current.txt'),'utf8')).trim(),revision);
 assert.equal(await readFile(join(root,'memory.keep'),'utf8'),'do not modify');
 console.log('OK: only changed files downloaded; unchanged version avoids download; checksum failures preserve installed version and user files');
}finally{await rm(root,{recursive:true,force:true})}
