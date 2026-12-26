import test from 'node:test';
import assert from 'node:assert/strict';
import {createBubbleBurrowGame as game,BUBBLE_BURROW_LEVELS} from '../src/felix-arcade-bubble-burrow.mjs';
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
 const h=game({seed:0});h.start();let n=0,dir=1,up=false;
 for(let t=0;t<900&&!h.getState().bounces&&h.getState().mode==='playing';t++){
  if(t%20===0){n=(Math.imul(n,1664525)+1013904223)>>>0;dir=[-1,0,1][n%3];up=(n>>>10)%3!==0;}
  h.update(1/60,{x:dir,secondary:up,action:true});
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
test('bolted body contact consumes a life and standing idle loses, restart restores lives',()=>{
 const g=game({seed:12});g.start();
 for(let i=0;i<60*30&&g.getState().mode==='playing';i++)g.update(1/60,{});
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
  const g=game({seed}),bot=makeBurrowBot();g.start();let bossSeen=false,bossArmored=false,bossTrapped=false,stageSet=new Set(),chainMax=0,fruitSeen=false;
  for(let t=0;t<60*180&&g.getState().mode==='playing';t++){
   const s=g.inspect();stageSet.add(s.state.stage);chainMax=Math.max(chainMax,s.state.bestCombo);fruitSeen||=s.fruits.length>0;
   const b=s.enemies.find(e=>e.id==='beholder');if(b){bossSeen=true;bossArmored||=b.armor>1;bossTrapped||=b.status==='trapped';}
   g.update(1/60,bot(s));
  }
  const s=g.getState();assert.equal(s.mode,'won');assert.equal(s.cleared,6);assert.equal(stageSet.size,6);assert.ok(bossSeen&&bossArmored&&bossTrapped);assert.ok(s.score>15000);assert.ok(s.lives>0);assert.ok(chainMax>=2&&fruitSeen);assert.equal(s.highScore,s.score);
  g.restart();assert.equal(g.getState().score,0);assert.equal(g.getState().highScore,s.highScore);
 }
});
