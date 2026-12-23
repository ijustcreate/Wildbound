const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const binary=process.env.WILDBOUND_TEST_ELECTRON||require('electron');
 const r=require('node:child_process').spawnSync(binary,[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-driving-camera-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const portrait=process.env.WILDBOUND_CAMERA_PORTRAIT==='1';
 const win=new BrowserWindow({show:false,width:portrait?390:1170,height:portrait?720:756,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await win.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'),{query:{tools:'1'}});
  const result=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output',portrait?'driving-camera-portrait':'driving-camera-landscape');fs.mkdirSync(output,{recursive:true});
  for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
  delete result.images;result.errors=errors;fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1);}
});
async function verify(){
 await wildboundBoot.ready;
 await new Promise((resolve,reject)=>{const started=Date.now(),poll=()=>document.querySelector('#loading').classList.contains('done')?resolve():Date.now()-started>30000?reject(Error('Lobby warmup timed out')):setTimeout(poll,100);poll()});
 const frame=window.requestAnimationFrame.bind(window);
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {X,Y,onCourt}=await import('./src/maple-court.mjs');
 const {enterOrExitHouseVehicle,vehicleColliderBlocked}=await import('./src/house-vehicles.mjs');
 const {pointInCell}=await import('./src/split-screen-motion.mjs');
 const {syncMapHudButtons}=await import('./src/play-map-layout.mjs');
 const T=wildboundPolishTest,g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('pad:0','Driver');
 g.start();g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=T.assets.library;
 const checks=[],images={},measure={};
 const check=(ok,name)=>{if(!ok)throw Error(name+' '+JSON.stringify(measure));checks.push(name)};
 check(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok&&onCourt(g.trainTest),'Enter real starter Maple');const t=g.trainTest;
 t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.sky.elapsed=160;T.game=g;T.show('play');
 const r=new Renderer(document.querySelector('#game-canvas'),T.assets);T.renderer=r;r.dynamicShadows=false;
 await new Promise((resolve,reject)=>{const started=Date.now(),poll=()=>document.querySelector('#loading').classList.contains('done')?resolve():Date.now()-started>30000?reject(Error('Play warmup timed out')):setTimeout(poll,100);poll()});
 window.requestAnimationFrame=()=>0;await new Promise(resolve=>frame(resolve));
 const pad={index:0,id:'Xbox Wireless Controller',mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
 let pads=[pad];Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pads});
 const button=(i,on)=>pad.buttons[i]={pressed:on,value:on?1:0};
 const draw=(name,dt=.05)=>{r.draw(g,dt);syncMapHudButtons(document.querySelector('#play'),r);if(name)images[name]=r.canvas.toDataURL().split(',')[1];};
 const tick=(n)=>{for(let i=0;i<n;i++){g.update(.05,T.inputFrame());draw();}};
 const v=g.house.vehicles.find(v=>v.id==='court-car-0');
 const place=(x,y,heading)=>{Object.assign(v,{x,y,heading,speed:0,wheelAngle:0,engineOn:true,seats:{},occupiedBy:null});Object.assign(p,{x,y,vehicleId:null,vehicleSeat:null,room:null,ui:null,swimming:false,faceX:0,faceY:1,consumeInput:false});};
 // The straight north Maple street is a real road. Place parked car at the
 // start rather than altering any terrain, collision, or driving rule.
 place(X(23),Y(-42),Math.PI);
 check(enterOrExitHouseVehicle(g,p)&&p.vehicleId===v.id,'Enter existing parked sedan via actual interaction');p.consumeInput=false;
 for(let i=0;i<20;i++)draw();
 check(Math.abs(r.camera.zoom-.85)<.01,'Stationary driver retains ordinary camera scale');
 measure.stopped={x:r.camera.x-p.x,y:r.camera.y-p.y,zoom:r.camera.zoom};draw('01-stopped');
 button(0,true);
 let max=0;
 for(let i=0;i<220&&v.y<Y(30);i++){tick(1);max=Math.max(max,v.speed);if(v.speed>175&&v.y>Y(-15))break;}
 const ahead=()=>((r.camera.x-p.x)*Math.sin(v.heading)-(r.camera.y-p.y)*Math.cos(v.heading))*Math.sign(v.speed||1);
 measure.forward={speed:v.speed,max,position:[p.x,p.y],camera:[r.camera.x,r.camera.y],zoom:r.camera.zoom,ahead:ahead()};
 check(v.speed>140&&max>140,'Actual gas input reaches road cruising speed');
 check(r.camera.zoom<.82&&r.camera.zoom>=.729,'Road camera zooms out progressively');check(ahead()>8,'Moving camera is genuinely ahead of the car after follow lag');draw('02-driving-forward');
 // Same frozen geometry and art, alternating baseline fixed .85 and achieved
 // road view. This measures CPU draw time, not device presentation FPS.
 {const samples={fixed:[],road:[]},road={...r.camera};for(let i=0;i<36;i++)for(const mode of (i%2?['road','fixed']:['fixed','road'])){
  r.cameraOverride=mode==='road'?{...road}:{x:p.x,y:p.y,zoom:.85};r.camera={...r.cameraOverride};
  const now=performance.now();r.draw(g,0,{sealCapture:true});if(i>=4)samples[mode].push(performance.now()-now);
 }r.cameraOverride=null;r.camera={...road};const stats=a=>{a.sort((x,y)=>x-y);return {median:a[Math.floor(a.length/2)],p95:a[Math.floor(a.length*.95)],samples:a.length}};measure.drawCpu={fixed:stats(samples.fixed),road:stats(samples.road)};}
 button(2,true);for(let i=0;i<160&&Math.abs(v.speed)>.1;i++)tick(1);tick(18);measure.brake={speed:v.speed,zoom:r.camera.zoom,offset:Math.hypot(r.camera.x-p.x,r.camera.y-p.y)};
 check(Math.abs(v.speed)<.1&&Math.abs(r.camera.zoom-.85)<.015&&measure.brake.offset<12,'Both pedals stop; heading bias and widening relax smoothly');
 button(0,false);for(let i=0;i<110&&v.speed>-48;i++)tick(1);tick(8);
 measure.reverse={speed:v.speed,ahead:ahead(),zoom:r.camera.zoom};
 check(v.speed<-30&&measure.reverse.ahead>2,'Actual reverse pedal looks backwards rather than car nose');draw('03-reverse');
 // Turning on reverse uses signed steering, with smooth retargeting over a few frames.
 const oldHeading=v.heading,oldCam={...r.camera};pad.axes[0]=.8;for(let i=0;i<12;i++)tick(1);pad.axes[0]=0;
 measure.turn={deltaHeading:v.heading-oldHeading,ahead:ahead(),cameraMove:Math.hypot(r.camera.x-oldCam.x,r.camera.y-oldCam.y)};
 check(Math.abs(measure.turn.deltaHeading)>.03&&Number.isFinite(measure.turn.cameraMove)&&measure.turn.ahead>-5,'Actual turn updates camera direction without discontinuity');
 button(0,true);for(let i=0;i<160&&Math.abs(v.speed)>.1;i++)tick(1);tick(16);button(0,false);button(2,false);
 // If stopped in a tight lane, use fixture open side before the split test.
 check(enterOrExitHouseVehicle(g,p)&&!p.vehicleId,'Exit car using actual interaction');
 let maxJump=0,previous={...r.camera};for(let i=0;i<40;i++){draw();maxJump=Math.max(maxJump,Math.hypot(r.camera.x-previous.x,r.camera.y-previous.y));previous={...r.camera};}
 measure.exit={zoom:r.camera.zoom,offset:Math.hypot(r.camera.x-p.x,r.camera.y-p.y),maxStep:maxJump};
 check(Math.abs(r.camera.zoom-1)<.01&&measure.exit.offset<2&&maxJump<70,'Exit smoothly returns to normal walking center and scale');draw('04-exit');
 // Split test: legitimate same-area party far apart. Existing dynamic split
 // policy owns geometry, road adjustment only belongs to the driving pane.
 place(X(23),Y(-42),Math.PI);check(enterOrExitHouseVehicle(g,p)&&p.vehicleId===v.id,'Re-enter sedan for split test');p.consumeInput=false;
 const q=g.addPlayer('pad:1','Walker',true);
 Object.assign(q,{x:X(175),y:Y(120),room:null,ui:null,vehicleId:null,swimming:false,faceX:0,faceY:-1});
 const pad2={...pad,index:1,axes:[0,0,0,0],buttons:pad.buttons.map(()=>({pressed:false,value:0}))};pads=[pad,pad2];
 button(0,true);for(let i=0;i<160&&v.y<Y(18);i++){tick(1);if(v.speed>145)break;}
 const driverCell=r.splitViews.find(c=>c.players.some(a=>a.id===p.id)),walkCell=r.splitViews.find(c=>c.players.some(a=>a.id===q.id));
 const screen=(a,c)=>({x:c.x+c.w/2+(a.x-c.camera.x)*c.camera.zoom,y:c.y+c.h/2+(a.y-c.camera.y)*c.camera.zoom});
 const P=screen(p,driverCell),Q=screen(q,walkCell);
 const localCenter={x:driverCell.camera.x+(driverCell.centroid.x-driverCell.x-driverCell.w/2)/driverCell.camera.zoom,y:driverCell.camera.y+(driverCell.centroid.y-driverCell.y-driverCell.h/2)/driverCell.camera.zoom};
 measure.split={speed:v.speed,driver:driverCell.camera.zoom,walk:walkCell.camera.zoom,driverAhead:(localCenter.x-p.x)*Math.sin(v.heading)-(localCenter.y-p.y)*Math.cos(v.heading)};
 check(r.splitViews.length===2&&driverCell.camera.zoom<.83&&walkCell.camera.zoom>.94,'Driving split pane widens independently; walking pane keeps scale');
 check(measure.split.driverAhead>4,'Driving pane retains useful forward bias while moving');check(pointInCell(P.x,P.y,driverCell.poly)&&pointInCell(Q.x,Q.y,walkCell.poly),'Both players stay inside their own clipped panes');draw('05-split-drive');
 return {checks,measure,images,physicalControllersTested:false};
}
