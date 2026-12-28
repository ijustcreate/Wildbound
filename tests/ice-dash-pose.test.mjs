import test from 'node:test';import assert from 'node:assert/strict';
import {iceSurfaceMotion,trackIceStride,drawIceSkateTracks,holdingIceDashPose,iceDashBladeOffset,iceSpinProgress,iceSpinReady,iceSpinReadyCue,beginIceSpinJump,finishIceSpinJump} from '../src/ice-skating.mjs';
import {playerAction,playerFrame,playerMotion,playerPose} from '../src/player-motion.mjs';
const actor=(feet='white_figure_skates')=>({hp:100,id:1,faceX:1,faceY:0,equipment:{feet},x:0,y:0,dashHeld:true,dashTime:.15,walking:false,moving:true});
const pen=()=>({globalAlpha:1,segments:[],save(){},restore(){},beginPath(){},moveTo(x,y){this.from=[x,y]},lineTo(x,y){this.segments.push([this.from,[x,y]])},stroke(){}});
test('real ice dash latches animation without modifying dash timer or movement',()=>{
 for(const feet of ['white_figure_skates','hockey_skates_pink','hockey_skates_teal',null]){
  const p=actor(feet),motion=iceSurfaceMotion(p,true,0,1,0,300,.1);
  assert.deepEqual(motion,{dx:30,dy:0});assert.equal(p.dashTime,.15);assert.equal(holdingIceDashPose(p),true);
  const frame=playerFrame(p,0);p.dashTime=0;
  for(let i=0;i<24;i++)iceSurfaceMotion(p,true,0,1,0,80,.1);
  assert.equal(playerAction(p),'dash');assert.equal(playerFrame(p,4),frame);
  if(feet){const pose=playerPose(p,4);assert.ok(pose.footL[2]-pose.footR[2]>2,'left leg raised above support');}
  p.dashHeld=false;iceSurfaceMotion(p,true,0,1,0,80,.1);
  assert.equal(holdingIceDashPose(p),false);assert.notEqual(playerAction(p),'dash');
  p.dashTime=.15;p.dashHeld=true;iceSurfaceMotion(p,false,0,1,0,300,.1);assert.equal(holdingIceDashPose(p),false);
 }
});
test('hold draws only one blade trace at projected support in all views, then separates dual tracks',()=>{
 for(let d=0;d<8;d++){
  const p=actor('hockey_skates_teal'),a=d*Math.PI/4;p.faceX=-Math.sin(a);p.faceY=Math.cos(a);
  const g={time:1,terrain:{}};iceSurfaceMotion(p,true,0,1,0,300,.1);
  const offset=iceDashBladeOffset(p);p.x=8;trackIceStride(g,p,0,0,true);
  const c=pen();drawIceSkateTracks(c,g,()=>true,()=>true);assert.equal(c.segments.length,1);
  assert.ok(Math.abs(c.segments[0][0][0]-offset.x)<.001&&Math.abs(c.segments[0][0][1]-offset.y)<.001);
  p.dashTime=0;p.dashHeld=false;g.time+=.1;iceSurfaceMotion(p,true,0,1,0,100,.1);p.x=16;trackIceStride(g,p,8,0,true);
  const c2=pen();drawIceSkateTracks(c2,g,()=>true,()=>true);assert.equal(c2.segments.length,3);
  assert.equal(c2.segments[1][0][0],8);assert.equal(c2.segments[2][0][0],8);
  p.jumpHeight=10;iceSurfaceMotion(p,true,0,1,0,100,.1);p.x=24;trackIceStride(g,p,16,0,true);const c3=pen();drawIceSkateTracks(c3,g,()=>true,()=>true);assert.equal(c3.segments.length,3);
 }
});
test('only a sustained one-leg skate hold qualifies a spin and successful landing sparkle',()=>{
 const p=actor();iceSurfaceMotion(p,true,0,1,0,300,.1);p.dashTime=0;for(let i=0;i<22;i++)iceSurfaceMotion(p,true,0,1,0,100,.1);
 assert.ok(beginIceSpinJump(p));Object.assign(p,{jumpHeight:5,jumpLaunchVelocity:100,jumpVelocity:60,jumpPeakHeight:5});
 assert.equal(iceSpinProgress(p),.2);p.jumpVelocity=-10;p.jumpHeight=2;p.jumpPeakHeight=10;assert.equal(iceSpinProgress(p),.9);
 finishIceSpinJump(p,true);assert.equal(p.iceSpinJump,false);assert.equal(p.iceSpinSparkle,2);
 const short=actor();iceSurfaceMotion(short,true,0,1,0,300,.1);assert.equal(beginIceSpinJump(short),false);
 const boot=actor(null);iceSurfaceMotion(boot,true,0,1,0,300,2.1);assert.equal(beginIceSpinJump(boot),false);
 p.iceSpinJump=true;p.iceSpinSparkle=0;finishIceSpinJump(p,false);assert.equal(p.iceSpinSparkle,0);
});

test('readiness begins at exact spin threshold, glints use the one supporting right blade in all eight views and both skates, cancel cleanly',()=>{
 for(const feet of ['white_figure_skates','hockey_skates_teal'])for(let d=0;d<8;d++){
  const p=actor(feet),angle=d*Math.PI/4;p.faceX=-Math.sin(angle);p.faceY=Math.cos(angle);
  iceSurfaceMotion(p,true,0,1,0,100,.1);p.dashTime=0;p.iceDashHoldTime=2;
  assert.equal(iceSpinReady(p),false);assert.equal(iceSpinReadyCue(p),null);
  p.iceDashHoldTime=2.01;const fx=iceSpinReadyCue(p),blade=iceDashBladeOffset(p);assert.ok(fx);
  assert.deepEqual([fx.x,fx.y],[blade.x,blade.y]);assert.ok(iceSpinReady(p));
  p.iceDashHoldTime=2.7;assert.equal(iceSpinReadyCue(p),null);assert.ok(iceSpinReady(p),'sparse pulse does not change charge');
  p.iceDashHoldTime=3.2;assert.ok(iceSpinReadyCue(p));
  p.dashHeld=false;assert.equal(iceSpinReadyCue(p),null);
  p.dashHeld=true;p.iceSurface=false;assert.equal(iceSpinReadyCue(p),null);
  p.iceSurface=true;p.equipment.feet=null;assert.equal(iceSpinReadyCue(p),null);
 }
});
