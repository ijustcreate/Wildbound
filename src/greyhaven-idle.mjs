import {projectPoint} from './actor-projection.mjs';
import {solveTwoBone} from './ik.mjs';

// Targets are relative to each shoulder. Positive lateral values point away
// from the chest on either arm. The elbow points guide the bend behind the grip.
const freeArm = {hand: [1.1, .7, -8.55], elbow: [.55, -1.7, -4.25]};
const idleArms = {
  mim: {L: freeArm, R: {hand: [2.45, 2.15, -7.95], elbow: [1.15, -1.5, -4.2]}},
  ector: {L: freeArm, R: {hand: [.2, 4.45, -6.85], elbow: [1.6, -.75, -4.35]}},
  kay: {L: freeArm, R: {hand: [-.8, 3.9, -7.55], elbow: [1.1, -1.15, -4.25]}},
  robin: {L: {hand: [2.85, 4.65, -6.85], elbow: [1.25, -1.25, -4.25]}, R: freeArm},
  john: {L: freeArm, R: {hand: [3.65, 3.25, -6.8], elbow: [2.1, -1.4, -4.05]}},
  marian: {L: freeArm, R: {hand: [-1.35, 3.95, -7.35], elbow: [.65, -1.3, -4.1]}},
};

export function greyhavenIdleWeight(actor, action) {
  if (!idleArms[actor.greyhavenCostume] || !(actor.hp > 0) || actor.rigOverride || actor.layerPreview ||
      actor.greyhavenStaffDuel || actor.broomMount || actor.trainRide?.seat || actor.swimming ||
      actor.tradeGesture || actor.shoulderBroom || actor.attack > 0 || actor.charge > 0 || actor.bowAiming || actor.blocking) return 0;
  const transition = actor.locomotionTransition;
  const t = transition ? Math.max(0, Math.min(1, transition.weight)) : 1;
  const blend = t * t * (3 - 2 * t);
  if (action === 'idle' && !actor.moving) return blend;
  if ((action === 'walk' || action === 'run') && transition?.action === 'idle') return 1 - blend;
  return 0;
}

const distance = (a, b) => Math.hypot(...a.map((value, index) => value - b[index]));

export function poseGreyhavenIdleArms(pose, model, costume, weight) {
  fitIdleArms(pose,model,idleArms[costume],weight);
}

export function fitIdleArms(pose,model,arms,weight){
  for (const [side, target] of Object.entries(arms)) {
    const shoulderName = 'shoulder' + side, elbowName = 'elbow' + side, handName = 'hand' + side;
    const chain = Object.values(model.ik || {}).find(ik => ik?.end === handName && ik.root === shoulderName && ik.mid === elbowName);
    if (chain?.enabled === false || model.clips.idle.ikDisabled?.includes(handName)) continue;
    const shoulder = pose[shoulderName], elbow = pose[elbowName], hand = pose[handName];
    const lengths = [distance(model.joints[shoulderName].position, model.joints[elbowName].position),
      distance(model.joints[elbowName].position, model.joints[handName].position)];
    const scale = (lengths[0] + lengths[1]) / 8.9;
    const sideSign = side === 'L' ? -1 : 1;
    const offset = ([x, y, z]) => [shoulder[0] + x * sideSign * scale, shoulder[1] + y * scale, shoulder[2] + z * scale];
    const mix = (current, next) => current.map((value, index) => value + (next[index] - value) * weight);
    const arm = solveTwoBone(shoulder, mix(elbow, offset(target.elbow)), hand, mix(hand, offset(target.hand)), lengths, chain?.bend);
    pose[elbowName] = arm.mid;
    pose[handName] = arm.end;
  }
}

export function greyhavenIdleBow(hand, direction, length) {
  const scale = length / 10;
  const tip = (x, z) => {
    const point = projectPoint([x * scale, 2.7, z * scale], direction);
    return {x: hand.x + point.x, y: hand.y + point.y};
  };
  return {top: tip(-5.8, 10.6), mid: hand, bottom: tip(1.1, -10)};
}
