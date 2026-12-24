const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const out=path.join(root,'test-output','living-library',source===root?'source':'packaged');
mkdirSync(out,{recursive:true});app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-library-life-')));
app.commandLine.appendSwitch('mute-audio');app.commandLine.appendSwitch('disable-gpu');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1240,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(2),130000);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  let failure=null;try{await win.webContents.executeJavaScript('('+review+')()')}catch(e){failure=e}
  const {captures={},...report}=await win.webContents.executeJavaScript('window.livingLibraryReview||{}');
  for(const [name,data] of Object.entries(captures))writeFileSync(path.join(out,name+'.png'),Buffer.from(data,'base64'));
  const result={source,muted:win.webContents.isAudioMuted(),errors,...report,...(failure?{failure:failure.message}:{})};
  writeFileSync(path.join(out,'report.json'),JSON.stringify(result,null,2));if(failure)throw failure;if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(result));app.exit(0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}finally{clearTimeout(timer)}
});
async function review(){
 await wildboundBoot.ready;
 const raf=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(r=>raf(r));
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{switchWildLandsLayer}=await import('./src/wild-lands-world.mjs');
 const {hogwartsWorldPoint,hogwartsLocalPoint,hogwartsBlocked}=await import('./src/hogwarts-layout.mjs');
 const {hogwartsCastActors,tickHogwartsCast}=await import('./src/hogwarts-cast.mjs');
 const {libraryWorldActors,tickTunnelLibrary,libraryTargetAtWorld}=await import('./src/hogwarts-library.mjs');
 const {activeLibrarySeat,libraryFurniture,libraryLibrarianReading,libraryFeaturedBook,tickLibrarySeat}=await import('./src/hogwarts-library-life.mjs');
 const {trainInteraction,trainPrompt}=await import('./src/train-test.mjs');
 const {npcDialogueView}=await import('./src/npc-quests.mjs');
 const tools=wildboundPolishTest,game=new Game(()=>.38,{deferWorld:true});const p=game.addPlayer('keyboard','Reader');
 game.phase='play';game.openingBoard=false;game.persist=()=>{};game.enemies=[];game.spriteLibrary=tools.assets.library;
 const captures={},checks=[],titles=[];window.livingLibraryReview={captures,checks,titles};
 const confirm=(ok,label)=>{if(!ok)throw Error(label);checks.push(label)};
 confirm(enterWildLands(game,{persistent:true}).ok,'Normal expedition started.');
 const t=game.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
 game.sky.elapsed=80;tools.game=game;tools.show('play');
 const loading=document.querySelector('#creature-motion-loading');
 if(loading&&!loading.hidden)await new Promise(resolve=>{const ob=new MutationObserver(()=>{if(loading.hidden){ob.disconnect();resolve()}});ob.observe(loading,{attributes:true,attributeFilter:['hidden']})});
 const renderer=new Renderer(document.querySelector('#game-canvas'),tools.assets);tools.renderer=renderer;
 const at=(xy)=>Object.assign(p,hogwartsWorldPoint(xy),{room:null,swimming:false,jumpHeight:0,jumpVelocity:0,ui:null,consumeInput:false});
 const shot=(name,xy,zoom=1.2)=>{game.portalTransition=null;t.noticeUntil=0;renderer.cameraOverride={...hogwartsWorldPoint(xy),zoom};renderer.camera={...renderer.cameraOverride};renderer.trainScene=null;
  renderer.draw(game,.032,{sealCapture:true});tools.heroUI.draw(game,renderer);captures[name]=renderer.canvas.toDataURL().split(',')[1];
 };
 const click=(world)=>{const canvas=renderer.canvas,{w,h}=renderer.viewport,rect=canvas.getBoundingClientRect(),camera=renderer.camera;
  const x=w/2+(world.x-camera.x)*camera.zoom,y=h/2+(world.y-camera.y)*camera.zoom;
  const e=new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerType:'mouse',button:0,buttons:1,clientX:rect.left+x*rect.width/w,clientY:rect.top+y*rect.height/h});canvas.dispatchEvent(e);return e.defaultPrevented;};
 for(const [room,site] of [['hogwarts-tunnel','tunnel'],['hogwarts-floor-1','castle']]){
  switchWildLandsLayer(game,room);at(site==='tunnel'?{x:2060,y:449}:{x:1498,y:510});
  const resident=()=>site==='tunnel'?libraryWorldActors(game).find(a=>a.residentId==='quillwick'):hogwartsCastActors(game).find(a=>a.residentId==='madam_pince');
  let carrying=false,sitting=false,moved=0,prev=resident();
  confirm(!!prev,site+' has actual native librarian.');
  for(let i=0;i<500;i++){
   t.time+=.1;game.time+=.1;
   if(site==='tunnel')tickTunnelLibrary(game,.1);else tickHogwartsCast(game,.1);
   const a=resident();
   if(!a)throw Error(site+' librarian disappeared');
   moved+=Math.hypot(a.x-prev.x,a.y-prev.y);prev=a;
   if(!carrying&&a.moving&&a.carryingItem){carrying=true;confirm(libraryLibrarianReading(game,site)?.itemId===a.carryingItem,site+' walking carries exact current title.');shot(site+'-01-carrying',hogwartsLocalPoint(a),1.3)}
   if(a.librarySeatId){sitting=true;const book=libraryLibrarianReading(game,site);titles.push({site,book:book?.title});confirm(!!book,site+' seated reading title exists.');shot(site+'-02-librarian-reading',hogwartsLocalPoint(a),1.35);break;}
  }
  confirm(carrying&&sitting&&moved>80,site+' completes walk, carry, and seat activity in game renderer.');
  const held=resident().librarySeatId,chair=libraryFurniture(room).find(f=>f.kind==='chair'&&f.id!==held);
  at(chair.anchor);const prompt=trainPrompt(game,p);confirm(/SIT AND READ/i.test(prompt),site+' actual chair prompt. Found: '+prompt);
  confirm(trainInteraction(game,p)&&activeLibrarySeat(game,p)?.id===chair.id,site+' actual interact takes reading chair.');
  shot(site+'-03-player-seat',chair,1.35);
  confirm(tickLibrarySeat(game,p,{x:1},false,false)===false&&!activeLibrarySeat(game,p),site+' directional input releases chair.');
  const table=libraryFurniture(room).find(f=>f.kind==='featured'),book=libraryFeaturedBook(game,site);
  at(table.anchor);shot(site+'-04-featured',table,1.4);
  const world=hogwartsWorldPoint({x:table.x,y:table.y-13});
  confirm(libraryTargetAtWorld(game,p,world.x,world.y)?.kind==='featured',site+' table book hitbox matches the artwork.');
  confirm(click(world)&&p.ui?.librarySelected===book.id,site+' native mouse opens exact featured title.');
  confirm(npcDialogueView(game,p)?.choices?.some(c=>c.action.includes('borrow')),site+' featured book opens normal checkout dialogue.');
  p.ui=null;
 }
}
