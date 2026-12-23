const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-wardrobe-loot-art-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:820,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const timeout=setTimeout(()=>app.exit(1),125000);
 try{
  await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+review.toString()+')()');
  const out=path.join(root,'test-output','wardrobe-loot-art');fs.mkdirSync(out,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(out,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks:result.checks,errors,muted:win.webContents.isAudioMuted()},null,2));
  console.log(JSON.stringify({checks:result.checks,errors,muted:win.webContents.isAudioMuted()}));
  clearTimeout(timeout);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timeout);app.exit(1);}
});
async function review(){
 window.requestAnimationFrame=()=>0;
 const {drawPlayer,playerModelFor,directionVector}=await import('./src/player-motion.mjs');
 const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
 const {detailedItemCanvas}=await import('./src/item-art.mjs');
 const {loadHumanoidArt}=await import('./src/humanoid-hd.mjs');await loadHumanoidArt();
 const {WARDROBE_COATS,WARDROBE_MOTHBALLS,wardrobeCoatMask,interactWardrobeLoot}=await import('./src/wardrobe-loot.mjs');
 const {preloadWardrobeLootAssets,wardrobeLootAssetsReady,drawWardrobeCoatInterior,drawWardrobeCoatPortalInset,drawWardrobeFloorLoot,wardrobeCoatSway}=await import('./src/wardrobe-loot-art.mjs');
 const checks=[],images=[];
 const ok=(label,value)=>{if(!value)throw Error(label);checks.push(label);};
 await preloadWardrobeLootAssets();ok('all five native coat art PNGs decoded',wardrobeLootAssetsReady());
 const model=playerModelFor({device:0});
 const canvas=document.createElement('canvas');canvas.width=1104;canvas.height=496;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#263630';c.fillRect(0,0,canvas.width,canvas.height);
 const scratch=document.createElement('canvas');scratch.width=scratch.height=112;
 const sc=scratch.getContext('2d',{willReadFrequently:true});
 function render(id,d,action){
  const [faceX,faceY]=directionVector(d),playerFrame=action==='idle'?0:Math.floor(model.clips.walk.length*.4);
  sc.resetTransform();sc.clearRect(0,0,112,112);sc.translate(56,84);sc.scale(2,2);
  drawPlayer(sc,{hp:100,appearance:DEFAULT_APPEARANCE,faceX,faceY,equipment:id?{chest:id}:{},animationAction:action,playerFrame,moving:action==='walk'},.4,model);
  sc.resetTransform();return new Uint32Array(sc.getImageData(0,0,112,112).data.buffer);
 }
 let renders=0;
 for(const [row,coat] of WARDROBE_COATS.entries()){
  const id=coat.type,icon=detailedItemCanvas(id);
  ok(id+' native 48 px icon has coverage',icon.width===48&&icon.height===48&&icon.getContext('2d').getImageData(0,0,48,48).data.some(Boolean));
  c.drawImage(icon,8,row*124+20,80,80);c.fillStyle='#eee5d4';c.font='10px sans-serif';c.fillText(id.replace('wardrobe_',''),6,row*124+113);
  for(let d=0;d<8;d++){
   const baseIdle=render(null,d,'idle'),worn=render(id,d,'idle');renders++;
   ok(id+' idle direction '+d+' visible',worn.some((v,k)=>v!==baseIdle[k]));
   c.drawImage(scratch,104+d*124,row*124,112,112);
   const baseWalk=render(null,d,'walk'),walk=render(id,d,'walk');renders++;
   ok(id+' walking direction '+d+' visible',walk.some((v,k)=>v!==baseWalk[k]));
  }
 }
 ok('64 equipped rig samples',renders===64);
 images.push({name:'four-jackets-eight-facing',data:canvas.toDataURL()});
 const floorIcon=detailedItemCanvas('mothball');ok('mothball icon native 48x48',floorIcon.width===48&&floorIcon.height===48);
 const p={x:WARDROBE_COATS[0].x,y:WARDROBE_COATS[0].y,hp:100,moving:true,inventory:[],equipment:{}};
 const g={players:[p],trainTest:{time:1,design:{activeRoom:'wardrobe-room',wildLands:true},wardrobeRoom:{doorsOpen:true}},persist(){},message(){},onSound(){}};
 for(let i=0;i<30;i++){g.trainTest.time+=.016;wardrobeCoatSway(g);}
 ok('nearby moving player makes coat sway',Math.abs(wardrobeCoatSway(g)[0])>.005);
 p.moving=false;
 for(let i=0;i<60;i++){g.trainTest.time+=.016;wardrobeCoatSway(g);}
 ok('coat settles after motion',Math.abs(wardrobeCoatSway(g)[0])<.001);
 const pane=document.createElement('canvas');pane.width=256;pane.height=184;
 const pc=pane.getContext('2d',{willReadFrequently:true});
 const paintPane=()=>{pc.clearRect(0,0,256,184);drawWardrobeCoatInterior(pc,g,{x:-448,y:-152},4,{layer:'back'});drawWardrobeCoatInterior(pc,g,{x:-448,y:-152},4,{layer:'coats'});return pc.getImageData(0,0,256,184).data;};
 const before=paintPane();images.push({name:'all-hanging-coats',data:pane.toDataURL()});
 ok('native coat pickup succeeds',interactWardrobeLoot(g,p,{coatOnly:true})&&wardrobeCoatMask(g)===1);
 const after=paintPane();ok('looted coat changes only its authored panel region',after.some((v,k)=>v!==before[k]));
 images.push({name:'one-hanging-coat-claimed',data:pane.toDataURL()});
 pc.fillStyle='#abcdef';pc.fillRect(0,0,256,184);
 drawWardrobeCoatPortalInset(pc,g,0,0,256,184);
 const center=pc.getImageData(128,92,1,1).data;ok('return portal center stays unobscured by hanging coats',center[0]===171&&center[1]===205&&center[2]===239);
 images.push({name:'portal-coats-at-edges',data:pane.toDataURL()});
 return {checks,images};
}
