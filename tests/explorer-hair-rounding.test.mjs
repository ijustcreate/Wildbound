import test from 'node:test';
import assert from 'node:assert/strict';
import {hairDrawing,NATIVE_HAIR_REVISION} from '../src/hero-hair-native.mjs';
import {HAIR_STYLES} from '../src/appearance.mjs';
import {drawTurnaroundSkull} from '../src/explorer-turnaround-art.mjs';
const extent=(polys)=>({x:Math.max(...polys.flat().map(([x])=>x)),y:Math.min(...polys.flat().map(([,y])=>y))});
test('fitted hair has eight finite native views; profile caps curve beyond the ear',()=>{
 assert.ok(NATIVE_HAIR_REVISION>=14);
 for(const style of Object.keys(HAIR_STYLES).filter(x=>x!=='none'))for(let d=0;d<8;d++){
  const g=hairDrawing(style,d,0,'idle',true);assert.ok(g?.crown.length);
  assert.ok([...g.crown,...g.rear,...g.front].flat().every(p=>p.every(Number.isFinite)));
  if(style!=='mohawk'&&d===2){const e=extent(g.crown);assert.ok(e.x>=6.5,style+' rounded back above ear');assert.ok(e.y<=-7.2,style+' high rounded crown');}
  if(['ponytail','braids','twinbraids','sideponytail','orchard_braid','netmaker_plait','pilot_coil'].includes(style))assert.ok(g.rear.length+g.front.length>0,style+' attachment retained');
 }
});
test('haired skull upper dome has extra clearance but lower face remains on same pivot; broad jaw is distinct',()=>{
 for(let d=0;d<8;d++){
  const paint=face=>{const ink=[];drawTurnaroundSkull({fillRect(x,y,w,h){ink.push({x,y,w,h})}},{x:0,y:0},d,'#d9ab76',face);return ink;};
  const plain=paint('classic'),broad=paint('brinebell_broad');
  assert.equal(Math.min(...plain.map(p=>p.y)),-6.5);
  assert.equal(Math.min(...broad.map(p=>p.y)),-6.5);
  assert.ok(Math.max(...broad.filter(p=>p.y>1.5).map(p=>p.w))>=Math.max(...plain.filter(p=>p.y>1.5).map(p=>p.w)));
  assert.notDeepEqual(broad,plain);
 }
});
