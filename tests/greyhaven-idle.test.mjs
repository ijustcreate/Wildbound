import assert from 'node:assert/strict';
import test from 'node:test';
import {EXPLORER_PRESET} from '../src/appearance.mjs';
import {GREYHAVEN_CAST} from '../src/greyhaven-cast.mjs';
import {greyhavenOutlawActor, greyhavenOutlawProfiles, startGreyhavenOutlaw} from '../src/greyhaven-outlaws.mjs';
import {
  bowHandleWorld, defaultNativePlayerMotion, directionVector, drawPlayer, heldItemWorld,
  playerPose, playerRenderPose, poseAt, wandTipWorld,
} from '../src/player-motion.mjs';

const model = defaultNativePlayerMotion();
const cast = ['mim', 'ector', 'kay', 'robin', 'little-john', 'marian'];
const sides = ['L', 'R'];
const [robinProfile, johnProfile] = greyhavenOutlawProfiles;
const idleFrames = [0, .37, .81].map(fraction => fraction * model.clips.idle.length);
const time = .34;
const size = 43;

function facing(direction) {
  const [faceX, faceY] = directionVector(direction);
  return {faceX, faceY};
}

function character(name, direction = 0) {
  return {...GREYHAVEN_CAST.find(actor => actor.id === 'greyhaven-' + name), hp: 100, groundHeight: 3,
    x: 40, y: 80, ...facing(direction)};
}

const withoutCostume = actor => ({...actor, greyhavenCostume: undefined});
const samplePose = actor => playerPose(actor, time, model);
const lengthBetween = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));

function close(a, b, label) {
  assert.ok(Math.abs(a - b) < 1e-6, `${label}: ${a} differs from ${b}`);
}

function samePose(actual, expected, label) {
  for (const [joint, point] of Object.entries(actual)) close(lengthBetween(point, expected[joint]), 0, `${label}, ${joint}`);
}

function visiblePixels(actor) {
  const pixels = [];
  const context = new Proxy({
    __legacyHumanoid: false,
    fillRect(x, y, w, h) { pixels.push({color: this.fillStyle, x, y, w, h}); },
  }, {get: (target, key) => target[key] ?? (() => {})});
  return {points: drawPlayer(context, actor, time, model), pixels};
}

function worldFromLocal(actor, point) {
  return {x: actor.x + point.x * size / 48,
    y: actor.y - (actor.groundHeight || 0) - (actor.jumpHeight || 0) + point.y * size / 48};
}

function visit(profile) {
  const p = {id: 1, kind: 'player', sprite: 'explorer-teal', hp: 10, maxHp: 10, isPlayer: true,
    device: 'keyboard', x: profile.x, y: profile.y + 15, ...facing(0), equipment: {hand1: 'sword'}, inventory: []};
  const g = {players: [p], trainTest: {design: {wildLands: true, activeRoom: null}}, time: 0, effects: []};
  assert.equal(startGreyhavenOutlaw(g, p, profile.id), true);
  return {g, p};
}

test('All six Greyhaven idle arm silhouettes preserve joint lengths, head, torso and planted feet', () => {
  for (const name of cast) for (let direction = 0; direction < 8; direction++) for (const playerFrame of idleFrames) {
    const actor = {...character(name, direction), playerFrame};
    const pose = samplePose(actor), ordinary = samplePose(withoutCostume(actor));
    const label = `${name}, facing ${direction}, frame ${playerFrame}`;
    assert.deepEqual(playerRenderPose(actor, time, model), pose, label);
    for (const [name, point] of Object.entries(pose)) {
      if (!/^(shoulder|elbow|hand)[LR]$/.test(name)) close(lengthBetween(point, ordinary[name]), 0, `${label}, ${name}`);
    }
    assert.ok(sides.some(side => lengthBetween(pose['hand' + side], ordinary['hand' + side]) > .25), label);
    for (const side of sides) {
      const shoulder = 'shoulder' + side, elbow = 'elbow' + side, hand = 'hand' + side;
      close(lengthBetween(pose[shoulder], pose[elbow]), lengthBetween(model.joints[shoulder].position, model.joints[elbow].position), `${label}, upper arm ${side}`);
      close(lengthBetween(pose[elbow], pose[hand]), lengthBetween(model.joints[elbow].position, model.joints[hand].position), `${label}, forearm ${side}`);
      assert.ok(pose[hand][2] < pose[shoulder][2] - 3, `${label}, resting hand below shoulder ${side}`);
    }
  }
});

test('Stock idle fits both arm segments while active clips, seats, and staff duels keep their pose paths', () => {
  const {g, p} = visit(johnProfile);
  const actualDuelist = greyhavenOutlawActor(g, p);
  assert.equal(actualDuelist.greyhavenStaffDuel, true);
  for (let direction = 0; direction < 8; direction++) {
    const stock = {kind: 'player', sprite: 'explorer-teal', hp: 100, appearance: EXPLORER_PRESET,
      stockExplorerPreview: true, ...facing(direction), animationAction: 'idle', playerFrame: idleFrames[1]};
    const idle = poseAt(model, 'idle', stock.playerFrame);
    const fitted = samplePose(stock);
    for (const [joint, point] of Object.entries(fitted)) {
      if (!/^(elbow|hand)[LR]$/.test(joint)) close(lengthBetween(point, idle[joint]), 0, `stock facing ${direction}, ${joint}`);
    }
    for (const side of sides) {
      const shoulder = 'shoulder' + side, elbow = 'elbow' + side, hand = 'hand' + side;
      close(lengthBetween(fitted[shoulder], fitted[elbow]), 1.075 * lengthBetween(idle[shoulder], idle[elbow]), `stock upper arm ${side}`);
      close(lengthBetween(fitted[elbow], fitted[hand]), 1.16 * lengthBetween(idle[elbow], idle[hand]), `stock forearm ${side}`);
    }
    const examples = [
      {...character('mim', direction), animationAction: 'cast', playerFrame: 3},
      {...character('kay', direction), animationAction: 'broom_ride', playerFrame: 3},
      {...character('ector', direction), animationAction: 'train_sit', playerFrame: 2, trainRide: {seat: 'test-seat'}},
      {...character('marian', direction), animationAction: 'run', playerFrame: 3},
      {...character('little-john', direction), swimming: true},
      {...actualDuelist, ...facing(direction), animationAction: 'idle'},
      {...actualDuelist, ...facing(direction), animationAction: 'block'},
      {...actualDuelist, ...facing(direction), animationAction: 'slash'},
    ];
    for (const actor of examples) {
      assert.deepEqual(samplePose(actor), samplePose(withoutCostume(actor)), `${actor.greyhavenCostume} ${actor.animationAction || 'swimming'} facing ${direction}`);
    }
  }
});

test('Mim’s visible wand tip and held origin agree with the world anchors while resting or casting', () => {
  const offsets = (actor, points) => {
    const origin = heldItemWorld(actor, 'hand1', time, model, size);
    assert.deepEqual(origin, worldFromLocal(actor, points.handR));
    const tip = wandTipWorld(actor, 'hand1', time, model, size);
    return {tip, x: tip.x - origin.x, y: tip.y - origin.y};
  };
  for (let direction = 0; direction < 8; direction++) for (const animationAction of ['idle', 'cast']) {
    const actor = {...character('mim', direction), animationAction, playerFrame: 3};
    const {points, pixels} = visiblePixels(actor);
    const {tip, x, y} = offsets(actor, points);
    const origin = worldFromLocal(actor, {x: 0, y: 0});
    const localX = (tip.x - origin.x) * 48 / size;
    const localY = (tip.y - origin.y) * 48 / size;
    const caption = `Mim ${animationAction}, facing ${direction}`;
    assert.ok(pixels.some(pixel => pixel.color === '#e0d4ad' && Math.abs(pixel.x - localX) <= .500001 &&
      Math.abs(pixel.y - localY) <= .500001), caption);
    if (animationAction === 'idle') {
      const generic = withoutCostume(actor), plain = offsets(generic, visiblePixels(generic).points);
      assert.ok(Math.hypot(x - plain.x, y - plain.y) > .5, `${caption}, resting wand angle`);
    }
  }
});

test('Robin’s borrowed bow uses the visible left grip and blends from his distinct rest to the normal aim', () => {
  const {g, p} = visit(robinProfile);
  assert.deepEqual(p.equipment, {hand1: 'sword'});
  let angledRestViews = 0;
  for (let direction = 0; direction < 8; direction++) {
    const borrower = greyhavenOutlawActor(g, {...p, ...facing(direction), groundHeight: 3});
    assert.equal(borrower.greyhavenCostume, 'robin');
    assert.equal(borrower.equipment.hand1, 'bow');
    const idle = {...borrower, playerFrame: 0, bowAimBlend: 0};
    const aim = {...borrower, charge: .7, bowAiming: true, playerFrame: 0};
    const low = samplePose({...aim, bowAimBlend: 0});
    const high = samplePose({...aim, bowAimBlend: 1});
    const halfway = samplePose({...aim, bowAimBlend: .5});
    samePose(low, samplePose(idle), `idle end of the bow blend facing ${direction}`);
    samePose(high, samplePose(withoutCostume({...aim, bowAimBlend: 1})), `aimed end of the bow blend facing ${direction}`);
    for (const hand of ['handL', 'handR']) for (let i = 0; i < 3; i++) {
      close(halfway[hand][i], (low[hand][i] + high[hand][i]) / 2, `${hand} blends in facing ${direction}`);
    }
    for (const actor of [idle, {...aim, bowAimBlend: 1}]) {
      const {points, pixels} = visiblePixels(actor);
      const grip = points.handL;
      assert.deepEqual(bowHandleWorld(actor, time, model, size), worldFromLocal(actor, grip));
      assert.ok(pixels.some(pixel => pixel.color === '#3f4140' && pixel.x === Math.round(grip.x) - 1 && pixel.y === Math.round(grip.y) - 2), `bow grip facing ${direction}`);
    }
    const bowNocks = actor => {
      const {points, pixels} = visiblePixels(actor);
      return pixels.filter(pixel => pixel.color === '#ecd7a3').map(pixel => [pixel.x - Math.round(points.handL.x), pixel.y - Math.round(points.handL.y)]);
    };
    const restNocks = bowNocks(idle), plainNocks = bowNocks(withoutCostume(idle));
    assert.ok(restNocks.length && plainNocks.length, `bow nocks facing ${direction}`);
    if (JSON.stringify(restNocks) !== JSON.stringify(plainNocks)) angledRestViews++;
  }
  assert.ok(angledRestViews >= 4, 'Robin has his own bow silhouette across the idle turn');
});
