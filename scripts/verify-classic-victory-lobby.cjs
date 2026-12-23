const {app,BrowserWindow}=require('electron'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output','classic-victory-lobby-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(out,'profile'));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1100,height:750,webPreferences:{backgroundThrottling:false,offscreen:true}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});w.webContents.on('render-process-gone',(_,d)=>errors.push(JSON.stringify(d)));
 const js=code=>w.webContents.executeJavaScript(code),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async code=>{for(let i=0;i<100;i++){if(await js(code))return;await wait(100);}throw Error('Timed out: '+code);};
 try{
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await js('window.wildboundBoot.ready');await until('!!window.wildboundPolishTest');
  const result=[];
  for(const count of [1,2]){
   const begin=await js(`(async()=>{
    const mount=window.wildboundPolishTest;await window.showcase('game');const g=mount.game,profiles=mount.profiles;
    g.players=g.players.slice(0,${count});g.houseWorldsEnabled=false;g.openingBoard=false;g.bloom=3;g.enemies=[];g.event=null;
    const {startClassicVictoryRecord}=await import('./src/classic-victory-lobby.mjs');startClassicVictoryRecord(g);
    for(const [i,p]of g.players.entries()){const h=profiles.create('Victory QA ${count} '+i);profiles.assign(p,h);p.inventory=[{type:'stick',qty:5+i}];p.coins=57+i;p.progress=48;p.room=null;p.x=800+i*20;p.y=850;p.hp=p.maxHp;}
    const check=(v,m)=>{if(!v)throw Error(m);};
    for(let i=0;i<100&&g.phase==='play';i++)g.update(.05,{keyboard:{interact:true}});
    check(g.phase==='sealing','hold interact did not enter sealing');
    while(g.phase==='sealing')g.update(.05,{});
    const {saveSession}=await import('./src/session.mjs');
    window.classicQA={won:g,checkpoint:JSON.parse(JSON.stringify(saveSession(g))),ids:g.players.map(p=>p.profileId),prizes:structuredClone(g.victoryRewards),check};
    return {rewardCount:g.victoryRewards.filter(Boolean).length,party:g.players.length};
   })()`);
   await until('window.wildboundPolishTest.screen==="lobby" && document.querySelector("#victory-results").open');
   const report=await js(`(()=>{
    const {check,ids,prizes}=classicQA,{game,lobby}= {game:wildboundPolishTest.game,lobby:wildboundPolishTest.playableLobby};
    check(game.phase==='lobby','actual phase is not lobby');
    check(document.querySelector('#lobby').classList.contains('active'),'lobby not visible');
    check(game.players.map(p=>p.profileId).join()===ids.join(),'selected explorers lost');
    check(game.players.every((p,i)=>p.inventory.some(item=>item?.type==='stick'&&item.qty===5+i)&&p.coins===57+i),'return lost inventory or coins');
    check(JSON.stringify(game.lobbyVictoryRewards)===JSON.stringify(prizes),'wrong rewards');
    check(game.players.every(p=>lobby.state.members.get(p.id)?.spawned&&lobby.interactionFor(p)?.id==='victory-chest'),'party did not arrive at a reachable chest');
    check(document.querySelector('#victory-continue').textContent==='Return to lobby','wrong report destination');
    return {phase:game.phase,screen:wildboundPolishTest.screen,party:game.players.length,prizes:game.lobbyVictoryRewards.length};
   })()`);
   fs.writeFileSync(path.join(out,'victory-report-'+count+'.png'),(await w.webContents.capturePage()).toPNG());
   await js('document.querySelector("#victory-continue").click()');await wait(150);
   const claim=await js(`(()=>{
    const {check,prizes}=classicQA,g=wildboundPolishTest.game,lobby=wildboundPolishTest.playableLobby,p=g.players.at(-1);
    lobby.update(.05,{});lobby.update(.05,{[p.device]:{lobbyInteract:true}});
    check(p.ui?.storage==='victory'&&g.storageFor(p)===g.lobbyVictoryRewards,'actual interact did not open shared lobby chest');
    check(g.players.filter(q=>q.ui).length===1,'wrong inventory owner');
    wildboundPolishTest.heroUI.draw(g,wildboundPolishTest.renderer);
    const panel=wildboundPolishTest.heroUI.panels.get(p.id);
    check(!panel.querySelector('.victory-loot-actions'),'restart/return actions shown inside lobby');
    const button=Array.from(panel.querySelectorAll('button')).find(b=>b.textContent==='Loot all');check(button,'loot all missing');button.click();
    check(!g.lobbyVictoryRewards.some(Boolean),'loot not claimed');
    check(prizes.every(item=>p.inventory.some(x=>x?.type===item.type)),'treasure missing in backpack');
    return {claimed:prizes.length,owner:p.name};
   })()`);
   fs.writeFileSync(path.join(out,'lobby-chest-'+count+'.png'),(await w.webContents.capturePage()).toPNG());
   await js(`(async()=>{
    const mount=wildboundPolishTest,{restoreSession}=await import('./src/session.mjs'),next=restoreSession(classicQA.checkpoint);
    mount.profiles.reconcileCheckpoint(next);mount.game=next;mount.show('play');
   })()`);
   await until('wildboundPolishTest.screen==="lobby" && document.querySelector("#victory-results").open');
   const duplicate=await js(`(()=>{const g=wildboundPolishTest.game;classicQA.check(!g.lobbyVictoryRewards.some(Boolean),'stale checkpoint duplicated reward');document.querySelector('#victory-continue').click();return true;})()`);
   result.push({count,begin,report,claim,duplicate});
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({out,result,errors}));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
});
