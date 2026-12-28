import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLandsByFloo} from '../src/lobby-floo.mjs';
import {FELIX_ARCADE_ROOM,felixArcadeBlocked} from '../src/felix-arcade-layout.mjs';
import {expeditionRoom} from '../src/expedition-player-layers.mjs';
import {give} from '../src/items.mjs';

test('two arcade explorers can independently create, enter, move inside and leave their own storage rooms',()=>{
 const g=new Game(()=>.42,{deferWorld:true}),p=g.addPlayer('keyboard','Owner'),q=g.addPlayer('pad:0','Guest');
 g.persist=()=>{};give(p.inventory,'floo_powder',2);for(const hero of [p,q])give(hero.inventory,'real_world_pixel');
 assert.ok(enterWildLandsByFloo(g,p,FELIX_ARCADE_ROOM,[p,q]).ok);
 g.trainTest.preparing=false;delete g.portalTransition;
 Object.assign(p,{x:245,y:118,faceX:1,faceY:0});
 Object.assign(q,{x:245,y:248,faceX:-1,faceY:0});
 const step=(hero,input={},n=1)=>{for(let i=0;i<n;i++)g.update(.05,{keyboard:hero===p?input:{},'pad:0':hero===q?input:{}});};
 for(const hero of [p,q]){
  step(hero,{portal:true});step(hero);
  const d=g.portals.find(d=>d.owner===hero.id);
  assert.ok(d,'portal opened for '+hero.name);
  assert.equal(d.railwayScene,FELIX_ARCADE_ROOM);assert.equal(felixArcadeBlocked(d.x,d.y,18),false);
  const dx=d.x-hero.x,dy=d.y-hero.y,len=Math.hypot(dx,dy);
  for(let i=0;i<30&&!hero.room;i++)step(hero,{x:dx/len,y:dy/len});
  assert.equal(hero.room,d.id,'walk into portal');
  assert.equal(g.portals.find(x=>x.id===hero.room).owner,hero.id);
  const other=hero===p?q:p;assert.equal(other.room,null,'other slot was not consumed');
  const from=hero.roomX;step(hero,{x:1},4);assert.notEqual(hero.roomX,from,'movement inside storage');
  step(hero);step(hero,{portal:true});step(hero);
  assert.equal(hero.room,null,'portal button leaves');assert.equal(expeditionRoom(g,hero),FELIX_ARCADE_ROOM);
  assert.ok(Math.hypot(hero.x-d.x,hero.y-d.y)<3,'restores at correct arcade doorway');
  assert.equal(other.room,null);assert.equal(g.portals.some(x=>x.id===d.id),false);
 }
});
