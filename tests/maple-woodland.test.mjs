import test from 'node:test';
import assert from 'node:assert/strict';
import {X,Y,courtBlocked,creekDistance,creekSurface,unit,trees} from '../src/maple-court.mjs';
import {bells,woodland} from '../src/maple-woodland.mjs';
import {fishAt,MAPLE_FISH_COUNT} from '../src/maple-wildlife.mjs';
import {islandTarget,useIsland} from '../src/maple-bellwood.mjs';

test('Fish stay in the deep channel and travel beneath the bridge',()=>{
 let crossings=0;
 for(let i=0;i<150;i++)for(let t=0;t<360;t+=2){
  const {x,y,direction}=fishAt(i,t);
  assert.ok(creekDistance(x,y)<5*unit-17);
  assert.ok(direction>=0&&direction<8);
  if(Math.abs(y-Y(297))<20&&Math.abs(x-X(156))<50)crossings++;
 }
 assert.ok(crossings>0);
});
test('Every fish starts and swims entirely inside real water, without clipping or end teleports',()=>{
 for(let i=0;i<MAPLE_FISH_COUNT;i++){
  let previous=fishAt(i,0);
  for(let t=0;t<=900;t+=.25){
   const p=fishAt(i,t);
   for(const dx of [-16,0,19])for(const dy of [-16,0,21]){
    assert.notEqual(creekSurface(p.x+dx,p.y+dy),'grass',`fish ${i} at ${t}`);
    assert.ok(p.x+dx<X(320)&&p.y+dy<Y(400),'inside rendered creek extent');
   }
   assert.ok(Math.hypot(p.x-previous.x,p.y-previous.y)<32,'continuous swimming through bends and endpoints');
   previous=p;
  }
 }
});
test('The bridge leads to all chimes and the cache on foot',()=>{
 const queue=[[156,297]],seen=new Set();
 for(const [a,b] of queue)for(const [u,v] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const x=a+u,y=b+v,key=x+256*y;
  if(x<156||x>242||y<255||y>318||seen.has(key)||courtBlocked(X(x),Y(y),8))continue;
  seen.add(key);queue.push([x,y]);
 }
 for(const [u,v,name] of bells){
  assert.ok(seen.has(u+256*(v+2)),name);
  assert.ok(courtBlocked(X(u),Y(v),8),name);
 }
 for(const site of woodland)assert.ok(trees.includes(site));
});
test('Chime order is free and the party earns only one cache reward across a restore',()=>{
 const state={},g={trainTest:{finalGame:state},time:10,message(){}},p={coins:0};
 function ring(i){
  const [u,v]=bells[i];
  Object.assign(p,{x:X(u),y:Y(v)+26});
  const target=islandTarget(g,p);
  assert.equal(target.island,i);
  useIsland(g,p,i);
 }
 ring(2);ring(2);ring(0);ring(3);
 assert.equal(p.coins,0);
 ring(1);ring(3);assert.equal(p.coins,5);
 g.trainTest.finalGame=JSON.parse(JSON.stringify(state));
 ring(3);assert.equal(p.coins,5);
});
