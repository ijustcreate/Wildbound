const {app, BrowserWindow} = require('electron');
const {mkdirSync,mkdtempSync,writeFileSync} = require('node:fs');
const {tmpdir} = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname,'..');
const source = path.resolve(process.env.WILDBOUND_VERIFY_APP || root);
const baseline = process.env.WILDBOUND_VERIFY_BASELINE === '1';
const output = path.join(root,'test-output','floo-invitations',baseline?'baseline':source===root?'source':'packaged');
mkdirSync(output,{recursive:true});
app.setPath('userData',mkdtempSync(path.join(tmpdir(),'wildbound-floo-')));
app.commandLine.appendSwitch('mute-audio');

app.whenReady().then(async () => {
  const win = new BrowserWindow({show:false,width:1280,height:826,useContentSize:true,
    webPreferences:{offscreen:true,backgroundThrottling:false}});
  win.webContents.setAudioMuted(true);
  const errors = [];
  win.webContents.on('console-message', event => {if (event.level==='error') errors.push(event.message);});
  const watchdog = setTimeout(() => app.exit(2),110000);
  try {
    await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
    const run = expression => win.webContents.executeJavaScript(expression);
    const shot = async name => {
      await run('flooQa.waitForPaint()');
      const png = await win.webContents.capturePage();
      writeFileSync(path.join(output,`${name}.png`),png.toPNG());
    };
    let failure;
    try {
      await run(`(${playtest})(${baseline})`);
      await run('flooQa.invite()');
      if (!baseline) {
        await run('flooQa.checkMapClearance()');
        win.setContentSize(640,480);
        await run('flooQa.waitForPaint().then(() => flooQa.checkMapClearance())');
        win.setContentSize(1280,826);
        await run('flooQa.waitForPaint().then(() => flooQa.checkMapClearance())');
      }
      await shot('01-invitations');
      await run('flooQa.answer()');
      if (!baseline) await shot('02-pets-emerging');
      await run('flooQa.finishAnswer()');
      await shot('02-split-layers');
      await run('flooQa.rejoin()');
      await shot('03-rejoined');
      if (!baseline) {
        await run('flooQa.reachHomestead()');
        await shot('04-surface-hearth');
        await run('flooQa.finishHomestead()');
      }
    } catch (error) {failure = error;}
    const report = {source,muted:win.webContents.isAudioMuted(),errors,
      ...(await run('window.flooQa?.report() || {}')),...(failure?{failure:failure.message}:{})};
    writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
    if (failure) throw failure;
    if (errors.length) throw Error(errors.join('\n'));
    console.log(JSON.stringify(report));
    app.exit(0);
  } catch (error) {
    console.error(error.stack,errors);
    app.exit(1);
  } finally {clearTimeout(watchdog);}
});

async function playtest(baseline) {
  await wildboundBoot.ready;
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0;
  await new Promise(resolve => raf(resolve));
  const waitForPaint = () => new Promise(resolve => raf(() => raf(() => setTimeout(resolve,90))));
  const {Game} = await import('./src/core.mjs');
  const {Renderer} = await import('./src/render.mjs');
  const {Animator} = await import('./src/animation.mjs');
  const {enterWildLands} = await import('./src/wild-lands.mjs');
  const {switchWildLandsLayer} = await import('./src/wild-lands-world.mjs');
  const {hogwartsHearths,hogwartsLocalPoint,hogwartsWorldPoint} = await import('./src/hogwarts-layout.mjs');
  const {hogwartsCastleBlocked} = await import('./src/hogwarts-castle.mjs');
  const {trainPrompt} = await import('./src/train-test.mjs');
  const {npcDialogueView} = await import('./src/npc-quests.mjs');
  const {give} = await import('./src/items.mjs');
  const {saveSession,restoreSession} = await import('./src/session.mjs');
  const {expeditionRoom,withExpeditionLayer} = await import('./src/expedition-player-layers.mjs');
  const {restoreHunterPet} = await import('./src/hunter-pets.mjs');
  const {recruitScooby} = await import('./src/scooby-pet.mjs');
  const {releaseStationOwl,stationOwlFor} = await import('./src/station-owls.mjs');
  const {actorRadius} = await import('./src/navigation.mjs');
  const {flooFireGreen} = await import('./src/floo-travel.mjs');
  const {wildHomesteadHearth} = await import('./src/wild-homestead-layout.mjs');
  const companions = baseline ? null : await import('./src/floo-companions.mjs');

  const tools = wildboundPolishTest;
  const game = new Game(() => .42,{deferWorld:true});
  const lead = game.addPlayer('keyboard','Ada Traveller');
  const yes = game.addPlayer('pad:0','Bea Joiner');
  const no = game.addPlayer('pad:1','Cal Stays');
  let checkpoint;
  game.phase='play'; game.openingBoard=false;
  game.persist=()=>{};
  game.enemies=[]; game.spriteLibrary=tools.assets.library;
  const checks = [];
  const traces = {};
  let failedCheck;
  const check = (condition,label) => {
    if(!condition){failedCheck=label;throw Error(label);}
    checks.push(label);
  };

  const pads = Array.from({length:2},(_,index)=>({id:'Xbox Wireless Controller',index,mapping:'standard',connected:true,
    axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}));
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
  let recordFrame;
  const update = (frames=1) => {
    for (let frame=0; frame<frames; frame++) {
      game.update(.05,tools.inputFrame());
      recordFrame?.();
    }
  };
  const pressPad = (pad,index) => {
    pads[pad].buttons[index]={pressed:true,value:1}; update();
    pads[pad].buttons[index]={pressed:false,value:0}; update();
  };
  const holdPad = (pad,x,y,frames) => {
    pads[pad].axes[0]=x; pads[pad].axes[1]=y; update(frames);
    pads[pad].axes[0]=pads[pad].axes[1]=0; update();
  };
  const key = (code,value=code) => {
    for (const type of ['keydown','keyup']) {
      document.body.dispatchEvent(new KeyboardEvent(type,{code,key:value,bubbles:true,cancelable:true}));
      update();
    }
  };
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const xy = p => ({x:p.x,y:p.y});
  const powder = p => p.inventory.reduce((count,item)=>count+(item?.type==='floo_powder'?item.qty:0),0);
  window.flooQa = {waitForPaint,report:()=>({checks,traces,failedCheck,explorers:game.players.map((p)=>({name:p.name,room:expeditionRoom(game,p),...xy(p),powder:powder(p)}))})};
  check(enterWildLands(game,{persistent:true}).ok,'Normal Wild Lands expedition boots with three explorers.');
  const train = game.trainTest;
  train.terrainStream?.worker.terminate(); delete train.terrainStream;
  train.streamDisabled=true; train.preparing=false;
  game.sky.elapsed=314;
  tools.game=game; tools.show('play');
  game.persist=()=>{if (game.trainTest?.persistent) checkpoint=JSON.parse(JSON.stringify(saveSession(game)));};
  const loading=document.querySelector('#creature-motion-loading');
  if (loading && !loading.hidden) await new Promise(resolve=>{
    const observer=new MutationObserver(()=>{if(loading.hidden){observer.disconnect();resolve();}});
    observer.observe(loading,{attributes:true,attributeFilter:['hidden']});
  });
  const renderer = new Renderer(document.querySelector('#game-canvas'),tools.assets);
  tools.renderer=renderer;
  const syncMapOffset=baseline?null:(await import('./src/play-map-layout.mjs')).syncPlayMapOffset;
  const draw = (frames=1) => {
    for (let frame=0; frame<frames; frame++) {
      renderer.playHudMap=null;
      renderer.draw(game,.05);
      syncMapOffset?.(document.getElementById('play'),renderer);
    }
    tools.heroUI.draw(game,renderer);
  };
  flooQa.checkMapClearance=()=>{
    // The panels consume this frame's viewport. The next world draw uses their new bounds.
    draw();
    draw();
    const canvas=renderer.canvas.getBoundingClientRect();
    const map=renderer.playHudMap;
    const rail=document.querySelector('.game-top-right').getBoundingClientRect();
    const mapLeft=canvas.left+map.left*canvas.width/renderer.viewport.w;
    check(rail.width>0 && rail.left>=0 && mapLeft-rail.right>=6,
      `Board controls clear the map at ${innerWidth}×${innerHeight} (${Math.round(mapLeft-rail.right)} CSS px).`);
    const toast=renderer.playHudBounds.find(box=>box.kind==='train-toast');
    check(!!toast,'The waiting instruction is drawn.');
    const sx=canvas.width/renderer.viewport.w,sy=canvas.height/renderer.viewport.h;
    const x=canvas.left+toast.x*sx,y=canvas.top+toast.y*sy;
    const right=x+toast.width*sx,bottom=y+toast.height*sy;
    const panels=[...document.querySelectorAll('.hero-panel:has(.floo-invite-dialogue)')];
    check(panels.length>0 && x>=0 && y>=0 && right<=innerWidth && bottom<=innerHeight &&
      panels.every(element=>{
        const box=element.getBoundingClientRect();
        return right<=box.left || x>=box.right || bottom<=box.top || y>=box.bottom;
      }),`The whole waiting instruction clears ${panels.length} invitation(s) at ${innerWidth}×${innerHeight}.`);
  };
  const panel = p => tools.heroUI.panels.get(p.id);
  const source = hogwartsHearths().find(hearth=>hearth.id==='hogwarts-main-entry');
  const destination = hogwartsHearths().find(hearth=>hearth.id==='hogwarts-reading-room');
  const homestead = {...wildHomesteadHearth(train.design),name:'Wilds Homestead'};
  switchWildLandsLayer(game,source.room);
  const park = (p,point) => Object.assign(p,point,{room:null,swimming:false,jumpHeight:0,jumpVelocity:0,ui:null});
  park(lead,source.approach);
  const altar=hogwartsLocalPoint(source.approach);
  const clear = [[-48,-38],[-42,6]].map(([dx,dy])=>({x:altar.x+dx,y:altar.y+dy}))
    .filter(point=>!hogwartsCastleBlocked(source.room,point.x,point.y,8));
  check(clear.length>=2,'Both invited explorers have clear ground near the hearth.');
  park(yes,hogwartsWorldPoint(clear[0]));
  park(no,hogwartsWorldPoint(clear[1]));
  give(lead.inventory,'floo_powder',3);
  give(no.inventory,'floo_powder',3);
  const petFor = (owner,record,dx,dy) => Object.assign(restoreHunterPet(record),{
    id:game.nextId++,owner:owner.id,x:owner.x+dx,y:owner.y+dy,
  });
  if (!baseline) {
    lead.hunterPet=petFor(lead,{kind:'wolf',name:'Ada’s Wolf'},-32,25);
    lead.equipment.hand1='ritual_dagger';
    lead.ritualPet=petFor(lead,{kind:'tiger',name:'Ada’s Ritual Tiger',spiritGhost:true},30,28);
    lead.ritualPet.ritualPet=true;
    give(lead.inventory,'scooby_snack');
    check(recruitScooby(game,lead),'Scooby joins Ada through normal recruitment.');
    give(lead.inventory,'caught_snowy_owl');
    const cage=lead.inventory.findIndex(item=>item?.type==='caught_snowy_owl');
    check(releaseStationOwl(game,lead,cage)&&lead.npcQuests.snowy_owl.active,'Ada releases a separate Snowy Owl from its cage.');
    yes.hunterPet=petFor(yes,{kind:'great_owl',owlVariant:'hedwig',name:'Bea’s Great Owl'},-25,24);
    no.hunterPet=petFor(no,{kind:'tarantula',name:'Cal’s Spider'},-24,27);
  }
  draw(16);

  function chooseHearth(traveller,hearth) {
    draw();
    const destinationButton = [...panel(traveller).querySelectorAll('.npc-dialogue-choice')]
      .find(button => button.querySelector('strong')?.textContent === hearth.name);
    check(destinationButton && !destinationButton.disabled, `${traveller.name} can choose ${hearth.name}.`);
    if(!baseline){
      const parts=[...panel(traveller).querySelectorAll('.npc-dialogue-choice-key,.npc-dialogue-choice-detail')];
      check(parts.some(el=>el.classList.contains('npc-dialogue-choice-detail')) &&
        parts.every(el=>getComputedStyle(el).color===getComputedStyle(el.closest('button')).color),
        'Dialogue keys and destination details inherit their button ink.');
    }
    destinationButton.click();
    draw(3);
  }

  function hasInvitation(p) {
    return p.ui?.shop==='npc-dialogue' && npcDialogueView(game,p)?.choices.some(choice=>/^no\b/i.test(choice.label));
  }

  function respondWithPad(p,pad,answer) {
    check(hasInvitation(p), `${p.name} still owns their own invitation.`);
    const view = npcDialogueView(game,p);
    const index = view.choices.findIndex(choice => new RegExp(`^${answer}\\b`,'i').test(choice.label));
    check(index>=0, `${p.name} can choose ${answer}.`);
    for (let count=0; p.ui?.index!==index && count<view.choices.length; count++) pressPad(pad,13);
    check(p.ui?.index===index, `${p.name} moves their focus with the D-pad.`);
    pressPad(pad,0);
    check(!hasInvitation(p), `${p.name} submits their own ${answer} with the controller confirm button.`);
  }

  update(2);
  const initial = game.players.map(xy);
  const leadPets = baseline ? [] : [lead.hunterPet,lead.ritualPet,lead.scoobyPet,stationOwlFor(game,lead)];
  const joiningPets = baseline ? [] : [yes.hunterPet];
  const declinePet = no.hunterPet;
  const petPose = pet => companions?.flooCompanionPose(game,pet);
  const poseHeight = actor => (actor.jumpHeight||0)+(actor.owlHeight||0)+(actor.roostHeight||0)+(actor.groundHeight||0);
  const clock = () => Number(game.trainTest.time.toFixed(3));
  const waitFor = (predicate,label,maxFrames=50) => {
    for(let frame=0;!predicate()&&frame<maxFrames;frame++)update();
    check(predicate(),label);
  };

  function startPetTrace(label,groups,to) {
    const pets=groups.flatMap(([owner,actors])=>actors.map(pet=>({owner,pet})));
    const trace=traces[label]={
      owners:Object.fromEntries(groups.map(([owner])=>[owner.name,null])),
      pets:pets.map(({owner,pet})=>({name:pet.name||'Snowy Owl',owner:owner.name,origin:xy(pet)})),
    };
    recordFrame=()=>{
      for(const [owner] of groups)if(expeditionRoom(game,owner)===to.room)
        trace.owners[owner.name]??=clock();
      for(const [index,{owner,pet}] of pets.entries()){
        const entry=trace.pets[index],pose=petPose(pet);
        if(pose){
          const sample={time:clock(),room:pose.room,...xy(pose.actor),height:poseHeight(pose.actor)};
          if(pose.phase==='waiting') entry.waiting??=sample;
          if(pose.phase==='emerging'){
            entry.emerging??=sample;
            entry.lastEmerging=sample;
            entry.darkDuringEmergence ||= !flooFireGreen(game,to.id);
          }
        }else if(entry.emerging&&!entry.settled){
          entry.settled={time:clock(),room:expeditionRoom(game,owner),...xy(pet)};
        }
      }
    };
    return trace;
  }

  function changedPixels(point,room,region,toggle,changedBy=colorChanged) {
    draw(12);
    const {w,h}=renderer.viewport;
    const pane=renderer.splitViews?.find(view=>view.players.some(p=>expeditionRoom(game,p)===room));
    if(renderer.splitViews?.length&&!pane)return 0;
    const view=pane||{x:0,y:0,w,h,camera:renderer.camera};
    const {x,y,zoom}=view.camera,canvas=renderer.canvas,density=canvas.width/w;
    const sx=view.x+view.w/2+(point.x-x)*zoom,sy=view.y+view.h/2+(point.y-y)*zoom;
    const left=Math.max(0,Math.floor((sx-region.halfWidth*zoom)*density));
    const top=Math.max(0,Math.floor((sy-region.up*zoom)*density));
    const width=Math.min(canvas.width-left,Math.ceil(2*region.halfWidth*zoom*density));
    const height=Math.min(canvas.height-top,Math.ceil((region.up+region.down)*zoom*density));
    if(width<=0||height<=0)return 0;
    const read=()=>renderer.ctx.getImageData(left,top,width,height).data;
    // The screen-wide warp runs on real elapsed time. Exclude it so the two frames
    // differ only in the tested prop or actor, with the game clock held at the same tick.
    const transition=game.portalTransition,at=transition?.at;
    if(transition)transition.at=-1e6;
    let restore;
    try{
      renderer.draw(game,0);
      const shown=read();
      restore=toggle();
      renderer.draw(game,0);
      const hidden=read();
      let changed=0;
      for(let i=0;i<shown.length;i+=4){
        if(changedBy(shown,hidden,i))changed++;
      }
      return changed;
    }finally{
      restore?.();
      if(transition)transition.at=at;
      draw();
    }
  }

  function colorChanged(before,after,i) {
    return Math.abs(before[i]-after[i])+Math.abs(before[i+1]-after[i+1])+Math.abs(before[i+2]-after[i+2])>32;
  }

  function petPixels(pet,actor,room) {
    return changedPixels({x:actor.x,y:actor.y-poseHeight(actor)},room,{halfWidth:26,up:28,down:18},()=>{
      if(pet.kind==='snowy_owl'){
        const owls=game.stationOwls;
        game.stationOwls=owls.filter(owl=>owl!==pet);
        return ()=>{game.stationOwls=owls;};
      }
      const old=pet.controlledBy;
      pet.controlledBy=-1;
      return ()=>{if(old===undefined)delete pet.controlledBy;else pet.controlledBy=old;};
    });
  }

  function verifyPetArrivals(trace,hearth,owners) {
    recordFrame=undefined;
    const actors=owners.flatMap(([owner,pets])=>pets.map(actor=>({owner,actor})));
    for(const [index,pet] of trace.pets.entries()){
      const {name,owner,waiting,emerging,lastEmerging,settled}=pet;
      check(waiting?.room===hearth.room&&emerging?.room===hearth.room&&settled?.room===hearth.room&&
        trace.owners[owner]<emerging.time&&waiting.time<emerging.time&&emerging.time<settled.time,
        `${name} waits for ${owner} and then emerges on their destination floor.`);
      check(distance(emerging,hearth)<28&&lastEmerging.y>emerging.y+4&&distance(lastEmerging,settled)<20,
        `${name} comes through the hearth opening and moves onto the floor.`);
      const {owner:player,actor}=actors[index];
      check(distance(player,settled)<125&&
        withExpeditionLayer(game,hearth.room,()=>!game.blocked(settled.x,settled.y,actorRadius(actor),false,false,false,0,0,false,settled)),
        `${name} ends the crossing on clear ground near ${owner}.`);
    }
    check(trace.pets.every(pet=>!pet.darkDuringEmergence),
      'The destination flames stay green until even the last companion has come through.');
    const paws=trace.pets.map(pet=>pet.settled),ownerPoints=owners.map(([owner])=>owner);
    check(paws.every((paw,i)=>[...paws.slice(i+1),...ownerPoints].every(other=>distance(paw,other)>=9)),
      'Arriving pets and explorers have distinct places to stand.' );
  }

  const invited = () => [yes,no].map(player => panel(player)?.querySelector('.npc-dialogue'));
  window.flooQa.invite = () => {
    check(trainPrompt(game,lead).includes('USE FLOO POWDER'),'Ada can walk up to the Main Entry hearth and use Floo Powder.');
    key('KeyE','e');
    check(lead.ui?.flooHearth===source.id,'Keyboard interact opens the existing Floo picker.');
    chooseHearth(lead,destination);
    check(yes.ui?.ownerDevice===yes.device && no.ui?.ownerDevice===no.device,'Invitations belong to each recipient’s device.');
    const dialogs=invited();
    check(dialogs.every(dialog=>dialog?.textContent.includes(lead.name)&&dialog.textContent.includes(destination.name)),
      'Both visible invitations identify the traveller and destination.');
    check(dialogs.every(dialog=>[...dialog.querySelectorAll('.npc-dialogue-choice strong')].some(label=>/^yes\b/i.test(label.textContent)) &&
      [...dialog.querySelectorAll('.npc-dialogue-choice strong')].some(label=>/^no\b/i.test(label.textContent))),
      'Both native invitations offer clearly labeled Yes and No choices.');
    check(dialogs.every(dialog=>/^no\b/i.test(dialog.querySelector('.npc-dialogue-choice.selected strong')?.textContent||'')),
      'Both invitations initially select No.');
    const rects=dialogs.map(dialog=>dialog.getBoundingClientRect());
    check(rects.every(rect=>rect.width>60&&rect.height>40&&rect.left>=0&&rect.right<=innerWidth&&rect.top>=0&&rect.bottom<=innerHeight),
      'Both invitations are visibly framed inside the game viewport.');
    check(rects[0].right<=rects[1].left+1||rects[1].right<=rects[0].left+1||
      rects[0].bottom<=rects[1].top+1||rects[1].bottom<=rects[0].top+1,'Neither invitation overlaps the other.');
    check(distance(yes,initial[1])<.1 && distance(no,initial[2])<.1,
      'Issuing the invitations never moves the recipients.');
    if(!baseline)check([...leadPets,...joiningPets,declinePet].every(pet=>!petPose(pet)),
      'Waiting for replies never sends any pets through the fireplace.');
  };

  const travelling = [[lead,leadPets],[yes,joiningPets]];
  let firstTrip;
  window.flooQa.answer = () => {
    key('Enter');
    check(hasInvitation(yes)&&hasInvitation(no),'The traveller cannot answer either recipient’s prompt.');
    respondWithPad(no,1,'No');
    check(hasInvitation(yes) && distance(no,initial[2])<.1,'Declining leaves Cal in place and leaves Bea’s choice pending.');
    if(!baseline)flooQa.checkMapClearance();
    if(!baseline)firstTrip=startPetTrace('firstTrip',travelling,destination);
    respondWithPad(yes,0,'Yes');
    if(baseline)return;
    const wolf=lead.hunterPet;
    waitFor(()=>petPose(wolf)?.phase==='waiting','After Ada crosses, the wolf waits before appearing in the hearth.');
    check(expeditionRoom(game,lead)===destination.room&&!petPose(declinePet)&&expeditionRoom(game,no)===source.room,
      'The sender arrives ahead of the wolf while Cal and the spider remain in the source room.');
    const waiting=petPose(wolf);
    firstTrip.waitingWolfPixels=Math.max(petPixels(wolf,waiting.actor,waiting.room),petPixels(wolf,wolf,waiting.room));
    check(firstTrip.waitingWolfPixels<12,'The pending wolf is hidden before emerging.');
    waitFor(()=>petPose(wolf)?.phase==='emerging','The wolf begins emerging in the destination opening.');
    update(2);
    const emerging=petPose(wolf);
    check(emerging?.phase==='emerging','The wolf stays visible long enough to walk out of the hearth.');
    firstTrip.emergingWolfPixels=petPixels(wolf,emerging.actor,emerging.room);
    check(firstTrip.emergingWolfPixels>36,'The native renderer draws the wolf walking out of the destination hearth.');
    check(flooFireGreen(game,destination.id),'Green flames continue while the wolf emerges.');
    firstTrip.greenFlamePixels=changedPixels(destination,destination.room,{halfWidth:30,up:37,down:5},()=>{
      const glow=game.trainTest.flooGlow;
      delete game.trainTest.flooGlow;
      return ()=>{game.trainTest.flooGlow=glow;};
    },(before,after,i)=>colorChanged(before,after,i)&&before[i+1]>before[i]+20&&before[i+1]>before[i+2]+10);
    check(firstTrip.greenFlamePixels>26,'The destination fireplace visibly burns green during companion emergence.');
  };

  window.flooQa.finishAnswer = () => {
    if(baseline)update(30);
    else {
      waitFor(()=>firstTrip.pets.every(pet=>pet.settled),'All four sender pets and the accepting player’s owl finish the trip.',70);
      verifyPetArrivals(firstTrip,destination,travelling);
    }
    draw(20);
    check(distance(lead,destination.landing)<76 && distance(yes,destination.landing)<76 && distance(lead,yes)>=19,
      'Ada and Bea arrive at clear, distinct landing points at the destination.');
    check(distance(no,initial[2])<.1 && powder(lead)===2 && powder(no)===3,
      'Cal stays behind and only Ada spends one pinch of powder.');
    check(expeditionRoom(game,lead)===destination.room && expeditionRoom(game,yes)===destination.room && expeditionRoom(game,no)===source.room,
      'The game tracks accepted travellers and the declined explorer on their separate floors.');
    check(renderer.splitViews?.some(pane=>pane.players.length===1&&pane.players[0].id===no.id),
      'The declined explorer keeps a visible split-screen pane.');
    const roomDraws = new Set(), originalDraw = Animator.prototype.draw;
    try {
      Animator.prototype.draw = function(ctx,actor,...args) {
        if (game.players.some(p=>p.id===actor.id)) roomDraws.add(`${actor.id}:${this.liveHeadwearGame?.trainTest?.design.activeRoom}`);
        return originalDraw.call(this,ctx,actor,...args);
      };
      draw();
    } finally {Animator.prototype.draw=originalDraw;}
    check(game.players.every(p=>roomDraws.has(`${p.id}:${expeditionRoom(game,p)}`)),
      'The native renderer draws all three rigs in the proper floor contexts.');
    if(!baseline){
      firstTrip.stayingSpiderPixels=petPixels(declinePet,declinePet,source.room);
      check(no.hunterPet===declinePet&&!petPose(declinePet)&&distance(no,declinePet)<90&&firstTrip.stayingSpiderPixels>36,
        'The declining explorer’s same spider is drawn beside them in their source pane.');
    }

    const beforeNo=xy(no),beforeYes=xy(yes);
    const directionFor=(who,hearth)=>{
      const point=hogwartsLocalPoint(who);
      return [[1,0],[0,1],[-1,0],[0,-1]].find(([x,y])=>[6,12,18,24].every(step=>
        !hogwartsCastleBlocked(hearth.room,point.x+x*step,point.y+y*step,8)));
    };
    const stayDirection=directionFor(no,source),arriveDirection=directionFor(yes,destination);
    check(stayDirection && arriveDirection,'Both players are standing in traversable areas.');
    holdPad(1,...stayDirection,3);
    holdPad(0,...arriveDirection,3);
    check(distance(no,beforeNo)>6 && distance(yes,beforeYes)>6,'Both controllers can still walk on their own floors.');
    if(!baseline)check(no.hunterPet===declinePet&&!petPose(declinePet)&&distance(no,declinePet)<90,
      'The spider continues to follow only Cal after Cal walks away from the fireplace.');
    check(checkpoint?.state.players.length===3 && checkpoint.state.players.every(p=>p.wildLandsRoom===expeditionRoom(game,p)),
      'The automatic travel checkpoint includes all three players and their separate floors.');
    const restored = restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
    check(restored.players.every(player=>{
      const before=game.players.find(q=>q.id===player.id);
      return distance(player,before)<.1 && expeditionRoom(restored,player)===expeditionRoom(game,before) && !player.ui;
    }),
      'Saving and loading preserves each explorer’s position and clears old invitation prompts.');
    draw(4);
  };

  window.flooQa.rejoin = () => {
    park(no,source.approach);
    check(withExpeditionLayer(game,source.room,()=>trainPrompt(game,no)).includes('USE FLOO POWDER'),
      'Cal can independently use the original Main Entry hearth.');
    pressPad(1,3);
    check(no.ui?.flooHearth===source.id,'Controller interact opens Cal’s source fireplace.');
    chooseHearth(no,destination);
    const laterTravelling=[[no,[declinePet]]];
    const laterTrip=baseline?null:startPetTrace('laterTrip',laterTravelling,destination);
    if (hasInvitation(lead)) key('Escape');
    if (hasInvitation(yes)) respondWithPad(yes,0,'No');
    if(baseline)update(30);
    else {
      waitFor(()=>laterTrip.pets.every(pet=>pet.settled),'Cal’s spider finishes the later independent trip.');
      verifyPetArrivals(laterTrip,destination,laterTravelling);
      check([...leadPets,...joiningPets].every(pet=>!petPose(pet)),
        'A trip by Cal never restarts the pets of players already at the destination.');
    }
    draw(20);
    check(distance(no,destination.landing)<76 && powder(no)===2,'Cal can take a later trip and rejoin Ada and Bea.');
    check(game.players.every(player=>expeditionRoom(game,player)===destination.room),'All three now occupy the destination floor.');
    check(!renderer.splitViews || renderer.splitViews.every(pane=>pane.players.some(player=>distance(player,destination.landing)<76)),
      'The cameras remain focused on the reunited explorers.');
  };

  let surfaceTrip;
  const surfaceTravelling=[[lead,leadPets]];
  window.flooQa.reachHomestead = () => {
    park(lead,destination.approach);
    check(withExpeditionLayer(game,destination.room,()=>trainPrompt(game,lead)).includes('USE FLOO POWDER'),
      'Ada can use the Reading Room hearth again after the party reunites.');
    key('KeyE','e');
    chooseHearth(lead,homestead);
    surfaceTrip=startPetTrace('surfaceTrip',surfaceTravelling,homestead);
    respondWithPad(yes,0,'No');
    respondWithPad(no,1,'No');
    const wolf=lead.hunterPet;
    waitFor(()=>petPose(wolf)?.phase==='emerging','The wolf starts emerging from the Homestead fireplace.');
    update(2);
    const pose=petPose(wolf);
    check(pose?.phase==='emerging'&&pose.room===null&&expeditionRoom(game,lead)===null,
      'The wolf emerges after Ada in the open-world map.');
    const pending=leadPets.filter(pet=>pet!==wolf);
    check(pending.every(pet=>petPose(pet)?.phase==='waiting'),'The other pets still wait their turns at Homestead.');
    surfaceTrip.waitingPetPixels=pending.map(pet=>petPixels(pet,pet,homestead.room));
    check(surfaceTrip.waitingPetPixels.every(count=>count<12),
      'The open-world renderer hides the pending tiger, dog, and owl at their eventual landings.');
    surfaceTrip.wolfPixels=petPixels(wolf,pose.actor,pose.room);
    check(surfaceTrip.wolfPixels>36,'The open-world renderer draws the wolf emerging from the Homestead fireplace.');
  };

  window.flooQa.finishHomestead = () => {
    waitFor(()=>surfaceTrip.pets.every(pet=>pet.settled),'All four of Ada’s companions arrive at Wilds Homestead.',70);
    verifyPetArrivals(surfaceTrip,homestead,surfaceTravelling);
    check(expeditionRoom(game,yes)===destination.room&&expeditionRoom(game,no)===destination.room&&
      [...joiningPets,declinePet].every(pet=>!petPose(pet))&&distance(yes,yes.hunterPet)<100&&distance(no,declinePet)<100,
      'Both declining players keep their own companions on the Hogwarts floor.');
  };
}
