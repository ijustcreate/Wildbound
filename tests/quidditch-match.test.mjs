import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceQuidditchMatch,createQuidditchMatch,quidditchAction,quidditchCheckPrompt,quidditchPrompt,quidditchTeam} from '../src/quidditch-match.mjs';
import {QUIDDITCH_HOOPS,QUIDDITCH_PITCH,QUIDDITCH_TEAMS,QUIDDITCH_TRUNK} from '../src/quidditch-layout.mjs';

const hero=(id,team,more={})=>({id,team,x:7600+id*200,y:4600,faceX:1,faceY:0,hp:95,
 broomMount:{item:{type:'nimbus_2000'}},inventory:[{type:'potion',qty:1}],jumpHeight:38,...more});
const on=(p,v,z=p.jumpHeight)=>Object.assign(p,{x:v.x,y:v.y,jumpHeight:z});
function fixture(){
 const roster=Array.from({length:6},(_,i)=>hero(i,i<3?'gold':'violet'));
 const match=createQuidditchMatch({players:roster}),p=roster[0];
 on(p,QUIDDITCH_TRUNK);
 assert.equal(quidditchAction(match,p,'open'),true);
 return {match,p,roster};
}
function tick(match,seconds,players){for(let i=0;i<Math.ceil(seconds/.05);i++)advanceQuidditchMatch(match,.05,players);}

test('the central trunk opens once and only an airborne rider can claim the Quaffle',()=>{
 const p=hero(0,'gold'),q=hero(1,'violet'),match=createQuidditchMatch({players:[p,q]});
 assert.equal(quidditchAction(match,p,'interact'),false);
 on(p,QUIDDITCH_TRUNK,0);delete p.broomMount;
 assert.equal(quidditchPrompt(match,p),'OPEN BALL TRUNK');
 assert.equal(quidditchAction(match,p,'interact'),true);
 assert.equal(match.bludgers.length,2);
 assert.ok([match.quaffle,match.snitch,...match.bludgers].every(b=>Math.hypot(b.x-QUIDDITCH_TRUNK.x,b.y-QUIDDITCH_TRUNK.y)<10&&b.vz>0));
 assert.equal(quidditchAction(match,p,'open'),false);
 on(p,match.quaffle,0);on(q,match.quaffle);
 assert.equal(quidditchAction(match,p,'catch'),false);
 assert.equal(quidditchAction(match,q,'catch'),true);
 on(p,match.quaffle,38);p.broomMount={};
 assert.equal(quidditchAction(match,p,'catch'),false);
 assert.equal(match.quaffle.holderId,'1');
 assert.deepEqual(q.inventory,[{type:'potion',qty:1}]);
});

test('a flying player throws the Quaffle through the target ring and scores only once',()=>{
 const {match,p,roster}=fixture();
 on(p,match.quaffle);assert.equal(quidditchAction(match,p,'catch'),true);
 const hoop=QUIDDITCH_HOOPS.find(h=>h.team==='violet'&&h.z===98);
 on(p,{x:hoop.x-310,y:hoop.y},hoop.z-14);
 assert.equal(quidditchAction(match,p,'throw',{aimX:1,aimY:0}),true);
 assert.equal(match.quaffle.holderId,null);
 assert.ok(match.quaffle.vx>300);
 tick(match,1,roster);
 assert.deepEqual(match.scores,{gold:1,violet:0});
 assert.equal(match.events.filter(e=>e.type==='goal').length,1);
 assert.ok(match.quaffle.resetAt>match.time);
 tick(match,1,roster);
 assert.deepEqual(match.scores,{gold:1,violet:0});
 assert.equal(match.quaffle.resetAt,0);
 assert.equal(match.quaffle.x,QUIDDITCH_PITCH.cx);
 assert.equal(match.quaffle.y,QUIDDITCH_PITCH.cy);
 on(p,match.quaffle,100);
 assert.ok(quidditchAction(match,p,'ball',{},roster));
});

test('a thrown ball can be intercepted and an own-hoop shot cannot award a point',()=>{
 const {match,p,roster}=fixture(),q=roster[3];
 on(p,match.quaffle);assert.equal(quidditchAction(match,p,'catch'),true);
 on(p,{x:7660,y:5110},65);on(q,{x:7510,y:5110},65);
 assert.equal(quidditchAction(match,p,'throw',{aimX:-1,aimY:0}),true);
 tick(match,.35,roster);
 assert.equal(quidditchAction(match,q,'ball',{},roster),true);
 assert.equal(match.quaffle.holderId,'3');
 delete q.broomMount;advanceQuidditchMatch(match,.05,roster);
 assert.equal(match.quaffle.holderId,null);
 on(p,match.quaffle,65);tick(match,.5,roster);
 if(match.quaffle.holderId===null){on(p,match.quaffle,match.quaffle.z<=5?38:match.quaffle.z);quidditchAction(match,p,'catch');}
 assert.equal(match.quaffle.holderId,'0');
 on(p,{x:7570,y:5110},89);
 assert.equal(quidditchAction(match,p,'throw',{aimX:-1,aimY:0}),true);
 tick(match,1,roster);
 assert.deepEqual(match.scores,{gold:0,violet:0});
});

test('Bludgers knock loose the Quaffle and apply transient stagger outside hero health',()=>{
 const {match,p,roster}=fixture();
 on(p,match.quaffle);quidditchAction(match,p,'catch');
 on(p,{x:8210,y:5110},51);
 Object.assign(match.bludgers[0],{x:p.x,y:p.y,z:58,cooldown:0,launchUntil:0});
 advanceQuidditchMatch(match,.025,roster);
 assert.equal(p.hp,95);
 assert.equal(match.quaffle.holderId,null);
 assert.ok(match.stagger['0']>match.time);
 assert.equal(quidditchAction(match,p,'catch'),false);
 assert.equal(match.events.at(-1).type,'stagger');
});

test('catching the Snitch does not score until the correct stand and the winner follows total score',()=>{
 const {match,p,roster}=fixture(),other=roster[3];
 match.scores.violet=4;match.time=2;match.snitch.z=119;
 on(p,match.quaffle);assert.equal(quidditchAction(match,p,'catch'),true);
 match.time=4;on(p,match.snitch,35);on(other,p,p.jumpHeight);
 assert.equal(quidditchAction(match,p,'ball',{},roster),true);
 assert.equal(match.snitch.holderId,'0');assert.equal(match.quaffle.holderId,null);
 assert.equal(quidditchAction(match,other,'catch'),true);
 assert.equal(match.snitch.holderId,'0');assert.equal(match.quaffle.holderId,'3');
 assert.deepEqual(match.scores,{gold:0,violet:4});
 const otherStand=QUIDDITCH_TEAMS.violet.home;
 on(p,otherStand);assert.equal(quidditchAction(match,p,'turn-in'),false);
 on(p,QUIDDITCH_TEAMS.gold.home,0);delete p.broomMount;
 assert.equal(quidditchPrompt(match,p),'TURN IN SNITCH');
 assert.equal(quidditchAction(match,p,'interact'),true);
 assert.equal(match.phase,'finished');assert.deepEqual(match.scores,{gold:3,violet:4});
 assert.equal(match.winner,'violet');assert.equal(match.result.snitchTeam,'gold');
 assert.ok([match.quaffle,match.snitch,...match.bludgers].every(b=>b.x===QUIDDITCH_TRUNK.x&&b.y===QUIDDITCH_TRUNK.y&&b.z===0));
 assert.equal(match.quaffle.holderId,null);assert.equal(match.snitch.holderId,null);
 assert.equal(quidditchAction(match,p,'interact'),false);
 const lastEvent=match.events.at(-1).id;
 on(p,QUIDDITCH_TRUNK);assert.equal(quidditchAction(match,p,'rematch'),true);
 assert.equal(match.phase,'playing');assert.equal(match.round,2);
 assert.ok(match.events[0].id>lastEvent);
 assert.deepEqual(match.scores,{gold:0,violet:0});assert.equal(match.winner,null);
 assert.equal(match.snitch.holderId,null);assert.equal(match.bludgers.length,2);
});

test('ball action requires an opposing airborne holder in range, with a short re-steal lock',()=>{
 const {match,p,roster}=fixture(),opponent=roster[3],ally=roster[1];
 on(p,match.quaffle,52);on(opponent,p,80);on(ally,p,52);
 match.quaffle.holderId=String(opponent.id);
 assert.equal(quidditchAction(match,p,'ball',{},roster),false,'opponent is above reach');
 on(opponent,{x:p.x+60,y:p.y},52);
 assert.equal(quidditchAction(match,p,'ball',{},roster),false,'opponent is too far');
 on(opponent,{x:p.x+18,y:p.y},52);
 match.quaffle.holderId=String(ally.id);
 assert.equal(quidditchAction(match,p,'ball',{},roster),false,'a teammate can keep the ball');
 match.quaffle.holderId=String(opponent.id);
 assert.equal(quidditchPrompt(match,p,roster),'STEAL QUAFFLE');
 assert.equal(quidditchAction(match,p,'ball',{},roster),true);
 assert.equal(match.quaffle.holderId,String(p.id));
 assert.equal(match.events.at(-1).fromId,String(opponent.id));
 assert.equal(quidditchAction(match,opponent,'ball',{},roster),false);
 match.time+=.8;
 assert.equal(quidditchAction(match,opponent,'ball',{},roster),true);
});

test('opposing NPCs can be robbed and an unarmed rider can swat a Bludger',()=>{
 const p=hero(1,'gold'),match=createQuidditchMatch({players:[p]});
 on(p,QUIDDITCH_TRUNK);assert.equal(quidditchAction(match,p,'open'),true);
 advanceQuidditchMatch(match,.015,[p]);
 const npc=match.ai.find(a=>a.team==='violet');
 on(p,{x:8100,y:5170},53);Object.assign(npc,{x:8130,y:5170,z:56,jumpHeight:56});
 match.quaffle.holderId=npc.id;
 assert.equal(quidditchAction(match,p,'ball',{},[p]),true);
 assert.equal(match.events.at(-1).fromId,npc.id);
 assert.equal(quidditchAction(match,p,'ball',{aimX:1},[p]),true);
 const ball=match.bludgers[0];Object.assign(ball,{x:8104,y:5170,z:58});
 assert.equal(quidditchAction(match,p,'ball',{aimX:0,aimY:-1},[p]),true);
 assert.equal(match.events.at(-1).type,'bludger-swatted');assert.equal(ball.vy,-325);
 assert.equal(p.hp,95);
});

test('a close flying opponent can knock the Quaffle loose without taking custody or damaging the rider',()=>{
 const {match,p,roster}=fixture(),opponent=roster[3];
 on(p,{x:8100,y:5200},52);
 on(opponent,{x:p.x+26,y:p.y},82);
 match.quaffle.holderId=String(opponent.id);
 assert.equal(quidditchCheckPrompt(match,p,roster),'');
 assert.equal(quidditchAction(match,p,'check',{},roster),false);
 on(opponent,opponent,52);
 assert.equal(quidditchCheckPrompt(match,p,roster),'KNOCK QUAFFLE LOOSE');
 assert.equal(quidditchAction(match,p,'check',{},roster),true);
 const ball=match.quaffle,event=match.events.at(-1);
 assert.equal(ball.holderId,null);
 assert.equal(ball.throwTeam,null);
 assert.ok(ball.vx>0&&ball.vz>0);
 assert.equal(event.type,'quaffle-knocked-loose');
 assert.equal(event.fromId,String(opponent.id));
 assert.equal(opponent.hp,95);
 assert.equal(quidditchAction(match,opponent,'catch',{},roster),false,'the old carrier cannot reclaim it immediately');
 on(p,ball,ball.z-3);
 assert.equal(quidditchAction(match,p,'ball',{},roster),true);
 assert.equal(ball.holderId,String(p.id));
});

test('close grab transfers the Snitch between opposing riders and guards immediate steals',()=>{
 const {match,p,roster}=fixture(),opponent=roster[3],ally=roster[1];
 on(p,{x:8100,y:5200},54);
 on(ally,p,54);
 on(opponent,{x:p.x+47,y:p.y},54);
 match.snitch.holderId=String(opponent.id);
 assert.equal(quidditchAction(match,p,'steal-snitch',{},roster),false,'out of reach');
 on(opponent,{x:p.x+15,y:p.y},77);
 assert.equal(quidditchAction(match,p,'steal-snitch',{},roster),false,'out of height range');
 on(opponent,opponent,54);
 match.snitch.holderId=String(ally.id);
 assert.equal(quidditchAction(match,p,'steal-snitch',{},roster),false,'a teammate retains custody');
 match.snitch.holderId=String(opponent.id);
 match.quaffle.holderId=String(p.id);
 assert.equal(quidditchPrompt(match,p,roster),'STEAL SNITCH');
 assert.equal(quidditchAction(match,p,'ball',{},roster),true);
 assert.equal(match.snitch.holderId,String(p.id));
 assert.equal(match.quaffle.holderId,null);
 assert.deepEqual(match.scores,{gold:0,violet:0});
 assert.equal(match.events.at(-1).type,'snitch-stolen');
 assert.equal(match.events.at(-1).fromId,String(opponent.id));
 assert.equal(quidditchAction(match,opponent,'steal-snitch',{},roster),false);
 match.time+=.8;
 assert.equal(quidditchAction(match,opponent,'steal-snitch',{},roster),true);
 assert.equal(match.snitch.holderId,String(opponent.id));
});

test('solo fills both teams and cloned match state advances deterministically',()=>{
 const p=hero(0,undefined),match=createQuidditchMatch({players:[p],seed:42});
 assert.equal(quidditchTeam(match,p),'gold');
 on(p,QUIDDITCH_TRUNK);assert.equal(quidditchAction(match,p,'open'),true);
 tick(match,2,[p]);
 assert.equal(match.ai.filter(a=>a.team==='gold').length,2);
 assert.equal(match.ai.filter(a=>a.team==='violet').length,3);
 const clone=JSON.parse(JSON.stringify(match));tick(match,30,[p]);tick(clone,30,[p]);
 assert.deepEqual(match,clone);
 assert.ok(match.events.some(e=>e.type==='throw'||e.type==='goal'||e.type==='snitch-caught'));
 assert.ok(match.ai.every(a=>a.x>QUIDDITCH_PITCH.left&&a.x<QUIDDITCH_PITCH.right&&Number.isFinite(a.z)));
});

test('dash impact rolls once, slows for five seconds and releases a fallen rider’s balls',()=>{
 for(const seed of [1,1972]){
  const {match,p,roster}=fixture(),target=roster[3];
  match.random=seed;on(target,p);p.dashTime=.12;
  match.quaffle.holderId='3';
  let calls=0;
  advanceQuidditchMatch(match,.1,roster,rider=>{calls++;delete rider.broomMount;return true;});
  assert.equal(match.events.filter(e=>e.type==='impact').length,1);
  assert.equal(match.dazed[3],match.events.at(-1).at+5);
  assert.equal(calls,seed===1?0:1);
  if(calls)assert.equal(match.quaffle.holderId,null);
  else assert.ok(target.broomMount);
 }
});

test('a fallen computer rider remounts while still slowed',()=>{
 const {match,p}=fixture();
 advanceQuidditchMatch(match,.025,[p]);
 const ai=match.ai[0];on(p,ai);p.dashTime=.15;match.random=1972;
 advanceQuidditchMatch(match,.025,[p]);p.dashTime=0;
 assert.equal(ai.broomMount,null);
 tick(match,1.6,[p]);assert.ok(ai.broomMount);
 assert.ok(match.dazed[ai.id]>match.time);
 assert.ok(Math.hypot(ai.pitchVX,ai.pitchVY)<120);
});

test('Bludgers split at exact overlap and lead a moving target on distinct curves',()=>{
 const {match,p,roster}=fixture();
 const [a,b]=match.bludgers;
 for(const ball of [a,b])Object.assign(ball,{x:p.x-210,y:p.y,z:44,vx:0,vy:0,launchUntil:0});
 advanceQuidditchMatch(match,.02,roster);
 assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=21.99);
 assert.ok((b.vx-a.vx)*(b.x-a.x)+(b.vy-a.vy)*(b.y-a.y)>0);
 p.pitchVY=190;
 Object.assign(a,{x:p.x-210,y:p.y,vx:0,vy:0});
 Object.assign(b,{x:p.x-260,y:p.y,vx:0,vy:0});
 advanceQuidditchMatch(match,.025,roster);
 assert.ok(a.vy>0&&b.vy<0);
 const first=b.vy;
 Object.assign(b,{x:p.x-260,y:p.y,vx:0,vy:0});
 p.pitchVY=0;match.time-=.025;advanceQuidditchMatch(match,.025,roster);
 assert.ok(b.vy<first);
});
