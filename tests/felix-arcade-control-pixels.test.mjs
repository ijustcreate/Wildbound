import test from 'node:test';import assert from 'node:assert/strict';
import {paintCabinetStick} from '../src/felix-arcade-cabinet-input.mjs';
test('native 25-frame stick artwork uses bounded exact frame coordinates for all joystick poses without input mutation',()=>{
 const properties=new Map(),el={dataset:{},style:{setProperty(k,v){properties.set(k,v)}}};let count=0;
 for(let y=-2;y<=2;y++)for(let x=-2;x<=2;x++){let vec={x:x/2,y:y/2};paintCabinetStick(el,vec);assert.equal(el.dataset.stickPose,(x+2)+','+(y+2));assert.equal(properties.get('--stick-px'),x+2);assert.equal(properties.get('--stick-py'),y+2);assert.deepEqual(vec,{x:x/2,y:y/2});count++}
 assert.equal(count,25);paintCabinetStick(el,{x:-100,y:100});assert.equal(el.dataset.stickPose,'0,4');paintCabinetStick(el,{x:0,y:0});assert.equal(el.dataset.stickPose,'2,2');
});
