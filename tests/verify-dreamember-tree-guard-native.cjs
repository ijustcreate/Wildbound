const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','dreamember-tree-guard-native');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-dream-tree-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:800,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const data=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{nativeWildProps}=await import('./src/wild-native-biomes.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{dreamTreeRoot,dreamRootLight,prepareDreamTreeGuard}=await import('./src/dreamember-tree-guard.mjs'),{restoreDreamScene,visibleDreamLights}=await import('./src/dreamember-render.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Tree QA');g.phase='play';g.onSound=g.persist=()=>{};enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=wildboundPolishTest.assets.library;g.weather=null;g.sky.elapsed=60;g.enemies=[];Object.assign(p,{hp:1000,maxHp:1000,room:null,ui:null,equipment:{feet:'moonwalker_shoes',hand1:'dreamember_lantern'}});enableExpeditionLayers(g);p.twilightReality=true;p.wildLandsRoom=null;focusExpeditionLayer(g);
 const images={},checks=[],metrics={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 // Real authored/generative Wild Lands tree, not a mock asset. Search a
 // bounded native area for a full oak with a tall enough projected canopy.
 let tree;for(const [x,y]of [[6200,4200],[3800,3000],[8200,3900],[6400,6400],[11000,4300],[2600,6500]]){g.trainTest.viewZoom=1.4;tree=nativeWildProps(g.trainTest,{left:x-300,right:x+300,top:y-300,bottom:y+300}).filter(o=>o.kind==='tree'&&!o.fallen&&o.size>90).sort((a,b)=>b.size-a.size)[0];if(tree)break;}
 check(!!tree,'native generated tall tree found');const root=dreamTreeRoot(tree);Object.assign(p,{x:root.x,y:root.y-172});g.time=4.25;g.trainTest.time=4.25;
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1100px;height:800px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);renderer.setDynamicShadows(false);
 function frame(){renderer.cameraOverride={x:p.x,y:p.y+12,zoom:.85};renderer.camera={...renderer.cameraOverride};renderer.draw(g,.016,{sealCapture:true});}
 // Let caches settle at the same pose. Temporarily ignore just the new guard
 // draw in test to recreate exactly the previous screen-circle composite.
 for(let i=0;i<4;i++)frame();const orig=CanvasRenderingContext2D.prototype.drawImage;
 CanvasRenderingContext2D.prototype.drawImage=function(...a){if(a[0]===renderer.dreamTreeGuardRaster)return;return orig.apply(this,a)};
 try{frame();images.before=cv.toDataURL();}finally{CanvasRenderingContext2D.prototype.drawImage=orig;}
 const pix=(c)=>c.getContext('2d').getImageData(0,0,c.width,c.height).data,prev=pix(cv);
 frame();images.after=cv.toDataURL();const next=pix(cv),guard=renderer.dreamTreeGuardRaster;check(!!guard,'actual draw armed root silhouette guard');
 const alpha=pix(guard);let protectedPixels=0,changed=0,elsewhere=0;
 for(let i=0;i<alpha.length;i+=4){const d=Math.abs(prev[i]-next[i])+Math.abs(prev[i+1]-next[i+1])+Math.abs(prev[i+2]-next[i+2]);if(alpha[i+3]>128)protectedPixels++;if(d>15){if(alpha[i+3]>8)changed++;else elsewhere++;}}
 metrics.actual={tree:tree.id,size:tree.size,rootDistance:Math.hypot(p.x-root.x,p.y-root.y),protectedPixels,changed,elsewhere};
 check(protectedPixels>150&&changed>100,'real out-of-range canopy no longer restored '+JSON.stringify(metrics.actual));
 // Root within light, ordinary world, and normal lantern are still renderable.
 Object.assign(p,{x:root.x+40,y:root.y-45});frame();images.inside=cv.toDataURL();
 p.twilightReality=false;focusExpeditionLayer(g);frame();images.ordinary=cv.toDataURL();check(renderer.dreamTreeGuardMask==null,'no leftover guard in ordinary world');
 p.twilightReality=true;focusExpeditionLayer(g);p.equipment.hand1='lantern';frame();images.trail=cv.toDataURL();check(renderer.dreamTreeGuardMask==null,'plain Trail Lantern has no Dreamember guard');
 // Exact compositing proof using real Canvas: out-of-root canopy's sprite
 // alpha suppresses only occupied pixels; a later actor punches through;
 // a root-side tree itself retains its original mask eligibility.
 p.equipment.hand1='dreamember_lantern';Object.assign(p,{x:100,y:100});const out=document.createElement('canvas'),raw=document.createElement('canvas');out.width=raw.width=384;out.height=raw.height=384;
 const c=out.getContext('2d'),r=raw.getContext('2d'),ren={ctx:c};c.fillStyle='#402070';c.fillRect(0,0,384,384);r.fillStyle='#60a040';r.fillRect(0,0,384,384);
 const outside={kind:'tree',x:100,y:270,rootY:270,size:100},inside={kind:'tree',x:120,y:125,rootY:125,size:100};
 const guard2=prepareDreamTreeGuard(ren,g,[{tree:outside},{tree:inside}]);check(!!guard2,'native Canvas mask prepared');
 guard2.activate();try{guard2.subject({tree:outside});c.fillStyle='#fff';c.fillRect(60,140,80,60);guard2.subject({tree:inside});c.fillRect(120,140,20,30);guard2.subject({enemy:{}});c.fillRect(80,160,10,10);}finally{guard2.finish();}
 // Give graded scene known pixel values independent of placeholder mask art.
 c.fillStyle='#402070';c.fillRect(0,0,384,384);
 restoreDreamScene(ren,raw,[{kind:'lantern',x:100,y:85,radius:150}],384,384,0);
 const pixel=(x,y)=>Array.from(c.getImageData(x,y,1,1).data).join(',');
 check(pixel(70,151)==='64,32,112,255','outside root retains Void exactly');
 check(pixel(84,164)==='96,160,64,255','foreground actor stays normally lit');
 check(pixel(128,151)==='96,160,64,255','overlapping inside-root tree stays normally lit');
 check(pixel(50,151)==='96,160,64,255','adjacent terrain remains normal');
 check(dreamRootLight({x:100,y:100},[{kind:'lantern',x:100,y:85,groundY:100,radius:150}])===1,'ground root center');
 check(dreamRootLight({x:100,y:231},[{kind:'lantern',x:100,y:85,groundY:100,radius:150}])>0,'ground root feather');
 check(dreamRootLight({x:100,y:251},[{kind:'lantern',x:100,y:85,groundY:100,radius:150}])===0,'ground root outside');
 return {images,checks,metrics};
})()`);for(const[name,uri]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks:data.checks,metrics:data.metrics,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(data.checks,data.metrics,errors);app.exit(errors.length?1:0)}catch(e){console.error(e);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1)}});
