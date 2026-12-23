if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...process.argv.slice(2)],{env,encoding:'utf8',timeout:240000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron'),path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_TEST_TARGET||process.env.WILDBOUND_VERIFY_APP||root,baseline=process.argv.includes('--baseline'),phone=process.argv.includes('--phone'),split=process.argv.includes('--split'),out=path.join(root,'test-output','victory-chest-ui-'+(baseline?'baseline':'candidate')+(phone?'-phone':split?'-split':'')+'-'+Date.now());
fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(out,'profile'));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:phone?430:1100,height:phone?800:750,webPreferences:{backgroundThrottling:false,offscreen:true}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});w.webContents.on('render-process-gone',(_,d)=>errors.push(JSON.stringify(d)));
 const js=code=>w.webContents.executeJavaScript(code),wait=ms=>new Promise(r=>setTimeout(r,ms));
 const until=async code=>{for(let i=0;i<100;i++){if(await js(code))return;await wait(100);}throw Error('Timed out: '+code);};
 try{
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await js('window.wildboundBoot.ready');await until('!!window.wildboundPolishTest');
  const result=[];
  for(const count of (phone?[1]:split?[2]:[1,2])){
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
   const opened=await js(`(()=>{
    const {check,prizes}=classicQA,g=wildboundPolishTest.game,lobby=wildboundPolishTest.playableLobby,p=g.players.at(-1);
    lobby.update(.05,{});lobby.update(.05,{[p.device]:{lobbyInteract:true}});
    check(p.ui?.storage==='victory'&&g.storageFor(p)===g.lobbyVictoryRewards,'actual interact did not open shared lobby chest');
    check(g.players.filter(q=>q.ui).length===1,'wrong inventory owner');
    wildboundPolishTest.heroUI.draw(g,wildboundPolishTest.renderer);
    const panel=wildboundPolishTest.heroUI.panels.get(p.id);
    check(!panel.querySelector('.victory-loot-actions'),'restart/return actions shown inside lobby');
    const view=()=>{const chest=panel.querySelector('.storage-container[data-container=chest]'),pack=panel.querySelector('.storage-container[data-container=pack]'),a=chest.getBoundingClientRect(),b=pack.getBoundingClientRect(),outer=panel.getBoundingClientRect(),clip=panel.querySelector('.storage-containers').getBoundingClientRect();return {chestTop:a.top,chestBottom:a.bottom,packTop:b.top,packBottom:b.bottom,panelBottom:outer.bottom,clipBottom:clip.bottom,chestCells:chest.querySelectorAll('.storage-slots button').length,packCells:pack.querySelectorAll('.storage-slots button').length,packCellsFullyVisible:[...pack.querySelectorAll('.storage-slots button')].every(cell=>{const c=cell.getBoundingClientRect();return c.left>=b.left-1&&c.right<=b.right+1&&c.bottom<=b.bottom+1&&c.bottom<=clip.bottom+1;}),packCapacity:pack.querySelector('.storage-capacity').textContent};};const geometry=view();
    if(!${baseline}){check(geometry.chestCells===8,'reward chest should show one compact row');check(geometry.packCells===32&&geometry.packCellsFullyVisible,'32 real backpack cells fully visible');check(geometry.packTop>=geometry.chestBottom-2&&geometry.packBottom<=geometry.clipBottom+1,'backpack stacked below and fully visible');check(geometry.packCapacity.includes('/ 32'),'honest backpack capacity');g.inventoryAction(p,'down');check(p.ui.panel==='pack','controller down crosses compact reward row');g.inventoryAction(p,'up');check(p.ui.panel==='chest','controller up returns to chest');}
    return geometry;
   })()`);
   await wait(350);fs.writeFileSync(path.join(out,'open-chest-'+count+'.png'),(await w.webContents.capturePage()).toPNG());

   let splitGeometry=null;
   if(split){
    splitGeometry=await js(`(()=>{const {game,heroUI,renderer,playableLobby:lobby}=wildboundPolishTest,other=game.players[0];lobby.update(.05,{});lobby.update(.05,{[other.device]:{lobbyInteract:true}});if(game.players.filter(p=>p.ui?.storage==='victory').length!==2)throw Error('both players cannot open shared chest');heroUI.draw(game,renderer);return game.players.map(p=>{const panel=heroUI.panels.get(p.id),clip=panel.querySelector('.storage-containers').getBoundingClientRect(),pack=panel.querySelector('.storage-container[data-container=pack]'),cells=[...pack.querySelectorAll('.storage-slots button')];if(cells.length!==32||cells.some(c=>c.getBoundingClientRect().bottom>clip.bottom+1))throw Error('split backpack clipped '+p.name);return {owner:p.name,packCells:cells.length,clipBottom:clip.bottom,packBottom:pack.getBoundingClientRect().bottom};});})()`);
    await wait(350);fs.writeFileSync(path.join(out,'both-chests.png'),(await w.webContents.capturePage()).toPNG());
   }
   const claim=await js(`(()=>{const {check,prizes}=classicQA,g=wildboundPolishTest.game,p=g.players.at(-1);wildboundPolishTest.heroUI.draw(g,wildboundPolishTest.renderer);const panel=wildboundPolishTest.heroUI.panels.get(p.id);const full=p.inventory; if(!${baseline}){const before=structuredClone(g.lobbyVictoryRewards);p.inventory=Array.from({length:32},()=>({type:'stick',qty:99}));g.inventoryAction(p,'lootAll');check(JSON.stringify(before)===JSON.stringify(g.lobbyVictoryRewards),'full inventory must not lose chest rewards');p.inventory=full;wildboundPolishTest.heroUI.draw(g,wildboundPolishTest.renderer);}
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
   result.push({count,begin,report,opened,splitGeometry,claim,duplicate});
  }
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));if(errors.length)throw Error(errors.join('\n'));console.log(JSON.stringify({out,result,errors}));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}
});
