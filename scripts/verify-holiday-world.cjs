const {app,BrowserWindow}=require('electron');
const {mkdirSync,mkdtempSync,writeFileSync}=require('node:fs');
const {tmpdir}=require('node:os');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const source=path.resolve(process.env.WILDBOUND_VERIFY_APP||root);
const output=path.resolve(process.env.WILDBOUND_VERIFY_OUTPUT||path.join(root,'test-output','holiday-world'));
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-holiday-qa-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1050,height:730,useContentSize:true,
  webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const timer=setTimeout(()=>app.exit(2),95000);
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  let finished=false;
  const resultPromise=win.webContents.executeJavaScript(`(${playtest})().catch(error=>({failure:error.stack}))`)
   .then(result=>{finished=true;return result;},error=>{finished=true;return {failure:error.stack};});
  for(const [name,size] of [['07b-chess-popup'],['07c-chess-rivals'],['07d-chess-compact',[826,532]],['07e-chess-threats']]){
   while(!finished&&await win.webContents.executeJavaScript('window.holidayChessQa?.name')!==name){
    await new Promise(resolve=>setTimeout(resolve,40));
   }
   if(finished)break;
   if(size)win.setContentSize(...size);
   for(let attempt=0;attempt<3;attempt++){
    await win.webContents.executeJavaScript('window.holidayChessQa.paint()');
    try{
     const capture=await win.webContents.capturePage();
     writeFileSync(path.join(output,`${name}.png`),capture.toPNG());
     break;
    }catch(error){
     if(attempt===2)throw error;
     await new Promise(resolve=>setTimeout(resolve,150));
    }
   }
   if(size)win.setContentSize(1050,730);
   await win.webContents.executeJavaScript('window.holidayChessQa.release()');
  }
  const result=await resultPromise;
  if(result.failure)throw Error(result.failure);
  for(const [name,data]of Object.entries(result.captures))writeFileSync(path.join(output,`${name}.png`),Buffer.from(data,'base64'));
  const report={source,checks:result.checks,muted:win.webContents.isAudioMuted(),errors};
  writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  if(errors.length)throw Error(errors.join('\n'));
  console.log(JSON.stringify(report));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});

async function playtest(){
 await wildboundBoot.ready;
 const nextFrame=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>nextFrame(resolve));
 window.requestAnimationFrame=nextFrame;
 const {Game}=await import('./src/core.mjs');
 const {Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs');
 const {EASTER_EGGS,HOLIDAY_DOORS,HOLIDAY_EXIT,HOLIDAY_HUB,holidayDoorArrival,holidayWorldBlocked}=await import('./src/holiday-layout.mjs');
 const {holidayResidents}=await import('./src/holiday-world.mjs');
 const {holidaySceneScale,holidayWorldPoint}=await import('./src/holiday-size.mjs');
 const {EASTER_CROSSINGS,EASTER_DETAIL_PROPS,EASTER_INTERACTIVE_PROPS,EASTER_MAIN_PROPS,EASTER_NPC_ANCHORS,easterCreekY}=await import('./src/easter-wilds-layout.mjs');
 const {EASTER_ANIMATED_MAIN}=await import('./src/easter-wilds-prop-art.mjs');
 const {EASTER_ANIMATED_DETAILS}=await import('./src/easter-village-detail-art.mjs');
 const {easterPropState}=await import('./src/easter-wilds-interactions.mjs');
 const {trainInteraction}=await import('./src/train-test.mjs');
 const {npcDialogueAction,npcDialogueView}=await import('./src/npc-quests.mjs');
 const {count,give}=await import('./src/items.mjs');
 const {pocketController}=await import('./src/holiday-console-prop.mjs');
 const {chooseChessMove,chessIndex,WildboundChess}=await import('./src/wildbound-chess.mjs');
 const {CHESS_CANVAS_HEIGHT,CHESS_CANVAS_WIDTH,CHESS_VIEW_STEP,chessView}=await import('./src/wildbound-chess-view.mjs');
 const {placeWildboundChessOverlay}=await import('./src/wildbound-chess-ui.mjs');
 const {TvWildbound}=await import('./src/tv-wildbound.mjs');
 const {LobbyTelevision}=await import('./src/lobby-tv.mjs');
 const Tools=wildboundPolishTest,game=new Game(()=>.37,{deferWorld:true}),hero=game.addPlayer('keyboard','Holiday Explorer');
 const checks=[],captures={};
 const check=(test,description)=>{if(!test)throw Error(description);checks.push(description);};
 const at=(position)=>Object.assign(hero,{x:position.x,y:position.y,ui:null,consumeInput:false,swimming:false,jumpHeight:0});
 game.openingBoard=false;
 check(enterWildLands(game,{persistent:true}).ok,'Started Wild Lands with an isolated explorer.');
 game.trainTest.terrainStream?.worker.terminate();delete game.trainTest.terrainStream;
 game.trainTest.streamDisabled=true;game.trainTest.preparing=false;
 Tools.game=game;game.persist=()=>{};Tools.show('play');
 const renderer=new Renderer(document.querySelector('#game-canvas'),Tools.assets);
 Tools.renderer=renderer;
 const chessPopupCapture=name=>new Promise(release=>{
  window.holidayChessQa={name,release,async paint(){
   const camera={x:hero.x+118,y:hero.y-36,zoom:1.5};
   renderer.cameraOverride=camera;renderer.camera=camera;renderer.trainScene=null;
   renderer.draw(game,.032,{sealCapture:true});placeWildboundChessOverlay(game,renderer);
   await new Promise(resolve=>nextFrame(()=>nextFrame(resolve)));
   const dialog=document.querySelector('#wildbound-chess');
   const portrait=dialog.querySelector('.wb-chess-rival img');
   await portrait.decode();
   const bounds=dialog.getBoundingClientRect();
   this.insideViewport=bounds.left>=0&&bounds.right<=innerWidth&&bounds.top>=0&&bounds.bottom<=innerHeight;
   this.portraitVisible=portrait.naturalWidth===28&&portrait.naturalHeight===24&&portrait.getBoundingClientRect().width>0;
  }};
 });
 const draw=(name,x,y,zoom)=>{
  renderer.cameraOverride={x,y,zoom};renderer.camera={x,y,zoom};renderer.trainScene=null;
  renderer.draw(game,.032,{sealCapture:true});
  captures[name]=renderer.canvas.toDataURL().split(',')[1];
 };
 const townPoint=point=>holidayWorldPoint(game.trainTest.design.activeRoom,point);
 const drawTown=(name,x,y,zoom)=>{
  const point=townPoint({x,y});
  draw(name,point.x,point.y,zoom/holidaySceneScale(game.trainTest.design.activeRoom));
 };
 const blocked=(x,y,radius)=>{
  const point=townPoint({x,y});
  return holidayWorldBlocked(game.trainTest.design.activeRoom,point.x,point.y,radius);
 };
 const enter=id=>{
  const door=HOLIDAY_DOORS.find(entry=>entry.id===id);
  at(holidayDoorArrival(door));check(trainInteraction(game,hero),`Interacted with ${id} door.`);
  focusExpeditionLayer(game);check(game.trainTest.design.activeRoom===door.room,`Reached ${door.room}.`);
  return door;
 };
 const exit=door=>{
  at(HOLIDAY_EXIT);check(trainInteraction(game,hero),`Used ${door.id} return hollow.`);focusExpeditionLayer(game);
  check(hero.x===holidayDoorArrival(door).x&&hero.y===holidayDoorArrival(door).y,'Returned outside the same tree.');
 };
 at(HOLIDAY_HUB);draw('01-tree-ring',HOLIDAY_HUB.x,HOLIDAY_HUB.y-52,1.6);
 const halloween=enter('pumpkin');drawTown('02-halloween',7900,4990,1.32);
 game.trainTest.time+=.9;drawTown('02b-halloween-lantern-sparks',7904,5115,1.4);
 check(game.enemies.some(enemy=>enemy.kind==='bat'),'Hostile bats populate Halloween woods.');exit(halloween);
 const christmas=enter('evergreen');drawTown('03-christmas',7900,5010,1.38);
 check(holidayResidents(game).some(actor=>actor.figure==='polar'),'Polar bear lives with Santa and elves.');exit(christmas);
 const harvest=enter('harvest');drawTown('04-thanksgiving',7900,5040,1.5);
 const turkey=game.enemies.find(enemy=>enemy.holidayTurkey);at(turkey);
 check(trainInteraction(game,hero)&&hero.heldChickenId===turkey.id&&turkey.holidayProtestUntil>game.time,'Picked up a turkey and triggered its protest.');
 hero.consumeInput=false;trainInteraction(game,hero);
 const cook=holidayResidents(game).find(actor=>actor.id==='rosemary');at(cook);
 check(trainInteraction(game,hero),'Talked to the named turkey cook.');
 npcDialogueAction(game,hero,'pick-turkey');
 const cookHeld=game.enemies.find(actor=>actor.id===hero.heldChickenId);
 check(cookHeld?.name==='Rosemary'&&cookHeld.holidayProtestUntil>game.time,'The named cook remains Rosemary while protesting.');
 draw('05-turkey-carry',hero.x,hero.y-25,2.35);
 hero.consumeInput=false;trainInteraction(game,hero);at(cookHeld);
 check(trainInteraction(game,hero)&&npcDialogueView(game,hero).npc?.name==='Rosemary','The named cook resumes conversation after being put down.');
 hero.ui=null;exit(harvest);
 enter('easter');drawTown('06-easter',7900,5000,1.38);drawTown('06a-easter-wide',7900,5010,.95);
 const recipes=new Set([...EASTER_MAIN_PROPS,...EASTER_DETAIL_PROPS].map(prop=>prop.kind));
 check(recipes.size>=30,'Easter Town contains 30 independently drawn prop types.');
 check([...EASTER_ANIMATED_MAIN,...EASTER_ANIMATED_DETAILS].filter(kind=>recipes.has(kind)).length>=7,
  'At least seven placed Easter prop types animate.');
 check([...Object.values(EASTER_NPC_ANCHORS),...EASTER_INTERACTIVE_PROPS].every(({x,y})=>!blocked(x,y,6)),
  'All new Easter villagers and interactive props are reachable outside collision.');
 check(EASTER_EGGS.filter(({x,y})=>!blocked(x,y,5)).length>=36,
  'Enough preserved hunt eggs lie on dry, accessible ground for all permanent rewards.');
 drawTown('06d-easter-whole-biome',7900,5005,.92);
 for(const x of EASTER_CROSSINGS){
  const y=easterCreekY(x);
  check(!blocked(x,y,7)&&blocked(x+39,easterCreekY(x+39),7),
   'The creek has a supported crossing with a blocked water channel beside it.');
 }
 const creekX=EASTER_CROSSINGS[0],creekY=easterCreekY(creekX);
 at(townPoint({x:creekX,y:creekY+31}));
 for(let step=0;step<50;step++)game.update(.032,{keyboard:{x:0,y:-1}});
 check(hero.y<townPoint({x:creekX,y:creekY-12}).y,'The explorer walked across the creek through normal keyboard movement.');
 drawTown('06e-easter-creek-crossing',creekX,creekY-25,1.18);
 for(const [i,prop] of EASTER_INTERACTIVE_PROPS.entries()){
  at(townPoint(prop));
  check(trainInteraction(game,hero)&&easterPropState(game,prop.id).active,`Activated ${prop.id} through the normal interaction.`);
  game.trainTest.time+=.88;
  drawTown(`06b-spring-prop-${i+1}`,prop.x,prop.y-20,1.75);
 }
 for(const [id,position] of Object.entries(EASTER_NPC_ANCHORS)){
  at(townPoint(position));
  check(trainInteraction(game,hero)&&npcDialogueView(game,hero).npc?.id===id,`Opened ${id} dialogue.`);
  npcDialogueAction(game,hero,'choice:0');
  check(!!npcDialogueView(game,hero).notice,`Selected a distinct reply from ${id}.`);
 }
 at(holidayResidents(game)[0]);check(trainInteraction(game,hero),'Talked to Easter Bunny.');
 give(hero.inventory,'easter_egg',30);npcDialogueAction(game,hero,'chess');npcDialogueAction(game,hero,'console');
 check(count(hero,'canopy_chess_set')===1&&count(hero,'pocket_game_console')===1,'Traded eggs for both games through controller-compatible quest dialogue.');
 check(npcDialogueView(game,hero).notice.includes('Pocket game console'),'Bunny confirmed the console handoff.');
 const use=type=>{
  hero.ui={panel:'pack',index:hero.inventory.findIndex(item=>item?.type===type)};hero.consumeInput=false;
  game.inventoryAction(hero,'use');
 };
 at({x:hero.x+88,y:hero.y+27});
 use('canopy_chess_set');
 let dialog=document.querySelector('#wildbound-chess');check(dialog?.open,'Opened chess from the normal backpack use action.');
 const board=dialog.querySelector('.wb-chess-canvas');
 check(board.width===CHESS_CANVAS_WIDTH*2&&board.height===CHESS_CANVAS_HEIGHT*2,'The chess canvas uses a double-resolution backing surface.');
 const boardTap=(square,view=chessView())=>{
  const index=chessIndex(square),row=(index>>3)+.5,col=(index&7)+.5;
  const bounds=board.getBoundingClientRect(),scale=Math.min(bounds.width/CHESS_CANVAS_WIDTH,bounds.height/CHESS_CANVAS_HEIGHT);
  const [x,y]=view.point(col,row);
  board.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,button:0,clientX:bounds.left+(bounds.width-CHESS_CANVAS_WIDTH*scale)/2+x*scale,
   clientY:bounds.top+(bounds.height-CHESS_CANVAS_HEIGHT*scale)/2+y*scale}));
 };
 const rotate=direction=>dialog.querySelector(`button[aria-label="Rotate board ${direction}"]`).click();
 const angleLabel=()=>dialog.querySelector('.wb-chess-angle').textContent;
 boardTap('e2');rotate('right');boardTap('e4');
 check(hero.field.wildboundChess?.moves.length===1&&angleLabel()==='2 / 8','Moved a pawn by pointer while a new camera angle began turning.');
 const waitForRival=async()=>{
  const deadline=performance.now()+8000;
  while(hero.field.wildboundChess?.moves.length<2&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,50));
 };
 await waitForRival();
 check(hero.field.wildboundChess.moves.length===2,'Worker rival advanced with a legal reply and persisted the game.');
 captures['07-chess']=board.toDataURL().split(',')[1];
 boardTap('b1',chessView(CHESS_VIEW_STEP));
 const rotatedFocus=dialog.querySelector('.wb-chess-focus').textContent;
 check(rotatedFocus.includes('b1'),`Pointer hit testing follows the board after a 45-degree turn (${rotatedFocus}).`);
 await chessPopupCapture('07b-chess-popup');
 check(dialog.classList.contains('wb-chess-anchored')&&dialog.querySelector('.wb-chess-rival-details small').textContent==='Apprentice AI',
  'Opened the in-world Wildbound popup with an identified AI rival.');
 for(let step=2;step<=8;step++){
  rotate('right');check(angleLabel()===`${step%8+1} / 8`,`Rotation reached detent ${step%8+1}.`);
 }
 await new Promise(resolve=>setTimeout(resolve,320));
 button(dialog,'Undo').click();check(hero.field.wildboundChess.cursor===0,'Undo moves back a full turn.');
 button(dialog,'Redo').click();check(hero.field.wildboundChess.cursor===2,'Redo advances the same full turn.');
 button(dialog,'Undo').click();
 board.focus();
 for(const key of ['ArrowRight','ArrowRight','ArrowRight','ArrowUp','Enter','ArrowUp','ArrowUp','Enter']){
  board.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
 }
 check(new WildboundChess(hero.field.wildboundChess).position.board[chessIndex('e4')]==='P','Arrow keys and Enter selected and moved a pawn.');
 board.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyQ',key:'q',bubbles:true}));
 check(angleLabel()==='8 / 8','Keyboard Q turns the board directly to the eighth view.');
 await waitForRival();
 button(dialog,'New game').click();
 check(dialog.querySelectorAll('.wb-chess-rival-choices button').length===3,'The popup offers all three AI difficulty tiers.');
 dialog.dispatchEvent(new Event('cancel',{cancelable:true}));
 check(dialog.open&&dialog.querySelector('.wb-chess-rivals').hidden&&hero.field.wildboundChess.cursor===2,'Cancel closes the chooser and preserves the match.');
 button(dialog,'Close').click();await new Promise(resolve=>nextFrame(resolve));
 hero.device='pad:0';hero.controllerFamily='switch';use('canopy_chess_set');
 dialog=document.querySelector('#wildbound-chess');check(dialog?.open,'Reopened the saved chess set on virtual Switch controller.');
 const saved=new WildboundChess(hero.field.wildboundChess);
 check(saved.position.board[chessIndex('e4')]==='P','The pawn stayed on e4 after reopen.');
 const pad=(index)=>({index:0,axes:[0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===index}))});
 const press=index=>{
  dialog.stepWildboundChessController(pad(index),[],{confirm:0,back:1});
  dialog.stepWildboundChessController(pad(-1),[],{confirm:0,back:1});
 };
 press(5);press(5);press(5);
 check(document.activeElement===button(dialog,'New game'),'Virtual Switch shoulders reach the New game control.');
 press(0);
 await chessPopupCapture('07c-chess-rivals');
 press(15);press(15);
 check(document.activeElement.dataset.level==='2','Virtual Switch D-pad moves between AI rivals.');
 press(0);
 press(0);press(12);press(12);press(0);
 check(hero.field.wildboundChess.level===2&&hero.field.wildboundChess.moves.length===1,'Virtual Switch confirm and D-pad moved e2 to e4 at the hardest tier.');
 const position=new WildboundChess(hero.field.wildboundChess).position;
 check(chooseChessMove(position,2)?.from>=0,'Hardest rival has a legal response.');
 press(7);check(angleLabel()==='2 / 8','Virtual Switch right trigger turns the board while the rival chooses a move.');
 await chessPopupCapture('07d-chess-compact');
 check(window.holidayChessQa.insideViewport,'The chess popup stays inside the viewport after compact resize.');
 check(window.holidayChessQa.portraitVisible&&dialog.querySelector('.wb-chess-rival-details strong').textContent==='Morrow',
  'The switched Grandmaster portrait remains visible after compact resize.');
 press(1);await new Promise(resolve=>nextFrame(resolve));
 check(!dialog.open,'Virtual Switch back closed chess.');
 const threatGame=new WildboundChess();
 for(const [from,to] of [['e2','e4'],['d7','d5']])threatGame.move({from:chessIndex(from),to:chessIndex(to)});
 hero.field.wildboundChess=threatGame.save();
 use('canopy_chess_set');
 dialog=document.querySelector('#wildbound-chess');
 const threatBoard=dialog.querySelector('.wb-chess-canvas'),threatToggle=button(dialog,'Show danger');
 const view=chessView(),[threatX,threatY]=view.point(4.5,4.5),[edgeX,edgeY]=view.point(4.5,4);
 const threatContext=threatBoard.getContext('2d');
 const tilePixel=()=>Array.from(threatContext.getImageData(2*(threatX+10),2*(threatY+2),1,1).data).slice(0,3).join();
 check(threatToggle.getAttribute('aria-pressed')==='false'&&tilePixel()!=='246,155,150','Threat markers are off by default.');
 threatToggle.click();
 check(threatToggle.getAttribute('aria-pressed')==='true'&&tilePixel()==='246,155,150','Show threats colors the capturable white pawn square red.');
 threatBoard.focus();
 for(const key of ['ArrowUp','ArrowUp','Enter'])threatBoard.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
 const selectedPixels=threatContext.getImageData(2*edgeX-4,2*edgeY-4,9,9).data;
 check(selectedPixels.some((red,i)=>i%4===0&&red===255&&selectedPixels[i+1]===243&&selectedPixels[i+2]===155),
  'The selected pawn still has a bright gold outline over the red warning.');
 await chessPopupCapture('07e-chess-threats');
 press(4);
 check(document.activeElement===threatToggle,'Virtual Switch shoulder navigation reaches Show threats.');
 press(0);
 check(threatToggle.getAttribute('aria-pressed')==='false'&&tilePixel()!=='246,155,150','Virtual Switch confirm turns off the threat marker.');
 press(0);
 press(1);press(1);await new Promise(resolve=>nextFrame(resolve));
 use('canopy_chess_set');
 dialog=document.querySelector('#wildbound-chess');
 check(button(dialog,'Show danger').getAttribute('aria-pressed')==='true','Show threats stays enabled when the saved board reopens.');
 press(1);await new Promise(resolve=>nextFrame(resolve));
 check(!dialog.open,'Closed the saved board before using the pocket console.');
 hero.device='keyboard';at(townPoint({x:7890,y:5130}));hero.faceX=0;hero.faceY=-1;
 use('pocket_game_console');
 const consoleStation=game.pocketConsole;
 check(consoleStation,'Set up the in-world console through the backpack.');
 const grip=pocketController(consoleStation,0);at(grip);
 // Advance the existing minigames to their ordinary completion states in
 // this run so the integration can be checked without shortcutting shipping code.
 const originalTv=LobbyTelevision.prototype.step, originalArena=TvWildbound.prototype.step;
 LobbyTelevision.prototype.step=function(){this.completed=true;};
 TvWildbound.prototype.step=function(){this.finish([...this.players.values()][0]);};
 try{
  check(trainInteraction(game,hero)&&document.querySelector('#pocket-arcade')?.open,'Unlocked an existing lobby controller and launched Jungle Jump.');
  await new Promise(resolve=>setTimeout(resolve,450));
  check(document.querySelector('#pocket-game-title')?.textContent==='Mossroot Coliseum','The existing completion handed off to Mossroot Coliseum.');
  button(document.querySelector('#pocket-arcade'),'Pause').click();
  check(!button(document.querySelector('#pocket-arcade'),'Return to lobby').closest('[hidden]'),'Pocket pause offers return to lobby.');
  button(document.querySelector('#pocket-arcade'),'Resume').click();
  await new Promise(resolve=>setTimeout(resolve,1750));
  check(!document.querySelector('#pocket-arcade')&&hero.x===grip.x&&hero.y===grip.y,'Mossroot victory returned the explorer to the original controller spot.');
 }finally{LobbyTelevision.prototype.step=originalTv;TvWildbound.prototype.step=originalArena;}
 return {checks,captures};
 function button(root,caption){return [...root.querySelectorAll('button')].find(node=>node.textContent===caption);}
}
