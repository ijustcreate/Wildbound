import test from 'node:test';
import assert from 'node:assert/strict';
import {LIBRARY_SHELF_KEYS,libraryShelves,libraryTargetAtWorld,nearbyLibraryTarget,libraryRoomName,libraryWorldActors,libraryDialogueIdentity} from '../src/hogwarts-library.mjs';
import {hogwartsCastActors} from '../src/hogwarts-cast.mjs';
import {hogwartsCastleBlocked} from '../src/hogwarts-castle.mjs';
import {hogwartsTunnelWalkable} from '../src/hogwarts-tunnel.mjs';
import {hogwartsWorldPoint,hogwartsLocalPoint} from '../src/hogwarts-coordinates.mjs';
import {hogwartsLifePrompt,interactHogwartsLife} from '../src/hogwarts-interior-life.mjs';
import {LIBRARY_CARD} from '../src/library-items.mjs';

const tunnel='hogwarts-tunnel',castle='hogwarts-floor-1';
const create=(room,elapsed=80)=>({sky:{elapsed},time:0,players:[],trainTest:{time:0,design:{activeRoom:room}},persist(){}});
function hero(game,x,y,id=1){
 const p={id,name:'Reader '+id,device:id===1?'keyboard':'pad:1',hp:100,inventory:Array(32).fill(null),...hogwartsWorldPoint({x,y})};
 game.players.push(p);return p;
}
function approach(game,shelf,p,requirePrompt=true){
 const room=shelf.room,click=hogwartsWorldPoint({x:shelf.x+shelf.width/2,y:shelf.y-12});
 // A shelf may be behind a different shelf or built into the edge of the cave.
 // Require an actual traversable standing tile that can select this exact visual.
 for(let dy=7;dy<=42;dy+=5)for(let dx=-15;dx<=shelf.width+15;dx+=5)for(const sign of [1,-1]){
  const x=shelf.x+dx,y=shelf.y+sign*dy;
  if(room===tunnel?!hogwartsTunnelWalkable(x,y,7):hogwartsCastleBlocked(room,x,y,7))continue;
  Object.assign(p,hogwartsWorldPoint({x,y}));
  const hit=libraryTargetAtWorld(game,p,click.x,click.y),near=nearbyLibraryTarget(game,p);
  if(hit?.id===shelf.id&&(!requirePrompt||near?.id===shelf.id))return {x,y,hit,click};
 }
 return null;
}
test('each native library exposes all four shelf subjects and every marked shelf has a reachable click target',()=>{
 for(const room of [tunnel,castle,'hogwarts-b1','hogwarts-b2']){
  const game=create(room),p=hero(game,0,0);
  const shelves=libraryShelves(room,game.trainTest.design);
  assert.ok(shelves.length>=4);
  assert.deepEqual([...new Set(shelves.map(s=>s.key))].sort(),[...LIBRARY_SHELF_KEYS].sort());
  for(const shelf of shelves)assert.ok(approach(game,shelf,p,false),shelf.id+' reachable');
 }
});
test('every tunnel category has a physical interact prompt and the precise shelf opens its own catalog',()=>{
 const game=create(tunnel),p=hero(game,0,0);
 for(const key of LIBRARY_SHELF_KEYS){
  let found=null;
  for(const s of libraryShelves(tunnel).filter(s=>s.key===key)){found=approach(game,s,p);if(found)break;}
  assert.ok(found,key+' approach');
  assert.match(hogwartsLifePrompt(game,p),/^BROWSE /);
  assert.ok(interactHogwartsLife(game,p));
  assert.equal(p.ui.shop,'npc-dialogue');assert.equal(p.ui.librarySite,'tunnel');assert.equal(p.ui.libraryShelf,key);
  assert.equal(p.ui.node,'shelf');assert.ok(p.inventory.every(i=>!i),'shelf does not issue card');
  p.ui=null;
 }
});
test('Mara is a native humanoid in the Archive, follows nearby visitors with her gaze, and issues a free card on interaction',()=>{
 const game=create(tunnel),[keeper]=libraryWorldActors(game);
 assert.equal(keeper.name,'Mara Quillwick');assert.equal(keeper.kind,'player');
 const at=hogwartsLocalPoint(keeper);assert.ok(hogwartsTunnelWalkable(at.x,at.y,8));assert.equal(libraryRoomName(tunnel,at),'Hollow Archive');
 const p=hero(game,at.x+14,at.y+12);assert.ok(libraryWorldActors(game)[0].faceX>0);
 assert.match(hogwartsLifePrompt(game,p),/MARA QUILLWICK/);
 assert.ok(interactHogwartsLife(game,p));
 assert.equal(p.ui.librarySite,'tunnel');assert.equal(p.ui.libraryShelf,null);
 assert.equal(p.ui.node,'greeting');assert.equal(p.ui.ownerDevice,p.device);
 const identity=libraryDialogueIdentity(game,p);
 assert.equal(identity.npc.name,'Mara Quillwick');assert.ok(identity.lore.length>=4);
 assert.ok(p.inventory.some(i=>i?.type===LIBRARY_CARD));
 const other=hero(game,at.x-14,at.y+12,2);assert.ok(other.inventory.every(i=>!i),'library card per owner');
 Object.assign(other,hogwartsWorldPoint({x:0,y:0}));assert.equal(nearbyLibraryTarget(game,other),null);
 assert.equal(libraryTargetAtWorld(game,other,keeper.x,keeper.y-18),null);
});
test('Madam Pince remains in the school library during both day and late shifts and can be approached or clicked',()=>{
 for(const elapsed of [80,305]){
  const game=create(castle,elapsed);
  const keeper=hogwartsCastActors(game).find(a=>a.residentId==='madam_pince');assert.ok(keeper);
  const at=hogwartsLocalPoint(keeper),p=hero(game,at.x-8,at.y+10);
  assert.equal(nearbyLibraryTarget(game,p)?.kind,'librarian');
  assert.equal(libraryTargetAtWorld(game,p,keeper.x,keeper.y-18)?.kind,'librarian');
  assert.ok(interactHogwartsLife(game,p));
  assert.equal(p.ui.librarySite,'castle');assert.equal(p.ui.node,'greeting');
  assert.equal(libraryDialogueIdentity(game,p).npc.name,'Madam Irma Pince');
  assert.ok(p.inventory.some(i=>i?.type===LIBRARY_CARD));
 }
});
