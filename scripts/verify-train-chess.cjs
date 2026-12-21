const fs=require('node:fs'),path=require('node:path'),root=path.resolve(__dirname,'..');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const result=require('node:child_process').spawnSync(path.join(root,'node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');process.exit(result.status??1);}
const {app,BrowserWindow}=require('electron'),out=path.join(root,'test-output/train-chess',process.env.WILDBOUND_VERIFY_APP?'packaged':'source');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.commandLine.appendSwitch('mute-audio');const deadline=setTimeout(()=>app.exit(1),140000);
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1280,height:850,webPreferences:{backgroundThrottling:false}}),errors=[];w.webContents.setAudioMuted(true);w.webContents.session.webRequest.onErrorOccurred(d=>console.error('RESOURCE',d.url,d.error));w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
try{await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'));await w.webContents.executeJavaScript('wildboundBoot.ready');const result=await w.webContents.executeJavaScript(`(async()=>{

 const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterTrainTest,trainPrompt,trainInteraction}=await import('./src/train-test.mjs'),{defaultTrainDesign}=await import('./src/train-design.mjs'),{trainCars,trainWorld}=await import('./src/train-track.mjs');
 const checks=[],images={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m);},assets=new Assets();await assets.load();const g=new Game(()=>.5);g.addPlayer('keyboard','Chess player');g.addPlayer('pad:0','Visitor');g.start();g.onSound=()=>{};g.persist=()=>{};g.openingBoard=false;g.spriteLibrary=assets.library;const d=defaultTrainDesign();d.spawnDistance=7275;d.nativeForest=false;d.scenery=[];window.Worker=undefined;ok(enterTrainTest(g,d).ok,'train opens');const t=g.trainTest,p=g.players[0],cs=trainCars(t);
 const car=cs[4];
 p.trainRide={car:4,x:35,y:4};
 Object.assign(p,trainWorld(car,35,4));
 ok(!trainPrompt(g,p).includes('PLAY CHESS'),'no distant prompt');
 for(let i=0;i<6;i++)g.update(.025,{keyboard:{x:Math.sin(car.a),y:-Math.cos(car.a)}});
 const inventory=JSON.stringify(p.inventory);
 const {chessIndex}=await import('./src/wildbound-chess.mjs');
 p.field??={};
 p.field.wildboundChess={moves:[['d2','d4'],['e7','e5']].map(([a,b])=>({from:chessIndex(a),to:chessIndex(b)}))};
 for(let i=0;i<2;i++){
  ok(trainPrompt(g,p).includes('PLAY CHESS'),'nearby chess prompt');
  g.update(.025,{keyboard:{}});
  g.update(.025,{keyboard:{interact:true}});
  const dialog=document.querySelector('#wildbound-chess[open]');
  ok(dialog,'chess dialog visible');
  ok(dialog.querySelector('canvas'),'interact opens chess');
  const onSquare=s=>dialog.querySelector('.wb-chess-focus').textContent.startsWith(s);
  const action=name=>[...dialog.querySelectorAll('button')].find(b=>b.textContent===name).click();
  ok(onSquare('d4'),'reopened solo game remembers White, not Black');
  action('Undo');ok(onSquare('e2'),'undo restores initial focus');
  action('Redo');ok(onSquare('d4'),'redo restores White destination');
  dialog.querySelector('.wb-chess-close').click();
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  ok(!document.querySelector('#wildbound-chess'),'chess closes');
  ok(JSON.stringify(p.inventory)===inventory,'inventory unchanged');
 }
 const {localChessMatch}=await import('./src/wildbound-chess-local.mjs');
 const {chessTablePartner,useChessTable}=await import('./src/wildbound-chess-ui.mjs');
 const guest=g.players[1];
 const pad={index:0,connected:true,id:'Test controller',axes:[0,0],buttons:Array.from({length:18},()=>({pressed:false}))};
 Object.defineProperty(navigator,'getGamepads',{value:()=>[pad],configurable:true});
 guest.trainRide={car:4,x:12,y:-25};
 Object.assign(guest,trainWorld(car,12,-25));
 t.speed=30;t.engine=true;t.throttle=.45;
 const start=t.distance;
 const interact=device=>{g.update(.025,{});g.update(.025,{[device]:{interact:true}});};
 p.equipment.hand2={type:'alley_ashwood_wand'};
 guest.equipment.hand1=guest.equipment.hand2=null;
 guest.inventory.fill(null);
 guest.storage=[{type:'wand',qty:1}];
 interact('keyboard');
 const board=document.querySelector('#wildbound-chess[open]');
 ok(chessTablePartner(g,board,guest.device),'visitor can approach');
 ok(!useChessTable(g,guest,'maple-park'),'different table cannot join');
 const press=index=>{
  pad.buttons[index].pressed=true;
  board.stepWildboundChessController(pad,[],{confirm:0,back:1});
  pad.buttons[index].pressed=false;
  board.stepWildboundChessController(pad,[],{confirm:0,back:1});
 };
 interact(guest.device);
 ok(!board.querySelector('.wb-chess-invite').hidden,'visitor offered a match');
 press(1);
 ok(!localChessMatch(g)&&board.dataset.ownerDevice==='keyboard','decline keeps solo game');
 interact(guest.device);
 press(14);press(0);
 const match=localChessMatch(g);
 ok(match?.players.w===p.id&&match.players.b===guest.id,'visitor accepts Black');
 const wizard=[...board.querySelectorAll('button')].find(b=>b.textContent==='Wizard chess');
 ok(board.querySelector('.wb-teacher-options').hidden && board.querySelector('.wb-teacher').hidden,'local opponent has no solo teacher or rival speech');
 ok(wizard.hidden,'shared match requires both players to carry a wand');
 guest.inventory[0]={type:'starter_wand',qty:1};
 const key=key=>board.querySelector('canvas').dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
 key('ArrowLeft');key('ArrowRight');
 ok(wizard.getClientRects().length && board.querySelector('.wb-chess-settings').hidden,'train shows Wizard chess with both wands present');
 wizard.click();
 ok(!board.querySelector('.wb-chess-outfits').hidden,'White can enable wizard mode');
 key('Enter');key('ArrowUp');key('Enter');
 ok(board.dataset.ownerDevice===guest.device,'White move hands over to Black');
 guest.inventory[0]=null;
 g.update(.025,{});
 const {placeWildboundChessOverlay}=await import('./src/wildbound-chess-ui.mjs');
 placeWildboundChessOverlay(g,{dynamicShadows:false});
 ok(wizard.hidden && board.querySelector('.wb-chess-outfits').hidden,'Black cannot borrow White wand or storage');
 for(let i=0;i<5;i++)g.update(.025,{});
 ok(t.distance!==start&&p.trainRide&&guest.trainRide,'both riders travel during chess');
 await new Promise(resolve=>setTimeout(resolve,1200));
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 key('ArrowUp');key('Enter');
 ok(match.game.moves.length===1,'out of turn input ignored');
 ok(board.querySelector('.wb-chess-focus').textContent.startsWith('e7'),'Black starts on own pawn');
 guest.inventory[0]={type:'starter_wand',qty:1};
 press(0);press(12);press(0);
 ok(board.dataset.ownerDevice==='keyboard','Black move hands back to White '+board.querySelector('.wb-chess-focus').textContent);
 ok(board.querySelector('.wb-chess-focus').textContent.startsWith('e3'),'White cursor restored');
 ok(!wizard.hidden && !board.querySelector('.wb-chess-outfits').hidden,'White wizard settings restored');
 await new Promise(resolve=>setTimeout(resolve,1200));
 key('Enter');key('ArrowUp');key('Enter');
 ok(board.dataset.ownerDevice===guest.device && board.querySelector('.wb-chess-focus').textContent.startsWith('e6'),'Black cursor restored after White moves to e4');
 board.close();
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 const {parkChess,courtBlocked}=await import('./src/maple-court.mjs');
 const {drawCourt}=await import('./src/maple-court-art.mjs');
 const {courtSeatPose,courtTarget,tickCourtSeat}=await import('./src/maple-court-life.mjs');
 const {x,y}=parkChess;
 t.finalGame={neighborhood:true};
 guest.inventory[0]={type:'starter_wand',qty:1};
 for(const [i,player] of [guest,p].entries()){
  delete player.trainRide;
  Object.assign(player,{x:x+(i?30:-30),y:y+19});
  ok(!courtBlocked(player.x,player.y,7)&&courtTarget(g,player)?.seat?.chess,'free park approach');
  ok(trainInteraction(g,player),'park interaction');
  if(!i){
   const solo=document.querySelector('#wildbound-chess[open]');
   const toggle=[...solo.querySelectorAll('button')].find(b=>b.textContent==='Wizard chess');
   ok(toggle.getClientRects().length && solo.querySelector('.wb-chess-settings').hidden,'park shows Wizard chess for backpack wand with options closed');
   const previous=toggle.getAttribute('aria-pressed');
   for(const key of [4,14,0])for(const down of [true,false]){
    pad.buttons[key].pressed=down;
    solo.stepWildboundChessController(pad,[],{confirm:0,back:1});
   }
   ok(toggle.getAttribute('aria-pressed')!==previous,'park controller toggles Wizard chess');
  }
 }
 ok(guest.courtSeat&&p.courtSeat!==guest.courtSeat,'opposite chairs');
 const park=document.querySelector('#wildbound-chess[open]');
 ok(!park.querySelector('.wb-chess-invite').hidden,'park invitation');
 park.querySelector('.wb-chess-invite button').click();
 ok(localChessMatch(g)?.players.b===p.id&&park.dataset.ownerDevice===guest.device,'keyboard visitor accepts Black');
 const {Animator}=await import('./src/animation.mjs');
 const animator=new Animator(assets);
 const {PLAYER_RENDER_SIZE}=await import('./src/render-settings.mjs');
 const seated=[p,guest].map(player=>courtSeatPose(g,player,PLAYER_RENDER_SIZE));
 park.close();
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
 for(const player of [p,guest])tickCourtSeat(g,player,{x:1},false,false);
 ok(!p.courtSeat&&!guest.courtSeat,'can leave both chairs');
 const scene=document.createElement('canvas');scene.width=640;scene.height=400;
 const pen=scene.getContext('2d'),objects=[];
 pen.scale(2,2);pen.translate(160-x,100-y);
 drawCourt(pen,{left:x-160,right:x+160,top:y-100,bottom:y+100},objects,true,g);
 for(const item of objects.sort((a,b)=>a.depth-b.depth))item.courtPaint?.(pen);
 images.park=scene.toDataURL();
 objects.push(...seated.map(actor=>({depth:y-26,courtPaint:ctx=>animator.draw(ctx,actor,g.time,PLAYER_RENDER_SIZE)})));
 for(const item of objects.sort((a,b)=>a.depth-b.depth))item.courtPaint?.(pen);
 images.seated=scene.toDataURL();
 const {playerPose,playerMotion}=await import('./src/player-motion.mjs');
 const clip=playerMotion.clips.train_sit;
 for(const actor of seated){
  ok(actor.faceX===Math.sign(x-actor.x),'chair faces board');
  for(let frame=0;frame<=clip.length;frame+=.5){
   const pose=playerPose({...actor,playerFrame:frame},frame/clip.fps);
   for(const side of ['L','R']){
    const hip=pose['hip'+side],knee=pose['knee'+side],foot=pose['foot'+side];
    if(Math.abs(knee[2]-hip[2])>.1||Math.abs(foot[1]-knee[1])>.1||foot[2]>=knee[2])
     throw Error('Invalid seated leg at frame '+frame+' '+JSON.stringify({hip,knee,foot}));
   }
  }
 }
 delete t.finalGame;
 p.trainRide={car:4,x:35,y:-6};Object.assign(p,trainWorld(car,35,-6));
 guest.trainRide={car:4,x:12,y:-25};Object.assign(guest,trainWorld(car,12,-25));
 const canvas=document.createElement('canvas');
 canvas.style.cssText='width:1280px;height:850px';
 document.body.append(canvas);
 const renderer=new Renderer(canvas,assets);
 renderer.dynamicShadows=false;
 renderer.camera={x:p.x,y:p.y-20,zoom:3};
 t.roof[car.id]=0;
 renderer.draw(g,0);
 images.caboose=canvas.toDataURL();
 const crop=document.createElement('canvas');
 crop.width=500;crop.height=400;
 const ctx=crop.getContext('2d');
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(canvas,canvas.width/2-125,canvas.height/2-150,250,200,0,0,500,400);
 images.detail=crop.toDataURL();
 return {images,checks};
})()`);
for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));if(errors.length)throw Error(errors.join('\n'));const report={checks:result.checks,errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearTimeout(deadline);app.exit(0);
}catch(e){console.error(e.stack,errors);clearTimeout(deadline);app.exit(1);}});
