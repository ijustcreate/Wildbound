import test from 'node:test';
import assert from 'node:assert/strict';
import {WILDS_DUEL_ART_IDS,wildsDuelPose,drawWildsDuelFighter} from '../src/felix-arcade-wilds-duel-fighters.mjs';
import {WILDS_DUEL_FIGHTERS} from '../src/felix-arcade-wilds-duel.mjs';
const cfg=WILDS_DUEL_FIGHTERS[0];
const f=(a={})=>({cfg,hp:cfg.hp,grounded:true,x:100,y:180,face:1,anim:{state_name:'idle',frame_index:0},...a});
function move(kind,t){return {kind,t,def:{start:.15,active:.17,total:.6}}}
test('six stable selectable Wildbound fighter identities have independent native body anatomy',()=>{
 assert.deepEqual(WILDS_DUEL_ART_IDS,WILDS_DUEL_FIGHTERS.map(x=>x.id));
 assert.equal(new Set(WILDS_DUEL_FIGHTERS.map(cfg=>JSON.stringify(wildsDuelPose(f({cfg})).p))).size,6);
});
test('all seven original attacks and added directional normals have real pose progression',()=>{
 const kinds=['light','medium','heavy','lightKick','mediumKick','heavyKick','special','low','sweep','air','airKick','uppercut','crouchJab','crouchCross','lowRoundhouse','airHeavy','airHeavyKick','throw','rising'];
 for(const cfg of WILDS_DUEL_FIGHTERS)for(const kind of kinds){
  const poses=[.06,.20,.48].map(t=>wildsDuelPose(f({cfg,attack:move(kind,t)})));
  assert.notDeepEqual(poses[0],poses[1],kind+' anticipation');assert.notDeepEqual(poses[1],poses[2],kind+' recovery');
  assert.equal(poses[1].active,true);
 }
 const j=wildsDuelPose(f({attack:move('crouchJab',.2)})),kick=wildsDuelPose(f({attack:move('lowRoundhouse',.2)}));
 assert(j.low&&kick.low);assert(kick.nearFoot[0]>j.nearFoot[0]);assert(wildsDuelPose(f({knockdown:.3})).down);
});
test('drawing all fighters and mirrored state poses uses integer screen pixels and balanced context',()=>{
 for(const cfg of WILDS_DUEL_FIGHTERS)for(const face of [-1,1])for(const state of [{},{guard:true},{crouch:true},{grounded:false},{knockdown:.4},{attack:move('heavyKick',.2)}]){
  let saves=0,rects=[];const ctx={save(){saves++},restore(){saves--},fillRect(...a){rects.push(a)},fillStyle:'',imageSmoothingEnabled:true};
  assert(drawWildsDuelFighter(ctx,f({cfg,face,...state}),{face,x:100,y:180,scale:cfg.scale}));assert.equal(saves,0);assert(rects.length>50);assert(rects.every(a=>a.every(Number.isInteger)));
 }
});
import {duelMoveFor} from '../src/felix-arcade-wilds-duel-combat.mjs';
test('refined active hand and foot endpoints align with actual on-screen strike geometry, grounded walk leaves one foot supporting body',()=>{
 for(const cfg of WILDS_DUEL_FIGHTERS){
  const s=cfg.scale/2.52,walk=[0,1,2,3].map(frame=>wildsDuelPose(f({cfg,vx:60,anim:{state_name:'walk',frame_index:frame}})));
  assert(walk.every(q=>q.nearFoot[1]===0||q.farFoot[1]===0));
  assert.notDeepEqual(walk[1].nearFoot,walk[3].nearFoot);
  for(const kind of ['light','medium','heavy','lightKick','mediumKick','heavyKick','uppercut','crouchJab','lowRoundhouse']){
   const def=duelMoveFor(cfg,kind),q=wildsDuelPose(f({cfg,attack:{kind,t:def.start+.001,def}})),kick=/kick|roundhouse/i.test(kind),end=kick?q.nearFoot:kind==='medium'?q.farHand:q.nearHand;
   const reach=def.box[1]+(cfg.reach-33)*.45+(kick&&cfg.tag==='KICKS'?3:0);
   assert(end[0]*s<=reach+2 && end[0]*s>=def.box[0]-3,cfg.id+' '+kind);
   assert(end[1]*s<=def.box[3]+6&&end[1]*s>=def.box[2]-4,cfg.id+' '+kind);
  }
 }
});
