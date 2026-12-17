import test from 'node:test';
import assert from 'node:assert/strict';
import {indexPatches,backLayer} from '../src/rendering/grass/batches.mjs';

test('chunk membership equals original filter for seams, negative positions, edits and reordered patches',()=>{
  const patches=Array.from({length:512},(_,i)=>({x:i*197%2101-1050,y:i*991%2003-1001}));
  for(const x of [-308,-52,0,308,308.01])for(const rootY of [-32,0,288,287.99])patches.push({x,y:99,rootY});
  const first=indexPatches(patches);
  assert.equal(indexPatches([...patches],first),first);
  patches[0].cut=true;
  assert.equal(indexPatches(patches,first),first);
  patches[0].rootY=200;
  const second=indexPatches(patches,first);
  assert.notEqual(first,second);
  patches.reverse();
  const last=indexPatches(patches,second);
  assert.notEqual(last,second);
  for(let x=-6;x<=6;x++)for(let y=-6;y<=6;y++){
    const expected=patches.filter(p=>Math.abs(p.x-x*256-128)<180&&Math.abs((p.rootY??p.y)-y*256-128)<160);
    assert.deepEqual(last.cells.get(x+','+y)||[],expected);
  }
});

test('stable batches copy once, in painter order, and invalidate on replacement or excess bytes',()=>{
  const copies=[];
  const gl={bindBuffer(){},bufferData(){},copyBufferSubData(a,b,src,dst,len){copies.push([dst,len]);}};
  const batches=[{bytes:64},{bytes:0},{bytes:128}];
  const first=backLayer(gl,1,batches);
  assert.equal(first.merged,undefined);
  const next=backLayer(gl,1,[...batches],first);
  assert.deepEqual(next.merged,[{buffer:1,count:6}]);
  assert.equal(backLayer(gl,1,batches,next),next);
  assert.deepEqual(copies,[[0,64],[64,128]]);
  assert.equal(backLayer(gl,1,[{bytes:64},...batches.slice(1)],next).merged,undefined);
  assert.equal(backLayer(gl,1,[{bytes:4194304},{bytes:32}],next),null);
});
