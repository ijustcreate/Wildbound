import test from 'node:test';
import assert from 'node:assert/strict';
import {createStarRunnerGame, STAR_RUNNER_WIDTH, STAR_RUNNER_HEIGHT, STAR_RUNNER_STAGES} from '../src/felix-arcade-star-runner.mjs';
const update=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
function makePilot(){ let prev=new Map(); return function input(s){
 const x=s.player.x, py=s.player.y;
 let aim=192,best=Infinity;
 const lastPos=prev;prev=new Map();
 for(const e of s.enemies){
   prev.set(e.uid,{x:e.x,y:e.y});
   if(e.x<7||e.x>377||e.y<20||e.y>py-12)continue;
   const o=lastPos.get(e.uid);let vx=o?Math.max(-150,Math.min(150,(e.x-o.x)*30)):0;
   const t=(py-e.y)/252;
   let tx=Math.max(13,Math.min(371,e.x+vx*t*.65));
   const value=Math.abs(tx-x)+.38*(py-e.y)+(e.phase==='dive'?6:0);
   if(value<best){best=value;aim=tx;}
 }
 // Evaluate nearby future landing lanes of hostile projectiles; choose
 // nearest safe lane to the firing aim. Keep a predictable movement policy.
 const unsafe=[];for(const b of s.hostiles){if(b.vy<=0)continue;const t=(py-b.y)/b.vy;if(t>=-.04&&t<.53){unsafe.push({x:b.x+b.vx*t,t});}}
 for(const e of s.enemies){if(e.phase==='dive'&&e.y>py-36)unsafe.push({x:e.x,t:.15});if(e.phase==='beam'||e.phase==='beam-approach')for(let dx=-36;dx<=36;dx+=8)unsafe.push({x:e.x+dx,t:.03})}
 const danger=(v)=>unsafe.reduce((p,b)=>p+(Math.max(0,15-Math.abs(b.x-v))**2)*(1-b.t),0);
 if(unsafe.length){
   let opt=aim,cost=Infinity;for(let u=13;u<=371;u+=5){let d=Math.abs(u-x),val=2.8*d+.6*Math.abs(u-aim)+6*danger(u);if(val<cost){cost=val;opt=u}}
   if(danger(x)>1||unsafe.some(b=>Math.abs(b.x-aim)<15&&b.t<.45))aim=opt;
 }
 const diff=aim-x;
 return {x:Math.abs(diff)<1.2?0:Math.max(-1,Math.min(1,diff/5)),fire:true,secondary:s.state.pulseReady&&unsafe.some(b=>b.t<.18&&Math.abs(b.x-x)<15)}
}

};

test('cabinet lifecycle, pause, restart, and disposal',()=>{
 let seen=[];const g=createStarRunnerGame({highScore:1000,onStateChange:s=>seen.push(s.mode)});
 assert.equal(g.getState().mode,'title');assert.equal(g.getState().highScore,1000);
 g.update(2,{fire:true});assert.equal(g.getState().time,0);
 assert.equal(g.start(),true);update(g,60,{x:1,fire:true});
 const playing=g.inspect();assert.equal(playing.state.mode,'playing');
 assert.equal(g.setPaused(),true);update(g,200,{x:-1,fire:true});
 assert.equal(g.inspect().player.x,playing.player.x);assert.equal(g.getState().time,playing.state.time);
 assert.equal(g.setPaused(false),true);update(g,20,{x:-1});assert.ok(g.inspect().player.x<playing.player.x);
 assert.equal(g.restart(),true);assert.equal(g.getState().time,0);assert.equal(g.getState().score,0);assert.equal(g.getState().highScore,1000);
 assert.ok(seen.includes('paused'));assert.equal(g.dispose(),true);assert.equal(g.dispose(),false);assert.equal(g.start(),false);
});
test('lateral joystick moves, y is irrelevant, and held fire/action are bounded',()=>{
 const g=createStarRunnerGame();g.start();
 update(g,150,{x:-10,y:1,fire:true});assert.ok(g.inspect().player.x>=13);assert.equal(g.inspect().player.y,188);
 assert.ok(g.getState().shots>5);assert.ok(g.inspect().counts.bolts<=5);
 g.restart();update(g,90,{x:0,y:-1,action:true});assert.equal(g.getState().shots,1);
 g.update(1/60,{action:false});g.update(1/60,{action:true});assert.equal(g.getState().shots,2);
});
test('idle player loses all lives naturally, score only attributable to an actual collision kill',()=>{
 const g=createStarRunnerGame();g.start();
 for(let i=0;i<60*45&&g.getState().mode==='playing';i++)g.update(1/60,{});
 assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);
 assert.equal(g.getState().shots,0);assert.equal(g.getState().hits,0);assert.equal(g.getState().accuracy,0);assert.equal(g.getState().remaining+g.getState().kills,26);assert(g.getState().kills?g.getState().score>0:g.getState().score===0);
});
test('observation-only pilot traverses all sixty stages across ten sectors, bonus and boss, then wins normally',()=>{
 let achievements=[];const g=createStarRunnerGame({onHighScore:s=>achievements.push(s)});
 g.start();const pilot=makePilot(),stages=new Set(),phases=new Set();
 let bonus=false,boss=false,hostile=false;
 for(let i=0;i<30*3000&&g.getState().mode==='playing';i++){
  const s=g.inspect();stages.add(s.state.stage);s.enemies.forEach(e=>phases.add(e.phase));
  bonus ||= s.state.bonus;boss ||= (s.state.bossHp>0);hostile ||= s.counts.hostiles>0;
  assert.ok(s.counts.bolts<=5&&s.counts.hostiles<=46&&s.counts.effects<=96);
  g.update(1/30,pilot(s));
 }
 const result=g.getState();
 assert.equal(result.mode,'won',JSON.stringify(result));assert.equal(result.stage,STAR_RUNNER_STAGES);
 assert.deepEqual([...stages],Array.from({length:60},(_,i)=>i+1));assert.ok(bonus&&boss&&hostile);
 for(const p of ['entry','formation','warning','dive','return','bonus'])assert.ok(phases.has(p),p);
 assert.ok(result.kills>=150&&result.score>50000&&result.hits>0&&result.shots>result.hits);
 assert.equal(result.highScore,result.score);assert.equal(result.remaining,0);assert.ok(result.lives>0);
 assert.equal(achievements.length,1);assert.equal(achievements[0].won,true);
 g.restart();assert.equal(g.getState().highScore,result.score);
});
test('same seeded controls produce same trajectory, frame delta clamps',()=>{
 const a=createStarRunnerGame({seed:42}),b=createStarRunnerGame({seed:42});a.start();b.start();
 for(let i=0;i<720;i++){const input={x:Math.sin(i/60),fire:true};a.update(1/60,input);b.update(1/60,input)}
 assert.deepEqual(a.inspect(),b.inspect());
 const before=a.getState().time;a.update(100,{x:1,fire:true});assert.ok(a.getState().time-before<=.150001);
});
test('canvas contract draws all available modes and safe disposal',()=>{
 let calls=0;const ctx={fillRect(){calls++}};const canvas={getContext:k=>{assert.equal(k,'2d');return ctx}};
 const g=createStarRunnerGame({canvas});assert.equal(canvas.width,STAR_RUNNER_WIDTH);assert.equal(canvas.height,STAR_RUNNER_HEIGHT);
 assert.equal(g.draw(),true);assert.ok(calls>0);g.start();update(g,90,{fire:true});g.draw();g.setPaused();g.draw();
 assert.equal(ctx.imageSmoothingEnabled,false);g.dispose();assert.equal(g.draw(),false);
});

test('defensive pulse is directional, edge-triggered and has a real cooldown',()=>{
 const g=createStarRunnerGame();g.start();const initial=g.inspect().player.x;
 g.update(.1,{x:1,secondary:true});let s=g.inspect();
 assert(s.player.pulse>0&&s.state.pulseCooldown>7.8&&s.player.inv>.5);assert(s.player.x-initial>18);
 update(g,600,{secondary:true,fire:true});
 assert.equal(g.getState().pulseReady,true);assert.equal(g.inspect().player.pulse,0,'holding secondary must not auto-repeat');
 g.update(1/60,{});g.update(1/60,{secondary:true});assert(g.getState().pulseCooldown>7.9);
});

test('checkpoint serializes a real run exactly, rejects malformed saves and preserves PRNG progression',()=>{
 const a=createStarRunnerGame({seed:197}),b=createStarRunnerGame({seed:7});
 assert.equal(a.exportSave(),null);a.start();update(a,120,{x:.5,fire:true});a.setPaused();
 const save=JSON.parse(JSON.stringify(a.exportSave()));assert.equal(save.mode,'paused');
 const invalid={...save,stage:99};assert.equal(b.importSave(invalid),false);assert.equal(b.getState().mode,'title');
 assert.equal(b.importSave(save),true);assert.equal(b.getState().mode,'paused');
 assert.equal(b.getState().score,a.getState().score);assert.deepEqual(b.inspect().enemies,a.inspect().enemies);
 a.setPaused(false);b.setPaused(false);
 for(let i=0;i<720;i++){const input={x:Math.cos(i*.05),fire:true,secondary:i===78};a.update(1/60,input);b.update(1/60,input)}
 assert.deepEqual(a.inspect(),b.inspect());
});

test('wave entrance is staggered, commanders occupy a distinct row, and dives exit below screen',()=>{
 const g=createStarRunnerGame({seed:44});g.start();let s=g.inspect();
 assert.equal(s.enemies.length,26);assert.equal(s.enemies.filter(e=>e.id==='captor').length,2);
 assert.equal(new Set(s.enemies.map(e=>e.delay)).size,26);
 update(g,90);s=g.inspect();assert.ok(s.enemies.some(e=>e.x>0&&e.x<384&&e.y>0));assert.ok(s.enemies.some(e=>e.x<0||e.x>384||e.y<0));
 update(g,420);s=g.inspect();for(const e of s.enemies.filter(e=>e.id==='captor'&&e.phase==='formation'))for(const f of s.enemies.filter(f=>f.uid!==e.uid&&f.phase==='formation'))assert.ok(Math.hypot(e.x-f.x,e.y-f.y)>19);
 const base=g.exportSave();const c=base.enemies.find(e=>e.id==='captor');Object.assign(c,{phase:'dive',age:0,sx:165,sy:50,aim:210,side:1,dur:1.9,fired:true,x:165,y:50});base.enemies=[c];base.p.inv=999;base.phase='fleet';base.shotClock=999;base.diveClock=999;assert(g.importSave(base));
 let previous=null,ended=false;
 for(let i=0;i<150;i++){g.update(1/60,{});const e=g.inspect().enemies[0];if(previous&&previous.y<203&&e.y<203)assert.ok(Math.abs(e.x-previous.x)<9);if(previous?.phase==='dive'&&e.phase==='return'){assert(e.y>216);ended=true;}previous=e;}
 assert(ended);
});
test('tractor beam capture consumes a reserve, saves mid-capture, rescue in flight earns two real barrels and wing damage',()=>{
 const g=createStarRunnerGame({seed:12});g.start();let d=g.exportSave(),c=d.enemies.find(e=>e.id==='captor');
 Object.assign(c,{phase:'beam',age:.65,x:192,y:97,beamDwell:0,cast:0});d.enemies=[c];d.p.inv=999;d.phase='fleet';d.shotClock=999;d.diveClock=999;
 assert(g.importSave(d));update(g,21);assert.ok(g.inspect().player.capture);const mid=g.exportSave(),b=createStarRunnerGame();assert(b.importSave(mid));for(let i=0;i<180&&b.inspect().player.capture;i++)update(b,1);
 assert.equal(b.getState().lives,2);assert.equal(b.inspect().player.capture,null);assert.ok(b.inspect().enemies[0].captured);
 d=b.exportSave();c=d.enemies[0];Object.assign(c,{phase:'dive',age:0,sx:192,sy:80,x:192,y:80,aim:192,side:1,dur:100,fired:true,hp:2});d.p.respawn=0;d.p.inv=999;d.p.x=192;d.p.reload=0;d.bolts=[{x:192,y:89,vx:0,vy:-252},{x:192,y:89,vx:0,vy:-252}];assert(b.importSave(d));update(b,1);assert.ok(b.inspect().player.rescue);for(let i=0;i<90&&b.inspect().player.rescue;i++)update(b,1);assert.ok(b.getState().dualFighter);update(b,115);assert.equal(b.getState().stage,2);b.update(1/60,{fire:true});const shots=b.inspect().bolts;assert.equal(shots.length,2);assert.equal(Math.round(shots[1].x-shots[0].x),16);
 d=b.exportSave();d.p.inv=0;d.p.respawn=0;d.hostiles=[{x:d.p.x-8,y:186,vx:0,vy:90,color:'#ff8844'}];assert(b.importSave(d));let before=b.getState().lives;b.update(1/60,{});assert.equal(b.getState().dualFighter,false);assert.equal(b.getState().lives,before);
});
test('challenging stage emits five groups of eight nonattacking distinct routes',()=>{
 const g=createStarRunnerGame();g.start();const d=g.exportSave();d.stage=3;d.phase='clear';d.phaseTimer=.001;assert(g.importSave(d));g.update(1/60,{});
 let s=g.inspect();assert.equal(s.state.stage,4);assert.equal(s.enemies.length,40);for(let i=0;i<5;i++)assert.equal(s.enemies.filter(e=>e.row===i).length,8);
 const lives=s.state.lives;for(let i=0;i<60*25&&g.getState().stage===4;i++){g.update(1/60,{});assert.equal(g.inspect().counts.hostiles,0);}
 assert.equal(g.getState().lives,lives);assert.equal(g.getState().stage,5);
});



test('arrivals brake to a stable stationary slot with no formation sway',()=>{
 const g=createStarRunnerGame();g.start();const d=g.exportSave();d.p.inv=999;d.diveClock=d.shotClock=999;assert(g.importSave(d));
 let before=null,first=null,settled=null,maxJump=0,landing=[];
 for(let i=0;i<520;i++){g.update(1/60,{});const e=g.inspect().enemies[0];if(before&&e.x>=0&&e.x<=384&&before.x>=0&&before.x<=384&&e.y>=21&&before.y>=21){const speed=Math.hypot(e.x-before.x,e.y-before.y);maxJump=Math.max(maxJump,speed);if(e.phase==='entry')landing.push(speed);}
  if(e.phase==='formation'){if(!first){first={x:e.x,y:e.y};settled=i;}assert.equal(e.x,first.x);assert.equal(e.y,first.y);}before=e;}
 assert(settled>80&&settled<220);assert(maxJump<=2.201,'command entry remains at 132px/s (allow subpixel rounding)');assert(landing.at(-1)<landing[Math.floor(landing.length/2)]);
});
test('normal and boss ships emit bounded persistent explosion glyphs, survive save and fade',()=>{
 for(const id of ['moth','crown']){const g=createStarRunnerGame();g.start();const d=g.exportSave();const e=d.enemies.find(e=>e.id==='moth');Object.assign(e,{id,phase:'formation',row:id==='crown'?-1:1,col:id==='crown'?4:3,hp:1,maxHp:1,x:id==='crown'?192:179,y:id==='crown'?42:83,age:0,cast:999});d.enemies=[e];d.phase='fleet';d.p.inv=999;d.diveClock=d.shotClock=999;d.bolts=[{x:e.x,y:e.y+3,vx:0,vy:-252}];assert(g.importSave(d));update(g,1);const saved=g.exportSave(),boom=saved.fx.find(f=>f.explosion);assert(boom);assert.equal(boom.boss,id==='crown');assert.equal(g.getState().remaining,0);assert(saved.fx.length<=96);const next=createStarRunnerGame();assert(next.importSave(saved));update(next,50);assert(!next.exportSave().fx.some(f=>f.explosion));}
});
test('late-sector checkpoints advance continuously, exactly six stages per sector, legacy checkpoints still load',()=>{
 const g=createStarRunnerGame();g.start();const d=g.exportSave();d.stage=48;d.phase='clear';d.phaseTimer=.001;assert(g.importSave(d));update(g,1);const s=g.getState();assert.equal(s.stage,49);assert.equal(s.sector,9);assert.equal(s.sectorStage,1);assert.equal(s.sectorName,'PALE HORIZON');const restored=createStarRunnerGame();assert(restored.importSave(g.exportSave()));assert.deepEqual(restored.inspect().enemies,g.inspect().enemies);
});


test('mirrored convoy squads swoop deep, maintain spacing, smooth velocity and heading, then settle before attacks',()=>{
 const metrics=[];
 for(const stage of [1,2,3,5,6,13,29,49,53,60]){
  const g=createStarRunnerGame({seed:44});g.start();if(stage>1){const d=g.exportSave();d.stage=stage-1;d.phase='clear';d.phaseTimer=.001;d.enemies=[];d.p.inv=999;assert(g.importSave(d));update(g,1);}
  const initial=g.inspect(),groups=new Set(initial.enemies.map(e=>e.entryGroup)),sides=new Set(initial.enemies.map(e=>e.entrySide)),patterns=new Set(initial.enemies.map(e=>e.entryPattern));
  assert(groups.size>=5&&sides.size===2&&patterns.size>=3);
  assert.equal(new Set(initial.enemies.map(e=>e.delay)).size,initial.enemies.length);
  const prev=new Map(),slots=new Set();let maxAngle=0,maxStep=0,maxAccel=0,furthest=0,formedAt=0,minDistance=Infinity;
  for(let f=0;f<60*16;f++){
   update(g,1);const s=g.inspect();
   assert.equal(s.hostiles.length,0,'no enemy fire during startup');
   assert(!s.enemies.some(e=>['warning','dive','beam-approach'].includes(e.phase)),'no premature attack');
   const visible=s.enemies.filter(e=>e.phase==='entry'&&e.age>=e.delay&&e.x>10&&e.x<374&&e.y>24&&e.y<180);
   for(let i=0;i<visible.length;i++)for(let j=i+1;j<visible.length;j++)minDistance=Math.min(minDistance,Math.hypot(visible[i].x-visible[j].x,visible[i].y-visible[j].y));
   for(const e of s.enemies){
    const o=prev.get(e.uid);let step=0;
    if(o&&o.phase==='entry'&&o.age>=o.delay&&(e.phase==='entry'||e.phase==='formation')){
     step=Math.hypot(e.x-o.x,e.y-o.y);maxStep=Math.max(maxStep,step);
     maxAngle=Math.max(maxAngle,Math.abs(Math.atan2(Math.sin(e.heading-o.heading),Math.cos(e.heading-o.heading))));
     if(Number.isFinite(o.step))maxAccel=Math.max(maxAccel,Math.abs(step-o.step));
    }
    if(e.phase==='entry'&&e.age>=e.delay)furthest=Math.max(furthest,e.y);
    prev.set(e.uid,{...e,step});
   }
   if(s.state.stagePhase==='fleet'){formedAt=f/60;for(const e of s.enemies){assert.equal(e.phase,'formation');slots.add(e.x+':'+e.y);}break;}
  }
  assert(formedAt>6&&formedAt<15,'readable launch cadence');assert(furthest>140&&furthest<170,'deep flyby, clear of player');
  assert(maxAngle<=.18,'no 45° snaps or backwards cusp '+maxAngle);assert(maxStep<=3.08&&maxAccel<.55,'bounded speed and acceleration');
  assert(minDistance>=9,'readable individual hull spacing '+minDistance);assert.equal(slots.size,initial.enemies.length,'all distinct exact slots');
  metrics.push({stage,formedAt,maxAngle,maxStep,maxAccel,furthest,minDistance});
 }
 console.log('convoy metrics',JSON.stringify(metrics));
});

test('old version-three in-flight checkpoints retain exact positions and migrate only pending entries',()=>{
 const g=createStarRunnerGame();g.start();update(g,85);let save=g.exportSave();const active=save.enemies.find(e=>e.age>=e.delay),old={x:active.x,y:active.y};for(const e of save.enemies){e.entryV=3;e.entryStartBank=0;delete e.entryResume;delete e.entrySide;delete e.entryPattern;}
 const b=createStarRunnerGame();assert(b.importSave(save));const restored=b.inspect().enemies.find(e=>e.uid===active.uid);assert.deepEqual({x:restored.x,y:restored.y},old);
 update(b,1);const next=b.inspect().enemies.find(e=>e.uid===active.uid);assert(Math.hypot(next.x-old.x,next.y-old.y)<2);
});
