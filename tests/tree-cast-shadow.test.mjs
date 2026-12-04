import test from 'node:test';
import assert from 'node:assert/strict';
import {drawTreeCaster} from '../src/tree-cast-shadow.mjs';

function cells(prop,dx,dy,game={}){
 const result=new Set();
 const pen={rect(x,y,w){for(let i=x;i<x+w;i+=2)result.add(i+','+y);}};
 assert.ok(drawTreeCaster(pen,prop,game,dx,dy,2));
 return result;
}
const beach={kind:'tree',procedural:true,coastal:true,rootY:0,x:0,y:-36,size:96,seed:19};
test('cypress and palm cast distinct pixel silhouettes and reverse sides with the light',()=>{
 const cypress=cells(beach,1,.5),palm=cells({...beach,kind:'palm'},1,.5);
 const intersection=[...cypress].filter(p=>palm.has(p)).length;
 assert.ok(intersection/new Set([...cypress,...palm]).size<.65);
 for(const p of [beach,{...beach,kind:'palm'}]){
  const center=set=>[...set].reduce((sum,cell)=>sum+Number(cell.split(',')[0]),0)/set.size;
  assert.ok(center(cells(p,1,.5))>20);
  assert.ok(center(cells(p,-1,-.5))< -20);
 }
});
test('seasonal crowns shed their leaf shadow and retain wood; authored or fallen trees delegate',()=>{
 const tree={...beach,coastal:false,treeType:'birch',leafHabit:'deciduous',season:'summer'};
 const full=cells(tree,.8,.4);
 tree.season='winter';
 const bare=cells(tree,.8,.4);
 assert.ok(bare.size>0&&bare.size<full.size*.7);
 for(const edit of [{lightGeometry:{}},{fallen:true},{destroyed:true},{lightBlocker:false}]){
  assert.equal(drawTreeCaster(null,{...tree,...edit},{},1,0,2),false);
 }
});
test('camera crops retain the exact subset of world-anchored shadow spans',()=>{
 const all=cells(beach,1,.5),crop=new Set();
 drawTreeCaster({rect(x,y,w){for(let i=x;i<x+w;i+=2)crop.add(i+','+y);}},beach,{},1,.5,2,{left:48,top:12,right:90,bottom:54});
 assert.deepEqual(crop,new Set([...all].filter(v=>{const [x,y]=v.split(',').map(Number);return x>=48&&x<90&&y>=12&&y<54;})));
})