const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const out=path.join(root,'test-output','pose-reuse',base===root?'':'packaged');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],
  {env,encoding:'utf8',windowsHide:true,timeout:180000});
 process.stdout.write(child.stdout||'');process.stderr.write(child.stderr||'');process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-poses-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false});win.webContents.setAudioMuted(true);
 const page=path.join(out,'probe.html');
 fs.writeFileSync(page,'<!doctype html><base href="'+require('node:url').pathToFileURL(base+path.sep).href+'">');
 await win.loadFile(page);
 const result=await win.webContents.executeJavaScript('('+probe.toString()+')()');
 fs.writeFileSync(path.join(out,'direct-poses.png'),Buffer.from(result.sheet.split(',')[1],'base64'));
 delete result.sheet;
 result.base=base;result.muted=win.webContents.isAudioMuted();
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));app.exit(result.muted?0:1);
}).catch(error=>{console.error(error);app.exit(1);});

async function probe(){
 const [{loadProjectRigs},{EVENTS},{ITEMS},{Animator},{loadHumanoidArt},{DEFAULT_APPEARANCE}]=await Promise.all([
  import('./src/project-rigs.mjs'),import('./src/core.mjs'),import('./src/items.mjs'),import('./src/animation.mjs'),
  import('./src/humanoid-hd.mjs'),import('./src/appearance.mjs')]);
 await loadProjectRigs(EVENTS,ITEMS);await loadHumanoidArt();
 const assert=(ok,message)=>{if(!ok)throw Error(message);};
 const game={phase:'play',players:[],enemies:[]},view={};
 const cached=new Animator({}),reference=new Animator({});
 for(const animator of [cached,reference]){animator.scenePass=true;animator.beginCrowd(game,view);}
 const canvas=document.createElement('canvas');canvas.width=canvas.height=192;
 const pen=canvas.getContext('2d',{willReadFrequently:true});
 let checks=0,painted=0;const samples=[];
 // Observe paint work on the actual pose surface, independently of the
 // retired outline counter. A hit only blits the existing pixels.
 const drawing=new Set(),proto=CanvasRenderingContext2D.prototype;
 for(const name of ['drawImage','fillRect','fill','stroke']){
  const original=proto[name];
  proto[name]=function(...args){drawing.add(this.canvas);return original.apply(this,args);};
 }
 globalThis.__wildboundOutlineStats={};
 function render(animator,actor){
  drawing.clear();
  pen.resetTransform();pen.clearRect(0,0,192,192);pen.translate(96-actor.x,140-actor.y);
  animator.drawActor(pen,actor,1,48);
  const surface=animator.scenePoses.get(actor.id)?.surface;
  assert(surface,'Actor did not enter the scene pose cache');
  return {pixels:pen.getImageData(0,0,192,192).data,painted:Number(drawing.has(surface))};
 }
 function compare(actor,label){
  const got=render(cached,actor);reference.scenePoses.clear();reference.localPose=null;
  const expected=render(reference,actor);
  assert(expected.painted===1&&expected.pixels.some((value,i)=>i%4===3&&value>127),'Missing reference pose');
  assert(got.pixels.every((value,i)=>value===expected.pixels[i]),'Cached pixels changed: '+label);
  painted+=got.painted;checks++;samples.push({label,painted:got.painted});return got.painted;
 }
 const actors=Array.from({length:4},(_,i)=>({id:i+1,kind:'player',sprite:'player',device:'test-'+i,hp:100,
  x:100+i*20,y:150,moving:true,step:4,faceX:0,faceY:1,
  equipment:{head:'greyhaven_starwatch_hat',chest:'album_merlin',hand1:'iron_sword'},
  appearance:{...DEFAULT_APPEARANCE},inventory:[],field:{}}));
 for(const actor of actors)assert(compare(actor,'first '+actor.id)===1,'First pass did not paint');
 for(const actor of actors)assert(compare({...actor,x:actor.x+30,y:actor.y+12,isPlayer:true,animationAction:undefined},'placed '+actor.id)===0,'Placement missed cache');
 for(const actor of actors)assert(compare({...actor,characterSurfaceLift:12},'surface lift '+actor.id)===0,'Surface lighting annotation missed cache');
 assert(compare({...actors[0],equipment:{...actors[0].equipment,head:'warlock_hood'}},'changed equipment')===1,'Equipment reused stale pixels');
 assert(compare({...actors[1],faceX:1,faceY:0},'changed facing')===1,'Facing reused stale pixels');
 cached.beginCrowd(game,view);actors[3].equipment.head='warlock_hood';
 assert(compare(actors[3],'paused next frame')===1,'Paused frame retained mutable equipment');
 for(let id=20;id<32;id++)compare({...actors[0],id},'bounded '+id);
 assert(cached.scenePoses.size===8&&cached.sceneSurfaces.length===8,'Pose cache exceeded eight surfaces');
 assert(new Set([...cached.scenePoses.values()].map(p=>p.index)).size===8,'Cache entries alias a surface');
 const {setOutlineWidth}=await import('./src/item-outline.mjs');
 const {playerModelFor}=await import('./src/player-motion.mjs');
 assert(playerModelFor(actors[0]).wowRebound?.tailored,'Expected authored fitted rig');
 const sheet=document.createElement('canvas');sheet.width=8*112;sheet.height=4*120;
 const art=sheet.getContext('2d');art.fillStyle='#708574';art.fillRect(0,0,sheet.width,sheet.height);
 const kits=[{},actors[0].equipment,{head:'warlock_hood',cape:'warlock_cape',hand1:'iron_sword',hand2:'iron_shield'},{hand1:'bow'}];
 for(const [row,equipment] of kits.entries())for(let d=0;d<8;d++){
  const actor={...actors[0],id:90+row,equipment,faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4),
   animationAction:['walk','run','idle','slash'][row],playerFrame:d*.7};
  setOutlineWidth([2,1.5,1,0][d%4]);
  reference.beginCrowd(game,view);
  const {pixels}=render(reference,actor);
  assert(pixels.some((value,i)=>i%4===3&&value>127),'Invisible direction '+d);
  art.drawImage(canvas,40,52,112,120,d*112,row*120,112,120);
 }
 const outlines=globalThis.__wildboundOutlineStats;
 assert(!outlines.legacy&&!outlines.layers,'Dynamic outline pass executed');
 return {checks,painted,cacheEntries:cached.scenePoses.size,surfaces:cached.sceneSurfaces.length,samples,
  directions:8,kits:kits.length,outlines,sheet:sheet.toDataURL()};
}
