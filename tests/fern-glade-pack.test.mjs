import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {wildHomesteadBoardTable} from '../src/wild-homestead-layout.mjs';
import {firstHunt} from '../src/final-expedition.mjs';
import {boardLanding,beginBoardEncounter,tickBoardEncounters} from '../src/wild-board-encounters.mjs';
import {fernGladeActors,fernGladePackReady,summonFernGladePack} from '../src/fern-glade-pack.mjs';
import {boardSites} from '../src/wild-board-cards.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {damageEnemy} from '../src/enemy-damage.mjs';
import {wolfPack} from '../src/wolf-pack.mjs';
import {nearestTrainTrack} from '../src/train-track.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),step=(g,n,inputs={})=>{for(let i=0;i<n;i++)g.update(.05,inputs);};
function setup(finalGame=true){
 const g=new Game(()=>.1,{deferWorld:true}),p=g.addPlayer('keyboard','Rowan'),q=g.addPlayer('pad:0','Rook');
 g.persist=g.onSound=()=>{};assert.ok(enterWildLands(g,{persistent:true,homeStart:true,finalGame}).ok);
 const t=g.trainTest,b=wildHomesteadBoardTable(t.design);
 Object.assign(p,{x:b.x+32,y:b.y+56,invuln:999});Object.assign(q,{x:b.x+106,y:b.y+56,invuln:999});
 g.eventDuration=1;return {g,p,q,b,t};
}
function open({g,p,q}){
 step(g,1,{keyboard:{interact:true}});step(g,1,{});step(g,1,{'pad:0':{interact:true}});
 const seed=[(2-.5)/6,(3-.5)/6,.2,.15,.1,.16,.1,.1];g.random=()=>seed.shift()??.1;
 step(g,1,{keyboard:{interact:true}});step(g,1,{});
}
test('actual first travel roll stages four event-only wolves at Fern Glade, follow does not duplicate, and save preserves wounded survivors',()=>{
 const f=setup(),{g,p,q,b,t}=f;
 assert.equal(g.enemies.filter(e=>e.fernGladeEvent).length,0);
 open(f);step(g,51);
 assert.equal(t.homesteadBoard.portal.card.id,firstHunt.id);
 assert.equal(g.enemies.filter(e=>e.fernGladeEvent).length,0,'no wolves before teleport');
 step(g,66);assert.ok(t.finalGame.opened);
 const board=t.homesteadBoard,quest=board.quests.find(q=>q.card.id===firstHunt.id),actors=fernGladeActors(g,quest);
 assert.equal(actors.length,4);assert.ok(fernGladePackReady(quest));
 const alpha=actors.find(a=>a.fernGladeAlpha),ordinary=actors.filter(a=>!a.fernGladeAlpha);
 assert.equal(ordinary.length,3);assert.ok(alpha.wildAlphaWolf&&alpha.maxHp>ordinary[0].maxHp*2&&alpha.damage>ordinary[0].damage);
 assert.equal(wolfPack(g,ordinary[0]).alpha,alpha);
 for(const a of quest.fernPack.slots){assert.ok(dist(a,quest)>=125&&dist(a,quest)<=430);assert.equal(wildLandsSurfaceAt(t.design,a.x,a.y),'grass');assert.ok([t.route,...(t.otherRoutes||[])].filter(Boolean).every(route=>nearestTrainTrack(route,a.x,a.y).distance>=(t.design.gauge||24)*.5+34));}
 for(let i=0;i<4;i++)for(let j=0;j<i;j++)assert.ok(dist(quest.fernPack.slots[i],quest.fernPack.slots[j])>=62);
 Object.assign(q,{x:b.x+b.w/2,y:b.y+b.h+24});step(g,1,{'pad:0':{portal:true}});step(g,17);
 assert.deepEqual(quest.travelers,[p.id,q.id]);assert.equal(fernGladeActors(g,quest).length,4);
 assert.equal(beginBoardEncounter(g,board,firstHunt,quest,p.id,quest.home),quest);
 assert.equal(fernGladeActors(g,quest).length,4);
 damageEnemy(ordinary[0],9999,'physical',{g,p});damageEnemy(alpha,5,'physical',{g,p});step(g,2);
 assert.equal(fernGladeActors(g,quest).length,3);
 const hp=alpha.hp,ids=fernGladeActors(g,quest).map(a=>a.id).sort();
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));restored.persist=restored.onSound=()=>{};
 const rb=restored.trainTest.homesteadBoard,rq=rb.quests.find(q=>q.card.id===firstHunt.id);
 step(restored,2);assert.deepEqual(fernGladeActors(restored,rq).map(a=>a.id).sort(),ids);
 assert.equal(fernGladeActors(restored,rq).find(a=>a.fernGladeAlpha).hp,hp);
 const natural={...ordinary[0],id:restored.nextId++,hp:90,maxHp:90,group:rq.group,fernGladeEvent:null,fromWildboundBoard:false};restored.enemies.push(natural);
 damageEnemy(natural,9999,'physical',{g:restored,p:restored.players[0]});tickBoardEncounters(restored,rb,.05,{});
 assert.equal(rq.done,false);
 for(const e of fernGladeActors(restored,rq))damageEnemy(e,9999,'physical',{g:restored,p:restored.players[0]});
 tickBoardEncounters(restored,rb,.05,{});assert.equal(rq.done,true);
 step(restored,5);assert.equal(fernGladeActors(restored,rq).length,0);
});
test('ordinary exploration has no new special pack; failed placement retries instead of silently clearing',()=>{
 const {g,p,t}=setup(false);const origin=boardLanding(g,boardSites.well);assert.ok(origin);
 Object.assign(p,origin);step(g,10);assert.ok(!g.enemies.some(e=>e.fernGladeAlpha));
 const card=structuredClone(firstHunt),q={card,...origin,group:g.nextId++,home:{x:0,y:0},time:0,travelers:[p.id],done:false};
 assert.equal(summonFernGladePack(g,q,()=>null,true),0);assert.equal(fernGladePackReady(q),false);
 q.time=1;assert.equal(summonFernGladePack(g,q,boardLanding),4);assert.equal(fernGladePackReady(q),true);
 q.time=2;assert.equal(summonFernGladePack(g,q,boardLanding),0);
 assert.equal(fernGladeActors(g,q).length,4);
});