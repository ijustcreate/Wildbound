import test from 'node:test';
import assert from 'node:assert/strict';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {LobbyFireplaceBall} from '../src/lobby-fireplace-ball.mjs';
import {newFrodo,FRODO} from '../src/lobby-board-cat.mjs';
import {newFlooMouse,FLOO_MOUSE} from '../src/lobby-floo-mouse.mjs';
import {FRIENDSHIP_ACTIVITIES,tickLobbyFriendship} from '../src/lobby-frodo-friendship.mjs';

function setup(cycle=0,ballX=500,ballY=290){
 const practice=new LobbyPractice(),blocked=(x,y,r)=>practice.blocked(x,y,r);
 const cat={...newFrodo(),...FRODO,stage:'active'},mouse={...newFlooMouse(),...FLOO_MOUSE,stage:'active'};
 const ball=new LobbyFireplaceBall();Object.assign(ball,{x:ballX,y:ballY});
 const party=[{id:13,x:110,y:470,spawned:true}],state={cycle,next:0},hits=[],texts=new Set(),poses=[];
 const tick=(dt=.05)=>{
  const owned=tickLobbyFriendship(state,dt,party,{cat,mouse,ball,blocked,onBat:a=>hits.push(a===cat?'cat':'mouse')});
  ball.step(dt,blocked);
  for(const a of [cat,mouse]){
   assert.ok(!blocked(a.x,a.y,6),'resident must stay off furniture');
   if(a.emoteTime>0)texts.add(a.emote);
  }
  poses.push([cat.x,cat.y,mouse.x,mouse.y]);
  return owned;
 };
 return {cat,mouse,ball,party,state,hits,texts,poses,tick};
}
for(const [cycle,kind] of FRIENDSHIP_ACTIVITIES.entries()){
 test(kind+' uses actual lobby collision and returns home',()=>{
  const q=setup(cycle);assert.equal(q.tick(),true);
  assert.equal(q.state.kind,kind);assert.equal(q.cat.stage,'friend-play');assert.equal(q.mouse.stage,'friend-play');
  let time=0;while(q.state.phase&&time<45){q.tick();time+=.05;}
  assert.equal(q.state.phase,null,'game terminates without getting stuck');assert.equal(q.cat.stage,'active');assert.equal(q.mouse.stage,'active');
  assert.ok(Math.hypot(q.cat.x-FRODO.x,q.cat.y-FRODO.y)<.1,'cat returns physically');assert.ok(Math.hypot(q.mouse.x-FLOO_MOUSE.x,q.mouse.y-FLOO_MOUSE.y)<.1,'mouse returns physically');
  assert(q.texts.size>1,'visible participant dialogue');
  if(kind==='ball')assert.deepEqual(q.hits,['cat','mouse','cat','mouse']);
  if(kind==='chase'){assert.ok(q.texts.has('Want to play?'));assert.ok(q.texts.has('Sure!'));assert(q.texts.has('That was fun!'));}
  if(kind==='boop')assert.ok(q.texts.has('Boop!'));
 });
}
test('human ball use suppresses idle play and interrupts ongoing rally without changing human velocity',()=>{
 const q=setup(2);q.ball.vx=50;q.ball.lastTouch=13;
 assert.equal(q.tick(),false);assert.equal(q.state.phase,undefined);q.ball.vx=0;q.state.quiet=1;
 assert.equal(q.tick(),true);assert.equal(q.state.kind,'ball');
 for(let i=0;i<80&&!q.hits.length;i++)q.tick();
 q.ball.lastTouch=13;q.ball.lastKicker=13;q.ball.vx=140;q.ball.vy=2;
 assert.equal(q.tick(),true);assert.equal(q.state.phase,'return');assert.equal(q.ball.lastTouch,13);assert(q.ball.vx>100);
});
test('hidden actors request normal wake; a player opening a menu cancels wake',()=>{
 const q=setup(0);q.cat.stage=q.mouse.stage='hidden';
 assert.equal(q.tick(),false);assert.equal(q.state.wake,true);
 q.party[0].panel='board';assert.equal(q.tick(),false);assert.equal(q.state.wake,false);
});
test('player opens dialogue during play; ownership returns and does not mutate ball',()=>{
 const q=setup(1);q.tick();for(let i=0;i<50;i++)q.tick();
 q.party[0].panel='board';q.tick();assert.equal(q.state.phase,'return');
 let ms=0;while(q.state.phase&&ms++<400)q.tick();
 assert.equal(q.state.phase,null);assert.equal(q.ball.lastTouch,null);
});