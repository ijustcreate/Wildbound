const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const base=path.resolve(__dirname,'..',process.env.WILDBOUND_VERIFY_APP||'.');
const output=path.resolve(__dirname,'../test-output',process.env.WILDBOUND_AQUARIUM_OUTPUT||'aquarium-travel');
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
 const tube=northernAquariumTube(northernAquariumRoute(t));
 for(const [q,sign,name] of [[tube[0],1,'west'],[tube.at(-1),-1,'east']]){
  place(trainWorld(q,-sign*38,0));p.tunnelMouthAfter=0;tick(1);check(/Enter glass tunnel/.test(trainPrompt(g,p)),name+' surface entrance prompt');
  let draws=draw(name+'-mouth');check(draws.some(d=>d.size===43),name+' surface actor size 43');
  tick(1,{interact:true});check(p.northernTunnel&&!p.swimming,name+' actual interaction enters dry tunnel');
  tick(7,{x:Math.cos(q.a)*sign,y:Math.sin(q.a)*sign});
  check(p.northernTunnel&&tunnelProjection(t,p.x,p.y).distance<61,name+' walked within tube');
  draws=draw(name+'-inside');check(draws.some(d=>d.size===43&&!d.swimming&&Math.abs(d.y-(p.y-p.northernTunnelZ))<1),name+' actor rendered inside with size 43 and rail elevation');
  for(let i=0;i<40&&p.northernTunnel;i++)tick(1,{x:-Math.cos(q.a)*sign,y:-Math.sin(q.a)*sign});
  check(!p.northernTunnel&&!p.swimming,name+' exited to shore');tick();
 }
 const west=tube[0];place(trainWorld(west,-38,0));p.tunnelMouthAfter=0;tick(1);tick(1,{interact:true});check(p.northernTunnel,'Walked through western entrance');
 for(let k=0;k<86;k++){
  const current=tube.reduce((best,q)=>Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?q:best,tube[0]);
  tick(1,{x:Math.cos(current.a),y:Math.sin(current.a)});
 }
 check(p.northernTunnel&&p.x>west.x+350,'Actual normal-input walking toward tunnel middle');draw('middle-walk');
 const current=tube.reduce((best,q)=>Math.hypot(q.x-p.x,q.y-p.y)<Math.hypot(best.x-p.x,best.y-p.y)?q:best,tube[0]);
 tick(8,{x:-Math.sin(current.a),y:Math.cos(current.a)});check(p.northernTunnel&&tunnelProjection(t,p.x,p.y).distance>25,'Walked toward foreground glass wall');draw('middle-near-glass');
 return {checks,images,sizes,title:document.title};
}
