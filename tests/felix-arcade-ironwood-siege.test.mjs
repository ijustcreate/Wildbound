import test from 'node:test';
import assert from 'node:assert/strict';
import {createIronwoodSiegeGame,ironwoodContacts,ironwoodPursuit,ironwoodMove,IRONWOOD_STAGES} from '../src/felix-arcade-ironwood-siege.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('MIT adaptation preserves actor proximity, lane weighting and pursuit offset',()=>{
 const a=[{id:1,x:0,y:0},{id:2,x:10,y:0},{id:3,x:0,y:16},{id:4,x:0,y:0,enabled:false}];
 assert.deepEqual(ironwoodContacts(a).get(1),[2]);
 const v=ironwoodPursuit({x:0,y:0},{x:40,y:10},-1,22);assert.ok(Math.abs(v.x-Math.SQRT1_2)<1e-12&&Math.abs(v.y-Math.SQRT1_2)<1e-12);
});
test('controller clamp, diagonal normalization and nonfinite guard',()=>{
 const v=ironwoodMove({x:1,y:1});assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-8);
 assert.deepEqual(ironwoodMove({x:Infinity,y:1}),{x:0,y:0});
});
test('title, start, responsive movement, pause/resume, restart and disposal',()=>{
 const g=createIronwoodSiegeGame();assert.equal(g.getState().mode,'title');assert.ok(g.start());
 const p=g.snapshot().player;tick(g,12,{x:1,y:-1});assert.ok(g.snapshot().player.x>p.x);assert.ok(g.snapshot().player.y<p.y);
 g.setPaused(true);const before=g.snapshot();tick(g,60,{x:1,fire:true});assert.equal(g.snapshot().player.x,before.player.x);assert.equal(g.getState().time,before.state.time);
 g.setPaused(false);tick(g,12);assert.equal(g.getState().mode,'playing');g.restart();assert.equal(g.getState().score,0);g.dispose();assert.equal(g.update(.1),false);assert.equal(g.start(),false);
});
test('A held repeats light combo, action is alias; X neutral sweep and moving dodge are real actions',()=>{
 const g=createIronwoodSiegeGame();g.start();g.update(1/60,{fire:true,action:true});assert.equal(g.snapshot().player.attack.kind,'light');
 tick(g,200,{});g.update(1/60,{secondary:true});assert.equal(g.snapshot().player.attack.kind,'heavy');assert.ok(g.snapshot().player.stamina<75);
 g.restart();g.update(1/60,{secondary:true,x:1});assert.equal(g.snapshot().player.attack.kind,'dodge');assert.ok(g.snapshot().player.inv>0);const x=g.snapshot().player.x;tick(g,10,{x:1,secondary:true});assert.ok(g.snapshot().player.x>x+10);
});
function play(g,maxFrames=60*240){
 let frame=0,bossSeen=false,damaged=false,stageSeen=new Set(),gates=0,previousGate=false,prevHP=100,rageSeen=false,finalPhaseSeen=false,hitstopSeen=false;
 for(;frame<maxFrames&&g.getState().mode==='playing';frame++){
  const {state,player:p,enemies,drops,hitStop}=g.snapshot();stageSeen.add(state.stage);bossSeen ||= state.bossMaxHp>0;rageSeen ||= state.bossMaxHp>0&&state.bossHp>0&&state.bossHp<state.bossMaxHp*.46;finalPhaseSeen ||= state.bossPhase===3;damaged ||= p.hp<prevHP;prevHP=p.hp;hitstopSeen ||= hitStop>0;if(state.gateOpen&&!previousGate)gates++;previousGate=state.gateOpen;
  let x=0,y=0,fire=false,secondary=false;
  const cand=enemies.sort((a,b)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.5)-Math.hypot(b.x-p.x,(b.y-p.y)*1.5))[0],heal=drops.find(d=>d.kind==='heal');
  if(state.gateOpen){x=1;if(heal&&p.hp<90&&Math.abs(p.x-heal.x)<70)y=Math.sign(heal.y-p.y);}
  else if(heal&&p.hp<68&&Math.hypot(heal.x-p.x,heal.y-p.y)<100){x=Math.abs(heal.x-p.x)>8?Math.sign(heal.x-p.x):0;y=Math.abs(heal.y-p.y)>7?Math.sign(heal.y-p.y):0;}
  else if(cand){
   const dx=cand.x-p.x,dy=cand.y-p.y;x=Math.abs(dx)>24||Math.sign(dx)!==p.dir?Math.sign(dx):0;y=Math.abs(dy)>8?Math.sign(dy):0;
   if(Math.abs(dx)<42&&Math.abs(dy)<17){fire=true;if(Math.abs(dx)<18&&p.stamina>50&&frame%50===0){secondary=true;x=0;y=0;}}
   // React to boss attack lane with a real directional dodge instead of
   // relying on permanent armor; same input available to every cabinet player.
   if(cand.type==='golem'&&cand.phase==='windup'&&cand.timer<.16&&p.stamina>25&&!p.attack){x=0;y=p.y>160?-1:1;secondary=true;fire=false;}
  }
  g.update(1/60,{x,y,fire,secondary});
 }
 return {frame,bossSeen,rageSeen,finalPhaseSeen,damaged,stageSeen,gates,hitstopSeen};
}
test('complete four-stage run uses all 8 waves, gates, all 22 actual enemies, boss rage and win',()=>{
 let callback=null;const g=createIronwoodSiegeGame({seed:42,highScore:100,onHighScore:s=>callback=s});g.start();
 const r=play(g);assert.equal(g.getState().mode,'won',JSON.stringify({r,state:g.getState()}));assert.equal(g.getState().kills,22);assert.equal(r.stageSeen.size,4);assert.equal(r.gates,3);assert.ok(r.bossSeen&&r.rageSeen&&r.finalPhaseSeen&&r.hitstopSeen&&r.damaged);assert.ok(callback?.won&&g.getState().highScore===g.getState().score);assert.ok(g.getState().score>1000);
});
test('idle player eventually loses, high score retained across restart',()=>{
 const g=createIronwoodSiegeGame({highScore:4321});g.start();tick(g,60*180);
 assert.equal(g.getState().mode,'lost');assert.equal(g.getState().hp,0);assert.equal(g.getState().highScore,4321);g.restart();assert.equal(g.getState().hp,100);assert.equal(g.getState().highScore,4321);
});
test('locked gates cannot be skipped; draw safe with no canvas',()=>{
 const g=createIronwoodSiegeGame();g.start();tick(g,180,{x:1});assert.equal(g.getState().stage,1);assert.equal(g.getState().gateOpen,false);assert.equal(g.draw(),false);
});
test('seeded inputs are deterministic; all 13 native enemy ids are represented',()=>{
 const ids=new Set(IRONWOOD_STAGES.flatMap(s=>s.waves.flat()));assert.equal(ids.size,13);
 const a=createIronwoodSiegeGame({seed:7}),b=createIronwoodSiegeGame({seed:7});a.start();b.start();for(let i=0;i<700;i++){const v={x:i%90<45?1:-1,y:i%120<60?-.4:.4,fire:i%3!==0,secondary:i%31===0};a.update(1/60,v);b.update(1/60,v);}assert.deepEqual(a.snapshot(),b.snapshot());
});
test('breakable stage cache rewards stamina; serialized in-flight combat resumes exactly',()=>{
 const g=createIronwoodSiegeGame({seed:42});g.start();const initial=g.exportSave();
 assert.equal(g.snapshot().props.length,8);
 // Reach the first cache using real movement, then break it with a light swing.
 tick(g,33,{x:1,y:1});tick(g,26,{fire:true});
 const broken=g.snapshot().props.find(p=>p.id===-1);assert.ok(broken.hp<=0);assert.ok(g.snapshot().drops.some(d=>d.kind==='stamina')||g.getState().score>=30);
 const snapshot=JSON.parse(JSON.stringify(g.exportSave())),other=createIronwoodSiegeGame({seed:42});assert.ok(other.importSave(snapshot));assert.deepEqual(other.snapshot(),g.snapshot());
 for(let i=0;i<250;i++){const v={x:Math.sin(i/10),y:Math.cos(i/20),fire:i%5!==0,secondary:i%31===0};g.update(1/60,v);other.update(1/60,v);}assert.deepEqual(other.snapshot(),g.snapshot());
 assert.equal(other.importSave({...initial,stage:-1}),false);
});
