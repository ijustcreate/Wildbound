
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root;
const out=process.env.WILDBOUND_TRAIN_SWAP_OUTPUT||fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-train-swap-review-'));
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-train-swap-profile-')));
app.commandLine.appendSwitch('mute-audio');
const deadline=setTimeout(()=>app.exit(2),90000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:760,useContentSize:true,webPreferences:{backgroundThrottling:false,offscreen:true}});
 win.webContents.setAudioMuted(true);
 const errors=[];
 win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 const js=code=>win.webContents.executeJavaScript(code);
 const screenshot=async name=>{await new Promise(r=>setTimeout(r,260));fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());};
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
  await js('wildboundBoot.ready');
  await js(`(async()=>{
   window.requestAnimationFrame=()=>0;
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {trainConductor,interactTrainConductor}=await import('./src/train-conductor.mjs');
   const {trainRouteStations}=await import('./src/train-autostop.mjs');
   const {trainWorld}=await import('./src/train-track.mjs');
   const {trainStudents}=await import('./src/train-students.mjs');
   const {trainTailor}=await import('./src/train-tailor.mjs');
   const {trainLiveryPaint}=await import('./src/train-livery.mjs');
   const {trainCarsForService,railStateFor,withRailService}=await import('./src/railway-dual-service.mjs');
   const {npcDialogueView}=await import('./src/npc-quests.mjs');
   const api=wildboundPolishTest,game=new Game(()=>.42,{deferWorld:true}),hero=game.addPlayer('keyboard','Railway reviewer');
   game.openingBoard=false;game.persist=()=>{};game.onSound=()=>{};
   const checks=[],pass=(value,label)=>{if(!value)throw Error(label);checks.push(label);};
   pass(enterWildLands(game,{persistent:true}).ok,'Enter normal Wild Lands');
   const t=game.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;
   api.game=game;api.show('play');game.spriteLibrary=api.assets.library;
   const renderer=new Renderer(document.querySelector('#game-canvas'),api.assets);api.renderer=renderer;
   function paint(){
    renderer.cameraOverride={x:hero.x,y:hero.y-20,zoom:1.3};renderer.trainScene=null;
    renderer.draw(game,.016);api.heroUI.draw(game,renderer); document.getElementById('loading').classList.add('done');
   }
   function panel(){return api.heroUI.panels.get(hero.id);}
   function choose(action){
    const index=npcDialogueView(game,hero).choices.findIndex(choice=>choice.action===action);
    const button=panel()?.querySelector('[data-action="npc-choice-'+index+'"]');
    if(!button)throw Error('Missing actual native choice '+action);
    button.click();paint();
   }
   const board=service=>withRailService(t,service,()=>{
    const cars=trainCarsForService(t,service),n=trainConductor(game,cars);
    Object.assign(hero,trainWorld(n.car,n.local.x,n.local.y),{trainRide:{...n.ride,service},ui:null,consumeInput:false});
    pass(interactTrainConductor(game,hero,cars),'Board and interact with '+n.name+' on '+service);
   });
   const south=trainCarsForService(t,'A'),north=trainCarsForService(t,'B');
   pass(south.every(car=>trainLiveryPaint(t.design,car).body==='#314d72'),'Native southern locomotive, coaches and caboose are blue');
   pass(north.every(car=>trainLiveryPaint(t.design,car).body==='#9b3546'),'Native northern locomotive, coaches and caboose are scarlet');
   pass(trainStudents(game,south).map(n=>n.id).join(',')==='jasper,anya,pip,brindle','All four Anastasia cast members inhabit the blue Caboose');
   pass(withRailService(t,'B',()=>trainStudents(game,north)).map(n=>n.id).join(',')==='harry,hermione,ron','All Hogwarts students inhabit scarlet train');
   pass(!trainTailor(game,south)&&withRailService(t,'B',()=>trainTailor(game,north)).name==='Agnes Threadwell','Hogwarts tailor appears only aboard scarlet train');
   const junction=trainRouteStations(t).find(s=>s.id==='jungle');
   t.distance=junction.s-420;board('A');paint();
   pass(panel()?.textContent.includes('Iona Reed'),'Native dialogue shows Iona Reed on the blue mainland train');
   choose('stations');choose('stations:B');
   pass(panel()?.textContent.includes('Castle Island'),'Actual northern station option remains selectable from southern train');
   choose('station:B:north-school');
   pass(hero.ui?.node==='transfer-arranged'&&/other line.*Wilds Junction.*arrive in about.*Switch to Track B.*conductor/i.test(panel()?.textContent),'Native confirmation states other line, Junction transfer, first-leg ETA and second conductor');
   pass(t.conductorDestination?.stationId==='jungle'&&!railStateFor(t,'B').conductorDestination,'Only southern train is dispatched to its own Junction');
   window.swapQA={game,hero,t,checks,paint,panel,choose,board,pass};
  })()`);
  await screenshot('southern-transfer-desktop');
  await win.setContentSize(390,844);
  await js(`(()=>{const q=swapQA;q.paint();
   const body=q.panel().querySelector('.npc-dialogue-body'),close=q.panel().querySelector('[data-action="npc-choice-0"]');
   const panel=q.panel().getBoundingClientRect(),row=close.getBoundingClientRect();
   q.pass(body&&row.height>0&&row.left>=panel.left-1&&row.right<=panel.right+1,'Portrait transfer confirmation has a visible close action within the native panel');
  })()`);
  await screenshot('southern-transfer-portrait');
  await win.setContentSize(1200,760);
  await js(`(()=>{const q=swapQA;q.choose('close');q.board('B');q.paint();
   q.pass(q.panel().textContent.includes('Avery Flint')&&q.panel().textContent.includes('Continue to Castle Island'),'North conductor and second-leg choice are visible after physically changing service');
   q.choose('station:B:north-school');
   const northern=q.t.railServiceState.B;
   q.pass(northern.conductorDestination?.stationId==='north-school'&&/arrive in about/.test(northern.conductorSpeech?.text),'Connecting conductor schedules only final leg and reports its independent ETA');
  })()`);
  await screenshot('north-direct-destination');
  const report={checks:await js('swapQA.checks'),muted:win.webContents.isAudioMuted(),errors,out};
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
  if(errors.length)throw Error(errors.join('\\n'));
  clearTimeout(deadline);app.exit(0);
 }catch(error){console.error(error.stack,errors);clearTimeout(deadline);app.exit(1);}
});


