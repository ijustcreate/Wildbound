const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-april-attack-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','april-controlled-attacks',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {cycleFollowerControl}=await import('./src/follower-control.mjs');
 const {villagerAction}=await import('./src/villager-motion.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','April test');
 g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wild Lands entry');
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 g.enemies=[];p.profileId='april-native-test';p.aprilFriend={active:true,campId:'test'};p.equipment={hand1:'sword'};
 const x=7950,y=6640;
 Object.assign(p,{x:x-56,y,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,ui:null,charge:0,attack:0,swimming:false,consumeInput:false});
 const a={id:g.nextId++,kind:'villager',sprite:'villager',villagerId:'april',ownerKey:p.profileId,name:'April',faction:'ally',hp:80,maxHp:80,damage:9,x,y,faceX:1,faceY:0,inventory:[],equipment:{hand1:'april_blade'},equipmentSockets:{}};
 g.villageFollowers=[a];
 const checks=[],images={},rows=[],ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 // Use the actual Wilds controller cycle rather than calling attack directly.
 g.update(.02,{keyboard:{controlCycle:true}});g.update(.02,{keyboard:{}});
 ok(p.controlledFollowerId===a.id&&a.controlledBy===p.id,'Wilds control cycle selects April');
 ok(p.equipment.hand1==='april_blade','April’s actual Trail Blade is active');
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);
 const r=new Renderer(c,assets);r.cameraOverride={x,y,zoom:1};r.dynamicShadows=false;
 const draw=r.animator.draw.bind(r.animator),sample=document.createElement('canvas');sample.width=sample.height=128;
 const pen=sample.getContext('2d'),sheet=document.createElement('canvas');sheet.width=128*8;sheet.height=128*5;const out=sheet.getContext('2d');
 const hash=()=>{const bytes=pen.getImageData(0,0,128,128).data;let h=2166136261;for(let i=0;i<bytes.length;i++){h^=bytes[i];h=Math.imul(h,16777619)}return h>>>0;};
 let observed;
 r.animator.draw=(ctx,actor,t,size,...rest)=>{
  if(actor.villagerId==='april'&&actor.controlledBy===p.id&&!rest[0])observed={actor:{...actor},t,size};
  return draw(ctx,actor,t,size,...rest);
 };
 function samplePose(d,i,label){
  observed=null;r.draw(g,.016);
  ok(observed&&observed.actor.villagerId==='april','actual Wilds draw includes controlled April '+d+' '+label);
  const {actor,t,size}=observed;
  if(i>0&&i<4)ok(villagerAction(actor)==='jump_slash','native slash selected '+d+' '+label);
  pen.clearRect(0,0,128,128);draw(pen,{...actor,x:64,y:90},t,size);
  const value=hash();out.drawImage(sample,d*128,i*128);
  if(d===2&&i===2)images['action-in-wilds']=c.toDataURL('image/png');
  return {hash:value,size,pose:actor.poseTime,action:villagerAction(actor)};
 }
 function tick(n,input={}){for(let i=0;i<n;i++)g.update(.02,{keyboard:input});}
 for(let d=0;d<8;d++){
  const faceX=Math.sin(d*Math.PI/4),faceY=Math.cos(d*Math.PI/4);
  Object.assign(p,{faceX,faceY,attack:0,charge:0});Object.assign(a,{faceX,faceY,cooldown:0,pickupTime:0});
  g.enemies=[];const input={aimX:faceX,aimY:faceY};
  tick(1,input);const row=[samplePose(d,0,'idle')];
  tick(2,{...input,attack:true});ok(p.charge>0,'actual button held charges April '+d);
  tick(1,input);ok(!!a.controlledAttack,'actual button release starts April attack '+d);
  tick(3,input);row.push(samplePose(d,1,'windup'));
  tick(6,input);row.push(samplePose(d,2,'contact'));
  tick(7,input);row.push(samplePose(d,3,'recovery'));
  tick(15,input);ok(!a.controlledAttack,'returns from native attack '+d);row.push(samplePose(d,4,'idle again'));
  ok(new Set(row.slice(1,4).map(v=>v.hash)).size===3,'three visibly distinct rendered attack stages '+d);
  ok(row[1].pose<row[2].pose&&row[2].pose<row[3].pose,'visible pose progresses continuously '+d);
  ok(row.every(v=>v.size===row[0].size),'native scale unchanged '+d);
  rows.push({direction:d,row});
 }
 images['eight-native-directions']=sheet.toDataURL('image/png');
 // Contact should affect a real enemy in the attack lane, with owner attribution.
 let testLane=null;
 for(let i=0;i<8;i++){
  const fx=Math.sin(i*Math.PI/4),fy=Math.cos(i*Math.PI/4),q={x:a.x+35*fx,y:a.y+35*fy};
  if(!g.blocked(q.x,q.y,7)&&!testLane)testLane={...q,fx,fy};
 }
 ok(!!testLane,'valid contact test lane in actual Wilds');
 const e={id:g.nextId++,kind:'skeleton',x:testLane.x,y:testLane.y,homeX:testLane.x,homeY:testLane.y,hp:100,maxHp:100,faction:'enemy',faceX:-testLane.fx,faceY:-testLane.fy,frozen:2,damage:1,speed:0,state:'idle',cooldown:100};
 g.enemies=[e];a.cooldown=0;Object.assign(p,{faceX:testLane.fx,faceY:testLane.fy});
 const input={aimX:testLane.fx,aimY:testLane.fy};tick(2,{...input,attack:true});tick(1,input);
 ok(e.hp===100,'no premature melee hit at windup');
 tick(10,input);ok(e.hp<100,'actual April slash damages enemy at contact');
 ok(e.killedBy===p.id,'April contact credits the controlling player');
 const hp=e.hp;tick(18,input);ok(e.hp===hp,'single release deals one hit only');
 // Switch away during a second manual windup through actual control input.
 g.enemies=[];tick(2,{...input,attack:true});tick(1,input);
 ok(!!a.controlledAttack,'second manual attack starts before control handoff');
 tick(1,{controlCycle:true});tick(1,{});
 ok(!p.controlledFollowerId&&p.equipment.hand1==='sword','return control restores original hero equipment');
 ok(!a.controlledAttack&&a.animationAction!=='jump_slash','manual windup cancelled on handoff');
 // Return to AI mode: the companion still fights and animates against a nearby target.
 a.attackCooldown=0;e.hp=100;e.frozen=2;g.enemies=[e];
 tick(1,{});
 ok(a.animationAction==='jump_slash'&&e.hp<100,'uncontrolled April retains her normal autonomous attack');
 const aiFirst=a.gestureAge||0;let aiPose;
 r.animator.draw=(ctx,actor,t,size,...rest)=>{
  if(actor.villagerId==='april'&&!actor.controlledBy&&!rest[0])aiPose={actor:{...actor},t,size};
  return draw(ctx,actor,t,size,...rest);
 };
 tick(6,{});r.draw(g,.016);
 ok(aiPose&&villagerAction(aiPose.actor)==='jump_slash'&&a.gestureAge>aiFirst,'AI attack uses the same native clip and advances by gesture time');
 images['ai-attack-in-wilds']=c.toDataURL('image/png');
 stopRailwayStream(g.trainTest);return {checks,rows,images};
}
