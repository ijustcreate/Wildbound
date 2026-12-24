const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output',process.env.WILDBOUND_CAPTURE_LABEL||'multiplayer-view-options');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-view-options-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const deadline=setTimeout(()=>app.exit(2),180000);
 const run=s=>win.webContents.executeJavaScript(s);const cap=async name=>{await new Promise(r=>setTimeout(r,160));fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());};
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await run('wildboundBoot.ready');await run('new Promise(resolve=>{const check=()=>document.querySelector("#loading.done")?resolve():setTimeout(check,100);check()})');
  await run('('+setup.toString()+')()');
  await run('wideQA.settings()');await cap('gameplay-options');
  await run('wideQA.vertical()');await cap('fixed-vertical');
  await run('wideQA.horizontal()');await cap('fixed-horizontal');
  await run('wideQA.rooms()');
  await run('wideQA.fallback()');await cap('three-player-fallback');
  await run('wideQA.together()');await cap('shared-screen');
  await run('wideQA.askTravel()');await cap('party-travel-vote');
  await run('wideQA.declineTravel()');await run('wideQA.acceptTravel()');await cap('party-storage-arrival');
  await run('wideQA.returnTravel()');
  await run('wideQA.staleTravel()');
  const report=await run('wideQA.report()');fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors,base,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...report,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);try{await cap('failure')}catch{}app.exit(1)}finally{clearTimeout(deadline)}
});
async function setup(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 Object.defineProperty(navigator,'getGamepads',{value:()=>[null,{index:1,id:'Fixture controller',buttons:Array.from({length:16},()=>({pressed:false,value:0})),axes:[0,0,0,0],connected:true}]});
 const api=window.wildboundPolishTest,{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs'),{saveCameraSettings,CAMERA_DEFAULTS}=await import('./src/multiplayer-camera.mjs'),{multiplayerViewMode}=await import('./src/multiplayer-view-setting.mjs');
 saveCameraSettings({...CAMERA_DEFAULTS,enabled:true,dynamicSplit:true,reducedMotion:true});
 const game=new Game(()=>.5),a=game.addPlayer('keyboard','Rowan'),b=game.addPlayer('pad:1','Thistle');game.start();
 Object.assign(game,generateWorld(42,'forest'),{seed:42,environment:'forest',generatedEnvironment:'forest',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[],spriteLibrary:api.assets.library});
 game.persist=()=>{};game.onSound=()=>{};api.game=game;api.show('play');
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,api.assets);renderer.setDynamicShadows(false);api.renderer=renderer;
 const checks=[],geometry=[],ok=(v,label)=>{if(!v)throw Error(label);checks.push(label);};
 const step=(n=1)=>{for(let i=0;i<n;i++){renderer.draw(game,.1);api.heroUI.draw(game,renderer);}};
 const mode=value=>{const setting=document.querySelector('#multiplayer-view-mode');setting.value=value;setting.dispatchEvent(new Event('change',{bubbles:true}));ok(multiplayerViewMode()===value,'Gameplay menu accepts and saves '+value);};
 const put=(p,x,y)=>Object.assign(p,{room:null,x,y,ui:null,swimming:false});
 const pane=p=>renderer.splitViews?.find(c=>c.players.some(q=>q.id===p.id));
 const own=(axis)=>{ok(renderer.splitViews?.length===2,'Two distinct panes');ok(pane(a).centroid[axis]<pane(b).centroid[axis],'Stable roster ownership along '+axis);};
 window.wideQA={
 settings(){ok(multiplayerViewMode()==='dynamic','Fresh profile defaults Dynamic');api.pause(undefined,'keyboard');document.querySelector('[data-settings-tab=gameplay]').click();ok(!document.querySelector('[data-settings-panel=gameplay]').hidden,'Gameplay tab opens');ok(document.querySelector('#multiplayer-view-mode').options.length===4,'Four player view preferences');},
 vertical(){api.resume();ok(!document.querySelector('#settings-dialog').open,'Settings closes after resume with connected controller fixture');put(a,420,420);put(b,400,400);mode('vertical');step(12);own('x');put(a,380,380);put(b,410,410);step(12);own('x');},
 horizontal(){mode('horizontal');step(12);own('y');put(a,400,450);put(b,400,390);step(12);own('y');ok(Math.abs(pane(a).w-renderer.viewport.w)<1,'Horizontal panes span width');},
 rooms(){game.portal(a);const d=game.portals.find(p=>p.owner===a.id);put(a,d.x,d.y);game.enterRoom(a,d);step(7);const h=document.querySelector('#hero-overlays').getBoundingClientRect(),r=api.heroUI.panels.get(a.id).getBoundingClientRect();ok(r.bottom<=h.top+h.height/2,'Storage remains in Player 1 top half');ok(renderer.uiPlayArea.y>.72,'Remaining player view centers in lower half');const setting=document.querySelector('#multiplayer-view-mode');setting.value='together';setting.dispatchEvent(new Event('change',{bubbles:true}));ok(multiplayerViewMode()==='horizontal'&&/Reunite/.test(document.querySelector('#multiplayer-view-help').textContent),'Existing separate rooms require reunification before Shared screen only');game.leaveRoom(a);step(4);},
 fallback(){put(a,420,420);put(b,400,400);const c=game.addPlayer('pad:2','Clover');put(c,440,410);step(18);ok(!renderer.splitViews,'Three players fall back to dynamic and merge');put(c,2000,1500);step(12);ok(renderer.splitViews?.length>1,'Three players dynamically split when far apart');game.players=game.players.filter(p=>p!==c);put(a,420,420);put(b,400,400);step(12);own('y');},
 together(){mode('together');step(15);ok(!renderer.splitViews,'Shared screen only remains a single view');ok(renderer.cameraOwnerIds.length===2,'Both players own shared camera');ok(game.multiplayerViewBounds.w>0,'Shared movement viewport recorded');const span=game.multiplayerViewBounds.w/CAMERA_DEFAULTS.minZoom-2*CAMERA_DEFAULTS.padding,blocked=game.blocked,scenery=game.scenery;game.blocked=()=>false;game.scenery=[];put(a,270,820);put(b,270+span-45,820);const start=b.x;try{for(let i=0;i<32;i++)game.update(.05,{'pad:1':{x:1}});ok(b.x>start+20,'Held controller movement approaches shared boundary');ok(b.x-a.x<=span+.01,'Held controller movement stops at readable shared-screen edge');const edge=b.x;for(let i=0;i<12;i++)game.update(.05,{'pad:1':{x:1,dodge:true}});ok(Math.abs(b.x-edge)<.1,'Held dash cannot leave the shared screen');for(let i=0;i<12;i++)game.update(.05,{'pad:1':{x:-1}});ok(b.x<edge-10,'Player can move freely back toward partner');}finally{game.blocked=blocked;game.scenery=scenery;}step(10);ok(!renderer.splitViews,'Boundary movement never splits the shared camera');},
 askTravel(){put(a,400,400);put(b,430,400);const blocked=game.blocked;game.blocked=()=>false;game.portal(a);game.blocked=blocked;const d=game.portals.find(p=>p.owner===a.id);if(!d){game.portal(a);};const door=game.portals.find(p=>p.owner===a.id);put(a,door.x,door.y);game.enterRoom(a,door);step(5);ok(a.room===null&&b.room===null,'Actual portal waits before anyone enters');ok(a.ui?.partyTravel&&b.ui?.partyTravel,'Both players receive travel prompts');const panel=api.heroUI.panels.get(b.id);ok(panel?.textContent.includes('Yes, travel together')&&panel.textContent.includes('No, stay here'),'Real native dialogue renders both vote choices');},
 declineTravel(){game.inventoryAction(b,'choice:1');step(3);ok(!a.ui&&!b.ui&&a.room===null&&b.room===null,'Player 2 No cancels both travel and prompt');},
 acceptTravel(){const door=game.portals.find(p=>p.owner===a.id);game.enterRoom(a,door);game.inventoryAction(b,'choice:0');step(8);ok(a.room===door.id&&b.room===door.id,'Player 2 Yes arrives with Player 1 in same private room');ok(!renderer.splitViews,'Approved travel keeps no-split mode intact');},
 returnTravel(){game.leaveRoom(a);step(2);ok(a.ui?.partyTravel&&b.ui?.partyTravel,'Return portal requests consent');game.inventoryAction(b,'choice:1');ok(a.room&&a.room===b.room,'Declining return leaves everyone inside');game.leaveRoom(a);game.inventoryAction(b,'choice:0');step(8);ok(!a.room&&!b.room&&!renderer.splitViews,'Approved return brings both players back without splitting');},
 staleTravel(){put(a,400,400);put(b,430,400);const blocked=game.blocked;game.blocked=()=>false;game.portal(a);game.blocked=blocked;const door=game.portals.find(p=>p.owner===a.id);put(a,door.x,door.y);game.enterRoom(a,door);ok(a.ui?.partyTravel&&b.ui?.partyTravel,'Pending unanimous vote before roster removal');const origin=[a.x,a.y];game.players=game.players.filter(p=>p!==b);game.update(0,{});step(4);ok(!a.ui&&!a.room&&a.x===origin[0]&&a.y===origin[1],'Removed voter cancels stale prompt without committing travel');game.players.push(b);},
 report(){return {checks,geometry}}
 };
}
