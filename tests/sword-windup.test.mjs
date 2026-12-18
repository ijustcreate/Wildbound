import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultNativePlayerMotion,playerRenderPose} from '../src/player-motion.mjs';
import {swordChargeBladeVector} from '../src/sword-charge-pose.mjs';
import {combatWeaponVector} from '../src/combat-animation.mjs';
import {swordBladeTime} from '../src/sword-feel.mjs';
import {projectPoint} from '../src/actor-projection.mjs';

test('Sword windup leads with the elbow and preserves the grip on release',()=>{
 const model=defaultNativePlayerMotion();
 for(const side of ['R','L'])for(const shield of [null,'shield']){
  const equipment=side==='R'?{hand1:'sword',hand2:shield}:{hand1:shield,hand2:'sword'};
  for(let d=0;d<8;d++){
   const actor={hp:100,equipment,faceX:-Math.sin(d*Math.PI/4),faceY:Math.cos(d*Math.PI/4)};
   for(const charge of [.2,.6,1.2]){
    const pose=playerRenderPose({...actor,charge,swordChargeAim:true},0,model);
    const shoulder=pose['shoulder'+side],elbow=pose['elbow'+side],hand=pose['hand'+side];
    assert.ok(shoulder[1]-elbow[1]>1.5,'upper arm sweeps back');
    assert.ok(elbow[2]-hand[2]>3,'forearm drops into grip');
    assert.ok(Math.abs(elbow[1]-hand[1])<2,'wrist stays close to elbow in profile');
    const release=playerRenderPose({...actor,attackClip:'swipe_big',attackDuration:.46,attack:.46,swordReleasePower:charge/1.2},0,model);
    for(const bone of ['elbow','hand']){
     const key=bone+side;
     assert.ok(Math.hypot(...pose[key].map((v,i)=>v-release[key][i]))<.25,key+' jumped on release');
    }
   }
  }
 }
});

test('Marked blade directions mirror around the grip and rotate continuously into the cut',()=>{
 const angles=[-48,122,173,-141,-132,-24,0,27];
 for(const side of ['R','L'])for(let i=0;i<8;i++){
  const sign=side==='R'?1:-1,d=(8+i*sign)%8;
  let last=swordChargeBladeVector({charge:1.2},side,d,{charging:true});
  assert.ok(Math.abs(Math.atan2(last.y,sign*last.x)*180/Math.PI-angles[i])<3);
  for(let f=0;f<=24;f++){
   const progress=f/100;
   const stock=combatWeaponVector('swipe_big',swordBladeTime(progress,'swipe_big'),'sword',side);
   const v=swordChargeBladeVector({swordReleasePower:1},side,d,{progress,stock});
   if(!f)assert.deepEqual(v,last);
   assert.ok(Math.hypot(last.x-v.x,last.y-v.y)<5,side+' '+d+' frame '+f);
   if(f===24)assert.deepEqual(v,projectPoint(stock,d));
   last=v;
  }
 }
});
