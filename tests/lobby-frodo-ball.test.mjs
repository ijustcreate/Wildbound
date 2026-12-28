import test from 'node:test';
import assert from 'node:assert/strict';
import {LobbyPractice} from '../src/lobby-practice.mjs';
import {LobbyFireplaceBall} from '../src/lobby-fireplace-ball.mjs';
import {FRODO,newFrodo,tickFrodo} from '../src/lobby-board-cat.mjs';
import {tickFrodoBall} from '../src/lobby-frodo-ball.mjs';

function fixture({px=550,py=430,bx=575,by=430}={}){
 const g=new LobbyPractice(),ball=new LobbyFireplaceBall(),p=g.addPlayer('keyboard');
 const s=Object.assign(newFrodo(),{x:FRODO.x,y:FRODO.y,stage:'active'});
 Object.assign(p,{x:px,y:py,faceX:bx-px,faceY:by-py,spawned:true,moving:true});
 Object.assign(ball,{x:bx,y:by});g.bindBallTarget(ball);
 const blocked=(x,y,r)=>g.blocked(x,y,r);
 const party=[p],contacts=[];
 const options={ball,blocked,onBat(cat,b){contacts.push({id:b.lastTouch,x:b.x,y:b.y,vx:b.vx,vy:b.vy,catX:cat.x,catY:cat.y,paw:cat.ballPaw});}};
 const frames=n=>{for(let i=0;i<n;i++){const owns=tickFrodoBall(s,1/60,party,options);if(!owns)tickFrodo(s,1/60,party,{blocked});ball.step(1/60,blocked);assert.ok(!blocked(s.x,s.y,6)||s.stage==='hidden'||s.stage==='waiting'||s.stage==='emerging'||s.stage==='returning','cat feet never walk through furniture');}};
 return {g,ball,p,s,party,contacts,options,frames};
}

test('actual kicked rolling ball near the board is chased and batted toward the human kicker, then Frodo walks home',()=>{
 const {g,ball,p,s,contacts,frames}=fixture();
 assert.ok(ball.kick(p),'native kick');
 const health=ball.hp,identity=ball,initial={x:s.x,y:s.y};
 frames(150);
 assert.equal(contacts.length,1);
 const hit=contacts[0],dx=p.x-hit.x,dy=p.y-hit.y;
 assert.ok(dx*hit.vx+dy*hit.vy>0,'initial bat vector aims toward player');
 assert.ok(Math.hypot(hit.catX-hit.x,hit.catY-hit.y)<=19+1e-6,'the paw was really in range');
 assert.ok(Math.hypot(hit.catX-initial.x,hit.catY-initial.y)>25,'cat actually walked');
 assert.ok(hit.paw>=.4&&hit.paw<=1,'native swipe pose normalized');
 assert.equal(hit.id,'board-cat');
 assert.equal(ball.lastKicker,p.id,'human kick attribution preserved');
 assert.equal(ball.hp,health);
 assert.equal(ball.goals,0);
 assert.equal(ball.hits,0);
 assert.equal(g.ballTarget,identity,'same physical ball instance');
 frames(250);
 assert.equal(contacts.length,1,'no repeated autonomous return after Frodo touched ball');
 assert.ok(Math.hypot(ball.x-p.x,ball.y-p.y)<Math.hypot(hit.x-p.x,hit.y-p.y),'actual ball physics carried return closer to player');
 assert.ok(s.stage==='active'||s.stage==='returning'||s.stage==='hidden','cat recovered to resident activity');
 assert.ok(!Number.isFinite(s.ballPaw),'paw pose recovered');
});

test('idle, practice-hit, out-of-range, respawn and menu states cannot invite a bat',()=>{
 const {ball,p,s,party,options,contacts}=fixture({px:590,py:390,bx:615,by:390});
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 ball.onPracticeHit(10,p,null);
 assert.equal(ball.lastKicker,null,'combat strike is not a player kick');
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 assert.ok(ball.kick(p));
 ball.vx=0;ball.vy=0;
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 assert.ok(ball.kick(p));
 p.panel='board';
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 delete p.panel;ball.respawnAge=.2;
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 ball.respawnAge=null;ball.goalTime=.3;
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 ball.goalTime=0;ball.x=300;
 assert.equal(tickFrodoBall(s,1/60,party,options),false);
 assert.equal(contacts.length,0);
});

test('Frodo yields existing social or follow activity; an active chase stops when any player opens a panel',()=>{
 const {ball,p,s,party,options,contacts}=fixture();
 assert.ok(ball.kick(p));
 for(const stage of ['visiting','visit-wait','visit-return','rub','approach','following','follow-idle','hidden','waiting','emerging','returning']){
  s.stage=stage;
  assert.equal(tickFrodoBall(s,1/60,party,options),false,stage);
 }
 s.stage='active';
 s.followOwner=p.id;assert.equal(tickFrodoBall(s,1/60,party,options),false,'accepted treat still takes priority before following stage');s.followOwner=null;
 ball.x=640;ball.y=430;ball.vx=110;ball.vy=0;
 assert.equal(tickFrodoBall(s,1/60,party,options),true);
 assert.equal(s.stage,'ball-play');
 p.panel='board';
 assert.equal(tickFrodoBall(s,1/60,party,options),true);
 assert.equal(s.stage,'back-to-stand');
 assert.equal(contacts.length,0);
 assert.equal(s.ballPlay,null);
});

test('a new actual human kick invalidates an in-progress chase; cooldown prevents a stale autonomous re-bat',()=>{
 const {g,ball,p,s,party,options,contacts}=fixture();
 assert.ok(ball.kick(p));
 ball.x=640;ball.y=430;ball.vx=110;ball.vy=0;
 assert.equal(tickFrodoBall(s,1/60,party,options),true);
 const q=g.addPlayer('pad:1');Object.assign(q,{x:ball.x+22,y:ball.y,faceX:-1,faceY:0,spawned:true});party.push(q);
 assert.ok(ball.kick(q));
 assert.equal(tickFrodoBall(s,1/60,party,options),true);
 assert.equal(s.stage,'back-to-stand');assert.equal(contacts.length,0);
 assert.equal(ball.lastKicker,q.id);assert.equal(ball.lastTouch,q.id);
 s.stage='active';
 assert.equal(tickFrodoBall(s,.2,party,options),false,'cooldown does not steal the second human kick');
});

test('blocked access to the ball is never replaced with a teleport or direct ball push',()=>{
 const {ball,p,s,party,options,contacts}=fixture({px:620,py:430,bx:645,by:430});
 assert.ok(ball.kick(p));
 const original={x:s.x,y:s.y,vx:ball.vx,vy:ball.vy};
 assert.equal(tickFrodoBall(s,1/60,party,{...options,blocked:()=>true}),false);
 assert.equal(s.x,original.x);assert.equal(s.y,original.y);assert.equal(ball.vx,original.vx);assert.equal(ball.vy,original.vy);
 assert.equal(contacts.length,0);
});
