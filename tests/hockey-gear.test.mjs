import test from 'node:test';
import assert from 'node:assert/strict';
import {ITEMS,equip,itemKind} from '../src/items.mjs';
import {HOCKEY_ITEMS,HOCKEY_STICKS,HOCKEY_SKATES,hockeyPuckUse} from '../src/hockey-items.mjs';
import {loadoutKind,nextCombo} from '../src/combat-combos.mjs';
import {playerMotion,playerAction,poseAt,playerPose} from '../src/player-motion.mjs';
import {iceSurfaceMotion,trackIceStride,iceTrackCount,isIceSkates} from '../src/ice-skating.mjs';
import {fittedEquipment} from '../src/explorer-equipment.mjs';
import {paintHockeyItem,drawHockeySkate,drawHockeyStick} from '../src/hockey-gear-art.mjs';
import {projectPoint} from '../src/actor-projection.mjs';
const actor=()=>({hp:100,id:1,device:'keyboard',equipment:{},inventory:Array(32).fill(null),faceX:0,faceY:1,x:0,y:0});
test('compact equipment catalogue and native two-handed hockey swing dispatch',()=>{
 assert.equal(Object.keys(HOCKEY_ITEMS).length,8);
 for(const id of HOCKEY_STICKS){const p=actor();
  assert.equal(ITEMS[id].twoHanded,true);assert.equal(itemKind(id),'scythe');
  p.equipment.hand1=id;
  assert.equal(loadoutKind(p),'hockey');
  const first=nextCombo(p,loadoutKind(p),0),second=nextCombo(p,loadoutKind(p),.7);
  assert.equal(first.clip,'hockey_sweep');assert.equal(second.clip,'hockey_return');
  for(const clip of [first.clip,second.clip])for(let i=0;i<playerMotion.clips[clip].length;i++){
   const pose=poseAt(playerMotion,clip,i);
   assert.ok(Object.values(pose).flat().every(Number.isFinite));
   const gap=Math.hypot(...pose.handL.map((v,k)=>v-pose.handR[k]));
   assert.ok(gap>2&&gap<13,'both hands stay near the shaft');
  }
 }
 assert.equal(loadoutKind({equipment:{hand1:'scythe'}}),'scythe');
 assert.ok(hockeyPuckUse('hockey_puck')&&hockeyPuckUse('puck_summoner'));
});
test('new skates retain familiar ice speed, dry slowdown, animation and trails',()=>{
 for(const id of HOCKEY_SKATES){const p=actor();p.equipment.feet=id;
  assert.ok(isIceSkates(id)&&isIceSkates('white_figure_skates'));
  assert.equal(iceSurfaceMotion(p,false,0,1,0,100,1).dx,60);
  assert.ok(iceSurfaceMotion(p,true,0,1,0,100,1).dx>140);
  p.moving=true;assert.equal(playerAction(p),'skate');
  assert.equal(fittedEquipment(p,playerMotion,ITEMS).actor.equipment.feet,id);
  const g={time:1,terrain:{}};p.x=0;p.y=0;trackIceStride(g,p,0,0,true);
  for(let i=1;i<=10;i++){const old=p.x;p.x=i*9;g.time+=.1;trackIceStride(g,p,old,0,true);}
  assert.ok(iceTrackCount(g)>0);
 }
});
test('each item paints a distinct icon and all native views produce bounded fitted parts',()=>{
 const canvas=()=>({fillStyle:'',pixels:[],fillRect(x,y,w,h){this.pixels.push([x,y,w,h,this.fillStyle]);}});
 const icons=[];
 for(const id of Object.keys(HOCKEY_ITEMS)){const c=canvas();assert.equal(paintHockeyItem(c,id,48),true);assert.ok(c.pixels.length>=8);icons.push(JSON.stringify(c.pixels));}
 assert.equal(new Set(icons).size,8);
 for(const id of HOCKEY_SKATES)for(let d=0;d<8;d++){const c=canvas();drawHockeySkate(c,id,{x:0,y:0},d,'L');assert.ok(c.pixels.length>8);}
 for(const id of HOCKEY_STICKS)for(let d=0;d<8;d++){const c=canvas();drawHockeyStick(c,id,{x:0,y:0},d,projectPoint,[-3,-3,7],false,17);assert.ok(c.pixels.length>8&&c.pixels.length<350);}
});

