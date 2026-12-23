const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const root=path.resolve(__dirname,'..'),target=process.env.WILDBOUND_TEST_TARGET||root;
if(!process.versions.electron){
 const env={...process.env};delete env.ELECTRON_RUN_AS_NODE;
 const r=require('node:child_process').spawnSync(require('electron'),[__filename,'--mute-audio'],{cwd:root,env,encoding:'utf8',timeout:180000});
 console.log(r.stdout||'',r.stderr||'',r.error||'');process.exit(r.status??1);
}
const {app,BrowserWindow}=require('electron');app.setPath('userData',fs.mkdtempSync(path.join(os.tmpdir(),'wildbound-damage-debug-')));
app.commandLine.appendSwitch('mute-audio');
app.whenReady().then(async()=>{
 const win=new BrowserWindow({show:false,width:960,height:700,webPreferences:{backgroundThrottling:false}});
 win.webContents.setAudioMuted(true);const errors=[];win.webContents.on('console-message',e=>{if(e.level==='error')errors.push(e.message)});
 const timer=setTimeout(()=>app.exit(1),155000);
 try{
  await win.loadFile(path.join(target,'index.html'),{query:{tools:'1'}});await win.webContents.executeJavaScript('wildboundBoot.ready');
  const result=await win.webContents.executeJavaScript('('+verify.toString()+')()');
  const out=path.join(root,'test-output','damage-range-debug',process.env.WILDBOUND_TEST_LABEL||'source');fs.mkdirSync(out,{recursive:true});
  for(const [name,data] of Object.entries(result.images))fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(data.split(',')[1],'base64'));
  delete result.images;fs.writeFileSync(path.join(out,'report.json'),JSON.stringify({result,errors},null,2));
  console.log(JSON.stringify({result,errors}));clearTimeout(timer);app.exit(errors.length?1:0);
 }catch(e){console.error(e.stack,errors);clearTimeout(timer);app.exit(1)}
});
async function verify(){
 window.requestAnimationFrame=()=>0;window.Worker=undefined;
 const {Game}=await import('./src/core.mjs'),{Renderer}=await import('./src/render.mjs');
 const {createGameDebug}=await import('./src/game-debug.mjs');
 const {damageDebug,setDamageDebug,snapshotDamageDebug,traceCircle,traceSector}=await import('./src/damage-range-debug.mjs');
 const {enterWildLands}=await import('./src/wild-lands.mjs'),{stopRailwayStream}=await import('./src/railway-stream.mjs');
 const {tickZombie}=await import('./src/zombies.mjs'),{meleeProfile}=await import('./src/melee-geometry.mjs');
 const assets=wildboundPolishTest.assets,g=new Game(()=>.5,{deferWorld:true}),p=g.addPlayer('keyboard','Damage QA');
 g.persist=()=>{};g.onSound=()=>{};g.spriteLibrary=assets.library;g.openingBoard=false;
 if(!enterWildLands(g,{persistent:true}).ok)throw Error('Wild Lands entry');
 g.trainTest.preparing=false;g.trainTest.streamDisabled=true;stopRailwayStream(g.trainTest);
 g.enemies=[];p.profileId='damage-native-test';p.equipment={hand1:'sword',cape:'warlock_cape',head:'horned_king_crown'};
 const x=7950,y=6640;
 Object.assign(p,{x,y,faceX:1,faceY:0,room:null,trainRide:null,pirateRide:null,vehicleId:null,ui:null,charge:0,attack:0,swimming:false,consumeInput:false,progress:60});
 p.inventory=[{type:'stick',qty:20},{type:'arrow',qty:80},{type:'stone',qty:20}];
 const checks=[],images={},ok=(v,m)=>{if(!v)throw Error(m);checks.push(m)};
 const c=document.createElement('canvas');c.style.cssText='position:fixed;inset:0;width:960px;height:700px';document.body.append(c);
 const r=new Renderer(c,assets);r.cameraOverride={x,y,zoom:1};r.dynamicShadows=false;
 function draw(){r.draw(g,.016);}
 function capture(name){draw();images[name]=c.toDataURL('image/png');}
 const debug=createGameDebug({getGame:()=>g,events:[],items:{}});debug.open(document.body,p.id);
 const player=document.querySelector('[data-debug="damage-player"]'),enemy=document.querySelector('[data-debug="damage-enemy"]');
 ok(player&&enemy,'real Diagnostics controls rendered');ok(player.getAttribute('aria-pressed')==='false'&&enemy.getAttribute('aria-pressed')==='false','both default OFF');
 player.click();ok(damageDebug.player&&!damageDebug.enemy,'player independently ON');
 debug.close();
 // Pick a clear location for a genuine sword contact.
 let lane;
 for(let i=0;i<8;i++){
  const fx=Math.sin(i*Math.PI/4),fy=Math.cos(i*Math.PI/4),q={x:p.x+35*fx,y:p.y+35*fy};
  if(!g.blocked(q.x,q.y,7)&&!lane)lane={...q,fx,fy};
 }
 ok(!!lane,'clear attack lane');
 const e={id:g.nextId++,kind:'skeleton',x:lane.x,y:lane.y,homeX:lane.x,homeY:lane.y,hp:100,maxHp:100,faction:'enemy',faceX:-lane.fx,faceY:-lane.fy,frozen:2,damage:1,speed:0,state:'idle',cooldown:100};
 g.enemies=[e];p.faceX=lane.fx;p.faceY=lane.fy;
 const input={aimX:lane.fx,aimY:lane.fy},tick=(n,i={})=>{for(let j=0;j<n;j++)g.update(.02,{keyboard:i});};
 tick(2,{...input,attack:true});tick(1,input);ok(p.swordStrike,'real sword release scheduled strike');
 for(let i=0;i<20&&e.hp===100;i++)tick(1,input);
 const trace=snapshotDamageDebug(g,'player'),sector=trace.find(s=>s.label.startsWith('Melee'));
 ok(e.hp<100,'real sword deals damage');ok(sector&&sector.shape==='sector','real contact draws sector');
 ok(sector.a===meleeProfile(p).range,'sector uses exact scaled weapon reach');ok(trace.some(v=>v.shape==='point'),'resolved HP contact marker');
 ok(!snapshotDamageDebug(g,'enemy').length,'enemy overlay stays disabled');
 capture('player-actual-hit');
 // Real hostile zombie windup and contact; no weapon geometry reconstructed by the renderer.
 debug.open(document.body,p.id);document.querySelector('[data-debug="damage-player"]').click();document.querySelector('[data-debug="damage-enemy"]').click();debug.close();
 ok(!damageDebug.player&&damageDebug.enemy,'enemy independently ON; player OFF');ok(!snapshotDamageDebug(g,'player').length,'old player traces invalidated');
 const z={id:g.nextId++,kind:'zombie',x:p.x-lane.fx*27,y:p.y-lane.fy*27,hp:100,maxHp:100,damage:12,faceX:lane.fx,faceY:lane.fy,zombieWindup:.02,zombieAim:{x:lane.fx,y:lane.fy,radius:60},zombieTarget:p.id,zombieVariant:'normal',speed:38,state:'hunt'};
 // Zombie uses ordinary visibility and attack predicates, not a direct hurt call.
 g.enemies=[z];p.invuln=0;p.invincible=false;p.blocking=false;const hp=p.hp;
 tickZombie(g,z,[p],.03,{attackRange:54},{melee:true});
 const hostile=snapshotDamageDebug(g,'enemy');
 ok(hostile.some(v=>v.label.startsWith('Zombie claw')&&v.a===60),'enemy actual radius 60');
 ok(p.hp<hp,'enemy real damage reaches player');
 ok(hostile.some(v=>v.shape==='point'),'enemy actual HP contact marker');
 capture('enemy-actual-hit');
 // Same exact equipped scene, frozen simulation; compare matched render CPU.
 g.enemies=[e,z];setDamageDebug('player',true);
 traceSector(g,'player',p.x,p.y,84,p.faceX,p.faceY,100,'Melee audit',p);
 for(let i=0;i<24;i++){traceCircle(g,'enemy',p.x+i*3,p.y+Math.sin(i)*12,18,'Projectile sample',z,'sample');traceCircle(g,'player',p.x-i*3,p.y+Math.cos(i)*12,19,'Arrow sample',p,'sample');}
 capture('both-overlay');
 const median=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)];
 // To measure with identical shapes, toggling booleans here bypasses the UI's
 // clearing behavior solely inside this isolated test. Production toggle uses epochs.
 const measurements={off:[],on:[]};
 for(let i=0;i<4;i++)draw();
 for(let i=0;i<24;i++){const on=i%2===0;damageDebug.player=damageDebug.enemy=on;const t=performance.now();draw();measurements[on?'on':'off'].push(performance.now()-t);}
 damageDebug.player=damageDebug.enemy=false;capture('both-disabled');stopRailwayStream(g.trainTest);
 return {checks,medianMs:{on:median(measurements.on),off:median(measurements.off)},measurements,images};
}

