import test from 'node:test';import assert from 'node:assert/strict';
import {expeditionActorsFor} from '../src/expedition-player-layers.mjs';
import {Game} from '../src/core.mjs';import {enterWildLands} from '../src/wild-lands.mjs';
import {nativeWildProps} from '../src/wild-native-biomes.mjs';import {nearestTrainTrack} from '../src/train-track.mjs';
import {wildLandsSurfaceAt} from '../src/wild-lands-world.mjs';import {wildLandsPathAt} from '../src/wild-lands-geography.mjs';import {stationVegetationBlocked} from '../src/wild-station-grounds.mjs';
import {NORTHWIND_CAMPS,moveNorthwindRailCamp,campsiteSubjects} from '../src/wild-campsite.mjs';
test('only exact default Northwind native camps move and retain identity, fire and root offset',()=>{
 for(const c of NORTHWIND_CAMPS){const p={kind:'wild_campsite',id:'wildbound:little-camp',x:c.x-c.cx*1600,y:c.y-c.cy*1600,rootY:c.y-c.cy*1600+17.86,size:94,fireUntil:125};const other={...p,x:p.x+1};const context={surface:true,biome:'forest',env:'forest',cx:c.cx,cy:c.cy};assert.equal(moveNorthwindRailCamp([other],context),false);assert.equal(moveNorthwindRailCamp([p],context),true);assert.equal(p.id,'wildbound:little-camp');assert.equal(p.fireUntil,125);assert.ok(Math.abs(p.rootY-p.y-17.86)<1e-6);assert.equal(campsiteSubjects(p).length,6);assert.equal(moveNorthwindRailCamp([p],context),false);}
});
test('actual three relocated camps leave all tents and logs at least 90 px from rails, dry and off trails',()=>{
 const g=new Game(()=>.5),p=g.addPlayer('keyboard');g.start();g.persist=()=>{};assert.ok(enterWildLands(g).ok);const t=g.trainTest;t.streamDisabled=true;const routes=[t.route,...(t.otherRoutes||[])];const all=nativeWildProps(t,{left:11500,right:16000,top:-7100,bottom:-3200}).filter(o=>o.kind==='wild_campsite');const result=[];
 for(const c of NORTHWIND_CAMPS){const id='wild-native:surface:forest:forest:'+c.cx+':'+c.cy+':wildbound:little-camp',found=all.filter(p=>p.id===id);assert.equal(found.length,1);const o=found[0];assert.deepEqual([Math.round(o.x),Math.round(o.y)],c.at);let min=Infinity;
 for(let dx=-100;dx<=100;dx+=20)for(let dy=-110;dy<=60;dy+=17){const x=o.x+dx,y=o.y+dy;min=Math.min(min,...routes.map(r=>nearestTrainTrack(r,x,y).distance));assert.equal(wildLandsSurfaceAt(t.design,x,y),'grass');assert.ok(!wildLandsPathAt(x,y));assert.ok(!stationVegetationBlocked(t.design,x,y,12));}
 assert.ok(min>90,id+' '+min);result.push({id,min:Math.round(min)});
 }
 console.log(JSON.stringify(result));
});
