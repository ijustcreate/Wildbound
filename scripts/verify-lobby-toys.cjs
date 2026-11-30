const {app,BrowserWindow}=require('electron');
const fs=require('node:fs');
const path=require('node:path');

const root=path.resolve(__dirname,'..');
const base=process.env.WILDBOUND_VERIFY_APP||root;
const output=process.env.WILDBOUND_VERIFY_OUT||path.join(root,'test-output','lobby-toys');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(output,'profile-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async()=>{
  const window=new BrowserWindow({show:false,width:1280,height:800,useContentSize:true,webPreferences:{backgroundThrottling:false}});
  window.webContents.setAudioMuted(true);
  const errors=[];
  window.webContents.on('console-message',event=>{
    if(event.level==='error')errors.push(event.message);
  });
  window.webContents.on('render-process-gone',(_event,details)=>errors.push(JSON.stringify(details)));
  const js=source=>window.webContents.executeJavaScript(source);
  try{
    await window.loadURL('about:blank');
    window.webContents.debugger.attach('1.3');
    await window.webContents.debugger.sendCommand('Debugger.enable');
    await window.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{
      urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.lobbyToysContext=ctx,false)'
    });
    await window.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
    await js('window.wildboundBoot.ready');
    const result=await js('('+verifyActivities.toString()+')()');
    if(errors.length)throw Error(errors.join('\n'));
    const screenshot=await js('window.lobbyToysContext.playableLobby.canvas.toDataURL()');
    fs.writeFileSync(path.join(output,'lobby.png'),Buffer.from(screenshot.split(',')[1],'base64'));
    result.floo=await js('('+verifyFloo.toString()+')()');
    result.floo.muted=window.webContents.isAudioMuted();
    if(errors.length)throw Error(errors.join('\n'));
    fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2));
    console.log(JSON.stringify(result));
    app.exit(0);
  }catch(error){
    console.error(error);
    for(const message of errors)console.error(message);
    app.exit(1);
  }
});

async function verifyFloo(){
  const ctx=window.lobbyToysContext;
  const {give}=await import('./src/items.mjs');
  const {LOBBY_FIREPLACE_GOAL,LOBBY_BALL_SPAWN}=await import('./src/lobby-fireplace-ball.mjs');
  const {flooFireGreen}=await import('./src/floo-travel.mjs');
  const {restoreSession}=await import('./src/session.mjs');
  const {x:hearthX,y:hearthY}=LOBBY_FIREPLACE_GOAL;
  const checkpointKey='wildbound-session-wilds-fresh';
  const powder=player=>player.inventory.reduce((total,item)=>total+(item?.type==='floo_powder'?item.qty:0),0);
  const checks=[];
  const check=(condition,message)=>{if(!condition)throw Error(message);checks.push(message);};
  const wait=async(condition,message)=>{
    for(let i=0;i<40;i++){
      if(condition())return;
      await new Promise(resolve=>setTimeout(resolve,20));
    }
    throw Error(message);
  };
  const setup=names=>{
    ctx.newLobby({progressFlushed:true});
    const game=ctx.game,lobby=ctx.playableLobby;
    const pads=names.slice(1).map((_,index)=>({index,id:'Xbox Wireless Controller',mapping:'standard',connected:true,
      axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}));
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
    ctx.previousPads.clear();ctx.keys.clear();
    const players=names.map((name,i)=>{
      const player=game.addPlayer(i?'pad:'+(i-1):'keyboard');
      ctx.profiles.assign(player,ctx.profiles.create(name));
      return player;
    });
    lobby.keepSelectedPlayers(players);
    const member=player=>lobby.state.members.get(player.id);
    const actor=player=>lobby.practice.players.find(candidate=>candidate.id===player.id);
    const tick=(frames=1)=>{for(let i=0;i<frames;i++)lobby.update(.02,ctx.inputFrame());};
    tick();
    const park=(player,x,y)=>{
      const at={x,y,faceX:0,faceY:-1};
      Object.assign(member(player),at);
      Object.assign(actor(player),at,{jumpHeight:0,groundHeight:0,jumpVelocity:0});
    };
    const pressE=()=>{
      for(const type of ['keydown','keyup']){
        window.dispatchEvent(new KeyboardEvent(type,{code:'KeyE',key:'e',bubbles:true,cancelable:true}));
        tick();
      }
    };
    const ball=lobby.state.fireplaceBall;
    const shoot=()=>{park(players[0],ball.x,ball.y+29);pressE();tick(45);};
    const approach=()=>{park(players[0],hearthX,hearthY+30);tick();};
    const owner=player=>`[data-owner-device="${player.device}"]`;
    const destination=id=>document.querySelector(`${owner(players[0])} [data-floo-destination="${id}"]`);
    const vote=(player,choice)=>document.querySelector(`${owner(player)} [data-floo-vote="${choice}"]`);
    const hasPrompt=()=>lobby.labels.some(label=>/use Floo Powder/i.test(label.text));
    return {game,lobby,players,member,tick,ball,pressE,shoot,approach,destination,vote,hasPrompt};
  };

  const team=setup(['Ada Ember','Beatrice Oak','Cora Ash']);
  const [lead,yes,veto]=team.players;
  for(const player of [yes,veto])give(player.inventory,'floo_powder',3);
  const previousCheckpoint='{"fixture":"previous Wilds checkpoint"}';
  localStorage.setItem(checkpointKey,previousCheckpoint);
  team.approach();team.pressE();
  check(!team.ball.lit&&!team.hasPrompt()&&!team.destination('homestead'),'The cold fireplace has no Floo interaction.');
  team.shoot();
  check(team.ball.lit&&team.ball.goals===1&&team.ball.scorer===lead.id,'Kicking the ball through the grate lights it and awards the goal.');
  team.tick(50);
  check(team.ball.lit&&team.ball.goalTime===0&&team.ball.x===LOBBY_BALL_SPAWN.x&&team.ball.y===LOBBY_BALL_SPAWN.y,
    'The ball resets onto the floor and the fireplace stays lit.');
  team.approach();team.pressE();
  check(!team.hasPrompt()&&!team.destination('homestead'),'A lit fireplace requires the initiating explorer to carry Floo Powder.');
  give(lead.inventory,'floo_powder',2);
  team.shoot();
  check(team.ball.goals===2&&team.ball.lit,'A second kick can still score after the fireplace is lit.');
  team.tick(50);team.approach();
  check(team.hasPrompt(),'The lit fireplace shows the Floo action for an explorer with powder.');
  team.pressE();
  check(team.destination('three-broomsticks')?.disabled,'The fireplace menu preserves the inn wand requirement.');
  team.destination('hogwarts-reading-room').click();
  const invite=team.vote(yes,'yes')?.closest('[data-owner-device]');
  check(invite?.textContent.includes('Ada Ember is going to Hogwarts Reading Room')&&team.vote(veto,'no'),
    'Each other explorer receives an owner-specific invitation naming the traveler and destination.');
  team.vote(yes,'yes').click();
  check(!team.game.trainTest&&team.member(yes).panel==='floo-wait','The first Yes waits for the remaining explorer.');
  team.vote(veto,'no').click();
  check(!team.game.trainTest&&team.game.phase==='lobby'&&!team.lobby.state.flooTrip&&team.ball.lit&&
    team.players.map(powder).join(',')==='2,3,3'&&localStorage.getItem(checkpointKey)===previousCheckpoint,
    'A single No cancels the whole trip and preserves the lit hearth, powder, and previous checkpoint.');

  team.destination('hogwarts-reading-room').click();
  team.vote(yes,'yes').click();team.vote(veto,'yes').click();
  await wait(()=>ctx.game.trainTest?.design.activeRoom==='hogwarts-floor-2','Unanimous Yes did not start the selected hearth.');
  await wildboundPolishTest.flushProgress();
  const teamCheckpoint=restoreSession(JSON.parse(localStorage.getItem(checkpointKey)));
  check(team.game.phase==='play'&&team.game.trainTest.homeStart&&flooFireGreen(team.game,'hogwarts-reading-room')&&
    team.players.map(powder).join(',')==='1,3,3'&&teamCheckpoint.players.map(powder).join(',')==='1,3,3'&&
    teamCheckpoint.trainTest.design.activeRoom==='hogwarts-floor-2',
    'Unanimous Yes starts at the chosen fireplace and saves exactly one initiator pinch spent.');

  const solo=setup(['Solo Floo Explorer']);
  give(solo.players[0].inventory,'floo_powder',1);
  solo.shoot();solo.tick(50);solo.approach();solo.pressE();
  solo.destination('homestead').click();
  await wait(()=>ctx.game.trainTest?.homeStart,'Solo Floo did not start a fresh Wilds expedition.');
  await wildboundPolishTest.flushProgress();
  check(solo.game.players.length===1&&powder(solo.players[0])===0&&flooFireGreen(solo.game,'homestead')&&
    JSON.parse(localStorage.getItem(checkpointKey)).wilds.progress.homeStart,
    'A solo explorer reaches the Homestead immediately and spends their last pinch.');
  return {checks};
}

async function verifyActivities(){
  const ctx=window.lobbyToysContext;
  if(!ctx)throw Error('Lobby verifier could not access the game');
  const frame=requestAnimationFrame.bind(window);
  window.requestAnimationFrame=()=>0;
  await new Promise(frame);
  ctx.newLobby();
  const lobby=ctx.playableLobby;
  const game=ctx.game;
  const pad={index:0,id:'Xbox Wireless Controller',mapping:'standard',connected:true,
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[pad]});
  ctx.previousPads.clear();
  ctx.keys.clear();

  const keyboard=game.addPlayer('keyboard');
  ctx.profiles.assign(keyboard,ctx.profiles.create('Keyboard Explorer'));
  const controllerProfile=ctx.profiles.create('Controller Explorer');
  lobby.keepSelectedPlayers(game.players);
  const member=player=>lobby.state.members.get(player.id);
  const actor=player=>lobby.practice.players.find(candidate=>candidate.id===player.id);
  const tick=(frames=1)=>{
    for(let frame=0;frame<frames;frame++)lobby.update(.02,ctx.inputFrame());
  };
  const pressKey=(code,pressed)=>window.dispatchEvent(new KeyboardEvent(pressed?'keydown':'keyup',{
    code:'Key'+code,key:code.toLowerCase(),bubbles:true,cancelable:true
  }));
  const pressButton=(button,pressed)=>{
    pad.buttons[button]={pressed,value:Number(pressed)};
  };
  const place=(player,x,y,faceX=0,faceY=-1)=>{
    Object.assign(member(player),{x,y,faceX,faceY});
    Object.assign(actor(player),{x,y,faceX,faceY,jumpHeight:0,groundHeight:0,jumpVelocity:0,
      jumpGroundVX:0,jumpGroundVY:0,landTime:0,dashTime:0,slideX:0,slideY:0});
  };
  const checks=[];
  const assert=(condition,message)=>{
    if(!condition)throw Error(message);
    checks.push(message);
  };
  const waitUntil=(condition,limit=80)=>{
    for(let frame=0;frame<limit&&!condition();frame++)tick();
    return condition();
  };
  tick();
  pressButton(0,true);
  tick();
  pressButton(0,false);
  tick();
  const controller=game.players.find(player=>player.device==='pad:0');
  assert(game.players.length===2&&member(keyboard).spawned&&member(controller).panel==='choose',
    'A keyboard explorer is active while the simulated Xbox player chooses an explorer');
  const profileSnapshot=()=>JSON.stringify(ctx.profiles.data);
  const {LOBBY_DESK_BELL}=await import(new URL('./src/lobby-geometry.mjs',location.href));
  const bell=LOBBY_DESK_BELL;

  place(keyboard,bell.x,bell.y-24,0,1);
  tick();
  const beforeRing=lobby.state.bellRangAt;
  pressKey('E',true);
  tick();
  const ring=lobby.state.bellRangAt;
  tick(35);
  assert(ring>beforeRing&&lobby.state.bellRangAt===ring&&member(controller).panel==='choose',
    'Holding keyboard interact rings once while the other explorer is choosing');
  pressKey('E',false);
  tick();
  ctx.profiles.assign(controller,controllerProfile);
  lobby.close(controller);
  lobby.keepSelectedPlayers(game.players);
  const savedProfiles=profileSnapshot();
  const savedProgress=JSON.stringify(game.players.map(p=>[p.inventory,p.progress,p.xp]));
  place(keyboard,bell.x,bell.y-24,0,1);
  // The second actor is created by the first practice frame after selection.
  Object.assign(member(controller),{x:bell.x+46,y:bell.y,faceX:-1,faceY:0});
  tick();
  pressButton(3,true);
  tick();
  pressButton(3,false);
  tick();
  assert(lobby.state.bellRangAt>ring,'The second explorer can ring the same bell with Xbox Y');
  assert(!member(keyboard).panel&&!member(controller).panel&&!lobby.boardReadyMenuOpen,
    'The desk bell leaves both explorers free to move');
  assert(bell.x<350&&bell.y>550&&lobby.practice.blocked(bell.x,bell.y)&&!lobby.practice.blocked(975,336),
    'The desk bell fixture and collision moved to the southwest with no wall at the old spot');

  const {LOBBY_BALL_SPAWN}=await import(new URL('./src/lobby-fireplace-ball.mjs',location.href));
  const ball=lobby.state.fireplaceBall;
  const behindBall=player=>place(player,ball.x,ball.y+29);
  place(controller,330,330);
  behindBall(keyboard);
  pressKey('E',true);
  tick();
  assert(ball.vy<0&&ball.lastKicker===keyboard.id,'Keyboard interact kicks the shared ball toward the grate');
  assert(waitUntil(()=>ball.goals===1)&&ball.scorer===keyboard.id,
    'The first fireplace goal credits the keyboard explorer');
  assert(waitUntil(()=>ball.goalTime===0)&&ball.x===LOBBY_BALL_SPAWN.x&&ball.y===LOBBY_BALL_SPAWN.y,
    'The ball automatically returns to the floor after the goal');
  tick(30);
  assert(ball.goals===1&&ball.vx===0&&ball.vy===0,'Holding interact through the reset does not kick again');
  pressKey('E',false);
  tick();
  place(keyboard,125,385);
  behindBall(controller);
  pressButton(3,true);
  tick();
  pressButton(3,false);
  assert(waitUntil(()=>ball.goals===2)&&ball.scorer===controller.id,
    'Xbox Y kicks and credits the second explorer on the same ball');

  const {LOBBY_HOP_FURNITURE}=await import(new URL('./src/lobby-furniture-streak.mjs',location.href));
  const [stool,ottoman,bench]=LOBBY_HOP_FURNITURE;
  const center=(prop,axis)=>axis==='x'?prop.x+prop.w/2:prop.y+prop.h/2;
  const jumpTo=(player,prop,axis,holdJump,holdDirection)=>{
    const target=center(prop,axis);
    const velocity=axis==='x'?'jumpAirVX':'jumpAirVY';
    const sign=Math.sign(target-member(player)[axis]);
    holdJump(true);
    holdDirection(true);
    tick();
    waitUntil(()=>sign*(target-member(player)[axis])<Math.abs(actor(player)[velocity]||0)*.16,30);
    holdDirection(false);
    waitUntil(()=>!actor(player).jumpHeight,45);
    holdJump(false);
    tick();
    assert(actor(player).groundHeight===prop.surfaceHeight,player.name+' lands on the '+prop.id);
  };
  const streak=player=>lobby.state.furnitureStreaks.players.get(player.id);
  const keyboardJump=pressed=>pressKey('J',pressed);
  const keyboardVertical=direction=>pressed=>pressKey(direction,pressed);
  const padJump=pressed=>pressButton(0,pressed);
  const padVertical=direction=>pressed=>{pad.axes[1]=pressed?direction:0;};
  assert([stool,ottoman,bench].every(prop=>prop.x===stool.x&&prop.x>950)&&stool.y<ottoman.y&&ottoman.y<bench.y,
    'All three seats form a vertical lane on the east wall');
  place(keyboard,center(stool,'x'),stool.y-25);
  place(controller,center(bench,'x'),bench.y+bench.h+24);
  jumpTo(keyboard,stool,'y',keyboardJump,keyboardVertical('S'));
  assert(streak(keyboard)?.count===0&&!(streak(controller)?.count),'A first chair landing establishes the route');
  jumpTo(keyboard,ottoman,'y',keyboardJump,keyboardVertical('S'));
  assert(streak(keyboard)?.count===1,'Jumping directly to the next chair records the first transfer');
  tick(8);
  keyboardJump(true);tick(7);
  keyboardJump(false);tick();
  assert(waitUntil(()=>!actor(keyboard).jumpHeight)&&actor(keyboard).groundHeight===ottoman.surfaceHeight&&streak(keyboard)?.count===1,
    'An in-place bounce keeps the player on the same chair without scoring');
  jumpTo(keyboard,stool,'y',keyboardJump,keyboardVertical('W'));
  assert(streak(keyboard)?.count===2&&streak(keyboard)?.best===2,'Returning to a previously visited chair counts as another transfer');
  jumpTo(controller,bench,'y',padJump,padVertical(-1));
  jumpTo(controller,ottoman,'y',padJump,padVertical(-1));
  assert(streak(controller)?.count===1&&streak(controller)?.best===1&&streak(keyboard)?.count===2,
    'The simulated controller tracks a separate streak on the same course');
  pressKey('A',true);
  assert(waitUntil(()=>streak(keyboard)?.count===0), 'Landing on the floor ends the current streak');
  pressKey('A',false);
  assert(streak(keyboard)?.best===2&&streak(controller)?.count===1,
    'Ending one streak keeps its best and leaves the other explorer’s streak active');

  assert(profileSnapshot()===savedProfiles&&JSON.stringify(game.players.map(p=>[p.inventory,p.progress,p.xp]))===savedProgress,
    'All three activities leave saved profiles, inventory and expedition progression intact');
  assert(game.players.every(player=>!player.ready)&&lobby.state.countdown===null,
    'The activities do not ready anyone or start the expedition countdown');

  place(keyboard,bell.x+44,bell.y,-1,0);
  place(controller,ball.x+29,ball.y+6,-1,0);
  tick();
  waitUntil(()=>!lobby.labels.some(label=>/\bBest \d+$/.test(label.text)),120);
  const labels=lobby.labels.map(label=>label.text);
  assert(labels.includes('E · ring')&&labels.includes('Y · kick'),
    'Visible action prompts display the matching keyboard and Xbox controls');

  return {checks,physicalControllersTested:false};
}
