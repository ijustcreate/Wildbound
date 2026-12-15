import test from 'node:test';
import assert from 'node:assert/strict';
import {stairs,vaultBlocked,cemeteryDoors,inscription} from '../src/cemetery-vaults.mjs';
import {collapseWalk,wildCemeteryPathDistance} from '../src/wild-cemetery-site.mjs';

test('Five accessible vaults form exactly one trio and two isolated chambers',()=>{
 const key=({x,y})=>x+','+y;
 for(const [i,s] of stairs.entries()){
  assert.equal(vaultBlocked(s.x,s.y),false);
  const seen=new Set([key(s)]),queue=[s];
  for(const {x,y} of queue)for(const [dx,dy] of [[24,0],[0,24],[-24,0],[0,-24]]){
   const n={x:x+dx,y:y+dy};
   if(!seen.has(key(n))&&!vaultBlocked(n.x,n.y,9)){queue.push(n);seen.add(key(n));}
  }
  assert.deepEqual(stairs.filter(p=>seen.has(key(p))),i<3?stairs.slice(0,3):[s]);
  const door=cemeteryDoors[i];
  assert.ok(wildCemeteryPathDistance(door.x,door.y+28)<5);
 }
});
test('Collapsed walks keep their pinned junctions and compatible offsets',()=>{
 for(let seed=0;seed<40;seed++){
  const a={x:0,y:0},b={x:640,y:0},walk=collapseWalk(a,b,seed);
  assert.deepEqual(walk[0],a);assert.deepEqual(walk.at(-1),b);
  assert.deepEqual(walk,collapseWalk(a,b,seed));
  assert.ok(walk.slice(1).every((p,i)=>Math.abs(p.y-walk[i].y)<=8));
 }
});
test('Headstones use the same name after serialization',()=>{
 const id='cemetery-cache:gravestone:2';
 assert.equal(inscription(id),'Celia Vale');
 assert.notEqual(inscription(id),inscription('cemetery-cache:gravestone:1'));
});
