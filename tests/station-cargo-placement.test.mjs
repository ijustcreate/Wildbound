import test from 'node:test';
import assert from 'node:assert/strict';
import {expeditionActorsFor} from '../src/expedition-player-layers.mjs';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {railwayStations,stationCargoClear,stationBlocked,stationHouse,stationTicketBooths} from '../src/railway-station.mjs';
import {stationAssetHouse,stationEntrances} from '../src/station-building.mjs';
test('every generated station keeps cargo beside wall/platform edge, with paired bunting supports',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.openingBoard=false;g.persist=()=>{};assert.ok(enterWildLands(g).ok);
 const d=g.trainTest.design,worlds=railwayStations(d),report=[];
 for(const world of worlds){const s=world.station,house=stationAssetHouse(world,stationHouse(world)),cargo=s.props.filter(o=>o.seatedCargo),bunting=s.props.filter(o=>o.kind==='pennants');
 for(const o of cargo){assert.ok(stationCargoClear(world,o,o.kind),s.name+' '+o.kind);assert.ok(house.furniture.some(f=>f.stationDecor===o));assert.ok(stationBlocked(world,o.x,o.y-5,3),s.name+' physical cargo');}
 for(const o of bunting)assert.equal(o.stationAnchor,'facade-posts');
 for(const e of s.platformOnly?[]:stationEntrances(s)){assert.equal(stationBlocked(world,e.x+e.nx*24,e.y+e.ny*24,8),false,s.name+' front door approach');}
 if(!s.platformOnly)assert.ok(cargo.length>=2,s.name+' cargo '+cargo.length);
 report.push({station:s.name,cargo:cargo.length,wall:cargo.filter(o=>o.cargoAnchor==='wall').length,bunting:bunting.length});
 }
 console.log(JSON.stringify(report));assert.ok(worlds.length>=8);
});
