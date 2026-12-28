import test from 'node:test';
import assert from 'node:assert/strict';
import {treeWebBranchMotion,treeWebTether,drawTreeWeb} from '../src/spider-tree-web-art.mjs';
import {forestSettings} from '../src/forest-settings.mjs';
import {leafClusterMotion,vegetationWindStrength} from '../src/vegetation-motion.mjs';
import {webSilkColor} from '../src/spider-silk-palette.mjs';
const tree={kind:'tree',size:128,x:410,y:300,webbed:true,artSourceX:500,artSourceY:700};
const storm={weather:{type:'monsoon',intensity:2},trainTest:{activeTwilightReality:true}};
test('ordinary silk is unchanged, Twilight ramps blue without altering base alpha',()=>{
 for(const color of ['#dcdae19b','#d0cbd95b','#f0edf0bc']){
  assert.equal(webSilkColor(color,false),color);
  const tint=webSilkColor(color,true);
  assert.equal(tint.slice(7),color.slice(7));
  assert.ok(parseInt(tint.slice(5,7),16)-parseInt(tint.slice(1,3),16)>35);
 }
});
test('upper web anchors inherit the actual native leaf-cluster pose; root ends stay pixel-identical',()=>{
 const old={...forestSettings};
 try{
  Object.assign(forestSettings,{wind:1.7,canopySway:.6});
  for(let strand=0;strand<3;strand++){
   const origin=treeWebTether(tree,strand,0,storm),upper=new Set();
   for(let i=0;i<160;i++){
    const t=i/8,anchors=treeWebTether(tree,strand,t,storm),flow=treeWebBranchMotion(tree,t,strand%2+1,storm);
    const native=leafClusterMotion(500,700,t,strand%2+1,vegetationWindStrength(storm)*forestSettings.wind);
    assert.deepEqual(flow,{x:Math.round(native.x*forestSettings.canopySway),y:Math.round(native.y*forestSettings.canopySway)});
    assert.deepEqual(anchors.slice(2),origin.slice(2));
    upper.add(JSON.stringify(anchors[0]));
   }
   assert.ok(upper.size>=4);
  }
  forestSettings.canopySway=0;const still=treeWebBranchMotion(tree,2,1,storm);assert.equal(Math.hypot(still.x,still.y),0);
 }finally{Object.assign(forestSettings,old);}
});
