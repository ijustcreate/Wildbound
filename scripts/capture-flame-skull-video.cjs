const {app,BrowserWindow,ipcMain}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'Progress pictures');
const fps=24,seconds=24,file=path.join(out,'Wildbound - Flame Skull and Lich Treasure.mp4');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-film-')));
app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:600,useContentSize:true,webPreferences:{nodeIntegration:true,contextIsolation:false,backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 let encoder,done,errors='';
 try{
  const ffmpeg=execFileSync('python',['-c','import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())'],{encoding:'utf8'}).trim();
  const {synthesizeSkullLaugh}=await import('../src/flame-skull-sound.mjs');
  const rate=22050,n=Math.ceil(seconds*rate),samples=new Float32Array(n);
  const laugh=synthesizeSkullLaugh({sampleRate:rate,createBuffer(_c,len){const data=new Float32Array(len);return {getChannelData(){return data;}};}});
  const voice=laugh.getChannelData(0);
  for(const at of [1.1,5.1,8.1])for(let i=0;i<voice.length;i++)samples[Math.floor(at*rate)+i]+=voice[i]*.65;
  for(const at of [3.8,4.8,6.1,7.4,9.2,10.2,11.4,16.1,20.7]){
   const start=Math.floor(at*rate);
   for(let i=0;i<rate*.4;i++){
    const t=i/rate,env=Math.min(1,t/.012)*Math.exp(-t*12);
    samples[start+i]+=env*(Math.sin(2*Math.PI*(180*t-110*t*t))*.2+Math.sin(i*1.791)*.12);
   }
  }
  const wav=Buffer.alloc(44+n*2);wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);
  wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(rate,24);
  wav.writeUInt32LE(rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(n*2,40);
  for(let i=0;i<n;i++)wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,samples[i]))*30000),44+i*2);
  const audio=path.join(os.tmpdir(),'wildbound-film-'+process.pid+'.wav');fs.writeFileSync(audio,wav);
  encoder=spawn(ffmpeg,['-y','-loglevel','error','-f','image2pipe','-vcodec','png','-framerate',String(fps),'-i','pipe:0',
   '-i',audio,'-c:v','libx264','-preset','veryfast','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','128k','-shortest','-movflags','+faststart',file],
   {windowsHide:true,stdio:['pipe','ignore','pipe']});
  encoder.stderr.on('data',b=>errors+=b);
  done=new Promise((resolve,reject)=>{encoder.on('error',reject);encoder.on('close',code=>code===0?resolve():reject(Error(errors||'Encoder failed '+code)));});
  ipcMain.handle('film-frame',async(_event,png)=>{
   if(!encoder.stdin.write(Buffer.from(png,'base64')))await new Promise(resolve=>encoder.stdin.once('drain',resolve));
  });
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('('+film+')('+fps+','+seconds+')');
  encoder.stdin.end();await done;fs.unlinkSync(audio);
  console.log('Video saved: '+file);
 }catch(e){console.error(e.stack);encoder?.kill();app.exit(1);return;}
 w.destroy();app.exit(0);
});

async function film(fps,seconds){
 await wildboundBoot.ready;
 const [{Game,EVENTS},{Renderer},{enterWildLands},{tickFlameSkull},{LICH_TREASURE,interactLichTreasure},{startDig,tickDig}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/flame-skull.mjs'),
  import('./src/lich-treasure.mjs'),import('./src/digging.mjs')
 ]);
 const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;
 await new Promise(resolve=>frame(resolve));window.Worker=undefined;
 const tools=wildboundPolishTest,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Wayfarer');
 g.spells??=[];
 g.persist=g.onSound=()=>{};g.spriteLibrary=tools.assets.library;tools.game=g;
 if(!enterWildLands(g,{persistent:true,homeStart:true}).ok)throw Error('Cannot enter Wild Lands');
 g.trainTest.notice='';g.trainTest.noticeUntil=0;
 tools.show('play');
 const scene=document.getElementById('game-canvas');scene.style.cssText='width:960px;height:600px;position:fixed;left:0;top:0';
 const renderer=new Renderer(scene,tools.assets);renderer.setDynamicShadows(false);renderer.minimap=()=>{};
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=600;
 const c=canvas.getContext('2d'),{ipcRenderer}=require('electron'),dt=1/fps;
 const place=(x,y)=>Object.assign(p,{x,y,trainGround:0,trainVisualLift:0,groundHeight:0,jumpHeight:0,swimming:false,ui:null,invuln:999});
 place(3900,6400);g.sky.elapsed=340;g.spawnEvent(EVENTS.findIndex(e=>e.kind==='flame_skull'),{test:true});
 const boss=g.enemies.find(e=>e.kind==='flame_skull');if(!boss)throw Error('Boss missing');
 Object.assign(boss,{x:3950,y:6385,faceX:-1,faceY:0});
 p.equipment={hand1:'starter_wand',hand2:null};p.mana=999;
 let dug=false,looted=false,dead=false,lastShot=-1,stage='';
 for(let f=0;f<fps*seconds;f++){
  const t=f*dt;g.time+=dt;g.trainTest.time+=dt;g.sky.elapsed+=dt;
  g.effects=g.effects.filter(e=>(e.life-=dt)>0);
  if(t<13){
   const angle=t*.43+2.6;
   place(3930+Math.cos(angle)*46,6400+Math.sin(angle)*32);
   p.moving=true;p.step=t*6;
   const d=Math.hypot(boss.x-p.x,boss.y-p.y)||1;p.faceX=(boss.x-p.x)/d;p.faceY=(boss.y-p.y)/d;
   if(t>=3&&t<12){const shot=Math.floor((t-3)*1.45);if(shot!==lastShot){lastShot=shot;g.fireSpell(p,.5);}}
   for(const bolt of g.spells){bolt.x+=bolt.vx*dt;bolt.y+=bolt.vy*dt;bolt.life-=dt;bolt.age=(bolt.age||0)+dt;bolt.remaining-=260*dt;}
   g.spells=g.spells.filter(b=>b.life>0&&b.remaining>0);
   boss.hp=boss.maxHp*Math.max(0,1-Math.max(0,t-3)/9);
   if(boss.hp>0)tickFlameSkull(g,boss,[p],dt);
   else if(!dead){dead=true;boss.deathTimer=0;g.effects.push({x:boss.x,y:boss.y,text:boss.skullName,color:'#b9ff79',life:2.5});}
   if(dead)boss.deathTimer+=dt;
   stage=t<3?'CEMETERY AT NIGHT  ·  A flame skull awakens':t<6?'PHASE I  ·  Watch the green warning circles':t<9?'PHASE II  ·  Flames erupt around the boss':t<12?'PHASE III  ·  Multiple eruptions': 'The skull reveals its name';
  }else{
   g.enemies=[];g.spells=[];
   const q=Math.min(1,(t-13)/3);
   place(LICH_TREASURE.x-21-75*(1-q),LICH_TREASURE.y+26*(1-q));
   p.faceX=1;p.faceY=0;p.moving=q<1;p.step=t*6;
   if(t>=16&&!dug){p.equipment={hand1:'shovel',hand2:'occupied'};p.attack=0;startDig(g,p);dug=true;}
   if(p.attack>0){p.attack=Math.max(0,p.attack-dt);tickDig(g,p);}
   if(t>=20.5&&!looted){looted=interactLichTreasure(g,p);}
   if(looted&&t>=21.4){
    p.equipment={hand1:'starter_wand',hand2:'broken_phylactery'};p.mana=999;
    if(Math.floor(t*3)!==lastShot){lastShot=Math.floor(t*3);g.fireSpell(p,0);}
    for(const b of g.spells){b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;b.age=(b.age||0)+dt;b.remaining-=260*dt;}
    g.spells=g.spells.filter(b=>b.life>0&&b.remaining>0);
   }
   stage=t<16?'THE EASTERN GRAVES  ·  Search the soil':t<18?'SHOVEL  ·  Dig to uncover the chest':t<20.5?'DEAD LICH’S TREASURE  ·  The chest rises':t<21.4?'LOOT  ·  Broken Phylactery':'OFFHAND  ·  +20% spell damage and effect size';
  }
  const target=t<13?{x:(p.x+boss.x)/2,y:(p.y+boss.y)/2-12,zoom:1.45}:{x:LICH_TREASURE.x-22,y:LICH_TREASURE.y-10,zoom:1.6};
  renderer.cameraOverride=target;renderer.cameraFollowSpeed=1000;renderer.camera={...target};
  renderer.draw(g,dt,{sealCapture:true});
  c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;c.drawImage(scene,0,0,960,600);
  c.fillStyle='#101c20df';c.fillRect(16,552,928,34);c.fillStyle='#a8e47b';c.fillRect(16,552,3,34);
  c.font='bold 15px system-ui';c.fillStyle='#e8e1c3';c.textAlign='left';c.fillText(stage,30,574);
  if(t>=12&&t<13){
   c.font='bold 20px system-ui';c.textAlign='center';c.fillStyle='#10251fe8';
   c.fillRect(280,490,400,40);c.fillStyle='#bcff95';c.fillText(boss.skullName,480,517);
  }
  await ipcRenderer.invoke('film-frame',canvas.toDataURL('image/png').split(',')[1]);
 }
 if(!dug||!looted)throw Error('Treasure sequence did not complete');
}
