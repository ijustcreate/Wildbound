// Isolated real-Electron review of timed player idles. Never reads personal saves.
const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','native-wardrobe');
const appRoot=path.resolve(process.argv[2]||root);
fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.commandLine.appendSwitch('mute-audio');
app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,webPreferences:{contextIsolation:true}});
 win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('render-process-gone',(_e,d)=>errors.push(d.reason));
 await win.loadFile(path.join(appRoot,'index.html'));
 await win.webContents.executeJavaScript('window.wildboundBoot.ready');
 const result=await win.webContents.executeJavaScript(`(async()=>{
  const {playerModelFor,directionVector}=await import('./src/player-motion.mjs');
  const playerMotion=playerModelFor({device:0});
  if(!playerMotion.gameplayScale)throw Error('Gameplay rig missing');
  const {WOW_EXPLORER_ACTIONS}=await import('./src/wow-explorer-rebind.mjs');
  for(const key of Object.keys(WOW_EXPLORER_ACTIONS)){
   if(!playerMotion.clips[key]?.bootRoll)throw Error('Missing reviewed clip '+key);
  }
  const {DEFAULT_APPEARANCE}=await import('./src/appearance.mjs');
  const {loadHumanoidArt}=await import('./src/humanoid-hd.mjs');await loadHumanoidArt();



  const pm=await import('./src/player-motion.mjs');
  const {explorerIdleBeat}=await import('./src/explorer-idle.mjs');
  const {RIG_SUBJECTS}=await import('./src/rig-subjects.mjs');
  const size=160,count=48,origin=[80,130],clips={},images={};
  const beats={chest_lift:[0,3.2],weight_shift:[3.2,4],forward_bob:[7.2,2.8],look_around:[30,3.2,'look'],toe_scuff:[50,3.2,'scuff'],stretch:[70,3.2,'stretch']};
  const canvas=document.createElement('canvas');canvas.width=count*size;canvas.height=8*size;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  for(const name of [...Object.keys(WOW_EXPLORER_ACTIONS),...Object.keys(beats),'dash','wing_hover','broom_ride','punch','swipe_one','swipe_two','swipe_big','uppercut']){
   const beat=beats[name],action=beat?'idle':name,clip=playerMotion.clips[action];
   const duration=beat?beat[1]:(clip.loop?clip.length:clip.length-1)/clip.fps;
   const poses=[],views={};c.clearRect(0,0,canvas.width,canvas.height);
   for(let d=0;d<8;d++){
    const [faceX,faceY]=directionVector(d);
    if(name==='dash')views[d]=[];
    for(let f=0;f<count;f++){
     const phase=f/(beat||clip.loop?count:count-1),time=(beat?.[0]||0)+phase*duration;
     const explorerIdle=beat?explorerIdleBeat(time,beat[2],phase*duration):null;
     const actor={device:0,hp:100,faceX,faceY,profileId:'lab',appearance:DEFAULT_APPEARANCE,equipment:{},animationAction:action,
      playerFrame:time*clip.fps,explorerIdle,locomotionVisualDirection:d,locomotionHeadDirection:d+(explorerIdle?.turn||0)*1.2};
     if(action==='dash')actor.dashTime=.1;
     if(action==='broom_ride')actor.broomMount={time,item:{type:'flying_broom'}};
     const p=pm.playerPose(actor,time,playerMotion);
     if(!d||views[d]){
      const rounded=Object.fromEntries(Object.entries(p).map(([id,v])=>[id,v.map(x=>+x.toFixed(4))]));
      if(!d)poses.push(rounded);
      if(views[d])views[d].push(rounded);
     }
     c.save();c.translate(f*size+origin[0],d*size+origin[1]);c.scale(2/playerMotion.gameplayScale,2/playerMotion.gameplayScale);
     pm.drawPlayer(c,actor,time,playerMotion,p);c.restore();
    }
   }
   images[name]=canvas.toDataURL().split(',')[1];
   clips[name]={poses,views,duration,loop:!!beat||clip.loop};
  }
  return {images,model:RIG_SUBJECTS.wow_explorer_rebind.data,clips,size,origin,scale:2,displayScale:playerMotion.gameplayScale,
   parents:Object.fromEntries(Object.entries(playerMotion.joints).map(([id,j])=>[id,j.parent]))};
 })()`);
 if(errors.length)throw Error(errors.join(','));
 const dir=path.join(root,'test-output','motion-lab-site','dist');
 for(const [name,png] of Object.entries(result.images))fs.writeFileSync(path.join(dir,name+'-rebound.png'),Buffer.from(png,'base64'));
 fs.writeFileSync(path.join(dir,'wow-explorer-rig.json'),JSON.stringify(result.model));
 delete result.images;delete result.model;
 result.capturedAt=new Date().toISOString();
 result.checks={samples:48*8*Object.keys(result.clips).length};
 fs.writeFileSync(path.join(dir,'rebound.json'),JSON.stringify(result));
 console.log(result.checks);app.exit(0);
}).catch(e=>{console.error(e);app.exit(1)});
