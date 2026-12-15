import test from 'node:test';
import assert from 'node:assert/strict';
import {worldGrid,editedCollision,editedSurface} from '../src/live-world-grid.mjs';

test('wall clearance uses the actor radius even next to an open passage',()=>{
  const design={wildLands:true};
  const grid=worldGrid(design,true);
  grid.collision.set('1,-1','block');
  grid.collision.set('0,-1','pass');
  assert.equal(editedCollision(design,10,-8,6),false);
  assert.equal(editedCollision(design,10,-8,7),true);
  assert.equal(editedCollision(design,16,-1),true);
  assert.equal(editedCollision(design,12,4,5),undefined);
  assert.equal(editedCollision(design,12,4,6),true);
  grid.collision.delete('1,-1');
  assert.equal(editedCollision(design,16,-1),undefined);
});

test('outdoor layers stay out of rooms and serialized designs',()=>{
  const design={wildLands:true};
  const grid=worldGrid(design,true);
  grid.surfaces.set('1,-1','water');
  grid.collision.set('2,-1','block');
  assert.equal(editedSurface(design,32,-1),'water');
  assert.equal(editedSurface(design,32,0),undefined);
  assert.equal(editedSurface(structuredClone(design),32,-1),undefined);
  assert.equal(JSON.stringify(design),'{"wildLands":true}');
  design.activeRoom='shadow';
  assert.equal(editedSurface(design,32,-1),undefined);
  assert.equal(editedCollision(design,32,-1),undefined);
  design.activeRoom=null;
  assert.equal(editedCollision(design,32,-1),true);
});
