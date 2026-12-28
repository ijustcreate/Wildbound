import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {treeFractureProfile} from '../src/tree-fall.mjs';
import {cypressVariation} from '../src/coastal-cypress-form.mjs';
import {groundWebMotion} from '../src/spider-web-art.mjs';
test('fracture is a deterministic, non-flat complementary native pixel edge',()=>{
 const p={seed:10,x:100,y:90};
 const a=treeFractureProfile(p,-9,12),b=treeFractureProfile({...p,x:0,y:0},-9,12);
 assert.deepEqual(a,b);assert.ok(new Set(a.map(q=>q[1])).size>=4);
 assert.ok(a.every((q,i)=>i===0||q[0]===a[i-1][0]+1));
});
test('cypress variation stays identical in an origin raster and changes between plants',()=>{
 const p={x:300,y:750,rootY:780};
 assert.deepEqual(cypressVariation(p),cypressVariation({...p,x:0,y:0,rootY:30,seed:p.x+p.y}));
 assert.notDeepEqual(cypressVariation(p),cypressVariation({...p,y:751}));
});
test('ground silk remains fixed at root anchors without mutating radius or clearance',()=>{
 const w={x:145,y:980,radius:114,clearProgress:.4};const before={...w},motions=new Set();
 for(let i=0;i<200;i++){const m=groundWebMotion(w,i/8,{weather:{type:'monsoon',intensity:2}});motions.add(JSON.stringify(m));assert.ok(Math.abs(m.x)<=5&&Math.abs(m.y)<=1&&m.s>=.982&&m.s<=1.018);}
 assert.equal(motions.size,1);assert.deepEqual(groundWebMotion(w,10),{x:0,y:0,s:1});assert.deepEqual(w,before);
});
test('wild nest silk is painted before actual GrassFieldRenderer and not redrawn over it',()=>{
 const src=readFileSync(new URL('../src/train-world-art.mjs',import.meta.url),'utf8');
 const silk=src.indexOf('for(const web of nests)drawGroundWeb(ctx,web,t.time,g);');
 const grass=src.indexOf('t.shaderGrass=renderer.railwayGrass.draw',silk);
 assert.ok(silk>0&&grass>silk);assert.ok(src.includes('if(!nestsPainted)for(const web of nests)'));
});
