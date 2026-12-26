import test from 'node:test';
import assert from 'node:assert/strict';
import {forestRockGroundStyle} from '../src/forest-grounding-art.mjs';
import {propLightGeometry} from '../src/world-lighting.mjs';
test('forest rock ground detail is seeded, distinct, and invariant under local raster translation',()=>{
 const styles=new Set(Array.from({length:50},(_,i)=>forestRockGroundStyle({id:'rock-'+i,size:40}).style));
 assert.equal(styles.size,3);
 assert.deepEqual(forestRockGroundStyle({id:'a',size:45,x:1,y:2}),forestRockGroundStyle({id:'a',size:45,x:1000,y:1000}));
});
test('cactus shadow has narrow branching volumes rather than a rock blob',()=>{
 const p={id:'c',kind:'cactus',size:64,x:100,y:100,rootY:112};
 const g=propLightGeometry(p);assert.equal(g.volumes.length,5);
 assert.equal(g.volumes[0].minZ,0);assert.ok(g.volumes[0].maxZ>=46&&g.volumes[0].rx<8);
 assert.ok(g.volumes[1].x<100&&g.volumes[3].x>100);
 assert.ok(g.volumes.slice(1).every(v=>v.minZ>0));
});