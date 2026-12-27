const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const base=path.resolve(__dirname,'..',process.env.WILDBOUND_VERIFY_APP||'.');
const output=path.resolve(__dirname,'../test-output',process.env.WILDBOUND_AQUARIUM_OUTPUT||'lighthouse-gallery');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-aquarium-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1170,height:756,useContentSize:true,webPreferences:{offscreen:true,backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 const timer=setTimeout(()=>app.exit(2),120000);
 try{await win.loadFile(path.join(base,'index.html'),{query:{tools:'1'}});
 const r=await win.webContents.executeJavaScript('('+playtest+')().catch(error=>({failure:error.stack}))');
 if(r.failure)throw Error(r.failure);
 for(const [name,data] of Object.entries(r.images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data,'base64'));
 delete r.images;r.errors=errors;fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(r,null,2));console.log(JSON.stringify(r));if(errors.length)throw Error(errors.join('\n'));app.exit(0);
 }catch(error){console.error(error.stack,errors);app.exit(1);}finally{clearTimeout(timer);}
});
async function playtest(){
 await wildboundBoot.ready;const frame=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;await new Promise(resolve=>frame(resolve));
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {northernAquariumRoute,northernAquariumTube,squidWaterBlocked}=await import('./src/northern-squid-water.mjs');
 const {nearestReefSwimPoint,tunnelProjection}=await import('./src/northern-aquarium-travel.mjs');
 const {trainWorld}=await import('./src/train-track.mjs'),{trainPrompt}=await import('./src/train-test.mjs');
 const {saveSession,restoreSession}=await import('./src/session.mjs');
 const Tools=wildboundPolishTest,g=new Game(()=>.37,{deferWorld:true}),p=g.addPlayer('keyboard','Reef Explorer');
 g.start();g.persist=()=>{};g.onSound=()=>{};
 const checks=[],images={},sizes=[];const check=(ok,name)=>{if(!ok)throw Error(name);checks.push(name);};
 check(enterWildLands(g,{persistent:true}).ok,'Normal Wilds entry');
 const t=g.trainTest;t.terrainStream?.worker.terminate();delete t.terrainStream;t.streamDisabled=true;t.preparing=false;g.sky.elapsed=160;Tools.game=g;Tools.show('play');
 const renderer=new Renderer(document.querySelector('#game-canvas'),Tools.assets);Tools.renderer=renderer;
 const drawActor=renderer.animator.draw.bind(renderer.animator);let actorDraws=[];
 renderer.animator.draw=(c,a,time,size)=>{if(a.id===p.id)actorDraws.push({size,x:a.x,y:a.y,swimming:a.swimming});return drawActor(c,a,time,size);};
 const draw=(name,actor=p)=>{actorDraws=[];renderer.cameraOwnerIds=[actor.id];renderer.cameraOverride={x:actor.x,y:actor.y,zoom:1};renderer.camera={...renderer.cameraOverride};renderer.trainScene=null;renderer.draw(g,.032,{sealCapture:true});images[name]=renderer.canvas.toDataURL().split(',')[1];sizes.push({name,actorDraws});return actorDraws;};
 const tick=(n=1,input={})=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:input});};
 const place=q=>{Object.assign(p,q,{room:null,ui:null,swimming:false,trainDeck:false,underBridge:false,trainGround:0,groundHeight:0,jumpHeight:0,jumpVelocity:0,diveDepth:0,breath:20,charge:0,consumeInput:false});delete p.trainRide;delete p.northernAquarium;delete p.northernTunnel;};
 const {TWILIGHT_LIGHTHOUSE:L}=await import('./src/wildbound-twilight-edge.mjs');
 const {interactLighthouse,lighthousePrompt,blockedLighthouseInterior}=await import('./src/wildbound-twilight-lighthouse.mjs');
 const {lighthouseGalleryLights,galleryRailBroken}=await import('./src/lighthouse-gallery.mjs');
 const position=(dx,dy)=>place({x:L.x+dx,y:L.y+dy});
 position(0,41);check(interactLighthouse(g,p,true),'Entered existing lighthouse');
 position(57,-35);check(interactLighthouse(g,p,true),'Climbed to keeper floor');
 position(57,-35);check(interactLighthouse(g,p,true),'Climbed to lantern floor');
 check(t.design.activeRoom==='twilight-lighthouse-lantern','Native gallery room active');
 position(-64,27);draw('gallery-left');const x0=p.x;tick(12,{x:1});check(p.x>x0+10,'Actual player walking across gallery');draw('gallery-middle');
 tick(13,{x:1});draw('gallery-right');tick(12,{y:-1});draw('gallery-back');
 // Collision and actual core melee strike, not a synthetic break toggle.
 position(0,27);tick(14,{y:-1});check(p.y>=L.y-4&&p.y<L.y+27,'Actual walk stops at solid lantern foot');draw('lantern-collision');
 position(0,-43);draw('behind-lantern');position(0,50);Object.assign(p,{faceX:0,faceY:1});p.equipment.hand1='sword';
 for(let i=0;i<5;i++)g.resolveMelee(p,0,{damage:80});
 const broken=t.twilightLighthouse.brokenGalleryRail||[];check(broken.length>0&&broken.length<24,'Actual sword melee breaks only the targeted rail panel');draw('rail-broken');
 tick(18,{y:1});check(blockedLighthouseInterior(L.x,L.y+83,8,t.design.activeRoom)&&p.y<L.y+79,'Broken panels never permit walking off deck');
 t.twilightLighthouse.lit=true;t.twilightLighthouse.powered=false;position(63,-22);check(lighthouseGalleryLights(g,L).length===1,'Static beam hits player in actual cone');draw('beam-static');
 position(-63,-22);check(lighthouseGalleryLights(g,L).length===0,'Opposite side receives no beam illumination');draw('beam-off-cone');
 position(63,-22);t.twilightLighthouse.powered=true;g.time=8;check(lighthouseGalleryLights(g,L).length===0,'Rotating beam has left original player');draw('beam-rotating');
 return {checks,images,sizes,title:document.title};
}
