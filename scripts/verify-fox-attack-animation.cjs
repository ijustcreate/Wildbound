const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-fox-attack-')));
app.commandLine.appendSwitch('mute-audio');app.disableHardwareAcceleration();
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','fox-attack-animation',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {creatureRenderSize}=await import('./src/render-settings.mjs'),{nightAction,nightMotions}=await import('./src/night-rigs.mjs');
 const {cycleFollowerControl}=await import('./src/follower-control.mjs');
 const {tickNightEnemy}=await import('./src/night-enemies.mjs');
 const {Game:Core}=await import('./src/core.mjs');
 const assets=wildboundPolishTest.assets,checks=[],images={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);
 const r=new Renderer(c,assets);r.dynamicShadows=false;
 const draw=r.animator.draw.bind(r.animator),sample=document.createElement('canvas');sample.width=sample.height=120;
 const pen=sample.getContext('2d');
 const hash=()=>{const bytes=pen.getImageData(0,0,120,120).data;let h=2166136261;for(let i=0;i<bytes.length;i++){h^=bytes[i];h=Math.imul(h,16777619)}return h>>>0};
 const x=7950,y=6640,results=[];
 for(const kind of ['fox_kit','forest_fox','fox','arctic_fox']){
  const g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Fox QA');
  g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
  if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wild Lands entry');
  g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
  g.enemies=[];p.profileId='fox-native-test';
  Object.assign(p,{x:x-56,y,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,ui:null,charge:0,attack:0,swimming:false,consumeInput:false});
  const a={id:g.nextId++,kind,sprite:kind,name:'Fox',faction:'ally',allyOwner:p.id,hp:80,maxHp:80,damage:10,x,y,faceX:1,faceY:0,inventory:[],equipment:{},equipmentSockets:{},speed:88};
  if(kind==='fox_kit')a.wildlifePackKind=kind;
  g.enemies=[a];
  const tick=(n,raw={})=>{for(let i=0;i<n;i++)g.update(.02,{keyboard:raw});};
  tick(1,{controlCycle:true});tick(1);
  ok(p.controlledFollowerId===a.id&&a.controlledBy===p.id,'Wilds controller selects '+kind);
  r.cameraOverride={x,y,zoom:1};
  let observed=null;r.animator.draw=(ctx,actor,t,size,...rest)=>{if(actor.kind===kind&&actor.controlledBy===p.id&&!rest[0])observed={actor:{...actor},t,size};return draw(ctx,actor,t,size,...rest)};
  function capture(label){observed=null;r.draw(g,.016);ok(observed,'actual native actor rendered '+kind+' '+label);return observed}
  const lane=Array.from({length:8},(_,d)=>({fx:Math.sin(d*Math.PI/4),fy:Math.cos(d*Math.PI/4)})).map(({fx,fy})=>({fx,fy,x:x+fx*24,y:y+fy*24})).find(q=>!g.blocked(q.x,q.y,7));
  ok(!!lane,'clear target lane '+kind);const aim={aimX:lane.fx,aimY:lane.fy};Object.assign(p,{faceX:lane.fx,faceY:lane.fy});
  const e={id:g.nextId++,kind:'skeleton',x:lane.x,y:lane.y,homeX:lane.x,homeY:lane.y,hp:100,maxHp:100,faction:'enemy',faceX:-lane.fx,faceY:-lane.fy,frozen:100,damage:1,speed:0,state:'idle',cooldown:100};
  g.enemies=[a,e];
  const idle=capture('idle'),rows=[idle],frames={};
  for(const action of ['swipe','bite']){
   let before=e.hp;tick(action==='bite'?24:2,{...aim,attack:true});tick(1,aim);ok(a.controlledAttack?.nativeAction===action,'input selects '+kind+' '+action);
   const windupFrames=action==='bite'?10:8;tick(windupFrames,aim);const wind=capture(action+' windup');
   ok(wind.actor.poseTime>0&&wind.actor.poseTime< (action==='bite'?.4:.48),'windup pose progresses '+kind+' '+action);
   tick(action==='bite'?12:8,aim);const contact=capture(action+' contact');ok(e.hp<before,'one actual hit '+kind+' '+action);
   const after=e.hp;tick(action==='bite'?14:6,aim);const recover=capture(action+' recover');ok(recover.actor.poseTime>contact.actor.poseTime,'recovery progresses '+kind+' '+action);
   tick(45,aim);ok(e.hp===after,'single hit only '+kind+' '+action);ok(!a.controlledAttack,'ends '+kind+' '+action);rows.push(wind,contact,recover);
   frames[action]={wind:wind.actor.poseTime,contact:contact.actor.poseTime,recover:recover.actor.poseTime,damage:before-after};
  }
  const sheet=document.createElement('canvas');sheet.width=120*8;sheet.height=120*rows.length;const out=sheet.getContext('2d');out.fillStyle='#263e31';out.fillRect(0,0,sheet.width,sheet.height);
  for(let d=0;d<8;d++){
   const hashes=[];let scale=null;
   for(let i=0;i<rows.length;i++){const {actor,t,size}=rows[i];scale??=size;ok(size===scale,'native size stable '+kind+' '+d+' '+i);
    pen.clearRect(0,0,120,120);draw(pen,{...actor,x:60,y:86,faceX:Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4)},t,size);
    hashes.push(hash());out.drawImage(sample,d*120,i*120);
   }
   ok(new Set(hashes.slice(1,4)).size===3,'three distinct swipe frames '+kind+' '+d);
   ok(new Set(hashes.slice(4,7)).size===3,'three distinct bite frames '+kind+' '+d);
   ok(hashes[2]!==hashes[5],'distinct contact pose '+kind+' '+d);
  }
  images[kind+'-eight-directions']=sheet.toDataURL('image/png');
  if(kind==='fox_kit'){tick(2,{...aim,attack:true});tick(1,aim);tick(8,aim);capture('scene swipe');images['actual-fox-swipe']=c.toDataURL('image/png');}
  results.push({kind,frames,scale:idle.size,hp:e.hp});
 }
 // Actual hostile game loop is checked separately from the controlled input.
 const g=new Core(()=>.5);g.phase='play';g.openingBoard=false;g.house=null;g.scenery=[];g.terrain.fill('grass');g.enemies=[];g.traps=[];g.effects=[];
 const p=g.addPlayer('keyboard');Object.assign(p,{x:320,y:320,faceX:-1,faceY:0,hp:1000,maxHp:1000,invuln:0});
 const f={id:g.nextId++,kind:'forest_fox',x:295,y:320,hp:58,maxHp:58,faction:'enemy',damage:10,speed:88,faceX:1,faceY:0,state:'hunt',cooldown:0,flash:0,frozen:0,attack:0,step:0};
 g.enemies=[f];let last='',phases=[],damage=0;
 for(let i=0;i<260;i++){const before=p.hp;g.time+=.05;p.invuln=0;g.tickCombatActors(.05);const phase=f.night?.phase;if(phase!==last){phases.push(phase);last=phase;}damage+=before-p.hp;}
 ok(phases.includes('bite')&&phases.includes('swipe')&&damage>0,'actual enemy loop bite and swipe and player damage');
 return {checks:checks.length,results,enemyPhases:phases,enemyDamage:damage,images};
}
