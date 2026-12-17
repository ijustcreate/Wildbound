const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output/camp-navigation');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:850,height:950,useContentSize:true,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadURL('about:blank');w.webContents.debugger.attach('1.3');await w.webContents.debugger.sendCommand('Debugger.enable');await w.webContents.debugger.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.qaContext=ctx,false)'});
  await w.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('window.wildboundBoot.ready');
  await w.webContents.executeJavaScript(`(async()=>{
   const raf=requestAnimationFrame;window.qaRaf=raf;window.requestAnimationFrame=()=>0;await new Promise(raf);
   const ctx=qaContext,g=ctx.game,checks=[],assert=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
   g.players=[];const pads=['Xbox Wireless Controller','Nintendo Switch Pro Controller'].map((id,index)=>({id,index,mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}));
   Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});ctx.previousPads.clear();
   for(const pad of pads){const p=g.addPlayer('pad:'+pad.index),h=ctx.profiles.create('Menu '+pad.index);ctx.profiles.assign(p,h);}
   ctx.show('lobby');ctx.playableLobby.keepSelectedPlayers();
   document.querySelector('.lobby-landing').hidden=true;
   const step=()=>ctx.inputFrame(),release=()=>{pads.forEach(p=>{p.axes.fill(0);p.buttons.forEach(b=>{b.pressed=false;b.value=0})});step()},press=(i,b)=>{release();pads[i].buttons[b]={pressed:true,value:1};step()};
   const d=document.querySelector('#settings-dialog'),id=()=>document.activeElement.id;
   const selected=()=>d.querySelector('[aria-selected=true]').dataset.settingsTab;
   const grid=d.querySelector('#camp-world-grid'),gridHeading=grid.querySelector('summary');
   const actions=d.querySelector('#camp-session-actions');
   assert([...d.querySelectorAll('[role=tab]')].map(tab=>tab.textContent).join(', ')==='Camp, Interface, Graphics, Audio, Controls','Five named Camp tabs');
   assert(!d.querySelector('#reduced-world-resolution')&&!document.querySelector('#progress-save-now,#pause-worlds,#pause-continue-expedition,#pause-continue-wilds'),'Removed controls are absent');
   for(const screen of ['lobby','play'])for(const index of [0,1]){
    const confirm=0,back=1;
    g.phase=screen;g.openingBoard=false;ctx.show(screen);release();press(index,9);release();
    assert(d.open&&d.dataset.ownerDevice==='pad:'+index,'Controller owns Start menu '+screen+' '+index);
    assert(selected()==='camp'&&id()==='resume-button','Pause starts on Resume '+screen+' '+index);
    press(index,13);assert(id()==='pause-difficulty','Difficulty reachable');
    press(index,13);assert(id()==='pause-pvp','PvP reachable');
    assert(d.querySelector('[data-previous-tab]').textContent===(index?'L':'LB')&&d.querySelector('[data-next-tab]').textContent===(index?'R':'RB'),'Bumper prompt uses the opening pad family '+screen+' '+index);
    press(index,4);assert(selected()==='controls','Left bumper wraps from Camp to Controls '+screen+' '+index);
    press(index,5);assert(selected()==='camp','Right bumper wraps back to Camp '+screen+' '+index);
    press(index,5);assert(selected()==='interface'&&id()==='ui-scale','Interface starts on scale');
    press(index,13);assert(id()==='board-size','Board size reachable');
    press(index,13);assert(id()==='event-duration','Interface contains event timing '+screen+' '+index);
    press(index,13);assert(id()==='board-marker-toggle','Board marker reachable '+screen+' '+index);
    press(index,14);assert(!document.activeElement.checked,'Disable board marker '+screen+' '+index);
    press(index,15);assert(document.activeElement.checked,'Enable board marker '+screen+' '+index);
    press(index,13);assert(id()==='controller-prompts','Prompt style reachable');
    grid.open=false;
    press(index,13);assert(document.activeElement===gridHeading,'World Grid heading reachable '+screen+' '+index);
    press(index,13);assert(id()==='close-settings','Collapsed World Grid settings skipped '+screen+' '+index);
    press(index,12);press(index,confirm);assert(grid.open,'Confirm expands World Grid '+screen+' '+index);
    press(index,13);assert(id()==='world-grid-toggle','Grid toggle reachable '+screen+' '+index);
    press(index,13);assert(id()==='world-grid-style','Grid style reachable '+screen+' '+index);
    const style=document.activeElement.value;press(index,15);assert(document.activeElement.value!==style,'Select changes '+screen+' '+index);
    press(index,13);assert(id()==='world-grid-opacity','Opacity reachable '+screen+' '+index);
    const opacity=Number(document.activeElement.value);press(index,14);assert(Number(document.activeElement.value)<opacity,'Range adjusts '+screen+' '+index);
    press(index,13);assert(id()==='close-settings','Done reachable from World Grid '+screen+' '+index);
    press(index,5);assert(selected()==='graphics'&&id()==='fullscreen-button','Graphics opens on its first control '+screen+' '+index);
    press(index,12);assert(document.activeElement.dataset.settingsTab==='graphics','Up reaches active tab '+screen+' '+index);
    press(index,15);assert(document.activeElement.dataset.settingsTab==='audio'&&document.querySelector('#settings-audio').hidden===false,'D-pad right switches tab '+screen+' '+index);
    press(index,13);assert(id()==='sound-toggle','Down enters selected tab '+screen+' '+index);
    press(index,12);press(index,15);assert(document.activeElement.dataset.settingsTab==='controls','D-pad reaches Controls tab '+screen+' '+index);
    press(index,15);assert(document.activeElement.dataset.settingsTab==='camp','D-pad wraps to Camp '+screen+' '+index);
    press(index,15);press(index,15);press(index,13);assert(id()==='fullscreen-button','Down enters Graphics options '+screen+' '+index);
    press(index,13);assert(id()==='outline-width','Outline width reachable');press(index,13);assert(id()==='cel-shading-toggle','Smoothing reachable '+screen+' '+index);
    assert(document.activeElement.classList.contains('menu-focus'),'Visible controller focus '+screen+' '+index);
    press(index,14);assert(!document.activeElement.checked,'Left disables toggle '+screen+' '+index);
    press(index,15);assert(document.activeElement.checked,'Right enables toggle '+screen+' '+index);
    press(index,13);assert(id()==='dynamic-shadows-toggle','Shadows reachable '+screen+' '+index);
    press(index,5);assert(d.querySelector('[data-settings-tab=audio]').getAttribute('aria-selected')==='true','RB reaches Sound '+screen+' '+index);
    assert(id()==='sound-toggle','Sound starts on real setting '+screen+' '+index);press(index,13);assert(id()==='music-volume','Music volume reachable '+screen+' '+index);
    press(index,5);assert(d.querySelector('[data-settings-tab=controls]').getAttribute('aria-selected')==='true','RB reaches Controls '+screen+' '+index);
    d.querySelector('#camp-sensitivity').open=false;const seen=new Set();for(let n=0;n<70;n++){seen.add(id());if(document.activeElement.matches('#camp-sensitivity>summary'))press(index,confirm);if(id()==='close-settings')break;press(index,13);}
    assert(seen.has('controller-layout')&&seen.has('stick-response')&&seen.has('aim-deadzone')&&seen.has('controller-vibration')&&seen.has('close-settings'),'Controls tab navigates to all main inputs and Done '+screen+' '+index);
    press(index,confirm);assert(!d.open&&!ctx.paused,'Done works '+screen+' '+index);release();
    document.querySelector('#pause-button').click();assert(d.open&&d.dataset.ownerDevice==='keyboard','Mouse-opened menu starts with keyboard owner '+screen+' '+index);
    press(index,13);assert(d.dataset.ownerDevice==='keyboard'&&id()==='resume-button','Pad input keeps mouse-opened menu with keyboard owner '+screen+' '+index);
    document.querySelector('#close-settings').click();release();press(index,9);release();press(index,5);press(index,5);
    assert(d.dataset.ownerDevice==='pad:'+index&&id()==='fullscreen-button','Pad reopens and navigates its own menu '+screen+' '+index);
    press(index===0?1:0,13);assert(d.dataset.ownerDevice==='pad:'+index&&id()==='fullscreen-button','Other pad cannot steal owner '+screen+' '+index);
    press(index,13);assert(id()==='outline-width','Outline width reachable');press(index,13);assert(id()==='cel-shading-toggle','Navigate after mouse takeover '+screen+' '+index);
    release();pads[index].axes[1]=1;step();assert(id()==='dynamic-shadows-toggle','Stick moves down '+screen+' '+index);
    const before=document.activeElement.checked;pads[index].buttons[confirm]={pressed:true,value:1};step();assert(document.activeElement.checked!==before,'Confirm works while stick remains held '+screen+' '+index);
    pads[index].buttons[confirm]={pressed:false,value:0};step();await new Promise(r=>setTimeout(r,360));step();assert(id()==='close-settings','Held stick repeats without neutral '+screen+' '+index);
    release();press(index,9);pads[index].buttons[9].pressed=false;pads[index].axes[2]=.5;step();press(index,9);release();assert(d.open,'Right-stick drift does not lock reopening '+screen+' '+index);press(index,back);release();assert(!d.open,'Back closes '+screen+' '+index);
   }
   window.campNavQA={ctx,g,pads,checks,assert,press,release};
  })()`);
  for(const [name,width,height]of [['portrait',850,950],['compact',600,430]]){
   w.setContentSize(width,height);await new Promise(r=>setTimeout(r,120));await w.webContents.executeJavaScript(`(()=>{
    const q=campNavQA;q.press(0,9);q.release();
    const d=document.querySelector('#settings-dialog'),heading=d.querySelector('.settings-heading').getBoundingClientRect(),tabs=d.querySelector('.settings-tabs').getBoundingClientRect(),panel=d.querySelector('.settings-panels').getBoundingClientRect();
    q.assert(heading.bottom<tabs.top&&tabs.bottom<panel.top&&[...d.querySelectorAll('[role=tab]')].every(tab=>tab.scrollWidth<=tab.clientWidth+1),'Tab labels and header have clearance at ${width}x${height}');
   })()`);await w.webContents.executeJavaScript('new Promise(r=>qaRaf(()=>qaRaf(r)))');
   await new Promise(resolve=>setTimeout(resolve,350));
   fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());await w.webContents.executeJavaScript('campNavQA.press(0,1);campNavQA.release()');
  }
  const run=code=>w.webContents.executeJavaScript(code);
  const capture=async name=>{
   await run('new Promise(r=>qaRaf(()=>qaRaf(r)))');
   await w.webContents.capturePage();
   await new Promise(resolve=>setTimeout(resolve,350));
   fs.writeFileSync(path.join(out,name+'.png'),(await w.webContents.capturePage()).toPNG());
  };
  w.setContentSize(1120,850);
  await run('campNavQA.press(0,9);campNavQA.release()');
  for(const name of ['interface','graphics','audio','controls']){
   await run('campNavQA.press(0,5);campNavQA.release()');
   await capture(name);
  }
  await run("campNavQA.assert(document.querySelector('#camp-help').textContent.includes('preset'),'Controls shows layout hint')");
  await run('campNavQA.press(0,1);campNavQA.release()');
  await run(`(()=>{
   const {ctx,g,assert,press,release}=campNavQA;
   press(0,9);release();
   const d=document.querySelector('#settings-dialog'),actions=d.querySelector('#camp-session-actions');

   assert(![...actions.querySelectorAll('button')].some(button=>button.textContent==='Save backups'),'Save backups removed from Camp');
   press(0,12);press(0,12);assert(document.activeElement.id==='pause-dev','Up from tab reaches developer shortcut');
   press(0,0);release();
   const dev=d.querySelector('.game-debug-console');
   assert(dev?.querySelectorAll('.debug-group').length===4&&document.activeElement===dev.querySelector('.debug-close'),'Developer Console groups tools and focuses Close');
   assert(!dev.querySelector('[data-debug=train-test],[data-debug=wild-lands],[data-debug=train-return]'),'Removed dev actions are absent');
   assert(dev.querySelector('[data-debug=performance]')&&dev.querySelector('[data-debug=wild-travel]')&&dev.querySelector('[data-debug=train-repair]'),'Remaining tools are available');
   assert(getComputedStyle(dev.querySelector('[aria-selected=true]')).backgroundColor!==getComputedStyle(dev.querySelector('[aria-selected=false]')).backgroundColor,'Selected developer tab has distinct fill');
   press(0,4);release();assert(document.activeElement.dataset.debugTab==='items','Left bumper wraps to Items');
   press(0,13);press(0,13);press(0,15);
   assert(document.activeElement.dataset.debug==='amount'&&document.activeElement.value==='2','Controller adjusts item amount');
   press(0,12);press(0,12);press(0,15);release();
   assert(document.activeElement.dataset.debugTab==='diagnostics','D-pad wraps to Diagnostics');
   for(const key of ['travel','events','items','diagnostics','travel']){
    press(0,5);release();
    const visible=[...dev.querySelectorAll('.debug-group')].filter(el=>el.getClientRects().length);
    assert(visible.length===1&&visible[0].id==='debug-panel-'+key&&document.activeElement.dataset.debugTab===key,'Only '+key+' visible and focused');
   }
   press(0,13);assert(document.activeElement.dataset.debug==='wild-destination','Enter Travel');
   press(0,13);press(0,13);press(0,0);release();
   assert(dev.querySelector('.debug-status').dataset.error==='true','Tool feedback stays visible in the footer');
   assert(g===ctx.game,'Console feedback keeps the current game');
  })()`);
  await capture('developer-console');
  await run(`(async()=>{
   const {ctx,g,assert,press,release}=campNavQA;
   press(0,1);release();
   assert(!document.querySelector('.game-debug-console')&&ctx.paused,'Controller Back closes the console and leaves Camp open');
   const selected=g.players.map(player=>[player.device,player.profileId,player.name]);
   const quit=document.querySelector('#quit-button');
   assert(quit.textContent==='Save and return to lobby'&&quit.getClientRects().length,'Save and return to lobby is available during play');
   await quit.onclick();
   const lobby=ctx.playableLobby,party=ctx.game.players;
   assert(ctx.screen==='lobby'&&ctx.game!==g&&!ctx.paused,'Return saves and opens a fresh lobby');
   assert(JSON.stringify(party.map(player=>[player.device,player.profileId,player.name]))===JSON.stringify(selected)&&party.every(player=>lobby.state.members.get(player.id)?.spawned),'Both explorers and their controllers remain selected');
   assert(!!localStorage.getItem('wildbound-session'),'Return wrote an expedition checkpoint');
   if(${process.argv.includes('--settings-only')})return;
   const player=party[0];
   const {restoreHunterPet}=await import('./src/hunter-pets.mjs');
   const {LOBBY_FIREPLACE_GOAL:hearth}=await import('./src/lobby-fireplace-ball.mjs');
   player.hunterPet=restoreHunterPet({kind:'tiger',name:'Zizi'});
   Object.assign(lobby.state.members.get(player.id),{x:hearth.x,y:hearth.y+50});
   lobby.update(.3,{});ctx.renderLobby();lobby.draw();
   assert(document.querySelectorAll('.roster-card .hunter-pet-card').length===1&&!document.querySelector('.lobby-pets'),'One companion card stays attached to its player HUD');
  })()`);
  if(!process.argv.includes('--settings-only')){
  await capture('lobby-fireplace-and-hud');
  await run(`(()=>{
   const {ctx,assert}=campNavQA,lobby=ctx.playableLobby,player=ctx.game.players[0];
   lobby.open(player,'difficulty');
   const panel=lobby.nodes.get(player.id),choices=[...panel.querySelectorAll('.difficulty-choice')];
   assert(choices.length===3&&choices.every(row=>{
    const bounds=row.getBoundingClientRect(),copy=row.querySelector('.difficulty-choice-copy').getBoundingClientRect();
    return row.querySelectorAll('.difficulty-points>span').length>=2&&copy.top>=bounds.top&&copy.bottom<=bounds.bottom;
   }),'All difficulty bullets fit inside their cards');
  })()`);
  await capture('difficulty');
  await run(`(()=>{
   const {ctx,assert}=campNavQA,lobby=ctx.playableLobby,player=ctx.game.players[0];
   lobby.close(player);lobby.open(player,'environment');
   const panel=lobby.nodes.get(player.id);
   assert([...panel.querySelectorAll('.expedition-mode strong')].map(label=>label.textContent).join(', ')==='Wildbound, Classic, The Wilds','Expedition displays the three requested choices');
   assert(panel.querySelector('.expedition-final').getAttribute('aria-pressed')==='true','Wildbound is selected by default');
  })()`);
  await capture('expedition');
  await run(`(()=>{
   const {ctx,assert}=campNavQA,lobby=ctx.playableLobby,panel=lobby.nodes.get(ctx.game.players[0].id);
   panel.querySelector('.expedition-classic').click();
   lobby.positionPanels();
   const modes=panel.querySelector('.expedition-modes').getBoundingClientRect(),boundless=panel.querySelector('.expedition-boundless').getBoundingClientRect(),gallery=panel.querySelector('.expedition-starting').getBoundingClientRect(),done=panel.querySelector('.expedition-accept').getBoundingClientRect();
   assert(panel.classList.contains('is-classic')&&modes.bottom<boundless.top&&gallery.bottom<done.top,'Classic options and its map gallery fit beneath the three modes');
  })()`);
  await capture('expedition-classic');
  await run(`(()=>{
   const {ctx,assert}=campNavQA,lobby=ctx.playableLobby,player=ctx.game.players[0];
   lobby.close(player);lobby.openBoardReadyMenu(player);
   const menu=lobby.boardReadyNode;
   assert(menu.querySelector('.board-ready-level strong').textContent==='Wildbound'&&menu.querySelectorAll('.board-ready-player').length===2,'Shared ready check shows Wildbound and both explorers');
   assert(getComputedStyle(menu).borderImageSource.includes('settings-sign-v2.png')&&getComputedStyle(menu.querySelector('.board-ready-confirm')).backgroundImage.includes('accept-v1.png'),'Ready check uses the illustrated frame and confirm control '+getComputedStyle(menu).borderImageSource+' '+getComputedStyle(menu.querySelector('.board-ready-confirm')).backgroundImage);
  })()`);
  await capture('board-ready');
  w.setContentSize(600,430);
  await run(`(()=>{
   const {ctx,assert}=campNavQA,lobby=ctx.playableLobby,menu=lobby.boardReadyNode;
   for(let i=2;i<4;i++){const p=ctx.game.addPlayer('pad:'+i,'Explorer '+i),h=ctx.profiles.create(p.name);ctx.profiles.assign(p,h);}
   lobby.keepSelectedPlayers();lobby.syncBoardReadyMenu();
   menu.querySelector('.board-ready-back').scrollIntoView({block:'nearest'});
   const frame=menu.getBoundingClientRect(),back=menu.querySelector('.board-ready-back').getBoundingClientRect();
   assert(menu.querySelectorAll('.board-ready-player').length===4&&frame.bottom<=innerHeight&&back.bottom<=frame.bottom,'Four-player ready check keeps the back action reachable in a compact window');
  })()`);
  await capture('board-ready-compact');
  }
  const checks=await w.webContents.executeJavaScript('campNavQA.checks');if(errors.length)throw Error(errors.join('\n'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks,rendererErrors:errors},null,2));console.log(JSON.stringify({checks:checks.length,rendererErrors:errors}));app.exit(0);
 }catch(e){console.error(e,errors);console.error(await w.webContents.executeJavaScript('JSON.stringify({active:document.activeElement.outerHTML.slice(0,500),owner:document.querySelector("#settings-dialog").dataset.ownerDevice})'));app.exit(1)}
});
