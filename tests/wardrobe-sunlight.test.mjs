import test from 'node:test';
import assert from 'node:assert/strict';
import {wardrobeSunlightPose,wardrobeSunlightRoomMinutes,wardrobeSunlightFoldPane, drawWardrobeSunlightFloor,drawWardrobeSunlightDoor} from '../src/wardrobe-sunlight.mjs';
const game=(roomMinutes,extra={},time=20)=>({trainTest:{time,wardrobeRoom:{roomMinutes,...extra}}});
test('natural rays follow continuous affine panes, and no light survives late afternoon or midnight',()=>{
  const noLight=[0,300,660,905,920,1439,1440];
  for(const minute of noLight) assert.equal(wardrobeSunlightPose(game(minute)).opacity,0);
  assert.ok(wardrobeSunlightPose(game(675)).opacity>0);
  const floor=wardrobeSunlightPose(game(720));
  const approach=wardrobeSunlightPose(game(765));
  assert.deepEqual(floor.panes[0],[134,93,5,27,-102,-27]);
  assert.deepEqual(approach.panes[0],[150,48,24,13,-60,36]);
  assert.ok(approach.panes[0][0]>floor.panes[0][0]);
  assert.ok(approach.panes[0][1]<floor.panes[0][1]); assert.ok(Math.abs(floor.panes[0][4])>2*Math.abs(floor.panes[0][2])); assert.ok(floor.panes[0][4]<0);
  for (const [i,p] of floor.panes.entries()) {
    assert.equal(p[0]+p[4],32);
    assert.equal(p[1]+p[5],66+60*i);
  }
  for(const joint of [675,720,750,765,780,840,895,900,902]){
    const l=wardrobeSunlightPose(game(joint-.001)),r=wardrobeSunlightPose(game(joint+.001));
    assert.ok(Math.abs(l.opacity-r.opacity)<.001);
    for(let p=0;p<2;p++)for(let k=0;k<6;k++)assert.ok(Math.abs(l.panes[p][k]-r.panes[p][k])<.02);
  }
});
test('magic interval 13:00–15:00 has aligned moving panes, the exact picture at 14:00, and short exit fade',()=>{
  const peak=wardrobeSunlightPose(game(840));
  assert.deepEqual(peak.panes,[[114,40,30,0,0,42],[144,40,30,0,0,42]]);
  assert.equal(peak.opacity,1);
  for(const minute of [780,800,839,860,895,899])assert.ok(wardrobeSunlightPose(game(minute)).opacity>.75);
  assert.ok(wardrobeSunlightPose(game(902)).opacity<.6);
  assert.equal(wardrobeSunlightPose(game(905)).opacity,0);
});
test('force portal only bypasses natural pose while active; time wraps across days',()=>{
  const g=game(0,{forcePortalUntil:30},20);
  assert.equal(wardrobeSunlightPose(g).forced,true);
  assert.deepEqual(wardrobeSunlightPose(g).panes,wardrobeSunlightPose(game(840)).panes);
  assert.equal(wardrobeSunlightPose(g,{force:false}).opacity,0);
  assert.equal(wardrobeSunlightPose(game(0,{forcePortalUntil:30},30)).opacity,0);
  assert.equal(wardrobeSunlightRoomMinutes(game(1440+840)),840);
  assert.equal(wardrobeSunlightRoomMinutes(game(-30)),1410);
  assert.equal(wardrobeSunlightPose({}).opacity,0);
});
test('no floor draw for force-only nighttime and no door draw over open aperture',()=>{
  // Any canvas call would throw; a no-op native guard must return first.
  const noCanvas=new Proxy({}, {get(){throw new Error('unexpected canvas access')}});
  assert.equal(drawWardrobeSunlightFloor(noCanvas,game(0,{forcePortalUntil:30}),{x:7720,y:5160},2),false);
  assert.equal(drawWardrobeSunlightDoor(noCanvas,game(840,{doorsOpen:true}),{x:7720,y:5160},2),false);
  assert.equal(drawWardrobeSunlightDoor(noCanvas,game(0),{x:7720,y:5160},2),false);
});

test('folding the projection up the vertical wall or wardrobe preserves the actual surface contact',()=>{
  const pane=[80,30,30,18,-20,64];
  const folded=wardrobeSunlightFoldPane(pane,49,.68,.08);
  const u=.5, v=(49-pane[1]-u*pane[3])/pane[5];
  const evaluate=p=>[p[0]+p[2]*u+p[4]*v,p[1]+p[3]*u+p[5]*v];
  const a=evaluate(pane),b=evaluate(folded);
  assert.ok(Math.abs(a[0]-b[0])<1e-9 && Math.abs(a[1]-b[1])<1e-9);
  assert.deepEqual(wardrobeSunlightFoldPane(pane,94,1,0),pane);
  const peak=wardrobeSunlightPose(game(840));assert.equal(peak.fold,0);
  assert.ok(wardrobeSunlightPose(game(765)).fold>0);
  for(let minute=675;minute<905;minute+=.1){
    for(const p of wardrobeSunlightPose(game(minute)).panes){
      assert.ok(p[2]*p[5]-p[3]*p[4]>0);
    }
  }
});