import test from 'node:test';
import assert from 'node:assert/strict';
import { ITEMS, itemKind, itemStats } from '../src/items.mjs';
import { fittedGear, fittedShield, gearPalette, bootFrame, withBootPose } from '../src/gear-art.mjs';
import { directionalHelmet } from '../src/wearable-art.mjs';
import { drawWitchHat, WITCH_HAT_BOUNDS } from '../src/witch-hat-art.mjs';
import { MERLIN_HAT_BOUNDS } from '../src/merlin-hat-art.mjs';
import { paintItem } from '../src/item-art.mjs';
import { itemStatDelta } from '../src/field-systems.mjs';
import { meleeProfile } from '../src/melee-geometry.mjs';
import { renderLayers } from '../src/render-order.mjs';
import { drawPlayer, defaultPlayerMotion, directionVector, poseAt, projectPoint } from '../src/player-motion.mjs';

function raster(draw, scale=1) {
  const pixels=new Map();
  const c={fillStyle:'',fillRect(x,y,w,h) {
    assert.ok([x,y,w,h].every(n=>Number.isInteger(n*scale)));
    assert.ok(w>0&&h>0);
    for(let yy=y;yy<y+h;yy+=1/scale)for(let xx=x;xx<x+w;xx+=1/scale)pixels.set(`${xx},${yy}`,this.fillStyle);
  }};
  draw(c);return pixels;
}

test('Ashwood practice sword shows a full wooden blade and its actual melee reach', () => {
  const type = 'greyhaven_practice_sword';
  const icon = raster(context => paintItem(context, type));
  const points = [...icon.keys()].map(point => point.split(',').map(Number));
  assert.ok(points.some(([x, y]) => x >= 17 && y <= 7), 'blade tip');
  assert.ok(points.some(([x, y]) => x <= 5 && y >= 18), 'grip and pommel');
  assert.ok([...icon.values()].includes(ITEMS[type].artColor), 'wooden blade face');

  const reach = meleeProfile({equipment: {hand1: type}}).range;
  assert.equal(reach, 76);
  assert.match(itemStats(type), /Damage 7 · Melee reach 76 · 1 trinket socket/);
  assert.deepEqual(itemStatDelta({equipment: {hand1: 'sword'}}, type), [
    {key: 'damage', label: 'Damage', value: -17, next: 7, current: 24},
  ]);
});

test('Shields turn edge-on in profile and show different rear straps',()=>{
 const front=raster(c=>fittedShield(c,'shield',{x:0,y:0},0,false));
 const rear=raster(c=>fittedShield(c,'shield',{x:0,y:0},4,false));
 const profile=raster(c=>fittedShield(c,'shield',{x:0,y:0},2,false));
 assert.notDeepEqual(front,rear);
 assert.ok(profile.size<front.size*.6);
 assert.ok([...profile.keys()].every(k=>Math.abs(Number(k.split(',')[0]))<=1));
});

test('Held items depth-sort independently of arms and relics are not worn in all eight views',()=>{
 const model=defaultPlayerMotion(),pose=poseAt(model,'idle',0);
 const relic=Object.keys(ITEMS).find(id=>ITEMS[id].relic);
 for(let d=0;d<8;d++){
  const [faceX,faceY]=directionVector(d);
  drawPlayer({fillStyle:'',fillRect(){}},{faceX,faceY,equipment:{hand1:'wand',hand2:'shield'},inventory:[{type:relic}]},0,model,pose);
  const layers=renderLayers(model,d),body=layers.indexOf('Body and pelvis');
  for(const side of ['L','R']){
   const depth=projectPoint(pose['hand'+side],d).depth+.6;
   assert.equal(layers.indexOf('Held item '+side)>body,depth>projectPoint(pose.chest,d).depth);
  }
  assert.ok(!layers.some(id=>id.includes('relic')));
  const paint=inventory=>{const pixels=[];drawPlayer({fillStyle:'',fillRect(...args){pixels.push([this.fillStyle,...args]);}},{faceX,faceY,equipment:{},inventory},0,model,pose);return pixels;};
  assert.deepEqual(paint([{type:relic}]),paint([]));
 }
});

test('Every fitted gear piece follows its joint in eight directions without changing item definitions',()=>{
  const before=JSON.stringify(ITEMS);
  const extendedHeadwear={rainwright_mask:{x:18,y:22},bone_carver_crown:{x:18,y:22},alley_inkcap:{x:12,y:19},horned_helm:{x:11,y:14},halo:{x:10,y:13},pirate_captain_hat:{x:14,y:14},bunny_costume:{x:10,y:22},
    reedwatch_daka_crown:{x:13,y:13.5},reedwatch_aktropaw_hood:{x:9,y:14},reedwatch_talzin_hood:{x:9,y:14},reedwatch_klothow_hood:{x:9,y:19},reedwatch_elder_klothow_hood:{x:9,y:19}};
  for(const [id,def] of Object.entries(ITEMS)) {
    const kind=itemKind(id);
    const headwear=kind==='hat'||def.style==='witch';
    if(!headwear&&!['gloves','boots','shoulder_armor','shield'].includes(kind))continue;
    for(let d=0;d<8;d++)for(const side of ['L','R']) {
      const draw=(c,anchor)=>headwear?directionalHelmet(c,id,anchor,d):kind==='shield'?fittedShield(c,id,anchor,d,false):fittedGear(c,id,anchor,d,side);
      // Daka uses a two-pixel grid per world unit.
      const scale=id==="reedwatch_daka_crown"?2:1;
      const original=raster(c=>draw(c,{x:0,y:0}),scale);
      const moved=raster(c=>draw(c,{x:9,y:-12}),scale);
      assert.ok(original.size>=(def.style==='eyepatch'?8:9),id);
      assert.equal(original.size,moved.size,id);
      for(const [key,color] of original) {
        const [x,y]=key.split(',').map(Number);
        assert.equal(moved.get(`${x+9},${y-12}`),color,id);
        const extent=id==='greyhaven_starwatch_hat'?{x:MERLIN_HAT_BOUNDS.right,y:-MERLIN_HAT_BOUNDS.top}
          :def.style==='witch'?{x:13,y:22}:extendedHeadwear[id]||{x:10,y:/horn/.test(def.style||'')?14:12};
        assert.ok(Math.abs(x)<=extent.x&&Math.abs(y)<=extent.y,id+" "+key);
      }
    }
  }
  assert.equal(JSON.stringify(ITEMS),before);
});

test('Witch-hat icons and all eight equipped views use each finish’s cloth colors',()=>{
  const ids=['witch_hat','witch_hat_plum','witch_hat_slate','witch_hat_russet','witch_hat_parchment'];
  const pixels=[...Array.from({length:8},(_,direction)=>id=>raster(c=>directionalHelmet(c,id,{x:0,y:0},direction))),
    id=>raster(c=>paintItem(c,id))];
  for(const draw of pixels){
    const variants=ids.map(draw);
    assert.equal(new Set(variants.map(variant=>JSON.stringify([...variant.values()]))).size,ids.length);
    for(const [index,variant] of variants.entries()){
      assert.deepEqual([...variant.keys()],[...variants[0].keys()]);
      assert.ok([...variant.values()].includes(ITEMS[ids[index]].artColor),ids[index]);
    }
  }
  for(const key of pixels.at(-1)('witch_hat').keys()){
    const [x,y]=key.split(',').map(Number);
    assert.ok(x>=0&&x<24&&y>=0&&y<24);
  }
});

test('Witch-hat cloth bends within picking bounds while its seated band stays fixed',()=>{
  const {left,right,top,bottom}=WITCH_HAT_BOUNDS;
  const paint=(direction,motion)=>raster(c=>drawWitchHat(c,{x:0,y:0},direction,'witch_hat_parchment',motion));
  const band=pixels=>[...pixels].filter(([,color])=>color==='#43352e');
  for(let direction=0;direction<8;direction++) {
    const neutral=paint(direction);
    for(const crown of [-1,-.5,0,.5,1])for(const brim of [-1,-.5,0,.5,1]) {
      const bent=paint(direction,{crown,brim});
      assert.deepEqual(band(bent),band(neutral));
      for(const key of bent.keys()) {
        const [x,y]=key.split(',').map(Number);
        assert.ok(x>=left&&x<=right&&y>=top&&y<=bottom,key);
      }
    }
    assert.notDeepEqual(paint(direction,{crown:1,brim:0}),paint(direction,{crown:-1,brim:0}));
    assert.notDeepEqual(paint(direction,{crown:0,brim:1}),paint(direction,{crown:0,brim:-1}));
  }
});

test('The worn witch hat has a compact silhouette and sits lower at the rear of the skull', () => {
  const extent = direction => {
    const painted = raster(context => drawWitchHat(context, {x: 0, y: 0}, direction, 'witch_hat_plum'));
    const points = [...painted.keys()].map(point => point.split(',').map(Number));
    const xs = points.map(([x]) => x);
    return {
      width: Math.max(...xs) - Math.min(...xs) + 1,
      centerBottom: Math.max(...points.filter(([x]) => x === 0).map(([, y]) => y)),
    };
  };
  for (let direction = 0; direction < 8; direction++) assert.ok(extent(direction).width <= 21);
  assert.equal(extent(4).centerBottom, 1);
  assert.equal(extent(0).centerBottom, -1);
  assert.equal(extent(3).centerBottom, 0);
  assert.equal(extent(5).centerBottom, 0);
});

test('Dye changes fitted material while retaining the outline and distinct light/shadow ramps',()=>{
  const p=gearPalette('iron_gauntlets','#c04465');
  assert.equal(p.base,'#c04465');
  assert.equal(new Set([p.ink,p.dark,p.base,p.light,p.shine]).size,5);
  const painted=raster(c=>fittedGear(c,'iron_gauntlets',{x:0,y:0},0,'L','#c04465'));
  assert.ok([...painted.values()].includes(p.base));
  assert.ok([...painted.values()].includes(p.ink));
});

test('Gloves have a readable cuff, palm and finger highlights around the hand anchor',()=>{
  const painted=raster(c=>fittedGear(c,'iron_gauntlets',{x:0,y:0},0,'R'));
  assert.ok(painted.size>=24&&painted.size<=40);
  assert.ok([...painted.values()].includes(gearPalette('iron_gauntlets').trim));
  assert.ok([...painted.keys()].some(key=>Number(key.split(',')[1])<=-2));
});

test('Boot soles extend from the ankle with a directional toe instead of a floating patch',()=>{
  for(const direction of [0,2,6])for(const side of ['L','R']) {
    const painted=raster(c=>fittedGear(c,'boots',{x:0,y:0},direction,side));
    assert.ok(painted.size>=35);
    assert.ok([...painted.keys()].some(key=>Number(key.split(',')[1])>=2));
  }
});

test('Every boot cuff stays on the ankle in both side views through idle and running poses',()=>{
  const model=defaultPlayerMotion();
  for(const [id,def] of Object.entries(ITEMS).filter(([,def])=>def.slot==='feet'&&!def.boneArmor))
    for(const direction of [2,6])for(const action of ['idle','run'])for(const frame of [0,2,4,6]) {
      const calls=[];
      const c={fillStyle:'',fillRect(x,y,w,h){calls.push({x,y,w,h,color:this.fillStyle});}};
      const pose=poseAt(model,action,frame),[faceX,faceY]=directionVector(direction);
      drawPlayer(c,{faceX,faceY,equipment:{feet:id},animationAction:action,playerFrame:frame},0,model,pose);
      const height=def.style==='tall'||def.style==='safari'?7:5,light=gearPalette(id).light;
      for(const side of def.singleBoot?['R']:['L','R']) {
        const foot=projectPoint(pose['foot'+side],direction),knee=projectPoint(pose['knee'+side],direction);
        const {cos,sin}=bootFrame(foot,knee),y=-height+1.5;
        const cx=Math.round(foot.x)+.5*cos-y*sin,cy=Math.round(foot.y)+.5*sin+y*cos;
        assert.ok(calls.some(r=>r.color===light&&Math.hypot(r.x+r.w/2-cx,r.y+r.h/2-cy)<2),`${id} ${direction} ${action} ${frame} ${side}`);
      }
      if(def.singleBoot) assert.ok(calls.some(r=>r.color==='#b39874'),'The unequipped foot retains its base shoe');
      else assert.ok(!calls.some(r=>r.color==='#b39874'),'Base shoe highlight must not protrude through equipped boots');
    }
});

test('Boot frame follows both leaning shins and safely handles collapsed joints',()=>{
 const ankle={x:0,y:0};
 for(const knee of [{x:-6,y:-8},{x:6,y:-8},{x:8,y:0}]){
  const {cos,sin}=bootFrame(ankle,knee),length=Math.hypot(knee.x,knee.y);
  assert.ok(Math.abs(sin*length-knee.x)<1e-8);
  assert.ok(Math.abs(-cos*length-knee.y)<1e-8);
 }
 assert.deepEqual(bootFrame(ankle,ankle),{cos:1,sin:0});
 const straight=raster(c=>withBootPose(c,ankle,{x:0,y:-10},()=>fittedGear(c,'boots',ankle,2,'L')));
 const bent=raster(c=>withBootPose(c,ankle,{x:6,y:-8},()=>fittedGear(c,'boots',ankle,2,'L')));
 assert.notDeepEqual(bent,straight);
});
