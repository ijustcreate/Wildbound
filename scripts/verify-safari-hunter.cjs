const fs=require('node:fs'),path=require('node:path');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const child=require('node:child_process').spawnSync(require('electron'),[__filename,...process.argv.slice(2),'--mute-audio'],{env,stdio:'inherit',windowsHide:true,timeout:180000});
 process.exit(child.status??1);
}
const {app,BrowserWindow}=require('electron');
const stage=process.argv.find(a=>a.startsWith('--stage='))?.split('=')[1]||'final';
const root=path.resolve(process.env.WILDBOUND_QA_ROOT||path.join(__dirname,'..')),out=path.join(__dirname,'../test-output/safari-hunter',stage);
fs.mkdirSync(out,{recursive:true});app.disableHardwareAcceleration();app.commandLine.appendSwitch('mute-audio');app.setPath('userData',fs.mkdtempSync(path.join(out,'profile-')));
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1440,height:1000}),errors=[];w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});
 try{
  await w.loadFile(path.join(root,'index.html'));
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.__hunterStage='boot';await window.wildboundBoot.ready;
   const nextFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(nextFrame);
   const [{Assets},{Animator},{Game,EVENTS},{rigSubject},{paintItem,detailedItemCanvas},{playerPose}]=await Promise.all([import('./src/assets.mjs'),import('./src/animation.mjs'),import('./src/core.mjs'),import('./src/rig-subjects.mjs'),import('./src/item-art.mjs'),import('./src/player-motion.mjs')]);
   window.__hunterStage='assets';const assets=new Assets();await assets.load();const animator=new Animator(assets),subject=rigSubject('safari_hunter'),sheet=document.createElement('canvas');sheet.width=2048;sheet.height=1850;const c=sheet.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#29353a';c.fillRect(0,0,sheet.width,sheet.height);c.font='30px sans-serif';c.fillStyle='#ead9b4';c.fillText('Safari Hunter · normal humanoid rig · eight directions',32,40);if(subject.data.nativeHumanoidRevision!==1||subject.data.safariHunterRevision!==1||subject.data.type)throw Error('Hunter is not using the normal humanoid skeleton');
   const actions=['hunter_rifle_idle','hunter_rifle_walk','hunter_kneel_aim','hunter_shoot','hunter_reload','hunter_retreat','death'];let frames=0;
   window.__hunterCycles={};
   for(const action of actions){const cycle=document.createElement('canvas');cycle.width=Math.min(24,subject.data.clips[action].length)*100;cycle.height=800;const cc=cycle.getContext('2d');cc.fillStyle='#29353a';cc.fillRect(0,0,cycle.width,cycle.height);cc.imageSmoothingEnabled=false;window.__hunterCycles[action]=cycle;}
   for(const [row,action]of actions.entries())for(let d=0;d<8;d++){
    window.__hunterStage=action+'/'+d;
    const a=d*Math.PI/4,clip=subject.data.clips[action],actor={kind:'hunter',sprite:'safari_hunter',x:d*256+128,y:row*220+185,hp:action==='death'?0:100,maxHp:100,deathTimer:.5,faceX:Math.sin(a),faceY:Math.cos(a),moving:action==='hunter_rifle_walk',equipment:{head:'safari_hat',shoulders:'safari_shoulders',chest:'safari_vest',cape:'safari_cape',gloves:'safari_gloves',pants:'safari_pants',feet:'safari_boots',hand1:'rifle',hand2:'occupied'},animationAction:action,playerFrame:action==='death'?clip.length-1:Math.floor(clip.length*.6),night:{phase:action==='hunter_kneel_aim'?'aim':action==='hunter_shoot'?'fire':action==='hunter_reload'?'recover':action==='hunter_retreat'?'dash':'idle',timer:.3,fire:.08}};
    animator.draw(c,actor,1,148);c.font='16px sans-serif';c.fillStyle='#b9c8c8';c.fillText(action+' / '+d,d*256+10,row*220+208);
    for(let f=0;f<clip.length;f++){
     const cols=Math.min(24,clip.length),selected=f===Math.floor(Math.round(f*cols/clip.length)*clip.length/cols);const q=window.__hunterCycles[action].getContext('2d');q.save();if(!selected){q.beginPath();q.rect(0,0,0,0);q.clip();}q.translate(Math.floor(f*cols/clip.length)*100+50,d*100+80);q.scale(1.5,1.5);
     subject.draw(q,{...actor,playerFrame:f},f/clip.fps,subject.data);q.restore();frames++;
    }
   }
   const inventory=document.createElement('canvas');inventory.width=960;inventory.height=340;const ic=inventory.getContext('2d');ic.imageSmoothingEnabled=false;ic.fillStyle='#29353a';ic.fillRect(0,0,960,340);window.__hunterInventory=inventory;
   window.__hunterStage='icons';for(const [i,id]of ['safari_hat','safari_shoulders','safari_vest','safari_cape','safari_gloves','safari_pants','safari_boots','rifle'].entries()){c.save();c.translate(30+i*220,1660);c.scale(5,5);paintItem(c,id);c.restore();const icon=detailedItemCanvas(id);ic.drawImage(icon,30+i*118,38,96,96);ic.drawImage(icon,54+i*118,175,48,48);ic.fillStyle='#ead9b4';ic.font='12px sans-serif';ic.fillText(id.replace('safari_',''),35+i*118,275);}
   window.__hunterStage='event';
   const g=new Game(()=>.3);g.addPlayer('keyboard','Scout');g.start();g.openingBoard=false;const index=EVENTS.findIndex(e=>e.kind==='hunter');g.spawnEvent(index);const hunter=g.enemies.find(e=>e.kind==='hunter');
   if(hunter?.sprite!=='safari_hunter'||hunter.equipment?.cape!=='safari_cape')throw Error('Spawned encounter did not use Safari humanoid outfit');
   const hero=document.createElement('canvas');hero.width=1380;hero.height=570;const hc=hero.getContext('2d');hc.imageSmoothingEnabled=false;hc.fillStyle='#29353a';hc.fillRect(0,0,hero.width,hero.height);hc.fillStyle='#ead9b4';hc.font='26px sans-serif';hc.fillText('Safari Hunter · normal humanoid rig',34,46);
   for(const [i,[direction,action,label]]of [[0,'hunter_rifle_idle','Two-hand rifle ready'],[4,'hunter_rifle_idle','Black cape back'],[2,'hunter_kneel_aim','Kneel and aim']].entries()){
    const a=direction*Math.PI/4,clip=subject.data.clips[action],actor={kind:'hunter',sprite:'safari_hunter',x:230+i*460,y:430,hp:100,maxHp:100,faceX:Math.sin(a),faceY:Math.cos(a),equipment:{head:'safari_hat',shoulders:'safari_shoulders',chest:'safari_vest',cape:'safari_cape',gloves:'safari_gloves',pants:'safari_pants',feet:'safari_boots',hand1:'rifle',hand2:'occupied'},animationAction:action,playerFrame:Math.floor(clip.length*.6),night:{phase:action==='hunter_kneel_aim'?'aim':'idle',timer:.3,fire:.08}};
    animator.draw(hc,actor,1,280);hc.fillStyle='#b9c8c8';hc.font='20px sans-serif';hc.fillText(label,70+i*460,532);
   }
   window.__hunterStage='scene';
   const [{Renderer},{actorRenderSize,PLAYER_RENDER_SIZE}]=await Promise.all([import('./src/render.mjs'),import('./src/render-settings.mjs')]);
   const player=g.players[0];
   Object.assign(hunter,{x:player.x+70,y:player.y+10,faceX:0,faceY:1,hit:0});
   g.time=12;g.spriteLibrary=assets.library;
   const scene=document.createElement('canvas');scene.style='width:1200px;height:800px';
   document.body.replaceChildren(scene);const renderer=new Renderer(scene,assets);
   renderer.cameraOverride={x:player.x+25,y:player.y-15,zoom:2};Object.assign(renderer.camera,renderer.cameraOverride);
   renderer.draw(g,0);window.__hunterScene=scene;
   const native=document.createElement('canvas');native.width=960;native.height=300;
   const nc=native.getContext('2d');nc.imageSmoothingEnabled=false;nc.fillStyle='#35483b';nc.fillRect(0,0,960,300);
   for(let d=0;d<8;d++){
    const a=d*Math.PI/4;animator.draw(nc,{...hunter,x:60+d*115,y:120,faceX:Math.sin(a),faceY:Math.cos(a),night:{...hunter.night,phase:'idle'}},1,actorRenderSize(hunter));
    animator.draw(nc,{...hunter,x:60+d*115,y:255,faceX:Math.sin(a),faceY:Math.cos(a),night:{...hunter.night,phase:'aim'}},1,actorRenderSize(hunter));
   }
   animator.draw(nc,{...player,x:930,y:120},1,PLAYER_RENDER_SIZE);window.__hunterNative=native;
   window.__hunterPreview=sheet;
   window.__hunterHero=hero;
   window.__hunterStage='diagnostic';const diagnostic={};for(const action of ['hunter_rifle_idle','idle','hunter_kneel_aim','hunter_shoot']){const clip=subject.data.clips[action],actor={kind:'hunter',sprite:'safari_hunter',x:0,y:0,hp:100,maxHp:100,equipment:{hand1:'rifle'},animationAction:action,playerFrame:Math.floor(clip.length*.6)};const p=playerPose(actor,1,subject.data);diagnostic[action]={pelvis:p.pelvis,head:p.head,handR:p.handR,handL:p.handL,footL:p.footL,footR:p.footR};}
   return {frames,subject:subject.id,normalHumanoid:true,clips:['hunter_rifle_idle','hunter_rifle_walk','hunter_kneel_aim','hunter_shoot','hunter_reload','hunter_retreat'].every(x=>!!subject.data.clips[x]),event:true,sprite:hunter.sprite,cape:hunter.equipment.cape,rigLabel:subject.name,diagnostic};
  })()`);
  const png=await w.webContents.executeJavaScript(`(async()=>Array.from(new Uint8Array(await new Promise(r=>window.__hunterPreview.toBlob(async b=>r(await b.arrayBuffer()))))))()`);
  fs.writeFileSync(path.join(out,'assembled.png'),Buffer.from(png));
  const heroPng=await w.webContents.executeJavaScript(`(async()=>Array.from(new Uint8Array(await new Promise(r=>window.__hunterHero.toBlob(async b=>r(await b.arrayBuffer()))))))()`);
  fs.writeFileSync(path.join(out,'hero.png'),Buffer.from(heroPng));
  for(const name of ['Scene','Native','Inventory']){
   const url=await w.webContents.executeJavaScript('window.__hunter'+name+'.toDataURL()');
   fs.writeFileSync(path.join(out,name.toLowerCase()+'.png'),Buffer.from(url.split(',')[1],'base64'));
  }
  for(const name of await w.webContents.executeJavaScript('Object.keys(window.__hunterCycles)')){
   const url=await w.webContents.executeJavaScript('window.__hunterCycles['+JSON.stringify(name)+'].toDataURL()');
   fs.writeFileSync(path.join(out,name+'-cycle.png'),Buffer.from(url.split(',')[1],'base64'));
  }
  const report={...result,rendererErrors:errors};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(errors.length)throw Error('Renderer errors: '+errors.join('; '));console.log(JSON.stringify(report));
 }catch(error){const stage=await w.webContents.executeJavaScript('window.__hunterStage').catch(()=>null);console.error(stage,error.stack||error);process.exitCode=1;}finally{w.destroy();app.quit();}
});
