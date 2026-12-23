
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-crown-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),125000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','horned-king-shield',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(path.join(out,'shield.png'),Buffer.from(data.image.split(',')[1],'base64'));delete data.image;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length||data.pixelFailures.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game,EVENTS}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {drawSkeleton,skeletonMotions}=await import('./src/skeleton-motion.mjs'),{directionVector}=await import('./src/player-motion.mjs'),{renderLayers}=await import('./src/render-order.mjs');
 const g=new Game(()=>.5);g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};
 const assets=wildboundPolishTest.assets;g.spriteLibrary=assets.library;g.spawnEvent(EVENTS.findIndex(e=>e.kind==='skeleton_boss'));
 const boss=g.enemies.find(e=>e.kind==='skeleton_boss'),checks=[],pixelFailures=[],samples=[];
 const ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 ok(boss.equipment.hand2==='sun_shield'&&boss.equipment.cape==='nightcourt_cloak'&&boss.equipment.head==='horned_king_crown','actual boss has shield, cloak, crown');
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const r=new Renderer(canvas,assets);
 const model=skeletonMotions.skeleton_boss,sheet=document.createElement('canvas');sheet.width=8*128;sheet.height=7*128;
 const out=sheet.getContext('2d');out.imageSmoothingEnabled=false;
 const poses=[['idle',0],['walk',3],['slash',0],['slash',3],['slash',6],['slash',9],['block',2]];
 for(const [row,[action,frame]] of poses.entries())for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d),a={...boss,x:64,y:108,faceX,faceY,moving:action==='walk',animationAction:action,playerFrame:frame,attack:0,blocking:action==='block'};
  const s=document.createElement('canvas');s.width=128;s.height=128;const c=s.getContext('2d');c.imageSmoothingEnabled=false;
  r.animator.draw(c,a,0,76);
  out.drawImage(s,d*128,row*128);
  // Directly exercise the same native rig and capture its resolved compositor order.
  const t=document.createElement('canvas');t.width=128;t.height=128;const pen=t.getContext('2d');pen.translate(64,108);pen.scale(2,2);
  drawSkeleton(pen,a,0,model);
  const order=renderLayers(model,d),shield=order.indexOf('Held item L'),cape=order.indexOf('Cape'),body=order.indexOf('Body and pelvis');
  ok(shield!==-1&&cape!==-1&&body!==-1,'native layers present '+action+' '+frame+' '+d);
  if(d>=3&&d<=5&&!(shield<cape&&shield<body))pixelFailures.push({action,frame,d,order});
  const pixels=c.getImageData(0,0,128,128).data;let summer=0; for(let i=3;i<pixels.length;i+=4)if(pixels[i])summer++;
  ok(summer>200,'rendered actual boss '+action+' '+frame+' '+d);
  samples.push({action,frame,d,shield,cape,body,summer});
 }
 return {checks,pixelFailures,samples,image:sheet.toDataURL('image/png')};
}