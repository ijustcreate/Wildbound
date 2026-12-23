const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-skating-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','figure-skates-native-'+Date.now());fs.mkdirSync(output,{recursive:true});
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,measurements:result.measurements,output,images:Object.keys(result.images),errors}));
  clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeIceAt}=await import('./src/wild-native-biomes.mjs');
 const {waterAt}=await import('./src/environment.mjs');
 const {FIGURE_SKATES,iceTrackCount,drawIceSkateTracks}=await import('./src/ice-skating.mjs');
 const {playerAction,playerFrame,playerModelFor}=await import('./src/player-motion.mjs');
 const {overlookMazeFor}=await import('./src/overlook-maze.mjs');
 const {detailedItemCanvas}=await import('./src/item-art.mjs');
 const {fittedEquipment}=await import('./src/explorer-equipment.mjs');const {ITEMS}=await import('./src/items.mjs');
 const {FROSTMERE_FROZEN_LAKE}=await import('./src/frostmere-lake-layout.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Skating explorer');
 p.profileId='isolated-qa';g.start();g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);const r=new Renderer(c,assets);r.dynamicShadows=false;
 const draw=r.animator.draw.bind(r.animator),sample=document.createElement('canvas');sample.width=sample.height=128;
 const pen=sample.getContext('2d'),sheet=document.createElement('canvas');sheet.width=128*8;sheet.height=128*4;const out=sheet.getContext('2d');
 const checks=[],images={},measurements={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const ice={x:FROSTMERE_FROZEN_LAKE.x,y:FROSTMERE_FROZEN_LAKE.y};
 const place=(point)=>Object.assign(p,{...point,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,charge:0,animationAction:null});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input});}};
 const hash=()=>{const bytes=pen.getImageData(0,0,128,128).data;let h=2166136261;for(let i=0;i<bytes.length;i++){h^=bytes[i];h=Math.imul(h,16777619)}return h>>>0;};
 const capture=name=>{r.cameraOverride={x:p.x,y:p.y,zoom:1.8};r.trainScene=null;r.draw(g,.016);images[name]=c.toDataURL('image/png');};
 // Chest interaction is real normal input, then use actual chest UI item action.
 const maze=overlookMazeFor(g);place({x:maze.chest.x,y:maze.chest.y+10});tick(1,{interact:true});tick(1);
 ok(p.ui?.worldChest?.kind==='maze','actual Overlook interaction opens chest UI');
 const item=maze.state.loot.find(x=>x?.type===FIGURE_SKATES);ok(item?.qty===1&&maze.state.loot.some(i=>i?.type==='cursed_axe'),'both axe and skates in original maze chest');
 // Actual transfer through the game chest action: Loot All, then equip via inventory.
 const idx=maze.state.loot.findIndex(i=>i?.type===FIGURE_SKATES);p.ui.panel='chest';p.ui.index=idx;
 g.inventoryAction(p,'use');if(!p.inventory.some(i=>i?.type===FIGURE_SKATES))g.inventoryAction(p,'take');
 // The specific keyboard binding differs by interaction screen; test actual chest collect via panel action.
 ok(p.inventory.some(i=>i?.type===FIGURE_SKATES),'figure skates transferred through chest inventory');
 p.ui=null;
 place(ice);ok(nativeIceAt(t,p.x,p.y),'Frostmere native lake intact');p.equipment.feet=null;p.equipment.hand1=p.equipment.hand2=null;
 let x=p.x;tick(24,{x:1});measurements.bootDistance=p.x-x;let step=p.step,stop=p.x;tick(5);
 ok(p.x>stop+1&&p.step===step&&playerAction(p)==='idle'&&playerFrame(p,g.time)===0,'normal ice coast holds standing pose');
 capture('boots-coast');
 // Equip via actual pack's equipment action.
 g.openInventory(p,'items');p.ui.index=p.inventory.findIndex(i=>i?.type===FIGURE_SKATES);p.ui.panel='pack';g.inventoryAction(p,'equip');
 if(p.equipment.feet!==FIGURE_SKATES){p.ui.panel='pack';g.inventoryAction(p,'use');}
 ok(p.equipment.feet===FIGURE_SKATES,'actual inventory equips Figure Skates in feet slot');
 p.ui=null;place(ice);t.footprints=[];x=p.x;tick(24,{x:1});measurements.skateDistance=p.x-x;
 ok(measurements.skateDistance>measurements.bootDistance*1.28,'skates gliding faster');
 ok(playerAction(p)==='skate'&&playerModelFor(p).clips.skate,'equipped player plays authored skating clip');
 ok(fittedEquipment(p,playerModelFor(p),ITEMS).actor.equipment.feet===FIGURE_SKATES,'native tailored art preserves the custom skate item instead of generic boots');
 ok(iceTrackCount(g)>0,'actual motion recorded blade marks');ok(!t.footprints?.length,'skating does not stamp walking prints');capture('skating-on-lake');
 step=p.step;stop=p.x;tick(5);ok(p.x>stop+1&&p.step===step&&playerAction(p)==='idle','skate coast also settles to standing');
 capture('skate-coast');
 // Review native fitted gear and all 8 full-body facings across the stride cycle.
 const faces=[[0,1],[-.707,.707],[-1,0],[-.707,-.707],[0,-1],[.707,-.707],[1,0],[.707,.707]];
 for(let d=0;d<8;d++){
  const [faceX,faceY]=faces[d];const hashes=[];
  for(let i=0;i<4;i++){
   pen.clearRect(0,0,128,128);
   draw(pen,{...p,x:64,y:94,faceX,faceY,iceSkating:true,iceGlide:false,moving:true,poseTime:i/4,locomotionTransition:null},g.time,43);
   const skatingHash=hash();hashes.push(skatingHash);out.drawImage(sample,d*128,i*128);
   if(i===1||i===3){pen.clearRect(0,0,128,128);draw(pen,{...p,x:64,y:94,faceX,faceY,iceSkating:false,iceGlide:false,moving:true,poseTime:i/4,locomotionTransition:null},g.time,43);ok(hash()!==skatingHash,'direction '+d+' phase '+i+' skating pose differs visibly from running');}
  }
  ok(new Set(hashes).size>=3,'direction '+d+' skating stride has distinct rendered postures');
 }
 images['eight-angle-skating']=sheet.toDataURL('image/png');
 const zoomSheet=document.createElement('canvas');zoomSheet.width=128*8;zoomSheet.height=128*4;const zz=zoomSheet.getContext('2d');zz.imageSmoothingEnabled=false;zz.fillStyle='#81959e';zz.fillRect(0,0,zoomSheet.width,zoomSheet.height);
 for(let d=0;d<8;d++)for(let i=0;i<4;i++)zz.drawImage(sheet,d*128+44,i*128+55,40,44,d*128+4,i*128+2,120,124);images['eight-angle-detail']=zoomSheet.toDataURL('image/png');
 images['skate-icon']=detailedItemCanvas(FIGURE_SKATES).toDataURL('image/png');
 // Bound actual trace painting cost on the same full equipped lake game. This is
 // synchronous render-path work, not GPU presentation FPS.
 const traceCanvas=document.createElement('canvas');traceCanvas.width=960;traceCanvas.height=700;const trace=traceCanvas.getContext('2d');
 trace.translate(480-ice.x,350-ice.y);const costs=[];for(let i=0;i<90;i++){const a=performance.now();drawIceSkateTracks(trace,g,()=>true,(x,y)=>nativeIceAt(t,x,y));costs.push(performance.now()-a);}
 costs.sort((a,b)=>a-b);measurements.traceCpuMedian=costs[45];measurements.traceCpuP95=costs[85];
 let dry=null;for(let y=5480;y<5700&&!dry;y+=16)for(let x=9000;x<9500&&!dry;x+=32){
  if(Array.from({length:7},(_,i)=>i*16).every(dx=>!nativeIceAt(t,x+dx,y)&&waterAt(g,x+dx,y)==='grass'&&!g.blocked(x+dx,y,8)))dry={x,y};
 }
 ok(dry,'dry snow path beside lake');
 place(dry);p.equipment.feet=null;tick(16,{x:1});measurements.dryBootDistance=p.x-dry.x;
 place(dry);p.equipment.feet=FIGURE_SKATES;tick(16,{x:1});measurements.drySkateDistance=p.x-dry.x;
 ok(measurements.drySkateDistance>measurements.dryBootDistance*.52&&measurements.drySkateDistance<measurements.dryBootDistance*.67,'equipped skates slow dry-ground walking ~40%');
 capture('skates-off-ice');
 place(dry);p.equipment.feet=null;tick(16,{x:1});
 ok(Math.abs(p.x-dry.x-measurements.dryBootDistance)<1,'unequipping skates restores full walking speed');
 return {checks,measurements,images};
}


