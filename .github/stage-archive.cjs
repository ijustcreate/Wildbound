// Only compact the disposable Pages artifact. Keep each release intact in Git.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const apply=process.argv.includes('--stage');
if(apply&&process.env.GITHUB_ACTIONS!=='true')throw Error('CI staging only');
// Alpha 135 reuses the archived bundle blob. Materialize the small verified
// overlay before archiving or deduplicating, including on future deployments.
if(apply)require('./apply-chess-overlay.cjs')('releases/alphav0.135',__dirname+'/chess-alpha135.json');
const current='releases/'+JSON.parse(fs.readFileSync('alpha/web-build.json')).version;
const folders=new Map(),files=new Map(),scripts=[],bundles=new Set(),skip=new Set();
const rigOwners=new Map(),rigAliases=new Map(),rewrittenRigs=new Set();
const tree=execFileSync('git',['ls-tree','-rl','HEAD'],{maxBuffer:128e6,encoding:'utf8'});
let total=0,saved=0;
for(const line of tree.split('\n')){
 const [meta,file]=line.split('\t');
 if(!file)continue;
 const [,,sha,size]=meta.split(/ +/);
 const bytes=512+Math.ceil(+size/512)*512;
 total+=bytes;files.set(file,bytes);
 const release=file.match(/^releases\/[^/]+/)?.[0];
 if(release===current)continue;
 if(/\.(m?js|html|css|json)$/i.test(file)&&!file.startsWith('.'))scripts.push(file);
 if(!release)continue;
 // Design sheets aren't runtime assets. Never trim the current release.
 if(file.startsWith(release+'/assets/concepts/'))skip.add(file);
 if(file===release+'/authored/rigs.json'){
  // 1.2.79 also loads 1.2.78's copy with an absolute URL.
  const owner=rigOwners.get(sha);
  if(!owner||release==='releases/1.2.78')rigOwners.set(sha,file);
  else rigAliases.set(release+'/',owner);
 }
 if(file===release+'/app.mjs'&&+size>15000000)bundles.add(release);
 const match=file.match(/^(releases\/[^/]+\/assets\/(music|sfx|humanoid-hd|ui|ui-parchment|particles|villagers|reaper|murk-wolf|tv-arena|astronomy|controller-ui|forest-understory|pixel-recipes))\/(.+)$/);
 if(!match)continue;
 const [,dir,kind,name]=match;
 if(!folders.has(dir))folders.set(dir,{kind,dir,entries:new Map()});
 folders.get(dir).entries.set(name,sha);
}
// A shared directory must have identical blobs at every relative path,
// including sounds and sprites whose names are constructed at runtime.
const sources=[],routes=new Map(),used=new Set();
for(const folder of [...folders.values()].sort((a,b)=>b.entries.size-a.entries.size)){
 const shared=sources.find(s=>s.kind===folder.kind&&[...folder.entries].every(([key,hash])=>s.entries.get(key)===hash));
 if(shared)routes.set(folder.dir,shared.dir);
 else sources.push(folder);
}
// Archived bundled games load app.mjs and three standalone worker bundles.
// Keep the desktop overlay and its transitive imports too.
for(const release of bundles){
 const src=release+'/src/';
 const keep=new Set();
 function visit(file){
  if(keep.has(file)||!files.has(file))return;
  keep.add(file);
  for(const [,rel] of fs.readFileSync(file,'utf8').matchAll(/["'](\.\.?\/[^"']+\.mjs)["']/g)){
   visit(require('path').posix.join(require('path').posix.dirname(file),rel));
  }
 }
 visit(src+'wildbound-desktop-overlay.mjs');
 // Unbundled workers still import their own modules.
 for(const [file,bytes] of files)if(file.startsWith(src)&&file.endsWith('-worker.mjs')&&bytes<1e6)visit(file);
 for(const file of files.keys())if(file.startsWith(src)&&file.endsWith('.mjs')&&!file.endsWith('-worker.mjs')&&!keep.has(file))skip.add(file);
}
for(const file of scripts){
 if(skip.has(file))continue;
 const base=file.match(/^releases\/[^/]+\//)?.[0]||'';
 const input=fs.readFileSync(file,'utf8');
 let output=input;
 if(rigAliases.has(base)&&input.includes('./authored/rigs.json')){
  output=input.replace(/(["'])\.\/authored\/rigs\.json\1/g,(_,q)=>{
   rewrittenRigs.add(base+'authored/rigs.json');
   return q+'/Wildbound/'+rigAliases.get(base)+q;
  });
 }
 if(input.includes('assets/'))output=output.replace(/(["'`(])(?:(?:\/Wildbound\/)?(releases\/[^/]+\/)|(?:\.\.?\/)?)((?:assets\/)[\w-]+)\//g,(all,q,release,name)=>{
  const key=(release||base)+name;
  if(!routes.has(key))return all;
  used.add(key);return q+'/Wildbound/'+routes.get(key)+'/';
 });
 if(apply&&output!==input)fs.writeFileSync(file,output);
}
for(const dir of used)for(const name of folders.get(dir).entries.keys())skip.add(dir+'/'+name);
for(const file of rewrittenRigs)skip.add(file);
for(const owner of rigAliases.values())if(skip.has(owner))throw Error('Missing shared rig '+owner);
for(const key of skip){
 saved+=files.get(key);
 if(apply)fs.unlinkSync(key);
}
console.log({total,saved,estimatedTar:total-saved,remaining:files.size-skip.size,bundles:bundles.size,shared:used.size,sharedRigs:rewrittenRigs.size});

