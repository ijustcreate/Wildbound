const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const base=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const baseline=process.argv.includes('--baseline');
if(!process.versions.electron){
 const env={...process.env};
 delete env.ELECTRON_RUN_AS_NODE;
 const electron=path.join(root,'node_modules','electron','dist',process.platform==='win32'?'electron.exe':'electron');
 const child=require('node:child_process').spawnSync(electron,[__filename,...process.argv.slice(2),'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:320000,windowsHide:true});
 if(child.stdout)process.stdout.write(child.stdout);
 if(child.stderr)process.stderr.write(child.stderr);
 if(child.error)console.error(child.error);
 process.exit(child.status??1);
}

const {app,BrowserWindow,ipcMain}=require('electron');
const output=path.join(root,'test-output',process.argv.includes('--final')?'final-expedition':'wilds-board',baseline?'baseline':base===root?'source':'packaged');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-homestead-board-')));
app.commandLine.appendSwitch('mute-audio');
const deadline=setTimeout(()=>{console.error('Homestead board verification timed out.');app.exit(1);},300000);

app.whenReady().then(async()=>{
 const preload=path.join(app.getPath('userData'),'verify-studio-preload.cjs');
 fs.writeFileSync(preload,"const {contextBridge,ipcRenderer}=require('electron');contextBridge.exposeInMainWorld('verifiedStudioTools',{carveStudioViews:spec=>ipcRenderer.invoke('studio-carve-views',spec)});");
 ipcMain.handle('studio-carve-views',(_e,input)=>require(path.join(base,'studio-pixel-tools.cjs')).carveStudioViews(input));
 const win=new BrowserWindow({show:false,width:1130,height:780,webPreferences:{backgroundThrottling:false,preload}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 win.webContents.on('console-message',async event=>{
  const match=/^wilds-board-capture (travel|card|card-forming|card-returning|portal|studio)$/.exec(event.message);
  if(!match)return;
  try{const shot=await win.webContents.capturePage();fs.writeFileSync(path.join(output,match[1]+'.png'),shot.toPNG());}
  finally{await win.webContents.executeJavaScript('window.boardCaptureComplete?.()');}
 });
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript(`(${verify})(${baseline},${process.argv.includes("--board-only")},${process.argv.includes("--final")||process.argv.includes("--stampede")},${process.argv.includes("--stampede")},${process.argv.includes("--court")})`);
  const report={base,baseline,checks:result.checks,measurements:result.measurements,errors,muted:win.webContents.isAudioMuted()};
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,`${name}.png`),Buffer.from(data.split(',')[1],'base64'));
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  app.exit(errors.length||!report.muted?1:0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(deadline);}
});

async function verify(baseline,boardOnly,finalMode,stampede,courtOnly){
 await wildboundBoot.ready;
 const checks=[],images={},measurements={};
 const expect=(value,statement)=>{if(!value)throw Error(statement);checks.push(statement);};
 const tools=wildboundPolishTest;
 const {assets}=tools;
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {boardPoint}=await import('./src/board.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const {wildLandsSurfaceAt}=await import('./src/wild-lands-world.mjs');
 const {trainPrompt}=await import('./src/train-test.mjs');
 window.Worker=undefined;

 // Keep the real app frame, input mapper, renderer and board DOM, while driving
 // their timestamps explicitly so an unfocused test window does not throttle them.
 const raf=window.requestAnimationFrame.bind(window);
 let appFrame,now;
 window.requestAnimationFrame=callback=>{if(callback.name==='frame')appFrame=callback;return 0;};
 await new Promise(resolve=>raf(time=>{now=time;resolve();}));
 if(!appFrame)throw Error('Could not capture the native app frame.');

 const g=new Game(()=>.5,{deferWorld:true});
 const first=g.addPlayer('keyboard','Keyboard explorer'),second=g.addPlayer('pad:0','Xbox explorer');
 g.spriteLibrary=assets.library;
 tools.game=g;tools.show('play');
 while(!document.getElementById('creature-motion-loading').hidden)await new Promise(resolve=>raf(resolve));
 now=performance.now();
 g.persist=g.onSound=()=>{};
 if(tools.paused)tools.resume();
 tools.renderer=new Renderer(document.getElementById('game-canvas'),assets);
 tools.renderer.setDynamicShadows(false);
 expect(enterWildLands(g,{persistent:true,homeStart:true,finalGame:finalMode}).ok,'The native Wild Lands Homestead expedition opens');
 const t=g.trainTest;
 t.preparing=false;
 const table=wildHomesteadBoardTable(t.design);
 Object.assign(first,{x:table.x+32,y:table.y+56});
 Object.assign(second,{x:table.x+56,y:table.y+56,controllerFamily:'xbox'});

 const activeButtons=new Set(),pad={index:0,id:'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 045e Product: 028e)',mapping:'standard',connected:true,axes:[0,0,0,0]};
 Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{...pad,timestamp:now,buttons:Array.from({length:17},(_,i)=>({pressed:activeButtons.has(i),touched:activeButtons.has(i),value:activeButtons.has(i)?1:0}))}]});
 const panel=document.getElementById('board-panel'),close=document.getElementById('close-board');
 const caption=document.getElementById('board-caption');
 const cue=document.getElementById('turn-caption');
 const visible=()=>!panel.classList.contains('hidden');
 const openButton=()=>!close.disabled&&getComputedStyle(close).display!=='none';
 const frame=()=>{now+=42;appFrame(now);};
 const key=(code,pressed)=>document.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{code,key:code==='Enter'?'Enter':code.slice(-1).toLowerCase(),bubbles:true,cancelable:true}));
 const pressKey=code=>{key(code,true);frame();key(code,false);frame();};
 const pressPad=index=>{activeButtons.add(index);frame();activeButtons.delete(index);frame();};
 const tick=(frames=1)=>{for(let i=0;i<frames;i++)g.update(.05,{});};
 const until=(ready,max=120)=>{for(let i=0;!ready()&&i<max;i++)tick();if(!ready())throw Error('The board did not settle within the simulated interval.');frame();};
 const dice=(...faces)=>{const samples=faces.map(face=>(face-.5)/6);g.random=()=>samples.shift()??.49;};
 const saveImage=name=>{images[name]=document.getElementById('board-closeup').toDataURL();};
 const capture=name=>finalMode?Promise.resolve():new Promise(resolve=>{window.boardCaptureComplete=resolve;raf(()=>raf(()=>setTimeout(()=>console.log('wilds-board-capture '+name),150)));});
 const drawsPawnAt=(space,open)=>{
  const expected=boardPoint(space),ctx=document.getElementById('board-closeup').getContext('2d');
  const fillText=ctx.fillText;
  let painted=false;
  ctx.fillText=function(text,x,y,...args){
   if(text==='1'&&Math.abs(x-expected.x)<.001&&Math.abs(y-expected.y-4)<.001)painted=true;
   return fillText.call(this,text,x,y,...args);
  };
  try{open();}finally{ctx.fillText=fillText;}
  return painted;
 };

 if(courtOnly){
  const {X,Y,onCourt,court}=await import('./src/maple-court.mjs');
  const {paintCourtMap}=await import('./src/maple-court-art.mjs');
  expect(onCourt(t),'Maple Court opens before the first roll');
  const canvas=document.createElement('canvas');canvas.width=735;canvas.height=Math.round(735*(court.bottom-court.top)/(court.right-court.left));
  paintCourtMap(canvas.getContext('2d'),g,0,0,canvas.width,canvas.height);
  images['maple-court']=canvas.toDataURL();
  const mapVisible=(x,y)=>canvas.getContext('2d').getImageData(
   (x-court.left)*canvas.width/(court.right-court.left),(y-court.top)*canvas.height/(court.bottom-court.top),1,1).data[3]>0;
  const floor=g.house.floors[0];
  expect(mapVisible(floor.x+60,floor.y+60)&&!Object.keys(t.finalGame.courtCells||{}).length,'Only home starts revealed');
  expect(!mapVisible(X(68),Y(46))&&!mapVisible(X(156),Y(297)),'Neighbor and bridge start hidden');
  const pos=[first,second].map(({x,y})=>({x,y}));
  for(const [name,x,y] of [['neighbor',68,46],['woods',84,184],['lot',97,258],['drive',195,129],['street',141,64],['park',100,117],['swings',59,106],['poles',88,54],['bridge',156,297]]){
   for(const [i,p] of [first,second].entries())Object.assign(p,{x:X(x)+i*28,y:Y(y)});
   tick(3);frame();frame();
   expect(Math.abs(first.y-Y(y))<40&&!first.swimming,name+' stays on neighborhood ground');
   images['court-'+name]=document.getElementById('game-canvas').toDataURL();
   if(name==='neighbor'){
    const {snapshotWildLands,restoreWildLands}=await import('./src/wild-lands-session.mjs');
    const restored=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(t))));
    const pen=canvas.getContext('2d');pen.clearRect(0,0,canvas.width,canvas.height);
    paintCourtMap(pen,{house:g.house,players:[],trainTest:restored},0,0,canvas.width,canvas.height);
    images['maple-court-explored']=canvas.toDataURL();
    expect(mapVisible(X(68),Y(46))&&!mapVisible(X(156),Y(297)),'Restored neighborhood shows visited ground only');
    expect(!Object.keys(restored.finalGame.cells).length,'Court leaves Wild Lands undiscovered');
    const elapsed=g.sky.elapsed;g.sky.elapsed=340;frame();frame();
    images['court-night']=document.getElementById('game-canvas').toDataURL();
    g.sky.elapsed=elapsed;
   }
  }
  const {homes,courtBlocked}=await import('./src/maple-court.mjs');
  for(const [x,y,w,h] of homes){
   expect(courtBlocked(X(x),Y(y+h/2)-4,8)&&!courtBlocked(X(x),Y(y+h/2)+20,8),'Clear approach at '+x+','+y);
  }
  Object.assign(first,pos[0]);pressKey('KeyE');
  expect(!t.boardInvitation&&!t.homesteadBoard?.roll&&t.finalGame.neighborhood,'An outdoor companion prevents the start');
  Object.assign(second,pos[1]);frame();
  pressKey('KeyE');pressKey('KeyJ');
  expect(!t.boardInvitation&&t.finalGame.neighborhood,'A player can decline and remain on Maple Court');
 }
 frame();
 expect(trainPrompt(g,first).includes('PLAY WILDBOUND'),'The physical Homestead table offers its native interaction');
 g.eventDuration=1;
 dice(1,2);
 pressKey('KeyE');
 if(finalMode){
  expect(t.boardInvitation&&!t.homesteadBoard?.roll,'The first interaction opens the rules');
  images['read-the-rules']=document.getElementById('game-canvas').toDataURL();
  pressKey('KeyE');
  expect(t.boardInvitation?.ready.size===1&&t.finalGame.neighborhood,'One player cannot start alone');
  dice(1,2);pressPad(3);
 }
 const board=t.homesteadBoard;
 expect(board?.roll?.total===3&&visible(),'The physical table rolls and opens the real board panel');
 if(finalMode){
  until(()=>board.roll?.resolved);
  expect(board.event.cardId==='piano-lion'&&!t.finalGame.opened,'First roll brings the piano lion while the ward holds');
 }
 until(()=>!board.roll);
 if(courtOnly){
  expect(!t.finalGame.neighborhood,'The first roll transitions to the house encounter');
  const solo=new Game(()=>.5,{deferWorld:true}),player=solo.addPlayer('keyboard','Solo');
  solo.spriteLibrary=assets.library;solo.persist=solo.onSound=()=>{};
  tools.game=solo;
  expect(enterWildLands(solo,{persistent:true,homeStart:true,finalGame:true}).ok,'Solo opens Maple Court');
  solo.trainTest.preparing=false;
  const soloTable=wildHomesteadBoardTable(solo.trainTest.design);
  Object.assign(player,{x:soloTable.x+32,y:soloTable.y+56});
  frame();pressKey('KeyE');
  expect(solo.trainTest.boardInvitation?.players.length===1,'Solo sees the rules before rolling');
  pressKey('KeyE');
  expect(!solo.trainTest.finalGame.neighborhood&&solo.trainTest.homesteadBoard?.roll,'Solo confirms and rolls');
  return {checks,images,measurements};
 }
 expect(!visible(),'The introductory result closes after its normal reveal');
 if(finalMode){
  const lion=g.enemies.find(e=>e.kind==='lion'&&e.pianoPerch);
  const piano=g.house.furniture.find(f=>f.kind==='piano');
  expect(lion&&piano&&lion.x>=piano.x&&lion.x<piano.x+piano.w,'The lion appears on the piano lid');
  frame();images['piano-lion']=tools.renderer.canvas.toDataURL();
  const {interactHouseLiving}=await import('./src/house-living.mjs');
  const position={x:first.x,y:first.y};first.x=piano.x-12;first.y=piano.y+piano.h/2;
  let cue;g.onSound=name=>{cue=name;};expect(interactHouseLiving(g,first)&&cue==='pianoArpeggio','Playing the piano emits its arpeggio cue');g.onSound=()=>{};
  const bytes=await (await fetch('./assets/sfx/piano-arpeggio.wav')).arrayBuffer();
  const offline=new OfflineAudioContext(1,44100,22050),clip=await offline.decodeAudioData(bytes);
  expect(clip.duration>1&&clip.duration<2&&clip.getChannelData(0).some(v=>Math.abs(v)>.15),'The packaged piano cue decodes to a short non-silent waveform');
  Object.assign(first,position);tick(36);
  expect(!lion.pianoPerch&&lion.x<piano.x,'The lion comes down into the room');
  lion.hp=0;
 }
 tick(28);

 const pawn=board.pawns.find(p=>p.id===first.id);
 Object.assign(pawn,{progress:26,boardProgress:26});
 Object.assign(board,{locked:true,turnOrder:[first.id,second.id],turn:0,rollCooldown:0,repeatTurnPlayerId:null});
 if(stampede){
  const {wildBoardCards}=await import('./src/wild-board-cards.mjs');
  const {homesteadWard}=await import('./src/final-expedition.mjs');
  const {sectionBlocked}=await import('./src/structure-destruction.mjs');
  const piano=g.house.furniture.find(f=>f.kind==='piano'),lane=piano.y+piano.h/2;
  board.cardHistory=wildBoardCards.filter(c=>c.id!=='wild-14').map(c=>c.id);
  dice(1,2);pressKey('KeyE');
  until(()=>!board.roll);
  const herd=g.enemies.filter(e=>e.stampeding);
  expect(herd.length===20&&herd.every(e=>e.x>homesteadWard.right&&!e.aggro),'Twenty peaceful runners enter behind the piano from beyond the mist');
  expect(!board.quests.some(q=>q.card.hazard==='stampede'),'No escort objectives');
  tick(58);frame();images.stampede=tools.renderer.canvas.toDataURL();
  expect(piano.destroyed&&herd.every(e=>!e.aggro),'The herd breaks the piano without targeting nearby players');
  tick(420);frame();images.aftermath=tools.renderer.canvas.toDataURL();
  const walls=g.house.walls.filter(w=>w.kind==='wall'&&w.y<=lane&&w.y+w.h>=lane&&w.x>homesteadWard.left&&w.x<homesteadWard.right);
  expect(walls.some(w=>w.x<table.x)&&walls.some(w=>w.x>table.x)&&walls.every(w=>!sectionBlocked(w,w.x+w.w/2,lane,8)),'Passable breaches on both sides of the house');
  expect(herd.every(e=>e.x<homesteadWard.left&&!g.enemies.includes(e)),'All twenty leave through the opposite mist');
  return {checks,measurements,images};
 }
 g.eventDuration=20;
 dice(4,5);
 pressKey('KeyE');
 expect(board.roll?.total===9&&!board.roll.resolved&&close.disabled,'The 4+5 roll starts at trail 26 without allowing a premature Close');
 tick(36);frame();
 expect(baseline||!caption.textContent,'Pawn movement has no space counter');
 until(()=>board.roll?.resolved);
 expect(visible()&&pawn.progress===35&&(baseline||!caption.textContent&&getComputedStyle(caption).display==='none'),'Pawn lands on 35 without a roll footer');
 saveImage('trail-35');
 if(!baseline&&!finalMode){
  const placard=document.querySelector('#wild-board-reveal');
  expect(!placard.hidden&&placard.querySelector('strong').textContent===board.event.tip,'Card lettering is displayed at native UI resolution');
  tick(15);frame();await capture('card-forming');
  expect(Number(placard.style.opacity)>0&&Number(placard.style.opacity)<1,'Objective fades in');
  tick(30);frame();await capture('card');
  expect(placard.style.opacity==='1','Hovering letters resolve to fully readable type');
  board.roll.elapsed=board.roll.landingAt+g.eventDuration-.55;
  frame();await capture('card-returning');
  expect(Number(placard.style.opacity)>0&&Number(placard.style.opacity)<1,'Objective fades out');
 }
 const {drawBoardObjective}=await import('./src/homestead-board-art.mjs');
 const deck=(await import('./src/wild-board-cards.mjs')).wildBoardCards;
 const sheet=document.createElement('canvas');sheet.width=448;sheet.height=Math.ceil(deck.length/7)*56+4;
 const pen=sheet.getContext('2d');pen.fillStyle='#526d47';pen.fillRect(0,0,sheet.width,sheet.height);
 deck.forEach((card,i)=>{
  const x=32+i%7*64,y=46+Math.floor(i/7)*56;
  drawBoardObjective(pen,{card:{...card,mechanic:null,hazard:null},index:0,time:0,steps:[{x,y,label:card.prop||'?'}]},0);
 });
 images.objectives=sheet.toDataURL();
 const enlarged=document.createElement('canvas');enlarged.width=sheet.width*2;enlarged.height=sheet.height*2;
 const zoom=enlarged.getContext('2d');zoom.imageSmoothingEnabled=false;
 zoom.drawImage(sheet,0,0,enlarged.width,enlarged.height);images['objectives-2x']=enlarged.toDataURL();
 const settledAt=board.roll.elapsed;

 if(baseline){
  expect(close.disabled&&!openButton(),'The previous desktop hides and disables Close over the settled result');
  pressKey('Enter');
  pressKey('KeyF');
  tick(80);frame();
  expect(visible()&&board.roll?.resolved&&board.roll.elapsed>settledAt+3.8,'The previous result persists with no dismiss route even as simulation time continues');
  measurements.secondsVisible=board.roll.elapsed;
  return {checks,measurements,images};
 }

 expect(openButton(),'The settled result enables and displays Close');
 for(let i=0;i<4;i++)frame();
 expect(cue.textContent==='Enter to continue','The keyboard reveal shows its native continue cue');
 close.click();frame();
 expect(!visible()&&!board.roll&&pawn.progress===35,'Close dismisses the reveal and commits the landed pawn only once');
 measurements.secondsBeforeClose=settledAt;

 expect(drawsPawnAt(35,()=>pressKey('KeyB'))&&visible()&&openButton(),'Keyboard B reopens the Homestead board with its pawn at trail 35');
 expect(caption.textContent==='Interact at the Homestead table to roll.','Board inspection points back to the physical table');
 saveImage('keyboard-reopen');
 const boardCanvas=document.getElementById('board-closeup');
 const wellPixels=()=>boardCanvas.getContext('2d').getImageData(Math.floor(boardCanvas.width*.48),Math.floor(boardCanvas.height*.47),16,16).data;
 const resting=wellPixels();
 for(let i=0;i<6;i++)frame();
 expect(wellPixels().every((channel,i)=>channel===resting[i]),'The idle inspection well stays still across frames');
 pressKey('KeyB');
 expect(!visible(),'Keyboard B closes the inspection panel again');
 expect(drawsPawnAt(35,()=>pressPad(14))&&visible()&&openButton(),'Xbox D-pad Left opens the same Homestead inspection board');
 pressPad(14);
 expect(!visible(),'Xbox D-pad Left closes the inspection panel');

 tick(28);
 expect(trainPrompt(g,second).includes('ROLL DICE'),'The second explorer can roll from the adjacent side of the table');
 dice(1,2);
 pressPad(3);
 expect(board.roll?.playerId===second.id&&board.roll.total===3&&visible(),'Xbox Y rolls for the second explorer after the first dismisses');
 until(()=>board.roll?.resolved);
 const other=board.pawns.find(p=>p.id===second.id);
 expect(other.progress===3&&openButton(),'The Xbox explorer’s pawn lands independently');
 for(let i=0;i<4;i++)frame();
 expect(cue.textContent==='A to continue','The Xbox reveal shows its native continue cue');
 pressPad(0);
 expect(!board.roll&&!visible(),'Xbox A dismisses the second explorer’s settled result');

 tick(28);
 dice(1,2);
 pressKey('KeyE');
 expect(board.roll?.playerId===first.id&&board.roll.startProgress===35,'Keyboard E can roll again from the retained trail space');
 until(()=>board.roll?.resolved);
 pressKey('Enter');
 expect(!board.roll&&!visible()&&pawn.progress===38,'Enter dismisses the next settled result without changing its progress');

 tick(28);
 g.eventDuration=1;
 const firstPosition={x:first.x,y:first.y},secondPosition={x:second.x,y:second.y};
 dice(2,3);
 pressPad(3);
 expect(board.roll?.total===5&&board.roll.playerId===second.id,'Xbox Y can start a subsequent five-point portal roll');
 until(()=>board.portal&&t.time>=board.portal.startsAt-.75);
 frame();
 const reveal=document.querySelector('#wild-board-reveal');
 expect(!cue.textContent&&close.disabled,'Automatic travel has no continue prompt');
 expect(reveal.querySelector('em').textContent==='Teleporting to'&&reveal.querySelector('strong').textContent===board.portal.name,'Travel names the actual portal destination');
 await capture('travel');
 until(()=>board.portal&&t.time>=board.portal.startsAt);
 const strip=document.createElement('canvas'),scene=document.getElementById('game-canvas');
 strip.width=1000;strip.height=210;
 for(let i=0;i<5;i++){
  if(i)tick(i===4?4:3);
  frame();
  strip.getContext('2d').drawImage(scene,scene.width/2-130,scene.height/2-245,200,210,i*200,0,200,210);
  if(i===2){images['suction-world']=scene.toDataURL();await capture('portal');}
 }
 images['board-pull']=strip.toDataURL();
 if(boardOnly)return {checks,measurements,images};
 expect(!visible()&&other.progress===8,'The five-point reveal settles before opening the portal');
 until(()=>!board.roll&&!board.portal);
 expect(Math.hypot(second.x-secondPosition.x,second.y-secondPosition.y)>200&&wildLandsSurfaceAt(t.design,second.x,second.y)==='grass','The portal takes the roller to dry ground and finishes on its own');
 expect(first.x===firstPosition.x&&first.y===firstPosition.y,'The other explorer stays at the Homestead table');
 if(finalMode){
  expect(t.finalGame.opened,'The first completed portal crossing releases the ward');
  const {TWILIGHT_MAP_BOUNDS:area}=await import('./src/wildbound-twilight-edge.mjs');
  const map=tools.renderer.minimapTravelTargets.find(m=>m.world.width===area.right-area.left);
  expect(map&&map.world.top===area.top,'The expedition minimap retains whole-world coordinates after travel');
  const {drawHouseMist}=await import('./src/final-expedition.mjs');
  const canvas=document.createElement('canvas');canvas.width=200;canvas.height=160;
  const pen=canvas.getContext('2d'),left=8200+512-100,top=7050-80;
  function mist(time){
   pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,200,160);
   pen.translate(-left,-top);
   drawHouseMist(pen,{time,finalGame:{opened:false},design:t.design},{left,top,right:left+200,bottom:top+160});
   return pen.getImageData(0,0,200,160).data;
  }
  const before=mist(0),after=mist(2);
  expect(before[3]===0&&before[199*4+3]===255&&after.some((v,i)=>v!==before[i]),'Fog stays clear inside, opaque outside, and changes along the pixel edge');
  const {nearestTrainTrack}=await import('./src/train-track.mjs');
  const {upgradeHouseFeatures,defaultHouse}=await import('./src/house-design.mjs');
  const villa=defaultHouse(),mail=villa.furniture.find(f=>f.kind==='mailbox');
  Object.assign(mail,{x:880,y:1536});upgradeHouseFeatures(villa);
  const x=8200-800+mail.x+mail.w/2,y=7050-800+mail.y+mail.h/2;
  expect(wildLandsSurfaceAt(t.design,x,y)==='grass'&&[t.route,...t.otherRoutes].every(r=>nearestTrainTrack(r,x,y).distance>t.design.gauge/2+20),'Trackside Villa mailbox lands on grass clear of both railway services');
  const {meadowAllowed}=await import('./src/pixel-meadow.mjs');
  const covered=[];
  for(let dy=-240;dy<=240;dy+=24)for(let dx=-240;dx<=240;dx+=24)
   if(Math.hypot(dx,dy)<260&&meadowAllowed(g,6500+dx,3650+dy))covered.push([dx,dy]);
  expect(covered.length>20,'Fern Glade supports meadow cover inside its former bare circle');
  const {wildHomesteadDivingBoard}=await import('./src/wild-homestead-pool-board.mjs');
  const spring=wildHomesteadDivingBoard(t.design),pool=spring.pool;
  const splashes=()=>g.effects.filter(f=>f.particle==='jump-splash'&&f.seed===first.id);
  Object.assign(first,{x:pool.x+pool.w*.7,y:pool.y+pool.h*.7,swimming:false,jumpHeight:8,jumpVelocity:-95,groundHeight:0,landTime:0});
  until(()=>splashes().some(f=>f.scale===.73),20);
  const {launchHomesteadDive}=await import('./src/wild-homestead-pool-motion.mjs');
  Object.assign(first,{x:spring.tipX,y:spring.y,jumpVelocity:150,jumpHeight:2,swimming:false});
  launchHomesteadDive(g,first,spring,1,0);
  Object.assign(first,{x:pool.x+pool.w*.72,y:pool.y+pool.h*.65,jumpHeight:4,jumpVelocity:-100});
  until(()=>splashes().some(f=>Math.abs(f.scale-1.81*.9)<.001),20);
  expect(true,'Pool water receives a small ordinary landing splash and a ten-percent smaller board splash');
  const {drawWildBuildingSubject,wildBuildingSubjects}=await import('./src/wild-landmark-buildings.mjs');
  const subject=wildBuildingSubjects(t.design).filter(s=>s.wallHouse&&s.wildBuildingAsset.kind==='wall')
   .sort((a,b)=>b.wildBuildingAsset.w-a.wildBuildingAsset.w)[0];
  const wall=subject?.wildBuildingAsset;
  expect(!!subject?.wallHouse,'The visible interior face travels with its depth-sorted wall');
  const scene=document.createElement('canvas');scene.width=120;scene.height=80;
  const sc=scene.getContext('2d');sc.translate(0,45);sc.translate(-wall.x,-wall.y);
  const fixtures=['plant','lamp'].map((kind,i)=>({kind,x:wall.x+15+i*28,y:wall.y-13,w:22,h:22}));
  const samples=()=>sc.getImageData(0,45,70,Math.min(12,wall.h)).data;
  drawWildBuildingSubject(sc,g,subject);const face=samples();
  for(const f of fixtures)drawWildBuildingSubject(sc,g,{wildBuildingAsset:f});
  expect(fixtures.every(f=>f.y+f.h<subject.depth)&&samples().some((v,i)=>v!==face[i]),'Behind-wall plant and lamp overlap visible stone before occlusion');
  drawWildBuildingSubject(sc,g,subject);
  expect(samples().every((v,i)=>v===face[i]),'The foreground wall covers both fixtures across the overlap');
  return {checks,measurements,images};
 }
 const {Designer}=await import('./src/designer.mjs');
 const {EVENTS}=await import('./src/core.mjs');
 const {ITEMS}=await import('./src/items.mjs');
 const {wildBoardCards,drawWildBoardCard}=await import('./src/wild-board-cards.mjs');
 const studio=new Designer(assets,EVENTS,ITEMS,()=>{});
 studio.tab='Wilds board';studio.open();
 const panelFor=()=>studio.dialog.querySelector('.studio-authoring');
 const switchTab=name=>[...studio.dialog.querySelectorAll('nav button')].find(b=>b.textContent===name).click();
 expect(panelFor().querySelector('[aria-label="Event card"]').options.length===wildBoardCards.length,'Studio presents every active card in the deck');
 panelFor().querySelector('[data-add]').click();
 const title=panelFor().querySelector('[data-fields] textarea');
 title.value='Studio arrival test';title.dispatchEvent(new Event('input'));
 panelFor().querySelector('[data-save]').click();
 const history=wildBoardCards.filter(c=>c.name!=='Studio arrival test').map(c=>c.id);
 expect(drawWildBoardCard(g,{cardHistory:history},false)?.name==='Studio arrival test','A duplicated and renamed Studio card is playable from the same deck');
 window.desktop=window.verifiedStudioTools;switchTab('Pixel props');
 const waitFor=async(check)=>{for(let i=0;i<500;i++){if(check())return;await new Promise(r=>setTimeout(r,20));}throw Error('Studio preview timed out');};
 await waitFor(()=>panelFor().querySelector('[data-stack-status]').textContent.includes('16 layers'));
 await capture('studio');
 const preview=panelFor().querySelector('[data-turn]');images['studio-crate-turntable']=preview.toDataURL();
 expect(preview.getContext('2d').getImageData(0,0,180,140).data.some(v=>v),'The four registered example views carve a visible turntable');
 const propPanel=panelFor(),viewSelect=propPanel.querySelector('select');viewSelect.value='front';viewSelect.dispatchEvent(new Event('change'));
 const pxl=propPanel.querySelector('[data-edit] details');
 pxl.querySelector('[data-load]').click();await waitFor(()=>pxl.querySelector('textarea').value.includes('crate_front'));
 pxl.querySelector('[data-apply]').click();
 expect(pxl.querySelector('[role=status]').textContent.includes('19 × 16'),'The actual claude-pxl core paints the front elevation directly into the four-view project');
 const carve=[...propPanel.querySelectorAll('button')].find(b=>b.textContent==='Carve with sprite-stacking');carve.click();
 await waitFor(()=>propPanel.querySelector('[data-stack-status]').textContent.includes('Upstream carve'));
 expect(!carve.disabled,'The desktop IPC bridge passes the pxl-edited views to the actual upstream slicer and displays its stack');
 panelFor().querySelector('section [data-project]').parentElement.querySelector('[data-apply]').click();
 expect(!!JSON.parse(localStorage.getItem('wildbound-prop-stacks')).crypt_crate,'The Studio stack applies to the in-game crypt crate');
 switchTab('Style bible');
 await Promise.all([...panelFor().querySelectorAll('img')].map(img=>img.decode()));
 expect(panelFor().querySelectorAll('figure').length===6,'Style bible opens six labeled categories with readable reference images');
 studio.dialog.close();
 return {checks,measurements,images};
}
