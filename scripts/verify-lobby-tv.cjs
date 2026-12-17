const {app,BrowserWindow}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const root=path.resolve(__dirname,'..');
app.disableHardwareAcceleration();
fs.mkdirSync(path.join(root,'test-output'),{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(root,'test-output/jump-profile-')));
app.whenReady().then(async()=>{
 const window=new BrowserWindow({show:false,webPreferences:{offscreen:true}});
 window.webContents.setAudioMuted(true);
 try{
  await window.loadFile(path.join(root,'index.html'));
  await window.webContents.executeJavaScript('window.wildboundBoot.ready');
  const png=await window.webContents.executeJavaScript(`(async()=>{
   const {LobbyTelevision,drawLobbyTelevision}=await import('./src/lobby-tv.mjs');
   const {TV_SCENES,TV_CAVERN_SCENES,TV_SCENES_PER_LEVEL,TV_SECTION_TILES}=await import('./src/lobby-tv-levels.mjs');
   const canvas=document.createElement('canvas');canvas.width=1040;canvas.height=1440;
   const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#263231';c.fillRect(0,0,1040,680);
   const end=TV_SCENES_PER_LEVEL*TV_SECTION_TILES*16;
   const states=[{level:1,camera:0,time:1},{level:1,camera:end+185,time:7},{level:2,camera:0,time:1},{level:2,camera:end+185,time:7}];
   for(let i=0;i<states.length;i++){
    const tv=new LobbyTelevision(42);tv.join('one');Object.assign(tv,states[i]);tv.players.get('one').x=tv.camera+32;tv.spawnEnemies();
    const x=(i%2)*520,y=Math.floor(i/2)*340;
    c.fillStyle='#eedcae';c.font='18px monospace';c.fillText('Level 1-'+tv.level+(i%2?' finish':' start'),x+12,y+23);
    c.imageSmoothingEnabled=false;tv.draw(c,x+4,y+38,512,288);
   }
   const tv=new LobbyTelevision(42);tv.join('a');tv.join('b');
   const [p,q]=tv.players.values();
   for(let i=0;i<5;i++){
     tv.step(1/14,{a:{right:true},b:{right:true}});
     tv.time=i/14;
     tv.draw(c,i%4*256,680+Math.floor(i/4)*144,256,144);
   }
   drawLobbyTelevision(c,tv,{x:430,y:960});
   const before=tv.score;
   for(const runner of [p,q])Object.assign(runner,{x:227,y:56,grounded:false,dashCooldown:1});
   tv.step(1/60,{});
   if(tv.score-before!==250||p.dashCooldown||q.dashCooldown||p.invulnerable!==q.invulnerable)throw Error('Gem sharing failed');
   q.x+=37;tv.draw(c,520,826,512,288);
   const run=new LobbyTelevision(42);run.join('solo');
   const hero=run.players.get('solo');
   for(let frame=0;frame<178;frame++){
     run.step(1/60,{solo:{right:true,run:true,jump:frame>=5&&frame!==59&&frame!==120}});
     if(frame===113)run.draw(c,0,1142,512,288);
   }
   if(!run.collected.has('gem:0')||!hero.alive||hero.x<260||!hero.grounded)throw Error('Opening jump route missed '+hero.x+' '+hero.y);
   const flower=new LobbyTelevision(42);flower.join('solo');
   flower.players.get('solo').x=130;
   for(let i=0;i<45;i++){
     flower.step(1/60,{solo:{jump:true}});
     if(i===20)flower.draw(c,520,1142,256,144);
   }
   const bloom=flower.pickups().find(i=>i.kind==='flower');
   if(!bloom)throw Error('Missing flower');
   Object.assign(flower.players.get('solo'),{x:bloom.x,y:bloom.y-16,vy:40});
   flower.step(.016,{});flower.step(.016,{solo:{attack:true}});
   if(!flower.fireballs.length)throw Error('Missing shot');
   flower.draw(c,520,1286,256,144);
   flower.camera=270;flower.draw(c,780,1286,256,144);
   const sheet=document.createElement('canvas');sheet.width=896;sheet.height=16*144;
   const pen=sheet.getContext('2d');
   for(const [i,room] of [...TV_SCENES,...TV_CAVERN_SCENES].entries()){
     const sample=new LobbyTelevision(42);sample.level=i<14?1:2;sample.scene=()=>room;
     sample.camera=448;sample.join('one');sample.spawnEnemies();
     for(const dx of [0,192]){
       sample.camera=448+dx;sample.draw(pen,(i<14?0:448)+dx,(i%14)*144,256,144);
     }
   }
   const bonus=new LobbyTelevision(42);bonus.join('one');bonus.enterPipe({key:'bonus',coinCount:30});
   bonus.draw(pen,0,2016,256,144);
   const shells=new LobbyTelevision(42);shells.join('one');
   const a=shells.players.get('one'),e={x:70,y:108,w:13,h:12,vx:-21,vy:0,alive:true,kind:'turtle'};
   shells.enemies.set('fixture',e);
   Object.assign(a,{x:70,y:91,vy:100,grounded:false});
   shells.step(.02,{});if(e.kind!=='shell'||e.vx)throw Error('Tuck failed');
   shells.draw(pen,260,2016,256,144);
   for(let i=0;i<12;i++)shells.step(.016,{one:{left:true}});
   Object.assign(a,{x:e.x-11,y:104,vy:0});shells.step(.016,{});
   if(e.vx!==148)throw Error('Kick failed');
   shells.draw(pen,520,2016,256,144);
   for(let i=0;i<4;i++){
     Object.assign(e,{x:90,y:111,vx:0,wake:.65});shells.time=i*.05;
     shells.draw(pen,i*224,2160,256,144);
   }
   const preview=document.createElement('canvas');preview.width=1024;preview.height=576;
   const frame=preview.getContext('2d');frame.imageSmoothingEnabled=false;
   for(const [i,camera] of [0,end+185,252,end+185].entries()){
     const stage=new LobbyTelevision(42);stage.level=i<2?1:2;stage.camera=camera;
     stage.join('one');stage.spawnEnemies();stage.time=2;
     stage.draw(frame,i%2*512,Math.floor(i/2)*288,512,288);
   }
   return [canvas,sheet,preview].map(c=>c.toDataURL('image/png'));
  })()`);
  fs.mkdirSync(path.join(root,'test-output'),{recursive:true});
  const output=path.join(root,'test-output/lobby-tv-preview.png');
  fs.writeFileSync(output,Buffer.from(png[0].split(',')[1],'base64'));
  fs.writeFileSync(path.join(root,'test-output/jump-layout.png'),Buffer.from(png[1].split(',')[1],'base64'));
  fs.writeFileSync(path.join(root,'test-output/jungle-jump.png'),Buffer.from(png[2].split(',')[1],'base64'));
  console.log(output);app.exit(0);
 }catch(error){console.error(error);app.exit(1);}
});
