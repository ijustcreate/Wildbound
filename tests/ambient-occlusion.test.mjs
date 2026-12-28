import test from 'node:test';
import assert from 'node:assert/strict';
import {aoKernelGeometry,aoKernelAlpha,aoMaterial,aoFootprint,AO_DEFAULTS,readAmbientOcclusion,setAmbientOcclusionSettings,ambientOcclusionStrength,paintSceneryAO,paintAORoomRim,paintActorAO,paintAOWalls} from '../src/ambient-occlusion.mjs';
import fs from 'node:fs';
const storage=()=>{let value;return {getItem:()=>value,setItem:(k,v)=>{value=v;}};};
test('ambient setting defaults, clamps, persists independently and survives invalid storage',()=>{
 const s=storage();assert.deepEqual(readAmbientOcclusion(s),AO_DEFAULTS);
 assert.deepEqual(readAmbientOcclusion({getItem:()=>'{broken'}),AO_DEFAULTS);
 setAmbientOcclusionSettings({enabled:false,strength:2},s);assert.equal(ambientOcclusionStrength(),0);assert.deepEqual(readAmbientOcclusion(s),{enabled:false,strength:1});
 setAmbientOcclusionSettings({enabled:true,strength:.35},s);assert.equal(ambientOcclusionStrength(),.35);assert.deepEqual(readAmbientOcclusion(s),{enabled:true,strength:.35});
 setAmbientOcclusionSettings(AO_DEFAULTS,s);
});
test('footprints follow physical bases, skip destroyed and decorative props, retain material and scale',()=>{
 const tree=aoFootprint({kind:'tree',x:10,y:20,size:80},{x:10,y:46},'snow');
 assert.equal(tree.y,47);assert.equal(tree.material,'snow');assert.ok(tree.ry<tree.rx&&tree.rx<80);
 assert.equal(aoFootprint({kind:'tall_grass',size:80},{x:10,y:46}),null);
 assert.equal(aoFootprint({kind:'tree',falling:true},{x:10,y:46}),null);
 assert.equal(aoFootprint({kind:'rock',depleted:true},{x:10,y:46}),null);
 assert.equal(aoFootprint({kind:'barrel',w:20,h:28},{x:10,y:20}).box,true);
 assert.equal(aoMaterial('snow_tree'),'snow');assert.equal(aoMaterial('shallow'),'water');assert.equal(aoMaterial('temple'),'stone');assert.equal(aoMaterial('twilight'),'void');
});
test('off and zero intensity exit without changing the canvas or evaluating scenery',()=>{
 const trap=new Proxy({},{get(){throw Error('disabled AO touched context');}});const readProps=new Proxy([],{get(){throw Error('disabled AO touched props');}});
 for(const value of [{enabled:false,strength:1},{enabled:true,strength:0}]){
  setAmbientOcclusionSettings(value,storage());paintSceneryAO(trap,{},readProps,{bounds:{left:0,right:32,top:0,bottom:32}});paintActorAO(trap,{x:10,y:10},43);paintAORoomRim(trap,{left:0,right:32,top:0,bottom:32});paintAOWalls(trap,[],[]);
 }
 setAmbientOcclusionSettings(AO_DEFAULTS,storage());
});
test('airborne, spectral, swimming, and carried actors do not get grounded AO',()=>{
 const trap=new Proxy({},{get(){throw Error('non-ground actor touched context');}});
 for(const actor of [{jumpHeight:20},{spectral:true},{swimming:true},{carriedBy:'a'},{hp:0},{kind:'ghost'},{wingHover:true}])paintActorAO(trap,{x:10,y:10,...actor},43);
});
test('native graphics menu includes both accessible controls wired to persisted strength',()=>{
 const html=fs.readFileSync(new URL('../index.html',import.meta.url),'utf8'),app=fs.readFileSync(new URL('../app.mjs',import.meta.url),'utf8');assert.match(html,/id="ambient-occlusion-toggle" type="checkbox"/);assert.match(html,/id="ambient-occlusion-strength" type="range"/);assert.match(app,/setAmbientOcclusionSettings\(\{enabled:e.target.checked\}\)/);assert.match(app,/setAmbientOcclusionSettings\(\{strength:Number\(e.target.value\)\}\)/);
});

test('occluder height extends the field, and ambient obstruction falls away from solid edges',()=>{
 const short=aoKernelGeometry(20,12,true,12),tall=aoKernelGeometry(20,12,true,80);
 assert.ok(tall.reach>short.reach&&tall.x>short.x);
 const edge=aoKernelAlpha(tall.coreX,0,tall),near=aoKernelAlpha(tall.coreX+4,0,tall),far=aoKernelAlpha(tall.coreX+tall.reach*.7,0,tall);
 assert.ok(edge>.6&&edge>near&&near>far&&far>0);
 assert.equal(aoKernelAlpha(tall.x+2,0,tall),0);
 assert.equal(aoKernelAlpha(-tall.coreX-4,0,tall),near);
 assert.ok(aoKernelAlpha(tall.coreX+short.reach,0,tall)>aoKernelAlpha(short.x,0,short));
});
