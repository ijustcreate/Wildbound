const {app,BrowserWindow}=require('electron');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const source=process.env.WILDBOUND_VERIFY_APP||root;
const output=path.join(root,'test-output','reed-sharks',source===root?'':'packaged');
fs.mkdirSync(output,{recursive:true});
app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-reed-sharks-')));
app.commandLine.appendSwitch('mute-audio');
const timer=setTimeout(()=>{console.error('Reed Shark verification timed out');app.exit(1);},180000);
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:1140,height:750,webPreferences:{backgroundThrottling:false}});
 const web=win.webContents;
 web.setAudioMuted(true);
 const errors=[];
 web.on('console-message',event=>{if(event.level==='error')errors.push(event.message);});
 try{
  await win.loadFile(path.join(source,'index.html'),{query:{tools:'1'}});
  const {images,...report}=await web.executeJavaScript('('+verify+')()');
  for(const [name,data] of Object.entries(images))fs.writeFileSync(path.join(output,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  Object.assign(report,{muted:web.isAudioMuted(),errors,source});
  fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));
  console.log(JSON.stringify(report,null,2));
  app.exit(errors.length||!report.muted?1:0);
 }catch(error){console.error(error,errors);app.exit(1);}
 finally{clearTimeout(timer);}
});
async function verify(){
 await wildboundBoot.ready;
 const sources=['core','wild-lands','wild-lands-world','railway-stream','render','rig-subjects','reed-shark-data','wild-biome-spawns','reed-shark-motion',
  'reed-shark-encounters','definitions','player-motion','project-rigs','player-studio','render-order','enemy-damage','designer','enemy-telegraphs','wild-homestead-layout'];
 const [
  {Game,EVENTS},{enterWildLands},{switchWildLandsLayer,wildLandsSurfaceAt},{stopRailwayStream},{Renderer},{rigSubject},
  {REED_SHARK_HABITATS,reedShark},{tickWildBiomeSpawns,recordWildBiomeDefeat},{validateReedSharkMotion},
  {reedSharkScale},{definitionPack,applyDefinitions},{poseAt},{rigPack},{RigStudio},{captureLayers,capturedLayers,releaseLayers},{damageEnemy},{Designer},{enemyTelegraph},{wildHomestead},
 ]=await Promise.all(sources.map(name=>import('./src/'+name+'.mjs')));
 const images={},report=[],assets=wildboundPolishTest.assets;
 const check=(ok,label)=>{if(!ok)throw Error(label);report.push(label);};
 const canvas=document.createElement('canvas');
 canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none';
 document.body.append(canvas);
 const renderer=new Renderer(canvas,assets);
 renderer.setDynamicShadows(false);
 const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Wheat field explorer');
 g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;
 check(enterWildLands(g,{persistent:true,homeStart:true}).ok,'Entered the normal Wild Lands surface');
 g.openingBoard=false;
 const t=g.trainTest;
 t.noticeUntil=0;t.preparing=false;
 stopRailwayStream(t);t.streamDisabled=true;
 function draw(field,time){
  renderer.cameraOverride={x:field.x,y:field.y-16,zoom:1};
  Object.assign(renderer.camera,renderer.cameraOverride);
  t.time=time;g.time=time;
  renderer.draw(g,.016,{sealCapture:true});
 }
 function crop(field,w=758,h=410){
  const output=document.createElement('canvas');output.width=w;output.height=h;
  const ctx=output.getContext('2d');ctx.imageSmoothingEnabled=false;
  ctx.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,w,h);
  return output.toDataURL();
 }
 const baseSizes=Object.fromEntries(REED_SHARK_HABITATS.map(({kind})=>[kind,reedSharkScale({kind})]));
 const greatest=baseSizes.reed_shark_white,smallest=baseSizes.reed_shark_streamer;
 const otherSizes=Object.entries(baseSizes).filter(([kind])=>kind!=='reed_shark_white').map(([,size])=>size);
 check(greatest>Math.max(...otherSizes)*1.15,'The Great White is larger than every other variant, including matriarchs');
 check(smallest*1.15<Math.min(...otherSizes.filter(size=>size!==smallest)),'Even a Streamer matriarch is smaller than the other varieties');
 const summary=[],studio=new RigStudio(()=>{});
 const figure=document.createElement('canvas');figure.width=960;figure.height=580;
 const pen=figure.getContext('2d');pen.fillStyle='#3f4747';pen.fillRect(0,0,960,580);
 const poseBoard=document.createElement('canvas');poseBoard.width=1320;poseBoard.height=520;
 const posePen=poseBoard.getContext('2d');posePen.fillStyle='#3f4747';posePen.fillRect(0,0,poseBoard.width,poseBoard.height);
 const actions=[['idle',0],['walk',4],['run',5],['swim',3],['swim',8],['jump',7],['windup',8],['pounce',4],['recover',2],['hurt',4],['death',10]];
 posePen.font='15px sans-serif';posePen.fillStyle='#efe3bf';
 for(const [i,[action,frame]] of actions.entries())posePen.fillText(action+' '+frame,20+i*120,24);
 const motions=definitionPack();
 const definitions=rigPack();
 const panel=new Designer(assets,EVENTS,{},()=>{});
 panel.kind=REED_SHARK_HABITATS[0].kind;
 panel.tab='Creature';
 panel.open();
 const picker=Array.from(panel.dialog.querySelectorAll('label')).find(label=>label.textContent.trimStart().startsWith('Preview action'))?.querySelector('select');
 check(['run','swim','jump','pounce','hurt'].every(action=>Array.from(picker?.options||[]).some(option=>option.value===action)),
  'Creature Preview action exposes the Reed Shark animation set');
 picker.value='idle';picker.onchange();panel.animate(.21);
 const idlePreview=panel.canvas.toDataURL();
 picker.value='pounce';picker.onchange();
 panel.animate(.21);
 check(panel.action==='pounce'&&panel.canvas.toDataURL()!==idlePreview,'Creature preview plays Pounce');
 panel.dialog.close();panel.dialog.remove();
 for(const [index,field] of REED_SHARK_HABITATS.entries()){
  if(field.room) switchWildLandsLayer(g,field.room);
  else if(t.design.activeRoom)switchWildLandsLayer(g,null);
  t.preparing=false;t.streamDisabled=true;
  g.enemies=[];
  Object.assign(p,{x:field.x-190,y:field.y+58,faceX:1,faceY:0,invuln:30,trainRide:null,room:null,swimming:false,moving:false});
  const rig=rigSubject(field.kind);
  await studio.setSubject(field.kind);
  check(studio.subject===field.kind&&studio.clip==='walk',field.name+' can be selected in Rig Studio');
  check(['run','swim','swim_idle','jump','windup','pounce','recover','hurt'].every(action=>studio.model.clips[action]),
   field.name+' exposes the new editable clips in Rig Studio');
  captureLayers(rig.data);
  rig.draw(pen,{kind:field.kind,hp:100,faceX:-1,faceY:0},0);
  releaseLayers(rig.data);
  const parts=capturedLayers(rig.data,2);
  check(parts.some(part=>part.bone==='fin')&&parts.some(part=>part.bone==='rearPaw')&&parts.some(part=>part.bone==='eyeR'),
   field.name+' has independently editable fin, rear claw and eye layers');
  const finCanvas=document.createElement('canvas');finCanvas.width=180;finCanvas.height=160;
  const finPen=finCanvas.getContext('2d');
  const rgba=()=>finPen.getImageData(0,0,180,160).data;
  const firstLine=rgba=>Array.from({length:160},(_,y)=>rgba.subarray(y*720,(y+1)*720)).findIndex(row=>row.some((v,i)=>i%4===3&&v>0));
  for(const y of [1,-1]){
   const facing=y===1?'front':'rear';
   const actor={kind:field.kind,hp:100,x:90,y:120,faceX:0,faceY:y,playerFrame:0};
   finPen.setTransform(1,0,0,1,90,120);rig.draw(finPen,actor,0);
   const headTop=firstLine(rgba());
   const noFin=structuredClone(rig.data);
   noFin.visibility={...noFin.visibility,fin:Array(8).fill(false)};
   finPen.resetTransform();finPen.clearRect(0,0,180,160);
   finPen.setTransform(1,0,0,1,90,120);rig.draw(finPen,actor,0,noFin);
   check(headTop+8<=firstLine(rgba()),field.name+' visibly raises its '+facing+' fin above the body');
   finPen.resetTransform();finPen.clearRect(0,0,180,160);
  }
  check(!!rig&&validateReedSharkMotion(field.kind,rig.data)&&definitions[field.kind],field.name+' has an editable saved rig');
  check(Object.keys(rig.data.joints).filter(k=>/^frontPaw|^rearPaw/.test(k)).length===3&&
   !Object.keys(rig.data.joints).some(k=>/tail/i.test(k)),field.name+' uses three paws and no tail bone');
  for(const [action,clip] of Object.entries(rig.data.clips))for(let frame=0;frame<clip.length;frame++){
   if(!Object.values(poseAt(rig.data,action,frame)).flat().every(Number.isFinite))throw Error('Invalid '+field.kind+' '+action);
  }
  for(let n=0;n<22;n++){
   t.time+=.4;
   tickWildBiomeSpawns(g);
   if(g.enemies.filter(a=>a.reedSharkField===field.id).length===field.count)break;
  }
  const school=g.enemies.filter(a=>a.reedSharkField===field.id);
  const count=school.length,leaders=school.filter(a=>a.reedSharkLeader);
  check(count===field.count,field.name+' spawned '+count+' as authored (found '+count+')');
  check(field.count===1?leaders.length===0:leaders.length===1&&leaders[0].sex==='female'&&
   leaders[0].maxHp>school.find(a=>!a.reedSharkLeader).maxHp&&reedSharkScale(leaders[0])>reedSharkScale(school.find(a=>!a.reedSharkLeader)),
   field.name+' has the expected leadership and size');
  check(school.every(a=>wildLandsSurfaceAt(t.design,a.x,a.y)==='grass'),field.name+' spawn positions are on dry ground');
  const start=school.map(a=>[a.x,a.y]);
  const at=t.time;
  for(let n=0;n<35;n++){g.time=t.time=at+n/30;g.tickCombatActors(1/30);}
  check(school.some((a,i)=>Math.hypot(a.x-start[i][0],a.y-start[i][1])>3),field.name+' moved through its field in the real combat loop');
  Object.assign(p,{x:field.x-105,y:field.y+47});
  draw(field,t.time);
  const cropProps=g.scenery.filter(prop=>prop.cropField===field.id);
  check(t.shaderGrass&&renderer.railwayGrass.gl.getError()===0&&cropProps.length>25,field.name+' rendered its crop through WebGL');
  images[field.id]=crop(field);
  const tracked=school.reduce((closest,actor)=>Math.hypot(actor.x-field.x,actor.y-field.y)<
   Math.hypot(closest.x-field.x,closest.y-field.y)?actor:closest);
  const savedPose={x:tracked.x,y:tracked.y,state:tracked.state,attack:tracked.attack};
  const drawActor=renderer.animator.draw;
  let calls=[];
  renderer.animator.draw=function(ctx,actor,time,size){
   if(actor.id===tracked.id)calls.push(size);
   return drawActor.call(this,ctx,actor,time,size);
  };
  try{
   const views=[
    {name:'patrolling inside',x:tracked.x,y:tracked.y,state:'patrol',attack:0},
    {name:'biting inside',x:tracked.x,y:tracked.y,state:'windup',attack:0},
    {name:'pursuing outside',x:field.x+field.w/2+55,y:field.y,state:'hunt',attack:0},
   ];
   for(const {name,...pose} of views){
    Object.assign(tracked,pose);
    calls=[];
    draw(tracked,t.time);
    check(calls.length>0&&calls.every(size=>size===reedSharkScale(tracked)),
     field.name+' draws the full rig at the same size when '+name);
   }
  }finally{
   renderer.animator.draw=drawActor;
   Object.assign(tracked,savedPose);
  }
  if(field.crop==='reedgrass'||field.crop==='cavegrass'){
   const height=(band)=>cropProps.filter(prop=>prop.cropBorder===band).map(prop=>prop.size);
   const short=height('short'),medium=height('medium'),tall=height(undefined);
   check(short.length>0&&medium.length>0&&Math.max(...short)<Math.min(...medium)&&Math.max(...medium)<Math.min(...tall),
    field.name+' has distinct short, medium and tall grass along the edge');
   const prior={x:p.x,y:p.y};
   Object.assign(p,{x:field.x+8,y:field.y+field.h/2+33});
   draw({x:field.x,y:field.y+field.h/2+10},t.time);
   images[field.id+'-grass-border']=crop(field,680,410);
   Object.assign(p,prior);
   draw(field,t.time);
  }
  if(field.crop==='wheat'){
   const begin=t.time;
   Object.assign(p,{faceX:1,faceY:0,moving:true,invuln:30});
   for(let n=0;n<18;n++){
    g.time=t.time=begin+n*.09;
    g.moveActor(p,2.2,0);
    g.tickCombatActors(.09);
    draw(field,t.time);
    images['wheat-frame-'+String(n).padStart(2,'0')]=crop(field,700,384);
   }
   p.moving=false;
  }
  const directions=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
  pen.fillStyle='#efe3bf';pen.font='16px sans-serif';pen.fillText(reedShark(field.kind).name,15,index*145+24);
  for(const [i,[faceX,faceY]] of directions.entries()){
   pen.save();pen.translate(58+i*116,index*145+119);
   const actor={kind:field.kind,hp:100,faceX,faceY,playerFrame:i%3,animationAction:'walk'};
   const result=rig.draw(pen,actor,0);
   check(!!result.frontPawL&&!!result.frontPawR&&!!result.rearPaw,field.id+' facing '+i+' drew a complete tripod');
   pen.restore();
  }
  for(const [i,[action,frame]] of actions.entries()){
   posePen.save();posePen.translate(70+i*120,132+index*122);
   const displayedScale=reedSharkScale({kind:field.kind})/48;
   posePen.scale(displayedScale,displayedScale);
   rig.draw(posePen,{kind:field.kind,hp:action==='death'?0:100,faceX:-1,faceY:1,playerFrame:frame,animationAction:action},0);
   posePen.restore();
  }
  summary.push({field:field.name,crop:field.crop,room:field.room,count,leaders:leaders.length,crops:cropProps.length});
  const victim=school[0];
  const hp=p.hp;p.invuln=0;
  Object.assign(p,{x:victim.x+reedShark(victim.kind).radius+21,y:victim.y,jumpHeight:0});
  Object.assign(victim,{cooldown:0,state:'idle'});
  for(const other of school.slice(1))other.frozen=3;
  let tell=false,airborne=false,landed=false,apex=0;
  const launchX=victim.x;
  for(let n=0;n<43;n++){
   g.time+=.034;t.time+=.034;g.tickCombatActors(.034);
   if(victim.state==='windup'){
    const zone=enemyTelegraph(victim);
    tell ||= zone?.shape==='circle'&&zone.x>launchX;
   }
   if(victim.state==='charge'&&victim.jumpHeight>apex){
    apex=victim.jumpHeight;
    airborne=true;
    if(field.crop==='reedgrass'){
     draw({x:victim.x,y:victim.y},t.time);
     images['mako-pounce']=crop(field,590,330);
    }
   }
   if(airborne&&victim.state==='recover'&&victim.jumpHeight===0&&victim.x>launchX+5)landed=true;
  }
  check(tell&&airborne&&landed&&p.hp<hp,field.name+' telegraphs, leaps forward, lands a hit, and recovers '+
   JSON.stringify({tell,airborne,landed,apex,damage:hp-p.hp,state:victim.state,travel:victim.x-launchX}));
  p.hp=hp;
  if(field.crop==='reedgrass'){
   const lane=[
    {dx:0,dy:-1,edge:field.h/2},{dx:1,dy:0,edge:field.w/2},
    {dx:0,dy:1,edge:field.h/2},{dx:-1,dy:0,edge:field.w/2},
   ].find(d=>Array.from({length:24},(_,n)=>n*11).every(distance=>
    !g.blocked(field.x+d.dx*distance,field.y+d.dy*distance,11)));
   check(!!lane,'The Mako clearing has a walkable chase lane');
   const along=(distance)=>({x:field.x+lane.dx*distance,y:field.y+lane.dy*distance});
   const progress=a=>(a.x-field.x)*lane.dx+(a.y-field.y)*lane.dy;
   const tick=(count=1)=>{for(let n=0;n<count;n++){g.time+=1/30;t.time+=1/30;g.tickCombatActors(1/30);}};
   for(const other of school.slice(1))other.frozen=30;
   Object.assign(victim,along(lane.edge-35),{state:'patrol',attack:0,cooldown:0,reedSharkTarget:null,
    reedSharkReturning:false,reedSharkRearmAt:0,enemyFlinchUntil:0,poseTime:null,reedPounce:null,jumpHeight:0});
   Object.assign(p,along(lane.edge+40),{invuln:0,jumpHeight:0});
   tick();
   check(victim.reedSharkTarget==null,'An unprovoked Mako stays in the field when the player is outside its notice verge');
   damageEnemy(victim,2,'physical',{g,p});
   tick(15);
   check(victim.reedSharkTarget===p.id,'A hit provokes a Mako beyond its normal notice verge');
   for(let i=0;i<24;i++){
    g.moveActor(p,lane.dx*2.2,lane.dy*2.2);
    tick();
   }
   for(let i=0;i<125&&p.hp===hp;i++)tick();
   check(progress(victim)>lane.edge+34&&p.hp<hp,'The Mako runs out of the grass and pounces on the fleeing player');
   draw({x:(victim.x+p.x)/2,y:(victim.y+p.y)/2},t.time);
   images['mako-outside-chase']=crop(field,650,370);
   p.hp=hp;p.invuln=20;
   Object.assign(p,along(lane.edge+210));
   tick(34);
   check(victim.reedSharkReturning&&victim.reedSharkTarget==null&&victim.attack===0,'The Mako breaks pursuit at its field leash');
   const turn=progress(victim);
   Object.assign(p,{x:victim.x-lane.dy*34,y:victim.y+lane.dx*34});
   tick(12);
   check(victim.reedSharkReturning&&victim.reedSharkTarget==null&&progress(victim)<turn,'A nearby player cannot interrupt the trip home');
   Object.assign(p,along(lane.edge+210));
   for(let i=0;i<220&&victim.reedSharkReturning;i++)tick();
   check(!victim.reedSharkReturning&&victim.state==='patrol'&&Math.hypot(victim.x-victim.homeX,victim.y-victim.homeY)<=12.1,
    'The Mako returns to its original field and resumes patrol');
  }
  recordWildBiomeDefeat(g,victim);
  victim.hp=0;
  const before=t.wildBiomeSpawns[victim.wildSpawnKey].defeatedAt;
  t.time+=5;tickWildBiomeSpawns(g);
  check(g.enemies.filter(a=>a.wildSpawnKey===victim.wildSpawnKey&&a.hp>0).length===0&&t.wildBiomeSpawns[victim.wildSpawnKey].defeatedAt===before,
   field.name+' respects the defeated member’s regrowth timer');
 }
 switchWildLandsLayer(g,null);
 t.preparing=false;t.streamDisabled=true;
 g.enemies=[];
 Object.assign(p,{x:12800,y:2600,swimming:false,trainRide:null,room:null});
 for(let i=0;i<18;i++){t.time+=.36;tickWildBiomeSpawns(g);}
 const snakes=g.enemies.filter(actor=>actor.kind==='anaconda'&&actor.hp>0);
 check(snakes.length===1&&snakes[0].wildSpawnBiome==='swamp','Wild Lands wakes one Anaconda in the Bayou');
 draw(snakes[0],t.time);
 images['bayou-anaconda']=crop(snakes[0]);
 const home=wildHomestead(t.design),pool=home.pools[0];
 check(home.board&&home.furniture.some(asset=>asset.id==='homestead:board-rug'&&asset.x<home.board.x&&
  asset.y<home.board.y&&asset.x+asset.w>home.board.x+home.board.w),'The game renders the Homestead board on its woven rug');
 const boardCenter={x:home.board.x+home.board.w/2,y:home.board.y+home.board.h/2};
 Object.assign(p,{x:boardCenter.x,y:home.board.y+home.board.h+26});
 draw(boardCenter,t.time);
 images['homestead-board-rug']=crop(boardCenter,490,370);
 g.enemies=[];
 Object.assign(p,{x:pool.x-45,y:pool.y+32});
 const pet=(id,kind,x)=>({id,kind,x,y:pool.y+2,hp:100,faceX:0,faceY:1});
 p.hunterPet={...pet(901,'wolf',pool.x+36),hunterPet:true};
 g.villageFollowers=[pet(902,'oathless_captain',pool.x+86)];
 g.ghosts=[{...pet(903,'skeleton',pool.x+132),pet:true,ghost:true}];
 draw({x:pool.x+pool.w/2,y:pool.y+25},t.time+.4);
 check(renderer.waterInteractions.stats.kinds?.companion===3,
  'The Homestead pool reflects the hunter pet, recruited companion, and skeleton pet');
 images['homestead-pet-reflections']=crop(pool,590,345);
 applyDefinitions(structuredClone(motions),[],{});
 images['rig-facings']=figure.toDataURL();
 images['rig-actions']=poseBoard.toDataURL();
 return {checks:report.length,report,summary,images};
}
