// Run on the disposable Pages runner only. Archived trees stay intact in Git.
const fs=require('node:fs'),{execFileSync}=require('node:child_process');
const apply=process.argv.includes('--stage');
if(apply&&process.env.GITHUB_ACTIONS!=='true')throw Error('CI staging only');
const current='releases/'+JSON.parse(fs.readFileSync('alpha/web-build.json')).version;
const blobs=new Map(),routes=new Map(),scripts=[];
const tree=execFileSync('git',['ls-tree','-rl','HEAD'],{maxBuffer:128e6,encoding:'utf8'});
let total=0,saved=0;
for(const line of tree.split('\n')){
 const [meta,file]=line.split('\t');
 if(!file)continue;
 const [,,sha,size]=meta.split(/ +/);
 total+=512+Math.ceil(+size/512)*512;
 if(/\.(m?js|html|json)$/i.test(file)&&!file.startsWith('.'))scripts.push(file);
 const match=file.match(/^(releases\/[^/]+)\/(assets\/(?:music\/[\w-]+\.mp3|sfx\/ambience\/[\w-]+\.wav))$/);
 if(!match||match[1]===current)continue;
 if(!blobs.has(sha)){blobs.set(sha,file);continue;}
 routes.set(file,{path:'/Wildbound/'+blobs.get(sha),size:+size});
}
const used=new Set();
for(const file of scripts){
 const base=file.match(/^releases\/[^/]+\//)?.[0]||'';
 const input=fs.readFileSync(file,'utf8');
 if(!input.includes("assets/music/")&&!input.includes("assets/sfx/ambience/"))continue;
 const output=input.replace(/(["'`])(?:(?:\/Wildbound\/)?(releases\/[^/]+\/)|(?:\.\.?\/)?)((?:assets\/(?:music|sfx\/ambience)\/)[\w-]+\.(?:mp3|wav))(?=["'`])/g,(all,q,release,name)=>{
  const key=(release||base)+name;
  if(!routes.has(key))return all;
  used.add(key);return q+routes.get(key).path;
 });
 if(apply&&output!==input)fs.writeFileSync(file,output);
}
for(const key of used){
 saved+=routes.get(key).size;
 if(apply)fs.unlinkSync(key);
}
console.log({total,saved,estimatedTar:total-saved,shared:used.size});

