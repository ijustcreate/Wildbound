if(!process.versions.electron){
 const path=require('node:path'),{spawnSync}=require('node:child_process');
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const result=spawnSync(path.resolve(__dirname,'../node_modules/electron/dist/electron.exe'),[__filename,'--mute-audio'],{env,encoding:'utf8',timeout:120000,windowsHide:true});
 process.stdout.write(result.stdout||'');process.stderr.write(result.stderr||'');
 if(result.error)console.error(result.error);process.exit(result.status??1);
}
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output/portrait-hud');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:390,height:844,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 win.webContents.on('console-message',(e)=>console.log(e.message));const timer=setTimeout(()=>app.exit(1),90000);
 try{
 await win.loadURL('about:blank');const dbg=win.webContents.debugger;dbg.attach('1.3');await dbg.sendCommand('Debugger.enable');
 await dbg.sendCommand('Debugger.setBreakpointByUrl',{urlRegex:'src/debug-tools\\.mjs$',lineNumber:3,condition:'(window.hudQA=ctx,false)'});
 await win.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
 await win.webContents.executeJavaScript(`(()=>{const c=hudQA,g=c.game;const s=document.querySelector('#touch-input-mode');s.value='on';s.dispatchEvent(new Event('change'));g.players=[];g.addPlayer('keyboard','Thistle');g.phase='lobby';c.show('lobby');document.querySelector('.lobby-landing').hidden=true;c.playableLobby.reset();c.playableLobby.sync();for(const m of c.playableLobby.state.members.values())Object.assign(m,{spawned:true,panel:null});c.inputFrame();})()`);
 const report=[];
 const preview=await win.webContents.executeJavaScript(`(async()=>{
  const {drawBoardDirection}=await import('./src/homestead-board-art.mjs');
  const toggle=document.querySelector('#settings-interface #board-marker-toggle');
  if(!toggle.checked)throw Error('Marker must default on');
  const canvas=document.createElement('canvas'),sheet=document.createElement('canvas');
  canvas.width=canvas.height=160;sheet.width=8*50;sheet.height=50;
  const ctx=canvas.getContext('2d'),r={ctx,camera:{x:0,y:0,zoom:1}};
  function draw(x,y){
   ctx.fillStyle='#415937';ctx.fillRect(0,0,160,160);
   r.playHudBounds=[];
   drawBoardDirection(r,{x,y,w:0,h:0,surfaceHeight:0},160,160);
   return r.playHudBounds[0];
  }
  if(draw(0,0))throw Error('Visible board has marker');
  toggle.click();
  if(draw(500,0)||(await import('./src/board-marker-setting.mjs?off')).boardMarkerEnabled)throw Error('Marker off failed');
  toggle.click();
  if(!(await import('./src/board-marker-setting.mjs?on')).boardMarkerEnabled)throw Error('Marker on failed');
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a),b=draw(dx*500,dy*500);
   const data=ctx.getImageData(b.x,b.y,50,50).data;
   let gold=0;
   for(let j=0;j<data.length;j+=4){
    if(data[j]<230||data[j+1]<170||data[j+2]>110)continue;
    const x=j/4%50-24.5,y=Math.floor(j/200)-24.5;
    if(x*dx+y*dy<9)throw Error('Arrow off course '+i);
    gold++;
   }
   if(gold<15)throw Error('Missing arrow '+i);
   sheet.getContext('2d').drawImage(canvas,b.x,b.y,50,50,i*50,0,50,50);
  }
  return sheet.toDataURL().split(',')[1];
 })()`);
 fs.writeFileSync(path.join(out,'marker.png'),Buffer.from(preview,'base64'));
 for(const [w,h] of [[390,844],[320,568],[844,390]]){
 win.setContentSize(w,h);await new Promise(r=>setTimeout(r,500));
 report.push(await win.webContents.executeJavaScript(`(()=>{const r=document.querySelector('#roster .roster-card').getBoundingClientRect();if(${h}>${w}&&r.top>20)throw Error('Lobby card too low '+r.top);return {phase:'lobby',w:${w},h:${h},top:r.top};})()`));
 fs.writeFileSync(path.join(out,'lobby-'+w+'.png'),(await win.webContents.capturePage()).toPNG());
 }
 await win.webContents.executeJavaScript(`(async()=>{const c=hudQA;const {enterWildLands}=await import('./src/wild-lands.mjs');c.renderer=new c.Renderer(document.querySelector('#game-canvas'),c.assets);enterWildLands(c.game,{persistent:true,homeStart:true});c.show('play');c.inputFrame();})()`);
 for(const [w,h] of [[390,844],[320,568],[844,390]]){
 win.setContentSize(w,h);await new Promise(r=>setTimeout(r,700));
 report.push(await win.webContents.executeJavaScript(`(async()=>{const c=hudQA,r=c.renderer;const {drawTrainToast}=await import('./src/train-toast.mjs');const {portraitTouchHudBottom}=await import('./src/play-hud-bounds.mjs');r.resize();r.playHudBounds=[];drawTrainToast(r,r.viewport.w,r.viewport.h,'The mist stops at the garden gate. Something in the house wants to play.');const toast=r.playHudBounds.find(b=>b.kind==='train-toast'),top=portraitTouchHudBottom(r,r.viewport.h);if(!toast)throw Error('Missing notice');if(top!==null&&toast.y<top)throw Error('Notice overlaps HUD');return {phase:'play',w:${w},h:${h},top,toast};})()`));
 report.push(await win.webContents.executeJavaScript(`(async()=>{const r=hudQA.renderer,{drawBoardDirection}=await import('./src/homestead-board-art.mjs'),{touchHudClearance,portraitTouchHudBottom}=await import('./src/play-hud-bounds.mjs');const w=r.viewport.w,h=r.viewport.h,bottom=h-touchHudClearance(r,h),top=portraitTouchHudBottom(r,h)??0;const checks=[];for(const [dx,dy] of [[-10000,0],[10000,0],[0,-10000],[0,10000],[10000,10000]]){r.playHudBounds=[];drawBoardDirection(r,{x:r.camera.x+dx,y:r.camera.y+dy,w:0,h:0,surfaceHeight:0},w,h);const b=r.playHudBounds.find(b=>b.kind==='board-direction');if(!b||b.y<top||b.y+b.height>bottom||b.x<0||b.x+b.width>w)throw Error('Board marker outside clear area '+JSON.stringify({b,top,bottom,w}));if(touchHudClearance(r,h)&&b.width>49)throw Error('Touch board marker was not reduced');checks.push(b);}return {phase:'board-directions',w,h,top,bottom,checks};})()`));
 fs.writeFileSync(path.join(out,'play-'+w+'.png'),(await win.webContents.capturePage()).toPNG());
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify(report));clearTimeout(timer);app.exit(0);
 }catch(e){console.error(e);clearTimeout(timer);app.exit(1);}
});




