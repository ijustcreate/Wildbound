import test from 'node:test';import assert from 'node:assert/strict';
import {observeSky,apparentSkyAltitude,geometricSkyAltitude} from '../src/observatory-sky.mjs';
import {makeEyepieceProjection} from '../src/observatory-eyepiece.mjs';
import {starGlowProfile,paintStarGlow} from '../src/observatory-star-glow.mjs';
import {clipUnitLensSegment,clipLensRasterPolygon} from '../src/observatory-raster-clip.mjs';
import {drawMeteor} from '../src/observatory-meteors.mjs';
import {Refraction} from '../src/vendor/astronomy-engine/astronomy.mjs';

test('exact zenith no longer enters vendor 90/90.00003213 oscillation; all nearby apparent coordinates invert accurately',()=>{
 const legacy=90-Refraction('normal',90);assert(legacy>90);assert.equal(legacy-(legacy+Refraction('normal',legacy)-90),90);
 assert.equal(apparentSkyAltitude(90),90);assert.equal(geometricSkyAltitude(90),90);assert.equal(geometricSkyAltitude(-90),-90);
 for(const h of [-89,-30,-5,-1,-.25,0,1,20,45,80,89,89.8,89.99,89.9999]){
  const observed=apparentSkyAltitude(h),back=geometricSkyAltitude(observed);assert(Math.abs(back-h)<1e-9,`${h} roundtrip ${back}`);
 }
 const sky=observeSky({date:'2026-12-27T03:07:52Z',latitude:37.96,longitude:-121.29,apparent:true});
 assert.equal(sky.regionAt(304,89).symbol,'And');assert.equal(sky.regionAt(304,90).symbol,'And');
 for(const az of [0,90,180,270,304,359])assert.equal(sky.regionAt(az,90).symbol,'And');assert.equal(sky.regionAt(NaN,90),null);
});
test('near-plane raster work stays finite and inside the lens, including meteor tails and horizon polygons',()=>{
 const lens=clipUnitLensSegment({x:1e7,y:0},{x:0,y:0});assert(lens.every(p=>Math.hypot(p.x,p.y)<=1.00000001));assert.equal(clipUnitLensSegment({x:Infinity,y:0},{x:0,y:0}),null);
 const poly=clipLensRasterPolygon([{x:-1e7,y:-2e7},{x:1e7,y:1e7},{x:10,y:200}],376);assert(poly.length>=3&&poly.every(p=>p.x>=0&&p.x<=376&&p.y>=0&&p.y<=376));
 let calls=0;const c={fillRect(){calls++}};drawMeteor(c,{az:0,alt:20,dx:2,dy:1}, {project:p=>p.az===0?{x:0,y:0}:{x:1e7,y:.3}},188,160);assert(calls>0&&calls<1000);
 const camera=makeEyepieceProjection(304,90,4);assert.equal(camera.point({x:NaN,y:0,z:1}),null);assert(Number.isFinite(camera.project({az:304,alt:90}).x));
});
test('star point-spread and core brightness are monotonic with measured magnitude, chart dim anchors stay small',()=>{
 const magnitudes=[-1.5,-.5,.5,1.5,2.5,4,6,8];const profiles=magnitudes.map(m=>starGlowProfile(m));
 for(let i=1;i<profiles.length;i++){assert(profiles[i].intensity<=profiles[i-1].intensity);assert(profiles[i].haloRadius<=profiles[i-1].haloRadius);assert(profiles[i].coreRadius<=profiles[i-1].coreRadius);}
 const chart=starGlowProfile(7,{chart:true,centered:1});assert.equal(chart.coreRadius,0);assert.equal(chart.haloRadius,1);assert(chart.intensity>profiles.at(-1).intensity);
 const calls=[],c={fillRect(x,y,w,h){calls.push({x,y,w,h,alpha:this.globalAlpha,color:this.fillStyle})}};
 paintStarGlow(c,10,10,'#ffd9ad',profiles[0]);assert(calls.length>20&&calls.every(q=>Math.hypot(q.x-10,q.y-10)<=4.5));assert.deepEqual([calls.at(-1).x,calls.at(-1).y],[10,10]);
 const dim=[];paintStarGlow({fillRect(x,y){dim.push([x,y])}},10,10,'#d4e2ff',profiles.at(-1));assert.deepEqual(dim,[[10,10]]);
});
