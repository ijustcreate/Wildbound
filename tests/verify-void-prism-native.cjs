const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','void-prism-native');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-prism-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1100,height:820,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const data=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{TWILIGHT_PYRAMID_CHAMBER:C,TWILIGHT_PYRAMID_ROOM:ROOM,voidPyramidChamberBlocked}=await import('./src/twilight-pyramid-layout.mjs'),{drawVoidPrism,drawVoidPrismGround,prismPose,prismRotationFrame,prismWisps,PRISM_STEPS}=await import('./src/void-pyramid-prism-art.mjs');
 const g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Prism QA');g.onSound=g.persist=()=>{};g.phase='play';enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];g.weather=null;g.sky.elapsed=80;g.spriteLibrary=wildboundPolishTest.assets.library;enableExpeditionLayers(g);
 Object.assign(p,{x:C.x+34,y:C.y+55,hp:100,room:null,wildLandsRoom:ROOM,twilightReality:true});focusExpeditionLayer(g);if(g.trainTest.design.activeRoom!==ROOM)throw Error('wrong room');
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1100px;height:820px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);
 const images={},metrics={},checks=[];const check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 function shot(name,id,t,x,y){g.time=t;g.trainTest.time=t;Object.assign(p,{x,y});p.equipment.hand1=id;renderer.cameraOverride={x:C.x,y:C.y-38,zoom:1.0};renderer.camera={...renderer.cameraOverride};for(let i=0;i<4;i++)renderer.draw(g,.016);images[name]=cv.toDataURL();}
 for(let i=0;i<8;i++)shot('face-'+i,'lantern',i/(8*.19)+.015,C.x+34,C.y+56);
 shot('gold','dreamember_lantern',.18,C.x+10,C.y+23);shot('partial','dreamember_lantern',.18,C.x+132,C.y+19);shot('outside','dreamember_lantern',.18,C.x+185,C.y+100);
 check(new Set(Array.from({length:8},(_,i)=>JSON.stringify(prismPose(i*4)))).size===8,'eight distinct key facings');
 check(prismRotationFrame(0)===0&&prismRotationFrame(1/.19+.00001)===0&&PRISM_STEPS===32,'32 native poses with smooth wrap');
 const pos=Array.from({length:8},(_,i)=>prismWisps(i*.4));check(pos.every(v=>v.length===3)&&pos.some(v=>v.some(w=>w.depth<0))&&pos.some(v=>v.some(w=>w.depth>0)),'wisps orbit behind and in front');
 check(!voidPyramidChamberBlocked(C.x,C.y,8),'center remains walkable');
 // Native isolated transparent crystal stamps are sampled for actual palette.
 const a=document.createElement('canvas');a.width=180;a.height=180;const c=a.getContext('2d',{willReadFrequently:true});
 const capture=(lights)=>{c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,180,180);c.translate(90-C.x,130-C.y);drawVoidPrismGround(c,.18,lights);drawVoidPrism(c,.18,lights);c.setTransform(1,0,0,1,0,0);return c.getImageData(0,0,180,180).data};
 const colors=pixels=>{let gold=0,purple=0;for(let i=0;i<pixels.length;i+=4){const [r,g,b,a]=pixels.slice(i,i+4);if(a>210){if(r>b*1.31&&g>b*1.14)gold++;if(b>g*1.30&&b>r*1.12)purple++;}}return{gold,purple}};
 metrics.purple=colors(capture([]));metrics.gold=colors(capture([{kind:'lantern',x:C.x,y:C.y-40,radius:150}]));metrics.edge=colors(capture([{kind:'lantern',x:C.x+145,y:C.y-40,radius:150}]));
 check(metrics.purple.purple>250&&metrics.purple.gold===0,'native purple outside light');
 check(metrics.gold.gold>250&&metrics.gold.purple===0,'native gold inside light');
 check(metrics.edge.gold>30&&metrics.edge.purple>30,'spatial feather preserves both palettes '+JSON.stringify(metrics.edge));
 const times=[];for(let i=0;i<100;i++){const at=performance.now();drawVoidPrism(c,i/60,[{kind:'lantern',x:C.x+145,y:C.y-40,radius:150}]);times.push(performance.now()-at)}times.sort((a,b)=>a-b);metrics.medianMs=times[50];metrics.p95Ms=times[95];
 return {images,metrics,checks};
})()`);for(const[name,uri]of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(uri.split(',')[1],'base64'));fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({checks:data.checks,metrics:data.metrics,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(data.checks,data.metrics,errors);app.exit(errors.length?1:0)}catch(e){console.error(e);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1)}});
