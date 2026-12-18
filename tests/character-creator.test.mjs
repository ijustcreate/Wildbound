import test from 'node:test';
import assert from 'node:assert/strict';
import {HAIR_STYLES,FACE_STYLES,DEFAULT_APPEARANCE,drawHair} from '../src/appearance.mjs';
import {creationButtonLabels,drawCreationPreview} from '../src/creation-preview.mjs';
import {drawHumanHead} from '../src/human-head.mjs';
import {drawFaceAccessories} from '../src/face-accessories.mjs';
import {hairDrawing} from '../src/hero-hair-native.mjs';
const raster=()=>{const pixels=new Map();return {pixels,save(){},restore(){},clearRect(){},translate(){},scale(){},fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isFinite));for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels.set(`${xx},${yy}`,this.fillStyle);}};};
test('Creator labels follow the menu controls on Xbox, Switch and PlayStation',()=>{
 assert.equal(creationButtonLabels('xbox').choose,'A');assert.equal(creationButtonLabels('switch').choose,'B');
 assert.equal(creationButtonLabels('switch').back,'A');assert.equal(creationButtonLabels('switch').delete,'Y');
 assert.equal(creationButtonLabels('switch').shift,'X');assert.equal(creationButtonLabels('switch').done,'+');
 assert.equal(creationButtonLabels('playstation').choose,'Cross');
});
test('Legacy hairstyles retain their distinct authored silhouettes and IDs',()=>{
 const legacyHair=['none','crop','bob','long','ponytail','mohawk','curls','sidepart','undercut','pixie','waves','afro','braids','locs','topknot','twinbraids','sideponytail','shag','spikes'];
 assert.ok(legacyHair.every(hair=>HAIR_STYLES[hair]));
 const signatures=legacyHair.map(hair=>{let all='';for(const direction of [0,2,4,6]){const c=raster();drawHair(c,{x:0,y:0},{...DEFAULT_APPEARANCE,hair},direction);all+=JSON.stringify([...c.pixels]);}return all;});
 assert.equal(new Set(signatures).size,legacyHair.length);
});
test('Mohawk crest follows the skull symmetrically through mirrored turns',()=>{
 const crest=d=>hairDrawing('mohawk',d,0,'idle',true).crown;
 for(const d of [1,2,3]){
  const mirrored=crest(d).map(poly=>poly.map(([x,y])=>[-x,y]));
  assert.deepEqual(crest(8-d),mirrored);
 }
});
test('Close-up previews frame the head using integer pixel scaling',()=>{
 const a=drawCreationPreview(raster(),DEFAULT_APPEARANCE,{height:180});
 for(const mode of ['face','hair']){const b=drawCreationPreview(raster(),DEFAULT_APPEARANCE,{height:180,mode});assert.ok(b.scale>a.scale);assert.ok(b.headY>90&&b.headY<126);assert.equal(b.scale,Math.round(b.scale));}
 const hair=drawCreationPreview(raster(),DEFAULT_APPEARANCE,{width:360,height:380,mode:'hair'}),face=drawCreationPreview(raster(),DEFAULT_APPEARANCE,{width:360,height:380,mode:'face'});assert.ok(face.scale>hair.scale,'Face details frame closer than hair in the main creator stage');
});
test('Creator portrait background is clean and stripe-free',()=>{
 const c=raster();drawCreationPreview(c,DEFAULT_APPEARANCE,{width:220,height:180,mode:'face'});
 for(let y=0;y<180;y++)assert.equal(c.pixels.get(`219,${y}`),'#102922');
});
test('Additional face details are distinct without mutating appearance',()=>{
 const points={head:{x:0,y:0},earL:{x:-4,y:0},earR:{x:4,y:0},eyeL:{x:-2,y:-1},eyeR:{x:2,y:-1},nose:{x:0,y:1},mouth:{x:0,y:3}};
 const faces=['classic','freckles','scar','glasses','elf','beard','stubble','goatee','warpaint','rosy_cheeks'];
 assert.ok(faces.every(face=>FACE_STYLES[face]));
 const signatures=faces.map(face=>{const c=raster(),look={...DEFAULT_APPEARANCE,face};const before=JSON.stringify(look);drawHumanHead(c,points,0,look.skin,look,()=>true);drawHumanHead(c,points,0,look.skin,look,()=>true,true);drawFaceAccessories(c,points,0,look);assert.equal(JSON.stringify(look),before);return JSON.stringify([...c.pixels]);});
 assert.equal(new Set(signatures).size,faces.length);
});
