import test from 'node:test';import assert from 'node:assert/strict';
import {crabForm,crabPalette,crabScale,crabPincerRanges,CRAB_FORMS} from '../src/crab-variants.mjs';
import {actorRenderSize} from '../src/render-settings.mjs';
import {expeditionCreatureRenderSize} from '../src/expedition-render-size.mjs';
import {actorRadius} from '../src/navigation.mjs';
import {meleeBodyRadius} from '../src/melee-geometry.mjs';
import {grassRootBurned} from '../src/tall-grass.mjs';
import {scorchRootContains,drawScorchMark} from '../src/grass-scorch-shape.mjs';
test('stable individual native beach crab forms, average 85 percent and bounded size spread; ambient crab unchanged',()=>{
 const samples=Array.from({length:256},(_,i)=>({kind:'crab',id:i+10,wildSpawnKey:'beach-crab-'+i,wildSpawnBiome:'beach',hp:52}));
 const forms=samples.map(crabForm),scales=forms.map(f=>f.scale);
 assert.deepEqual(new Set(forms.map(f=>f.key)),new Set(CRAB_FORMS.map(f=>f.key)));
 assert.ok(Math.min(...scales)>=.85*.93&&Math.max(...scales)<=.85*1.07);
 assert.ok(Math.max(...scales)-Math.min(...scales)>.105);
 assert.ok(Math.abs(scales.reduce((a,b)=>a+b)/samples.length-.85)<.01);
 for(const a of samples){const s=crabScale(a);assert.equal(crabForm({...a,id:999999,x:4000,y:5000}).key,crabForm(a).key);assert.equal(crabScale({...a,id:99999}),s);
 assert.equal(actorRenderSize(a),47*s);assert.equal(expeditionCreatureRenderSize(a),43*s);assert.equal(actorRadius(a),8*s);assert.equal(meleeBodyRadius(a),14*s);
 assert.equal(crabPincerRanges(a).hit,12+42*s);assert.equal(crabPincerRanges(a).approach,12+40*s);}
 const ambient={kind:'crab',id:2,variant:2};assert.equal(crabScale(ambient),1);const base={body:'#aaa'};assert.equal(crabPalette(ambient,base),base);assert.equal(crabScale({...samples[0],rigOverride:{}}),1);
});
test('same visible shell palette follows a generated actor independent of the pose or session id',()=>{
 const a={kind:'crab',wildSpawnKey:'beach-crab-4'},p={body:'#936d91',outline:'#342b3d'};
 assert.deepEqual(crabPalette({...a,moving:true,id:1},p),crabPalette({...a,animationAction:'pinch',id:99},p));
});
test('irregular scorch footprint is deterministic, organically ragged and never expands beyond the original fire radius',()=>{
 const marks=Array.from({length:20},(_,i)=>({x:100+i*7,y:130,radius:14}));
 const p={grassBurnMarks:marks},clone=JSON.parse(JSON.stringify(p)),top=[],bottom=[];
 for(let x=100;x<=233;x++){
  const rows=[];for(let y=113;y<=147;y++){const burned=grassRootBurned(p,x,y);assert.equal(burned,grassRootBurned(clone,x,y));if(burned){assert.ok(marks.some(m=>Math.hypot(x-m.x,y-m.y)<m.radius));rows.push(y);}}
  assert.ok(grassRootBurned(p,x,130));top.push(rows[0]);bottom.push(rows.at(-1));
 }
 assert.ok(new Set(top).size>=4);assert.ok(new Set(bottom).size>=4);
 const m=marks[0];assert.ok(scorchRootContains(m,m.x,m.y));assert.equal(scorchRootContains(m,m.x+14,m.y),false);
 const pixels=[];drawScorchMark({fillRect(x,y,w,h){pixels.push({x,y,w,h})}},m);
 assert.ok(pixels.length>20);assert.ok(pixels.every(q=>Math.hypot(q.x-m.x,q.y-m.y)<m.radius+1));
});
