const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {app,BrowserWindow}=require('electron'),root=path.resolve(__dirname,'..'),out=path.join(root,'test-output','garage-vehicle-footprint');
fs.mkdirSync(out,{recursive:true});app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-garage-qa-')));app.commandLine.appendSwitch('mute-audio');
const timeout=setTimeout(()=>app.exit(2),240000);
app.whenReady().then(async()=>{const w=new BrowserWindow({show:false,width:1000,height:760,webPreferences:{backgroundThrottling:false}});w.webContents.setAudioMuted(true);const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message);});try{
 const file=path.join(out,'fixture.html');fs.writeFileSync(file,'<base href='+JSON.stringify(require('node:url').pathToFileURL(root+path.sep).href)+'>');await w.loadFile(file);
 const result=await w.webContents.executeJavaScript('('+verify+')()');
 for(const [name,url] of Object.entries(result.shots||{}))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'));delete result.shots;
 const report={...result,errors,muted:w.webContents.isAudioMuted()};fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2));if(!result.ok||errors.length)throw Error(result.error||errors.join('\n'));
 clearTimeout(timeout);app.exit(0);
 }catch(e){console.error(e.stack);app.exit(1);}
});
async function verify(){
 const {Game}=await import('./src/core.mjs'),{Assets}=await import('./src/assets.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stockGardenVilla,defaultHouse}=await import('./src/house-design.mjs');
 const {wildHomestead}=await import('./src/wild-homestead-layout.mjs'),{garageBench,nearBench}=await import('./src/treasure-workshop.mjs');
 const {trainWorldBlocked,trainPrompt}=await import('./src/train-test.mjs'),{interactWildHomestead}=await import('./src/wild-homestead.mjs');
 const {houseVehicleEntry,enterOrExitHouseVehicle}=await import('./src/house-vehicles.mjs');
 const {drawWildBuildingGround,wildBuildingSubjects,drawWildBuildingSubject}=await import('./src/wild-landmark-buildings.mjs');
 const {carProject}=await import('./src/car-projection.mjs'),{vehicleGroundIntrusion}=await import('./src/vehicle-ground-footprint.mjs');
 const g=new Game(()=>.42,{deferWorld:true});g.addPlayer('keyboard','Garage Test');g.persist=()=>{};g.onSound=()=>{};
 const assets=new Assets();await assets.load();g.spriteLibrary=assets.library;
 // Exercise the real desktop stock source rather than a web-only saved layout.
 enterWildLands(g,{persistent:true});g.trainTest.preparing=false;g.update(.05,{keyboard:{}});g.portalTransition=null;
 const h=wildHomestead(g.trainTest.design),f=h.floors.find(f=>f.garageBay),b=garageBench(h),v=h.vehicles[0],p=g.players[0],shots={},checks=[];
 const check=(c,label)=>{if(!c)throw Error(label);checks.push(label);};
 const canvas=document.createElement('canvas'),r=new Renderer(canvas,assets);canvas.width=850;canvas.height=770;
 function capture(name,legacy=false){
  const c=r.ctx,z=2.6,cx=f.x+120,cy=f.y+100,bounds={left:cx-850/z/2,top:cy-770/z/2,right:cx+850/z/2,bottom:cy+770/z/2};
  c.clearRect(0,0,850,770);c.fillStyle='#637c46';c.fillRect(0,0,850,770);c.save();c.translate(425,385);c.scale(z,z);c.translate(-cx,-cy);
  drawWildBuildingGround(c,g.trainTest.design,bounds,g);
  const subjects=wildBuildingSubjects(g.trainTest.design,bounds);
  const bench=subjects.find(o=>o.wildBuildingAsset?.kind==='garage-bench');
  if(legacy&&bench)Object.assign(bench,{x:f.x+39,y:f.y+100,depth:f.y+104});
  subjects.push({depth:p.y,hero:true});
  for(const o of subjects.sort((a,b)=>a.depth-b.depth))if(o.hero)r.animator.draw(c,p,g.time,32);else drawWildBuildingSubject(c,g,o);
  c.restore();shots[name]=canvas.toDataURL();
 }
 try{
  Object.assign(p,{x:v.x-60,y:v.y+19});capture('before-old-anchor',true);
  check(b.x===f.x+202&&b.y===f.y+151,'right side window anchor');
  capture('after-new-anchor');
  const {streamRegion}=await import('./src/railway-stream.mjs');const regions=[[v.x,v.y],[v.x-70,v.y],[v.x+70,v.y],[v.x,v.y+70],[v.x,v.y-70],[b.x,b.y+18]];const until=Date.now()+90000;while(!regions.every(([x,y])=>streamRegion(g.trainTest,x,y,100))&&Date.now()<until)await new Promise(resolve=>setTimeout(resolve,100));check(regions.every(([x,y])=>streamRegion(g.trainTest,x,y,100)),'native streamed garage collision ready');check(trainWorldBlocked(g,v.x,v.y,8),'native chassis center blocked');
  const {structureBlocked}=await import('./src/expansion.mjs');const {railwayForestBlocked}=await import('./src/railway-forest.mjs');const {stationBlocked}=await import('./src/railway-station.mjs');const {wildLandsBlocked}=await import('./src/wild-lands-world.mjs');const {railwayTravelSurface}=await import('./src/railway-water.mjs');const lanes=[[-1,0,-20],[-1,0,20],[1,0,-20],[1,0,20],[0,-1,0],[0,1,0]].map(([dx,dy,bias])=>({dx,dy,x:v.x+dx*64,y:v.y+dy*64+bias})).map(q=>({...q,body:trainWorldBlocked(g,q.x,q.y,8),structure:structureBlocked(g,q.x,q.y,8,false,0,0,false,null,false,h),forest:railwayForestBlocked(g.trainTest,q.x,q.y),station:stationBlocked(g.trainTest.design,q.x,q.y,8),world:wildLandsBlocked(g.trainTest.design,q.x,q.y,g.trainTest,8),surface:railwayTravelSurface(g.trainTest.design,q.x,q.y)}));const lane=lanes.find(q=>!q.body);check(lane,'native clear lane beside parked car '+JSON.stringify(lanes));Object.assign(p,{x:lane.x,y:lane.y});for(let i=0;i<40;i++)g.moveActor(p,-lane.dx*2,-lane.dy*2);
  check(!trainWorldBlocked(g,p.x,p.y,8)&&vehicleGroundIntrusion(v,p.x-lane.dx*3,p.y-lane.dy*3,8)>0,'on-foot actor stops at projected chassis: '+JSON.stringify({lane,delta:p.x-v.x,y:p.y-v.y}));
  check(houseVehicleEntry(g,p),'walk-up car interaction');capture('actual-car-stop');
  check(enterOrExitHouseVehicle(g,p)&&p.vehicleId===v.id,'board actual car');check(enterOrExitHouseVehicle(g,p)&&!p.vehicleId&&!trainWorldBlocked(g,p.x,p.y,8),'exit clear on foot');
  Object.assign(p,{x:v.x+60,y:v.y+20});check(houseVehicleEntry(g,p)&&!nearBench(g,p),'right rear door not intercepted by bench');
  Object.assign(p,{x:b.x,y:b.y+18});check(!trainWorldBlocked(g,p.x,p.y,8)&&/GARAGE WORKBENCH/.test(trainPrompt(g,p)),'bench front walkable and prompt');
  capture('bench-front');check(interactWildHomestead(g,p)&&p.ui?.mode==='workshop','actual workshop menu opens');
  p.ui=null;Object.assign(p,{x:v.x,y:v.y});for(let i=0;i<25;i++)g.moveActor(p,lane.dx*3,lane.dy*3);
  check(vehicleGroundIntrusion(v,p.x,p.y,8)===0,'embedded old avatar can retreat');
  return {ok:true,checks,shots};
 }catch(e){return {ok:false,error:e.stack,checks,shots};}
}