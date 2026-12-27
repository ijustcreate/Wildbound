import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame,survivorDirection,survivorMoveInput,SURVIVOR_ENEMIES,SURVIVOR_WAVE_SECONDS,SURVIVOR_WIDTH,SURVIVOR_HEIGHT} from '../src/felix-arcade-survivor.mjs';
import {huntPilot,huntFlameUpgrade,huntPressureUpgrade} from './felix-arcade-survivor-skilled-pilot.mjs';
const EPS=.05;
function choose(choices){
 const rank=c=>c.id==='w:wand'?90:c.id==='w:charms'?80:c.id==='w:arrows'?70:c.id==='w:spark'?65:c.id==='w:sword'?60:c.id==='p:swift'?50:c.id==='p:haste'?45:c.id==='p:might'?40:c.id==='p:heart'?35:c.id==='p:guard'?30:c.id==='w:frost'?29:c.id==='heal'?15:10;
 return choices.reduce((a,c,i)=>rank(c)>rank(choices[a])?i:a,0)
}
// Observation-only deterministic joystick pilot. It never mutates state,
// invokes private methods, cheats damage, teleports, or accelerates timers.
function pilot(s,t){
 if(s.state.weapons.length===1&&s.state.weapons[0].id==='sword')return huntPilot(s,t);
 let x=s.player.x,y=s.player.y,ax=0,ay=0;
 for(const e of s.enemies){let dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d<75&&d>.01){let v=(75-d)/75;ax+=dx/d*v*v;ay+=dy/d*v*v;}}
 for(const b of s.projectiles)if(b.hostile){let dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy);if(d<31&&d>.01){ax+=dx/d*(31-d)/22;ay+=dy/d*(31-d)/22;}}
 const xx=1120+240*Math.cos(t*.12),yy=704+180*Math.sin(t*.12),dd=Math.hypot(xx-x,yy-y)||1;ax+=(xx-x)/dd*.6;ay+=(yy-y)/dd*.6;
 let gem=null,gd=85;for(const g of s.gems){let d=Math.hypot(g.x-x,g.y-y);if(d<gd){gem=g;gd=d;}}if(gem){ax+=(gem.x-x)/(gd||1)*.45;ay+=(gem.y-y)/(gd||1)*.45;}
 if(x<100)ax+=(100-x)/40;if(x>2140)ax-=(x-2140)/40;if(y<100)ay+=(100-y)/40;if(y>1308)ay-=(y-1308)/40;
 const n=Math.hypot(ax,ay)||1,heading=Math.atan2(ay,ax);
 const blocked=(u,v)=>s.footprints.some(o=>Math.abs(u-o.x)<o.rx+3&&Math.abs(v-o.y)<o.ry+3)||s.buildings.some(b=>u>b.x-3&&u<b.x+b.w+3&&v>b.y-3&&v<b.y+b.h+3);
 if(!blocked(x+ax/n*12,y+ay/n*12))return {x:ax/n,y:ay/n};
 for(const off of [.42,-.42,.84,-.84,1.26,-1.26,1.75,-1.75,2.5,-2.5,3.14]){
   const vx=Math.cos(heading+off),vy=Math.sin(heading+off);
   if(!blocked(x+vx*6,y+vy*6)&&!blocked(x+vx*14,y+vy*14))return {x:vx,y:vy};
 }
 return {x:ax/n,y:ay/n};
}
test('pure host input maps all 8 directions and preserves analog magnitude/dead zone',()=>{
 const dirs=[[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1],[1,0],[1,1]];
 dirs.forEach(([x,y],i)=>assert.equal(survivorDirection(x,y),i));assert.equal(survivorDirection(0,0,6),6);
 assert.deepEqual(survivorMoveInput({x:.03,y:.03}),{x:0,y:0});
 assert.deepEqual(survivorMoveInput({x:.5,y:0}),{x:.5,y:0});assert(Math.abs(Math.hypot(...Object.values(survivorMoveInput({x:1,y:1})))-1)<1e-9);
 assert.deepEqual(survivorMoveInput({x:Infinity,y:1}),{x:0,y:0});
});
test('title, start, deterministic movement, pause/resume, restart and dispose',()=>{
 const modeEvents=[];const g=createSurvivorGame({seed:11,highScore:123,onStateChange:s=>modeEvents.push(s.mode)});
 assert.equal(g.getState().mode,'title');assert.equal(g.update(2,{x:1}).time,0);
 assert(g.start());const initial=g.inspect();assert.equal(initial.state.score,0);assert.equal(initial.state.highScore,123);assert.equal(initial.state.mode,'playing');
 for(let i=0;i<30;i++)g.update(1/30,{x:0.5,y:0});
 const moved=g.inspect();assert(Math.abs(moved.player.x-initial.player.x-34.5)<EPS);assert.equal(moved.player.dir,6);
 assert(g.setPaused());const paused=g.inspect();for(let i=0;i<20;i++)g.update(1,{x:-1,y:0});
 assert.deepEqual(g.inspect().player,paused.player);assert.equal(g.getState().time,paused.state.time);assert.equal(g.getState().mode,'paused');
 assert(g.setPaused(false));assert.equal(g.getState().mode,'playing');assert(!g.setPaused(false));assert.equal(g.chooseUpgrade(0),false);
 g.update(1/30,{x:-1,y:0});assert(g.inspect().player.x<paused.player.x);
 assert(g.restart());assert.deepEqual(g.inspect().player,initial.player);assert.equal(g.inspect().state.highScore,123);assert.deepEqual(g.inspect().enemies,initial.enemies);
 assert(modeEvents.includes('title')&&modeEvents.includes('paused')&&modeEvents.includes('playing'));
 assert(g.dispose());assert(!g.start());assert(!g.draw());assert(g.inspect().disposed);assert.equal(g.inspect().counts.enemies,0);
});
test('run reset/motion sampling reproducible, no frame-delta explosions and independent sessions',()=>{
 const a=createSurvivorGame({seed:123}),b=createSurvivorGame({seed:123}),c=createSurvivorGame({seed:124});[a,b,c].forEach(g=>g.start());
 assert.deepEqual(a.inspect(),b.inspect());assert.notDeepEqual(a.inspect().enemies,c.inspect().enemies);
 a.update(999,{x:1,y:1});assert(a.getState().time<=.151);assert.equal(b.getState().time,0);
 a.restart();
 for(let i=0;i<300;i++){let inp={x:Math.cos(i/30),y:Math.sin(i/30)};a.update(1/30,inp);b.update(1/30,inp);}
 assert.deepEqual(a.inspect(),b.inspect());
});
test('level-up is a real XP result, offers three distinct choices, pauses time and blocks invalid actions',()=>{
 const g=createSurvivorGame();g.start();let s;
 for(let i=0;i<4000;i++){s=g.inspect();if(s.state.mode==='upgrade')break;g.update(1/30,pilot(s,s.state.time))}
 const a=g.inspect();assert.equal(a.state.mode,'upgrade');assert(a.state.kills>0);assert.equal(a.state.level,2);
 assert.equal(a.state.choices.length,3);assert.equal(new Set(a.state.choices.map(c=>c.id)).size,3);
 assert(!g.chooseUpgrade(-1));assert(!g.chooseUpgrade('bogus'));g.update(.1,{x:1,y:1});assert.equal(g.getState().time,a.state.time);
 assert(!g.setPaused(true));assert(g.chooseUpgrade(0));assert.equal(g.getState().mode,'playing');
 assert.equal(g.getState().choices.length,0);
});
test('normal 40-second waves: skilled observation-only pilot encounters all 15 enemies and beats actual Beholder; caps and score hold',()=>{
 const callbacks=[];const g=createSurvivorGame({seed:4321,onHighScore:x=>callbacks.push(x)});g.start();
 const seen=new Set(),waves=new Set();let boss=false,hasHostile=false,upgradeCount=0;let maximum={enemies:0,gems:0,projectiles:0,effects:0,hazards:0};let lastSecond=-1,visibleLate=[],midPeak=0,dashes=0,chosen=[];
 for(let i=0;i<60*35*13;i++){
   const s=g.inspect();waves.add(s.state.wave);for(const e of s.enemies){seen.add(e.id);if(e.id==='beholder'&&e.hp>0)boss=true;}
   hasHostile ||= s.projectiles.some(b=>b.hostile);
   for(const k of Object.keys(maximum))maximum[k]=Math.max(maximum[k],s.counts[k]);
   if(Math.floor(s.state.time)!==lastSecond){lastSecond=Math.floor(s.state.time);const cx=Math.max(0,Math.min(2240-384,s.player.x-192)),cy=Math.max(0,Math.min(1408-216,s.player.y-108));
     const visible=s.enemies.filter(e=>e.x>=cx&&e.x<=cx+384&&e.y>=cy&&e.y<=cy+216).length;
     if(s.state.wave>=10)visibleLate.push(visible);
     else if(s.state.wave>=3)midPeak=Math.max(midPeak,visible);
   }
   if(s.state.mode==='upgrade'){upgradeCount++;const index=huntFlameUpgrade(s);chosen.push(s.state.choices[index].id);assert(g.chooseUpgrade(index));continue;}
   if(s.state.mode==='lost'||s.state.mode==='won')break;
   const m=huntPilot(s,s.state.time);if(m.secondary)dashes++;g.update(1/30,m);
 }
 const win=g.getState();assert.equal(win.mode,'won',JSON.stringify({time:win.time,wave:win.wave,kills:win.kills,hp:win.hp,region:win.region,visibleAvg:visibleLate.reduce((a,b)=>a+b,0)/Math.max(1,visibleLate.length),player:g.inspect().player}));assert.equal(waves.size,13);assert.equal(seen.size,SURVIVOR_ENEMIES.length);assert(seen.has('rat'));assert.deepEqual([...seen].filter(id=>!['skeleton_archer','rat'].includes(id)),SURVIVOR_ENEMIES.filter(e=>!['skeleton_archer','rat'].includes(e.id)).map(e=>e.id));assert([...seen].indexOf('skeleton_archer')<[...seen].indexOf('wolf'));
 assert(boss&&hasHostile&&upgradeCount>8);assert(win.time>=SURVIVOR_WAVE_SECONDS*12);assert(win.time<600);assert(win.hp>0);assert(win.kills>400);
 assert.equal(win.score,win.highScore);assert.equal(callbacks.length,1);assert(callbacks[0].won);assert.equal(callbacks[0].score,win.score);
 assert(maximum.enemies<=176&&maximum.gems<=180&&maximum.projectiles<=150&&maximum.effects<=108&&maximum.hazards<=25);
 // The earned Flame Path build also meets the original horde density
 // bars, while a separate utility-build test independently stresses caps.
 assert(dashes>=5&&chosen.some(id=>id.startsWith('p:'))&&win.weapons.some(w=>w.level===5),'used real dash and varied earned upgrades');
 assert(midPeak>=24,'midgame should visibly swarm, not just trickle');
 assert(Math.max(...visibleLate)>=50,'late waves should visibly fill the arena');
 assert(visibleLate.reduce((a,b)=>a+b,0)/visibleLate.length>=25,'late average should remain a horde');
 assert(win.weapons.some(w=>w.id==='flamepath'&&w.level===5),'earned evolved Flame Path through actual card choices');
 console.log('Midnight Hunt full win: '+JSON.stringify({time:win.time,kills:win.kills,hp:win.hp,score:win.score,dashes,midPeak,latePeak:Math.max(...visibleLate),lateAvg:visibleLate.reduce((a,b)=>a+b,0)/visibleLate.length}));
 g.update(1,{x:1});assert.equal(g.getState().time,win.time);assert(g.restart());assert.equal(g.getState().highScore,win.score);assert.equal(g.getState().mode,'playing');assert.equal(g.getState().wave,1);assert.equal(g.getState().score,0);
});
test('normal 40-second waves: utility-build pressure preserves original visible horde thresholds and caps',()=>{
 const g=createSurvivorGame();g.start();let midPeak=0,late=[],last=-1,peak=0;
 for(let i=0;i<30*500;i++){
   const s=g.inspect();peak=Math.max(peak,s.counts.enemies);
   assert(s.counts.enemies<=176&&s.counts.gems<=180&&s.counts.projectiles<=150&&s.counts.hazards<=25);
   if(Math.floor(s.state.time)!==last){
     last=Math.floor(s.state.time);
     const cx=Math.max(0,Math.min(1856,s.player.x-192)),cy=Math.max(0,Math.min(1192,s.player.y-108));
     const n=s.enemies.filter(e=>e.x>=cx&&e.x<=cx+384&&e.y>=cy&&e.y<=cy+216).length;
     if(s.state.wave>=10)late.push(n);else if(s.state.wave>=3)midPeak=Math.max(midPeak,n);
   }
   if(s.state.mode==='upgrade'){assert(g.chooseUpgrade(huntPressureUpgrade(s)));continue;}
   if(s.state.mode!=='playing'||s.state.time>=480.1)break;
   g.update(1/30,huntPilot(s,s.state.time));
 }
 // Same production cadence and real controls; only the offered build differs,
 // to keep enemies on-screen long enough to exercise crowd and cap behavior.
 assert(g.getState().wave>=12,'defensive run survived representative late waves');
 assert(late.length>=60,'at least one minute under late-wave pressure');
 assert(midPeak>=24,'midgame should visibly swarm, not just trickle');
 assert(Math.max(...late)>=50,'late waves should visibly fill the arena');
 const avg=late.reduce((a,b)=>a+b,0)/late.length;
 assert(avg>=25,'late average should remain a horde: '+avg);
 assert(peak>=50);
 console.log('Midnight Hunt pressure: '+JSON.stringify({midPeak,latePeak:Math.max(...late),lateAvg:avg,peak,wave:g.getState().wave,kills:g.getState().kills}));
});
test('idle player can lose a real run, receives final score and starts fresh afterward',()=>{
 let record;const g=createSurvivorGame({onHighScore:s=>record=s});g.start();
 for(let i=0;i<30000;i++){
   const s=g.getState();if(s.mode==='upgrade')g.chooseUpgrade(0);else if(s.mode==='lost'||s.mode==='won')break;else g.update(1/30,{x:0,y:0});
 }
 const loss=g.getState();assert.equal(loss.mode,'lost');assert.equal(loss.hp,0);assert(loss.kills>0&&loss.score>0);assert.equal(loss.highScore,loss.score);assert.equal(record.won,false);
 g.restart();assert.equal(g.getState().hp,100);assert.equal(g.getState().time,0);assert.equal(g.getState().highScore,loss.highScore);
});
// Canvas drawing and lifecycle exercise with no DOM/global event loop; real
// atlas rendering was separately smoke-tested with a native Canvas backend.
test('optional canvas dimensions and title/game/pause/upgrade draw do not require global listeners',()=>{
 let draws=0;const funcs=new Set(['fillRect','strokeRect','beginPath','ellipse','stroke','fill','arc','moveTo','lineTo','drawImage','save','restore']);
 const ctx=new Proxy({}, {get(o,k){if(funcs.has(k))return (...args)=>{draws++;};return o[k]},set(o,k,v){o[k]=v;return true}});
 const canvas={width:0,height:0,getContext(){return ctx}};
 const g=createSurvivorGame({canvas});assert.equal(canvas.width,SURVIVOR_WIDTH);assert.equal(canvas.height,SURVIVOR_HEIGHT);
 assert(g.draw());assert(draws>100);const d=draws;g.start();g.update(.1,{x:1,y:-1});assert(g.draw());assert(draws>d);g.setPaused();assert(g.draw());g.dispose();
 assert(!g.draw());
});

test('dash sprints in the chosen direction and cannot repeat by holding X',()=>{
 const g=createSurvivorGame({seed:82});g.start();const initial=g.inspect().player;
 g.update(.1,{x:1,secondary:true});const moved=g.inspect();
 assert(moved.player.x-initial.x>16);assert(moved.state.dashCooldown>3.0);assert(moved.player.inv>0);
 for(let i=0;i<240;i++){if(g.getState().mode==='upgrade')g.chooseUpgrade(0);else g.update(1/60,{x:1,secondary:true})}
 assert.equal(g.getState().dashReady,true);
 if(g.getState().mode==='upgrade')g.chooseUpgrade(0);
 g.update(1/60,{});g.update(1/60,{y:-1,secondary:true});assert(g.getState().dashCooldown>3.1);
});
test('moon sigils are optional single claims, preserved in a checkpoint, reset on a new game',()=>{
 const g=createSurvivorGame({seed:17});g.start();const target={x:1854,y:1076};
 for(let i=0;i<1200&&g.getState().moonSigils===0;i++){
  const state=g.getState();if(state.mode==='upgrade'){g.chooseUpgrade(0);continue;}
  const p=g.inspect().player,dx=target.x-p.x,dy=target.y-p.y,mag=Math.hypot(dx,dy)||1;g.update(1/30,{x:dx/mag,y:dy/mag,secondary:i%110===0});
 }
 assert.equal(g.getState().moonSigils,1);assert.equal(g.getState().region,'FALLEN ABBEY');assert(g.getState().score>=350);
 const saved=JSON.parse(JSON.stringify(g.exportSave())),restored=createSurvivorGame();assert(restored.importSave(saved));assert.equal(restored.getState().moonSigils,1);
 for(let i=0;i<30;i++)restored.update(1/60,{});assert.equal(restored.getState().moonSigils,1);
 restored.restart();assert.equal(restored.getState().moonSigils,0);
});
test('checkpoint stores projectile hit history, upgrade choice and RNG; invalid saves leave engine unchanged',()=>{
 const a=createSurvivorGame({seed:70}),b=createSurvivorGame({seed:1});a.start();
 for(let i=0;i<5000;i++){const s=a.inspect();if(s.state.mode==='upgrade')break;a.update(1/30,pilot(s,s.state.time))}
 assert.equal(a.getState().mode,'upgrade');
 let saved=JSON.parse(JSON.stringify(a.exportSave()));
 assert.equal(b.importSave({...saved,wave:999}),false);assert.equal(b.getState().mode,'title');
 assert.equal(b.importSave(saved),true);assert.deepEqual(b.getState(),a.getState());
 const idx=choose(a.getState().choices);a.chooseUpgrade(idx);b.chooseUpgrade(idx);
 for(let i=0;i<240;i++){
   const s=a.inspect();if(s.state.mode==='upgrade'){const j=choose(s.state.choices);a.chooseUpgrade(j);b.chooseUpgrade(j);}
   else{const m=pilot(s,s.state.time);a.update(1/30,m);b.update(1/30,m);}
 }
 assert.deepEqual(a.inspect(),b.inspect());
 assert(a.setPaused());const paused=a.exportSave();assert(b.importSave(paused));assert.equal(b.getState().mode,'paused');
});

test('expanded native power catalog has icon for every active and passive ability; all cards have exact categories',async()=>{
 const {WEAPONS,PASSIVES}=await import('../src/felix-arcade-survivor.mjs');
 const {SURVIVOR_ICON_IDS,drawSurvivorIcon}=await import('../src/felix-arcade-survivor-icons.mjs');
 assert.equal(Object.keys(WEAPONS).length,14);assert.equal(Object.keys(PASSIVES).length,12);
 for(const id of [...Object.keys(WEAPONS),...Object.keys(PASSIVES),'tonic','cache']){assert(SURVIVOR_ICON_IDS.includes(id));let pixels=0;drawSurvivorIcon({fillRect(){pixels++}},id,0,0);assert(pixels>10);}
 for(const seed of [9,102,722]){const g=createSurvivorGame({seed});g.start();for(let i=0;i<5000;i++){const s=g.inspect();if(s.state.mode==='upgrade'){assert.deepEqual(s.state.choices.map(c=>c.category),['SKILL','UPGRADE','ITEM']);assert(s.state.choices.every(c=>SURVIVOR_ICON_IDS.includes(c.icon)));assert(g.chooseUpgrade(1));break}g.update(1/30,pilot(s,s.state.time))}}
});
test('ten authored trail layouts connect destinations without isolated grid centers',async()=>{
 const {SURVIVOR_LAYOUTS,survivorLayout,survivorPathAt}=await import('../src/felix-arcade-survivor-layout.mjs');
 const {huntBuildings,huntWater,HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT}=await import('../src/felix-arcade-survivor-world.mjs');
 assert.equal(SURVIVOR_LAYOUTS.length,10);assert.equal(new Set(SURVIVOR_LAYOUTS.map(l=>JSON.stringify(l.routes))).size,10);
 for(let k=0;k<10;k++){
  const l=survivorLayout(k),step=4,cols=HUNT_WORLD_WIDTH/step,rows=HUNT_WORLD_HEIGHT/step;
  const seen=new Uint8Array(cols*rows),q=[Math.floor(704/step)*cols+Math.floor(1120/step)];seen[q[0]]=1;
  for(let n=0;n<q.length;n++){const p=q[n],x=p%cols,y=Math.floor(p/cols);for(const [dx,dy] of [[0,1],[0,-1],[1,0],[-1,0]]){const a=x+dx,b=y+dy,i=b*cols+a;if(a<0||b<0||a>=cols||b>=rows||seen[i]||!survivorPathAt(l,a*step,b*step)||['deep','shallow'].includes(huntWater(a*step,b*step)))continue;seen[i]=1;q.push(i);}}
  for(const b of huntBuildings(l)){const x=b.x+b.w/2,y=b.y+b.h+8;assert(seen[Math.round(y/step)*cols+Math.round(x/step)],b.id+' route connected');}
  assert(q.length>1500&&q.length<cols*rows*.12,'sparse purposeful network');assert(l.ruins.length>5);
 }
});
test('new enemies start beyond camera, separated, and walk inward; objectives and trails restore safely',()=>{
 const g=createSurvivorGame({seed:17,rules:{waveSeconds:4}});g.start();let a=g.inspect();const cx=a.player.x-192,cy=a.player.y-108;
 assert(a.enemies.every(e=>e.x<cx-17||e.x>cx+384+17||e.y<cy-22||e.y>cy+216+17));
 for(let i=0;i<a.enemies.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(a.enemies[i].x-a.enemies[j].x,a.enemies[i].y-a.enemies[j].y)>=19);
 const e=a.enemies[0],d0=Math.hypot(e.x-a.player.x,e.y-a.player.y);for(let i=0;i<30;i++)g.update(1/30,{});a=g.inspect();const moved=a.enemies.find(v=>v.uid===e.uid);assert(moved&&Math.hypot(moved.x-a.player.x,moved.y-a.player.y)<d0-8);
 let zone=false,chest=false,mini=false,slimeTrail=false;
 for(let i=0;i<1200;i++){let s=g.inspect();if(s.state.mode==='upgrade'){g.chooseUpgrade(1);continue}if(s.state.mode!=='playing')break;zone||=s.objectives.some(o=>o.kind==='zone');chest||=s.objectives.some(o=>o.kind==='chest');mini||=s.enemies.some(e=>e.mini);slimeTrail||=s.trails.length>0;assert(s.trails.length<=126&&s.trails.every(t=>t.t>0&&t.t<=1.8));if(zone&&chest&&mini&&slimeTrail)break;g.update(1/30,pilot(s,s.state.time))}
 assert(zone&&chest&&mini&&slimeTrail,{zone,chest,mini,slimeTrail});
 const saved=g.exportSave(),b=createSurvivorGame({rules:{waveSeconds:4}});assert(b.importSave(saved));assert.deepEqual(b.inspect().trails,g.inspect().trails);assert.deepEqual(b.getState().objectives,g.getState().objectives);assert.equal(b.getState().layoutId,g.getState().layoutId);
 const legacy={...saved};for(const k of ['objectives','trails','friendlyZones','miniWaves','regenClock'])delete legacy[k];assert(b.importSave(legacy));assert.equal(b.inspect().trails.length,0);
});

test('all seven added skill archetypes inflict damage with their own pattern; zone and chest award once',()=>{
 for(const id of ['fire','boomerang','comet','roots','pulse','cross','moon']){
   const g=createSurvivorGame({seed:19});g.start();const snap=g.exportSave();snap.p.weapons=[{id,level:5,cd:0}];snap.enemies=snap.enemies.slice(0,1);
   const e=snap.enemies[0];e.x=snap.p.x+32;e.y=snap.p.y;e.hp=e.maxHp=600;e.age=1;snap.spawnClock=99;snap.burstClock=99;
   assert(g.importSave(snap));let shot=false,zone=false;
   for(let i=0;i<120;i++){g.update(1/60,{});shot||=g.inspect().projectiles.some(p=>!p.hostile);zone||=g.inspect().friendlyZones.length>0;}
   assert((g.inspect().enemies[0]?.hp??0)<600,id+' damage');if(['fire','boomerang','cross'].includes(id))assert(shot,id+' projectile');if(['comet','roots'].includes(id))assert(zone,id+' delayed zone');
 }
 const g=createSurvivorGame({seed:18});g.start();const snap=g.exportSave();snap.enemies=[];snap.spawnClock=99;snap.burstClock=99;
 snap.p.keys=1;snap.objectives=[{id:'zone:test',kind:'zone',x:snap.p.x,y:snap.p.y,progress:0,done:false}];assert(g.importSave(snap));
 for(let i=0;i<500;i++){if(g.getState().mode==='upgrade')g.chooseUpgrade(1);else g.update(1/60,{})}
 assert(g.getState().objectives.every(o=>o.done));assert.equal(g.getState().keys,0);assert.equal(g.getState().objectives.length,2);assert(g.getState().score>=620);
 const earned=g.getState().score;for(let i=0;i<60;i++)g.update(1/60,{});assert(g.getState().score<=earned+2);
});

test('named elite schedule, distinct locked windups, larger King Ooze, preserved continue and final boss',async()=>{
 const {HUNT_ELITE_WAVES,HUNT_ELITES,huntEliteHp}=await import('../src/felix-arcade-survivor-bosses.mjs');
 assert.deepEqual(HUNT_ELITE_WAVES,[3,5,6,7,9,11,12]);
 assert.equal(new Set(Object.values(HUNT_ELITES).map(e=>e.kind)).size,7);
 assert(huntEliteHp(SURVIVOR_ENEMIES[2],3,true)>=160);
 for(const [id,profile] of Object.entries(HUNT_ELITES)){
  const g=createSurvivorGame({seed:3});g.start();
  const save=g.exportSave(),e=save.enemies[0];save.enemies=[{...e,id,mini:true,hp:800,maxHp:800,x:save.p.x+60,y:save.p.y,cast:0,age:1}];save.spawnClock=99;save.burstClock=99;save.p.weapons.forEach(w=>w.cd=99);
  assert(g.importSave(save));g.update(1/60,{});
  const observed=g.inspect();assert(observed.enemies[0].warning>0,id+' readable windup');assert.equal(observed.state.bossName,profile.name);
  const checkpoint=g.exportSave(),restored=createSurvivorGame();assert(restored.importSave(checkpoint));assert.deepEqual(restored.getState(),g.getState());
  for(let i=0;i<90;i++){g.update(1/60,{x:0,y:1});restored.update(1/60,{x:0,y:1});}
  assert.equal(g.inspect().enemies[0].bossPhase,1,id+' committed attack');
  // Transient canopy flex is purely cosmetic and intentionally resets on Continue.
  const {treeReactions:visualA,...simA}=g.inspect(),{treeReactions:visualB,...simB}=restored.inspect();assert.deepEqual(simA,simB);
 }
});
test('uncommon key drops, guaranteed boss key, locked chest, exact consumption, saved keys and old saves',()=>{
 const g=createSurvivorGame({seed:70});g.start();let s=g.exportSave();s.enemies=[];s.spawnClock=99;s.burstClock=99;
 s.objectives=[{id:'locked:test',kind:'chest',x:s.p.x,y:s.p.y,progress:0,done:false}];
 assert(g.importSave(s));g.update(.1,{});assert.equal(g.getState().keys,0);assert(!g.getState().objectives[0].done);
 s=g.exportSave();s.gems=[{x:s.p.x,y:s.p.y,kind:'key',xp:1,age:1}];assert(g.importSave(s));g.update(.1,{});
 assert(g.getState().objectives[0].done);assert.equal(g.getState().keys,0);const score=g.getState().score;g.update(.1,{});assert.equal(g.getState().score,score);
 s=g.exportSave();s.p.keys=3;assert(g.importSave(s));const b=createSurvivorGame();assert(b.importSave(g.exportSave()));assert.equal(b.getState().keys,3);delete s.p.keys;assert(b.importSave(s));assert.equal(b.getState().keys,0);
 // Pick one exact deterministic hit/miss instead of assuming the first 96
 // IDs contain a drop. Distribution is independently tested over 100k IDs.
 const ids=Array.from({length:400},(_,i)=>i+1),ordinaryHit=ids.find(uid=>((Math.imul(uid,0x45d9f3b)^70)>>>0)%96===0),ordinaryMiss=ids.find(uid=>((Math.imul(uid,0x45d9f3b)^70)>>>0)%96!==0);
 assert(ordinaryHit&&ordinaryMiss);
 for(const uid of [ordinaryHit,ordinaryMiss]){
   const t=createSurvivorGame({seed:70});t.start();const f=t.exportSave();f.spawnClock=99;f.burstClock=99;
   f.enemies=[{...f.enemies[0],uid,x:f.p.x+20,y:f.p.y,hp:1,age:1,mini:false}];f.p.weapons=[{id:'sword',level:5,cd:0}];assert(t.importSave(f));t.update(.1,{});assert.equal(t.getState().kills,1);assert.equal(t.inspect().gems.filter(e=>e.kind==='key').length,Number(uid===ordinaryHit));
 }
 const t=createSurvivorGame({seed:70});t.start();const f=t.exportSave();f.spawnClock=99;f.burstClock=99;f.enemies=[{...f.enemies[0],id:'slime',mini:true,hp:1,x:f.p.x+20,y:f.p.y,age:1}];f.p.weapons=[{id:'sword',level:5,cd:0}];assert(t.importSave(f));t.update(.1,{});assert(t.inspect().gems.some(e=>e.kind==='key'));
});
test('skeleton bone and spectral ghost animations are original bounded effects while zombie and bat retain prior frames',async()=>{
 const {drawHuntDeath,huntDeathDuration}=await import('../src/felix-arcade-survivor-bosses.mjs');
 const pixels=[],c={globalAlpha:1,fillRect(x,y,w,h){pixels.push([this.fillStyle,x,y,w,h,this.globalAlpha]);}};
 assert(huntDeathDuration('skeleton')>.42&&huntDeathDuration('ghost')>.42);
 for(const id of ['skeleton','skeleton_wizard','ghost']){pixels.length=0;assert(drawHuntDeath(c,{id,dir:3,t:huntDeathDuration(id)*.5},50,50));assert(pixels.length>=8&&pixels.every(p=>p.slice(1).every(Number.isFinite)));assert.equal(c.globalAlpha,1);}
 for(const id of ['zombie','bat']){pixels.length=0;assert(!drawHuntDeath(c,{id,dir:3,t:.2},50,50));assert.equal(pixels.length,0);assert.equal(huntDeathDuration(id),.42);}
});
