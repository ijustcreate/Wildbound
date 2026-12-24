import test from 'node:test';
import assert from 'node:assert/strict';
import {deviceSkyOrientation,motionOffsets,motionAim,smoothMotionAim,shortestAngle} from '../src/observatory-motion-view.mjs';
import {makeEyepieceProjection,rotatedLensPoint} from '../src/observatory-eyepiece.mjs';
import {observeSky} from '../src/observatory-sky.mjs';
import {figurePins} from '../src/observatory-figure-pins.mjs';
import {figureLandmarkPositions} from '../src/observatory-atlas.mjs';
const near=(a,b,epsilon=1e-8)=>assert.ok(Math.abs(a-b)<epsilon,a+' vs '+b);
const orientation=(alpha,beta,gamma=0,absolute=true)=>deviceSkyOrientation({alpha,beta,gamma,absolute});
test('rear camera normal sees north and east with correct altitude and tilt',()=>{
 const north=orientation(0,90);near(north.az,0);near(north.alt,0);near(north.roll,0);
 const east=orientation(270,90);near(east.az,90);near(east.alt,0);
 const upper=orientation(270,135);near(upper.az,90);near(upper.alt,45);
 const below=orientation(0,45);near(below.alt,-45);near(motionAim(below).alt,0);
 const zenith=deviceSkyOrientation({alpha:0,beta:180,gamma:0,absolute:true},0,212);near(zenith.alt,90);near(zenith.az,212);
 assert.equal(deviceSkyOrientation({alpha:null,beta:90,gamma:0}),null);
});
test('iOS phone compass and display orientation have explicit heading and roll',()=>{
 const ios=deviceSkyOrientation({alpha:15,beta:90,gamma:0,webkitCompassHeading:140,webkitCompassAccuracy:6},90);
 near(ios.az,140);near(ios.alt,0);near(ios.roll,-90);assert.equal(ios.source,'phone compass');assert.equal(ios.accuracy,6);
 const denied=deviceSkyOrientation({alpha:15,beta:90,gamma:0,webkitCompassHeading:140,webkitCompassAccuracy:-1});
 assert.equal(denied.absolute,false);
 const corrected=deviceSkyOrientation({alpha:0,beta:90,gamma:0,absolute:true},270);
 near(corrected.roll,90);
});
test('relative sensors retain the manually pointed heading and wrap through north',()=>{
 const raw=orientation(350,100,0,false),offset=motionOffsets(raw,{az:220,alt:35});
 const aim=motionAim(raw,offset);near(aim.az,220);near(aim.alt,10);
 const next=motionAim(orientation(340,110,0,false),offset);near(next.az,230);near(next.alt,20);
 near(shortestAngle(359,1),2);const eased=smoothMotionAim({az:359,alt:42,roll:179},{az:1,alt:43,roll:-179},.1);
 assert.ok(eased.az<2&&eased.roll>179);
});
test('sky-roll rendering and pointer inverse preserve the measured target',()=>{
 const camera=makeEyepieceProjection(189,42,60),star={az:182,alt:57};
 const p=camera.project(star),tilted=rotatedLensPoint(p.x,p.y,37),unrolled=rotatedLensPoint(tilted.x,tilted.y,-37);
 const recovered=camera.unproject(unrolled.x,unrolled.y);near(recovered.az,star.az);near(recovered.alt,star.alt);
});
test('all twelve authored zodiac illustrations pin landmarks to the live optical star positions',()=>{
 const sky=observeSky({latitude:37.96,longitude:-121.29,date:'2026-12-04T07:43:00Z',apparent:true});
 const signs=sky.constellations.filter(c=>c.zodiac);
 assert.equal(signs.length,12);
 for(const c of signs){
  const camera=makeEyepieceProjection(c.az,Math.max(0,c.alt),84);
  const registered=figureLandmarkPositions(sky,c.id,camera),authored=figurePins[c.id];
  assert.equal(registered.length,authored.length,c.id);
  for(const {hip,uv,screen} of registered){
   const s=sky.starById.get(hip);assert.ok(s,c.id+' '+hip);
   const p=camera.project(s);
   assert.equal(!!screen,!!p,c.id+' '+hip);
   if(p){near(screen.x,p.x);near(screen.y,p.y);}
   const pin=authored.find(a=>a[2]===hip);near(uv[0],pin[0]/128);near(uv[1],pin[1]/128);
  }
 }
});
