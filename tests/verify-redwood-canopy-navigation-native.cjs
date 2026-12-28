const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','redwood-canopy-navigation');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-redwood-navigation-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1000,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const r=await w.webContents.executeJavaScript(`(async()=>{
await wildboundBoot.ready;
const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{trainInteraction,trainPrompt}=await import('./src/train-test.mjs'),{moveRedwoodCanopy}=await import('./src/redwood-traversal.mjs'),{lightSources}=await import('./src/night-cycle.mjs'),{dreamRealmSources}=await import('./src/iri-dream.mjs'),{softenRedwoodGround}=await import('./src/redwood-depth-art.mjs'),L=await import('./src/redwood-layout.mjs');
const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Canopy QA');g.onSound=g.persist=()=>{};g.phase='play';enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];g.weather=null;g.sky.elapsed=90;g.spriteLibrary=wildboundPolishTest.assets.library;
const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1000px;height:760px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);
const images={},checks=[],metrics={},check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
function snap(name,zoom=.9){renderer.cameraOverride={x:p.x,y:p.y-(L.REDWOOD_HEIGHTS[p.redwoodTier]||0)-36,zoom};renderer.camera={...renderer.cameraOverride};const times=[];for(let i=0;i<4;i++){let t=performance.now();renderer.draw(g,.016);times.push(performance.now()-t);}images[name]=cv.toDataURL();metrics[name]=times;}
const first=L.REDWOOD_HOLLOWS[0];Object.assign(p,{...first.a,redwoodTier:0,trainGround:0,groundHeight:0,jumpHeight:0});snap('01-ground-approach');
for(const link of L.REDWOOD_HOLLOWS){
  if(link.lower){for(const point of L.REDWOOD_GUIDE.filter(q=>q.tier===link.lower)){
    for(let i=0;i<180;i++){const dx=point.x-p.x,dy=point.y-p.y,d=Math.hypot(dx,dy);if(d<3)break;moveRedwoodCanopy(g,p,{}, {},1/60,dx/d,dy/d,130);}
    check(Math.hypot(point.x-p.x,point.y-p.y)<5&&!p.redwoodFall,'walked guided tier '+link.lower);
  }}
  check(/CLIMB UP/.test(trainPrompt(g,p)),'real climb prompt '+link.lower);
  if(link.lower===3)snap('04-village-final-marked-climb',1.0);
  check(trainInteraction(g,p),'actual interaction crosses '+link.lower);check(p.redwoodTier===link.upper,'tier '+link.upper);
  if(link.upper===1)snap('02-first-landing');
  if(link.upper===3)snap('03-village-bridges');
  if(link.upper===4)snap('05-crown-view');
}
g.sky.elapsed=359;p.equipment.hand1='lantern';snap('06-raised-trail-night',1.05);
const src=lightSources(g).find(s=>s.owner==='actor:'+p.id);check(src.groundLift===366&&src.height===396,'light source is on 366-unit raised deck');
check(renderer.worldLights.groundSlots.has('actor:'+p.id),'raised source actually rastered through native platform pool');
enableExpeditionLayers(g);p.twilightReality=true;focusExpeditionLayer(g);p.equipment.hand1='dreamember_lantern';snap('07-raised-dreamember',1.05);
const dream=dreamRealmSources(g,[p]).find(x=>x.kind==='lantern');check(dream.y===p.y-15-366,'Dreamember window projects on canopy not world floor');
// Raw downsample comparison demonstrates actual lower layer softens only at
// high tier; the composited current canopy is drawn after this operation.
const s=document.createElement('canvas');s.width=1000;s.height=760;const c=s.getContext('2d',{willReadFrequently:true});
function stripes(){for(let y=0;y<760;y++)for(let x=0;x<1000;x+=2){c.fillStyle=x%4?'#305b72':'#9ca991';c.fillRect(x,y,2,1);}}
stripes();const before=c.getImageData(0,0,100,20).data;softenRedwoodGround(c,0);const ground=c.getImageData(0,0,100,20).data;check(before.every((v,i)=>v===ground[i]),'ground level remains untouched');
let times=[];for(let i=0;i<20;i++){const start=performance.now();softenRedwoodGround(c,4);times.push(performance.now()-start);}const after=c.getImageData(0,0,100,20).data;check(after.some((v,i)=>v!==before[i]),'high tier distant layer softened');times.sort((a,b)=>a-b);metrics.focusCost={medianMs:times[10],p95Ms:times[19]};
return {images,checks,metrics};})()`);
for(const[name,data]of Object.entries(r.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete r.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...r,errors,muted:w.webContents.isAudioMuted()},null,2));app.exit(errors.length?1:0);
}catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1);}});
