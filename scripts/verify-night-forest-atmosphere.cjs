const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,baseline=process.argv.includes('--baseline');
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio',...(baseline?['--baseline']:[])],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:180000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-night-forest-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+verify.toString()+')('+baseline+').catch(e=>({error:e.stack}))');if(result.error)throw Error(result.error);
  const out=path.join(root,'test-output','night-forest-atmosphere',process.env.WILDBOUND_TEST_LABEL||(baseline?'baseline':'source'));fs.mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(baseline){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {wildLandsGround,wildLandsSurfaceAt}=await import('./src/wild-lands-world.mjs');
 const {GameAudio}=await import('./src/audio.mjs'),{CUES}=await import('./src/sound-bank.mjs');
 const forest=baseline?null:await import('./src/night-forest-atmosphere.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Forest QA');
 g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wild Lands entry');
 const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 g.enemies=[];g.weather=null;p.profileId='night-forest-native';p.inventory=[];p.equipment={hand1:'sword'};
 let witnessRoute=null,witnessTime=0;const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);
 const r=new Renderer(c,assets);r.dynamicShadows=false;
 function place(x,y){Object.assign(p,{x,y,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,ui:null,charge:0,attack:0,swimming:false,consumeInput:false,progress:60,invuln:999});r.cameraOverride={x,y,zoom:1.1};r.trainScene=null;t.preparing=false;}
 function draw(){r.draw(g,.016);}
 function capture(name){draw();images[name]=c.toDataURL('image/png');const ctx=c.getContext('2d'),pixels=ctx.getImageData(80,80,c.width-160,c.height-160).data;let sum=0;for(let i=0;i<pixels.length;i+=4)sum+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];metrics[name]=sum/(pixels.length/4);}
 const location=[{x:13780,y:5740},{x:14250,y:6150},{x:15000,y:4950},{x:4210,y:7500}].find(q=>wildLandsGround(t.design,q.x,q.y)==='forest'&&wildLandsSurfaceAt(t.design,q.x,q.y)==='grass');
 ok(!!location,'real East Forest location');place(location.x,location.y);g.sky.elapsed=140;t.time=70;draw();draw();capture('forest-day');
 g.sky.elapsed=330;t.time=90;draw();draw();
 if(!baseline){
  // Choose a clock with a visible naturally seeded tree-to-tree wisp in the real view.
  let found;const bounds={left:location.x-430,right:location.x+430,top:location.y-310,bottom:location.y+310};
  for(let n=0;n<100&&!found;n++){const subjects=[];forest.prepareForestNightWisps(t,bounds,90+n,1,subjects);if(subjects.length)found={time:90+n,subjects};}
  ok(!!found,'actual native trees seed at least one visible wisp');t.time=found.time;
  const route=found.subjects[0].wisp.route;witnessRoute=route;witnessTime=t.time;
  ok(route.stops.every(s=>s.p.source&&s.p.x===s.p.source.x&&s.p.y===(s.p.source.rootY??s.p.source.y)),'wisp orbits native tree roots');
  const old=found.subjects[0].depth,subjects=[];forest.prepareForestNightWisps(t,bounds,t.time+2,1,subjects);ok(subjects.length&&subjects.some(s=>Math.abs(s.depth-old)>.01),'wisps move independently of camera');
  const day=[];ok(forest.prepareForestNightWisps(t,bounds,t.time,0,day)===0&&day.length===0,'no daytime wisps');
 }
 capture('forest-night');
 const samples=[];for(let n=0;n<20;n++){t.time+=1/60;const start=performance.now();draw();samples.push(performance.now()-start);}samples.sort((a,b)=>a-b);metrics.nightDrawMs={median:samples[10],p95:samples[19]};
 if(!baseline){
  const {wispAt}=await import('./src/cemetery-night.mjs');
  if(witnessRoute){
   let best=null,drawn=0,veilSamples=[];const oldVeil=r.worldLights.drawNightVeil.bind(r.worldLights);r.worldLights.drawNightVeil=function(...args){veilSamples.push({halos:args[7]?.length||0,shade:args[6]?.count||0,bounds:args[2],t:t.time,preparing:t.preparing});return oldVeil(...args)};const ctx=r.ctx,oldFill=ctx.fillRect.bind(ctx);ctx.fillRect=function(...a){if(ctx.fillStyle==='#e5fff5')drawn++;return oldFill(...a)};
   for(let i=0;i<20;i++){
    t.time=witnessTime+i*witnessRoute.period/20;const head=wispAt(witnessRoute,t.time);
    place(head.x-50,head.y+55);draw();
    const px=Math.round(c.width/2+(head.x-r.camera.x)*r.camera.zoom),py=Math.round(c.height/2+(head.y-r.camera.y)*r.camera.zoom);
    if(px<10||py<10||px>=c.width-10||py>=c.height-10)continue;
    const pixels=c.getContext('2d').getImageData(px-10,py-10,21,21).data;let peak=0;
    for(let j=0;j<pixels.length;j+=4)peak=Math.max(peak,Math.min(pixels[j],pixels[j+1],pixels[j+2]));
    if(!best||peak>best.peak)best={peak,shot:c.toDataURL('image/png')};
   }
   ctx.fillRect=oldFill;r.worldLights.drawNightVeil=oldVeil;metrics.maxVisibleWispHalos=Math.max(...veilSamples.map(v=>v.halos));metrics.wispPeak=best?.peak;metrics.wispCoreRects=drawn;metrics.wispRoute={stops:witnessRoute.stops.map(s=>({x:s.p.x,y:s.p.y})),period:witnessRoute.period};ok(best&&drawn>0&&metrics.maxVisibleWispHalos>0,'spectral cores actually painted across real player-follow views');images['forest-wisp']=best.shot;
   place(location.x,location.y);draw();
  }
 }
 p.inventory=[{type:'lantern',count:1}];capture('forest-lantern');ok(metrics['forest-lantern']>metrics['forest-night'],'lantern still brightens forest');
 p.inventory=[];place(8200,4300);g.sky.elapsed=330;draw();capture('nonforest-night');
 if(!baseline){
  let list=[];ok(!forest.woodlandGround(t.design,p.x,p.y),'native Frostmere not woodland');forest.prepareForestNightWisps(t,{left:7900,right:8500,top:4000,bottom:4600},t.time,1,list);ok(list.length===0,'snow biome no tree wisps');
  place(location.x,location.y);g.sky.elapsed=330;const state={};const times=[];
  for(let n=0;n<100;n+=.2)if(forest.nextForestHowl(state,g,[p],n,true))times.push(n);
  ok(times.length>=2&&times.slice(1).every((x,i)=>x-times[i]>=22),'periodic howls spaced in actual Wilds state');
  g.sky.elapsed=140;ok(!forest.nextForestHowl(state,g,[p],101,true),'day suppresses howls');g.sky.elapsed=330;
  const a=new GameAudio();a.unlock();const mutedCue=await a.buffer(CUES.forestWolfHowl.files[0]);ok(!!mutedCue&&mutedCue.duration>0,'real bundled wolf howl decodes in WebAudio');
  a.update(g,true);a.forestHowlState={scan:0,next:-1};let called=0;const orig=a.play.bind(a);a.play=(cue,actor)=>{if(cue==='forestWolfHowl'){called++;return;}return orig(cue,actor)};
  a.update(g,true);ok(called===1,'actual native audio mixer schedules forest howl');a.update(g,true);ok(called===1,'no immediate duplicate');
  a.settings.ambience=0;a.forestHowlState={scan:0,next:-1};a.update(g,true);ok(called===1,'muted ambience prevents scheduling');
  a.suspend();
 }
 return {checks,metrics,location,images};
}
