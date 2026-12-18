const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root;
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-feel-')));
app.commandLine.appendSwitch('mute-audio');
app.commandLine.appendSwitch('autoplay-policy','no-user-gesture-required');

async function verify(){
 await window.wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs');
 const {GameAudio,footstepMaterial}=await import('./src/audio.mjs');
 const {tickBoardSequence}=await import('./src/board-sequence.mjs');
 const {drawBoard}=await import('./src/board.mjs');
 const {drawDie}=await import('./src/render.mjs');
 const {enterTrainTest}=await import('./src/train-test.mjs');
 const {platformSamples}=await import('./src/railway-station.mjs');
 const {CUES}=await import('./src/sound-bank.mjs');
 const g=new Game(()=>.5),hero=g.addPlayer('keyboard','Alder'),partner=g.addPlayer('pad:1','Fern');
 g.start();g.persist=()=>{};
 const checks=[];
 function check(ok,message){if(!ok)throw Error(message);checks.push(message);}
 const {drawBoardMagic}=await import('./src/board-magic.mjs');
 const {DEFAULT_BOARD_SETTINGS:defaults}=await import('./src/board-settings.mjs');
 function wellFrame(time,reducedMotion){
  const surface=document.createElement('canvas');surface.width=surface.height=128;
  const pen=surface.getContext('2d');pen.translate(64,64);pen.scale(2,2);
  drawBoardMagic(pen,time,{...defaults,reducedMotion});
  return pen.getImageData(0,0,128,128).data;
 }
 const first=wellFrame(.25,false),next=wellFrame(1.5,false);
 let changed=0;
 for(let i=0;i<first.length;i+=4)if(first[i+1]!==next[i+1])changed++;
 check(changed>450,'Sideways storage currents animate across the board well');
 for(const [x,y] of [[0,64],[64,0],[20,25],[109,24],[20,96],[111,95]])
  check(next[(y*128+x)*4+3]===0,'Stone rim stays clear at '+x+','+y);
 const still=wellFrame(.25,true),later=wellFrame(1.5,true);
 check(still.every((value,i)=>value===later[i]),'Reduced motion holds the portal still');
 const audio=new GameAudio();audio.unlock();audio.listeners=[hero,partner];audio.game=g;
 for(const name of ['wildboundCall','dieContact','pawnTap','pawnSettle','bladeOutbound','bladeReturning','bladeCaught','featherFlutter','beakTap','arenaLandingSoft','arenaLandingHeavy']){
  for(const file of CUES[name].files)check((await audio.buffer(file))?.length>0,'Decode '+file);
 }
 hero.hp=100;hero.eldritchWindup=.7;
 const voice=await audio.play('castRise',hero);
 check(voice&&audio.voices.has(voice),'Cast rise starts through the live mixer');
 await audio.play('endCastRise',hero);
 check(!audio.voices.has(voice),'Interrupt stops only the caster voice');
 const reward=await audio.play('rareFind',partner);
 check(reward&&audio.voiceInfo.get(reward).actor===partner,'Rare two-note reward routes to the collecting explorer');
 check(audio.synthesized.get('rare-find').duration>.3,'Both reward notes fit the audio buffer');
 const cues=[];
 g.onSound=(name,owner)=>cues.push({name,owner});
 g.hitTable(hero);
 check(g.roll?.playerId===hero.id,'Start the real board roll');
 while(!g.roll.resolved)tickBoardSequence(g,1/60);
 const steps=g.roll.targetProgress-g.roll.startProgress;
 check(cues.filter(c=>c.name==='pawnTap').length===steps-1&&cues.some(c=>c.name==='pawnSettle'),'Board foley counts the spaces and final landing');
 const canvas=document.createElement('canvas');canvas.width=620;canvas.height=430;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#15231f';c.fillRect(0,0,620,430);
 c.translate(310,215);c.scale(2.1,2.1);g.roll.elapsed=g.roll.landingAt+.22;drawBoard(c,g,g.roll.elapsed,{closeup:true,drawDie});
 const board=canvas.toDataURL('image/png');
 g.roll=null;g.event=null;g.openingBoard=false;g.phase='play';
 const trace=[];
 audio.play=(cue,actor)=>{trace.push({cue,actor});};
 audio.update(g,true);
 g.worldTravel={stage:'depart',elapsed:.82,to:'beach'};audio.update(g,true);audio.update(g,true);
 const preview=trace.filter(q=>q.cue?.key==='portal-air');
 check(preview.length===1&&preview[0].cue.files[0].includes('beach'),'Beach is audible during departure, once per passage');
 g.worldTravel=null;g.portalTransition={ids:[partner.id],at:performance.now()};audio.update(g,true);
 check(trace.filter(q=>q.cue?.key==='portal-air').at(-1).actor===partner,'A solo portal arrival targets the traveler');
 const {tickBoomerangs,throwBoomerang}=await import('./src/boomerang.mjs');
 const {interactChicken,throwHeldChicken,tickChickenCarry}=await import('./src/chicken-carry.mjs');
 const {tickJump}=await import('./src/jumping.mjs');
 const {reactSpeciesHit}=await import('./src/enemy-combat-catalog.mjs');
 Object.assign(g,{house:null,enemies:[],scenery:[],effects:[]});g.terrain.fill('grass');
 Object.assign(hero,{x:500,y:500,faceX:1,faceY:0,room:null});
 hero.equipment.hand1='starter_boomerang';
 throwBoomerang(g,hero);
 for(let i=0;i<300&&g.boomerangs.length;i++){g.time+=.016;tickBoomerangs(g,.016);}
 check(cues.filter(q=>q.name==='bladeCaught'&&q.owner===hero).length===1&&!g.boomerangs.length,'A missed throw returns to its owner and frees the weapon exactly once');
 Object.assign(hero,{blocking:true,parry:0});g.effects=[];
 check(g.shieldBlocks(hero,{x:hero.x+20,y:hero.y+10}),'A glancing frontal strike contacts the shield');
 const rim=g.effects.find(f=>f.gameplayFx==='block');
 check(rim?.angle>0&&rim.x>hero.x&&g.effects.some(f=>f.gameplayFx==='debris'&&f.x<hero.x),'Rim contact and rear-foot debris preserve the incoming direction');
 const caster={id:900,kind:'watcher',x:560,y:510,hp:100,eldritchWindup:.7};
 reactSpeciesHit(g,caster,20,'physical',{heavy:true});
 check(caster.eldritchWindup===0&&cues.some(q=>q.name==='endCastRise'&&q.owner===caster)&&g.effects.some(f=>f.gameplayFx==='ice-break'),'A heavy interruption cuts the cast and releases its fragments');
 const bird={id:901,kind:'chicken',x:hero.x+8,y:hero.y,hp:5};
 g.enemies=[bird];
 check(interactChicken(g,hero,bird)&&interactChicken(g,hero,bird)&&bird.releasePeck>0,'Putting down the carried chicken starts one peck');
 interactChicken(g,hero,bird);throwHeldChicken(g,hero);tickChickenCarry(g,hero,.2);
 check(bird.thrownFlutter&&bird.jumpHeight>0&&!hero.heldChickenId,'Throwing the chicken starts the airborne wing reaction');
 const land=speed=>{
  g.effects=[];Object.assign(hero,{jumpHeight:1,jumpVelocity:-speed,groundHeight:0});
  tickJump(hero,.03,g);return g.effects.find(f=>f.gameplayFx==='debris')?.scale;
 };
 check(land(235)>land(60),'A hard fall throws more ground debris than a short hop');
 const rail=new Game(()=>.5),rider=rail.addPlayer('keyboard','Rider');rail.start();enterTrainTest(rail);
 const points=platformSamples(rail.trainTest.design),q=points[Math.floor(points.length/2)];
 Object.assign(rider,{x:(q.near.x+q.far.x)/2,y:(q.near.y+q.far.y)/2,room:null,trainRide:null,swimming:false});
 check(footstepMaterial(rail,rider)==='wood','The physical station platform resolves to wood');
 const t=rail.trainTest;
 const {trainCars,trainWorld}=await import('./src/train-track.mjs');
 const {trainInterior}=await import('./src/train-design.mjs');
 const driver=rail.players[0],engine=trainCars(t)[0];
 const controls=trainInterior(t.design,engine).find(o=>o.kind==='console');
 driver.trainRide={car:0,x:controls.x,y:controls.y,driving:true};
 Object.assign(driver,trainWorld(engine,controls.x,controls.y));
 Object.assign(t,{driver:driver.id,engine:true,throttle:.8,speed:0,preparing:false});
 for(let i=0;i<45&&t.speed<=2;i++)rail.update(.05,{});
 const beat=t.departureBeatByService?.[t.railService||'main'];
 check(Number.isFinite(beat)&&t.speed>2,'First moving wheel beat coincides with departure (speed '+t.speed+', clock '+t.time+', beat '+beat+')');
 for(let i=0;i<4;i++)rail.update(.05,{});
 check(t.departureBeatByService[t.railService||'main']===beat,'Coupler recoil stays a single beat during acceleration');
 await audio.ctx.close();
 const {enterWildLands}=await import('./src/wild-lands.mjs');
 const {wildHomesteadBoardTable}=await import('./src/wild-homestead-layout.mjs');
 const {homesteadBoardView}=await import('./src/homestead-board.mjs');
 window.Worker=undefined; // Drive terrain synchronously in this offscreen simulation.
 const {LOBBY_OBJECTS,PlayableLobby}=await import('./src/playable-lobby.mjs');
 const {Profiles}=await import('./src/profiles.mjs');
 window.requestAnimationFrame=()=>0;await new Promise(resolve=>setTimeout(resolve,40));
 const freshParty=()=>{
   const party=new Game(()=>.1,{deferWorld:true});
   const roller=party.addPlayer('pad:0','Fern'),friend=party.addPlayer('keyboard','Alder');
   party.persist=()=>{};party.onSound=()=>{};
   party.phase='lobby';party.houseWorldsEnabled=true;
   roller.profileId='qa-fern';friend.profileId='qa-alder';
   return {party,roller,friend};
 };
 let {party,roller,friend}=freshParty();
 document.getElementById('lobby').classList.remove('hidden');
 const launches=[];
 const lobby=new PlayableLobby({root:document.getElementById('lobby'),game:()=>party,profiles:new Profiles(),
   start(){launches.push(party.houseWorldsEnabled?'wild':'classic');},sound(){},
   async startWilds(_player,_close,{finalGame}){
     launches.push(finalGame?'final':'wilds');
     if(finalGame)enterWildLands(party,{persistent:true,homeStart:true,finalGame});
   },
 });
 const resetLobby=()=>{
   lobby.reset();lobby.sync();
   for(const p of party.players)Object.assign(lobby.state.members.get(p.id),{spawned:true,panel:null});
 };
 resetLobby();
 const boardObject=LOBBY_OBJECTS.find(object=>object.id==='board');
 const interactWithBoard=()=>{
   Object.assign(lobby.state.members.get(roller.id),{x:boardObject.x,y:boardObject.y});
   lobby.update(.016,{});
   lobby.update(.016,{[roller.device]:{lobbyInteract:true}});
 };
 const confirmParty=()=>{
   lobby.toggleBoardPlayerReady(roller);
   lobby.update(.016,{});
   const pending=launches.length;
   check(lobby.boardReadyMenuOpen&&lobby.state.countdown===null,'One ready vote leaves the party in the lobby');
   lobby.toggleBoardPlayerReady(friend);
   for(let frame=0;frame<80&&launches.length===pending;frame++)lobby.update(.05,{});
 };
 lobby.open(roller,'environment');
 let selector=lobby.nodes.get(roller.id);
 const modes=[...selector.querySelectorAll('.expedition-modes .expedition-mode')];
 const [final,,wildsButton]=modes;
 wildsButton.click();
 check(wildsButton.disabled&&wildsButton.textContent.includes('Win Wildbound first')&&final.getAttribute('aria-pressed')==='true','Fresh characters cannot select The Wilds');
 const crest=final?.querySelector('canvas.expedition-crest');
 const pawnPixel=crest?.getContext('2d').getImageData(15,7,1,1).data;
 check(modes.map(button=>button.querySelector('strong').textContent).join(', ')==='Wildbound, Classic, The Wilds'&&modes.slice(1).every(button=>button.getBoundingClientRect().top>final.getBoundingClientRect().top)&&pawnPixel?.[3]===255,'Wildbound opens at the top of the three-mode list with the Homestead board crest');
 check(modes.filter(button=>button.getAttribute('aria-pressed')==='true').length===1&&final.getAttribute('aria-pressed')==='true'&&final.classList.contains('lobby-focus'),'The first opening selects and focuses Wildbound');
 check(party.wildsChoice===undefined&&party.houseWorldsEnabled&&!lobby.boardReadyMenuOpen,'Opening the picker leaves the draft uncommitted');
 selector.querySelector('.expedition-accept').click();
 check(party.wildsChoice==='final'&&party.phase==='lobby'&&!party.trainTest&&!lobby.boardReadyMenuOpen,'Expedition OK saves Wildbound and leaves the party in the lobby');
 party.wildsChoice=null;
 party.houseWorldsEnabled=true;
 lobby.open(roller,'environment');
 selector=lobby.nodes.get(roller.id);
 check(selector.querySelector('.expedition-final').getAttribute('aria-pressed')==='true','The old connected-world choice opens with Wildbound selected');
 selector.querySelector('.expedition-classic').click();
 selector.querySelector('[data-map="forest"]').click();
 selector.querySelector('.expedition-accept').click();
 interactWithBoard();
 check(lobby.boardReadyNode?.querySelector('.board-ready-level strong')?.textContent==='Forest','Lobby board respects the Classic destination');
 confirmParty();
 check(launches.at(-1)==='classic','Lobby board dispatches Classic after the countdown');
 resetLobby();
 roller.wildboundWon=friend.wildboundWon=true;
 for(const [id,current,kind,confirm,back,direction] of [['Xbox Wireless Controller','classic','wilds',0,1,13],['Nintendo Switch Pro Controller','wilds','final',1,0,12]]){
   lobby.open(roller,'environment');
   selector=lobby.nodes.get(roller.id);
   check(selector.querySelector('.expedition-'+current).getAttribute('aria-pressed')==='true','Reopening preserves the committed '+current+' mode');
   const pulse=index=>lobby.controller({id,index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},(_,i)=>({pressed:i===index,value:Number(i===index)}))},Array(17).fill(false));
   const target=selector.querySelector('.expedition-'+kind);
   for(let step=0;step<3&&!target.classList.contains('lobby-focus');step++)pulse(direction);
   pulse(confirm);
   check(target.getAttribute('aria-pressed')==='true'&&lobby.nodes.has(roller.id),id+' A selects a mode in the open picker');
   pulse(back);
   check(party.wildsChoice===kind&&!lobby.nodes.has(roller.id)&&!party.trainTest&&!lobby.boardReadyMenuOpen,id+' B saves and closes the picker without starting');
   if(kind==='wilds'){
     interactWithBoard();
     check(lobby.boardReadyNode?.querySelector('.board-ready-level')?.textContent.includes('The Wilds'),'Lobby board displays the explicitly saved Wilds mode');
     confirmParty();
     check(launches.at(-1)==='wilds','Lobby board dispatches saved Wilds after the countdown');
     resetLobby();
   }
 }
 ({party,roller,friend}=freshParty());
 resetLobby();
 let invitedMode;
 lobby.inviteRoom=(_nonce,choice)=>{invitedMode=choice;};
 interactWithBoard();
 check(party.wildsChoice===undefined&&lobby.boardReadyNode?.querySelector('.board-ready-level strong')?.textContent==='Wildbound'&&invitedMode==='final','The board and room invitation default to the Homestead adventure');
 confirmParty();
 check(launches.at(-1)==='final'&&party.trainTest,'Both ready votes allow the board countdown to start Wildbound');
 const train=party.trainTest;
 check(train.finalGame&&!train.finalGame.opened&&party.players.length===2,'Both explorers start inside the shared ward');
 const {drawTrainTestMap}=await import('./src/train-world-art.mjs');
 const {DAY_LENGTH}=await import('./src/night-cycle.mjs');
 const mapCanvas=document.createElement('canvas'),mapPen=mapCanvas.getContext('2d');
 function finalMapFrame(width,height,elapsed,players=[]){
  mapCanvas.width=width*2;mapCanvas.height=height*2;
  mapPen.scale(2,2);
  const renderer={ctx:mapPen};
  drawTrainTestMap(renderer,{...party,players,sky:{elapsed}},width,height);
  const [map]=renderer.minimapTravelTargets;
  const clock=renderer.playHudBounds.find(rect=>rect.kind==='clock');
  return {map,clock};
 }
 function mapAlpha(map,x,y){
  const px=map.x+(x-map.world.left)*map.w/map.world.width;
  const py=map.y+(y-map.world.top)*map.h/map.world.height;
  return mapPen.getImageData(Math.floor(px*2),Math.floor(py*2),1,1).data[3];
 }
 const startingPoint={x:roller.x,y:roller.y};
 const cells=train.finalGame.cells;
 train.finalGame.cells={};
 const blank=finalMapFrame(500,360,0,party.players);
 const blankPixels=mapPen.getImageData(0,0,mapCanvas.width,blank.clock.y*2).data;
 check(!blankPixels.some((channel,index)=>index%4===3&&channel),'An empty discovery record draws no map, rim or party markers');
 train.finalGame.cells=cells;
 const day=finalMapFrame(500,360,0);
 const buttonSize=parseFloat(getComputedStyle(document.getElementById('play')).getPropertyValue('--hud-icon-size'));
 const buttonInset=parseFloat(getComputedStyle(document.getElementById('play')).getPropertyValue('--hud-edge'));
 check(day.clock.y>day.map.y+day.map.h&&day.clock.height*2===buttonSize&&
  mapCanvas.height-(day.clock.y+day.clock.height)*2===buttonInset,'The clock sits beneath the minimap at the bottom button height and inset');
 check(mapAlpha(day.map,startingPoint.x,startingPoint.y)>0,'The starting Homestead terrain is visible');
 function iconPixels(clock){
  return Array.from(mapPen.getImageData((clock.x+6)*2,(clock.y+3)*2,14,14).data);
 }
 const dayIcon=iconPixels(day.clock);
 const night=finalMapFrame(500,360,DAY_LENGTH*.75);
 const nightIcon=iconPixels(night.clock);
 check(dayIcon.some((channel,index)=>channel!==nightIcon[index]),'The clock changes from a sun to a crescent at night');
 const narrow=finalMapFrame(220,160,DAY_LENGTH*.75,party.players);
 check(narrow.clock.x>=0&&narrow.clock.x+narrow.clock.width<=220&&
  narrow.clock.y>narrow.map.y+narrow.map.h,'The clock and minimap stay in bounds in a narrow viewport');
 const table=wildHomesteadBoardTable(train.design);
 Object.assign(roller,{x:table.x+32,y:table.y+56});
 function run(frames,input={}){for(let i=0;i<frames;i++)party.update(.05,input);}
 function throwDice(a,b){
  const values=[(a-.5)/6,(b-.5)/6,.2,.15,.1,.16];
  party.random=()=>values.shift()??.1;run(1,{[roller.device]:{interact:true}});run(1);
 }
 run(2);throwDice(2,3);run(125);
 const session=train.homesteadBoard;
 check(train.finalGame.opened&&Math.hypot(roller.x-friend.x,roller.y-friend.y)>900,'First board transport opens the ward for both players'+(train.finalGame.opened?'':' (roll '+JSON.stringify(session?.roll)+', portal '+JSON.stringify(session?.portal)+', event '+JSON.stringify(session?.event)+', preparing '+train.preparing+', phase '+party.phase+')'));
 const explored=finalMapFrame(500,360,0);
 check(mapAlpha(explored.map,startingPoint.x,startingPoint.y)>0&&mapAlpha(explored.map,roller.x,roller.y)>0,
  'Disconnected discoveries stay visible at their original minimap scale');
 const between={x:(roller.x+friend.x)/2,y:(roller.y+friend.y)/2};
 check(mapAlpha(explored.map,between.x,between.y)===0,'Undiscovered terrain between the explorers is fully transparent');
 const finalMap=mapCanvas.toDataURL();
 check(party.enemies.filter(e=>e.fromWildboundBoard).length>=4,'Howling pack emerges at the landing and house');
 train.time=session.follow.until;run(2);
 Object.assign(roller,{x:table.x+32,y:table.y+56});session.pawns[0].progress=session.pawns[0].boardProgress=47;
 session.locked=true;session.turn=0;session.turnOrder=[roller.id,friend.id];session.rollCooldown=0;
 throwDice(1,2);run(85);
 check(session.finale?.owner===roller.id,'The winning piece waits in the well');
 const shot=document.createElement('canvas');shot.width=720;shot.height=500;
 const pen=shot.getContext('2d');pen.translate(360,250);pen.scale(10,10);
 drawBoard(pen,homesteadBoardView(party,true),session.roll.elapsed,{closeup:true,drawDie});
 const finale=shot.toDataURL();
 run(10,{[roller.device]:{interact:true}});run(2);
 check(session.finale.hold===0,'Releasing the call resets its charge');
 run(24,{[roller.device]:{interact:true}});run(35);
 check(session.winnerId===roller.id&&!session.finale&&!party.enemies.some(e=>e.fromWildboundBoard),'Held call reclaims the board creatures and leaves both explorers in play');
 const {Animator}=await import('./src/animation.mjs');
 const {drawHardcorePedestal}=await import('./src/hardcore-characters.mjs');
 const art=document.createElement('canvas');art.width=540;art.height=148;const pen2=art.getContext('2d');
 pen2.fillStyle='#253233';pen2.fillRect(0,0,540,148);
 const painter=new Animator();
 for(const [i,fate] of [null,null,'ghost','zombie'].entries()){
   const x=66+i*135,y=112;if(i>0)drawHardcorePedestal(pen2,x,y,85);
   painter.draw(pen2,{...roller,x,y,hp:100,hardcore:i>0,fate,sprite:'player',faceX:i===3?1:0,faceY:1,moving:true,step:6},1+i*.4,86);
 }
 check(art.toDataURL().length>2400,'Hardcore pedestal, ghost and Forsaken movement render in Electron');
 return {checks,board,finale,finalMap,forms:art.toDataURL()};
}
const watchdog=setTimeout(()=>{console.error('Game-feel verification timed out');app.exit(1);},180000);
app.once('will-quit',()=>clearTimeout(watchdog));
app.whenReady().then(async()=>{
 const window=new BrowserWindow({show:false,width:1000,height:720});
 window.webContents.setAudioMuted(true);
 const errors=[];window.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 await window.loadFile(path.join(base,'index.html'));
 const result=await window.webContents.executeJavaScript('('+verify.toString()+')()');
 if(errors.length)throw Error(errors.join('\n'));
 const out=path.join(root,'test-output','thirteen-game-feel',base===root?'source':'packaged');
 fs.mkdirSync(out,{recursive:true});
 fs.writeFileSync(path.join(out,'hardcore-forms.png'),Buffer.from(result.forms.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'finale.png'),Buffer.from(result.finale.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'board.png'),Buffer.from(result.board.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'final-map.png'),Buffer.from(result.finalMap.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({base,checks:result.checks,errors},null,2));
 console.log(result.checks.length+' checks passed. '+out);app.exit(0);
}).catch(err=>{console.error(err);app.exit(1);});
