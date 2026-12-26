import test from 'node:test';
import assert from 'node:assert/strict';
import {rallyShowroomPlane,rallyShowroomScale} from '../src/felix-arcade-rally-preview.mjs';
import {RALLY_CARS} from '../src/felix-arcade-rally-car-art.mjs';
test('showroom uses stable ground projection, bounded gentle normalization, and preserves length ordering',()=>{
 const baseline=rallyShowroomPlane('court-car-0',0);
 for(const car of RALLY_CARS){
  const scale=rallyShowroomScale(car.id);assert(scale>0&&scale<=1.25);assert.deepEqual(rallyShowroomPlane(car.id,0),baseline);
  for(let i=0;i<64;i++)assert.deepEqual(rallyShowroomPlane(car.id,i*Math.PI/32),baseline);
 }
 const apparentLength=id=>RALLY_CARS.find(c=>c.id===id).native.h*rallyShowroomScale(id);
 assert(apparentLength('hover-car')<apparentLength('mystery-machine'));assert(apparentLength('mystery-machine')<apparentLength('court-car-0'));assert(apparentLength('court-car-0')<apparentLength('pickup'));assert(apparentLength('pickup')<apparentLength('rv'));
 assert.equal(baseline.ratio,.72);assert.equal(rallyShowroomPlane('unknown',0),null);assert.equal(rallyShowroomScale('unknown'),0);
});
