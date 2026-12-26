import test from 'node:test';
import assert from 'node:assert/strict';
import {createSurvivorGame,survivorDirection,survivorMoveInput,SURVIVOR_ENEMIES,SURVIVOR_WAVE_SECONDS,SURVIVOR_WIDTH,SURVIVOR_HEIGHT} from '../src/felix-arcade-survivor.mjs';
const EPS=.05;
function choose(choices){
 const rank=c=>c.id==='w:wand'?90:c.id==='w:charms'?80:c.id==='w:arrows'?70:c.id==='w:spark'?65:c.id==='w:sword'?60:c.id==='p:swift'?50:c.id==='p:haste'?45:c.id==='p:might'?40:c.id==='p:heart'?35:c.id==='p:guard'?30:c.id==='w:frost'?29:c.id==='heal'?15:10;
 return choices.reduce((a,c,i)=>rank(c)>rank(choices[a])?i:a,0)
}
// Observation-only deterministic joystick pilot. It never mutates state,
// invokes private methods, cheats damage, teleports, or accelerates timers.
function pilot(s,t){
 let x=s.player.x,y=s.player.y,ax=0,ay=0;
 for(const e of s.enemies){let dx=x-e.x,dy=y-e.y,d=Math.hypot(dx,dy);if(d<75&&d>.01){let v=(75-d)/75;ax+=dx/d*v*v;ay+=dy/d*v*v;}}
 for(const b of s.projectiles)if(b.hostile){let dx=x-b.x,dy=y-b.y,d=Math.hypot(dx,dy);if(d<31&&d>.01){ax+=dx/d*(31-d)/22;ay+=dy/d*(31-d)/22;}}
 const xx=560+240*Math.cos(t*.12),yy=352+180*Math.sin(t*.12),dd=Math.hypot(xx-x,yy-y)||1;ax+=(xx-x)/dd*.6;ay+=(yy-y)/dd*.6;
 let gem=null,gd=85;for(const g of s.gems){let d=Math.hypot(g.x-x,g.y-y);if(d<gd){gem=g;gd=d;}}if(gem){ax+=(gem.x-x)/(gd||1)*.45;ay+=(gem.y-y)/(gd||1)*.45;}
 if(x<100)ax+=(100-x)/40;if(x>1020)ax-=(x-1020)/40;if(y<100)ay+=(100-y)/40;if(y>604)ay-=(y-604)/40;
 const n=Math.hypot(ax,ay)||1;return {x:ax/n,y:ay/n};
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
test('normal 40-second waves: deterministic observation-only pilot encounters all 13 enemies and beats actual Beholder; caps and score hold',()=>{
 const callbacks=[];const g=createSurvivorGame({onHighScore:x=>callbacks.push(x)});g.start();
 const seen=new Set(),waves=new Set();let boss=false,hasHostile=false,upgradeCount=0;let maximum={enemies:0,gems:0,projectiles:0,effects:0,hazards:0};let lastSecond=-1,visibleLate=[],midPeak=0;
 for(let i=0;i<60*35*13;i++){
   const s=g.inspect();waves.add(s.state.wave);for(const e of s.enemies){seen.add(e.id);if(e.id==='beholder'&&e.hp>0)boss=true;}
   hasHostile ||= s.projectiles.some(b=>b.hostile);
   for(const k of Object.keys(maximum))maximum[k]=Math.max(maximum[k],s.counts[k]);
   if(Math.floor(s.state.time)!==lastSecond){lastSecond=Math.floor(s.state.time);const cx=Math.max(0,Math.min(1120-384,s.player.x-192)),cy=Math.max(0,Math.min(704-216,s.player.y-108));
     const visible=s.enemies.filter(e=>e.x>=cx&&e.x<=cx+384&&e.y>=cy&&e.y<=cy+216).length;
     if(s.state.wave>=10)visibleLate.push(visible);
     else if(s.state.wave>=3)midPeak=Math.max(midPeak,visible);
   }
   if(s.state.mode==='upgrade'){upgradeCount++;assert(g.chooseUpgrade(choose(s.state.choices)));continue;}
   if(s.state.mode==='lost'||s.state.mode==='won')break;
   g.update(1/30,pilot(s,s.state.time));
 }
 const win=g.getState();assert.equal(win.mode,'won');assert.equal(waves.size,13);assert.equal(seen.size,13);assert.deepEqual([...seen],SURVIVOR_ENEMIES.map(e=>e.id));
 assert(boss&&hasHostile&&upgradeCount>8);assert(win.time>=SURVIVOR_WAVE_SECONDS*12);assert(win.time<600);assert(win.hp>0);assert(win.kills>400);
 assert.equal(win.score,win.highScore);assert.equal(callbacks.length,1);assert(callbacks[0].won);assert.equal(callbacks[0].score,win.score);
 assert(maximum.enemies<=176&&maximum.gems<=180&&maximum.projectiles<=150&&maximum.effects<=108&&maximum.hazards<=25);
 // Preserve the visible horde feel even in a very efficient winning run.
 assert(midPeak>=24,'midgame should visibly swarm, not just trickle');
 assert(Math.max(...visibleLate)>=50,'late waves should visibly fill the arena');
 assert(visibleLate.reduce((a,b)=>a+b,0)/visibleLate.length>=25,'late average should remain a horde');
 g.update(1,{x:1});assert.equal(g.getState().time,win.time);assert(g.restart());assert.equal(g.getState().highScore,win.score);assert.equal(g.getState().mode,'playing');assert.equal(g.getState().wave,1);assert.equal(g.getState().score,0);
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
 let draws=0;const funcs=new Set(['fillRect','strokeRect','beginPath','ellipse','stroke','arc','moveTo','lineTo','drawImage','save','restore']);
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
 const g=createSurvivorGame({seed:17});g.start();const target={x:927,y:538};
 for(let i=0;i<600&&g.getState().moonSigils===0;i++){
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
 assert.equal(Object.keys(WEAPONS).length,13);assert.equal(Object.keys(PASSIVES).length,10);
 for(const id of [...Object.keys(WEAPONS),...Object.keys(PASSIVES),'tonic','cache']){assert(SURVIVOR_ICON_IDS.includes(id));let pixels=0;drawSurvivorIcon({fillRect(){pixels++}},id,0,0);assert(pixels>10);}
 for(const seed of [9,102,722]){const g=createSurvivorGame({seed});g.start();for(let i=0;i<5000;i++){const s=g.inspect();if(s.state.mode==='upgrade'){assert.deepEqual(s.state.choices.map(c=>c.category),['SKILL','UPGRADE','ITEM']);assert(s.state.choices.every(c=>SURVIVOR_ICON_IDS.includes(c.icon)));assert(g.chooseUpgrade(1));break}g.update(1/30,pilot(s,s.state.time))}}
});
test('ten path layouts have reciprocal boundaries and full connectivity, vary by seed',async()=>{
 const {SURVIVOR_LAYOUTS,survivorLayout,survivorPathAt}=await import('../src/felix-arcade-survivor-layout.mjs');assert.equal(SURVIVOR_LAYOUTS.length,10);
 assert.equal(new Set(SURVIVOR_LAYOUTS.map(l=>l.masks.join(','))).size,10);
 for(let k=0;k<10;k++){const l=survivorLayout(k),seen=new Set([0]),q=[0];while(q.length){const a=q.pop(),x=a%10,y=Math.floor(a/10);
 for(let d=0;d<4;d++){if(!(l.masks[a]&(1<<d)))continue;const xx=x+[0,1,0,-1][d],yy=y+[-1,0,1,0][d];assert(xx>=0&&xx<10&&yy>=0&&yy<6);const b=yy*10+xx;assert(l.masks[b]&(1<<((d+2)%4)));if(!seen.has(b)){seen.add(b);q.push(b);}}
 assert(survivorPathAt(l,x*112+56,y*112+56));}assert.equal(seen.size,60);assert(l.ruins.length>5);}
});
test('new enemies start beyond camera, separated, and walk inward; objectives and trails restore safely',()=>{
 const g=createSurvivorGame({seed:17,rules:{waveSeconds:4}});g.start();let a=g.inspect();const cx=a.player.x-192,cy=a.player.y-108;
 assert(a.enemies.every(e=>e.x<cx-17||e.x>cx+384+17||e.y<cy-22||e.y>cy+216+17));
 for(let i=0;i<a.enemies.length;i++)for(let j=0;j<i;j++)assert(Math.hypot(a.enemies[i].x-a.enemies[j].x,a.enemies[i].y-a.enemies[j].y)>=19);
 const e=a.enemies[0],d0=Math.hypot(e.x-a.player.x,e.y-a.player.y);for(let i=0;i<30;i++)g.update(1/30,{});a=g.inspect();const moved=a.enemies.find(v=>v.uid===e.uid);assert(moved&&Math.hypot(moved.x-a.player.x,moved.y-a.player.y)<d0-8);
 let zone=false,chest=false,mini=false,slimeTrail=false;
 for(let i=0;i<1200;i++){let s=g.inspect();if(s.state.mode==='upgrade'){g.chooseUpgrade(1);continue}if(s.state.mode!=='playing')break;zone||=s.objectives.some(o=>o.kind==='zone');chest||=s.objectives.some(o=>o.kind==='chest');mini||=s.enemies.some(e=>e.mini);slimeTrail||=s.trails.length>0;assert(s.trails.length<=126&&s.trails.every(t=>t.t>0&&t.t<=.8));if(zone&&chest&&mini&&slimeTrail)break;g.update(1/30,pilot(s,s.state.time))}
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
 snap.objectives=[{id:'zone:test',kind:'zone',x:snap.p.x,y:snap.p.y,progress:0,done:false}];assert(g.importSave(snap));
 for(let i=0;i<500;i++){if(g.getState().mode==='upgrade')g.chooseUpgrade(1);else g.update(1/60,{})}
 assert(g.getState().objectives.every(o=>o.done));assert.equal(g.getState().objectives.length,2);assert(g.getState().score>=620);
 const earned=g.getState().score;for(let i=0;i<60;i++)g.update(1/60,{});assert(g.getState().score<=earned+2);
});
