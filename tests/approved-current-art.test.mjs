import test from 'node:test';
import assert from 'node:assert/strict';
import {hairDrawing,hairWind} from '../src/hero-hair-native.mjs';
import {HAIR_STYLES} from '../src/appearance.mjs';
import {defaultNativePlayerMotion,drawPlayer,directionVector} from '../src/player-motion.mjs';
import {renderLayers} from '../src/render-order.mjs';
test('Approved artwork retains the current native rig and puts skull beneath hair with old saved layer orders',()=>{
 const model=defaultNativePlayerMotion(),before=JSON.stringify(model);
 const c=new Proxy({fillRect(){}},{get:(o,k)=>o[k]??(()=>{})});
 for(let d=0;d<8;d++){
  model.renderOrder={[d]:['Head and headwear','Body and pelvis','Head shape']};
  const source=JSON.stringify(model),[faceX,faceY]=directionVector(d);
  drawPlayer(c,{appearance:{skin:'#d9ab76',shirt:'#39745b',pants:'#665b87',hair:'long',hairColor:'#593923'},equipment:{},faceX,faceY,animationAction:'idle'},0,model);
  assert.equal(JSON.stringify(model),source);
  const order=renderLayers(model,d);assert.ok(order.indexOf('Head shape')<order.indexOf('Head and headwear'));
 }
 assert.equal(model.nativeHumanoidRevision,1);assert.ok(Object.keys(model.clips).length>=42);assert.ok(before.length>100);
});
test('All approved hairstyle drawings have finite contours in every direction',()=>{
 for(const hair of Object.keys(HAIR_STYLES))for(let d=0;d<8;d++){
  const data=hairDrawing(hair,d);assert.ok(data);
  for(const poly of [...data.crown,...data.front,...data.rear])for(const p of poly)assert.ok(p.every(Number.isFinite));
 }
});

test('compact hairstyles fit the cached hair tile across the sway range',()=>{
 for(const hair of Object.keys(HAIR_STYLES))for(let d=0;d<8;d++){
  for(let frame=0;frame<12;frame++)for(const motion of [null,hairWind(hair,'run',frame/12,1.12)]){
   // drawNativeHair scans +/-11 for ordinary sway and the entire
   // 64-pixel tile at two pixels per unit for trailing strands.
   const halfWidth=motion?16:11;
   const data=hairDrawing(hair,d,frame,'walk',true,motion);
   assert.equal(data.crown.length>0,hair!=='none');
   for(const poly of [...data.crown,...data.rear,...data.front])for(const [x,y] of poly){
    assert.ok(Math.abs(x)<=halfWidth&&y>=-12&&y<=15,hair+' '+d+' '+x+','+y);
   }
  }
 }
});
