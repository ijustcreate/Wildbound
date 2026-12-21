import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS} from '../src/items.mjs';
import {carriedLight} from '../src/night-cycle.mjs';
import {drawEnergyGlow,drawEnergyMotionTail} from '../src/energy-blade-art.mjs';
import {ENERGY_TRAIL_LIFE} from '../src/energy-blade.mjs';

test('active lightsabers cast a compact light in every color',()=>{
 for(const [id,item] of Object.entries(ITEMS)){
  if(!item.energyBlade||!item.lightSource)continue;
  const p={equipment:{hand1:id},inventory:[],energyBladeActive:true};
  assert.equal(carriedLight(p).radius,140,id);
  p.energyBladeActive=false;assert.equal(carriedLight(p),null,id);
 }
 assert.equal(carriedLight({equipment:{},inventory:[{type:'torch'}]}).radius,280);
});

test('blade glow has a soft colored falloff and motion tails fade over their lifetime',()=>{
 const strokes=[];
 const c={globalAlpha:1,save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes.push([this.lineWidth,this.globalAlpha,this.strokeStyle]);}};
 drawEnergyGlow(c,{x:0,y:0},{x:40,y:0},'#ff263f');
 assert.equal(strokes.length,4);
 assert.ok(strokes.every(([w,a],i)=>!i||w<strokes[i-1][0]&&a>strokes[i-1][1]));
 strokes.length=0;
 drawEnergyMotionTail(c,{from:{x:0,y:0},to:{x:10,y:0},color:'#090611',life:ENERGY_TRAIL_LIFE/2,duration:ENERGY_TRAIL_LIFE});
 assert.ok(strokes.every(([,a])=>a>0&&a<1));
 assert.equal(strokes[0][2],'#a568ff');
 assert.ok(ENERGY_TRAIL_LIFE>=.5);
});
