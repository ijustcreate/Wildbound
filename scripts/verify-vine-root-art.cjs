const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:170000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-vine-art-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');await win.webContents.executeJavaScript('window.__vineBaseline='+JSON.stringify(process.env.WILDBOUND_TEST_LABEL==='before'));
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({error:e.stack}))');if(data.error)throw Error(data.error);
  const out=path.join(root,'test-output','vine-root-art',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,image] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));delete data.images;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{generateWorld}=await import('./src/world.mjs');
 const {HOUSE_KEY}=await import('./src/house-design.mjs'),{drawCreature,creatureMotions}=await import('./src/creature-motion.mjs');
 const {poseAt,projectPoint,directionVector}=await import('./src/player-motion.mjs');
 const {drawVineJaws,drawVineRoot}=await import('./src/vine-pixel-art.mjs');
 localStorage.setItem(HOUSE_KEY,JSON.stringify({active:'qa',designs:[{id:'qa',house:(await import('./src/published-garden-villa.mjs')).default}]}));
 const g=new Game(()=>.5),p=g.addPlayer('keyboard','Vine art QA'),assets=wildboundPolishTest.assets;
 g.start();Object.assign(g,generateWorld(42,'house'),{seed:42,environment:'house',generatedEnvironment:'house',phase:'play',openingBoard:false,bloom:3,event:null,weather:null,enemies:[]});
 g.persist=g.onSound=()=>{};g.spriteLibrary=assets.library;
 if(g.sky)g.sky.elapsed=140;
 const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const model=creatureMotions.vine;ok(!!model,'Actual native snapping vine rig');
 const sheet=document.createElement('canvas');sheet.width=8*84;sheet.height=2*82;
 const sheetCtx=sheet.getContext('2d');sheetCtx.imageSmoothingEnabled=false;sheetCtx.fillStyle='#b1b8a3';sheetCtx.fillRect(0,0,sheet.width,sheet.height);
 const greens=new Set(['263527','52774a','90a652']);const countGreen=(ctx,w,h)=>{const im=ctx.getImageData(0,0,w,h).data;let n=0;for(let i=0;i<im.length;i+=4){if(im[i+3]===255&&greens.has([im[i],im[i+1],im[i+2]].map(x=>x.toString(16).padStart(2,'0')).join('')))n++;}return n};
 const jaw=document.createElement('canvas');jaw.width=128;jaw.height=96;const jc=jaw.getContext('2d');
 metrics.headGreen=[];
 const actions=['idle','bite'];
 for(let a=0;a<2;a++)for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d),actor={kind:'vine',faceX,faceY,state:a?'attack':'idle',hp:100,maxHp:100};
  const clip=model.clips[actions[a]]?actions[a]:Object.keys(model.clips)[0],pose=poseAt(model,clip,a?Math.floor(model.clips[clip].length/2):0);
  sheetCtx.save();sheetCtx.translate(d*84+42,a*82+65);drawCreature(sheetCtx,actor,0,model,pose);sheetCtx.restore();
  jc.clearRect(0,0,jaw.width,jaw.height);jc.save();jc.translate(64,64);
  const projected=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
  drawVineJaws(jc,projected,d,model.shape,model.palette.face);jc.restore();metrics.headGreen.push({action:clip,d,count:countGreen(jc,jaw.width,jaw.height)});
 }
 images['eight-directions-native']=sheet.toDataURL();const enlarged=document.createElement('canvas');enlarged.width=sheet.width*3;enlarged.height=sheet.height*3;const pen=enlarged.getContext('2d');pen.imageSmoothingEnabled=false;pen.drawImage(sheet,0,0,enlarged.width,enlarged.height);images['eight-directions-x3']=enlarged.toDataURL();
 jc.clearRect(0,0,jaw.width,jaw.height);drawVineRoot(jc,{x:64,y:60});metrics.rootGreen=countGreen(jc,jaw.width,jaw.height);images.root=jaw.toDataURL();
 ok(metrics.headGreen.length===16,'Eight directions idle and bite rendered at native scale');
 const baseline=metrics.headGreen.some(q=>q.count>0);metrics.dotPresent=baseline;
 // Version-independent baseline capture is explicit; patched runs use assertions.
 if(!window.__vineBaseline){ok(!baseline,'No green pixels in any jaw direction or bite frame');ok(metrics.rootGreen>50,'Grounded base leaves use original green palette');}
 const rug=g.house?.furniture?.find(f=>f.kind==='rug');
 ok(!!rug,'Actual authored Garden Villa rug');
 const x=rug.x-12,y=rug.y+rug.h*.48;
 Object.assign(p,{x:x-95,y:y+48,room:null,ui:null,invuln:999});const e={id:g.nextId++,kind:'vine',x,y,hp:100,maxHp:100,speed:0,damage:0,state:'idle',timer:99,cooldown:99,faceX:-1,faceY:0,group:999,animationAction:'idle',playerFrame:0};
 g.configureCreature(e,false);g.enemies=[e];
 const canvas=document.createElement('canvas');canvas.style.cssText='position:fixed;inset:0;width:1100px;height:720px';document.body.append(canvas);const r=new Renderer(canvas,assets);r.setDynamicShadows(false);
 r.cameraOverride={x,y,zoom:2};r.draw(g,.016,{sealCapture:true});images['native-villa-rug']=canvas.toDataURL();
 ok(g.enemies[0].kind==='vine','Native in-world vine beside actual rug');
 return {checks,metrics,images};
}
