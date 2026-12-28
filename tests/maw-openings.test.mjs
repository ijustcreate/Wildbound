import test from 'node:test';
import assert from 'node:assert/strict';
import villa from '../src/published-garden-villa.mjs';
import {wildHomestead,snapshotWildHomestead,restoreWildHomestead} from '../src/wild-homestead-layout.mjs';
import {emitNoise} from '../src/night-cycle.mjs';
import {selectMawOpening,validateMawOpening,breachMawOpening,mawHomeOccupant} from '../src/maw-openings.mjs';
import {sectionBlocked} from '../src/structure-sections.mjs';
import {structureBlocked} from '../src/expansion.mjs';

const center=b=>({x:b.x+b.w/2,y:b.y+b.h/2});
const route=(a,b,max)=>Math.hypot(a.x-b.x,a.y-b.y)<=max?[a,b]:[a];
const near=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function setup(source=villa){
 const design={wildLands:true,activeRoom:null,wildHomesteadSource:structuredClone(source)};
 const h=wildHomestead(design),p={id:0,hp:100,twilightReality:false,wildLandsRoom:null};
 const g={phase:'play',time:9,trainTest:{design,activeTwilightReality:false,expeditionRoomActors:{}},house:h,players:[p],enemies:[],sounds:[],saved:0,onSound(name){this.sounds.push(name);},persist(){this.saved++;}};
 const e={id:99,kind:'carnivorous_flower',boardPlantRole:'giant',hp:100,damage:20};return {g,h,p,e};
}
const northWindow=h=>h.walls.find(b=>b.id?.includes('window:944:480'));
const southWindow=h=>h.walls.find(b=>b.id?.includes('window:592:1104'));
const northDoor=h=>h.doors.find(b=>b.id?.includes('door:768:480'));
const place=(p,e,b)=>{const c=center(b);Object.assign(e,{x:c.x,y:c.y-90});Object.assign(p,{x:c.x,y:c.y+45});return c;};
const aimAt=(b,sign=-1)=>(a,q,max)=>{
 const c=center(b),n=b.w>=b.h?{x:0,y:1}:{x:1,y:0},d=(n.x?b.w:b.h)/2+14;
 return near(q,{x:c.x+sign*n.x*d,y:c.y+sign*n.y*d})<1?route(a,q,max):[a];
};
test('ordinary exterior window taps are available to small and giant Maw, actual section rupture opens ground aperture and persists',()=>{
 const {g,h,p,e}=setup(),b=southWindow(h);assert.ok(b);
 const c=center(b);Object.assign(e,{x:c.x,y:c.y+90});Object.assign(p,{x:c.x,y:c.y-45});e.boardPlantRole='root';
 assert.equal(sectionBlocked(b,c.x,c.y,9),true);assert.equal(structureBlocked(g,c.x,c.y,9,false,0,0,false),true);
 // Existing old broken flag is still ground-solid until actual sections break.
 b.broken=true;
 const opening=selectMawOpening(g,e,p,e,210,aimAt(b,1));assert.ok(opening);assert.equal(opening.kind,'window');assert.equal(opening.assetId,b.id);assert.equal(validateMawOpening(g,e,opening),b);
 assert.equal(breachMawOpening(g,e,opening),true);assert.equal(b.destroyed,true);
 assert.equal(Object.values(b.sectionDamage).every(cell=>cell.broken),true);assert.equal(sectionBlocked(b,c.x,c.y,9),false);assert.equal(structureBlocked(g,c.x,c.y,9,false,0,0,false),false);
 assert.ok(g.sounds.includes('glassBreak')&&g.saved===1&&h.destructionRevision>0);
 const saved=JSON.parse(JSON.stringify(snapshotWildHomestead(g.trainTest.design))),fresh=setup();
 restoreWildHomestead(fresh.g.trainTest.design,saved);const copied=southWindow(fresh.h);
 assert.equal(copied.destroyed,true);assert.equal(sectionBlocked(copied,c.x,c.y,9),false);
});
test('no locked or portal opening; exterior window only when the player is in the adjoining room',()=>{
 const {g,h,p,e}=setup(),b=northWindow(h);const c=place(p,e,b);e.boardPlantRole='sprout';
 for(const flag of ['locked','lock','lockedBy','questId','progressionLocked','portal','portalId','requiredItem','requiredKey','keyId','transition']){
  b[flag]=true;assert.equal(selectMawOpening(g,e,p,e,210,aimAt(b)),null,flag);delete b[flag];
 }
 b.destructible=false;assert.equal(selectMawOpening(g,e,p,e,210,aimAt(b)),null);delete b.destructible;
 // Bloom inside room cannot breach its exterior window toward player outdoors.
 Object.assign(e,{x:c.x,y:c.y+60});Object.assign(p,{x:c.x,y:c.y-90});assert.equal(selectMawOpening(g,e,p,e,210,aimAt(b,1)),null);
 place(p,e,b);g.trainTest.design.activeRoom='hogwarts-b1';assert.equal(selectMawOpening(g,e,p,e,210,aimAt(b)),null);
});
test('only giant doors, actual recent player noise in same partition and doorway-adjacent room; stale events cannot finish',()=>{
 const {g,h,p,e}=setup(),b=northDoor(h);assert.ok(b);const c=place(p,e,b),get=()=>selectMawOpening(g,e,p,e,235,aimAt(b));
 assert.equal(get(),null);assert.equal(b.open,false);
 // An impersonating NPC noise with a copied id is not player-originated.
 emitNoise(g,{...p},'attack',200);assert.equal(g.noises.at(-1).playerSource,false);assert.equal(get(),null);
 p.twilightReality=true;emitNoise(g,p,'attack',200);assert.equal(g.noises.at(-1).scene,'twilight:surface');p.twilightReality=false;assert.equal(get(),null);
 emitNoise(g,p,'step',25);assert.equal(get(),null,'too quiet/far');
 emitNoise(g,p,'rifle',700);const opening=get();assert.ok(opening);assert.equal(opening.kind,'door');assert.equal(opening.assetId,b.id);assert.equal(opening.goal.x,p.x);assert.equal(opening.goal.y,p.y);
 e.boardPlantRole='root';assert.equal(get(),null);assert.equal(validateMawOpening(g,e,opening),null);e.boardPlantRole='giant';
 g.noises.find(v=>v.kind==='rifle').age=5.6;assert.equal(validateMawOpening(g,e,opening),null);assert.equal(breachMawOpening(g,e,opening),false);assert.equal(b.open,false);
 emitNoise(g,p,'attack',200);const fresh=get();assert.ok(fresh);assert.equal(structureBlocked(g,c.x,c.y,9,false,0,0,false),true);
 // Actual current player movement is not a new audible goal.
 const heard={...fresh.goal};p.x+=8;assert.equal(validateMawOpening(g,e,fresh),b);assert.deepEqual(fresh.goal,heard);
 assert.equal(breachMawOpening(g,e,fresh),true);assert.equal(b.open,true);assert.equal(structureBlocked(g,c.x,c.y,9,false,0,0,false),false);assert.ok(g.sounds.includes('doorOpen'));
});
test('ordinary homestead target exception applies strictly to physical interior floor and active scene',()=>{
 const {g,h,p,e}=setup(),b=northDoor(h);place(p,e,b);assert.equal(mawHomeOccupant(g,p),true);
 p.y=center(b).y-100;assert.equal(mawHomeOccupant(g,p),false);
 place(p,e,b);p.twilightReality=true;assert.equal(mawHomeOccupant(g,p),false);
 p.twilightReality=false;g.trainTest.design.activeRoom='hogwarts-b1';assert.equal(mawHomeOccupant(g,p),false);
});
test('a different room behind an authored interior wall cannot activate the nearby door even in same half-plane',()=>{
 const floor={x:400,y:400,w:360,h:280},source={name:'Aperture Test House',version:1,floors:[floor],paths:[],pools:[],trees:[],furniture:[],vehicles:[],rooms:[{name:'Room A',x:490,y:490},{name:'Room B',x:680,y:490}],walls:[
  {kind:'wall',x:400,y:400,w:60,h:16},{kind:'wall',x:524,y:400,w:236,h:16},
  {kind:'wall',x:580,y:416,w:16,h:264},{kind:'wall',x:400,y:664,w:360,h:16}
 ],doors:[{kind:'door',x:460,y:400,w:64,h:16,open:false}]};
 const {g,h,p,e}=setup(source),b=h.doors[0],c=place(p,e,b),get=()=>selectMawOpening(g,e,p,e,235,aimAt(b));
 Object.assign(p,{x:c.x+150,y:c.y+48});emitNoise(g,p,'rifle',700);assert.equal(get(),null,'noise behind other room wall');
 Object.assign(p,{x:c.x,y:c.y+48});emitNoise(g,p,'rifle',700);assert.ok(get(),'noise directly inside adjacent room');
});
