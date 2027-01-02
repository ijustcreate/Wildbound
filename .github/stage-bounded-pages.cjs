const fs=require('node:fs'),p=require('node:path'),{execFileSync:x}=require('node:child_process');
const git=(...a)=>x('git',a,{encoding:'utf8',maxBuffer:128e6});
const ref=process.argv[2]||'HEAD', out=p.resolve(process.argv[3]||'');
if(!process.argv[3]||fs.existsSync(out))throw Error('Supply an unused staging path');
const cur=JSON.parse(git('show',ref+':alpha/web-build.json')).version;
if(!/^alphav0\.\d+$/.test(cur))throw Error('Unexpected Alpha version');
const active='releases/'+cur, rollback='releases/alphav0.140';
const entries=['.nojekyll','index.html','alpha','latest','feedback','playtest','original','releases/1.0.74','releases/1.2.189',rollback,active];
const offline=!!git('ls-tree',ref,'--','offline-worker.js').trim();
if(offline)entries.push('offline-worker.js');
const roots=[...new Set(entries)];
const rows=git('ls-tree','-rl',ref,'--',...roots).trimEnd().split('\n').map(l=>{const m=/^(\d+) blob (\w+)\s+(\d+)\t(.+)$/.exec(l);if(!m||!/^100(?:644|755)$/.test(m[1])||m[4].startsWith('"'))throw Error('Unexpected file: '+l);return {hash:m[2],size:+m[3],file:m[4]};});
fs.mkdirSync(out,{recursive:true});
const tar=out+'.input.tar';const fd=fs.openSync(tar,'wx');
try{x('git',['-c','core.autocrlf=false','archive','--format=tar',ref,'--',...roots],{stdio:['ignore',fd,'inherit']});}finally{fs.closeSync(fd);}
x('tar',['-xf',tar,'-C',out],{stdio:'inherit'});fs.unlinkSync(tar);
const dirs=new Map(),activeOwners=new Map();
// Alpha325 capacity: identical historical graphical asset subsets may
// reuse the active release's complete, immutable byte-identical directory.
// Keep audio, all Git history, and every active offline-file path untouched.
// Historical music may point to a fully byte-identical, immutable versioned
// owner. Every old source reference is re-evaluated against the archived Git
// tree on each deployment; if a later active release differs, the old owner
// remains instead. Neither original audio bytes nor active offline paths change.
const activeAliasKinds=new Set(['music','humanoid-hd','tv-arena','astronomy','controller-ui','particles','ui-parchment']);
for(const r of rows){
 const m=/^((?:original|releases\/[^/]+)\/assets\/(music|sfx|humanoid-hd|ui|ui-parchment|particles|villagers|reaper|murk-wolf|tv-arena|astronomy|controller-ui|forest-understory|pixel-recipes|greyhaven))\/(.+)$/.exec(r.file);
 if(!m)continue;
 const activeAsset=r.file.startsWith(active+'/');
 if(activeAsset&&!activeAliasKinds.has(m[2]))continue;
 const catalogue=activeAsset?activeOwners:dirs;
 let d=catalogue.get(m[1]);if(!d){d={dir:m[1],kind:m[2],files:new Map()};catalogue.set(m[1],d);}d.files.set(m[3],r.hash);
}
const owners=[...activeOwners.values()],redirects=new Map(),used=new Set();
for(const d of [...dirs.values()].sort((a,b)=>b.files.size-a.files.size)){
 const owner=owners.find(o=>o.kind===d.kind&&[...d.files].every(([f,h])=>o.files.get(f)===h));
 if(owner)redirects.set(d.dir+'/',owner.dir+'/');else owners.push(d);
}
for(const r of rows){
 if(!/\.(m?js|html|css|json|webmanifest)$/i.test(r.file))continue;
 const file=p.join(out,r.file), before=fs.readFileSync(file,'utf8');
 const base=r.file.match(/^(?:original|releases\/[^/]+)\//)?.[0]||'';
 let after=before;
 if(!r.file.startsWith(active+'/'))after=before.replace(/(["'`(])(?:(?:\/Wildbound\/)?((?:original|releases\/[^/]+)\/)|(?:\.\.?\/)?)((?:assets\/)[\w-]+)\//g,(all,q,release,name)=>{
  const key=(release||base)+name+'/';const target=redirects.get(key);
  if(!target)return all;used.add(key);return q+'/Wildbound/'+target;
 });
 if(after!==before)fs.writeFileSync(file,after);
 // Fixed direct versioned URLs must point at a staged release root.
 for(const m of after.matchAll(/(?:\/Wildbound\/|\.\.\/|["'`])releases\/((?:alphav|\d)[\w.]+)\//gi))
  if(!fs.existsSync(p.join(out,'releases',m[1])))throw Error('Missing version route '+m[1]+' referenced by '+r.file);
}
// Prove historical music references all resolve to the same exact active
// versioned file where the complete directory alias is eligible. This is a
// deployment-only path rewrite; never delete or modify Git archive music.
const historicalMusicRoots=['original','releases/1.0.74','releases/1.2.189',rollback];
const musicAliases=historicalMusicRoots.filter(r=>used.has(r+'/assets/music/'));
if(musicAliases.length){
 const expectedOwner=active+'/assets/music/', activeMusic=activeOwners.get(active+'/assets/music');
 if(!activeMusic)throw Error('Missing immutable active music owner');
 for(const oldRoot of musicAliases){
  const from=oldRoot+'/assets/music/';
  if(redirects.get(from)!==expectedOwner)continue;
  const oldDir=dirs.get(oldRoot+'/assets/music');
  if(!oldDir||oldDir.files.size!==11)throw Error('Unexpected archive music roster '+oldRoot);
  for(const [track,hash] of oldDir.files)if(activeMusic.files.get(track)!==hash)throw Error('Changed archival audio '+track);
  console.log('Historical 11-track exact immutable alias '+from+' -> '+expectedOwner);
 }
 for(const r of historicalMusicRoots){
  const list=p.join(out,r,'src/music.mjs'), text=fs.readFileSync(list,'utf8');
  const refs=[...text.matchAll(/file:\s*["']([^"']*assets\/music\/[^"']+\.mp3)["']/g)].map(m=>m[1]);
  if(refs.length!==11)throw Error('Unexpected historical music reference count '+r+':'+refs.length);
  for(const ref of refs){
   const target=ref.startsWith('/Wildbound/')?ref.slice('/Wildbound/'.length):r+'/'+ref;
   const row=rows.find(x=>x.file===target);
   const original=rows.find(x=>x.file===r+'/assets/music/'+target.split('/').pop());
   if(!row||!original||row.hash!==original.hash||!fs.existsSync(p.join(out,target)))throw Error('Historical music reference mismatch '+r+' '+ref);
   if([...used].some(d=>target.startsWith(d)))throw Error('Historical music reference to culled owner '+target);
  }
  if(r===rollback){
   const bundled=fs.readFileSync(p.join(out,r,'app.mjs'),'utf8');
   for(const ref of refs)if(!bundled.includes(ref))throw Error('Historical compiled music mismatch '+ref);
  }
 }
}
// Artifact-only dedup of three historical map atlases. Each owner's Git tree is immutable.
const mapOwner='releases/alphav0.140/assets/map-icons.png';
const mapDuplicates=['original/assets/map-icons.png','releases/1.0.74/assets/map-icons.png','releases/1.2.189/assets/map-icons.png'];
const ownerRow=rows.find(r=>r.file===mapOwner);
if(!ownerRow)throw Error('Missing historical map atlas owner');
for(const duplicate of mapDuplicates){
 const row=rows.find(r=>r.file===duplicate);
 if(!row||row.hash!==ownerRow.hash||row.size!==ownerRow.size||row.file.startsWith(active+'/'))throw Error('Map atlas mismatch '+duplicate);
 const release=duplicate.slice(0,-'assets/map-icons.png'.length);let references=0;
 for(const r of rows.filter(q=>q.file.startsWith(release)&&/\.(m?js|html|css|json|webmanifest)$/i.test(q.file))){
  const file=p.join(out,r.file),before=fs.readFileSync(file,'utf8');
  if(!before.includes('map-icons.png'))continue;
  const after=before.replaceAll('../assets/map-icons.png','/Wildbound/'+mapOwner);
  if(after===before||after.replaceAll('/Wildbound/'+mapOwner,'').includes('map-icons.png'))throw Error('Unhandled historical map atlas reference '+r.file);
  references++;fs.writeFileSync(file,after);
 }
 if(references!==1)throw Error('Unexpected historical map atlas references '+duplicate+':'+references);
 console.log('Historical identical artifact alias '+duplicate+' -> '+mapOwner);
}
// Artifact-only alias for two byte-identical historical pawn atlases. The
// immutable active release, its offline hashes, and all Git trees stay intact.
const pawnOwner='releases/alphav0.140/assets/board-pawns.png';
const pawnDuplicates=['releases/1.0.74/assets/board-pawns.png','releases/1.2.189/assets/board-pawns.png'];
const pawnOwnerRow=rows.find(r=>r.file===pawnOwner);
if(!pawnOwnerRow)throw Error('Missing historical board pawn atlas owner');
for(const duplicate of pawnDuplicates){
 const row=rows.find(r=>r.file===duplicate);
 if(!row||row.hash!==pawnOwnerRow.hash||row.size!==pawnOwnerRow.size||row.file.startsWith(active+'/'))throw Error('Historical pawn atlas mismatch '+duplicate);
 const release=duplicate.slice(0,-'assets/board-pawns.png'.length);let references=0;
 for(const r of rows.filter(q=>q.file.startsWith(release)&&/\.(m?js|html|css|json|webmanifest)$/i.test(q.file))){
  const file=p.join(out,r.file),before=fs.readFileSync(file,'utf8');
  if(!before.includes('board-pawns.png'))continue;
  const after=before.replaceAll('../assets/board-pawns.png','/Wildbound/'+pawnOwner);
  if(after===before||after.replaceAll('/Wildbound/'+pawnOwner,'').includes('board-pawns.png'))throw Error('Unhandled historical pawn atlas reference '+r.file);
  references++;fs.writeFileSync(file,after);
 }
 if(references<1)throw Error('No historical board pawn atlas reference '+duplicate);
 console.log('Historical identical artifact alias '+duplicate+' -> '+pawnOwner);
}
// Extra bounded publication headroom: only seven exact historical PNGs whose
// original asset bytes are identical. Rewrite one confirmed direct reference
// per asset in the staging artifact; leave every Git tree and active offline
// manifest intact. Any unexpected historical content aborts publication.
const historicalArtAliases=[
 ...['board-minimal.png','board-desert-v1.png','board-beach-v1.png','board-temple-v1.png','board-house-v1.png'].map(name=>({from:'releases/1.0.74',to:'releases/1.2.189',name,module:'src/board-art.mjs'})),
 {from:'releases/1.0.74',to:'releases/1.2.189',name:'difficulty-icons.png',module:'src/playable-lobby.mjs'},
 {from:'original',to:'releases/alphav0.140',name:'difficulty-icons.png',module:'src/playable-lobby.mjs'},
];
const historicalArtDuplicates=new Set();
for(const {from,to,name,module} of historicalArtAliases){
 const duplicate=from+'/assets/'+name,owner=to+'/assets/'+name,expected=from+'/'+module;
 const row=rows.find(r=>r.file===duplicate),ownerRow=rows.find(r=>r.file===owner);
 if(!row||!ownerRow||row.hash!==ownerRow.hash||row.size!==ownerRow.size||[duplicate,owner].some(f=>f.startsWith(active+'/'))||historicalArtDuplicates.has(owner))throw Error('Historical artwork mismatch '+duplicate);
 let references=0;
 for(const r of rows.filter(q=>q.file.startsWith(from+'/')&&/\.(m?js|html|css|json|webmanifest)$/i.test(q.file))){
  const file=p.join(out,r.file),before=fs.readFileSync(file,'utf8');
  if(!before.includes(name))continue;
  const old='../assets/'+name,replacement='/Wildbound/'+owner;
  if(r.file!==expected||before.split(old).length!==2||before.split(name).length!==2)throw Error('Unexpected historical artwork reference '+r.file+' '+name);
  fs.writeFileSync(file,before.replace(old,replacement));references++;
 }
 if(references!==1)throw Error('Missing unique historical artwork reference '+duplicate);
 historicalArtDuplicates.add(duplicate);
 console.log('Historical identical artifact alias '+duplicate+' -> '+owner);
}
// Alpha332: preserve all Git/history and active offline manifest bytes. Only
// these confirmed historical 0.140 PNGs are byte-identically aliased to the
// active release's exact file. Read every old text reference and fail closed.
const extra332Duplicates=new Set();
const extra332Names=['inventory-environments.png','wildbound-landing-v1.png','wildbound-landing-mobile-v1.png','inventory-environment-shadow-v1.png','settings-sign-v2.png','live-edit-wild.png'];
for(const name of extra332Names){
 const duplicate=rollback+'/assets/'+name,owner=active+'/assets/'+name;
 const a=rows.find(r=>r.file===duplicate),b=rows.find(r=>r.file===owner);
 if(!a||!b||a.hash!==b.hash||a.size!==b.size||duplicate.startsWith(active+'/'))throw Error('Historical Alpha332 exact image mismatch '+name);
 let hits=0;
 for(const row of rows.filter(r=>!r.file.startsWith(active+'/')&&/\.(m?js|html|css|json|webmanifest)$/i.test(r.file))){
  const file=p.join(out,row.file),before=fs.readFileSync(file,'utf8');
  if(!before.includes(name))continue;
  let after=before;
  const absolute='/Wildbound/'+owner;
  after=after.replaceAll('/Wildbound/'+duplicate,absolute).replaceAll(duplicate,absolute);
  if(row.file.startsWith(rollback+'/')){
   const escaped=name.replace(/[.]/g,'\\.');
   const relative=new RegExp('(^|[^A-Za-z0-9_/])(?:\\.\\./|\\./)?assets/'+escaped,'g');
   after=after.replace(relative,(_,q)=>q+absolute);
   if(after.replaceAll(absolute,'').includes(name))throw Error('Unhandled archived image reference '+row.file+' '+name);
  }
  if(after!==before){fs.writeFileSync(file,after);hits++;}
 }
 if(!hits)throw Error('No verified historical reference '+name);
 extra332Duplicates.add(duplicate);console.log('Historical exact Alpha332 alias '+duplicate+' -> '+owner+' ('+hits+' files)');
}
let culled=0;
for(const r of rows){
 if(mapDuplicates.includes(r.file)||pawnDuplicates.includes(r.file)||historicalArtDuplicates.has(r.file)||extra332Duplicates.has(r.file)||r.file.startsWith(rollback+'/assets/concepts/')||[...used].some(prefix=>r.file.startsWith(prefix))){
  fs.unlinkSync(p.join(out,r.file));culled+=r.size;
 }
}
let bytes=0,files=0;
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=p.join(dir,e.name);if(e.isDirectory())scan(f);else{const st=fs.lstatSync(f);if(!st.isFile()||st.nlink!==1)throw Error('Nonregular or hardlinked file '+f);bytes+=st.size;files++;}}}
scan(out);
const required=['alpha/index.html','alpha/web-build.json','alpha/wildbound.webmanifest','latest/index.html','feedback/index.html','original/index.html','playtest/index.html',...roots.filter(s=>s.startsWith('releases/')).map(s=>s+'/index.html'),active+'/web-build.json',active+'/assets/desktop-icons/golden-spiral.png',active+'/src/web-feedback.mjs',active+'/src/web-storage.js',active+'/src/wildbound.css',active+'/src/boot.js',active+'/app.mjs'];
if(offline)required.push('offline-worker.js',active+'/offline-files.json',active+'/offline-shell.html',active+'/offline.webmanifest');
for(const r of required)if(!fs.existsSync(p.join(out,r)))throw Error('Missing required entry: '+r);
const crypto=require('node:crypto');
for(const r of rows.filter(r=>r.file.startsWith(active+'/'))){const data=fs.readFileSync(p.join(out,r.file));const h=crypto.createHash('sha1').update('blob '+data.length+'\0').update(data).digest('hex');if(h!==r.hash)throw Error('Active modified '+r.file);}
if(offline){
 const manifestPath=p.join(out,active,'offline-files.json'),manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 if(manifest.schema!==1||manifest.version!==cur||!Array.isArray(manifest.files))throw Error('Invalid offline manifest');
 const seen=new Set();let total=0;
 for(const f of manifest.files){
   if(typeof f.path!=='string'||f.path.startsWith('/')||f.path.split('/').some(t=>t==='..'||!t)||seen.has(f.path)||f.path.startsWith('assets/sfx/dragon2/'))throw Error('Invalid offline file '+f.path);
   seen.add(f.path);const file=p.join(out,active,f.path),data=fs.readFileSync(file);
   if(data.length!==f.bytes||crypto.createHash('sha256').update(data).digest('hex')!==f.sha256)throw Error('Offline file integrity mismatch '+f.path);
   total+=data.length;
 }
 if(total!==manifest.bytes)throw Error('Offline byte count mismatch');
 for(const alias of [['alpha/index.html','offline-shell.html'],['alpha/wildbound.webmanifest','offline.webmanifest'],['alpha/web-build.json','web-build.json']]){
   if(!fs.readFileSync(p.join(out,alias[0])).equals(fs.readFileSync(p.join(out,active,alias[1]))))throw Error('Offline/stable alias mismatch '+alias[0]);
 }
 const actual=rows.filter(r=>r.file.startsWith(active+'/')).map(r=>r.file.slice(active.length+1)).filter(r=>r!=='.nojekyll'&&r!=='offline-files.json');
 if(actual.length!==seen.size||actual.some(r=>!seen.has(r)))throw Error('Offline manifest does not include all active files');
}
const finalTar=out+'.check.tar';x('tar',['-cf',finalTar,'-C',out,'.'],{stdio:'inherit'});const tarBytes=fs.statSync(finalTar).size;fs.unlinkSync(finalTar);
console.log(JSON.stringify({ref,cur,bytes,files,tarBytes,culled,redirects:[...used],out},null,2));
if(bytes>970e6||tarBytes>995e6)throw Error('Pages budget exceeded');
