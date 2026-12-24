const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),base=process.env.WILDBOUND_VERIFY_APP||root,out=path.join(root,'test-output',process.env.WILDBOUND_CAPTURE_LABEL||'coop-wide-views');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-coop-wide-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1200,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});const deadline=setTimeout(()=>app.exit(2),180000);
 const run=s=>win.webContents.executeJavaScript(s);const cap=async name=>{await new Promise(r=>setTimeout(r,160));fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());};
 try{
  await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});await run('wildboundBoot.ready');await run('new Promise(resolve=>{const check=()=>document.querySelector("#loading.done")?resolve():setTimeout(check,100);check()})');
  await run('('+setup.toString()+')()');
  await run('wideQA.split()');await cap('two-player-wide-camera');
  await run('wideQA.roomOne()');await cap('one-private-room');
  await run('wideQA.roomTwo()');await cap('two-private-rooms');
  win.setContentSize(820,540);await new Promise(r=>setTimeout(r,250));await run('wideQA.checkRooms("compact")');await cap('two-private-rooms-compact');
  win.setContentSize(1200,760);await new Promise(r=>setTimeout(r,250));await run('wideQA.exitAndRejoin()');await cap('reunited-world');
  const report=await run('wideQA.report()');fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...report,errors,base,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({...report,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);try{await cap('failure')}catch{}app.exit(1)}finally{clearTimeout(deadline)}
});
async function setup(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const api=window.wildboundPolishTest,{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs'),{saveCameraSettings,CAMERA_DEFAULTS,cameraFit}=await import('./src/multiplayer-camera.mjs');
 saveCameraSettings({...CAMERA_DEFAULTS,enabled:true,dynamicSplit:true,reducedMotion:true});
 const game=new Game(()=>.5),a=game.addPlayer('keyboard','Rowan'),b=game.addPlayer('pad:1','Thistle');game.start();
 Object.assign(game,generateWorld(42,'forest'),{seed:42,environment:'forest',generatedEnvironment:'forest',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[],spriteLibrary:api.assets.library});
 game.persist=()=>{};game.onSound=()=>{};api.game=game;api.show('play');
 const canvas=document.getElementById('game-canvas'),renderer=new Renderer(canvas,api.assets);renderer.setDynamicShadows(false);api.renderer=renderer;
 const host=document.getElementById('hero-overlays'),checks=[],geometry=[];
 const ok=(condition,label,detail)=>{if(!condition)throw Error(label+' '+JSON.stringify(detail));checks.push(label);};
 const step=(n=1)=>{for(let i=0;i<n;i++){renderer.draw(game,.1);api.heroUI.draw(game,renderer);}};
 const rect=node=>{const {left,right,top,bottom,width,height}=node.getBoundingClientRect();return {left,right,top,bottom,width,height}};
 const put=(p,x,y)=>Object.assign(p,{room:null,x,y,ui:null,swimming:false});
 const pane=p=>renderer.splitViews?.find(c=>c.players.some(q=>q.id===p.id));
 const oldExpected=p=>{const c=pane(p);return cameraFit(c.players,c.safe,c.safe,{...CAMERA_DEFAULTS,gameplayScale:true}).zoom*.75};
 const enter=p=>{game.portal(p);const door=game.portals.find(d=>d.owner===p.id);p.x=door.x;p.y=door.y;game.enterRoom(p,door);ok(p.room===door.id,'Real portal and storage entry for '+p.name);};
 const checkStorage=(p,label)=>{
  const h=rect(host),panel=api.heroUI.panels.get(p.id),r=rect(panel),v=rect(panel.querySelector('canvas.room-view')),left=p===a;
  ok(panel.classList.contains('private-storage-room'),'Actual private room '+label);
  ok(r.width>Math.min(420,h.width*.32)+1,'Room is wider than old cap '+label,{r,h});
  ok(left?r.right<h.left+h.width/2:r.left>h.left+h.width/2,'Room remains on its own half '+label,{r,h});
  ok(r.top>=h.top&&r.bottom<=h.bottom&&v.width>0&&v.height>0,'Fully contained room canvas '+label,{r,v,h});
  ok(Number(panel.querySelector('canvas.room-view').dataset.worldZoom)>0,'Room camera is scaled to canvas '+label);
  geometry.push({label,panel:r,canvas:v,viewport:h});
 };
 window.wideQA={
 split(){put(a,250,300);put(b,1450,300);step(8);ok(renderer.splitViews?.length===2,'Actual two-player renderer split');for(const p of [a,b]){const c=pane(p),expected=oldExpected(p);ok(Math.abs(c.camera.zoom-expected)<.005,'Settled pane zoom is exactly 75% of prior gameplay framing for '+p.name,{zoom:c.camera.zoom,expected});geometry.push({label:p.name+' split',zoom:c.camera.zoom,expected});}ok(pane(a).centroid.x<pane(b).centroid.x,'Left/right ownership intact');},
 roomOne(){enter(a);step(3);checkStorage(a,'one open');ok(renderer.uiPlayArea.width>.49&&renderer.uiPlayArea.x>.68,'Outdoor camera preserves remaining half',{area:renderer.uiPlayArea});},
 roomTwo(){enter(b);step(3);checkStorage(a,'both open left');checkStorage(b,'both open right');const ar=rect(api.heroUI.panels.get(a.id)),br=rect(api.heroUI.panels.get(b.id));ok(ar.right<br.left,'Both room views leave central gap');},
 checkRooms(label){step(2);checkStorage(a,label+' left');checkStorage(b,label+' right');},
 exitAndRejoin(){game.leaveRoom(a);game.leaveRoom(b);put(a,400,400);put(b,425,405);step(18);ok(!renderer.splitViews,'Returning to nearby world merges naturally');ok(Math.abs(renderer.camera.zoom-1)<.03,'Merged world returns to the normal walking zoom',{camera:renderer.camera});ok(!api.heroUI.panels.has(a.id)&&!api.heroUI.panels.has(b.id),'Both storage panels close on exit');},
 report(){return {checks,geometry}}
 };
}
