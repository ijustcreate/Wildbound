import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultPlayerMotion,
  defaultNativePlayerMotion,
  playerMotion,
  playerPose,
  validatePlayerMotion,
  poseAt,
  facingIndex,
  directionVector,
  projectPoint,
  screenDelta,
  setJointKey,
  playerAction,
  playerFrame,
  descendants,
} from "../src/player-motion.mjs";

test("Stock skeleton copies isolate nested joint, animation and equipment edits", () => {
  const first = defaultNativePlayerMotion();
  const expected = structuredClone(first);
  const second = defaultNativePlayerMotion();
  first.joints.head.position[0] += 2;
  first.clips.idle.keys[0].joints.head[1] += 1;
  first.clips.idle.keys.pop();
  delete first.clips.run;
  (first.wearables ??= {}).testHat = { pixels: [1] };
  assert.deepEqual(second, expected);
  delete second.joints.handL;
  assert.deepEqual(defaultNativePlayerMotion(), expected);
});

test("Player facing resolves all eight directions without rotating vertical anatomy", () => {
  const model = defaultPlayerMotion(),
    p = poseAt(model, "idle", 0);
  for (let d = 0; d < 8; d++) {
    const [x, y] = directionVector(d);
    assert.equal(facingIndex(x, y), d);
    assert.ok(projectPoint(p.head, d).y < projectPoint(p.pelvis, d).y - 10);
    assert.ok(projectPoint(p.pelvis, d).y < projectPoint(p.footL, d).y - 10);
  }
  assert.ok(projectPoint(p.handR, 0).x > 0);
  assert.ok(projectPoint(p.handR, 4).x < 0);
});
test('vertical dashes keep the upper body aligned to its neutral centerline',()=>{
 for(const faceY of [-1,1]){
  const actor={dashTime:.14,dashAnimationDuration:.28,faceX:0,faceY};
  const pose=playerPose(actor,0,playerMotion);
  for(const name of ['chest','head','shoulderL','shoulderR'])assert.equal(pose[name][1],playerMotion.joints[name].position[1],name+' stays centered while dashing vertically');
 }
});
test('shoulder broom carry locks one grip without changing the gait or arm lengths',()=>{
 const model=playerMotion;
 const span=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
 for(const hand of ['L','R'])for(const frame of [0,1.5,4.5,7.99]){
  const other=hand==='L'?'R':'L';
  const actor={hp:1,faceX:1,faceY:0,walking:true,moving:true,playerFrame:frame};
  const carry={...actor,shoulderBroom:{type:'nimbus_2000',hand}};
  const plain=playerPose(actor,0,model),posed=playerPose(carry,0,model);
  for(const name of ['pelvis','hipL','hipR','kneeL','kneeR','footL','footR','head','hand'+other])assert.deepEqual(posed[name],plain[name]);
  assert.ok(Math.abs(posed['hand'+hand][2]-posed['shoulder'+hand][2]+1.6)<1e-5);
  for(const [a,b] of [['shoulder'+hand,'elbow'+hand],['elbow'+hand,'hand'+hand]]){
   assert.ok(Math.abs(span(posed[a],posed[b])-span(model.joints[a].position,model.joints[b].position))<1e-5);
  }
  assert.deepEqual(playerPose({...carry,swimming:true},0,model),playerPose({...actor,swimming:true},0,model));
 }
});
test("Run loop alternates planted and lifted feet and wraps continuously", () => {
  const m = defaultPlayerMotion(),
    a = poseAt(m, "run", 2),
    b = poseAt(m, "run", 6);
  assert.ok(a.footR[2] > a.footL[2] + 4);
  assert.ok(b.footL[2] > b.footR[2] + 4);
  assert.deepEqual(poseAt(m, "run", 0), poseAt(m, "run", 8));
  const before = poseAt(m, "run", 7.999),
    after = poseAt(m, "run", 0);
  assert.ok(
    Math.hypot(...before.handR.map((v, i) => v - after.handR[i])) < 0.02,
  );
});
test("Joint editing preserves other tracks and runtime samples the exact keyed pose", () => {
  const m = defaultPlayerMotion(),
    before = poseAt(m, "run", 3),
    target = [9, 4, 21];
  setJointKey(m, "run", 3, "handR", target);
  assert.deepEqual(poseAt(m, "run", 3).handR, target);
  assert.deepEqual(poseAt(m, "run", 3).footL, before.footL);
  assert.ok(validatePlayerMotion(m));
  assert.deepEqual(descendants(m, "elbowR"), ["elbowR", "handR"]);
});
test("Screen dragging is invertible for all eight facings", () => {
  for (let d = 0; d < 8; d++) {
    const p = projectPoint(screenDelta(5, -7, d), d);
    assert.ok(Math.abs(p.x - 5) < 1e-9);
    assert.ok(Math.abs(p.y + 7) < 1e-9);
  }
});
test("Combat and movement use one deterministic clip selector", () => {
  assert.equal(playerAction({ moving: true }), "run");
  assert.equal(playerAction({ moving: true, dashTime: 0.2 }), "dash");
  assert.equal(playerAction({ attack: 0.2 }), "punch");
  assert.equal(
    playerAction({ attack: 0.2, equipment: { hand1: "sword" } }),
    "slash",
  );
  assert.equal(
    playerAction({ charge: 0.5, equipment: { hand1: "bow" } }),
    "draw",
  );
  assert.equal(playerAction({ blocking: true }), "block");
  assert.equal(playerFrame({ animationAction: "run", playerFrame: 3 }, 100), 3);
  // Explicit legacy model retains its old phase clock; the live player now
  // uses the Captain's twelve-frame run cycle.
  assert.equal(playerFrame({ animationAction: "run", step: 0.13 * 88 }, 0, defaultPlayerMotion()), 8);
});
test("Player packages reject broken topology, nonfinite keys and duplicate frames", () => {
  const m = defaultPlayerMotion();
  assert.ok(validatePlayerMotion(m));
  m.joints.head.parent = "head";
  assert.equal(validatePlayerMotion(m), false);
  const a = defaultPlayerMotion();
  a.clips.run.keys[0].joints.handR[0] = Infinity;
  assert.equal(validatePlayerMotion(a), false);
  const b = defaultPlayerMotion();
  b.clips.run.keys[1].frame = 0;
  assert.equal(validatePlayerMotion(b), false);
});
