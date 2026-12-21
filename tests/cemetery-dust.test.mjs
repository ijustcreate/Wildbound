import test from 'node:test';
import assert from 'node:assert/strict';
import {cemeteryDustCell,deflectCemeteryDust} from '../src/cemetery-night.mjs';

test('cemetery dust has stable patches with gaps and occasional clusters',()=>{
 const counts=[],points=[];
 for(let j=150;j<170;j++)for(let i=90;i<110;i++){
  const cell=cemeteryDustCell(i,j);
  assert.deepEqual(cell,cemeteryDustCell(i,j),'world placement is repeatable');
  counts.push(cell.length);points.push(...cell);
 }
 assert.ok(counts.includes(0)&&counts.includes(2));
 assert.ok(points.length>250&&points.length<550,'keeps the overall density restrained');
});

test('nearby wisps part dust smoothly and leave distant dust unchanged',()=>{
 const light={x:0,y:100,dustY:0,velocityX:0,velocityY:0};
 const near=deflectCemeteryDust(20,0,[light]),far=deflectCemeteryDust(80,0,[light]);
 assert.ok(near.x>20&&near.x<47);assert.equal(near.y,0);
 assert.deepEqual(far,{x:80,y:0});
 const edge=deflectCemeteryDust(71,0,[light]);
 assert.ok(edge.x-71<.1,'movement fades at the edge');
 const moving=deflectCemeteryDust(20,0,[{...light,velocityX:30}]);
 assert.ok(moving.y>0,'passing lights add a gentle sideways drift');
});
