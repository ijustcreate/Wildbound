import test from 'node:test';
import assert from 'node:assert/strict';
import {drivingCameraTarget} from '../src/driving-camera.mjs';
import {expeditionCameraTarget} from '../src/core.mjs';
import {enableExpeditionLayers,withExpeditionPlayer} from '../src/expedition-player-layers.mjs';
const driver={id:'p',x:1000,y:1000,vehicleId:'car',vehicleSeat:'driver',faceX:1,faceY:0,hp:100};
const base={x:1000,y:1000,zoom:.85};
const make=(speed=0,heading=0,extra={})=>({id:'car',seats:{driver:'p'},occupiedBy:'p',speed,heading,...extra});
const view=(v,players=[driver],opts={},w=480,h=320,target=base)=>drivingCameraTarget({house:{vehicles:[v]}},players,target,w,h,opts);
test('stationary car uses ordinary target; faster travel widens and looks ahead',()=>{
 const stopped=view(make()),slow=view(make(40)),fast=view(make(220));
 assert.deepEqual(stopped,{...base,roadCamera:true});
 assert.ok(fast.zoom<slow.zoom&&slow.zoom<stopped.zoom);
 assert.equal(fast.zoom,.74);assert.ok(fast.y<slow.y&&slow.y<1000);
 assert.ok(Math.abs(fast.x-1000)<1e-8);
});
test('signed reverse and steering follow actual travel rather than sprites or inputs',()=>{
 const reverse=view(make(-65,Math.PI/2)),turn=view(make(180,Math.PI/2));
 assert.ok(reverse.x<1000);assert.ok(turn.x>1000);
 assert.equal(reverse.y,1000);assert.equal(turn.y,1000);
 assert.equal(view(make(.1,Math.PI)).y,1000);
 for(let i=0;i<8;i++){
  const a=i*Math.PI/4,t=view(make(190,a));
  assert.ok((t.x-1000)*Math.sin(a)-(t.y-1000)*Math.cos(a)>30);
 }
});
test('narrow panes, user floor, shared group fit and world limits stay safe',()=>{
 const narrow=view(make(260,Math.PI/2),[driver],{minZoom:.8},140,200);
 assert.equal(narrow.zoom,.8);assert.ok(Math.abs(narrow.x-1000)*narrow.zoom<=28.1);
 const q={id:'q',x:800,y:1000,hp:100},wide=view(make(260,Math.PI/2),[driver,q],{},420,220,{x:900,y:1000,zoom:.85});
 for(const p of [driver,q])assert.ok(Math.abs(p.x-wide.x)*wide.zoom<210&&Math.abs(p.y-wide.y)*wide.zoom<110);
 assert.equal(view(make(220),[driver],{},120,140,{...base,zoom:.55}).zoom,.55);
 const edge={...driver,x:75,y:1000},t=view(make(220,-Math.PI/2),[edge],{bounds:{left:0,right:2000,top:0,bottom:2000}},320,240,{x:200,y:1000,zoom:.85});
 assert.ok(t.x-160/t.zoom>=-1e-9);assert.ok(Math.abs(edge.x-t.x)*t.zoom<160);
});
test('walking, stale seats and non-road vehicles cannot affect camera',()=>{
 const walking={...driver,vehicleId:null};
 assert.equal(view(make(220),[walking]),null);
 assert.equal(view(make(220,0,{seats:{},occupiedBy:'q'})),null);
 assert.equal(view(make(220,0,{voidSkiff:true})),null);
 assert.equal(view(make(220,0,{submerging:true})),null);
 assert.equal(view(make(220),[{...driver,room:'inside'}]),null);
 assert.equal(view(make(220),[{...driver,trainRide:{seat:'bench'}}]),null);
 const g={relicHovercars:[make(220)]};
 assert.ok(drivingCameraTarget(g,[driver],base,480,320).zoom<.85);
 assert.equal(drivingCameraTarget({...g,liveEditView:{expand:true}},[driver],base,480,320),null);
 assert.equal(drivingCameraTarget({...g,trainTest:{wildLandsOverview:true}},[driver],base,480,320),null);
});
test('each camera group uses its own car, opposite groups remain independent',()=>{
 const q={...driver,id:'q',vehicleId:'other',x:2000};
 const g={house:{vehicles:[make(190,Math.PI/2),{id:'other',speed:190,heading:-Math.PI/2,seats:{driver:'q'}}]}};
 assert.ok(drivingCameraTarget(g,[driver],base,450,280).x>1000);
 assert.ok(drivingCameraTarget(g,[q],{...base,x:2000},450,280).x<2000);
});
test('Classic camera uses road target but walking still has native scale',()=>{
 const g={phase:'play',players:[driver],house:{vehicles:[make(210,Math.PI/2)]},mapMode:'boundless'};
 const driving=expeditionCameraTarget(g,480,350);assert.ok(driving.roadCamera&&driving.x>driver.x&&driving.zoom<.85);
 g.players=[{...driver,vehicleId:null}];const walking=expeditionCameraTarget(g,480,350);
 assert.equal(walking.zoom,1);assert.equal(walking.x,driver.x);assert.equal(walking.roadCamera,undefined);
});

test('portrait view uses vertical space without over-shifting the narrow axis',()=>{
 const vertical=view(make(220,0),[driver],{},195,360);
 const horizontal=view(make(220,Math.PI/2),[driver],{},195,360);
 assert.ok(1000-vertical.y>horizontal.x-1000);
 assert.ok((horizontal.x-1000)*horizontal.zoom<=39);
 assert.ok((1000-vertical.y)*vertical.zoom<=72);
});
test('inactive surface vehicle lookup does not switch the current rendered scene',()=>{
 const p={...driver},q={id:'q',x:3000,y:3000,twilightReality:false};
 const house={vehicles:[make(200,Math.PI/2)]},g={house,players:[p,q],trainTest:{design:{wildLands:true}}};
 enableExpeditionLayers(g);q.wildLandsRoom='hogwarts-test';
 withExpeditionPlayer(g,q,()=>{
  assert.equal(g.trainTest.design.activeRoom,'hogwarts-test');
  const saved=g.players;
  assert.ok(drivingCameraTarget(g,[p],base,480,320).x>1000);
  assert.equal(g.trainTest.design.activeRoom,'hogwarts-test');
  assert.equal(g.players,saved);
 });
 assert.equal(g.house,house);
});
 test('fast driving visibly frames the car behind center on a wide desktop, and reverse mirrors the view',()=>{
  const w=1440,h=900,fast=view(make(220,Math.PI/2),[driver],{},w,h),reverse=view(make(-220,Math.PI/2),[driver],{},w,h),slow=view(make(25,Math.PI/2),[driver],{},w,h);
  const offset=(fast.x-driver.x)*fast.zoom;
  assert.ok(offset>=w*.16&&offset<=w*.20+1,`offset ${offset} is a visible fraction of the frame`);
  assert.ok(Math.abs((reverse.x-driver.x)*reverse.zoom+offset)<1e-6);
  assert.ok((slow.x-driver.x)*slow.zoom<w*.04);
 });
