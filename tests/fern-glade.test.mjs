import test from 'node:test';
import assert from 'node:assert/strict';
import {FERN_GLADE,SUNSTONE,sunstoneBlocked,fernGladeClearsScenery} from '../src/fern-glade.mjs';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {buildTrainRoute} from '../src/train-track.mjs';
import {nativeWildProps,updateNativePropPlacement} from '../src/wild-native-biomes.mjs';
import {trainWorldBlocked} from '../src/train-test.mjs';
import {nearbyWildSite} from '../src/wild-lands-content.mjs';

test('Fern Glade keeps the western canopy and a dry passage from travel landing to road',()=>{
 const design=wildLandsDesign(),t={design,route:buildTrainRoute(design),streamDisabled:true,prepareWorkerRegions:true};
 const g={trainTest:t},{x,y}=FERN_GLADE;
 const bounds={left:x-250,right:x+180,top:y-160,bottom:y+150};
 const props=nativeWildProps(t,bounds);
 assert.ok(props.some(o=>o.kind==='tree'&&o.x<x-120&&o.x>x-190&&Math.abs(o.rootY-y)<80));
 assert.ok(!props.some(fernGladeClearsScenery));
 for(let dy=-120;dy<=120;dy+=5)for(const dx of [-16,0,16]){
  assert.equal(trainWorldBlocked(g,x+dx,y+dy,9),false,`blocked at ${dx},${dy}`);
 }
 assert.equal(nearbyWildSite(g,{x,y:y+24}),FERN_GLADE);
 assert.equal(nearbyWildSite(g,SUNSTONE),null);
 assert.equal(nearbyWildSite(g,{x,y:y-120}),null);
 assert.equal(trainWorldBlocked(g,SUNSTONE.x,SUNSTONE.y,8),true);
 assert.equal(trainWorldBlocked(g,SUNSTONE.x,SUNSTONE.y-18,8),false);
 assert.equal(sunstoneBlocked(SUNSTONE.x+1,SUNSTONE.y,8,SUNSTONE),false);
 // Live Edit can still relocate a tree whose original position is cleared.
 const tree=[...t.wildNativeWorlds.values()].flatMap(r=>r.accepted??[])
  .find(o=>o.kind==='tree'&&t.nativeClearingProps.has(o)&&fernGladeClearsScenery(o));
 assert.ok(tree);
 updateNativePropPlacement(t,tree,{x:x-110,y:tree.y});
 assert.ok(nativeWildProps(t,bounds).includes(tree));
});
