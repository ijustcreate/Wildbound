
const path=require('node:path'),fs=require('node:fs'),os=require('node:os');
const root=path.resolve(__dirname,'..');
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const binary=process.env.WILDBOUND_TEST_ELECTRON||require('electron');
 const r=require('node:child_process').spawnSync(binary,[__filename,'--mute-audio'],{env,cwd:root,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-vehicle-ram-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const w=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 w.webContents.setAudioMuted(true);
 const errors=[];w.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 try{
  await w.loadFile(path.join(process.env.WILDBOUND_VERIFY_APP||root,'index.html'),{query:{tools:'1'}});
  await w.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await w.webContents.executeJavaScript('('+verify.toString()+')()');
  const output=path.join(root,'test-output','vehicle-ram-contact');fs.mkdirSync(output,{recursive:true});
  for(const image of result.images)fs.writeFileSync(path.join(output,image.name+'.png'),Buffer.from(image.data.split(',')[1],'base64'));
  const report={checks:result.checks,measure:result.measure,errors};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);app.exit(1);}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {X,Y,courtStructures,onCourt}=await import('./src/maple-court.mjs');
 const {enterOrExitHouseVehicle,vehicleColliderBlocked}=await import('./src/house-vehicles.mjs');
 const {tickHovercarPlayer}=await import('./src/museum-hovercar.mjs');
 const {setDamageDebug,snapshotDamageDebug}=await import('./src/damage-range-debug.mjs');
 const assets=wildboundPolishTest.assets,c=document.createElement('canvas');c.width=960;c.height=700;c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);
 const r=new Renderer(c,assets);r.dynamicShadows=false;
 const checks=[],images=[],measure={},ok=(label,v)=>{if(!v)throw Error(label);checks.push(label);};
 const damage=b=>Object.values(b.sectionDamage||{}).reduce((s,q)=>s+q.damage,0);
 const capture=(g,p,name)=>{r.cameraOverride={x:p.x,y:p.y,zoom:1.35};r.trainScene=null;r.draw(g,.016);images.push({name,data:c.toDataURL('image/png')});};
 function maple(){
  const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Ram test');g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
  ok('enter real Maple',enterWildLands(g,{persistent:true,homeStart:true,finalGame:true}).ok&&onCourt(g.trainTest));
  g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);g.update(.05,{});
  return {g,p,state:g.trainTest.finalGame};
 }
 function place(p,v,x,y,heading=0){
  Object.assign(v,{x,y,heading,speed:0,wheelAngle:0,engineOn:true,seats:{},occupiedBy:null});
  Object.assign(p,{x,y,vehicleId:null,vehicleSeat:null,room:null,ui:null,swimming:false,faceX:0,faceY:-1});
 }
 const tick=(g,gas=-1)=>g.update(.05,{keyboard:{y:gas}});
 // Drive a normal parked car forward into a real cottage's wall rather than a
 // synthetic blocker. Pick an open lane adjacent to a long wall section.
 {
  const {g,p,state}=maple(),v=state.courtCars[0],court=courtStructures(state);
  let selected=null;for(const b of court.cottages)for(const wall of b.walls){
   if(wall.kind!=='wall'||wall.w<100||wall.w<wall.h||wall.y!==b.top)continue;
   const x=wall.x+wall.w/2,y=wall.y-105;
   place(p,v,x,y,Math.PI);v.seats.driver=p.id;p.vehicleId=v.id;p.vehicleSeat='driver';
   if(!vehicleColliderBlocked(g,p,x,y)&&!vehicleColliderBlocked(g,p,x,y+15)){selected={wall,x,y};break;}
  }
  if(!selected)throw Error('No clear cottage approach');
  const {wall,x,y}=selected;place(p,v,x,y,Math.PI);
  ok('enter real parked car',enterOrExitHouseVehicle(g,p)&&p.vehicleId===v.id);
  capture(g,p,'01-cottage-before');
  let partial=false,hit=false,passes=false,trace=false;setDamageDebug('player',true);
  for(let i=0;i<400;i++){
   tick(g);const cells=Object.values(wall.sectionDamage||{});
   if(damage(wall)>0){hit=true;if(!partial&&cells.some(q=>!q.broken)){partial=true;capture(g,p,'02-cottage-progress');}
    trace ||=snapshotDamageDebug(g,'player').some(t=>t.label==='Vehicle damaged section');
   }
   if(p.y>wall.y+wall.h+10){passes=true;break;}
  }
  setDamageDebug('player',false);
  ok('actual throttle impacts real cottage',hit);ok('cottage cracks before fully breaking',partial);
  ok('actual structure selected in diagnostics',trace);ok('driver passes cottage wall without tunneling',passes);
  ok('untouched neighboring wall sections remain',!wall.destroyed&&Object.values(wall.sectionDamage||{}).some(q=>q.broken));
  measure.cottage={travel:p.y-y,damage:damage(wall),sections:Object.keys(wall.sectionDamage).length};
  capture(g,p,'03-cottage-breach');
 }
 // Replay a held accelerator through the portable-car gameplay branch.
 for(const [id,w,h,hover,carryItem] of [['van',88,146,false,'mystery_machine_key'],['hover',60,84,true,'futuristic_briefcase']]){
  const {g,p,state}=maple(),wall=courtStructures(state).walls.find(w=>w.kind==='fence'&&w.x<X(80)&&w.x+w.w>X(80)&&Math.abs(w.y-Y(51))<20);
  const x=X(80),y=Y(51)+115,v={id,scene:'maple:surface',x,y,w,h,hover,carryItem,heading:0,speed:0,engineOn:true,seats:{},fuelTime:30};
  g.relicHovercars=[v];p.inventory[0]={type:'magic_essence',qty:5};place(p,v,x,y);
  ok(id+' boarding',tickHovercarPlayer(g,p,{},true,0)&&p.vehicleId===v.id);
  let hit=false;for(let i=0;i<230;i++){tick(g);hit ||=damage(wall)>0;if(p.y<Y(51)-10)break;}
  ok(id+' real throttle applies contact damage',hit);ok(id+' continues through fence',p.y<Y(51));
  measure[id]={travel:y-p.y,sections:Object.keys(wall.sectionDamage||{}).length};
  capture(g,p,'04-'+id+'-fence-breach');
 }
 // Protected structures remain physically solid in the genuine core update.
 {
  const g=new Game(()=>.5),p=g.addPlayer('keyboard','Ram test'),v={id:'qa-rv',kind:'rv',x:1200,y:1000,w:96,h:208,heading:0,speed:0,seats:{driver:p.id},engineOn:true};
  const wall={kind:'wall',x:960,y:800,w:480,h:18,destructible:false};
  Object.assign(g,{house:{walls:[wall],doors:[],furniture:[],floors:[],pools:[],vehicles:[v]},environment:'house',generatedEnvironment:'house',scenery:[],enemies:[],portals:[],phase:'play',openingBoard:false});
  g.persist=()=>{};g.onSound=()=>{};g.terrain.fill('grass');Object.assign(p,{x:v.x,y:v.y,vehicleId:v.id,vehicleSeat:'driver',hp:100});
  for(let i=0;i<100;i++)tick(g);ok('protected wall never damaged or crossed',!wall.sectionDamage&&p.y>818);
  const at=p.y;for(let i=0;i<80;i++)tick(g,1);ok('driver can reverse away',p.y>at+3);
 }
 return {checks,images,measure};
}



