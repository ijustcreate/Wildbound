import test from 'node:test';
import assert from 'node:assert/strict';
import {wildLandsDesign} from '../src/wild-lands.mjs';
import {nativeWildTile,nativeWildBlocked} from '../src/wild-native-biomes.mjs';

test('Hollowdeep joins all four regions through walkable galleries',()=>{
 const design=wildLandsDesign();design.activeRoom='caverns';
 const t={design,streamDisabled:true};
 const points=[[7200,4384],[8800,4384],[7200,5312],[8800,5312]];
 const reached=new Set(),queue=[points[0].map(v=>Math.floor(v/32))];
 for(let i=0;i<queue.length;i++){
  const [tx,ty]=queue[i],key=tx+':'+ty;
  if(reached.has(key)||tx*32+16<6530||tx*32+16>9470||ty*32+16<3930||ty*32+16>5870)continue;
  if(nativeWildTile(t,tx*32+16,ty*32+16).endsWith('_void'))continue;
  reached.add(key);
  queue.push([tx+1,ty],[tx-1,ty],[tx,ty+1],[tx,ty-1]);
 }
 for(const [x,y] of points)assert.ok(reached.has(Math.floor(x/32)+':'+Math.floor(y/32)));
 for(let y=4352;y<=4416;y+=16)for(let x=7904;x<=8096;x+=16){
  assert.equal(nativeWildTile(t,x,y),'cave_floor');
  assert.equal(nativeWildBlocked(t,x,y,8),false,`blocked at ${x},${y}`);
 }
});
