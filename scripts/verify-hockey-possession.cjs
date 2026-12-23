const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const q=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:240000});console.log(q.stdout||'',q.stderr||'',q.error||'');process.exit(q.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-possession-qa-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),230000);try{
 await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');const {images,...data}=await win.webContents.executeJavaScript('('+verify.toString()+')()');
 const dir=path.join(root,'test-output','hockey-possession',label);fs.mkdirSync(dir,{recursive:true});for(const [name,image] of Object.entries(images))fs.writeFileSync(path.join(dir,name+'.png'),Buffer.from(image.split(',')[1],'base64'));
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeIceAt,hitNativeWildIce}=await import('./src/wild-native-biomes.mjs'),{trainInteraction}=await import('./src/train-test.mjs');
 const {HOCKEY_CENTER,HOCKEY_COACH,hockeyState,hockeyBladeFootprint,tickHockeyRink,hockeyAimLine,spawnHockeyPuck}=await import('./src/hockey-rink.mjs');
 const {playerAction,playerHockeyBladeWorld,playerModelFor,drawPlayer}=await import('./src/player-motion.mjs');
 const {growthScale}=await import('./src/strange-mushroom.mjs');
 const images={},checks=[],metrics=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)},dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Skater A'),q=g.addPlayer('pad:0','Skater B');g.start();g.persist=()=>{};g.spriteLibrary=assets.library;g.onSound=()=>{};
 ok(enterWildLands(g,{persistent:true}).ok,'actual Wilds entry');const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=700;document.body.append(canvas);const r=new Renderer(canvas,assets);r.dynamicShadows=false;
 function put(a,x,y,fx=1,fy=0){Object.assign(a,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,underBridge:false,trainDeck:false,trainGround:0,trainVisualLift:0,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,consumeInput:false,stun:0,faceX:fx,faceY:fy,invuln:999});}
 function frame(n,input={},other={}){for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{keyboard:input,'pad:0':other});}}
 function tick(n){for(let i=0;i<n;i++){t.time+=.025;tickHockeyRink(g,.025);}}
 function shot(name,x,y,zoom=3.4){r.trainScene=null;r.cameraOverride={x,y,zoom};r.draw(g,.016,{sealCapture:true});images[name]=canvas.toDataURL('image/png');}
 const {x:cx,y:cy}=HOCKEY_CENTER;
 put(p,cx-80,cy);put(q,cx+180,cy+80);for(const a of [p,q]){a.equipment.hand1='hockey_stick_blue';a.equipment.hand2='occupied';a.equipment.feet='hockey_skates_teal';}
 ok(spawnHockeyPuck(g,p).ok,'actual puck summoned');const s=hockeyState(g),original=s.puck,anchor=a=>hockeyBladeFootprint(a,g.time).anchor;
 Object.assign(s.puck,anchor(p),{vx:0,vy:0});tick(1);ok(s.puck.holderId===p.id,'puck captures blade');
 for(const [i,input]of [{x:1},{x:1,y:1},{},{x:0,y:-1}].entries()){
  frame(10,input);ok(s.puck===original&&s.puck.holderId===p.id&&dist(s.puck,anchor(p))<.02,'actual input carries exact native blade '+i);shot('carry-'+i,p.x,p.y);
 }
 frame(8,{block:true,aimX:1,aimY:0});ok(p.bowAiming&&p.attack===0&&hockeyAimLine(g,p,g.time),'LT aim visible no attack');shot('aim',p.x,p.y);
 frame(30,{block:true,aimX:1,aimY:0,attack:true});ok(p.charge>.6&&playerAction(p)==='hockey_windup'&&s.puck.holderId===p.id,'held attack winds up with puck still in control');shot('windup',p.x,p.y);
 const guide=hockeyAimLine(g,p,g.time);frame(1,{block:true,aimX:1,aimY:0});ok(p.attack>0&&playerAction(p).startsWith('hockey_')&&s.puck.holderId==null,'release triggers real hockey animation and frees puck');
 const speed=Math.hypot(s.puck.vx,s.puck.vy),dot=(s.puck.vx*guide.dx+s.puck.vy*guide.dy)/speed;ok(speed>170&&dot>.98,'shot follows visible directional guide');metrics.push({speed,dot});
 frame(6,{block:true,aimX:1,aimY:0});shot('shot-followthrough',p.x,p.y);
 const poseCanvas=document.createElement('canvas');poseCanvas.width=960;poseCanvas.height=360;const c=poseCanvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#b8d4df';c.fillRect(0,0,960,360);
 for(let row=0;row<3;row++)for(let i=0;i<8;i++){
  const action=['hockey_windup','hockey_sweep','hockey_return'][row],model=playerModelFor(p),a={...p,x:0,y:0,faceX:1,faceY:0,locomotionVisualDirection:undefined,animationAction:action,playerFrame:i/7*(model.clips[action].length-1)};
  c.save();c.translate(i*120+60,row*120+91);c.scale(2.2,2.2);drawPlayer(c,a,g.time,undefined);c.restore();
  c.fillStyle='#243340';c.font='10px monospace';c.fillText(action.slice(7)+' '+i,i*120+4,row*120+13);
 }
 images['eight-frame-native-sweep']=poseCanvas.toDataURL('image/png');
 // Reposition the sole puck through the same public summon path.
 put(p,cx-60,cy);put(q,cx+120,cy,-1,0);ok(spawnHockeyPuck(g,p).ok,'single reset puck');Object.assign(s.puck,anchor(p),{vx:0,vy:0});tick(1);tick(16);ok(s.puck.holderId===p.id,'first skater holds');
 const dest=anchor(q);put(q,q.x+s.puck.x-dest.x,q.y+s.puck.y-dest.y,-1,0);tick(1);ok(s.puck.holderId===q.id&&dist(s.puck,anchor(q))<.02,'opponent physically intercepts held puck');shot('steal',cx-45,cy);
 tick(25);ok(s.puck.holderId===q.id,'no oscillation while blade contact persists');const target={x:s.puck.x,y:s.puck.y};put(p,target.x-32,target.y,1,0);ok(g.attack(p,0)&&s.puck.holderId==null,'other player can knock puck free');tick(4);
 q.equipment.hand1=null;put(p,cx,cy);p.attack=0;ok(spawnHockeyPuck(g,p).ok,'puck summoned again');Object.assign(s.puck,anchor(p),{vx:0,vy:0});tick(1);ok(s.puck.holderId===p.id,'recaptured');p.jumpHeight=12;tick(1);ok(s.puck.holderId==null,'jump releases without teleport');
 return {checks,images,metrics};
}
