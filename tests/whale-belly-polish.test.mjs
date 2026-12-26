import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWhale,whaleRoomStep,whalePrompt} from '../src/whale.mjs';
import {WHALE_BARREL,WHALE_DOOR,whaleDeckWalkable,whaleCabinWalkable} from '../src/whale-layout.mjs';
import {snapshotWildLands} from '../src/wild-lands-session.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {whaleDripSamples} from '../src/whale-water-art.mjs';
import {cabinPoint} from '../src/wayfarer-cutaway.mjs';
function setup(){let g=new Game(()=>.5,{deferWorld:true});let p=g.addPlayer('keyboard');g.persist=()=>{};g.onSound=()=>{};enterWhale(g,p,{visit:true});return {g,p};}
const quantity=(p)=>p.inventory.filter(i=>i?.type==='silverfin').reduce((n,i)=>n+i.qty,0);
function walk(g,p,x,y){for(let i=0;i<500&&Math.hypot(x-p.roomX,y-p.roomY)>2;i++){const dx=x-p.roomX,dy=y-p.roomY,n=Math.hypot(dx,dy);whaleRoomStep(g,p,{x:dx/n,y:dy/n},{},.02);}assert.ok(Math.hypot(x-p.roomX,y-p.roomY)<4,`Blocked from ${p.roomX},${p.roomY} to ${x},${y}`);}
test('actual cabin bounds forbid top wall, cabin floor larger visually, deck route and door remain usable',()=>{
 const {g,p}=setup();assert.ok(cabinPoint(540,290).x-cabinPoint(365,290).x>230);assert.ok(whaleCabinWalkable(p.roomX,p.roomY));
 p.roomX=455;p.roomY=282;whaleRoomStep(g,p,{interact:true},{},.016);assert.equal(p.whaleCabin,false);
 for(let i=0;i<80;i++)whaleRoomStep(g,p,{y:-1},{},.016);
 assert.ok(p.roomY>309);assert.ok(whaleDeckWalkable(p.roomX,p.roomY));
 walk(g,p,WHALE_DOOR.x,WHALE_DOOR.y);whaleRoomStep(g,p,{interact:true},{},.016);assert.equal(p.whaleCabin,true);
 p.roomX=460;p.roomY=282;for(let i=0;i<150;i++)whaleRoomStep(g,p,{y:-1},{},.016);assert.ok(p.roomY>=220);assert.ok(whaleCabinWalkable(p.roomX,p.roomY));
});
test('search reachable barrel, three silverfin once shared by save and full pack never consumes stock',()=>{
 const {g,p}=setup();p.whaleCabin=false;p.roomX=590;p.roomY=316;
 walk(g,p,510,329);walk(g,p,451,314);walk(g,p,WHALE_BARREL.x,WHALE_BARREL.y+18);assert.equal(whalePrompt(p),'SEARCH BARREL');
 const previous=quantity(p);whaleRoomStep(g,p,{interact:true},{},.02);assert.equal(quantity(p),previous+3);assert.equal(g.whaleBarrelSearched,true);
 whaleRoomStep(g,p,{interact:true},{},.02);assert.equal(quantity(p),previous+3);
 const saved=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(saved.whaleBarrelSearched,true);
 const q=setup();q.p.whaleCabin=false;q.p.roomX=WHALE_BARREL.x;q.p.roomY=WHALE_BARREL.y+18;q.p.inventory=Array.from({length:32},()=>({type:'silver_sword',qty:1}));whaleRoomStep(q.g,q.p,{interact:true},{},.02);assert.equal(q.g.whaleBarrelSearched,undefined);
});
test('Wilds voyage barrel receipt survives native expedition save; ceiling drips are bounded and deterministic',()=>{
 const g=new Game(()=>.5,{deferWorld:true});g.addPlayer('keyboard');g.persist=()=>{};enterWildLands(g,{persistent:true});
 g.trainTest.whaleBarrelSearched=true;assert.equal(snapshotWildLands(g.trainTest).progress?.whaleBarrelSearched??snapshotWildLands(g.trainTest).whaleBarrelSearched,true);
 const drips=whaleDripSamples(12);assert.ok(drips.length>=5&&drips.length<=9);assert.deepEqual(drips,whaleDripSamples(12));assert.ok(drips.every(p=>p.phase>=0&&p.phase<1&&p.y>p.top));
});
