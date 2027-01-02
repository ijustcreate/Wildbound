import {poseAt} from './player-motion.mjs';
import {ikChain, solveTwoBone} from './ik.mjs';
import {companionVisualActor} from './companion-locomotion.mjs';

const TAU = Math.PI * 2;
const sides = ['L', 'R'];
const joints = {
  pelvis: {parent: '', position: [0, -8, 15]},
  chest: {parent: 'pelvis', position: [0, 6, 17]},
  neck: {parent: 'chest', position: [0, 10, 22]},
  head: {parent: 'neck', position: [0, 14, 34.5]},
  muzzle: {parent: 'head', position: [0, 20, 33.5]},
  nose: {parent: 'muzzle', position: [0, 24, 35.5]},
  jaw: {parent: 'head', position: [0, 17, 30.5]},
  tag: {parent: 'neck', position: [0, 13, 18]},
  tailBase: {parent: 'pelvis', position: [0, -15, 17]},
  tailMid: {parent: 'tailBase', position: [0, -22, 20]},
  tailTip: {parent: 'tailMid', position: [0, -24, 27]},
};

for (const [side, sign] of [['L', -1], ['R', 1]]) {
  joints[`eye${side}`] = {parent: 'head', position: [sign * 2.6, 17, 37.1]};
  joints[`ear${side}`] = {parent: 'head', position: [sign * 3.1, 12.5, 37.5]};
  joints[`earTip${side}`] = {parent: `ear${side}`, position: [sign * 4.1, 11.5, 43.5]};
  joints[`shoulder${side}`] = {parent: 'chest', position: [sign * 4, 5, 15]};
  joints[`elbow${side}`] = {parent: `shoulder${side}`, position: [sign * 4, 6, 8]};
  joints[`frontPaw${side}`] = {parent: `elbow${side}`, position: [sign * 4, 8, 1]};
  joints[`hip${side}`] = {parent: 'pelvis', position: [sign * 4, -10, 14]};
  joints[`knee${side}`] = {parent: `hip${side}`, position: [sign * 4, -8, 8]};
  joints[`hock${side}`] = {parent: `knee${side}`, position: [sign * 4, -13, 4]};
  joints[`rearPaw${side}`] = {parent: `hock${side}`, position: [sign * 4, -11, 1]};
}

const rest = Object.fromEntries(Object.entries(joints).map(([name, joint]) => [name, joint.position]));
const offset = ([x, y, z], dx, dy, dz) => [x + dx, y + dy, z + dz];
const delta = (a, b) => a.map((value, i) => value - b[i]);
const length = (a, b) => Math.hypot(...delta(a, b));
const frontLengths = [length(rest.shoulderL, rest.elbowL), length(rest.elbowL, rest.frontPawL)];
const hindLengths = [length(rest.hipL, rest.kneeL), length(rest.kneeL, rest.hockL)];
const seatHockHeight = 0.57;
const seatHockReach = -Math.sqrt(length(rest.hockL, rest.rearPawL) ** 2 - seatHockHeight ** 2);

function setLegs(pose, side, front, rear, hockOffset) {
  const shoulder = pose[`shoulder${side}`];
  const forelimb = solveTwoBone(shoulder, offset(shoulder, 0, -1, 0), front, front, frontLengths);
  pose[`elbow${side}`] = forelimb.mid;
  pose[`frontPaw${side}`] = forelimb.end;

  const hip = pose[`hip${side}`];
  const hock = offset(rear, 0, hockOffset[0], hockOffset[1]);
  const hindlimb = solveTwoBone(hip, offset(hip, 0, 1, 0), hock, hock, hindLengths);
  pose[`knee${side}`] = hindlimb.mid;
  pose[`hock${side}`] = hindlimb.end;
  pose[`rearPaw${side}`] = offset(hindlimb.end, 0, -hockOffset[0], -hockOffset[1]);
}

const faceParts = ['head', 'muzzle', 'nose', 'jaw', 'eyeL', 'eyeR', 'earL', 'earR', 'earTipL', 'earTipR'];
function setHead(pose, pitch) {
  const [x, y, z] = pose.neck;
  const cosine = Math.cos(pitch);
  const sine = Math.sin(pitch);
  for (const part of faceParts) {
    const [side, forward, up] = delta(rest[part], rest.neck);
    pose[part] = [x + side, y + forward * cosine - up * sine, z + forward * sine + up * cosine];
  }
}

function setTail(pose, swing, tipSwing) {
  let parent = 'tailBase';
  for (const [part, angle] of [['tailMid', swing], ['tailTip', tipSwing]]) {
    const [, forward, up] = delta(rest[part], rest[parent]);
    pose[part] = offset(pose[parent], -forward * Math.sin(angle), forward * Math.cos(angle), up);
    parent = part;
  }
}

// Phase offsets are front left/right, then rear left/right.
const gaits = {
  walk: {cycle: 0.95, stance: 0.73, reach: 2.6, lift: 2.7, phases: [0, 0.5, 0.24, 0.74]},
  trot: {cycle: 0.62, stance: 0.59, reach: 3.05, lift: 3.4, phases: [0, 0.5, 0.5, 0]},
  run: {cycle: 0.55, stance: 0.32, reach: 4.8, lift: 4.9, phases: [0, 0.09, 0.50, 0.60]},
};

function step(phase, stance, reach, lift) {
  const progress = phase % 1;
  if (progress < stance) return [reach * (1 - 2 * progress / stance), 0];
  const swing = (progress - stance) / (1 - stance);
  return [-reach * Math.cos(Math.PI * swing), lift * Math.sin(Math.PI * swing) ** 2];
}

function stridePose(phase, action) {
  const {stance, reach, lift, phases} = gaits[action];
  const angle = phase * TAU;
  const run = action === 'run';
  const bounce = run ? Math.sin(angle - 0.75) * 1.2 : Math.sin(angle * 2) * 0.28;
  const pitch = run ? Math.cos(angle) * 1.1 : Math.cos(angle * 2) * 0.25;
  const level = bounce - (run ? 1.75 : 0.7);
  const pose = {...rest};
  pose.pelvis = offset(rest.pelvis, 0, 0, level - pitch);
  pose.chest = offset(rest.chest, 0, 0.45, level + pitch);
  pose.neck = offset(rest.neck, 0, 0.6, level + pitch * 0.65);
  pose.tag = offset(rest.tag, 0, 0.6, level + pitch * 0.65);
  pose.tailBase = offset(rest.tailBase, 0, 0, level - pitch);
  setHead(pose, run ? -0.12 + pitch * 0.08 : -0.04 + pitch * 0.05);
  setTail(pose, Math.sin(angle) * 0.13, Math.sin(angle - 0.5) * 0.23);

  for (const [index, side] of sides.entries()) {
    pose[`shoulder${side}`] = offset(rest[`shoulder${side}`], 0, 0.45, level + pitch);
    pose[`hip${side}`] = offset(rest[`hip${side}`], 0, 0, level - pitch);
    const [frontY, frontZ] = step(phase + phases[index], stance, reach, lift);
    const [rearY, rearZ] = step(phase + phases[index + 2], stance, reach, lift * 0.9);
    const front = offset(rest[`frontPaw${side}`], 0, frontY - 1, frontZ);
    const rear = offset(rest[`rearPaw${side}`], 0, rearY, rearZ);
    setLegs(pose, side, front, rear, [-2, 3]);
  }
  return pose;
}

function strafePose(phase, direction) {
  const angle = phase * TAU;
  const lean = direction * (.65 + .55 * Math.cos(angle * 2));
  const rise = -.95 + Math.sin(angle * 2) * .38;
  const pose = {...rest};
  for (const joint of ['pelvis', 'chest', 'neck', 'tag', 'tailBase']) {
    pose[joint] = offset(rest[joint], lean, 0, rise);
  }
  setHead(pose, .04);
  setTail(pose, -lean * .2, -lean * .27);
  for (const [index, side] of sides.entries()) {
    const stagger = (direction < 0 ? index : 1 - index) * .5;
    const [frontX, frontZ] = step(phase + stagger, .64, 3.3, 3.2);
    const [rearX, rearZ] = step(phase + stagger + .22, .65, 2.7, 2.6);
    pose[`shoulder${side}`] = offset(rest[`shoulder${side}`], lean, 0, rise);
    pose[`hip${side}`] = offset(rest[`hip${side}`], lean, 0, rise);
    const front = offset(rest[`frontPaw${side}`], direction * frontX, -.8, frontZ);
    const rear = offset(rest[`rearPaw${side}`], direction * rearX, 0, rearZ);
    setLegs(pose, side, front, rear, [-2, 3]);
  }
  return pose;
}

function swimmingPose(phase, forward, side) {
  const angle = phase * TAU;
  const effort = Math.abs(forward) + Math.abs(side);
  const bob = Math.sin(angle * 2) * (.5 + .3 * effort);
  const roll = Math.cos(angle) * (.55 + .45 * effort);
  const lean = side * 1.2 + roll * .76;
  const rise = 1 + bob;
  const pose = {...rest};
  pose.pelvis = offset(rest.pelvis, lean * .6, 0, -1 + bob);
  pose.chest = offset(rest.chest, lean, forward * .7, rise);
  pose.neck = offset(rest.neck, lean, forward, rise + 1.5);
  pose.tag = offset(rest.tag, lean, forward, rise + 1.5);
  pose.tailBase = offset(rest.tailBase, lean * .6, 0, -1 + bob);
  setHead(pose, .12 + .06 * Math.cos(angle));
  setTail(pose, roll * .29 - side * .24, roll * .33 - side * .32);
  for (const [index, leg] of sides.entries()) {
    const paddle = angle + index * Math.PI;
    const reach = Math.cos(paddle);
    const scoop = Math.sin(paddle);
    pose[`shoulder${leg}`] = offset(rest[`shoulder${leg}`], lean, forward * .7, rise);
    pose[`hip${leg}`] = offset(rest[`hip${leg}`], lean * .6, 0, -1 + bob);
    const front = offset(rest[`frontPaw${leg}`], side * reach * 3.5, forward * reach * 4.1, 4 + scoop * 2.9);
    const rear = offset(rest[`rearPaw${leg}`], side * scoop * -2.6, forward * scoop * -2.6, 2.9 + reach * 1.75);
    setLegs(pose, leg, front, rear, [-2, 3]);
  }
  return pose;
}

function restingPose(phase, action) {
  const sit = action === 'sit';
  const wag = action === 'wag';
  const angle = phase * TAU;
  const breath = Math.sin(angle) * 0.33;
  const pose = {...rest};
  pose.pelvis = offset(rest.pelvis, 0, sit ? -1 : 0, sit ? -8.5 : breath * 0.25);
  pose.chest = offset(rest.chest, 0, sit ? -1.5 : 0, breath - (sit ? 2 : 0));
  pose.neck = offset(rest.neck, 0, sit ? -1.75 : 0, breath - (sit ? 1.1 : 0));
  pose.tag = offset(rest.tag, 0, sit ? -1.75 : 0, breath - (sit ? 1.1 : 0));
  pose.tailBase = offset(rest.tailBase, 0, sit ? -0.4 : 0, sit ? -7 : breath * 0.25);
  setHead(pose, (sit ? 0.13 : 0.015) + Math.sin(angle - 0.6) * 0.035);
  setTail(pose, Math.sin(angle) * (wag ? 0.55 : 0.12), Math.sin(angle - 0.55) * (wag ? 0.72 : 0.2));

  if (sit) {
    for (const side of sides) {
      pose[`shoulder${side}`] = offset(rest[`shoulder${side}`], 0, -1.5, breath - 2);
      pose[`hip${side}`] = offset(rest[`hip${side}`], 0, -1, -8.5);
      const front = offset(rest[`frontPaw${side}`], 0, -0.5, 0);
      const rear = offset(rest[`rearPaw${side}`], 0, 2, 0);
      setLegs(pose, side, front, rear, [seatHockReach, seatHockHeight]);
    }
  }
  return pose;
}

function bitePose(phase) {
  const lunge = Math.sin(phase * Math.PI) ** 2;
  const pose = {...rest};
  pose.chest = offset(rest.chest, 0, 3.7 * lunge, -2.7 * lunge);
  pose.neck = offset(rest.neck, 0, 6 * lunge, -4 * lunge);
  setHead(pose, -.24 * lunge);
  for (const side of sides) {
    pose[`shoulder${side}`] = offset(rest[`shoulder${side}`], 0, 2 * lunge, -2 * lunge);
    const front = offset(rest[`frontPaw${side}`], 0, 2.4 * lunge, 0);
    setLegs(pose, side, front, rest[`rearPaw${side}`], [-2, 3]);
  }
  return pose;
}

function jumpPose(phase) {
  if (phase === 0 || phase === 1) return rest;
  const swell = (start, end) => phase > start && phase < end
    ? Math.sin(Math.PI * (phase - start) / (end - start)) ** 2 : 0;
  const gather = swell(0, .29), reach = swell(.12, .88), brace = swell(.7, 1);
  const height = -4 * gather - 3.5 * brace;
  const pitch = (1 - 2 * phase) * reach * 3 - brace * .6;
  const frontHeight = height + pitch, rearHeight = height - pitch;
  const pose = {...rest};
  pose.pelvis = offset(rest.pelvis, 0, 0, rearHeight);
  pose.chest = offset(rest.chest, 0, 0, frontHeight);
  pose.neck = offset(rest.neck, 0, reach, frontHeight);
  pose.tag = offset(rest.tag, 0, reach, frontHeight);
  pose.tailBase = offset(rest.tailBase, 0, 0, rearHeight);
  setHead(pose, pitch * .16 - reach * .14);
  setTail(pose, reach * .16, reach * .24);
  for (const [index, side] of sides.entries()) {
    pose[`shoulder${side}`] = offset(rest[`shoulder${side}`], 0, 0, frontHeight);
    pose[`hip${side}`] = offset(rest[`hip${side}`], 0, 0, rearHeight);
    const front = offset(rest[`frontPaw${side}`], 0, (5 - index) * reach - gather, reach * 6);
    const rear = offset(rest[`rearPaw${side}`], 0, (index - 4) * reach + gather * 3, reach * 4);
    setLegs(pose, side, front, rear, [-2, 3]);
  }
  return pose;
}

function groundGesture(amount, {back, frontDrop, rearDrop, pitch}) {
  if (amount === 0) return rest;
  const pose = {...rest};
  pose.pelvis = offset(rest.pelvis, 0, back * amount, -rearDrop * amount);
  pose.chest = offset(rest.chest, 0, back * amount, -frontDrop * amount);
  pose.neck = offset(rest.neck, 0, back * amount, -frontDrop * amount);
  pose.tag = offset(rest.tag, 0, back * amount, -frontDrop * amount);
  pose.tailBase = offset(rest.tailBase, 0, back * amount, -rearDrop * amount);
  setHead(pose, pitch * amount);
  setTail(pose, -.24 * amount, -.3 * amount);
  for (const side of sides) {
    pose[`shoulder${side}`] = offset(rest[`shoulder${side}`], 0, back * amount, -frontDrop * amount);
    pose[`hip${side}`] = offset(rest[`hip${side}`], 0, back * amount, -rearDrop * amount);
    const front = offset(rest[`frontPaw${side}`], 0, frontDrop * amount * .38, 0);
    const rear = offset(rest[`rearPaw${side}`], 0, -rearDrop * amount * .19, 0);
    setLegs(pose, side, front, rear, [-2, 3]);
  }
  return pose;
}

function snackPose(phase) {
  const bow = Math.sin(Math.PI * phase) ** 2;
  const chew = .07 * Math.sin(phase * TAU * 5);
  return groundGesture(bow, {back: -.8, frontDrop: 7, rearDrop: 1.1, pitch: -.95 + chew});
}

// Store original motion as the same per-joint delta keys the native timeline
// reads. A looping clip omits the repeated terminal sample.
function makeClip(cycle, length, sample, loop = true) {
  const frameSpan = loop ? length : length - 1;
  return {
    length,
    fps: frameSpan / cycle,
    loop,
    keys: Array.from({length}, (_, frame) => ({
      frame,
      joints: Object.fromEntries(Object.entries(sample(frame / frameSpan)).map(([name, point]) => [name, delta(point, rest[name])])),
    })),
  };
}

export const MYSTERY_DOG_RIG = {
  version: 1,
  type: 'mystery_dog',
  name: 'Mystery Dog',
  joints,
  palette: {},
  ik: Object.fromEntries(['frontPawL', 'frontPawR', 'hockL', 'hockR'].map(end => [end, ikChain({joints}, end)])),
  clips: {
    idle: makeClip(3.1, 16, phase => restingPose(phase, 'idle')),
    sit: makeClip(3.1, 16, phase => restingPose(phase, 'sit')),
    wag: makeClip(0.74, 16, phase => restingPose(phase, 'wag')),
    walk: makeClip(gaits.walk.cycle, 28, phase => stridePose(phase, 'walk')),
    trot: makeClip(gaits.trot.cycle, 18, phase => stridePose(phase, 'trot')),
    run: makeClip(gaits.run.cycle, 16, phase => stridePose(phase, 'run')),
    strafe_left: makeClip(.72, 20, phase => strafePose(phase, -1)),
    strafe_right: makeClip(.72, 20, phase => strafePose(phase, 1)),
    walk_backwards: makeClip(1.05, 28, phase => stridePose(1 - phase, 'walk')),
    swim_idle: makeClip(1.45, 24, phase => swimmingPose(phase, 0, 0)),
    swim: makeClip(.78, 22, phase => swimmingPose(phase, 1, 0)),
    swim_backwards: makeClip(.94, 22, phase => swimmingPose(phase, -1, 0)),
    swim_left: makeClip(.88, 22, phase => swimmingPose(phase, 0, -1)),
    swim_right: makeClip(.88, 22, phase => swimmingPose(phase, 0, 1)),
    bite: makeClip(.34, 9, bitePose, false),
    jump: makeClip(.54, 15, jumpPose, false),
    hurt: makeClip(.2, 7, phase => groundGesture(Math.sin(phase * Math.PI),
      {back: -4, frontDrop: 2.1, rearDrop: 1.4, pitch: .24}), false),
    downed: makeClip(.45, 12, phase => groundGesture(phase * phase * (3 - 2 * phase),
      {back: -1.5, frontDrop: 11.8, rearDrop: 10.8, pitch: -.81}), false),
    eat: makeClip(1, 21, snackPose, false),
  },
};

function movementDirection(actor) {
  const ahead = actor.moveX * actor.faceX + actor.moveY * actor.faceY;
  const right = actor.moveX * actor.faceY - actor.moveY * actor.faceX;
  if (Math.abs(right) > Math.abs(ahead)) return right > 0 ? 'right' : 'left';
  return ahead < 0 ? 'backwards' : 'forward';
}

function movementClip(actor, animationAction, stride) {
  const {length} = MYSTERY_DOG_RIG.clips[animationAction];
  // Keep the same cycle phase when a change in pace selects another gait.
  const playerFrame = (actor.step || 0) * length / (.13 * stride);
  return {...actor, animationAction, playerFrame, poseTime: undefined};
}

export function mysteryDogVisualActor(actor, {ownerDistance = 0} = {}) {
  if (actor.hp <= 0) {
    const poseTime = actor.downedRemaining == null ? 1 : Math.min(1, (60 - actor.downedRemaining) / .45);
    return {...actor, animationAction: 'downed', playerFrame: undefined, poseTime};
  }
  if (actor.hit > 0) {
    return {...actor, animationAction: 'hurt', playerFrame: undefined, poseTime: Math.max(0, 1 - actor.hit / .2)};
  }
  if (actor.controlledAttack?.nativeAction === 'bite') {
    const {aimX, aimY} = actor.controlledAttack;
    return {...actor, faceX: aimX, faceY: aimY, animationAction: 'bite', playerFrame: undefined};
  }
  const hopProgress = actor.trainPetHop?.progress;
  if (actor.hp > 0 && actor.jumpHeight > 0 && Number.isFinite(hopProgress)) {
    return {...actor, animationAction: 'jump', playerFrame: undefined, poseTime: hopProgress};
  }
  if (actor.attack > 0 || actor.jumpHeight > 0) {
    const action = companionVisualActor(actor, MYSTERY_DOG_RIG);
    if (action.animationAction === 'bite' || action.animationAction === 'jump') return action;
  }
  if (!actor.hunterPet) return actor;
  if (actor.flash > 0 || actor.frozen > 0) {
    return {...actor, animationAction: actor.swimming ? 'swim_idle' : 'idle', playerFrame: undefined, poseTime: undefined};
  }
  if (actor.swimming) {
    if (!actor.moving) return {...actor, animationAction: 'swim_idle', playerFrame: undefined, poseTime: undefined};
    const direction = movementDirection(actor);
    return movementClip(actor, direction === 'forward' ? 'swim' : `swim_${direction}`, 60);
  }
  if (Object.hasOwn(MYSTERY_DOG_RIG.clips, actor.animationAction)) return actor;
  if (actor.moving) {
    const direction = movementDirection(actor);
    if (direction === 'backwards') return movementClip(actor, 'walk_backwards', 90);
    if (direction !== 'forward') return movementClip(actor, `strafe_${direction}`, 90);
    const speed = actor.locomotionSpeed ?? actor.speed ?? 150;
    const action = speed <= 100 ? 'walk' : speed >= 175 || ownerDistance > 105 ? 'run' : 'trot';
    return movementClip(actor, action, 90);
  }
  if (actor.heartTime > 2) {
    return {...actor, animationAction: 'eat', playerFrame: undefined, poseTime: Math.max(0, 3 - actor.heartTime)};
  }
  if (actor.heartTime > 0) return {...actor, animationAction: 'wag'};
  if (actor.ownerIdle >= 5 && ownerDistance < 62) return {...actor, animationAction: 'sit'};
  return {...actor, animationAction: 'idle'};
}

export function sampleMysteryDogPose(actor, time = 0) {
  const {clips} = MYSTERY_DOG_RIG;
  const requested = actor.animationAction || actor.state;
  const action = Object.hasOwn(clips, requested) ? requested
    : !actor.moving ? 'idle' : actor.walking ? 'walk' : 'trot';
  const clip = clips[action];
  if (Number.isFinite(actor.playerFrame)) return poseAt(MYSTERY_DOG_RIG, action, actor.playerFrame);
  const frame = Number.isFinite(actor.poseTime) ? actor.poseTime * (clip.length - 1) : time * clip.fps;
  return poseAt(MYSTERY_DOG_RIG, action, frame);
}
