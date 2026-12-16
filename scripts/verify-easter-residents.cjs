const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const release=path.basename(path.resolve(source,'../../..'));
const output=path.join(root,'test-output','easter-residents',source===root?'source':release);
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-easter-residents-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1280,height:820,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',message=>{if(message.level==='error')errors.push(message.message);});
 const evaluate=code=>win.webContents.executeJavaScript(code);
 const timer=setTimeout(()=>app.exit(2),110000);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  await evaluate(`(${preview})()`);
  for(const [method,file] of [['proof','easter-eight-facings.png'],['orchard','ada-orchard.png'],
   ['chocolate','tobias-workshop.png'],['ranger','linnet-butterfly.png']]){
   await evaluate(`easterQa.${method}()`);
   await evaluate('easterQa.settle()');
   writeFileSync(path.join(output,file),(await win.webContents.capturePage()).toPNG());
  }
  const report={source,muted:win.webContents.isAudioMuted(),errors,checks:await evaluate('easterQa.checks')};
  if(errors.length)throw Error(errors.join('\n'));
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function preview(){
 await wildboundBoot.ready;
 const nativeFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>nativeFrame(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {holidayResidents}=await import('./src/holiday-world.mjs');
 const {EASTER_INTERACTIVE_PROPS}=await import('./src/easter-wilds-layout.mjs');
 const {easterPropState}=await import('./src/easter-wilds-interactions.mjs');
 const {isEasterResident,drawEasterResident,easterResidentLook}=await import('./src/easter-resident-art.mjs');
 const {easterButterflySubjects}=await import('./src/easter-butterflies.mjs');
 const {holidayWorldPoint,holidaySceneScale}=await import('./src/holiday-size.mjs');
 const {drawPlayer,playerModelFor}=await import('./src/player-motion.mjs');
 const {captureLayers,capturedLayers,releaseLayers}=await import('./src/render-order.mjs');
 const {facingIndex}=await import('./src/actor-projection.mjs');
 const {trainPrompt}=await import('./src/train-test.mjs');
 const {enableExpeditionLayers}=await import('./src/expedition-player-layers.mjs');
 const tools=wildboundPolishTest;
 const checks=[];
 const check=(condition,label)=>{if(!condition)throw Error(label);checks.push(label);};
 const g=new Game(()=>.42,{deferWorld:true});
 const player=g.addPlayer('keyboard','Spring visitor');
 g.phase='play';g.openingBoard=false;g.persist=()=>{};g.spriteLibrary=tools.assets.library;
 check(enterWildLands(g,{persistent:true}).ok,'Normal Wild Lands entry');
 const t=g.trainTest;
 t.terrainStream?.worker.terminate();delete t.terrainStream;
 Object.assign(t,{streamDisabled:true,preparing:false,noticeUntil:0});
 enableExpeditionLayers(g);
 player.wildLandsRoom='holiday-easter';
 player.holidaySceneScale=holidaySceneScale(player.wildLandsRoom);
 t.design.activeRoom='holiday-easter';
 g.sky.elapsed=95;
 tools.game=g;tools.show('play');
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve();}});
  observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
 });
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
 tools.renderer=renderer;
 const settle=()=>new Promise(resolve=>nativeFrame(()=>nativeFrame(()=>setTimeout(resolve,70))));
 const all=holidayResidents(g);
 check(all.some(actor=>actor.id==='easter-bunny'&&!isEasterResident(actor.id)),'The Easter Bunny retains its own original actor');
 const cast=all.filter(actor=>isEasterResident(actor.id));
 check(cast.length===3,'Ada, Tobias, and Linnet are placed in the native Easter room');
 let plate=null;
 function proof(){
  plate=document.createElement('canvas');
  plate.style.cssText='inset:0;width:100vw;height:100vh;position:fixed;z-index:8000;image-rendering:pixelated';
  plate.width=1280;plate.height=820;document.body.append(plate);
  const pen=plate.getContext('2d');
  pen.fillStyle='#293a33';pen.fillRect(0,0,1280,820);
  pen.fillStyle='#eadac0';pen.font='bold 29px Georgia';pen.fillText('Easter residents · native costume and held props',35,49);
  for(const [row,actor] of cast.entries()){
   const y=76+row*242;
   pen.font='bold 18px Georgia';pen.fillStyle='#eadac0';pen.fillText(actor.name,38,y+20);
   for(let d=0;d<8;d++){
    const x=36+d*152+69,angle=d*Math.PI/4;
    pen.fillStyle='#35483e';pen.fillRect(x-69,y+32,138,187);
    pen.save();pen.translate(x,162+y);pen.scale(1.42,1.42);
    drawEasterResident(pen,{...actor,x:0,y:0,easterTalking:true,faceX:-Math.sin(angle),faceY:Math.cos(angle)},1.2,renderer.animator);
    pen.restore();
   }
   const art=easterResidentLook(actor),scratch=document.createElement('canvas').getContext('2d');
   const playerMotion=playerModelFor(art);
   captureLayers(playerMotion);
   drawPlayer(scratch,art,1.2,playerMotion);
   const layer=capturedLayers(playerMotion,facingIndex(art.faceX,art.faceY));
   check(layer.some(item=>item.id==='Easter hand prop R'),actor.name+' grips its own attached item');
   if(actor.id==='easter-orchard-keeper')check(layer.some(item=>item.id==='Easter hand prop L'),'Ada carries the basket separately from the branch');
   if(actor.id==='easter-chocolatier')check(layer.some(item=>item.id==='Chocolate apron'),'Tobias has a separate apron layer');
   releaseLayers(playerMotion);
  }
 }
 function walkView(id,zoom=1.65){
  plate?.remove();
  const {x,y}=cast.find(actor=>actor.id===id);
  Object.assign(player,{x:x+18,y:y+20,faceX:-.45,faceY:-.89,room:null});
  renderer.cameraOverride={x,y:y-12,zoom};
  renderer.trainScene=null;renderer.draw(g,1/30);tools.heroUI.draw(g,renderer);
 }
 function ranger(){
  const bell=holidayWorldPoint('holiday-easter',EASTER_INTERACTIVE_PROPS.find(prop=>prop.id==='easter-butterfly-bell'));
  const rested=easterButterflySubjects(g,t.time)[0];
  walkView('easter-butterfly-ranger');
  Object.assign(player,{consumeInput:false,ui:null,swimming:false,x:bell.x-1,y:bell.y+12,faceX:0,faceY:-1});
  check(trainPrompt(g,player).toUpperCase().includes('RING THE BUTTERFLY BELL'),'Use prompt is at the physical butterfly bell');
  g.update(1/60,{keyboard:{}});
  g.update(1/60,{keyboard:{interact:true}});
  g.update(1/60,{keyboard:{}});
  check(easterPropState(g,bell.id).active,'The ordinary interaction rings the bell');
  t.time+=2.2;
  const orbit=easterButterflySubjects(g,t.time)[0];
  check(Math.hypot(orbit.x-rested.x,orbit.y-rested.y)>6,'The original butterfly leaves its perch and circles the bell');
  renderer.cameraOverride={x:bell.x-19,y:bell.y-8,zoom:1.79};
  renderer.trainScene=null;renderer.draw(g,1/30);tools.heroUI.draw(g,renderer);
  t.time+=8;
  const returned=easterButterflySubjects(g,t.time)[0];
  check(returned.x===rested.x&&returned.y===rested.y,'The butterfly settles on its original flower when the bell quiets');
 }
 window.easterQa={checks,settle,proof,ranger,orchard:()=>walkView('easter-orchard-keeper'),
  chocolate:()=>walkView('easter-chocolatier')};
}
