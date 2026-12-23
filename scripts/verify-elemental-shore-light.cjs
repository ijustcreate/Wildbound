const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',windowsHide:true,timeout:170000});console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-elemental-light-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1100,height:720,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')().catch(e=>({error:e.stack}))');
  if(data.error)throw Error(data.error);
  const out=path.join(root,'test-output','elemental-shore-light',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,image] of Object.entries(data.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(image.split(',')[1],'base64'));delete data.images;
  fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs'),{enterWildLands}=await import('./src/wild-lands.mjs');
 const {lightSources}=await import('./src/night-cycle.mjs'),{tickWildBiomeSpawns,spawnBoardCardActor,recordWildBiomeDefeat,wildBiomeSafe}=await import('./src/wild-biome-spawns.mjs');
 const {frostmereFrozenLakeDepthAt}=await import('./src/frostmere-lake-layout.mjs');
 const {nativeWildTile}=await import('./src/wild-native-biomes.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Elemental Survey'),assets=wildboundPolishTest.assets;
 g.phase='play';g.persist=g.onSound=()=>{};if(!enterWildLands(g,{persistent:true}).ok)throw Error('entry failed');
 g.openingBoard=false;g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.spriteLibrary=assets.library;
 const t=g.trainTest;g.weather=null;Object.assign(p,{x:8790,y:2570,room:null,ui:null,invuln:999,inventory:[],equipment:{}});
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:1100px;height:720px';document.body.append(c);
 const r=new Renderer(c,assets);r.setDynamicShadows(false);
 const checks=[],images={},metrics={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 for(let i=0;i<40;i++){g.time+=.36;t.time+=.36;tickWildBiomeSpawns(g);}
 const bank=g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey?.startsWith('frostmere-bank-elemental:'));
 ok(bank.length===4,'actual Frostmere four shoreline residents');
 ok(bank.every(e=>e.name==='Ice Elemental'&&nativeWildTile(t,e.homeX,e.homeY)==='snow'&&frostmereFrozenLakeDepthAt(e.homeX,e.homeY)<0&&!wildBiomeSafe(t,e.homeX,e.homeY)),'all four on dry lake banks outside safe zones');
 ok(g.enemies.filter(e=>e.hp>0&&e.wildSpawnKey).length<=24,'streamed global spawn cap');
 const e=bank[0],fire=spawnBoardCardActor(g,'fire_elemental',{x:e.x+198,y:e.y+56},'qa-light',0);
 ok(fire&&fire.kind==='fire_elemental','actual fire elemental created through gameplay factory');
 Object.assign(p,{x:e.x+85,y:e.y+75,room:null,ui:null,invuln:999,inventory:[],equipment:{}});
 r.cameraOverride={x:p.x,y:p.y,zoom:1.2};g.enemies=[e,fire];g.sky.elapsed=330;
 function draw(){r.draw(g,.016,{sealCapture:true});}
 let ground=[],veil=[];draw();function hook(){const world=r.worldLights,originalGround=world.drawGround.bind(world),originalVeil=world.drawNightVeil.bind(world);
 world.drawGround=function(...args){ground=args[1]?.sources?.filter(s=>s.elementalAura)||[];metrics.dynamicField=Boolean(args[1]?.field);return originalGround(...args)};
 world.drawNightVeil=function(...args){veil=args[1]?.sources?.filter(s=>s.elementalAura)||[];return originalVeil(...args)};
 } hook();
 function stat(at){const px=c.width/2+(at.x-r.camera.x)*r.camera.zoom,py=c.height/2+(at.y-r.camera.y)*r.camera.zoom;
  const x=Math.round(px-90),y=Math.round(py-90);
  if(x<0||y<0||x+180>=c.width||y+180>=c.height)throw Error('actor outside sampled viewport '+JSON.stringify({px,py,cam:r.camera,w:c.width,h:c.height}));
  const bytes=c.getContext('2d').getImageData(x,y,180,180).data;let total=[0,0,0],n=0;
  for(let j=0;j<180;j++)for(let i=0;i<180;i++){
   const rad=Math.hypot(i-90,j-90);
   if(rad<46||rad>82)continue;const k=(j*180+i)*4;n++;
   for(let a=0;a<3;a++)total[a]+=bytes[k+a];
  }
  return total.map(x=>x/n);
 }
 function capture(name){draw();images[name]=c.toDataURL('image/png');metrics[name]={ice:stat(e),fire:stat(fire)};}
 capture('night-with-aura');
 ok(ground.length===2&&veil.length===2,'real ground lighting and night veil both receive two elemental lights');
 ok(ground.some(s=>s.owner==='actor:'+e.id&&s.color==='#78dcff')&&ground.some(s=>s.owner==='actor:'+fire.id&&s.color==='#ffae63'),'actual cold and warm source colors');
 const on=[e,fire];g.enemies=[];g.time+=.001;capture('night-without-aura');
 function luminance(v){return v[0]*.2126+v[1]*.7152+v[2]*.0722;}
 for(const key of ['ice','fire'])ok(luminance(metrics['night-with-aura'][key])>luminance(metrics['night-without-aura'][key])+1,key+' actually brightens ground outside sprite');
 g.enemies=on;g.time+=.001;g.sky.elapsed=140;capture('day-with-aura');
 ok(ground.length===2,'daylight still shows local aura');
 g.enemies=[];g.time+=.001;capture('day-without-aura');
 g.sky.elapsed=330;g.enemies=on;g.time+=.001;r.setDynamicShadows(true);hook();draw();capture('dynamic-night-with-aura');
 ok(ground.length===2&&metrics.dynamicField,'same lights enter height-tested dynamic shadows');
 r.setDynamicShadows(false);
 const off=[],withLights=[];
 g.enemies=on;
 // Keep the same two rendered actors, same scene and input; only their
 // hostile-light eligibility changes for this timing-only fixture.
 for(let i=0;i<24;i++){const enabled=i%2===0;e.faction=fire.faction=enabled?'enemy':'ally';g.time+=.016;const start=performance.now();draw();(enabled?withLights:off).push(performance.now()-start);}
 e.faction=fire.faction='enemy';
 off.sort((a,b)=>a-b);withLights.sort((a,b)=>a-b);metrics.cpuDrawMs={offMedian:off[6],onMedian:withLights[6],offMax:off.at(-1),onMax:withLights.at(-1)};
 g.enemies=on;e.hp=0;recordWildBiomeDefeat(g,e);ok(!lightSources(g).some(s=>s.owner==='actor:'+e.id),'defeated elemental light disappears in same simulation tick');
 g.time+=.36;t.time+=.36;tickWildBiomeSpawns(g);ok(!g.enemies.some(e2=>e2.hp>0&&e2.wildSpawnKey===e.wildSpawnKey),'defeat cooldown gates immediate replacement');
 return {checks,metrics,homes:bank.map(e=>[e.homeX,e.homeY]),images};
}

