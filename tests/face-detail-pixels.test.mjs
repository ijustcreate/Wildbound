import '../src/core.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {FACE_STYLES} from '../src/appearance.mjs';
import {facialHairStyle,FACIAL_HAIR_STYLES,hairPalette} from '../src/hair-design.mjs';
import {drawFaceAccessories} from '../src/face-accessories.mjs';
import {paintExplorerMarks,paintExplorerStubble} from '../src/explorer-face-detail-art.mjs';
import {paintLongBeard,beardSway} from '../src/long-beard-art.mjs';
const ctx=()=>({fillStyle:'',out:[],fillRect(x,y,w,h){this.out.push([x,y,w,h,this.fillStyle]);}});
const points={head:{x:20,y:20},eyeL:{x:18,y:19},eyeR:{x:22,y:19}};
const fit=(p,d,l,id)=>({x:p[id].x-1.25,y:p[id].y-1,w:2.5,h:2.5});
test('new choices append after all original face IDs; long beard explicit selection',()=>{
 assert.deepEqual(Object.keys(FACE_STYLES).slice(0,14),['classic','old','freckles','scar','glasses','elf','beard','stubble','goatee','warpaint','rosy_cheeks','brinebell_soft','brinebell_broad','brinebell_high']);
 assert.deepEqual(Object.keys(FACE_STYLES).slice(14),['glasses_round','glasses_rect','sunglasses','long_beard']);
 assert.ok(FACIAL_HAIR_STYLES.longbeard);assert.equal(facialHairStyle({face:'long_beard'}),'longbeard');assert.equal(facialHairStyle({facialHair:'longbeard'}),'longbeard');
});
test('round and rectangular open lenses, sunglasses tinted; tiny rear arms only',()=>{
 const styles=['glasses_round','glasses_rect','sunglasses'];
 for(const face of styles)for(let d=0;d<8;d++){
  const c=ctx();assert.equal(drawFaceAccessories(c,points,d,{face},id=>d===2?id==='eyeR':d===6?id==='eyeL':true,fit),true);
  assert.ok(c.out.every(q=>q.slice(0,4).every(v=>Number.isInteger(v*4))&&q[2]>0&&q[3]>0));
  if(d===4)assert.equal(c.out.length,0);else if(d===3||d===5)assert.equal(c.out.length,2);else assert.ok(c.out.length>3);
  if(d===0)assert.equal(c.out.some(r=>r[4]==='#344756'),face==='sunglasses');
 }
 const a=ctx(),b=ctx();drawFaceAccessories(a,points,0,{face:'glasses_round'},()=>true,fit);drawFaceAccessories(b,points,0,{face:'glasses_rect'},()=>true,fit);assert.notDeepEqual(a.out,b.out);
});
test('face markings opaque quarter-cell geometry, front only and scar continuity handed',()=>{
 const tones={base:'#d9ab76',shadow:'#9c725f',light:'#f5cf98',blush:'#b07764'};
 for(const face of ['freckles','scar','warpaint','brinebell_broad'])for(let d=0;d<8;d++){
  const c=ctx();paintExplorerMarks((x,y,w,h,color)=>c.out.push([x,y,w,h,color]),points.head,d,{face},tones,{front:d===0,profile:d===2||d===6,turn:d===0?0:d<4?-1:1});
  assert.ok(c.out.every(q=>q.slice(0,4).every(v=>Number.isInteger(v*4))&&/^#[0-9a-f]{6}$/i.test(q[4])));
  if(d>=3&&d<=5||face==='scar'&&d>=6)assert.equal(c.out.length,0);else assert.ok(c.out.length>0);
 }
});
test('long beard root fixed, run tip sways and rear concealed; idle no random jitter',()=>{
 const pal=hairPalette('#593923'),h={x:0,y:0};
 for(let d=0;d<8;d++){
  assert.equal(beardSway(d,{action:'idle',phase:.2}),0);
  const a=ctx(),b=ctx();paintLongBeard(a,h,d,pal,{action:'run',phase:.1});paintLongBeard(b,h,d,pal,{action:'run',phase:.5});
  if(d>=3&&d<=5){assert.equal(a.out.length,0);continue;}
  assert.ok(a.out.length>10);assert.deepEqual(a.out.filter(q=>q[1]<4.5),b.out.filter(q=>q[1]<4.5));assert.notDeepEqual(a.out,b.out);
  assert.ok(a.out.every(q=>q.slice(0,4).every(v=>Number.isInteger(v*4))));
 }
});

