import test from 'node:test';
import assert from 'node:assert/strict';
import {drawNativeBeachProp} from '../src/beach-props.mjs';
import {sceneryBatches} from '../src/scenery-batches.mjs';

function skyline(rock){
 const heights=[];
 const pen={save(){},restore(){},translate(){},scale(){},fillRect(){},beginPath(){},clip(){},
  rect(x,y){heights.push(-y);}};
 drawNativeBeachProp(pen,rock);
 return heights;
}

test('coastal fractures persist across stone drops and never grow back',()=>{
 for(const beachCliff of [true,false]){
  const rock={kind:'rock',coastal:true,beachCliff,x:1114,rootY:470,size:144,maxChunks:9};
  let last;
  for(let hit=1;hit<27;hit++){
   const state={...rock,chipped:Math.floor(hit/3),harvest:hit%3*12};
   const heights=skyline(state);
   assert.equal(heights.length,64);
   assert.deepEqual(heights,skyline({...state,x:0,rootY:0,artSourceX:rock.x,artSourceRootY:rock.rootY}));
   if(last)assert.ok(heights.every((v,i)=>v<=last[i]));
   last=heights;
  }
  assert.ok(Math.max(...last)<20);
  assert.deepEqual(skyline({...rock,depleted:true,chipped:9}),[]);
 }
});

test('split view keeps a chipped rock live even at zero partial progress',()=>{
 const objects=[1,2,3].map(x=>({depth:10,tree:{kind:'rock',x,y:10,size:96}}));
 Object.assign(objects[1].tree,{chipped:1,harvest:0});
 const result=sceneryBatches({splitChild:true,camera:{zoom:.5},frameSerial:1},{},{design:{}},objects,()=>assert.fail());
 assert.deepEqual(result,objects);
});

test('last coastal ledges retain an uneven profile before depletion',()=>{
 for(const beachCliff of [true,false]){
  const heights=skyline({kind:'rock',coastal:true,beachCliff,x:1114,rootY:470,size:192,maxChunks:12,chipped:11,harvest:24});
  assert.ok(Math.max(...heights)-Math.min(...heights)>=3);
 }
});

test('Fossil coast cliffs retain distinct silhouettes and cracks in cached draws',()=>{
 const profile=(x,rootY,cached=false)=>{
  const rows=[],cracks=[];
  const c={save(){},restore(){},translate(){},scale(){},fillRect(u,v,w,h){
   if(!rows.length||this.fillStyle===rows[0][0])rows.push([this.fillStyle,u,v,w,h]);
   if(w===1&&h===1)cracks.push([u,v]);
  }};
  drawNativeBeachProp(c,{kind:'rock',coastal:true,beachCliff:true,size:160,x,rootY,
   ...(cached?{x:0,rootY:0,artSourceX:x,artSourceRootY:rootY}:{})});
  return {outline:rows.map(row=>row.slice(1)),cracks};
 };
 const left=profile(14120,-7636),right=profile(14260,-7618);
 assert.notDeepEqual(left.outline,right.outline);
 assert.notDeepEqual(left.cracks,right.cracks);
 assert.deepEqual(left,profile(14120,-7636,true));
 assert.deepEqual(right,profile(14260,-7618,true));
});
