const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','dreamember-lens-native'),label=process.env.WB_RIM_LABEL||'after';
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-dreamember-lens-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1000,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const data=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{surveyPoint}=await import('./src/brinebell-layout.mjs'),{drawDreamRefraction}=await import('./src/dreamember-render.mjs');
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Dreamember QA');g.onSound=g.persist=()=>{};g.phase='play';enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];g.weather=null;g.sky.elapsed=80;g.spriteLibrary=wildboundPolishTest.assets.library;Object.assign(p,{...surveyPoint(486,290),hp:100,room:null,wildLandsRoom:null,trainRide:null});
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1000px;height:760px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);
 enableExpeditionLayers(g);const images={},metrics={},ctx=cv.getContext('2d');
 function shot(name,realm,id,t=3.2){Object.assign(p,{twilightReality:realm});focusExpeditionLayer(g);g.time=t;p.equipment.hand1=id;
 renderer.cameraOverride={x:p.x,y:p.y-15,zoom:0.9};renderer.camera={...renderer.cameraOverride};
 for(let i=0;i<4;i++)renderer.draw(g,.016);images[name]=cv.toDataURL();}
 shot('day-trail',false,'lantern');shot('day-dream',false,'dreamember_lantern');shot('day-dream-motion',false,'dreamember_lantern',3.7);
 shot('void-trail',true,'lantern');shot('void-dream',true,'dreamember_lantern');shot('void-dream-motion',true,'dreamember_lantern',3.7);
 // Native canvas test: only the band may change, and animation must actually alter it.
 const a=document.createElement('canvas');a.width=a.height=360;const c=a.getContext('2d',{willReadFrequently:true}),light={x:180,y:180,radius:150,kind:'lantern'};
 const pix=(t,kind='lantern')=>{c.fillStyle='#304030';c.fillRect(0,0,360,360);drawDreamRefraction(c,[{...light,kind}],t);return c.getImageData(0,0,360,360).data};
 const start=pix(0),next=pix(.37),candle=pix(0,'candle');let changed=0,animated=0,bad=0,candleChanged=0;
 for(let y=0;y<360;y++)for(let x=0;x<360;x++){const k=(y*360+x)*4,d=Math.hypot(x-180,y-180);const n=start[k]!==48||start[k+1]!==64||start[k+2]!==48;if(n){changed++;if(d<114||d>154)bad++}if(start[k]!==next[k]||start[k+1]!==next[k+1]||start[k+2]!==next[k+2])animated++;if(candle[k]!==48||candle[k+1]!==64||candle[k+2]!==48)candleChanged++;}
 const times=[];for(let i=0;i<100;i++){const at=performance.now();drawDreamRefraction(c,[light],i/60);times.push(performance.now()-at)}times.sort((a,b)=>a-b);
 metrics.rim={changed,animated,bad,candleChanged,medianMs:times[50],p95Ms:times[95]};
 if(!changed||!animated||bad||candleChanged)throw Error(JSON.stringify(metrics));
 return {images,metrics};
})()`);for(const[name,uri]of Object.entries(data.images))fs.writeFileSync(path.join(out,label+'-'+name+'.png'),Buffer.from(uri.split(',')[1],'base64'));fs.writeFileSync(path.join(out,label+'-report.json'),JSON.stringify({metrics:data.metrics,errors,muted:w.webContents.isAudioMuted()},null,2));console.log(data.metrics,errors);app.exit(errors.length?1:0)}catch(e){console.error(e);fs.writeFileSync(path.join(out,label+'-error.txt'),String(e.stack||e));app.exit(1)}});
