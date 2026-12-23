const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const run=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(run.stdout||'');console.error(run.stderr||'');process.exit(run.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-beholder-water-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript(`(async()=>{
   window.requestAnimationFrame=()=>0;window.Worker=undefined;
   const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
   const {enterWildLands}=await import('./src/wild-lands.mjs');
   const {restoreHunterPet}=await import('./src/hunter-pets.mjs');
   const {actorWaterDepth,drawWaterActor}=await import('./src/actor-water-art.mjs');
   const {drawTrainTest}=await import('./src/train-world-art.mjs');
   const {cycleFollowerControl}=await import('./src/follower-control.mjs');
   const {waterAt}=await import('./src/environment.mjs');
   const a=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Beholder flight test');
   g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=a.library;g.openingBoard=false;
   const checks=[],ok=(label,value)=>{if(!value)throw Error(label);checks.push(label)};
   ok('normal Wild Lands entry',enterWildLands(g,{persistent:true}).ok);
   g.trainTest.preparing=false;g.trainTest.streamDisabled=true;
   Object.assign(p,{x:7690,y:7900,faceX:0,faceY:1});
   const pet=p.hunterPet=Object.assign(restoreHunterPet({kind:'beholder'}),{id:g.nextId++,owner:p.id,x:p.x-20,y:p.y-35});
   for(let i=0;i<100&&p.y<8100;i++)g.update(.05,{keyboard:{y:1}});
   for(let i=0;i<30;i++)g.update(.05,{});
   ok('hero swims while beholder follows above the lagoon',p.swimming&&waterAt(g,pet.x,pet.y)==='water'&&!pet.swimming&&Math.hypot(pet.x-p.x,pet.y-p.y)<85);
   const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(canvas);
   const renderer=new Renderer(canvas,a);renderer.dynamicShadows=false;renderer.cameraOverride={x:pet.x,y:pet.y,zoom:1};renderer.trainScene=null;
   drawTrainTest(renderer,g,.016);
   // Compare the identical real rig through the native water compositor and a direct paint.
   // Deep water must not shift/clip any eye stalk, for all eight directions.
   const sample=document.createElement('canvas');sample.width=sample.height=120;const c=sample.getContext('2d');
   const sheet=document.createElement('canvas');sheet.width=8*120;sheet.height=120;const out=sheet.getContext('2d');
   out.fillStyle='#286278';out.fillRect(0,0,sheet.width,sheet.height);
   let alphaPixels=0;
   for(let i=0;i<8;i++){
    const actor={...pet,faceX:Math.sin(i*Math.PI/4),faceY:Math.cos(i*Math.PI/4),x:pet.x,y:pet.y,moving:false,animationAction:null};
    const render=wet=>{
     c.clearRect(0,0,120,120);c.save();c.translate(60-actor.x,70-actor.y);
     const draw=pose=>renderer.animator.draw(c,pose,g.time,43);
     if(wet)drawWaterActor(c,g,actor,43,draw,{footOffset:1});else draw(actor);
     c.restore();return c.getImageData(0,0,120,120).data;
    };
    const dry=render(false),wet=render(true);
    alphaPixels=wet.reduce((n,value,i)=>n+(i%4===3&&value>0),0);
    ok('complete visible floating rig direction '+i,actorWaterDepth(g,actor)===0&&alphaPixels>25&&dry.every((value,k)=>value===wet[k]));
    out.drawImage(sample,i*120,0);
   }
   cycleFollowerControl(g,p);const y=pet.y;
   for(let i=0;i<15;i++)g.update(.05,{keyboard:{y:1,attack:true}});
   ok('RB-controlled beholder remains airborne',pet.y>y+35&&!pet.swimming&&!p.swimming&&pet.diveDepth===0);
   renderer.cameraOverride={x:pet.x,y:pet.y,zoom:1};drawTrainTest(renderer,g,.016);
   return {checks,sheet:sheet.toDataURL('image/png'),world:canvas.toDataURL('image/png')};
  })()`);
  const out=path.join(root,'test-output','beholder-pet-water');fs.mkdirSync(out,{recursive:true});
  for(const key of ['sheet','world'])fs.writeFileSync(path.join(out,key+'.png'),Buffer.from(result[key].split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,errors}));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1)}
});
