const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','dreamember-mist-native');fs.mkdirSync(out,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-dream-mist-')));app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>app.exit(2),180000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
 await win.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});
 const data=await win.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{dreamRealmSources}=await import('./src/iri-dream.mjs'),{visibleDreamLights}=await import('./src/dreamember-render.mjs'),{drawTwilightWorld}=await import('./src/twilight-reality-art.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Mist QA');g.phase='play';g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;g.sky.elapsed=60;g.enemies=[];Object.assign(p,{x:6200,y:4200,hp:1000,maxHp:1000,room:null,ui:null,equipment:{hand1:'dreamember_lantern'}});enableExpeditionLayers(g);p.twilightReality=true;p.wildLandsRoom=null;focusExpeditionLayer(g);
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1100px;height:800px;z-index:99999';document.body.append(cv);
 const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
 g.time=34;g.trainTest.time=34;const images={},checks=[],check=(b,m)=>{if(!b)throw Error(m);checks.push(m)};
 function frame(){renderer.cameraOverride={x:p.x,y:p.y-12,zoom:1.1};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});}
 for(let i=0;i<4;i++)frame();
 const orig=CanvasRenderingContext2D.prototype.drawImage;
 let paleCalls=0,suppress=false;
 CanvasRenderingContext2D.prototype.drawImage=function(...a){if(this.canvas===renderer.dreamRaw&&a[0]?.width===114&&a[0]?.height===28){paleCalls++;if(suppress)return;}return orig.apply(this,a)};
 const pix=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data;
 let nativeCalls,metrics={};
 try {
  suppress=true;frame();images.before=cv.toDataURL();const rawBefore=pix(renderer.dreamRaw);
  suppress=false;paleCalls=0;frame();images.after=cv.toDataURL();nativeCalls=paleCalls;const rawAfter=pix(renderer.dreamRaw);
  let lighter=0;for(let i=0;i<rawAfter.length;i+=4)if(rawAfter[i]+rawAfter[i+1]+rawAfter[i+2]-rawBefore[i]-rawBefore[i+1]-rawBefore[i+2]>5)lighter++;
  metrics.actual={nativeCalls,lighter};check(nativeCalls>0&&lighter>100,'actual lantern raw scene receives pale animated mist');
  p.equipment.hand1='lantern';paleCalls=0;frame();images.unequipped=cv.toDataURL();check(paleCalls===0,'normal lantern never paints pale mist');
  p.twilightReality=false;focusExpeditionLayer(g);p.equipment.hand1='dreamember_lantern';paleCalls=0;frame();images.ordinary=cv.toDataURL();check(paleCalls===0,'ordinary realm never paints Twilight mist');
  p.twilightReality=true;focusExpeditionLayer(g);
 }finally{CanvasRenderingContext2D.prototype.drawImage=orig;}
 // Native Canvas compositor with fixed true-color flat raster, real world
 // camera/sources, and exact before/after pixel verification of local mask.
 const flat=document.createElement('canvas');flat.width=1000;flat.height=700;const c=flat.getContext('2d');
 const fake={ctx:c,camera:{x:p.x,y:p.y-12,zoom:1.1}};
 const actual=visibleDreamLights(fake.camera,1000,700,dreamRealmSources(g,[p])).find(s=>s.kind==='lantern');
 check(!!actual,'native source actual radius and position');
 const draw=()=>{c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.fillStyle='#66775d';c.fillRect(0,0,1000,700);drawTwilightWorld(fake,g,1000,700);};
 let skip=false,calls=0;
 CanvasRenderingContext2D.prototype.drawImage=function(...a){if(this.canvas===fake.dreamRaw&&a[0]?.width===114&&a[0]?.height===28){calls++;if(skip)return;}return orig.apply(this,a)};
 try{
 skip=true;draw();const base=pix(flat);images.flatBefore=flat.toDataURL();
 skip=false;calls=0;draw();const after=pix(flat);images.flatAfter=flat.toDataURL();
 let inside=0,outside=0,feather=0;
 for(let yy=0;yy<700;yy++)for(let xx=0;xx<1000;xx++){const i=(yy*1000+xx)*4,d=Math.hypot(xx+.5-actual.x,yy+.5-actual.y)/actual.radius;const delta=Math.abs(after[i]-base[i])+Math.abs(after[i+1]-base[i+1])+Math.abs(after[i+2]-base[i+2]);if(delta>3){if(d<.78)inside++;else if(d<1.02)feather++;else outside++;}}
 metrics.flat={calls,inside,feather,outside,radius:actual.radius};
 check(inside>100&&feather>0&&outside===0,'mist visible at center and feather only, exterior unchanged');
 g.time+=2;draw();const moved=pix(flat);let moving=0;for(let i=0;i<moved.length;i+=4)if(Math.abs(moved[i]-after[i])+Math.abs(moved[i+1]-after[i+1])+Math.abs(moved[i+2]-after[i+2])>6)moving++;check(moving>100,'mist continues world-anchored drift');metrics.moving=moving;
 const times=[];for(const suppress of [true,false]){skip=suppress;for(let i=0;i<3;i++)draw();const t=performance.now();for(let i=0;i<30;i++)draw();times.push((performance.now()-t)/30);}metrics.compositorMs={old:times[0],new:times[1]};
 }finally{CanvasRenderingContext2D.prototype.drawImage=orig;}
 return {images,checks,metrics};
 })()`);
 for(const [name,uri] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks:data.checks,metrics:data.metrics,errors,muted:win.webContents.isAudioMuted()},null,2));console.log(JSON.stringify({checks:data.checks,metrics:data.metrics,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));clearTimeout(timer);app.exit(1);}
});
