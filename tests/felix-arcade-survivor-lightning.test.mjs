import test from 'node:test';import assert from 'node:assert/strict';
import {drawHuntLightning} from '../src/felix-arcade-survivor-lightning.mjs';
test('Lightning paints a single integer-coordinate angular path in four bounded luminous strokes, preserving context',()=>{
 const points=[],strokes=[],c={globalAlpha:.4,lineWidth:3,strokeStyle:'#abc',save(){this.snapshot={globalAlpha:this.globalAlpha,lineWidth:this.lineWidth,strokeStyle:this.strokeStyle}},restore(){Object.assign(this,this.snapshot)},beginPath(){},moveTo(x,y){points.push([x,y])},lineTo(x,y){points.push([x,y])},stroke(){strokes.push([this.globalAlpha,this.lineWidth,this.strokeStyle])}};
 drawHuntLightning(c,3.4,4.2,87.8,53.3,'#fff09a',.4);assert.equal(points.length,5);assert.deepEqual(points[0],[3,4]);assert.deepEqual(points.at(-1),[88,53]);assert(points.flat().every(Number.isInteger));assert.equal(strokes.length,4);assert(strokes.every(s=>s[0]<=.4));assert(strokes.every((s,i)=>i===0||s[1]<strokes[i-1][1]));assert.equal(c.globalAlpha,.4);assert.equal(c.lineWidth,3);assert.equal(c.strokeStyle,'#abc');
});
