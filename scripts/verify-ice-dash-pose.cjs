const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000,windowsHide:true});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-dash-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1000,height:720,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');const output=path.join(root,'test-output','ice-dash-pose',target===root?'source':'packaged');fs.mkdirSync(output,{recursive:true});
  for(const [name,data]of Object.entries(result.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  const report={checks:result.checks,metrics:result.metrics,output,images:Object.keys(result.images),errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {nativeIceAt}=await import('./src/wild-native-biomes.mjs'),{waterAt}=await import('./src/environment.mjs');
 const {FROSTMERE_FROZEN_LAKE}=await import('./src/frostmere-lake-layout.mjs');
 const {holdingIceDashPose,iceTrackCount,drawIceSkateTracks,iceSpinProgress,iceDashBladeOffset,iceSpinReadyCue}=await import('./src/ice-skating.mjs');
 const {drawActorGameplayFx}=await import('./src/gameplay-fx.mjs');
 const {playerAction,playerFrame,playerPose,playerModelFor}=await import('./src/player-motion.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('pad:0','Ice dancer');
 p.profileId='isolated-qa';g.start();g.persist=()=>{};g.onSound=()=>{};const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;
 enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.enemies=[];
 const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:1000px;height:720px';document.body.append(canvas);
 const r=new Renderer(canvas,assets);r.dynamicShadows=false;const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const point={x:FROSTMERE_FROZEN_LAKE.x,y:FROSTMERE_FROZEN_LAKE.y};
 const place=(q)=>Object.assign(p,{...q,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,trainGround:0,groundHeight:0,slideX:0,slideY:0,ui:null,attack:0,charge:0,animationAction:null,dashTime:0,dashRecovery:0,dodge:0,dashHeld:false,iceDashPose:false,iceDashHoldTime:0,iceDashBlend:0,iceSpinJump:false,iceSpinSparkle:0,faceX:1,faceY:0,hit:0,stun:0,frozen:0});
 const tick=(n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.025,{"pad:0":input});}};
 const capture=(name)=>{r.cameraOverride={x:p.x,y:p.y-18,zoom:2.5};r.trainScene=null;r.draw(g,.016,{sealCapture:true});images[name]=canvas.toDataURL();};
 const draw=r.animator.draw.bind(r.animator);
 let held=null,heldPoint=null;
 for(const feet of ['white_figure_skates','hockey_skates_teal']){
  place(point);p.equipment.feet=feet;p.equipment.hand1=p.equipment.hand2=null;
  ok(nativeIceAt(t,p.x,p.y),feet+' native intact ice');
  tick(1,{x:.3,dodge:true});ok(p.dashTime>0&&holdingIceDashPose(p),feet+' actual dodge activates held dash pose');
  const frame=playerFrame(p,g.time),duration=p.dashTime;tick(20,{x:.3,dodge:true});
  ok(p.dashTime===0&&holdingIceDashPose(p)&&playerAction(p)==='dash'&&playerFrame(p,g.time)===frame,feet+' holds after real dash finishes, timer unchanged');
  const pose=playerPose(p,g.time,playerModelFor(p));ok(pose.footL[2]-pose.footR[2]>2,feet+' raised left foot to skate on right');
  ok(iceTrackCount(g)>0,feet+' actual ice track segments');
  capture(feet+'-held');held={...p,equipment:{...p.equipment}};heldPoint={x:p.x,y:p.y};
  tick(4,{x:.3});ok(!holdingIceDashPose(p)&&playerAction(p)!=='dash',feet+' release restores normal movement');
  tick(10,{x:.3});capture(feet+'-released');
 }
 // Start a sustained held glide on genuinely intact lake ice.
 place(point);p.equipment.feet='white_figure_skates';tick(1,{x:.25,dodge:true});
 for(let i=0;i<96;i++){tick(1,{x:.25,dodge:true});if(!nativeIceAt(t,p.x,p.y))throw Error('Sustained hold left ice');}
 metrics.heldSeconds=p.iceDashHoldTime;ok(holdingIceDashPose(p)&&p.iceDashHoldTime>2,'actual held single-leg glide exceeds two seconds');
 ok(iceSpinReadyCue(p),'same supporting skate pulses when spin charge is ready');capture('spin-charge-ready');
 const yaw=p.faceX;tick(1,{x:.25,dodge:true,jump:true});ok(p.iceSpinJump&&p.jumpHeight>0,'actual jump from held glide starts spin');ok(!iceSpinReadyCue(p),'readiness cue cancels on jump');
 const spin=[];let airborne=0;
 for(let i=0;i<120&&p.jumpHeight>0;i++){
  tick(1,{x:.25,jump:i<7});if(p.jumpHeight>0){spin.push(iceSpinProgress(p));airborne++;if(i===5||i===12||i===20)capture('spin-'+i);}
 }
 metrics.spinSamples=spin;ok(spin.some(x=>x<.25)&&spin.some(x=>x>.72)&&spin.at(-1)>.89,'rotation progresses through full revolution over genuine airtime');
 ok(p.jumpHeight===0&&!p.iceSpinJump&&p.iceSpinSparkle>1.9,'successful genuine landing produces two-second sparkle');
 ok(p.faceX===yaw,'visual spin preserves physics facing');capture('spin-landing');
 tick(40);ok(p.iceSpinSparkle>.8&&p.iceSpinSparkle<1.2,'sparkle lasts about one more second');capture('spin-sparkle-mid');
 tick(44);ok(!p.iceSpinSparkle,'sparkle expires after two seconds');
 // Brief hold must not qualify.
 place(point);tick(4,{x:.25,dodge:true});tick(1,{x:.25,dodge:true,jump:true});ok(!p.iceSpinJump,'ordinary short-hold jump does not spin');
 // The dry-ground dash remains the ordinary timed clip.
 let dry=null;for(let y=5480;y<5700&&!dry;y+=16)for(let x=9000;x<9500&&!dry;x+=32){if(Array.from({length:7},(_,i)=>i*16).every(dx=>!nativeIceAt(t,x+dx,y)&&waterAt(g,x+dx,y)==='grass'&&!g.blocked(x+dx,y,8)))dry={x,y};}
 ok(dry,'native dry snow path');place(dry);tick(1,{x:.25,dodge:true});ok(p.dashTime>0&&!holdingIceDashPose(p),'dry dash remains ordinary');tick(24,{x:.25,dodge:true});ok(p.dashTime===0&&!holdingIceDashPose(p)&&playerAction(p)!=='dash','holding dash on dry land does not freeze pose');
 // Native body renders all eight directions at the same planted pose and with both skate styles.
 const sheet=document.createElement('canvas');sheet.width=128*8;sheet.height=128*2;const out=sheet.getContext('2d');
 const sample=document.createElement('canvas');sample.width=sample.height=128;const pen=sample.getContext('2d');
 for(let j=0;j<2;j++)for(let d=0;d<8;d++){
  const yaw=d*Math.PI/4;pen.clearRect(0,0,128,128);
  const ready={...held,iceDashHoldTime:2.18,x:64,y:86,faceX:-Math.sin(yaw),faceY:Math.cos(yaw),locomotionVisualDirection:d,locomotionHeadDirection:d,locomotionTransition:null,playerFrame:playerFrame(held,g.time),equipment:{...held.equipment,feet:j?'hockey_skates_teal':'white_figure_skates'}};draw(pen,ready,g.time,50);drawActorGameplayFx(pen,g,ready,50,'front');
  out.fillStyle='#72949e';out.fillRect(d*128,j*128,128,128);out.imageSmoothingEnabled=false;out.drawImage(sample,43,30,44,62,d*128+20,j*128+2,88,124);
 }
 images['held-dash-eight-views']=sheet.toDataURL();
 return {checks,metrics,images};
}
