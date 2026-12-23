const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const release=path.basename(path.resolve(source,'../../..'));
const output=path.join(root,'test-output','pinto-horse',source===root?'source':release);
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-pinto-horse-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1380,height:850,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',message=>{if(message.level==='error')errors.push(message.message);});
 const timer=setTimeout(()=>app.exit(2),100000);
 const evaluate=code=>win.webContents.executeJavaScript(code);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  await evaluate(`(${sample})()`);
  const snap=async(stage,file)=>{
   await evaluate(`pintoQa.${stage}()`);
   await evaluate('pintoQa.settle()');
   writeFileSync(path.join(output,file),(await win.webContents.capturePage()).toPNG());
  };
  await snap('proof','eight-facing-proof.png');
  await snap('gaits','ground-gaits.png');
  await snap('rearStride','rear-diagonal-strides.png');
  await snap('stable','stable-pinto.png');
  await snap('flight','mounted-flight.png');
  const report={source,muted:win.webContents.isAudioMuted(),errors,checks:await evaluate('pintoQa.checks')};
  if(errors.length)throw Error(errors.join('\n'));
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function sample(){
 await wildboundBoot.ready;
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>raf(resolve));
 const tools=wildboundPolishTest;
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {drawGreyhavenHorse,drawGreyhavenStable}=await import('./src/greyhaven-stable-art.mjs');
 const {drawPackHorse}=await import('./src/traveling-merchant.mjs');
 const {RIG_SUBJECTS}=await import('./src/rig-subjects.mjs');
 const {captureLayers,capturedLayers,releaseLayers}=await import('./src/render-order.mjs');
 const {defaultPintoHorseMotion,pintoHorsePose,validatePintoHorseMotion}=await import('./src/pinto-horse-rig.mjs');
 const game=new Game(()=>.42,{deferWorld:true});
 game.phase='play';game.openingBoard=false;game.persist=()=>{};game.sky.elapsed=108;
 game.spriteLibrary=tools.assets.library;
 const rider=game.addPlayer('keyboard','Pinto review');
 const checks=[];
 const check=(ok,label)=>{if(!ok)throw Error(label);checks.push(label);};
 const rig=RIG_SUBJECTS.pinto_horse,model=defaultPintoHorseMotion();
 check(rig.data&&validatePintoHorseMotion(model),'Pinto is registered in the existing Rig Studio');
 for(const key of Object.keys(model.clips)){
  const samples=[0,3.5,model.clips[key].length-1].map(playerFrame=>pintoHorsePose({animationAction:key,playerFrame},0,model));
  check(samples.every(pose=>Object.values(pose).every(point=>point.every(Number.isFinite))),`${key} has finite native joint positions`);
 }
 check(enterWildLands(game,{persistent:true}).ok,'Normal Wild Lands entry');
 game.trainTest.terrainStream?.worker.terminate();delete game.trainTest.terrainStream;
 Object.assign(game.trainTest,{streamDisabled:true,preparing:false,noticeUntil:0});
 tools.game=game;tools.show('play');
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve();}});
  observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
 });
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);
 tools.renderer=renderer;
 const settle=()=>new Promise(resolve=>raf(()=>raf(()=>setTimeout(resolve,90))));
 const dim=()=>{
  const canvas=document.createElement('canvas');
  canvas.style.cssText='inset:0;width:100vw;height:100vh;position:fixed;z-index:8000;image-rendering:pixelated';
  canvas.width=1380;canvas.height=850;document.body.append(canvas);
  return canvas;
 };
 const facings=['S','SW','W','NW','N','NE','E','SE'];
 let board=null;
 function proof(){
  board=dim();
  const c=board.getContext('2d');
  c.fillStyle='#263536';c.fillRect(0,0,1380,850);
  c.fillStyle='#e8d2a2';c.font='bold 28px Georgia';c.fillText('Wildbound pinto and astral mount',54,65);
  c.font='16px sans-serif';c.fillText('Stable pinto · idle',54,109);c.fillText('Astral mount · flight',54,472);
  for(let d=0;d<8;d++){
   const angle=d*Math.PI/4,faceX=-Math.sin(angle),faceY=Math.cos(angle);
   const base={faceX,faceY,tacked:true};
   c.fillStyle='#364046';c.fillRect(44+d*165,126,150,247);c.fillRect(44+d*165,486,150,300);
   c.fillStyle='#e8d2a2';c.font='14px monospace';c.textAlign='center';c.fillText(facings[d],118+d*165,357);c.fillText(facings[d],118+d*165,764);
   c.save();c.translate(118+d*165,286);c.scale(2.5,2.5);drawGreyhavenHorse(c,base,.28,'pinto');c.restore();
   c.save();c.translate(118+d*165,701);c.scale(1.48,1.48);
   drawGreyhavenHorse(c,{...base,coat:'astral',winged:true,flightBlend:1,moving:true,flightHeight:20,
    animationAction:'fly',playerFrame:4+d%3*3},.7,'pinto',rider,renderer.animator);
   c.restore();
  }
  const scratch=document.createElement('canvas').getContext('2d');
  captureLayers(model);
  rig.draw(scratch,{faceX:1,faceY:0},0,model);
  check(!capturedLayers(model,6).some(layer=>layer.id.startsWith('Wing')),'The ordinary stable silhouette has no wing layers');
  rig.draw(scratch,{faceX:1,faceY:0,animationAction:'fly'},.8,model);
  const flying=capturedLayers(model,6);
  check(flying.filter(layer=>layer.id.startsWith('Wing')).length===2&&flying.some(layer=>layer.id==='Coat'),
   'Rig Studio captures both articulated wings separately from the coat');
  releaseLayers(model);
 }
 function stable(){
  board?.remove();
  Object.assign(rider,{x:17927,y:2263,faceX:1,faceY:-.15,jumpHeight:0});
  renderer.cameraOverride={x:17967,y:2215,zoom:1.57};
  renderer.trainScene=null;renderer.draw(game,1/30);tools.heroUI.draw(game,renderer);
 }
 function gaits(){
  board?.remove();
  board=dim();
  const c=board.getContext('2d');
  c.fillStyle='#263536';c.fillRect(0,0,1380,850);
  c.fillStyle='#e8d2a2';c.font='bold 28px Georgia';c.fillText('Wildbound horses · grounded gait poses',52,53);
  const rows=[['walk','pony','Bracken · walk'],['trot','pack','Marlow’s pack horse · trot'],
   ['run','grey','Kay’s grey · run'],['gallop','pinto','Stable pinto · gallop']];
  for(const [row,[action,coat,label]] of rows.entries()){
   const top=75+row*184;
   c.textAlign='left';c.fillStyle='#e8d2a2';c.font='16px Georgia';c.fillText(label,52,top+13);
   for(let d=0;d<8;d++){
    const center=120+d*165,angle=d*Math.PI/4;
    c.fillStyle='#364046';c.fillRect(center-73,top+23,147,147);
    c.save();c.translate(center,top+129);c.scale(1.86,1.86);
    const marker={faceX:-Math.sin(angle),faceY:Math.cos(angle),animationAction:action,
     playerFrame:d*2+.5,moving:true,x:0,y:0};
    if(coat==='pack')drawPackHorse(c,marker,.7);
    else drawGreyhavenHorse(c,marker,.7,coat,coat==='grey'||coat==='pinto'?rider:null,renderer.animator);
    c.restore();
    c.fillStyle='#aeb4a2';c.font='12px monospace';c.textAlign='center';c.fillText(facings[d],center,top+157);
   }
  }
 }
 function flight(){
  renderer.cameraOverride={x:17980,y:2188,zoom:1.32};
  renderer.trainScene=null;renderer.draw(game,1/30);
  const canvas=dim(),c=canvas.getContext('2d');
  c.fillStyle='#263536';c.fillRect(0,0,1380,850);
  c.fillStyle='#e8d2a2';c.font='bold 28px Georgia';c.fillText('Mounted flight · first wingbeat',58,64);
  c.save();c.translate(677,638);c.scale(5,5);
  drawGreyhavenHorse(c,{x:0,y:0,faceX:-.7,faceY:.71,coat:'astral',winged:true,flightHeight:59,flightBlend:1,
   animationAction:'fly',playerFrame:3},.4,'pinto',rider,renderer.animator);
  c.restore();
 }
 // The reported Copper issue occurs at the northwest/rear diagonal.
 // Inspect repeated frames there and the opposite rear diagonal, mounted
 // and unmounted, rather than approving one lucky stride.
 function rearStride(){
  board?.remove();board=dim();const c=board.getContext('2d');
  c.fillStyle='#263536';c.fillRect(0,0,1380,850);
  c.fillStyle='#e8d2a2';c.font='bold 28px Georgia';c.fillText('Copper: full rear-diagonal stride sampling',50,53);
  for(const [row,[direction,action,ridden]] of [[3,'walk',true],[3,'gallop',true],[5,'walk',false],[5,'gallop',false]].entries()){
   const angle=direction*Math.PI/4,top=75+row*184;
   c.fillStyle='#e8d2a2';c.font='16px Georgia';c.textAlign='left';
   c.fillText(facings[direction]+' / '+action+' / '+(ridden?'mounted':'unmounted'),52,top+13);
   for(let col=0;col<8;col++){
    const center=120+col*165;
    c.fillStyle='#364046';c.fillRect(center-73,top+23,147,147);
    c.save();c.translate(center,top+130);c.scale(2,2);
    drawGreyhavenHorse(c,{faceX:-Math.sin(angle),faceY:Math.cos(angle),moving:true,animationAction:action,
      playerFrame:col*model.clips[action].length/8,x:0,y:0},.7,'pinto',ridden?rider:null,renderer.animator);
    c.restore();
   }
  }
 }
 window.pintoQa={checks,settle,proof,gaits,stable,flight,rearStride};
}
