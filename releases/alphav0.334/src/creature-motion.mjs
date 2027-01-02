import {drawSnareNative} from './snare-native-art.mjs';
import {drawNativeMonkey} from './monkey-native-art.mjs';
import {dragonMotionAction,dragonMotionFrame,dragonRenderPose} from './dragon-native-motion.mjs';
import {drawEarthenGolem,useEarthenGolemArt} from './earthen-golem-pixel-art.mjs';
import {paintWildEye} from './night-wildlife.mjs';
import {requestedCreatureDefaults,upgradeRequestedCreature} from './requested-creature-transfer.mjs';
import {drawDragonPixels} from './dragon-pixels.mjs';
import {drawVineJaws,drawVineLeaf,drawVineRoot,drawVineStem} from './vine-pixel-art.mjs';
import { paintLayers } from "./render-order.mjs";
import {isElementalSpirit,elementalSpiritDefaults,upgradeElementalSpiritRig} from "./elemental-spirit-motion.mjs";
import {drawElementalSpirit} from "./elemental-spirit-art.mjs";
import {
  poseAt,
  projectPoint,
  facingIndex,
  ellipse,
  limb,
  validateMotion,
} from "./player-motion.mjs";

const humanoid = {
  pelvis: ["", 0, -2, 13],
  chest: ["pelvis", 0, 1, 22],
  head: ["chest", 0, 3, 31],
  shoulderL: ["chest", -7, 1, 23],
  elbowL: ["shoulderL", -10, 2, 15],
  handL: ["elbowL", -10, 4, 7],
  shoulderR: ["chest", 7, 1, 23],
  elbowR: ["shoulderR", 10, 2, 15],
  handR: ["elbowR", 10, 4, 7],
  hipL: ["pelvis", -4, -2, 12],
  kneeL: ["hipL", -5, 2, 6],
  footL: ["kneeL", -5, 4, 1],
  hipR: ["pelvis", 4, -2, 12],
  kneeR: ["hipR", 5, 2, 6],
  footR: ["kneeR", 5, 4, 1],
  earL: ["head", -6, 3, 31],
  earR: ["head", 6, 3, 31],
  eyeL: ["head", -2, 8, 32],
  eyeR: ["head", 2, 8, 32],
  muzzle: ["head", 0, 9, 29],
};
const legacyDragonSkeleton = {
  pelvis: ["", 0, -12, 15],
  chest: ["pelvis", 0, 13, 1],
  neck: ["chest", 0, 10, 3],
  head: ["neck", 0, 7, 1],
  snout: ["head", 0, 6, -1],
  jaw: ["head", 0, 5, -3],
  eyeL: ["head", -3, 3, 3],
  eyeR: ["head", 3, 3, 3],
  hornL: ["head", -5, -1, 6],
  hornTipL: ["hornL", -2, -1, 7],
  hornR: ["head", 5, -1, 6],
  hornTipR: ["hornR", 2, -1, 7],
  wingRootL: ["chest", -6, 0, 4],
  wingTipL: ["wingRootL", -18, 3, 14],
  wingFingerL: ["wingRootL", -11, 9, 9],
  wingRootR: ["chest", 6, 0, 4],
  wingTipR: ["wingRootR", 18, 3, 14],
  wingFingerR: ["wingRootR", 11, 9, 9],
  shoulderL: ["chest", -6, 5, -4],
  elbowL: ["shoulderL", -1, 5, -6],
  frontPawL: ["elbowL", -1, 4, -6],
  shoulderR: ["chest", 6, 5, -4],
  elbowR: ["shoulderR", 1, 5, -6],
  frontPawR: ["elbowR", 1, 4, -6],
  hipL: ["pelvis", -6, -3, -2],
  kneeL: ["hipL", -1, -5, -5],
  rearPawL: ["kneeL", -1, -5, -7],
  hipR: ["pelvis", 6, -3, -2],
  kneeR: ["hipR", 1, -5, -5],
  rearPawR: ["kneeR", 1, -5, -7],
  tailBase: ["pelvis", 0, -9, 1],
  tailMid: ["tailBase", 1, -11, 0],
  tailTip: ["tailMid", 1, -11, -1],
};

const skeletons = {
  dragon: {
    pelvis: ["", 0, -10, 16],
    chest: ["pelvis", 0, 9, 20],
    neck: ["chest", 0, 21, 30],
    head: ["neck", 0, 30, 34],
    snout: ["head", 0, 41, 31],
    jaw: ["head", 0, 38, 27],
    eyeL: ["head", -4, 34, 36],
    eyeR: ["head", 4, 34, 36],
    hornL: ["head", -5, 27, 38],
    hornTipL: ["hornL", -9, 18, 47],
    hornR: ["head", 5, 27, 38],
    hornTipR: ["hornR", 9, 18, 47],
    wingRootL: ["chest", -6, 5, 23],
    wingTipL: ["wingRootL", -35, -2, 43],
    wingFingerL: ["wingRootL", -30, -40, 12],
    wingRootR: ["chest", 6, 5, 23],
    wingTipR: ["wingRootR", 35, -2, 43],
    wingFingerR: ["wingRootR", 30, -40, 12],
    shoulderL: ["chest", -8, 11, 18],
    elbowL: ["shoulderL", -11, 15, 9],
    frontPawL: ["elbowL", -11, 21, 1],
    shoulderR: ["chest", 8, 11, 18],
    elbowR: ["shoulderR", 11, 15, 9],
    frontPawR: ["elbowR", 11, 21, 1],
    hipL: ["pelvis", -8, -10, 15],
    kneeL: ["hipL", -12, -17, 8],
    rearPawL: ["kneeL", -12, -11, 1],
    hipR: ["pelvis", 8, -10, 15],
    kneeR: ["hipR", 12, -17, 8],
    rearPawR: ["kneeR", 12, -11, 1],
    tailBase: ["pelvis", 0, -23, 14],
    tailMid: ["tailBase", 5, -39, 12],
    tailTip: ["tailMid", 11, -56, 17],
  },
  fire_elemental: {
    ...humanoid,
    flameCrown: ["head", 0, 2, 46],
    flameL: ["chest", -10, 0, 33],
    flameR: ["chest", 10, 0, 33],
  },
  water_elemental: {
    ...humanoid,
    crest: ["head", 0, 2, 46],
    core: ["chest", 0, 3, 25],
  },
  snake: {
    pelvis: ["", 0, -5, 3],
    ...Object.fromEntries(
      Array.from({ length: 8 }, (_, i) => [
        "segment" + i,
        [i ? "segment" + (i - 1) : "pelvis", 0, -5 - i * 4, 3],
      ]),
    ),
    tailTip: ["segment7", 0, -39, 2],
    neck: ["pelvis", 0, 2, 5],
    head: ["neck", 0, 8, 7],
    jaw: ["head", 0, 10, 5],
    eyeL: ["head", -2.5, 10, 8.5],
    eyeR: ["head", 2.5, 10, 8.5],
    tongue: ["jaw", 0, 16, 5],
  },
  monkey: {
    ...humanoid,
    tailBase: ["pelvis", 0, -8, 15],
    tailMid: ["tailBase", 2, -17, 18],
    tailTip: ["tailMid", 5, -23, 25],
  },
  golem: { ...humanoid },
  vine: {
    pelvis: ["", 0, 0, 1],
    stem1: ["pelvis", 0, 0, 9],
    stem2: ["stem1", 0, 1, 17],
    neck: ["stem2", 0, 3, 25],
    head: ["neck", 0, 5, 32],
    jawTop: ["head", 0, 8, 37],
    jawBottom: ["head", 0, 8, 27],
    leafL: ["stem1", -12, 0, 8],
    leafR: ["stem1", 12, 0, 8],
    eyeL: ["head", -4, 11, 35],
    eyeR: ["head", 4, 11, 35],
  },
  trap: {
    pelvis: ["", 0, 0, 1],
    trigger: ["pelvis", 0, 0, 2],
    hingeL: ["pelvis", -12, 0, 2],
    jawL: ["hingeL", -16, 0, 3],
    hingeR: ["pelvis", 12, 0, 2],
    jawR: ["hingeR", 16, 0, 3],
  },
  beholder: {
    pelvis: ["", 0, 0, 14],
    body: ["pelvis", 0, 0, 22],
    eye: ["body", 0, 7, 28],
    stalk0: ["body", -8, -7, 29], stalk0Tip: ["stalk0", -15, -12, 38],
    stalk1: ["body", -11, 0, 23], stalk1Tip: ["stalk1", -23, -2, 25],
    stalk2: ["body", -8, 8, 18], stalk2Tip: ["stalk2", -20, 12, 15],
    stalk3: ["body", 8, -7, 29], stalk3Tip: ["stalk3", 15, -12, 38],
    stalk4: ["body", 11, 0, 23], stalk4Tip: ["stalk4", 23, -2, 25],
    stalk5: ["body", 8, 8, 18], stalk5Tip: ["stalk5", 20, 12, 15],
    stalk6: ["body", 0, -4, 32], stalk6Tip: ["stalk6", 0, -8, 46],
  },
};
skeletons.lesser_beholder = {pelvis:skeletons.beholder.pelvis,body:skeletons.beholder.body,eye:skeletons.beholder.eye};
for(const [i,v]of [[-12,-7,24,-8,-8,35],[-14,0,25,-12,-1,34],[-10,8,24,-8,10,34],[12,-7,24,8,-8,35],[14,0,25,12,-1,34],[10,8,24,8,10,34]].entries()){
  skeletons.lesser_beholder[`stalk${i}`]=['body',...v.slice(0,3)];skeletons.lesser_beholder[`stalk${i}Tip`]=[`stalk${i}`,...v.slice(3)];
}
const labels = {
  dragon: "Dragon / winged quadruped",
  fire_elemental: "Fire elemental / living flame",
  water_elemental: "Water elemental / living water",
  snake: "Snake / segmented",
  monkey: "Monkey / primate",
  golem: "Golem / stone",
  vine: "Snapping plant / rooted",
  trap: "Trap / mechanism",
  beholder: "Beholder / eyestalk aberration",
  lesser_beholder: "Lesser beholder / eyestalk aberration",
};
const palette = {
  body: "#7b9351",
  shade: "#435e39",
  light: "#b8c879",
  face: "#c6bd79",
  detail: "#e9d58b",
  eye: "#f4dc65",
  outline: "#25372d",
};
const dragonPalette = {
  body: "#c64b35",
  shade: "#71384f",
  light: "#ee8150",
  face: "#e69a56",
  detail: "#f2cc73",
  eye: "#fff073",
  outline: "#302433",
};
const zero = (spec) =>
  Object.fromEntries(Object.keys(spec).map((n) => [n, [0, 0, 0]]));
function makeKeys(kind, action) {
  const spec = skeletons[kind];
  return Array.from({ length: 8 }, (_, frame) => {
    const t = frame / 7,
      a = (frame * Math.PI) / 4,
      j = zero(spec);
    if (kind === "beholder" || kind === "lesser_beholder") {
      const bob = action === "death" ? -t * 7 : Math.sin(a) * (action === "idle" ? 1.2 : 2.4);
      for (const n of Object.keys(spec)) j[n] = [0, 0, bob];
      for (let i = 0; i < (kind==='beholder'?7:6); i++) {
        const phase = a + i * 0.75;
        const idleSway=action==='idle'?1:1.5;
        j[`stalk${i}`] = [Math.sin(phase) * idleSway, Math.cos(phase) * idleSway, bob];
        j[`stalk${i}Tip`] = [
          Math.sin(phase + .5) * (action === "attack" ? 3 : action==='idle'?2.5:1.5),
          Math.cos(phase + .5) * (action==='idle'?2.2:1.5),
          bob + (action === "attack" ? Math.sin(t * Math.PI) * 3 : 0),
        ];
      }
      if (action === "hurt") for (const n of Object.keys(j)) j[n][1] -= (1 - t) * 3;
      if (action === "death") j.eye[2] -= 4 * t;
    } else if (kind === "snake") {
      const coil = ["coil", "windup", "snared"].includes(action),
        strike = action === "strike";
      for (let i = 0; i < 8; i++) {
        const n = "segment" + i,
          phase = a - i * 0.65;
        if (coil) {
          const angle = i * 0.9,
            r = 4 + i * 0.8;
          j[n] = [
            Math.sin(angle) * r,
            Math.cos(angle) * r - 6 - spec[n][2],
            i * 0.25,
          ];
        } else
          j[n] = [
            Math.sin(phase) * (action === "idle" ? 1 : 4),
            0,
            Math.sin(phase) * 0.3,
          ];
      }
      j.tailTip = coil ? [2, 24, 0] : [Math.sin(a - 5.8) * 5, 0, 0];
      const lift = coil ? 5 + t * 3 : 0,
        lunge = strike ? Math.sin(t * Math.PI) * 13 : 0;
      for (const n of ["neck", "head", "jaw", "eyeL", "eyeR", "tongue"])
        j[n] = [Math.sin(a) * 0.5, lunge, lift];
      if (strike) j.jaw[2] -= Math.sin(t * Math.PI) * 2;
      j.tongue[1] += Math.sin(a * 2) * 2;
    } else if (kind === "dragon") {
      const walking = ["walk", "run"].includes(action),
        stride = walking ? (action === "run" ? 5 : 3) : 0,
        bob = walking ? Math.abs(Math.sin(a * 2)) * 1.3 : Math.sin(a) * 0.35,
        tailSweep = ["tailSwipe", "attack"].includes(action)
          ? Math.sin(t * Math.PI * 2) * 32
          : Math.sin(a - 0.6) * 3;
      for (const n of ["pelvis", "chest", "neck", "head"]) j[n][2] = bob;
      for (const [side, phase] of [
        ["L", 0],
        ["R", Math.PI],
      ]) {
        const front = Math.sin(a + phase) * stride,
          rear = Math.sin(a + phase + Math.PI) * stride;
        j["elbow" + side] = [
          0,
          walking ? front * 0.55 : 0,
          Math.max(0, -front) * 1.2,
        ];
        j["frontPaw" + side] = [
          0,
          walking ? front : 0,
          Math.max(0, -front) * 2,
        ];
        j["knee" + side] = [0, walking ? rear * 0.55 : 0, Math.max(0, -rear)];
        j["rearPaw" + side] = [0, walking ? rear : 0, Math.max(0, -rear) * 1.8];
        const flap = Math.sin(a);
        j["wingTip" + side] = [
          0,
          0,
          (action === "idle" ? flap * 1.5 : flap * 5) + bob,
        ];
        j["wingFinger" + side] = [0, 0, flap * 2];
      }
      j.tailMid = [tailSweep * 0.45, 0, bob];
      j.tailTip = [tailSweep, action === "tailSwipe" ? 3 : 0, bob];
      if (["breath", "attack"].includes(action)) {
        const lunge = Math.sin(t * Math.PI);
        j.neck = [0, 4 * lunge, 1.5 * lunge];
        j.head = [0, 6 * lunge, lunge];
        j.jaw = [0, 0, -4 * lunge];
      }
      if (action === "windup") {
        j.head = [0, -2 * t, -t];
        j.tailTip = [Math.sin(t * Math.PI) * 6, 0, 1];
      }
      for (const n of [
        "snout",
        "jaw",
        "eyeL",
        "eyeR",
        "hornL",
        "hornR",
        "hornTipL",
        "hornTipR",
      ])
        j[n] = j[n].map((v, i) => v + j.head[i]);
    } else if (["monkey", "golem", "fire_elemental"].includes(kind)) {
      const moving = ["run", "walk"].includes(action),
        heavy = kind === "golem";
      const bob = moving
        ? Math.cos(a * 2) * (heavy ? 0.7 : 1.2)
        : Math.sin(a) * 0.3;
      for (const n of Object.keys(j)) if (!n.startsWith("foot")) j[n][2] = bob;
      for (const [side, sign] of [
        ["L", 1],
        ["R", -1],
      ]) {
        const stride = moving ? Math.sin(a) * sign * (heavy ? 2.5 : 5) : 0;
        j["foot" + side] = [0, stride, Math.max(0, -stride) * 0.6];
        j["knee" + side] = [0, stride * 0.6, Math.max(0, -stride) * 0.3];
        j["hand" + side] = [0, -stride, Math.max(0, stride) * 0.4 + bob];
        j["elbow" + side] = [0, -stride * 0.5, bob];
        if(action==='grab'){
          const lift=Math.max(0,Math.min(1,(t-.24)/.62)),crouch=Math.sin(Math.min(1,t*3.4)*Math.PI/2)*(1-lift);
          j.pelvis=[0,crouch*4,-crouch*2];
          j["hand"+side]=[sign*-2,crouch*12+lift*2,-crouch*8+lift*28];
          j["elbow"+side]=[0,crouch*5+lift*2,-crouch*4+lift*17];
          j.chest=[0,crouch*4+lift*2,-crouch*3];j.head=[0,crouch*5,-crouch*3];
        } else if(action==='throw'){
          const follow=Math.sin(Math.min(1,t*1.25)*Math.PI/2);
          j["hand"+side]=[sign*-2,2+follow*15,27-follow*31];
          j["elbow"+side]=[0,4+follow*7,16-follow*18];
          j.chest=[0,follow*5,-follow*2];
        } else if (["windup", "slam", "punch"].includes(action)) {
          const raised = action === "windup" ? t : 1 - t;
          j["hand" + side] = [sign * -2, 4 + 5 * (1 - raised), raised * 28];
          j["elbow" + side] = [0, 3, raised * 13];
        }
      }
      if (kind === "fire_elemental") {
        j.flameCrown = [Math.sin(a) * 3, 0, Math.cos(a * 2) * 3];
        j.flameL = [Math.sin(a + 1) * 2, 0, Math.sin(a * 2) * 3];
        j.flameR = [Math.sin(a - 1) * 2, 0, Math.cos(a * 2) * 3];
        if (action === "cast") {
          j.handR = [0, Math.sin(t * Math.PI) * 16, 12];
          j.elbowR = [0, 7, 8];
        }
      }
      if (kind === "monkey") {
        j.tailBase = [0, 0, bob];
        j.tailMid = [Math.sin(a) * 3, 0, bob];
        j.tailTip = [Math.sin(a - 0.7) * 5, 0, bob + Math.cos(a) * 2];
        if (action === "throw") {
          j.handR = [-2, Math.sin(t * Math.PI) * 14 - 5, (1 - t) * 27];
          j.elbowR = [0, Math.sin(t * Math.PI) * 6 - 2, (1 - t) * 10];
        }
      }
      if (action === "hurt")
        for (const n of [
          "chest",
          "head",
          "eyeL",
          "eyeR",
          "earL",
          "earR",
          "muzzle",
        ])
          j[n][1] -= (1 - t) * 4;
    } else if (kind === "vine") {
      const reach =
        action === "bite"
          ? Math.sin(t * Math.PI) * 16
          : action === "windup"
            ? -t * 5
            : Math.sin(a) * 2;
      for (const [n, f] of [
        ["stem1", 0.1],
        ["stem2", 0.35],
        ["neck", 0.7],
        ["head", 1],
        ["jawTop", 1],
        ["jawBottom", 1],
        ["eyeL", 1],
        ["eyeR", 1],
      ])
        j[n] = [
          Math.sin(a) * f * 1.8,
          reach * f,
          action === "bite" ? -Math.sin(t * Math.PI) * 7 * f : 0,
        ];
      const gape =
        action === "windup"
          ? t * 6
          : action === "bite"
            ? t < .6 ? Math.sin(t / .6 * Math.PI / 2) * 6 : Math.max(-2, 6 - (t - .6) * 27)
            : .5 + Math.sin(a) * .8;
      j.jawTop[2] += gape;
      j.jawBottom[2] -= gape;
      j.leafL[2] = Math.sin(a) * 2;
      j.leafR[2] = -Math.sin(a) * 2;
    } else if (kind === "trap") {
      const closed =
        action === "hold"
          ? 1
          : action === "snap"
            ? Math.min(1, t * 2)
            : action === "arm"
              ? 1 - t
              : 0;
      j.jawL = [closed * 13, 0, closed * 11];
      j.jawR = [-closed * 13, 0, closed * 11];
      j.trigger[2] = -closed;
    }
    return { frame, joints: j };
  });
}
export function legacyCreatureMotion(kind) {
  const spec = skeletons[kind];
  if (!spec) throw Error("Unknown creature rig");
  const clips =
    kind === "beholder" || kind === "lesser_beholder"
      ? ["idle", "float", "attack", "recover", "hurt", "death"]
      : kind === "fire_elemental"
      ? ["idle", "walk", "run", "cast", "hurt", "snared"]
      : kind === "dragon"
        ? [
            "idle",
            "walk",
            "run",
            "windup",
            "breath",
            "tailSwipe",
            "attack",
            "recover",
            "hurt",
            "snared",
          ]
        : kind === "snake"
          ? [
              "idle",
              "slither",
              "coil",
              "windup",
              "strike",
              "recover",
              "hurt",
              "snared",
            ]
          : kind === "monkey"
            ? ["idle", "run", "punch", "throw", "recover", "hurt", "snared"]
            : kind === "golem"
              ? ["idle", "walk", "windup", "grab", "throw", "slam", "recover", "hurt", "snared"]
              : kind === "vine"
                ? ["idle", "windup", "bite", "recover", "hurt", "snared"]
                : ["idle", "arm", "snap", "hold"];
  const pal = { ...palette };
  if (kind === "dragon") Object.assign(pal, dragonPalette);
  if (kind === "water_elemental")
    Object.assign(pal, {
      body: "#328b9c",
      shade: "#20556f",
      light: "#55c8d0",
      face: "#9ae7e4",
      detail: "#d4ffff",
      eye: "#eaffff",
    });
  if (kind === "fire_elemental")
    Object.assign(pal, {
      body: "#f87526",
      shade: "#bb3529",
      light: "#ffc64b",
      face: "#ffdd65",
      detail: "#fff3a1",
      eye: "#fffce0",
      outline: "#632530",
    });
  if (kind === "monkey")
    Object.assign(pal, {
      body: "#926044",
      shade: "#5b3c35",
      light: "#c78b5a",
      face: "#e0b475",
      detail: "#d7a575",
    });
  if (kind === "golem")
    Object.assign(pal, {
      body: "#748a80",
      shade: "#354c49",
      light: "#b1c0a7",
      face: "#829990",
      detail: "#d5cb7a",
      eye: "#c6ffca",
      outline: "#26383a",
    });
  if (kind === "vine")
    Object.assign(pal, { face: "#d75c73", detail: "#fff1cd", eye: "#f7d788" });
  if (kind === "trap")
    Object.assign(pal, {
      body: "#839798",
      shade: "#455b60",
      light: "#c2c7aa",
      face: "#bcb88b",
      detail: "#e1dcc1",
    });
  if (kind === "beholder" || kind === "lesser_beholder")
    Object.assign(pal, {
      body: "#667b9b",
      shade: "#3b3155",
      light: "#8da6c2",
      face: "#ffb94e",
      detail: "#f7d878",
      eye: "#fff1b0",
      outline: "#241c36",
    });
  return {
    version: 1,
    type: kind,
    name: labels[kind],
      ...(["dragon","beholder"].includes(kind) ? { artRevision: 2 } : {}),
    joints: Object.fromEntries(
      Object.entries(spec).map(([n, [parent, ...position]]) => [
        n,
        { parent, position },
      ]),
    ),
    palette: pal,
    shape:
      kind === "dragon"
        ? {
            bodyWidth: 8.5,
            headRadius: 6,
            limbWidth: 4.5,
            tailWidth: 5,
            wingSpan: 20,
          }
        : kind === "trap"
          ? { baseRadius: 16, jawWidth: 3, jawLength: 8, triggerRadius: 5 }
          : {
              bodyWidth: kind === "golem" ? 15 : kind === "snake" ? 6 : 8,
              headRadius: kind === "golem" ? 7 : kind === "vine" ? 10 : 5,
              limbWidth: kind === "golem" ? 7 : 3,
              tailWidth: 2.5,
            },
    visibility: Object.fromEntries(
      Object.keys(spec)
        .filter((n) => /^(eye|ear|muzzle|tongue|horn)/.test(n))
        .map((n) => [
          n,
          Array.from(
            { length: 8 },
            (_, d) =>
              !n.startsWith("eye") ||
              (!(d >= 3 && d <= 5) &&
                !(n === "eyeR" && d === 2) &&
                !(n === "eyeL" && d === 6)),
          ),
        ]),
    ),
    clips: Object.fromEntries(
      clips.map((action) => [
        action,
        {
          fps: kind === "golem" ? 8 : 12,
          length: 8,
          loop: [
            "idle",
            "float",
            "breath",
            "tailSwipe",
            "attack",
            "run",
            "walk",
            "slither",
            "coil",
            "snared",
            "hold",
          ].includes(action),
          keys: makeKeys(kind, action),
        },
      ]),
    ),
  };
}
export function defaultCreatureMotion(kind){const m=legacyCreatureMotion(kind);return kind==='dragon'?requestedCreatureDefaults(m):isElementalSpirit(kind)?elementalSpiritDefaults(m,kind):m;}
export const creatureMotions = Object.fromEntries(
  Object.keys(skeletons).map((k) => [k, defaultCreatureMotion(k)]),
);
export function upgradeCreatureMotion(kind, model) {
  const m = kind==='dragon'?upgradeRequestedCreature(model,legacyCreatureMotion(kind)):isElementalSpirit(kind)?upgradeElementalSpiritRig(model,legacyCreatureMotion(kind),defaultCreatureMotion(kind)):structuredClone(model);
  if(kind==='beholder'&&m?.joints&&!m.artRevision){
    const defaults=defaultCreatureMotion(kind),old=[[-12,-7,24,-8,-8,35],[-14,0,25,-12,-1,34],[-10,8,24,-8,10,34],[12,-7,24,8,-8,35],[14,0,25,12,-1,34],[10,8,24,8,10,34]];
    for(let i=0;i<6;i++)for(const [name,position] of [[`stalk${i}`,old[i].slice(0,3)],[`stalk${i}Tip`,old[i].slice(3)]]){
      if(JSON.stringify(m.joints[name]?.position)===JSON.stringify(position))m.joints[name]=structuredClone(defaults.joints[name]);
    }
    for(const name of ['stalk6','stalk6Tip'])if(!m.joints[name]){
      m.joints[name]=structuredClone(defaults.joints[name]);
      for(const [action,clip] of Object.entries(m.clips||{}))for(const key of clip.keys||[]){const source=defaults.clips[action]?.keys.find(k=>k.frame===key.frame);if(source&&!key.joints[name])key.joints[name]=structuredClone(source.joints[name]);}
    }
    m.artRevision=2;
  }
  if(kind==='golem'&&m?.clips){
    const defaults=defaultCreatureMotion(kind);
    for(const action of ['grab','throw'])if(!m.clips[action])m.clips[action]=structuredClone(defaults.clips[action]);
  }
  if (kind === "dragon" && m && !m.artRevision && m.joints) {
    for (const [name, [, ...oldPosition]] of Object.entries(
      legacyDragonSkeleton,
    )) {
      const position = m.joints[name]?.position;
      if (Array.isArray(position))
        m.joints[name].position = position.map(
          (v, i) => v - oldPosition[i] + defaultCreatureMotion(kind).joints[name].position[i],
        );
    }
    if (m.shape?.bodyWidth === 10) m.shape.bodyWidth = 8.5;
    if (m.shape?.limbWidth === 3) m.shape.limbWidth = 4.5;
    m.artRevision = 2;
    m.motionDonorRevision=1;
  }
  if(kind==='dragon'&&m.clips){const def=defaultCreatureMotion(kind);for(const[name,clip]of Object.entries(def.clips))m.clips[name]??=structuredClone(clip);}
  return m;
}
export function validateCreatureMotion(kind, m) {
  m = upgradeCreatureMotion(kind, m);
  const def = defaultCreatureMotion(kind);
  return (
    m?.type === kind &&
    validateMotion(m, def) &&
    Object.keys(def.visibility).every(
      (n) =>
        Array.isArray(m.visibility?.[n]) &&
        m.visibility[n].length === 8 &&
        m.visibility[n].every((v) => typeof v === "boolean"),
    )
  );
}
export function replaceCreatureMotion(kind, m) {
  if (!validateCreatureMotion(kind, m))
    throw Error("Invalid " + kind + " rig. Nothing imported.");
  Object.assign(creatureMotions[kind], upgradeCreatureMotion(kind, m));
}
export function creatureAction(kind, a) {
  if(kind==='dragon')return dragonMotionAction(a,creatureMotions.dragon);
  if (kind === "beholder" || kind === "lesser_beholder") {
    if (a.hp <= 0 || a.state === "death") return "death";
    if (a.flash > 0 || a.hit > 0) return "hurt";
    if (a.beholderRayTime > 0 || a.attack > 0) return "attack";
    if (a.state === "recover") return "recover";
    return a.moving ? "float" : "idle";
  }
  if (kind === "vine" && a.spitTime > 0) return "bite";
  if(kind==='golem'&&a.state==='rocklift')return 'grab';
  if (["fire_elemental", "water_elemental"].includes(kind)) {
    if (a.animationAction)
      return a.animationAction === "attack" ? "cast" : a.animationAction;
    if (a.hp<=0||a.state==="death") return "death";
    if(a.speciesCombat?.channel&&a.speciesCombat.phase==='active')return 'cast';
    if(a.speciesCombat?.phase==='windup')return 'windup';
    if (a.fireballsAttack > 0) return "cast";
    if(a.frozen>0||a.state==="snared")return "snared";
    if(!a.moving&&a.fireCooldown>0&&a.fireCooldown<.18)return "windup";
    if (a.flash > 0) return "hurt";
    return a.moving ? "run" : "idle";
  }
  if (a.animationAction)
    return a.animationAction === "attack" && kind === "dragon"
      ? "breath"
      : a.animationAction === "run"
        ? kind === "snake"
          ? "slither"
          : kind === "golem"
            ? "walk"
            : kind === "vine"
              ? "idle"
              : a.animationAction
        : a.animationAction;
  if (kind === "trap")
    return a.triggered ? "snap" : a.age < 0.5 ? "arm" : "idle";
  if (a.state === "snared") return "snared";
  if (
    kind === "dragon" &&
    ["breath", "tailSwipe", "rocklift"].includes(a.state)
  )
    return a.state === "rocklift" ? "windup" : a.state;
  if (a.flash > 0 || a.hit > 0) return "hurt";
  if (kind === "monkey" && a.throwTime > 0) return "throw";
  if (a.state === "windup") return "windup";
  if (a.state === "charge") return kind === "snake" ? "strike" : "run";
  if (a.attack > 0)
    return kind === "vine"
      ? "bite"
      : kind === "golem"
        ? "slam"
        : kind === "monkey"
          ? "punch"
          : "strike";
  if (a.state === "recover") return "recover";
  if (a.moving)
    return kind === "snake"
      ? "slither"
      : kind === "golem"
        ? "walk"
        : kind === "monkey"
          ? "run"
          : kind === "dragon"
            ? "run"
            : "idle";
  return "idle";
}
export function creatureFrame(kind, a, time, model = creatureMotions[kind]) {
  const action = creatureAction(kind, a),
    clip = model.clips[action] || model.clips.idle;
  if (Number.isFinite(a.playerFrame)) return a.playerFrame;
  if (Number.isFinite(a.poseTime)) return a.poseTime * (clip.length - 1);
  if(kind==='beholder'||kind==='lesser_beholder'){
    if(action==='attack'&&a.beholderRayTime>0)return Math.max(0,Math.min(1,1-a.beholderRayTime/(a.beholderRayDuration||.78)))*(clip.length-1);
    if(action==='hurt')return Math.max(0,Math.min(1,1-(a.flash||a.hit||0)/.2))*(clip.length-1);
    if(action==='recover'&&a.recovery>0)return Math.max(0,Math.min(1,1-a.recovery/.7))*(clip.length-1);
    if(action==='death')return Math.min(clip.length-1,(a.deathTimer||0)*clip.fps);
    if(action==='float'){
      // The existing bob/sway keys follow actual movement distance.
      if(Number.isFinite(a.step))return a.step/(.13*34)*clip.length;
      return time*clip.fps*Math.max(.3,(a.locomotionSpeed||a.speed||34)/34);
    }
  }
  if(kind==='dragon'){const frame=dragonMotionFrame(a,time,model,action);if(frame!=null)return frame;}
  if(isElementalSpirit(kind)&&model.elementalSpiritRevision){
    const phase=(v,d)=>Math.max(0,Math.min(1,1-v/d))*(clip.length-1);
    if(action==='cast'&&a.speciesCombat?.channel)return 2+Math.sin(time*18)*.7;
    if(action==='windup'&&a.speciesCombat?.phase==='windup')return phase(a.speciesCombat.remaining,a.speciesCombat.duration);
    if(action==='cast'&&a.fireballsAttack>0)return phase(a.fireballsAttack,.45);
    if(action==='windup'&&a.fireCooldown>0)return phase(a.fireCooldown,.18);
    if(action==='hurt'&&a.flash>0)return phase(a.flash,.2);
    if(['run','walk'].includes(action)&&Number.isFinite(a.step))return a.step/11.44*clip.length;
    return time*clip.fps+(clip.loop?(a.id||0)*.73:0);
  }
  if (kind === "trap" && ["snap", "arm"].includes(action))
    return Math.min(7, ((a.age || 0) / 0.5) * 7);
  if (kind === "vine" && a.spitTime > 0)
    return Math.max(0,Math.min(1,(.6-a.spitTime)/.6))*(clip.length-1);
  if (action === "throw") return Math.max(0, 1 - (a.throwTime || 0) / 0.5) * 7;
  if (
    kind === "dragon" &&
    Number.isFinite(a.fireActionTimer) &&
    ["breath", "tailSwipe"].includes(action)
  )
    return (
      Math.max(
        0,
        Math.min(
          1,
          1 - (a.fireActionTimer || 0) / (action === "breath" ? 0.8 : 0.45),
        ),
      ) * 7
    );
  if (["bite", "slam", "punch"].includes(action))
    return Math.max(0, 1 - (a.attack || 0) / 0.34) * 7;
  if (["windup", "strike", "recover"].includes(action))
    return (
      Math.max(
        0,
        Math.min(1, 1 - (a.timer || 0) / (a.motionDuration || 0.65)),
      ) * 7
    );
  if (action === "hurt")
    return Math.max(0, 1 - (a.flash || a.hit || 0) / 0.2) * 7;
  if (["run", "walk", "slither"].includes(action) && a.step !== undefined)
    return (a.step / (0.13 * (kind === "golem" ? 65 : 88))) * 8;
  return time * clip.fps + (a.id || 0) * 0.73;
}
// Scanline rasterization keeps wing and flame edges on the same pixel grid as the rig.
function pixelPolygon(c, points, color) {
  c.fillStyle = color;
  const ys = points.map((p) => p.y);
  for (
    let y = Math.floor(Math.min(...ys));
    y <= Math.ceil(Math.max(...ys));
    y++
  ) {
    const hits = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i],
        b = points[(i + 1) % points.length];
      if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y))
        hits.push(a.x + ((y - a.y) * (b.x - a.x)) / (b.y - a.y));
    }
    hits.sort((a, b) => a - b);
    for (let i = 0; i + 1 < hits.length; i += 2)
      c.fillRect(
        Math.ceil(hits[i]),
        y,
        Math.max(1, Math.floor(hits[i + 1]) - Math.ceil(hits[i]) + 1),
        1,
      );
  }
}
export function drawCreature(
  c,
  actor,
  time,
  model = creatureMotions[actor.kind || actor.sprite],
  suppliedPose = null,
) {
  // The old lesser rig remains readable for save compatibility; active artwork uses the shared current rig.
  if(model.type==='lesser_beholder')return drawCreature(c,actor,time,creatureMotions.beholder);
  const kind = model.type,
    d = facingIndex(actor.faceX, actor.faceY),
    pose =
      suppliedPose ||
      poseAt(
        model,
        creatureAction(kind, actor),
        creatureFrame(kind, actor, time, model),
      );
  if(kind==='golem'&&useEarthenGolemArt(model))return drawEarthenGolem(c,actor,time,model,pose,d,'stone');
  if(isElementalSpirit(kind)&&model.elementalSpiritRevision)return drawElementalSpirit(c,actor,time,model,pose,d);
  if(kind==='dragon'&&model.motionDonorRevision===1)return drawDragonPixels(c,actor,model,suppliedPose?pose:dragonRenderPose(model,pose,actor,time),d);
  if (kind === "beholder" || kind === "lesser_beholder")
    return drawBeholder(c, actor, time, model, pose, d);
  if(kind==='monkey')return drawNativeMonkey(c,actor,time,model,pose,d,creatureAction(kind,actor),creatureFrame(kind,actor,time,model),!!suppliedPose);
  if(kind==='trap'&&!suppliedPose&&!actor.rigOverride)return drawSnareNative(c,actor,time,model,d,creatureAction(kind,actor),creatureFrame(kind,actor,time,model),pose);
  const p = Object.fromEntries(
      Object.entries(pose).map(([n, v]) => [n, projectPoint(v, d)]),
    ),
    pal = kind==='snake'&&actor.snakeVariant==='kingsnake'?{body:'#302a29',shade:'#1b2125',light:'#c2b28a',face:'#786e54',detail:'#f2ddb3',eye:'#d7b96f',outline:'#172022'}:kind==='snake'&&actor.snakeVariant==='rattlesnake'?{body:'#ac8957',shade:'#6d503a',light:'#ddbd81',face:'#c9a570',detail:'#e6c88c',eye:'#e6a84c',outline:'#473829'}:model.palette,
    s = model.shape;
  const visible = (n) => model.visibility[n]?.[d] !== false,
    queue = [],
    add = (depth, fn, id) => queue.push({ depth, fn, id });
  const line = (a, b, width, color) => limb(c, p[a], p[b], width, color);
  const ball = (n, r, color) => {
    if (kind === "golem" && !n.startsWith("eye")) {
      c.fillStyle = color;
      c.fillRect(
        Math.round(p[n].x - r),
        Math.round(p[n].y - r),
        Math.ceil(r * 2),
        Math.ceil(r * 2),
      );
      c.fillStyle = pal.light;
      c.fillRect(
        Math.round(p[n].x - r + 1),
        Math.round(p[n].y - r),
        Math.max(1, Math.ceil(r)),
        1,
      );
    } else ellipse(c, p[n].x, p[n].y, r, r, color);
  };
  if (kind === "dragon") {
    const membrane = (root, tip, finger, anchor) => {
      const r = p[root],
        t = p[tip],
        f = p[finger],
        base = p[anchor];
      const mid = { x: (t.x + f.x) / 2, y: (t.y + f.y) / 2 };
      const notch = (a, b) => ({
        x: a.x * 0.4 + b.x * 0.4 + r.x * 0.2,
        y: a.y * 0.4 + b.y * 0.4 + r.y * 0.2,
      });
      const outline = [
        r,
        t,
        notch(t, mid),
        mid,
        notch(mid, f),
        f,
        notch(f, base),
        base,
      ];
      pixelPolygon(c, outline, pal.outline);
      pixelPolygon(
        c,
        outline.map((q) => ({
          x: r.x + (q.x - r.x) * 0.92,
          y: r.y + (q.y - r.y) * 0.92,
        })),
        pal.shade,
      );
      pixelPolygon(c, [r, t, notch(t, mid), mid], "#aa4146");
      limb(c, r, t, 2.5, pal.body);
      limb(c, r, mid, 1.5, pal.light);
      limb(c, r, f, 1.5, pal.body);
      limb(c, t, { x: t.x, y: t.y - 4 }, 1.5, pal.detail);
    };
    for (const side of ["L", "R"]) add(p["wingRoot"+side].depth - 10, () => {
      membrane("wingRoot"+side,"wingTip"+side,"wingFinger"+side,"pelvis");
    }, "Wing " + side);
    add((p.pelvis.depth + p.tailBase.depth) / 2, () => {
      limb(c, p.pelvis, p.tailBase, s.tailWidth + 2, pal.shade);
      limb(c, p.tailBase, p.tailMid, s.tailWidth, pal.body);
      limb(c, p.tailMid, p.tailTip, Math.max(2, s.tailWidth * 0.55), pal.light);
      const t = p.tailTip;
      c.fillStyle = pal.detail;
      c.beginPath();
      c.moveTo(t.x, t.y - 5);
      c.lineTo(t.x + 4, t.y + 1);
      c.lineTo(t.x, t.y + 6);
      c.lineTo(t.x - 4, t.y + 1);
      c.closePath();
      c.fill();
    }, "Tail");
    for (const side of ["L", "R"]) {
      for (const [first, middle, paw] of [
        ["shoulder" + side, "elbow" + side, "frontPaw" + side],
        ["hip" + side, "knee" + side, "rearPaw" + side],
      ]) {
        const depth = (p[first].depth + p[middle].depth + p[paw].depth) / 3;
        add(depth, () => {
          const legColor = depth < p.pelvis.depth ? pal.shade : pal.body;
          limb(c, p[first], p[middle], s.limbWidth + 1, pal.outline);
          limb(c, p[middle], p[paw], s.limbWidth + 1, pal.outline);
          limb(c, p[first], p[middle], s.limbWidth, legColor);
          limb(c, p[middle], p[paw], s.limbWidth, pal.light);
          ellipse(c, p[paw].x, p[paw].y, 3, 2, pal.face);
          c.fillStyle = pal.detail;
          c.fillRect(Math.round(p[paw].x + 2), Math.round(p[paw].y), 2, 1);
        }, paw);
      }
    }
    add((p.pelvis.depth + p.chest.depth) / 2, () => {
      limb(c, p.pelvis, p.chest, s.bodyWidth * 2.45, pal.outline);
      limb(c, p.pelvis, p.chest, s.bodyWidth * 2.05, pal.body);
      limb(
        c,
        { x: p.pelvis.x - 1, y: p.pelvis.y - 1 },
        { x: p.chest.x - 1, y: p.chest.y - 1 },
        s.bodyWidth * 0.95,
        pal.light,
      );
      limb(c, p.chest, p.neck, 12, pal.outline);
      limb(c, p.chest, p.neck, 9, pal.body);
      for (let n = 0; n < 4; n++) {
        const t = (n + 1) / 5,
          x = p.pelvis.x + (p.chest.x - p.pelvis.x) * t,
          y = p.pelvis.y + (p.chest.y - p.pelvis.y) * t;
        c.fillStyle = n % 2 ? pal.detail : "#f1b760";
        c.fillRect(Math.round(x - 3), Math.round(y - 1), 6, 2);
      }
    }, "Body");
    add(p.chest.depth + 0.1, () => {
      for (const [start, end] of [
        ["tailMid", "tailBase"],
        ["tailBase", "pelvis"],
        ["pelvis", "chest"],
        ["chest", "neck"],
      ]) {
        for (const t of [0.25, 0.75]) {
          const a = p[start],
            b = p[end],
            x = a.x + (b.x - a.x) * t,
            y = a.y + (b.y - a.y) * t;
          pixelPolygon(
            c,
            [
              { x: x - 2, y },
              { x: x + 1, y: y - 5 },
              { x: x + 3, y: y + 1 },
            ],
            pal.detail,
          );
        }
      }
    }, "Neck");
    add(p.head.depth, () => {
      limb(c, p.neck, p.head, 8, pal.outline);
      limb(c, p.neck, p.head, 6, pal.body);
      ellipse(c, p.head.x, p.head.y, 7, 6, pal.outline);
      ellipse(c, p.head.x, p.head.y, 6, 5, pal.face);
      limb(c, p.head, p.snout, 6, pal.body);
      ellipse(c, p.snout.x, p.snout.y, 6, 3.2, pal.light);
      limb(c, p.head, p.jaw, 3, pal.shade);
      for (const side of ["L", "R"]) {
        const horn = p["horn" + side],
          tip = p["hornTip" + side];
        limb(c, horn, tip, 3.5, pal.outline);
        limb(c, horn, tip, 2, pal.detail);
        if (visible("eye" + side)) {
          ellipse(
            c,
            p["eye" + side].x,
            p["eye" + side].y,
            2.1,
            1.6,
            pal.outline,
          );
          c.fillStyle = pal.eye;
          c.fillRect(
            Math.round(p["eye" + side].x),
            Math.round(p["eye" + side].y),
            2,
            2,
          );
          c.fillStyle = pal.outline;
          c.fillRect(
            Math.round(p["eye" + side].x + 1),
            Math.round(p["eye" + side].y),
            1,
            2,
          );
        }
      }
      c.fillStyle = pal.outline;
      c.fillRect(Math.round(p.snout.x - 3), Math.round(p.snout.y - 1), 2, 1);
      c.fillRect(Math.round(p.snout.x + 2), Math.round(p.snout.y - 1), 2, 1);
      c.fillStyle = pal.detail;
      c.fillRect(Math.round(p.jaw.x - 2), Math.round(p.jaw.y), 1, 2);
      c.fillRect(Math.round(p.jaw.x + 2), Math.round(p.jaw.y), 1, 2);
      if (["breath", "attack"].includes(creatureAction(kind, actor))) {
        ellipse(
          c,
          p.snout.x + actor.faceX * 4,
          p.snout.y + actor.faceY * 4,
          4,
          3,
          "#ff7b35",
        );
        ellipse(
          c,
          p.snout.x + actor.faceX * 5,
          p.snout.y + actor.faceY * 5,
          2,
          1.5,
          "#ffe17b",
        );
      }
    }, "Head");
    paintLayers(queue, model, d, c, p);
    return p;
  } else if (["fire_elemental", "water_elemental"].includes(kind)) {
    const phase = creatureFrame(kind, actor, time, model) * 0.78;
    const flame = (base, tip, width) => {
      const height = base.y - tip.y;
      for (const [scale, color] of [
        [1, pal.shade],
        [0.78, pal.body],
        [0.5, pal.light],
        [0.24, pal.detail],
      ]) {
        const w = width * scale;
        pixelPolygon(
          c,
          [
            { x: base.x - w, y: base.y },
            { x: base.x - w, y: base.y - height * 0.35 },
            { x: base.x - w * 0.8, y: base.y - height * 0.7 * scale },
            { x: base.x - w * 0.25, y: base.y - height * 0.45 * scale },
            {
              x: base.x + (tip.x - base.x) * scale,
              y: base.y - height * scale,
            },
            { x: base.x + w * 0.5, y: base.y - height * 0.4 * scale },
            { x: base.x + w, y: base.y - height * 0.55 * scale },
            { x: base.x + w, y: base.y - height * 0.1 },
          ],
          color,
        );
        ellipse(c, base.x, base.y, w, w * 0.5, color);
      }
    };
    for (const side of ["L", "R"]) {
      const foot = p["foot" + side],
        hand = p["hand" + side],
        elbow = p["elbow" + side];
      add(foot.depth, () => {
        limb(c, p["hip" + side], p["knee" + side], 5, pal.body);
        limb(c, p["knee" + side], foot, 4, pal.light);
        flame(foot, { x: foot.x + Math.sin(phase) * 3, y: foot.y - 12 }, 4);
      });
      add(hand.depth, () => {
        limb(c, p["shoulder" + side], elbow, 6, pal.shade);
        limb(c, elbow, hand, 4, pal.body);
        limb(c, elbow, hand, 2, pal.light);
        flame(hand, { x: hand.x + Math.sin(phase + 1) * 3, y: hand.y - 13 }, 5);
      });
    }
    add(p.chest.depth, () => {
      const crown = p.flameCrown || p.crest;
      flame(p.pelvis, crown, 11);
      flame({ x: p.chest.x - 7, y: p.chest.y + 3 }, p.flameL || { x: p.chest.x - 10, y: p.chest.y - 10 }, 5);
      flame({ x: p.chest.x + 7, y: p.chest.y + 3 }, p.flameR || { x: p.chest.x + 10, y: p.chest.y - 10 }, 5);
      flame({ x: p.head.x, y: p.head.y + 3 }, crown, 7);
      for (const side of ["L", "R"])
        if (visible("eye" + side)) {
          const eye = p["eye" + side];
          c.fillStyle = pal.outline;
          c.fillRect(Math.round(eye.x) - 2, Math.round(eye.y) - 1, 4, 3);
          c.fillStyle = pal.eye;
          c.fillRect(Math.round(eye.x) - 1, Math.round(eye.y), 2, 1);
        }
    });
    paintLayers(queue, model, d, c, p);
    for (let i = 0; i < 5; i++) {
      const rise = (((phase * 3 + i * 7) % 27) + 27) % 27;
      c.fillStyle = i % 2 ? pal.light : pal.body;
      c.fillRect(
        Math.round(p.head.x + Math.sin(i * 3 + phase) * 12),
        Math.round(p.head.y - 7 - rise),
        1 + (i % 2),
        2,
      );
    }
    return p;
  } else if (kind === "snake") {
    const chain = [
      "head",
      "neck",
      "pelvis",
      ...Array.from({ length: 8 }, (_, i) => "segment" + i),
      "tailTip",
    ];
    for (let i = 1; i < chain.length; i++) {
      const a = chain[i - 1],
        b = chain[i],
        king=actor.snakeVariant==='kingsnake',rattler=actor.snakeVariant==='rattlesnake',
        w = Math.max(1, s.bodyWidth * (rattler?1.16:king?.94:1) * (1 - i / (chain.length + 1)));
      add((p[a].depth + p[b].depth) / 2, () => {
        // A snake's skull is broad, but its neck pinches in immediately
        // behind it before tapering naturally back to the existing body.
        // Interpolate radial widths along the actual animated joint path.
        if(i<=2){
          const u=p[a],v=p[b],body=s.bodyWidth*(rattler?1.16:king?.94:1);
          const from=body*(i===1?.45:.52),to=body*(i===1?.52:1-2/(chain.length+1));
          const steps=Math.max(1,Math.ceil(Math.hypot(v.x-u.x,v.y-u.y)*2));
          const taper=(extra,color)=>{for(let j=0;j<=steps;j++){const k=j/steps,r=(from+(to-from)*k+extra)/2;ellipse(c,u.x+(v.x-u.x)*k,u.y+(v.y-u.y)*k,r,r,color);}};
          taper(1,pal.outline);
          taper(0,pal.body);
          if(king&&i===2){const dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,m={x:(u.x+v.x)/2,y:(u.y+v.y)/2},half=(from+to)*.21;limb(c,{x:m.x+nx*half,y:m.y+ny*half},{x:m.x-nx*half,y:m.y-ny*half},1,pal.detail);}
          return;
        }
        if(!king&&!rattler){line(a,b,w+1,pal.outline);line(a,b,w,pal.body);ball(b,Math.max(.5,w*.24),pal.light);return;}
        // Both species keep the native eight-direction joint path; markings
        // are anchored to segments and therefore travel with the animal.
        line(a,b,w+1,pal.outline);line(a,b,w,pal.body);
        const u=p[a],v=p[b],m={x:(u.x+v.x)/2,y:(u.y+v.y)/2},dx=v.x-u.x,dy=v.y-u.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
        if(king&&i>1){limb(c,{x:m.x+nx*w*.42,y:m.y+ny*w*.42},{x:m.x-nx*w*.42,y:m.y-ny*w*.42},Math.max(1,w*.26),pal.detail);}
        if(rattler&&i>1&&i<10){const ax=dx/len,ay=dy/len;pixelPolygon(c,[{x:m.x+ax*w*.5,y:m.y+ay*w*.5},{x:m.x+nx*w*.37,y:m.y+ny*w*.37},{x:m.x-ax*w*.5,y:m.y-ay*w*.5},{x:m.x-nx*w*.37,y:m.y-ny*w*.37}],pal.detail);pixelPolygon(c,[{x:m.x+ax*w*.35,y:m.y+ay*w*.35},{x:m.x+nx*w*.22,y:m.y+ny*w*.22},{x:m.x-ax*w*.35,y:m.y-ay*w*.35},{x:m.x-nx*w*.22,y:m.y-ny*w*.22}],pal.shade);}
        if(rattler&&b==='tailTip'){const wag=actor.state==='windup'?Math.sin(time*35)*1.5:0;for(let k=0;k<3;k++){ellipse(c,v.x+(dx/len)*k*1.7+nx*wag,v.y+(dy/len)*k*1.7+ny*wag,Math.max(.9,2.1-k*.4),Math.max(.6,1.5-k*.25),k%2?pal.shade:pal.detail);}}
      });
    }
    add(p.head.depth + 0.01, () => {
      if(actor.snakeVariant==='rattlesnake'){
        const h=p.head,j=p.jaw,dx=j.x-h.x,dy=j.y-h.y,n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n,r=s.headRadius;
        pixelPolygon(c,[{x:h.x+nx*r,y:h.y+ny*r},{x:h.x-nx*r,y:h.y-ny*r},{x:j.x-nx*r*.5,y:j.y-ny*r*.5},{x:j.x+nx*r*.5,y:j.y+ny*r*.5}],pal.outline);
        ball('head',r*.79,pal.body);
      }else{ball('head',s.headRadius+.65,pal.outline);ball('head',s.headRadius,pal.body);}
      const h=p.head,j=p.jaw,dx=j.x-h.x,dy=j.y-h.y,n=Math.hypot(dx,dy)||1,nx=-dy/n,ny=dx/n;
      // A short broad snout, distinct lower jaw and two tiny nostrils. Keep
      // the original skull, pose, tongue and body articulation.
      if(d<3||d>5){
       limb(c,h,j,4.4,pal.outline);limb(c,h,j,3.1,pal.face);
       limb(c,{x:j.x+nx*1.6,y:j.y+ny*1.6},{x:j.x-nx*1.6,y:j.y-ny*1.6},1,pal.light);
       c.fillStyle=pal.outline;for(const t of [-.75,.75])c.fillRect(Math.round(j.x+nx*t+dx/n*.65),Math.round(j.y+ny*t+dy/n*.65),1,1);
       if(visible("tongue"))line("jaw","tongue",1,"#de6e71");
      }else{const v={x:h.x,y:h.y-1};ellipse(c,v.x,v.y,Math.max(1,s.headRadius*.52),Math.max(1,s.headRadius*.38),pal.light);}
    });
  } else if (kind === "vine") {
    add(-100,()=>drawVineRoot(c,p.pelvis));
    for(const [a,b] of [["pelvis","stem1"],["stem1","stem2"],["stem2","neck"],["neck","head"]]){
      add(-90,()=>drawVineStem(c,p[a],p[b],Math.max(3,s.limbWidth+1)));
    }
    for(const leaf of ["leafL","leafR"]){
      add(-80,()=>drawVineLeaf(c,p.stem1,p[leaf]));
    }
    add(p.head.depth,()=>drawVineJaws(c,p,d,s,pal.face,pose));
  } else if (kind === "trap") {
    ellipse(
      c,
      p.pelvis.x,
      p.pelvis.y,
      s.baseRadius,
      s.baseRadius * 0.5,
      pal.shade,
    );
    ellipse(
      c,
      p.trigger.x,
      p.trigger.y,
      s.triggerRadius,
      s.triggerRadius * 0.6,
      pal.face,
    );
    for (const side of ["L", "R"]) {
      const a = p["jaw" + side],
        h = p["hinge" + side];
      limb(c, h, a, s.jawWidth, pal.body);
      ellipse(c, a.x, a.y, s.jawWidth, s.jawLength, pal.light);
      for (let y = -6; y <= 6; y += 4)
        ((c.fillStyle = pal.detail),
          c.fillRect(
            Math.round(a.x + (side === "L" ? 1 : -3)),
            Math.round(a.y + y),
            3,
            2,
          ));
    }
  } else {
    if (kind === "monkey")
      for (const [a, b] of [
        ["pelvis", "tailBase"],
        ["tailBase", "tailMid"],
        ["tailMid", "tailTip"],
      ])
        add((p[a].depth + p[b].depth) / 2, () =>
          line(a, b, s.tailWidth, pal.body),
        );
    for (const side of ["L", "R"])
      for (const chain of [
        ["shoulder", "elbow", "hand"],
        ["hip", "knee", "foot"],
      ]) {
        const [a, b, end] = chain.map((n) => n + side);
        add((p[a].depth + p[end].depth) / 2, () => {
          if(kind==='golem')line(a,end,s.limbWidth+2,pal.outline);
          line(a, b, s.limbWidth, pal.shade);
          line(b, end, s.limbWidth, pal.body);
          ball(
            end,
            s.limbWidth * 0.65,
            kind === "monkey" ? pal.face : pal.light,
          );
        });
      }
    add(p.chest.depth, () => {
      line("pelvis", "chest", s.bodyWidth, pal.body);
      if (kind === "golem") {
        const x=p.chest.x,y=p.chest.y;
        pixelPolygon(c,[{x:x-10,y:y-8},{x:x+8,y:y-7},{x:x+12,y:y+1},{x:x+7,y:y+10},{x:x-9,y:y+9},{x:x-13,y:y+1}],pal.outline);
        pixelPolygon(c,[{x:x-8,y:y-7},{x:x+7,y:y-6},{x:x+10,y:y+1},{x:x+5,y:y+8},{x:x-8,y:y+7},{x:x-10,y:y+1}],pal.body);
        c.fillStyle=pal.light;c.fillRect(Math.round(x-7),Math.round(y-6),8,2);c.fillRect(Math.round(x-10),Math.round(y-3),2,5);
        c.fillStyle=pal.shade;c.fillRect(Math.round(x+4),Math.round(y+2),5,4);c.fillRect(Math.round(x-3),Math.round(y+4),5,2);
        c.fillStyle=pal.detail;c.fillRect(Math.round(x-1),Math.round(y-2),3,2);c.fillRect(Math.round(x+1),Math.round(y),2,2);
      }
    });
    add(p.head.depth, () => {
      for (const n of ["earL", "earR"])
        if (visible(n)) ball(n, kind === "monkey" ? 3 : 2, pal.face);
      ball("head", s.headRadius, pal.body);
      if(kind==='golem'){
        const h=p.head;c.fillStyle=pal.outline;c.fillRect(Math.round(h.x-7),Math.round(h.y-5),14,11);
        c.fillStyle=pal.face;c.fillRect(Math.round(h.x-6),Math.round(h.y-5),12,9);
        c.fillStyle=pal.light;c.fillRect(Math.round(h.x-5),Math.round(h.y-4),7,2);c.fillRect(Math.round(h.x-6),Math.round(h.y-2),2,3);
        c.fillStyle=pal.shade;c.fillRect(Math.round(h.x+3),Math.round(h.y+1),3,3);
      }
      if (!(d >= 3 && d <= 5) && visible("muzzle")) {
        ball("muzzle", kind === "monkey" ? 3.5 : 3, pal.face);
      }
    });
    if (
      kind === "monkey" &&
      creatureAction(kind, actor) === "throw" &&
      creatureFrame(kind, actor, time, model) < 3
    )
      add(100, () => {
        const h = p.handR;
        limb(
          c,
          { x: h.x - 2, y: h.y - 2 },
          { x: h.x + 2, y: h.y - 3 },
          2,
          "#edd66b",
        );
      });
  }
  for (const n of ["eyeL", "eyeR"])
    if (p[n] && visible(n))
      add(p.head.depth + 1, () => {
        if(kind==='snake'&&!actor.nightWildEyes){const v=p[n];c.fillStyle=pal.outline;c.fillRect(Math.round(v.x)-1,Math.round(v.y)-1,3,2);c.fillStyle=pal.eye;c.fillRect(Math.round(v.x),Math.round(v.y)-1,1,1);}else actor.nightWildEyes?paintWildEye(c,actor,p[n].x,p[n].y,pal.eye):ball(n, kind === "golem" ? 1.7 : 1, pal.eye);
      });
  paintLayers(queue, model, d, c, p);
  return p;
}

// All roots and eye tips are native posed joints. Projected depth is the
// true camera-space sphere depth, not a per-facing silhouette offset table.
export function beholderStalkGeometry(pose,d,radius=12,time=0){
 const b=pose.body,ang=d*Math.PI/4,co=Math.cos(ang),si=Math.sin(ang),s=Math.sqrt(.75),out=[];
 const p=projectPoint(b,d);
 const view=v=>{const x=v[0],y=v[1],z=v[2]/s,depth=x*si+y*co;return {x:p.x+x*co-y*si,y:p.y+depth*.5-z*s,z:depth*s+z*.5};};
 const normalize=(v,r)=>{const len=Math.hypot(v[0],v[1],v[2]/s)||1;return v.map(n=>n*r/len);};
 const visible=q=>{const rr=(q.x-p.x)**2+(q.y-p.y)**2;return rr>=radius*radius||q.z>=Math.sqrt(Math.max(0,radius*radius-rr))-1.0;};
 for(let i=0;i<7;i++){
  const base='stalk'+i,tip=base+'Tip';if(!pose[base]||!pose[tip])continue;
  const delta=pose[base].map((v,j)=>v-b[j]),root=normalize(delta,radius*.98);
  const raw=pose[tip].map((v,j)=>v-b[j]);const end=Math.hypot(raw[0],raw[1],raw[2]/s)<radius+5?normalize(raw,radius+5):raw;
  // Outward-stretching curved stems rooted in the orb with a continuous
  // physical path. A subtle time-driven sway follows the editable tips.
  const bow=(i%2?-1:1)*(1.5+.35*Math.sin(time*1.7+i)),side=[-root[1],root[0],0],len=Math.hypot(...side)||1;
  const control=root.map((v,j)=>v+(end[j]-v)*.42+v*.28+side[j]/len*bow);
  const samples=Array.from({length:25},(_,j)=>{const u=j/24,v=1-u,q=view(root.map((n,k)=>v*v*n+2*v*u*control[k]+u*u*end[k]));return {...q,front:visible(q)&&q.z>=-.25};});
  const rootView=samples[0],tipView=samples.at(-1);
  out.push({i,base,tip,root:rootView,end:tipView,samples,front:tipView.front,rootFront:rootView.front});
 }
 return {body:p,radius,stalks:out};
}
function drawBeholder(c, actor, time, model, pose, d) {
 const p=Object.fromEntries(Object.entries(pose).map(([n,v])=>[n,projectPoint(v,d)]));
 const pal={...model.palette,...(actor.beholderPalette||{})},action=creatureAction(model.type,actor),radius=model.type==='lesser_beholder'?9:12;
 const geom=beholderStalkGeometry(pose,d,radius,time),body=geom.body;
 const faceVisible=!(d>=3&&d<=5),angle=d*Math.PI/4,viewScale=Math.max(.2,Math.abs(Math.cos(angle))),
  eye={x:body.x-Math.sin(angle)*radius*.71,y:body.y-radius*.28,depth:body.depth};
 for(const st of geom.stalks){p[st.base]={...p[st.base],x:st.root.x,y:st.root.y,depth:body.depth+st.root.z};p[st.tip]={...p[st.tip],x:st.end.x,y:st.end.y,depth:body.depth+st.end.z};}p.eye=eye;
 const eyeWidth=7*viewScale,rayColor={disintegrate:'#b7ff74',fear:'#df78ff',sleep:'#7ccfff',petrify:'#ffd46b',slow:'#a6a3ff',death:'#ff5269'}[actor.beholderRayType]||'#fff0b0';
 // Paint continuous segments in two depth passes. The far pass is masked by
 // the opaque orb; near stalks overlap forehead/cheek and their own bulbs.
 const queue=[],add=(depth,fn,id,bones)=>queue.push({depth,fn,id,bones});
 const strokeSeg=(a,b,u,col,width)=>{
  const w=Math.max(1,width*(1-u*.30)),n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)*2));c.fillStyle=col;
  for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;c.fillRect(Math.round(x-w/2),Math.round(y-w/2),Math.ceil(w),Math.ceil(w));}
 };
 const stem=(st,front)=>{
  const pts=st.samples;
  for(const [col,w] of [[pal.outline,4.0],[pal.body,2.7],[pal.light,1.1]])for(let i=1;i<pts.length;i++){
   const q=pts[i],a=pts[i-1];if(q.front!==front)continue;
   if(w===1.1)strokeSeg({x:a.x-.55,y:a.y-.65},{x:q.x-.55,y:q.y-.65},i/24,col,w);
   else strokeSeg(a,q,i/24,col,w);
  }
  if(front&&st.rootFront){const q=st.root;ellipse(c,q.x,q.y,2.6,2.1,pal.outline);ellipse(c,q.x-.3,q.y-.4,1.9,1.5,pal.body);}
 };
 const bulb=st=>{
  const q=st.end,i=st.i,far=!st.front,darker=far&&d>=3&&d<=5;
  ellipse(c,q.x,q.y,4.3,4.3,pal.outline);ellipse(c,q.x,q.y,3.2,3.2,darker?pal.body:pal.face);
  if(darker){ellipse(c,q.x-1,q.y-1,1.5,1.1,pal.light);return;}
  const blink=action==='idle'?Math.pow(Math.max(0,Math.cos(time*.78+i*2.13)),34):0;
  if(blink>.22){c.fillStyle=pal.outline;c.fillRect(Math.round(q.x-2),Math.round(q.y),4,1);}
  else{const gx=action==='idle'?Math.round(Math.sin(time*.63+i*1.71)):0,gy=action==='idle'?Math.round(Math.cos(time*.51+i*2.27)*.55):0;c.fillStyle=pal.outline;c.fillRect(Math.round(q.x-1+gx),Math.round(q.y-2+gy),2,4);c.fillStyle=pal.detail;c.fillRect(Math.round(q.x-2+gx),Math.round(q.y-2+gy),1,1);}
 };
 for(const st of geom.stalks){
  add(body.depth-40+st.root.z*.01,()=>stem(st,false),'Stalk '+st.i+' / far',[st.base,st.tip]);
  if(!st.front)add(body.depth-20+st.end.z*.01,()=>bulb(st),'Stalk '+st.i+' / far eye',[st.tip]);
 }
 add(body.depth,()=>{
  ellipse(c,body.x,body.y,radius+2,radius+2,pal.outline);
  ellipse(c,body.x,body.y,radius,radius,pal.shade);
  ellipse(c,body.x-.65,body.y-1.0,radius*.96,radius*.93,pal.body);
  ellipse(c,body.x-3,body.y-4,radius*.56,radius*.35,pal.light);
 },'Orb',['body']);
 add(body.depth+5,()=>{
  if(!faceVisible)return;
  c.save();c.beginPath();c.ellipse(body.x,body.y,radius,radius,0,0,Math.PI*2);c.clip();
  const h=6.7,ew=Math.max(2.3,eyeWidth);
  ellipse(c,eye.x,eye.y,ew+1,h+.8,pal.outline);ellipse(c,eye.x,eye.y,Math.max(1.5,ew-1.15),h-1.4,pal.face);
  const blink=action==='idle'?Math.pow(Math.max(0,Math.cos(time*.78+9.1)),34):0;
  if(blink>.22){c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x-ew*.6),Math.round(eye.y),Math.max(2,Math.round(ew*1.2)),1);}
  else{const gx=action==='idle'?Math.round(Math.sin(time*.63+4.6)*viewScale):0;c.fillStyle=pal.outline;c.fillRect(Math.round(eye.x-1.5+gx),Math.round(eye.y-3.7),Math.max(1,Math.round(2.6*viewScale)),7);c.fillStyle=pal.detail;c.fillRect(Math.round(eye.x-2+gx),Math.round(eye.y-2.5),Math.max(1,Math.round(1.7*viewScale)),2);}
  const mouthX=body.x-Math.sin(angle)*radius*.56,mouthY=body.y+7,mouthW=Math.max(2.1,5*viewScale);
  ellipse(c,mouthX,mouthY,mouthW,2.8,pal.outline);
  for(const a of [-.48,.28]){c.fillStyle=pal.detail;c.fillRect(Math.round(mouthX+a*mouthW),Math.round(mouthY-1),1,2);}
  c.restore();
 },'Main eye and mouth',['eye','body']);
 for(const st of geom.stalks){
  add(body.depth+15+st.root.z*.01,()=>stem(st,true),'Stalk '+st.i+' / near',[st.base,st.tip]);
  if(st.front)add(body.depth+30+st.end.z*.01,()=>bulb(st),'Stalk '+st.i+' / near eye',[st.tip]);
 }
 // Native ray warning and actual release remain visibly distinct. Their
 // root is the same selected eye bulb, with its true near/far occlusion.
 if((actor.beholderRayTime>0||actor.beholderRayFlash>0)&&actor.hp>0){
  const st=geom.stalks[((actor.beholderRayIndex||1)-1)%geom.stalks.length];
  if(st)add(body.depth+(st.front?35:-15),()=>{
   const q=st.end,dx=actor.beholderAimX??actor.faceX??0,dy=actor.beholderAimY??actor.faceY??1,n=Math.hypot(dx,dy)||1,released=actor.beholderRayFlash>0;
   c.save();c.globalAlpha=released?.92:.46;
   c.strokeStyle=rayColor;c.lineWidth=released?5:2;c.setLineDash(released?[]:[4,3]);c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x+dx/n*56,q.y+dy/n*56);c.stroke();
   if(released){c.strokeStyle='#fff4d4';c.lineWidth=1.5;c.beginPath();c.moveTo(q.x,q.y);c.lineTo(q.x+dx/n*56,q.y+dy/n*56);c.stroke();}
   c.setLineDash([]);c.restore();ellipse(c,q.x,q.y,2.4,2.4,rayColor);ellipse(c,q.x,q.y,1,1,'#fff4d4');
  },'Charged eye ray',[st.tip]);
 }
 paintLayers(queue,model,d,c,p,true);
 return p;
}
export const creatureRigLabels = labels;

