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
 for(const e of s.enemies){if(e.phase==='dive'&&e.y>py-36)unsafe.push({x:e.x,t:.15})}
 const danger=(v)=>unsafe.reduce((p,b)=>p+(Math.max(0,15-Math.abs(b.x-v))**2)*(1-b.t),0);
 if(unsafe.length){
   let opt=aim,cost=Infinity;for(let u=13;u<=371;u+=5){let d=Math.abs(u-x),val=2.8*d+.6*Math.abs(u-aim)+6*danger(u);if(val<cost){cost=val;opt=u}}
   if(danger(x)>1||unsafe.some(b=>Math.abs(b.x-aim)<15&&b.t<.45))aim=opt;
 }
 const diff=aim-x;
 return {x:Math.abs(diff)<1.2?0:Math.max(-1,Math.min(1,diff/5)),fire:true}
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
test('idle player loses all lives naturally, no score hallucination',()=>{
 const g=createStarRunnerGame();g.start();
 for(let i=0;i<60*45&&g.getState().mode==='playing';i++)g.update(1/60,{});
 assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);
 assert.equal(g.getState().shots,0);assert.equal(g.getState().accuracy,0);assert.equal(g.getState().score,0);
});
test('observation-only pilot traverses six sectors, bonus and boss, then wins normally',()=>{
 let achievements=[];const g=createStarRunnerGame({onHighScore:s=>achievements.push(s)});
 g.start();const pilot=makePilot(),stages=new Set(),phases=new Set();
 let bonus=false,boss=false,hostile=false;
 for(let i=0;i<30*300&&g.getState().mode==='playing';i++){
  const s=g.inspect();stages.add(s.state.stage);s.enemies.forEach(e=>phases.add(e.phase));
  bonus ||= s.state.bonus;boss ||= (s.state.bossHp>0);hostile ||= s.counts.hostiles>0;
  assert.ok(s.counts.bolts<=5&&s.counts.hostiles<=46&&s.counts.effects<=96);
  g.update(1/30,pilot(s));
 }
 const result=g.getState();
 assert.equal(result.mode,'won');assert.equal(result.stage,STAR_RUNNER_STAGES);
 assert.deepEqual([...stages],[1,2,3,4,5,6]);assert.ok(bonus&&boss&&hostile);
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
