const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const output=path.join(root,'test-output','hogwarts-library',source===root?'source':'packaged');
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-hogwarts-library-')));
app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const timer=setTimeout(()=>app.exit(2),110000);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  let failure=null;try{await win.webContents.executeJavaScript('('+nativeReview+')()')}catch(e){failure=e}
  const {captures={},...report}=await win.webContents.executeJavaScript('window.librarySceneReview||{}');
  for(const [name,data] of Object.entries(captures))writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  const result={source,muted:win.webContents.isAudioMuted(),errors,...report,...(failure?{failure:failure.message}:{})};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2));
  if(failure)throw failure;if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify(result));app.exit(0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}finally{clearTimeout(timer);}
});
async function nativeReview(){
 await wildboundBoot.ready;
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>raf(resolve));
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
 const {hogwartsWorldPoint,hogwartsLocalPoint,hogwartsBlocked}=await import('./src/hogwarts-layout.mjs');
 const {hogwartsCastActors}=await import('./src/hogwarts-cast.mjs');
 const {libraryWorldActors,libraryShelves,nearbyLibraryTarget,libraryTargetAtWorld,openLibraryTarget}=await import('./src/hogwarts-library.mjs');
 const {trainInteraction,trainPrompt}=await import('./src/train-test.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 const {LIBRARY_CARD}=await import('./src/library-items.mjs');
 const tools=wildboundPolishTest,game=new Game(()=>.38,{deferWorld:true});
 const p=game.addPlayer('keyboard','Library Explorer');game.phase='play';game.openingBoard=false;game.persist=()=>{};
 game.enemies=[];game.spriteLibrary=tools.assets.library;
 const captures={},checks=[];window.librarySceneReview={captures,checks};
 const confirm=(ok,label)=>{if(!ok)throw Error(label);checks.push(label)};
 confirm(enterWildLands(game,{persistent:true}).ok,'Normal expedition started.');
 const t=game.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 game.sky.elapsed=80;tools.game=game;tools.show('play');
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{
  const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve()}});observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
 });
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);tools.renderer=renderer;
 const at=({x,y})=>Object.assign(p,hogwartsWorldPoint({x,y}),{room:null,swimming:false,jumpHeight:0,ui:null,consumeInput:false});
 const tick=()=>game.update(.05,{keyboard:{}});
 const shot=(name,x,y,zoom=1)=>{game.portalTransition=null;t.noticeUntil=0;renderer.cameraOverride={...hogwartsWorldPoint({x,y}),zoom};renderer.camera={...renderer.cameraOverride};renderer.trainScene=null;
  renderer.draw(game,.032,{sealCapture:true});tools.heroUI.draw(game,renderer);
  captures[name]=renderer.canvas.toDataURL().split(',')[1];
 };
 for(const room of ['hogwarts-tunnel','hogwarts-floor-1']){
  switchWildLandsLayer(game,room);
  const tunnel=room==='hogwarts-tunnel',keeper=tunnel?libraryWorldActors(game)[0]:hogwartsCastActors(game).find(a=>a.residentId==='madam_pince');
  const local=hogwartsLocalPoint(keeper),label=tunnel?'MARA QUILLWICK':'MADAM IRMA PINCE';
  at({x:local.x-10,y:local.y+13});tick();
  const prompt=trainPrompt(game,p);confirm(prompt.includes(label),'Train route provides '+label+' interaction prompt. Actual: '+prompt+' target '+JSON.stringify(nearbyLibraryTarget(game,p))+' player '+JSON.stringify({x:p.x,y:p.y,hp:p.hp,fate:p.fate,room:p.room,layer:p.wildLandsRoom,active:t.design.activeRoom,ui:p.ui,jump:p.jumpHeight,train:p.trainRide}));
  shot(tunnel?'01-hollow-archive':'03-hogwarts-library',local.x+(tunnel?-8:-25),local.y,tunnel?1.15:1.3);
  confirm(trainInteraction(game,p),'Interacted with '+label+' through normal route.');
  confirm(p.ui?.librarySite===(tunnel?'tunnel':'castle')&&p.ui.shop==='npc-dialogue',label+' opens native owner-specific dialogue.');
  confirm(p.inventory.some(i=>i?.type===LIBRARY_CARD),'Library card received.');
  confirm(npcDialogueView(game,p)?.npc?.name===keeper.name,'Dialogue uses actual native librarian identity.');
  shot(tunnel?'02-mara-portrait':'04-pince-portrait',local.x,local.y,1.1);
  p.ui=null;
  let chosen=null;
  for(const shelf of libraryShelves(room,t.design)){
   const click=hogwartsWorldPoint({x:shelf.x+shelf.width/2,y:shelf.y-12});
   for(let dy=8;dy<42&&!chosen;dy+=5)for(let dx=-15;dx<shelf.width+15&&!chosen;dx+=5){
    const xy={x:shelf.x+dx,y:shelf.y+dy},world=hogwartsWorldPoint(xy);
    if(hogwartsBlocked(room,world.x,world.y,7,t.time,t.design))continue;
    at(xy);
    if(libraryTargetAtWorld(game,p,click.x,click.y)?.id===shelf.id&&nearbyLibraryTarget(game,p)?.id===shelf.id)chosen={shelf,click,xy};
   }
   if(chosen)break;
  }
  confirm(chosen,'Found a visible native shelf with a valid approach.');
  at(chosen.xy);shot(tunnel?'05-before-tunnel-shelf':'06-before-castle-shelf',chosen.xy.x,chosen.xy.y,1.1);
  const canvas=renderer.canvas,{w,h}=renderer.viewport,rect=canvas.getBoundingClientRect(),camera=renderer.camera;
  const sx=w/2+(chosen.click.x-camera.x)*camera.zoom,sy=h/2+(chosen.click.y-camera.y)*camera.zoom;
  const event=new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+sx*rect.width/w,clientY:rect.top+sy*rect.height/h});
  canvas.dispatchEvent(event);
  confirm(p.ui?.librarySite&&event.defaultPrevented,'Real game canvas pointerdown opens its precise catalog group and consumes the click.');
  confirm(p.ui.libraryShelf===chosen.shelf.key,'Correct shelf key preserved.');
  confirm(npcDialogueView(game,p)?.choices?.some(c=>c.itemType),'Shelves show actual volume items.');
  shot(tunnel?'05-tunnel-shelf':'06-castle-shelf',chosen.xy.x,chosen.xy.y,1.1);
  p.ui=null;
 }
}
