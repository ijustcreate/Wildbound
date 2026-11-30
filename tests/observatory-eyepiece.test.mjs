import test from 'node:test';
import assert from 'node:assert/strict';
import {clipEyepieceSegment,makeEyepieceProjection} from '../src/observatory-eyepiece.mjs';
import {observeSky,skySeparation} from '../src/observatory-sky.mjs';

const approximately = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} ≈ ${expected}`);

test('eyepiece uses a forward-looking sky sphere with east clockwise and the geometric horizon', () => {
  const view = makeEyepieceProjection(350,28,80);
  const center = view.project({az:350,alt:28});
  approximately(center.x,0);
  approximately(center.y,0);
  assert.ok(view.project({az:4,alt:28}).x > 0);
  assert.ok(view.project({az:338,alt:28}).x < 0);
  assert.ok(view.project({az:350,alt:45}).y < 0);
  for (const az of [310,328,350,18,29]) approximately(view.project({az,alt:0}).y, view.horizon);
  assert.equal(view.project({az:170,alt:-28}),null);
});

test('the lens stops at the zenith and geometric horizon and preserves angular measurements',()=>{
  approximately(makeEyepieceProjection(33,-14,84).alt,0);
  approximately(makeEyepieceProjection(33,121,84).alt,90);
  const view=makeEyepieceProjection(358,22,84);
  for(const [x,y] of [[0,0],[-.37,.24],[.88,-.19],[-.59,view.horizon],[.63,.69]]){
    const bearing=view.unproject(x,y),screen=view.project(bearing);
    approximately(screen.x,x);
    approximately(screen.y,y);
  }
  approximately(view.unproject(.63,view.horizon).alt,0);
  assert.ok(view.unproject(0,view.horizon+.15).alt<0);
  approximately(skySeparation({az:358,alt:22},view.unproject(1,0)),42);
  const sky=observeSky({date:'2026-11-26T07:00:00Z',latitude:37.9577,longitude:-121.29078,height:4});
  const [rigel,sirius]=[24436,32349].map(id=>sky.starById.get(id));
  const atRigel=makeEyepieceProjection(rigel.az,rigel.alt,84);
  const pixel=atRigel.project(sirius);
  const recovered=atRigel.unproject(pixel.x,pixel.y);
  approximately(skySeparation(rigel,sirius),skySeparation(rigel,recovered));
});

test('zoom moves fixed stars away from the reticle with no changing their sky coordinates', () => {
  const star = {az:165,alt:0};
  const normal = makeEyepieceProjection(150,0,76).project(star);
  const close = makeEyepieceProjection(150,0,30).project(star);
  assert.ok(normal.x > 0 && normal.x < 1);
  approximately(close.x,1);
  approximately(close.y,0);
});

test('constellation strokes clip to the circular lens from either direction', () => {
  const points = clipEyepieceSegment({x:-2,y:.6},{x:2,y:.6});
  approximately(points[0].x,-.8);
  approximately(points[1].x,.8);
  approximately(points[0].y,.6);
  assert.equal(clipEyepieceSegment({x:-2,y:1.04},{x:2,y:1.04}),null);
  assert.equal(clipEyepieceSegment({x:2,y:.2},{x:3,y:.2}),null);
});
