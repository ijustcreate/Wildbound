const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const output=path.join(root,'test-output','library-visitors',source===root?'source':'packaged');
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-hogwarts-library-')));
app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const timer=setTimeout(()=>app.exit(2),160000);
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
 const {hogwartsWorldPoint,hogwartsLocalPoint}=await import('./src/hogwarts-coordinates.mjs');
 const {libraryVisitorActors,libraryVisitorRecommendation,nearbyLibraryVisitor,updateLibraryVisitors}=await import('./src/library-visitors.mjs');
 const {trainInteraction,trainPrompt}=await import('./src/train-test.mjs');
 const {npcDialogueView,npcDialogueAction}=await import('./src/npc-quests.mjs');
 const {libraryPage}=await import('./src/library-loans.mjs');
 const tools=wildboundPolishTest,game=new Game(()=>.38,{deferWorld:true});
 const p=game.addPlayer('keyboard','Reader QA');game.phase='play';game.openingBoard=false;game.persist=()=>{};game.onSound=()=>{};
 game.enemies=[];game.spriteLibrary=tools.assets.library;
 const captures={},checks=[];window.librarySceneReview={captures,checks};
 const confirm=(ok,label)=>{if(!ok)throw Error(label);checks.push(label)};
 confirm(enterWildLands(game,{persistent:true}).ok,'Normal expedition started.');
 const t=game.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 game.sky.elapsed=80;tools.game=game;tools.show('play');
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve()}});observer.observe(loading,{attributes:true,attributeFilter:['hidden']});});
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);tools.renderer=renderer;
 const at=({x,y})=>Object.assign(p,hogwartsWorldPoint({x,y}),{room:null,swimming:false,jumpHeight:0,ui:null,consumeInput:false});
 const shot=(name,x,y)=>{game.portalTransition=null;t.noticeUntil=0;renderer.cameraOverride={...hogwartsWorldPoint({x,y}),zoom:1.25};renderer.camera={...renderer.cameraOverride};renderer.trainScene=null;renderer.draw(game,.032,{sealCapture:true});tools.heroUI.draw(game,renderer);captures[name]=renderer.canvas.toDataURL().split(',')[1];};
 for(const room of ['hogwarts-tunnel','hogwarts-floor-1']){
  switchWildLandsLayer(game,room);const tunnel=room==='hogwarts-tunnel';
  at(tunnel?{x:2115,y:303}:{x:1492,y:530});
  game.update(.05,{keyboard:{}});
  confirm(!libraryVisitorActors(game).length,room+' has no permanent visitor.');
  t.time+=31;game.update(.05,{keyboard:{}});
  const visitor=libraryVisitorActors(game)[0];confirm(visitor,room+' native tick spawned recognizable visitor.');
  const local=hogwartsLocalPoint(visitor);at(local);
  confirm(nearbyLibraryVisitor(game,p),room+' visitor target available.');
  // Stand slightly apart for a clean native rendering.
  const possibilities=[{x:local.x+20,y:local.y+12},{x:local.x-20,y:local.y+12},{x:local.x,y:local.y+20}];
  for(const candidate of possibilities){at(candidate);if(trainPrompt(game,p).includes(visitor.name.toUpperCase()))break;}
  confirm(trainPrompt(game,p).includes(visitor.name.toUpperCase()),room+' normal controller interaction prompt.');
  shot(room+'-visitor',local.x,local.y+10);
  confirm(trainInteraction(game,p)&&p.ui?.libraryVisitor===visitor.residentId,room+' actual dialogue route.');
  confirm(npcDialogueView(game,p)?.npc?.name===visitor.name,room+' dialogue portrait uses native visitor identity.');
  const b=libraryVisitorRecommendation(p,visitor.residentId);
  npcDialogueAction(game,p,'use');confirm(npcDialogueView(game,p)?.text.includes(b.title),room+' recommends actual unread title.');
  shot(room+'-recommendation',local.x,local.y+10);
  libraryPage(p,b.id,0);
  confirm(libraryVisitorRecommendation(p,visitor.residentId).id!==b.id,room+' per-character started title excluded.');
  npcDialogueAction(game,p,'close');confirm(p.ui===null,room+' returns movement after reply.');
 }
}
