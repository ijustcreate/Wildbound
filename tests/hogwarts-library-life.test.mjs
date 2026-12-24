import test from 'node:test';
import assert from 'node:assert/strict';
import {libraryFurniture,libraryFurnitureBlocked,libraryFeaturedBook,libraryLibrarianReading,tickLibraryLibrarian,activeLibrarySeat,tickLibrarySeat,librarySeatedSubject,nearbyLibraryFurniture} from '../src/hogwarts-library-life.mjs';
import {libraryTargetAtWorld,openLibraryTarget} from '../src/hogwarts-library.mjs';
import {hogwartsBlocked,hogwartsWorldPoint} from '../src/hogwarts-layout.mjs';
import {libraryState} from '../src/library-loans.mjs';
import {libraryDialogueView,libraryDialogueAction} from '../src/library-dialogue.mjs';
import {playerPose} from '../src/player-motion.mjs';

const cases=[['hogwarts-tunnel','tunnel',2124,322.5],['hogwarts-floor-1','castle',1596,484]];
const fixture=room=>({sky:{elapsed:80},time:0,trainTest:{time:0,design:{activeRoom:room}},players:[],random:()=>.38,persist(){}});
function hero(g,local,id){const p={id,isPlayer:true,hp:100,device:'pad:'+id,inventory:Array(32).fill(null),...hogwartsWorldPoint(local)};g.players.push(p);return p;}
test('all reading chairs and display tables block their footprint yet have a safe approach',()=>{
 for(const [room,site] of cases){
  const g=fixture(room),furniture=libraryFurniture(room);
  assert.equal(furniture.filter(f=>f.kind==='chair').length,3);assert.equal(furniture.filter(f=>f.kind==='featured').length,1);
  for(const f of furniture){
   assert.ok(libraryFurnitureBlocked(room,f.x,f.y,7));
   const at=hogwartsWorldPoint(f.anchor);
   assert.equal(hogwartsBlocked(room,at.x,at.y,7,0,g.trainTest.design),false,f.id+' clear approach');
  }
  assert.ok(libraryFeaturedBook(g,site)?.itemId);
 }
});
test('two distinct seats can be occupied independently, and player input releases only their own chair',()=>{
 for(const [room] of cases){
  const g=fixture(room),chairs=libraryFurniture(room).filter(f=>f.kind==='chair');
  const p=hero(g,chairs[0].anchor,1),q=hero(g,chairs[1].anchor,2);
  for(const [player,chair] of [[p,chairs[0]],[q,chairs[1]]]){
   const target=nearbyLibraryFurniture(g,player);assert.equal(target?.id,chair.id);
   assert.ok(openLibraryTarget(g,player,target));assert.equal(activeLibrarySeat(g,player)?.id,chair.id);
   assert.equal(librarySeatedSubject(g,player).actor.animationAction,'train_sit');
  }
  assert.equal(tickLibrarySeat(g,p,{x:1},false,false),false);
  assert.equal(activeLibrarySeat(g,p),null);assert.equal(activeLibrarySeat(g,q)?.id,chairs[1].id);
  assert.equal(tickLibrarySeat(g,q,{},false,true),true);assert.equal(activeLibrarySeat(g,q),null);
 }
});
test('featured book is clickable through actual world coordinates and checkout is still card gated',()=>{
 for(const [room,site] of cases){
  const g=fixture(room),table=libraryFurniture(room).find(f=>f.kind==='featured'),p=hero(g,table.anchor,1);
  const click=hogwartsWorldPoint({x:table.x,y:table.y-13}),target=libraryTargetAtWorld(g,p,click.x,click.y);
  assert.equal(target?.kind,'featured');assert.ok(openLibraryTarget(g,p,target));
  const book=libraryFeaturedBook(g,site);
  assert.equal(p.ui.node,'book');assert.equal(p.ui.librarySelected,book.id);assert.equal(libraryState(p).card,false);
  const view=libraryDialogueView(g,p);assert.ok(view.choices.some(c=>c.action.includes('borrow')));
  libraryDialogueAction(g,p,'library:borrow:'+book.id);assert.equal(libraryState(p).loans.length,0);
  assert.match(p.ui.notice,/card/i);
 }
});
test('both librarians walk using collision-aware routes, carry specific books and seat to read one',()=>{
 for(const [room,site,x,y] of cases){
  const g=fixture(room),a={x,y,story:room,id:site,kind:'player',sprite:'player',hp:1,size:43,appearance:{},equipment:{}};
  let moved=0,carry=0,seats=0,previous={x,y},stride=false,earlierFoot;
  for(let i=0;i<750;i++){
   g.trainTest.time+=.1;tickLibraryLibrarian(g,site,a,.1);
   const w=hogwartsWorldPoint(a);assert.equal(hogwartsBlocked(room,w.x,w.y,7,g.trainTest.time,g.trainTest.design),false);
   moved+=Math.hypot(a.x-previous.x,a.y-previous.y);previous={x:a.x,y:a.y};
   if(a.carryingItem&&a.moving){
    carry++;assert.equal(libraryLibrarianReading(g,site)?.itemId,a.carryingItem);
    if(carry<10){const foot=playerPose(a,g.trainTest.time).footL;if(earlierFoot&&Math.hypot(...foot.map((v,i)=>v-earlierFoot[i]))>.02)stride=true;earlierFoot=foot;}
   }
   if(a.librarySeatId){seats++;assert.ok(libraryLibrarianReading(g,site)?.title);}
  }
  assert.ok(moved>80&&carry>30&&seats>30,site+' movement/carry/sit');
  assert.ok(stride,site+' book carry includes real stepping motion');
 }
});
