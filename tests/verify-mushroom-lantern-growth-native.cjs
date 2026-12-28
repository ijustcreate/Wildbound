const {app,BrowserWindow}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const out=path.join(process.cwd(),'test-output','mushroom-lantern-growth');fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wb-lantern-growth-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1000,height:760,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
try{await w.loadFile(path.join(process.cwd(),'index.html'),{query:{tools:'1'}});const r=await w.webContents.executeJavaScript(`(async()=>{
 await wildboundBoot.ready;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs'),{enableExpeditionLayers,focusExpeditionLayer}=await import('./src/expedition-player-layers.mjs'),{surveyPoint}=await import('./src/brinebell-layout.mjs'),{drawDreamRefraction}=await import('./src/dreamember-render.mjs'),{lightSources}=await import('./src/night-cycle.mjs'),{dreamRealmSources,dreamemberLanternSource}=await import('./src/iri-dream.mjs'),{maxRenderedLightRadius}=await import('./src/lantern-growth.mjs'),{tickGrowth}=await import('./src/strange-mushroom.mjs');
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Lantern QA');g.onSound=g.persist=()=>{};g.phase='play';enterWildLands(g,{persistent:true});g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.enemies=[];g.weather=null;g.sky.elapsed=359;g.spriteLibrary=wildboundPolishTest.assets.library;Object.assign(p,{...surveyPoint(486,290),hp:100,room:null,wildLandsRoom:null,trainRide:null});
 const cv=document.createElement('canvas');cv.style='position:fixed;inset:0;width:1000px;height:760px;z-index:99999';document.body.append(cv);const renderer=new Renderer(cv,wildboundPolishTest.assets);
 enableExpeditionLayers(g);const images={},metrics={},checks=[],check=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 function shot(name,realm,id,grown){
  p.twilightReality=realm;focusExpeditionLayer(g);g.time=3.2;p.equipment.hand1=id;
  if(grown)p.field.mushroomRemaining=7;else delete p.field.mushroomRemaining;
  renderer.cameraOverride={x:p.x,y:p.y-15,zoom:.75};renderer.camera={...renderer.cameraOverride};
  for(let i=0;i<3;i++)renderer.draw(g,.016);
  const light=lightSources(g).find(s=>s.owner==='actor:'+p.id);
  metrics[name]={radius:light.radius,rendered:maxRenderedLightRadius(light),dream:dreamRealmSources(g,[p]).find(x=>x.kind==='lantern')?.radius||0,body:growthBody()};
  images[name]=cv.toDataURL();
 }
 const body=document.createElement('canvas');body.width=body.height=240;const b=body.getContext('2d',{willReadFrequently:true});
 function growthBody(){b.clearRect(0,0,240,240);renderer.animator.draw(b,{...p,x:120,y:160},3.2,48);const data=b.getImageData(0,0,240,240).data;let min=240,max=0;for(let y=0;y<240;y++)for(let x=0;x<240;x++)if(data[(y*240+x)*4+3]>100){min=Math.min(y,min);max=Math.max(y,max);}return max-min+1;}
 shot('01-trail-normal',false,'lantern',false);shot('02-trail-grown',false,'lantern',true);
 shot('03-dreamember-normal',true,'dreamember_lantern',false);shot('04-dreamember-grown',true,'dreamember_lantern',true);
 tickGrowth(p,7);shot('05-dreamember-expired',true,'dreamember_lantern',false);
 shot('06-void-trail-grown',true,'lantern',true);
 check(metrics['01-trail-normal'].radius===280&&metrics['02-trail-grown'].rendered===560,'ordinary lantern light actual rendered radius doubles');
 check(metrics['03-dreamember-normal'].dream===150&&metrics['04-dreamember-grown'].dream===300,'Dreamember reveal doubles');check(metrics['04-dreamember-grown'].body>metrics['03-dreamember-normal'].body*1.7,'native rig and carried sprite grow together');
 check(metrics['05-dreamember-expired'].radius===280&&metrics['05-dreamember-expired'].dream===150,'expiry restores both radii');check(metrics['06-void-trail-grown'].dream===0,'ordinary lantern never gets Dreamember reveal');
 // Rim is painted on its actual scaled boundary, not a fixed 150-unit ring.
 const a=document.createElement('canvas');a.width=a.height=680;const c=a.getContext('2d',{willReadFrequently:true});
 c.fillStyle='#202020';c.fillRect(0,0,680,680);drawDreamRefraction(c,[{x:340,y:340,radius:300,kind:'lantern'}],3.2);
 const px=c.getImageData(0,0,680,680).data;let near=0,far=0;for(let y=0;y<680;y++)for(let x=0;x<680;x++){const i=(y*680+x)*4;if(px[i]!==32||px[i+1]!==32||px[i+2]!==32){const d=Math.hypot(x-340,y-340);if(d<190)near++;if(d>225&&d<310)far++;}}
 check(!near&&far>200,'scaled rainbow edge moves outward rather than staying at default radius');
 c.fillStyle='#202020';c.fillRect(0,0,680,680);drawDreamRefraction(c,[],3.2);check(c.getImageData(340,100,1,1).data[0]===32,'no rainbow with ordinary lantern');
 return {images,metrics,checks};})()`);
for(const[name,data]of Object.entries(r.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));delete r.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({...r,errors,muted:w.webContents.isAudioMuted()},null,2));app.exit(errors.length?1:0);
}catch(e){console.error(e,errors);fs.writeFileSync(path.join(out,'error.txt'),String(e.stack||e));app.exit(1);}});
