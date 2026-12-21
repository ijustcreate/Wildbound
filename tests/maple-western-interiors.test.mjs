import test from 'node:test';
import assert from 'node:assert/strict';
import {businesses} from '../src/maple-court.mjs';
import {westernDetails} from '../src/maple-interior-details.mjs';
test('each Western shop has 23 unique named, mounted details',()=>{
 assert.equal(businesses.length,8);
 for(const b of businesses){
  const details=b.furniture.flatMap(f=>f.westernDetails||[]);
  assert.equal(details.length,23);
  assert.equal(new Set(details.map(d=>d.name)).size,23);
  assert.equal(westernDetails[b.index].length,23);
  for(const f of b.furniture)if(f.westernDetails){
   assert.ok(Math.round(f.w*.76)>=12*f.westernDetails.length);
   assert.ok(f.x>=b.left&&f.x+f.w<=b.right);
  }
 }
});
