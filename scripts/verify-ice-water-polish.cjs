const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:150000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-ice-art-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:720,height:540,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);const errors=[];
 w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),140000);
 try{
  await w.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','ice-water-polish');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  console.log(JSON.stringify({checks:result.checks,images:result.images.map(i=>i.name),shader:result.shader,metrics:result.metrics,muted:w.webContents.isAudioMuted(),errors},null,2));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const [{Game},{Renderer},{enterWildLands},{stopRailwayStream},{nativeWildIceDepthAt,hitNativeWildIce,tickNativeWildIceHeat,nativeWildTile},{wildIceRenderPatches},{drawWildIceLakeDamage,drawIceDamagePatches},{classicIceRenderPatches},{prepareWaterSurface,waterShaderStatus},{waterAt}]=await Promise.all([
  import('./src/core.mjs'),import('./src/render.mjs'),import('./src/wild-lands.mjs'),import('./src/railway-stream.mjs'),import('./src/wild-native-biomes.mjs'),
  import('./src/wild-ice-heat.mjs'),import('./src/wild-ice-lake-art.mjs'),import('./src/ice-thermal.mjs'),import('./src/water-surface.mjs'),import('./src/environment.mjs')]);
 const assets=wildboundPolishTest.assets,checks=[],images=[],metrics={};
 const ok=(s,v)=>{if(!v)throw Error(s);checks.push(s);};
 const make=()=>{const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Ice explorer');g.environment='ice';g.start();g.openingBoard=false;g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.bloom=3;g.enemies=[];return {g,p};};
 const makeCanvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
 const c=makeCanvas(800,600);c.style.cssText='position:fixed;inset:0;width:800px;height:600px';document.body.append(c);
 const r=new Renderer(c,assets);r.dynamicShadows=false;
 const place=(p,x,y)=>Object.assign(p,{x,y,room:null,trainRide:null,pirateRide:null,vehicleId:null,broomMount:null,wingHover:false,swimming:false,underWildIce:false,diveDepth:0,jumpHeight:0,jumpVelocity:0,groundHeight:0,slideX:0,slideY:0,ui:null});
 const light=(p,on)=>{p.equipment.hand1=on?'energy_blade_blue':null;p.equipment.hand2=null;p.energyBladeItem=on?'energy_blade_blue':null;p.energyBladeActive=on;p.energyBladeIdle=0;};
 const tick=(g,n,input={})=>{for(let i=0;i<n;i++){g.enemies=[];g.update(.05,{keyboard:input});}};
 function capture(g,name,x,y,zoom=2.5){
  // View the requested actual world patch, not the distant follow target.
  // This disposable fixture keeps the ordinary renderer's player-follow path.
  const actor=g.players[0],saved={x:actor.x,y:actor.y,swimming:actor.swimming,underWildIce:actor.underWildIce,diveDepth:actor.diveDepth};
  const phase=g.phase,bloom=g.bloom,opening=g.openingBoard;g.phase='play';g.bloom=3;g.openingBoard=false;
  const tile=waterAt(g,x,y);Object.assign(actor,{x,y,swimming:tile==='water',underWildIce:false,diveDepth:0});
  r.cameraOverride={x,y,zoom};Object.assign(r.camera,r.cameraOverride);r.trainScene=null;
  r.draw(g,.016);r.trainScene=null;r.draw(g,.016);
  images.push({name,data:c.toDataURL('image/png')});Object.assign(actor,saved);g.phase=phase;g.bloom=bloom;g.openingBoard=opening;
 }
 for(let tries=0;tries<30&&!prepareWaterSurface();tries++)await new Promise(res=>setTimeout(res,80));
 const shader=waterShaderStatus();ok('native shader or explicit fallback',shader==='webgl'||shader==='fallback');
 // Verify exterior ripple animation independently of shader motion using same
 // shared native rendering path with the bounded non-shader fallback.
 const stamp=makeCanvas(96,64),pen=stamp.getContext('2d',{willReadFrequently:true});
 const bare=[{x:0,y:0,size:16,open:true,depth:'water'},{x:16,y:0,size:16,open:true,depth:'water'}];
 const b={left:0,right:32,top:0,bottom:16},state={time:0};
 const sample=(p,time=0)=>{pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,96,64);state.time=time;drawIceDamagePatches(pen,null,state,b,p);return pen.getImageData(0,0,32,16).data;};
 const a=sample(bare,0),v=sample(bare,.55);
 const color=(data,x,y)=>Array.from(data.slice((y*32+x)*4,(y*32+x)*4+4)).join(',');
 ok('connected opening has no internal stripe',color(a,15,8)===color(a,16,8)&&color(a,16,8)===color(a,14,8));
 const wide=Array.from({length:16},(_,i)=>({x:(i%4)*16,y:Math.floor(i/4)*16,size:16,open:true,depth:'water'}));
 const wideSample=(p,time=0)=>{pen.setTransform(1,0,0,1,0,0);pen.clearRect(0,0,96,64);state.time=time;drawIceDamagePatches(pen,null,state,{left:0,right:64,top:0,bottom:64},p);return pen.getImageData(0,0,64,64).data;};
 const wa=wideSample(wide),wv=wideSample(wide,.55);
 let borderDelta=0,centerDelta=0;
 for(let y=0;y<64;y++)for(let x=0;x<64;x++)if([0,1,2,3].reduce((sum,i)=>sum+Math.abs(wa[(y*64+x)*4+i]-wv[(y*64+x)*4+i]),0)>12){if(y<16||y>47||x<16||x>47)borderDelta++;else centerDelta++;}
 ok('outward ripples animate on banks rather than the joined interior '+borderDelta+'/'+centerDelta,borderDelta>10&&centerDelta===0);
 const mixed=sample([{...bare[0],depth:'shallow'},bare[1]]);
 const luminance=(data,x,y)=>{const i=(y*32+x)*4;return (data[i]+data[i+1]+data[i+2])/3;};
 ok('mixed-depth joining fades the shallow sediment toward the deep cell '+[luminance(mixed,7,8),luminance(mixed,23,8),luminance(mixed,15,8),luminance(mixed,16,8)].join('/'),luminance(mixed,7,8)>luminance(mixed,23,8)+8&&Math.abs(luminance(mixed,15,8)-luminance(mixed,16,8))<10);
 const freeze=wideSample(wide.map(p=>p.y===0?{...p,freezeProgress:.65,freezeMask:1}:p));
 let frostNorth=0,frostCenter=0;for(let y=0;y<64;y++)for(let x=0;x<64;x++){const i=(y*64+x)*4,delta=[0,1,2,3].reduce((sum,k)=>sum+Math.abs(wa[i+k]-freeze[i+k]),0);if(delta>12){if(y<16)frostNorth++;else frostCenter++;}}ok('partial refreeze adds a translucent north-side rind, leaves interior water '+frostNorth+'/'+frostCenter,frostNorth>8&&frostCenter===0);
 const fractures=sample([{x:0,y:0,size:16,open:false,progress:.4},{x:16,y:0,size:16,open:false,progress:.4}]);
 let seamJoined=0;for(let y=0;y<16;y++){const left=(y*32+15)*4,right=(y*32+16)*4;if(fractures[left+3]&&fractures[right+3])seamJoined++;}
 ok('neighbor cracks join across their exact seam',seamJoined>0);
 const thaw=sample([{x:0,y:0,size:16,open:false,heat:true,progress:.7}]);
 ok('gradual heat leaves no distracting preview on intact ice',!thaw.some((v,i)=>i%4===3&&v>0));
 // Actual Classic winter renderer, real equipped blade update and tile state.
 let {g,p}=make();
 const classicSpot={x:432,y:448};place(p,classicSpot.x,classicSpot.y);light(p,true);tick(g,12);
 ok('classic heat keeps solid ice collision while thermal progress builds',classicIceRenderPatches(g).some(p=>p.heat&&p.progress>0&&p.progress<1)&&waterAt(g,classicSpot.x,classicSpot.y)==='ice');
 capture(g,'01-classic-thaw',classicSpot.x,classicSpot.y);
 tick(g,36);
 ok('classic heat opens real shallow water and immutable original cover',waterAt(g,classicSpot.x,classicSpot.y)==='shallow'&&g.terrain[Math.floor(classicSpot.y/32)*50+Math.floor(classicSpot.x/32)]==='ice');
 capture(g,'02-classic-open',classicSpot.x,classicSpot.y);
 light(p,false);place(p,640,448);tick(g,360);
 ok('classic edge refreeze has visual progress',classicIceRenderPatches(g).some(p=>p.open&&p.freezeProgress>0));
 capture(g,'03-classic-refreeze',classicSpot.x,classicSpot.y);
 tick(g,700);ok('classic refreeze returns collision to solid ice',waterAt(g,classicSpot.x,classicSpot.y)==='ice');capture(g,'04-classic-refrozen',classicSpot.x,classicSpot.y);
 // Actual Wild Lands frozen lake, one shallow heat opening and a ragged
 // connected large deep hole created with authoritative impact calls.
 ({g,p}=make());enterWildLands(g,{persistent:true});const t=g.trainTest;t.preparing=false;t.streamDisabled=true;stopRailwayStream(t);
 const deep={x:8784,y:2576},shallow={x:9200,y:5712};place(p,shallow.x,shallow.y);light(p,true);tick(g,12);
 ok('wilds heat leaves solid ice intact before a hole',wildIceRenderPatches(t).some(p=>p.heat&&p.progress>0&&p.progress<1)&&nativeWildTile(t,shallow.x,shallow.y)==='ice');
 capture(g,'05-wild-thaw',shallow.x,shallow.y);tick(g,36);
 ok('wilds opened shallow tile',nativeWildTile(t,shallow.x,shallow.y)==='shallow');capture(g,'06-wild-shallow',shallow.x,shallow.y);
 light(p,false);place(p,deep.x+150,deep.y+140);
 const crackPoint={x:deep.x+8,y:deep.y+8};
 for(let i=0;i<4;i++){hitNativeWildIce(t,crackPoint.x,crackPoint.y);hitNativeWildIce(t,crackPoint.x+16,crackPoint.y);}
 const joined=wildIceRenderPatches(t).filter(v=>!v.open&&!v.heat&&v.progress===.4&&Math.abs(v.x-crackPoint.x)<25&&Math.abs(v.y-crackPoint.y)<10);
 ok('real neighboring 16-unit fatigue cells coexist without opening',joined.length>=2);
 capture(g,'06b-connected-fractures',crackPoint.x+8,crackPoint.y,3);
 const coords=[];
 for(let dy=-4;dy<=4;dy++)for(let dx=-6;dx<=6;dx++){
  if(Math.abs(dx)+Math.abs(dy)>8||dx>=5&&dy===0)continue;
  const x=deep.x+dx*16,y=deep.y+dy*16;
  if(nativeWildIceDepthAt(t,x,y)==='water'){coords.push([x,y]);for(let i=0;i<10;i++)hitNativeWildIce(t,x,y);}
 }
 ok('large real connected hole with irregular extent',coords.length>=80);
 capture(g,'07-wild-large-day',deep.x,deep.y,2.1);
 const bounds={left:deep.x-150,right:deep.x+150,top:deep.y-125,bottom:deep.y+125},perf=makeCanvas(300,250),pc=perf.getContext('2d');
 pc.translate(-bounds.left,-bounds.top);
 const draw=()=>drawWildIceLakeDamage(pc,t,bounds,g);
 const times=[];for(let i=0;i<100;i++){const before=performance.now();draw();times.push(performance.now()-before);}
 const sorted=times.slice(5).sort((a,b)=>a-b);
 metrics.largeHoleCells=coords.length;metrics.artColdMs=times[0];metrics.artWarmMedianMs=sorted[Math.floor(sorted.length*.5)];metrics.artWarmP95Ms=sorted[Math.floor(sorted.length*.95)];
 const dynamic=[];const time=g.time;for(let i=0;i<48;i++){g.time=time+i/6;const before=performance.now();draw();dynamic.push(performance.now()-before);}g.time=time;dynamic.sort((a,b)=>a-b);
 metrics.artChangingTimeMedianMs=dynamic[Math.floor(dynamic.length*.5)];metrics.artChangingTimeP95Ms=dynamic[Math.floor(dynamic.length*.95)];
 // Preserve actual night world lighting while showing opened deep water.
 g.time+=4;capture(g,'08-wild-large-ripples',deep.x,deep.y,2.1);g.time-=4;const oldClock=g.sky.elapsed;g.sky.elapsed=330;capture(g,'08b-wild-large-night',deep.x,deep.y,2.1);g.sky.elapsed=oldClock;
 for(let i=0;i<150;i++){t.time+=.12;tickNativeWildIceHeat(g);}
 const phases=wildIceRenderPatches(t).filter(p=>p.open&&p.x>=deep.x-112&&p.x<=deep.x+112&&p.y>=deep.y-80&&p.y<=deep.y+80);
 ok('large hole freezes perimeter first while interior remains open',phases.some(p=>p.freezeProgress>0)&&phases.some(p=>p.freezeProgress===0));
 capture(g,'09-wild-partial-refreeze',deep.x,deep.y,2.1);
 for(let i=0;i<68;i++){t.time+=.12;tickNativeWildIceHeat(g);}
 ok('fewer center tiles survive late inward freeze',wildIceRenderPatches(t).filter(p=>p.open&&p.x>=deep.x-112&&p.x<=deep.x+112&&p.y>=deep.y-80&&p.y<=deep.y+80).length<phases.length);
 capture(g,'10-wild-inward-refreeze',deep.x,deep.y,2.1);
 return {checks,images,shader,metrics};
}


