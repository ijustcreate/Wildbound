import test from 'node:test';
import assert from 'node:assert/strict';
import {createBubbleBurrowGame as game,BUBBLE_BURROW_LEVELS,bubbleBurrowAim} from '../src/felix-arcade-bubble-burrow.mjs';
import {makeBurrowBot} from './bubble-burrow-bot.mjs';
const tick=(g,seconds,input={})=>{for(let i=0;i<Math.round(seconds*60);i++)g.update(1/60,input)};
test('deterministic title/start and six distinct accessible platform arenas',()=>{
 const a=game({seed:12,highScore:200}),b=game({seed:12,highScore:200});
 assert.equal(a.getState().mode,'title');assert.ok(a.start());assert.ok(b.start());assert.deepEqual(a.inspect(),b.inspect());
 assert.equal(a.getState().stage,1);assert.equal(a.getState().lives,4);assert.equal(a.getState().enemies,3);assert.equal(a.getState().totalStages,6);
 assert.equal(new Set(BUBBLE_BURROW_LEVELS.map(l=>JSON.stringify(l.platforms))).size,6);
 assert.equal(BUBBLE_BURROW_LEVELS[5].enemies.some(e=>e.id==='beholder'),true);
 for(const l of BUBBLE_BURROW_LEVELS){assert.ok(l.platforms.some(p=>p.y===199));assert.ok(l.platforms.some(p=>p.y<95));assert.ok(l.enemies.length>=3);}
});
test('real horizontal controls, wrap lane, full jump pulse, one-way platform landing',()=>{
 const a=game({seed:12});a.start();const p=a.inspect().player;
 tick(a,.16,{x:1});assert.ok(a.inspect().player.x>p.x+16);
 a.restart();tick(a,.5,{x:-1});assert.ok(a.inspect().player.x>300);
 a.restart();a.update(1/60,{secondary:true});tick(a,.30);
 assert.ok(a.inspect().player.y<160);assert.equal(a.inspect().player.grounded,false);
 tick(a,.7);assert.ok(a.inspect().player.grounded);assert.equal(a.inspect().player.y,163);
});
test('fire a bubble, projectile turns into established captive with grace; contact pops and spawns fruit',()=>{
 const g=game({seed:12});g.start();g.update(0,{action:true});
 assert.equal(g.inspect().bubbles[0].phase,'shot');
 tick(g,.5);
 const b=g.inspect().bubbles.find(b=>b.enemy);assert.ok(b);assert.equal(b.phase,'float');assert.equal(g.getState().trapped,1);assert.equal(b.enemy.status,'trapped');assert.equal(b.grace,0);
 for(let i=0;i<40&&g.inspect().bubbles.some(b=>b.enemy);i++){
  const s=g.inspect(),target=s.bubbles.find(b=>b.enemy);
  g.update(1/60,{x:Math.sign(target.x-s.player.x),secondary:i===15});
 }
 const s=g.inspect();assert.equal(s.state.enemies,2);assert.equal(s.state.trapped,0);assert.ok(s.state.score>=150);assert.equal(s.state.combo,1);assert.ok(s.fruits.length||s.state.score>150);
});
test('bubble held jump bounce, vertical aim and firing repeat bounded',()=>{
 const g=game({seed:12});g.start();g.update(0,{action:true,y:1});
 let b=g.inspect().bubbles[0];assert.equal(b.vx,0);assert.ok(b.vy>0);
 g.restart();g.update(0,{fire:true,y:-1});b=g.inspect().bubbles[0];assert.ok(b.vy<0);
 g.restart();tick(g,.70,{action:true});assert.ok(g.inspect().bubbles.length>=3);assert.ok(g.inspect().bubbles.length<=32);
 // Replay deterministic player input through floor contact while holding X;
 // bounce must occur from a real live bubble, not a debug state injection.
 const h=game({seed:3});h.start();let n=3,dir=1,up=false,y=0;
 for(let t=0;t<900&&!h.getState().bounces&&h.getState().mode==='playing';t++){
  if(t%20===0){n=(Math.imul(n,1664525)+1013904223)>>>0;dir=[-1,0,1][n%3];up=(n>>>10)%3!==0;y=[-1,0,1][(n>>>14)%3];}
  h.update(1/60,{x:dir,y,secondary:up,action:true});
 }
 assert.ok(h.getState().bounces>=1);

});
test('trapped enemy expires, returns angry rather than silently disappearing',()=>{
 const g=game({seed:12});g.start();g.update(0,{action:true});tick(g,.5);
 assert.equal(g.getState().trapped,1);
 tick(g,15.5,{x:-1});
 const s=g.inspect();assert.equal(s.state.mode,'playing');assert.equal(s.state.remaining,3);assert.equal(s.state.trapped,0);
 assert.ok(s.enemies.some(e=>e.status==='active'&&e.angry));
});
test('patrol body contact consumes a life and idle timeouts still lose, restart restores lives',()=>{
 const g=game({seed:12});g.start();
 for(let i=0;i<60*400&&g.getState().mode==='playing';i++)g.update(1/60,{});
 assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);assert.ok(g.restart());assert.equal(g.getState().mode,'playing');assert.equal(g.getState().lives,4);
});
test('pause freezes time, movement, bubbles and lives; safe defensive state and dispose',()=>{
 const reports=[],g=game({seed:12,highScore:1000,onStateChange:s=>reports.push(s)});g.start();g.update(0,{action:true});tick(g,.5);const a=g.inspect();g.setPaused(true);
 tick(g,2,{x:1,secondary:true,action:true});const b=g.inspect();assert.deepEqual(a.player,b.player);assert.deepEqual(a.bubbles,b.bubbles);assert.equal(a.state.time,b.state.time);
 b.player.x=400;b.enemies[0].x=500;assert.notEqual(g.inspect().player.x,400);assert.notEqual(g.inspect().enemies[0].x,500);
 g.setPaused(false);assert.equal(g.getState().mode,'playing');assert.ok(reports.some(s=>s.mode==='paused'));
 assert.ok(g.restart());assert.equal(g.getState().score,0);assert.equal(g.getState().highScore,1000);assert.ok(g.dispose());assert.equal(g.restart(),false);assert.equal(g.update(.1,{}),false);assert.equal(g.draw(),false);
});
test('full six-stage challenge including shielded final boss beats through normal gameplay controls',()=>{
 for(const seed of [12,42]){
  const g=game({seed}),bot=makeBurrowBot();g.start();let bossSeen=false,bossArmored=false,bossTrapped=false,bossTell=false,bossCharge=false,stageSet=new Set(),chainMax=0,fruitSeen=false;
  for(let t=0;t<60*180&&g.getState().mode==='playing';t++){
   const s=g.inspect();stageSet.add(s.state.stage);chainMax=Math.max(chainMax,s.state.bestCombo);fruitSeen||=s.fruits.length>0;
   const b=s.enemies.find(e=>e.id==='beholder');if(b){bossSeen=true;bossArmored||=b.armor>1;bossTrapped||=b.status==='trapped';bossTell||=!!b.tell;bossCharge||=!!b.charge;}
   g.update(1/60,bot(s));
  }
  const s=g.getState();assert.equal(s.mode,'won');assert.equal(s.cleared,6);assert.equal(stageSet.size,6);assert.ok(bossSeen&&bossArmored&&bossTrapped&&bossTell&&bossCharge);assert.ok(s.score>15000);assert.ok(s.lives>0);assert.ok(chainMax>=2&&fruitSeen);assert.equal(s.highScore,s.score);
  g.restart();assert.equal(g.getState().score,0);assert.equal(g.getState().highScore,s.highScore);
 }
});
test('down plus jump drops through a one-way ledge with an unbroken fall',()=>{
 const g=game({seed:12});g.start();g.update(1/60,{secondary:true});tick(g,.95);
 assert.equal(g.inspect().player.y,163);assert.ok(g.inspect().player.grounded);
 g.update(1/60,{y:1,secondary:true});assert.ok(g.inspect().player.y>163);assert.equal(g.inspect().player.grounded,false);
 tick(g,.4);assert.equal(g.inspect().player.y,199);assert.ok(g.inspect().player.grounded);
});
test('snapshot restores captive references and survives JSON reload without duplicate scores',()=>{
 const a=game({seed:12});a.start();a.update(0,{action:true});tick(a,.5);const saved=JSON.parse(JSON.stringify(a.exportSave())),b=game({highScore:5000});
 assert.equal(b.importSave(saved),true);assert.equal(b.getState().trapped,1);assert.equal(b.getState().highScore,5000);assert.deepEqual(b.inspect().enemies,a.inspect().enemies);assert.deepEqual(b.inspect().bubbles,a.inspect().bubbles);
 const bad=JSON.parse(JSON.stringify(saved));bad.bubbles[0].enemyUid=9999;assert.equal(b.importSave(bad),false);assert.equal(b.getState().trapped,1);
 for(let i=0;i<40&&b.inspect().bubbles.some(o=>o.enemy);i++){const s=b.inspect(),target=s.bubbles.find(o=>o.enemy);b.update(1/60,{x:Math.sign(target.x-s.player.x),secondary:i===15});}
 assert.equal(b.getState().enemies,2);assert.ok(b.getState().score>=150);assert.equal(b.getState().trapped,0);
});

test('eight-way aiming has exact normalized directions and release falls back to facing; Up does not jump',()=>{
 const dirs=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 for(const [x,y]of dirs){
  const a=bubbleBurrowAim({x,y},1);assert.equal(Math.sign(a.x),Math.sign(x));assert.equal(Math.sign(a.y),Math.sign(y));assert.ok(Math.abs(Math.hypot(a.x,a.y)-1)<1e-8);
  const g=game({seed:12});g.start();g.update(0,{x,y,action:true});const b=g.inspect().bubbles[0];assert.equal(Math.sign(b.vx),Math.sign(x));assert.equal(Math.sign(b.vy),Math.sign(y));assert.ok(Math.abs(Math.hypot(b.vx,b.vy)-208)<1e-8);
 }
 assert.deepEqual(bubbleBurrowAim({x:.08,y:.12},-1),{x:-1,y:0});
 const g=game({seed:12});g.start();tick(g,.2,{y:-1});assert.equal(g.inspect().player.y,199);assert.equal(g.inspect().player.vy,0);assert.ok(g.inspect().player.grounded);
 g.update(1/60,{y:-1,secondary:true});assert.ok(g.inspect().player.vy<0);
});
test('empty bubbles expire earlier; captive struggles for five seconds, bursts without score and physically lands from its bubble',()=>{
 const g=game({seed:12});g.start();g.update(0,{action:true,y:-1});tick(g,.4,{x:-1});
 const empty=g.inspect().bubbles[0];assert.equal(empty.phase,'float');assert.equal(empty.enemy,null);assert.ok(empty.life<=3.4);tick(g,3.8,{x:-1});assert.ok(!g.inspect().bubbles.some(b=>b.uid===empty.uid));
 g.restart();const isolated=g.exportSave();isolated.relicMask=7;assert(g.importSave(isolated));g.update(0,{action:true});tick(g,.5);const caught=g.inspect().bubbles.find(b=>b.enemy),id=caught.enemy.uid;assert.ok(caught.life>4.8&&caught.life<=5.4);const before=g.getState().score;let released=null;
 for(let i=0;i<360;i++){const was=g.inspect().bubbles.find(b=>b.enemy?.uid===id);g.update(1/60,{x:-1});const e=g.inspect().enemies.find(e=>e.uid===id);if(e.escapeFall){released=e;assert.ok(was);assert.ok(Math.abs(e.x-was.x)<2);assert.ok(Math.abs(e.y-(was.y+e.h*.45))<3);break}}
 assert.ok(released);assert.equal(released.status,'active');assert.ok(released.angry);assert.equal(g.getState().score,before);
 let landed=released;
 for(let i=0;i<120&&landed.escapeFall;i++){g.update(1/60,{x:-1});landed=g.inspect().enemies.find(e=>e.uid===id)}
 assert.ok(!landed.escapeFall);assert.ok(landed.grounded);assert.ok(g.inspect().platforms.some(p=>p.y===landed.y&&landed.x>=p.x&&landed.x<=p.x+p.w));assert.equal(g.getState().score,before);
});
test('hit respawns on safe center platform and preserves invulnerability',()=>{
 const g=game({seed:12});g.start();for(let i=0;i<1200&&g.getState().lives===4;i++)g.update(1/60,{});
 const s=g.inspect();assert.equal(s.state.lives,3);assert.equal(s.player.y,125);assert.ok(Math.abs(s.player.x-192)<=32);assert.ok(s.player.grounded&&s.player.inv>=2);
 assert.ok(s.platforms.some(p=>p.y===s.player.y&&s.player.x>=p.x&&s.player.x<=p.x+p.w));
});
test('every level has two real floor openings and either wraps an input-driven explorer without life cost',()=>{
 for(const l of BUBBLE_BURROW_LEVELS){const f=l.platforms.filter(p=>p.y===199).sort((a,b)=>a.x-b.x);assert.equal(f.length,3);assert.ok(f[1].x-f[0].x-f[0].w>=18);assert.equal(f[2].x-f[1].x-f[1].w,24);}
 for(const [target,dir]of [[165,1],[296,-1]]){
  const g=game({seed:12});g.start();let wrapped=false;
  let prev=false;for(let i=0;i<270;i++){const p=g.inspect().player;let dx=target-p.x;if(Math.abs(dx)>175)dx-=Math.sign(dx)*366;const at=Math.abs(dx)<1.7,jump=at&&p.grounded&&p.y<196&&!prev,edge=!at&&p.x<25&&p.grounded&&!prev&&dir<0;g.update(1/60,{x:at?0:Math.sign(dx),y:jump?1:0,secondary:jump||edge,action:dir<0});prev=jump||edge;const next=g.inspect().player;if(next.y<38&&Math.abs(next.x-target)<12){wrapped=true;break}}
  assert.ok(wrapped,'floor opening '+target);assert.equal(g.getState().lives,4);
 }
});
test('legacy 14-second in-flight snapshots migrate to new float lifetimes while captive reference is retained',()=>{
 const g=game({seed:12});g.start();g.update(0,{action:true});tick(g,.5);const saved=JSON.parse(JSON.stringify(g.exportSave()));saved.bubbles[0].life=14;
 const b=game({seed:12});assert.ok(b.importSave(saved));const s=b.inspect();assert.ok(s.bubbles[0].life<=5.4);assert.equal(s.bubbles[0].enemy.status,'trapped');
});

