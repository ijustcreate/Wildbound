const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root,label=process.env.WILDBOUND_TEST_LABEL||'source';
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const q=spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,windowsHide:true,encoding:'utf8',timeout:160000});
 console.log(q.stdout||'',q.stderr||'',q.error||'');process.exit(q.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-car-accel-')));app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});win.webContents.setAudioMuted(true);
 const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),150000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const data=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const dir=path.join(root,'test-output','car-acceleration',label);fs.mkdirSync(dir,{recursive:true});
  fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify({data,errors},null,2));console.log(JSON.stringify({data,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{defaultHouse}=await import('./src/house-design.mjs');
 const {makeCourtCars}=await import('./src/maple-court.mjs');
 const {enterOrExitHouseVehicle,vehicleMotion,vehicleDoorPoint,VEHICLE_SEATS}=await import('./src/house-vehicles.mjs');
 const {carMph}=await import('./src/car-time.mjs'),{CAR_SPEED_PER_MPH}=await import('./src/car-time-speed.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{X,Y}=await import('./src/maple-court.mjs');
 const {hovercarsFor,usePortableVanKey,useHoverBriefcase,tickHovercarPlayer}=await import('./src/museum-hovercar.mjs');
 const {give}=await import('./src/items.mjs'),{carProject}=await import('./src/car-projection.mjs'),{truckAt}=await import('./src/maple-visits.mjs');
 const checks=[],runs=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 function measure(g,p,v,label){
  v.speed=0;v.wheelAngle=0;v.heading=0;v.engineOn=true;
  const dt=.01,pad=p.device.startsWith('pad:'),forward=pad?{vehicleGas:1}:{y:-1},reverse=pad?{vehicleBrake:1}:{y:1};
  let distance=0;const times={},mphs=[10,20,30,40,50,60,66,74,79,82,84,85,86,87,88];
  for(let n=1;n<=6000;n++){
   const shift=vehicleMotion(g,p,forward,dt,true);distance-=shift.dy;
   for(const mph of mphs)if(v.speed>=mph*CAR_SPEED_PER_MPH&&!times[mph])times[mph]=n*dt;
   if(v.speed>=(v.maxSpeed||280)-.01)break;
  }
  const top=v.speed;ok(times[30]>0&&times[60]>times[30]&&top>=150,label+' reaches 30/60 and cap');
  v.speed=95;let brake=0;while(v.speed>0&&brake<1000){vehicleMotion(g,p,reverse,dt,true);brake++;};
  ok(v.speed===0,label+' stops at zero before reverse');
  vehicleMotion(g,p,reverse,dt,true);ok(v.speed<0&&v.speed> -2,label+' reverse begins gradually');
  for(let i=0;i<3000;i++)vehicleMotion(g,p,reverse,dt,true);
  const back=v.speed;ok(back<0&&Math.abs(back)<150,label+' reverse cap');
  let stop=0;while(v.speed<0&&stop<1000){vehicleMotion(g,p,forward,dt,true);stop++;};
  ok(v.speed===0,label+' brakes to zero before forward');
  vehicleMotion(g,p,forward,dt,true);ok(v.speed>0&&v.speed<2,label+' forward starts gradually again');
  runs.push({label,times,top,reverse:back,brake:brake*dt,reverseBrake:stop*dt,distance});
 }
 for(const [label,spec] of [['villa sedan',defaultHouse().vehicles[0]],...makeCourtCars().map(v=>[v.id,v])]){
  const g=new Game(()=>.5);Object.assign(g,{house:defaultHouse(),generatedEnvironment:'house',environment:'house',phase:'play',openingBoard:false,enemies:[],scenery:[],portals:[]});
  const p=g.addPlayer('pad:0'),v={...spec,x:400,y:1168,occupiable:true,heading:0,speed:0,seats:{}};g.house.vehicles=[v];g.terrain.fill('grass');
  Object.assign(p,v.kind==='rv'?vehicleDoorPoint(v,VEHICLE_SEATS[0]):{x:v.x,y:v.y},{hp:100,inventory:[]});g.persist=g.onSound=()=>{};
  ok(enterOrExitHouseVehicle(g,p)&&p.vehicleId===v.id,label+' native driver entry');measure(g,p,v,label);
 }
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Motorist');g.persist=g.onSound=()=>{};g.spriteLibrary=wildboundPolishTest.assets.library;
 ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok,'real Maple entry');
 p.inventory=[];give(p.inventory,'mystery_machine_key',1);give(p.inventory,'futuristic_briefcase',1);give(p.inventory,'magic_essence',4);
 const put=()=>Object.assign(p,{x:X(100),y:Y(70),faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,broomMount:null,wingHover:false,trainDeck:false,swimming:false,vehicleId:null,jumpHeight:0,ui:null});
 const truck=truckAt(110);g.house.vehicles.push(truck);Object.assign(p,carProject(truck,-54,-53));ok(enterOrExitHouseVehicle(g,p)&&p.vehicleId===truck.id,'actual ice cream truck driver entry');measure(g,p,truck,'ice cream truck');truck.speed=0;enterOrExitHouseVehicle(g,p);g.house.vehicles=g.house.vehicles.filter(v=>v!==truck);delete g.trainTest.finalGame.playerTruck;
 put();ok(usePortableVanKey(g,p,p.inventory.findIndex(i=>i?.type==='mystery_machine_key')),'actual Maple Mystery Machine inventory summon');
 const van=hovercarsFor(g).find(v=>v.carryItem==='mystery_machine_key');ok(van&&tickHovercarPlayer(g,p,{},true,0)&&p.vehicleId===van.id,'actual Maple van boarding');measure(g,p,van,'Mystery Machine');
 van.speed=0;tickHovercarPlayer(g,p,{},true,0);g.relicHovercars=[];put();
 ok(useHoverBriefcase(g,p,p.inventory.findIndex(i=>i?.type==='futuristic_briefcase')),'actual hover car inventory summon');
 const hover=hovercarsFor(g).find(v=>v.hover);if(hover)Object.assign(p,{x:hover.x,y:hover.y});ok(hover&&tickHovercarPlayer(g,p,{},true,0)&&p.vehicleId===hover.id,'actual hover car boarding');measure(g,p,hover,'hover car');
 return {checks,runs};
}