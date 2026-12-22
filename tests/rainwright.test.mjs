import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultRainwrightMotion,rainwrightVisualActor} from '../src/rainwright-motion.mjs';
import {defaultNativePlayerMotion,poseAt} from '../src/player-motion.mjs';
import {RAINWRIGHT_EQUIPMENT,ITEMS} from '../src/items.mjs';
import {rainwrightIcons} from '../src/rainwright-icons.mjs';
import {directionalHelmet} from '../src/wearable-art.mjs';
import {fittedGear} from '../src/gear-art.mjs';

test('Rainwright uses the native humanoid skeleton and preserves stock locomotion',()=>{
 const m=defaultRainwrightMotion(),stock=defaultNativePlayerMotion();
 assert.deepEqual(m.joints,stock.joints);assert.deepEqual(m.ik,stock.ik);
 for(const clip of ['walk','run','jump_air','death'])assert.deepEqual(m.clips[clip],stock.clips[clip]);
 const actor={windup:.4,equipment:{head:'hat'},appearance:{skin:'#123456'}};
 const visual=rainwrightVisualActor(actor,m);assert.equal(visual.equipment.head,'hat');assert.equal(visual.appearance.skin,'#123456');assert.equal(actor.animationAction,undefined);
});
test('Channel and release keep the feet planted and preserve arm lengths across interpolation',()=>{
 const m=defaultRainwrightMotion(),idle=poseAt(m,'rain_idle',0);
 const length=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const action of ['rain_idle','rain_channel','rain_release'])for(let frame=0;frame<m.clips[action].length;frame+=.5){
  const pose=poseAt(m,action,frame);
  for(const side of ['L','R']){
   assert.deepEqual(pose['foot'+side],idle['foot'+side]);
   for(const [a,b]of [['shoulder','elbow'],['elbow','hand']])assert.ok(Math.abs(length(pose[a+side],pose[b+side])-length(m.joints[a+side].position,m.joints[b+side].position))<1e-5,action+' '+frame+' '+a+side);
  }
 }
});
test('All costume items are NPC-only with distinct native icons inside the inventory bounds',()=>{
 const seen=new Set();
 for(const id of Object.values(RAINWRIGHT_EQUIPMENT)){
  assert.ok(ITEMS[id].npcOnly);const marks=[];
  rainwrightIcons[id]({fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&x+w<=48&&y+h<=48,id);marks.push([x,y,w,h,this.fillStyle]);}});
  assert.ok(marks.length>10);seen.add(JSON.stringify(marks));
 }
 assert.equal(seen.size,Object.keys(RAINWRIGHT_EQUIPMENT).length);
});
test('Mask and feather mantle stay attached in every native facing',()=>{
 const draw=(id,d,anchor)=>{const pixels=new Map();const c={fillRect(x,y,w,h){assert.ok([x,y,w,h].every(Number.isInteger));for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)pixels.set([xx-anchor.x,yy-anchor.y].join(','),this.fillStyle);}};
  if(id==='rainwright_mask')directionalHelmet(c,id,anchor,d);else fittedGear(c,id,anchor,d,'L');return [...pixels].sort((a,b)=>a[0].localeCompare(b[0]));
 };
 const views=[];
 for(let d=0;d<8;d++)for(const id of ['rainwright_mask','rainwright_plumage']){
  const a=draw(id,d,{x:0,y:0}),b=draw(id,d,{x:9,y:-12});assert.deepEqual(a,b);assert.ok(a.length>10);
  if(id==='rainwright_mask')views.push(JSON.stringify(a));
 }
 assert.equal(new Set(views).size,8);
});
