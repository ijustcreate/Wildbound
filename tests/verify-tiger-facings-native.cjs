const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=process.cwd(),baseline=process.env.WB_TIGER_BASELINE==='1',out=path.join(root,'test-output',baseline?'tiger-before':'tiger-after');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-tiger-facing-')));app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>app.exit(2),180000);
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:1240,height:780,webPreferences:{offscreen:true,backgroundThrottling:false}}),errors=[];
 w.webContents.setAudioMuted(true);w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  const result=await w.webContents.executeJavaScript(`(async()=>{
   await wildboundBoot.ready;
   const {Animator}=await import('./src/animation.mjs'),{Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{directionVector}=await import('./src/player-motion.mjs'),{drawLion,tigerMotion}=await import('./src/lion-motion.mjs'),{captureLayers,releaseLayers,capturedLayers}=await import('./src/render-order.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
   const api=wildboundPolishTest,assets=api.assets,images={},checks=[],faceAreas=[],g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Tiger QA');
   g.persist=g.onSound=()=>{};g.spriteLibrary=assets.library;enterWildLands(g,{persistent:true});g.phase='play';const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);g.sky.elapsed=180;enableExpeditionLayers(g);
   const directions=['S','SW','W','NW','N','NE','E','SE'],actions=['idle','walk','run','windup','pounce','bite','recover','hurt','sit'];
   const sheet=document.createElement('canvas');sheet.width=1200;sheet.height=120*actions.length;const c=sheet.getContext('2d'),single=document.createElement('canvas');single.width=single.height=150;const d=single.getContext('2d'),anim=new Animator(assets);
   let id=0;
   const newTiger=(dir,x,y)=>{const [faceX,faceY]=directionVector(dir),e={id:10000+id++,kind:'tiger',x,y,hp:100,maxHp:100,speed:40,damage:10,state:'hunt',faceX,faceY,group:12};g.configureCreature(e,false);return e};
   for(const twilight of [false,true]){
    c.fillStyle=twilight?'#201c39':'#324c3c';c.fillRect(0,0,sheet.width,sheet.height);c.font='14px monospace';c.fillStyle='#eee8d7';
    for(let row=0;row<actions.length;row++)for(let dir=0;dir<8;dir++){
     const action=actions[row],e=newTiger(dir,75,96),clip=tigerMotion.clips[action],counts=[];
     const frames=[0,Math.floor((clip.length-1)/2),clip.length-1];
     for(let n=0;n<frames.length;n++){
      d.clearRect(0,0,150,150);e.animationAction=action;e.playerFrame=frames[n];
      anim.twilightReality=twilight?{canvas:single,players:new Set(),monsters:new Set([e.id]),dreamLights:[],footLights:new Map(),prepaintedFootLights:new Set([e.id])}:null;
      anim.draw(d,e,10,61);
      const pixels=d.getImageData(0,0,150,150).data;let count=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>100)count++;
      counts.push(count);if(count<100)throw Error('missing tiger '+JSON.stringify({twilight,action,dir,frame:frames[n],count}));
      if(n===1){const x=dir*150,y=row*120;c.drawImage(single,x,y-23);c.fillStyle='#eee8d7';c.fillText(directions[dir]+' '+action,x+10,y+16);}
     }
     checks.push({twilight,action,dir,counts});
    }
    images[(twilight?'void':'normal')+'-facings']=sheet.toDataURL();
   }
   // Layer-level coverage catches the rear head missing even when the body is nonempty.
   for(let dir=0;dir<8;dir++){
    const [faceX,faceY]=directionVector(dir);d.clearRect(0,0,150,150);
    d.save();d.translate(75,96);captureLayers(tigerMotion);drawLion(d,{kind:'tiger',faceX,faceY,animationAction:'idle',playerFrame:0},0,tigerMotion);releaseLayers(tigerMotion);d.restore();
    const face=capturedLayers(tigerMotion,dir).find(v=>v.id==='Face'),n=face.sprite.pixels.filter(Boolean).length;faceAreas.push({dir,n});
   }
   // Exercise the real cached idle/run path, as well as the full world renderer.
   anim.twilightReality=null;const cached=[];
   for(const moving of [false,true])for(let dir=0;dir<8;dir++){const e=newTiger(dir,75,96);e.moving=moving;d.clearRect(0,0,150,150);anim.draw(d,e,10,61);const q=d.getImageData(0,0,150,150).data,n=Array.from(q).filter((v,i)=>i%4===3&&v>100).length;if(n<100)throw Error('missing cached tiger '+dir);cached.push({dir,moving,n});}
   const canvas=document.createElement('canvas');canvas.width=1240;canvas.height=780;document.body.append(canvas);const r=new Renderer(canvas,assets);
   for(const twilight of [false,true]){
    p.twilightReality=twilight;focusExpeditionLayer(g);
    Object.assign(p,{x:8880,y:2600,hp:1000,maxHp:1000,room:null,ui:null,invuln:0,invincible:false,equipment:{}});
    g.enemies=Array.from({length:8},(_,i)=>newTiger(i,8660+(i%4)*146,2440+Math.floor(i/4)*126));g.time=50;
    r.trainScene=null;r.cameraOverride={x:8880,y:2530,zoom:1.4};Object.assign(r.camera,r.cameraOverride);r.draw(g,.016,{sealCapture:true});images[(twilight?'void':'normal')+'-world']=canvas.toDataURL();
   }
   return {checks,faceAreas,cached,images};
  })()`);
  for(const [name,img] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(img.split(',')[1],'base64'));delete result.images;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...result,errors,muted:w.webContents.isAudioMuted()},null,2));
  if(!baseline&&result.faceAreas.some(v=>v.dir>=3&&v.dir<=5&&v.n<50))throw Error('head coverage: '+JSON.stringify(result.faceAreas));
  clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){fs.writeFileSync(path.join(out,'error.json'),JSON.stringify({error:String(e.stack||e),errors}));clearTimeout(timer);app.exit(1);}
});
