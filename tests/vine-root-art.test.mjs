import test from 'node:test';
import assert from 'node:assert/strict';
import {drawVineJaws,drawVineRoot} from '../src/vine-pixel-art.mjs';
import {creatureMotions} from '../src/creature-motion.mjs';
import {poseAt,projectPoint} from '../src/player-motion.mjs';
function recording(){const pixels=new Map();return {pixels,fillStyle:'',fillRect(x,y,w,h){for(let row=y;row<y+h;row++)for(let col=x;col<x+w;col++)pixels.set(col+':'+row,this.fillStyle);}};}
const greens=new Set(['#263527','#52774a','#90a652']);
test('all eight snapping vine heads preserve red and cream jaws with no green patch in idle and bite',()=>{
 const model=creatureMotions.vine;
 for(const action of ['idle','bite'])for(let d=0;d<8;d++){
  const clip=model.clips[action]?action:Object.keys(model.clips)[0];
  const pose=poseAt(model,clip,clip==='bite'?Math.floor(model.clips[clip].length/2):0);
  const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
  const c=recording();drawVineJaws(c,p,d,model.shape,model.palette.face);
  const colors=[...c.pixels.values()];
  assert.ok(colors.includes('#a94d58')&&colors.includes('#472532'));
  assert.ok(colors.every(color=>!greens.has(color)),action+' '+d);
  if(d<3||d>5)assert.ok(colors.some(color=>['#ffe3a6','#f2d496'].includes(color)),action+' '+d);
 }
});
test('base rosette uses the native stem palette on both sides of the grounded unchanged anchor',()=>{
 const c=recording();drawVineRoot(c,{x:0,y:0});
 const leaves=[...c.pixels].filter(([,color])=>greens.has(color)).map(([xy])=>xy.split(':').map(Number));
 assert.ok(leaves.length>50);
 assert.ok(leaves.some(([x])=>x< -10));assert.ok(leaves.some(([x])=>x>10));
 assert.ok(leaves.every(([x,y])=>Math.abs(x)<=18&&y>=-12&&y<=9));
});
