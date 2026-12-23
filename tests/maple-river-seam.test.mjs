import test from 'node:test';
import assert from 'node:assert/strict';
import {X,Y,cottages,lots,courtWater,courtBlocked,makeCourtCars,poles} from '../src/maple-court.mjs';
import {mapleRiverSurface,MAPLE_RIVER_BRIDGE} from '../src/maple-north-river.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';
import {mapleFishHabitat} from '../src/wild-coastal-critters.mjs';
import {migrateParkParcel} from '../src/maple-court-life.mjs';
import {courtMaterial} from '../src/maple-ground.mjs';

test('Park residence and bay have dry, accessible real geometry, west of old house',()=>{
 const b=cottages[1],l=lots[1],rv=makeCourtCars().find(v=>v.id==='court-rv');
 assert.ok(b.left<X(204-15.5));assert.ok(l.left>X(175.3));
 for(let y=l.top+10;y<l.bottom;y+=32)for(let x=l.left+10;x<l.right;x+=32)assert.equal(mapleRiverSurface(x,y),'grass');
 assert.equal(courtBlocked(b.entry.x,b.entry.y+30,8,[rv]),false);
 assert.equal(courtBlocked(l.gate.x,l.gate.y,8,[rv]),false);
 assert.equal(courtMaterial(rv.x,rv.y),'stone');
 for(const [u,v] of poles)assert.equal(courtWater(X(u),Y(v)),'grass');
});
test('Same actual river at Felix’s location, no rectangular wet clipping, bridge and fish share wet footprint',()=>{
 const d={wildLands:true};
 for(const [u,v] of [[180,41],[191,38],[201,36]])assert.equal(mapleRiverSurface(X(u),Y(v)),wildLandsSurfaceAt(d,X(u),Y(v)));
 assert.equal(courtWater(X(180),Y(41)),'water');
 assert.equal(courtWater(MAPLE_RIVER_BRIDGE.x,MAPLE_RIVER_BRIDGE.y),'grass');
 assert.equal(courtMaterial(MAPLE_RIVER_BRIDGE.x,MAPLE_RIVER_BRIDGE.y),'wood');
 assert.ok(mapleFishHabitat(X(180),Y(41)));
 assert.ok(!mapleFishHabitat(MAPLE_RIVER_BRIDGE.x,MAPLE_RIVER_BRIDGE.y));
 assert.equal(mapleRiverSurface(X(180),Y(54)),'grass');
});
test('Old parked RV and house occupants migrate once, driven RV/damage remain as saved',()=>{
 const rv={id:'court-rv',x:X(181),y:Y(37)},p={x:X(204),y:Y(31)},travel={x:X(140),y:Y(30)},rider={vehicleId:rv.id,x:rv.x,y:rv.y},state={courtDamage:{'fence:1:0':{destroyed:true}}},g={players:[p,travel,rider]};
 migrateParkParcel(g,state,[rv]);
 assert.deepEqual([p.x,p.y],[X(196),Y(-17)]);assert.deepEqual([rv.x,rv.y],[X(183.5),Y(9.5)]);
 assert.deepEqual([rider.x,rider.y],[rv.x,rv.y]);assert.deepEqual([travel.x,travel.y],[X(140),Y(30)]);
 assert.ok(state.courtDamage['fence:1:0'].destroyed);
 rv.x+=40;migrateParkParcel(g,state,[rv]);assert.equal(rv.x,X(183.5)+40);
 const moved={id:'court-rv',x:X(202),y:Y(88)};migrateParkParcel({players:[]},{},[moved]);assert.equal(moved.x,X(202));
});
