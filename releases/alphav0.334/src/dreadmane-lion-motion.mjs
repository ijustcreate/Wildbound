import {paintWildEye} from './night-wildlife.mjs';
import source from "./dreadmane-lion-data.mjs";
import {
  drawDreadmaneBody,
  drawDreadmaneSkull,
  drawDreadmaneMane,
  dreadmaneBodyParts,
  drawDreadmaneBodyPart,
  dreadmaneManeCenter,
  drawDreadmaneLimb,
  drawDreadmanePaw,
  drawDreadmaneTuft,
  drawDreadmaneMuzzle,
  drawDreadmaneJaw,
} from "./dreadmane-lion-pixels.mjs";
import {
  poseAt,
  projectPoint,
  facingIndex,
  ellipse,
  validateMotion,
} from "./player-motion.mjs";
import { paintLayers } from "./render-order.mjs";
import { validateSprite } from "./pixels.mjs";
import { pixelPolygon } from "./pixel-shapes.mjs";

// Separate enemy rig. Does not share mutable data with the original lion.
const refinedPalette = {
  body: "#bc874c",
  shade: "#805431",
  head: "#e0ad68",
  legs: "#a9753f",
  tail: "#bc874c",
  cream: "#ead5a7",
  eyes: "#e4b64c",
  outline: "#302a24",
  mane: "#513a2c",
  maneLight: "#8d623e",
};
export function upgradeDreadmaneLionArt(model) {
  const palette = { ...model.palette };
  for (const [key, color] of Object.entries(refinedPalette))
    if (palette[key] === source.palette[key]) palette[key] = color;
  palette.maneShade ??= palette.outline;
  palette.maneHighlight ??=
    palette.mane === refinedPalette.mane ? "#aa7945" : palette.maneLight;
  return { ...model, palette };
}
export const defaultDreadmaneLionMotion = () =>
  upgradeDreadmaneLionArt(structuredClone(source));
export const dreadmaneLionMotion = defaultDreadmaneLionMotion();
export let dreadmaneLionRevision = 0;
export const validateDreadmaneLionMotion = (m) =>
  validateMotion(m, source) &&
  (!m.visibility ||
    Object.entries(m.visibility).every(
      ([joint, views]) =>
        source.joints[joint] &&
        Array.isArray(views) &&
        views.length === 8 &&
        views.every((v) => typeof v === "boolean"),
    )) &&
  (!m.boneSprites ||
    Object.values(m.boneSprites).every(
      (views) =>
        views &&
        Object.entries(views).every(
          ([d, s]) =>
            Number.isInteger(+d) &&
            +d >= 0 &&
            +d < 8 &&
            validateSprite(s) &&
            Number.isFinite(s.x) &&
            Number.isFinite(s.y),
        ),
    ));
export function replaceDreadmaneLionMotion(model) {
  if (!validateDreadmaneLionMotion(model))
    throw Error("Invalid Dreadmane Lion test rig");
  const data = upgradeDreadmaneLionArt(structuredClone(model));
  for (const key of Object.keys(dreadmaneLionMotion))
    delete dreadmaneLionMotion[key];
  Object.assign(dreadmaneLionMotion, data);
  dreadmaneLionRevision++;
}
// Native pixel parts have no image-loading dependency. Preserve the preview API.
export const loadDreadmaneLionArt = () => Promise.resolve(true);
export const dreadmaneLionArtStatus = () => ({ loaded: true, failed: false });
export function dreadmaneLionAction(a) {
  if (a.hp <= 0) return "death";
  if (a.animationAction)
    return a.animationAction === "attack" ? "claw_left" : a.animationAction;
  if (a.hit > 0 || a.flash > 0) return "hurt";
  if (a.jumpHeight > 0) return "jump";
  if (a.attack > 0) return "claw_left";
  return a.moving ? (a.walking ? "walk" : "run") : "idle";
}
export function dreadmaneLionFrame(a, t, m = dreadmaneLionMotion) {
  const clip = m.clips[dreadmaneLionAction(a)] || m.clips.idle;
  if (Number.isFinite(a.playerFrame)) return a.playerFrame;
  if (a.hp <= 0) return Math.min(1, (a.deathTime || 0) / 2) * (clip.length - 1);
  if (Number.isFinite(a.poseTime))
    return Math.max(0, Math.min(1, a.poseTime)) * (clip.length - 1);
  return t * clip.fps;
}
// Visual retarget only: keep the simulation position, jump velocity and
// native hit clock untouched. The controlled jump clip was imported in a
// constant descending orientation; map the existing physical phase into a
// launch, level apex and landing posture.
const clamp01=n=>Math.max(0,Math.min(1,n));
const smooth=n=>{n=clamp01(n);return n*n*(3-2*n);};
function blendPose(a,b,t){
  t=smooth(t);return Object.fromEntries(Object.keys(a).map(k=>[k,a[k].map((v,i)=>v+(b[k][i]-v)*t)]));
}
function jumpPhase(a,frame,clip){
  if(a.jumpHeight>0&&Number.isFinite(a.jumpVelocity)){
    const launch=Math.max(1,a.jumpLaunchVelocity||a.jumpImpulse||125),v=a.jumpVelocity;
    return v>=0?.5*clamp01(1-v/launch):.5+.5*clamp01(1-(a.jumpHeight||0)/Math.max(1,a.jumpPeakHeight||a.jumpHeight));
  }
  return Number.isFinite(a.poseTime)?clamp01(a.poseTime):clamp01(frame/Math.max(1,clip.length-1));
}
function pitchPose(p,desired){
  const center=p.pelvis.map((v,i)=>(v+p.chest[i])*.5),now=Math.atan2(p.chest[2]-p.pelvis[2],p.chest[1]-p.pelvis[1]),delta=desired-now;
  const co=Math.cos(delta),si=Math.sin(delta);
  for(const k of Object.keys(p)){
    const v=p[k],y=v[1]-center[1],z=v[2]-center[2];
    p[k]=[v[0],center[1]+y*co-z*si,center[2]+y*si+z*co];
  }
  return p;
}
function arcPitch(t){
  // Anticipation opens into an upward leap, the apex levels gradually,
  // and landing brings the forequarters down without an abrupt nose snap.
  const points=[[0,12],[.18,28],[.5,5],[.82,-22],[1,-31]];
  for(let i=1;i<points.length;i++)if(t<=points[i][0]){
    const [a,av]=points[i-1],[b,bv]=points[i];return (av+(bv-av)*smooth((t-a)/(b-a)))*Math.PI/180;
  }
  return -31*Math.PI/180;
}
function airbornePose(model,a,frame){
  const t=jumpPhase(a,frame,model.clips.jump),mid=poseAt(model,'jump',t*(model.clips.jump.length-1));
  let pose=mid;
  if(t<.26)pose=poseAt(model,'jump_start',t/.26*7);
  else if(t<.53)pose=blendPose(poseAt(model,'jump_start',7),mid,(t-.26)/.27);
  else if(t>.88)pose=blendPose(mid,poseAt(model,'jump_land',2),(t-.88)/.12);
  return pitchPose(pose,arcPitch(t));
}
const clawSide={claw_left:'R',rip:'R',claw_right:'L',claw:'L'};
const legNames=(side,front)=>(front?['shoulder','elbow','wrist','frontPaw']:['hip','knee','hock','ankle','rearPaw']).map(n=>n+side);
function plantedClaw(model,action,pose,frame){
  const active=clawSide[action],rest=poseAt(model,action,0);
  if(!active)return pose;
  for(const side of ['L','R'])for(const front of [true,false]){
    const names=legNames(side,front),root=names[0],end=names.at(-1);
    if(front&&side===active){
      // Preserve the real attack's contact reach. Clamp only the imported
      // forepaw's below-ground overshoot at the follow-through.
      if(pose[end][2]<0){const rise=-pose[end][2];pose[end][2]=0;pose[names.at(-2)][2]+=rise*.52;}
      continue;
    }
    // Supporting roots follow the chest/pelvis weight shift modestly. Each
    // supporting paw is locked to the stance, with the limb bending between
    // the moving shoulder/hip and the planted anchor.
    const shift=pose[root].map((v,i)=>v-rest[root][i]),span=Math.hypot(...shift)||1,limit=Math.min(1,4/span);
    for(let i=0;i<names.length;i++){
      const n=names[i],weight=1-i/(names.length-1);
      pose[n]=rest[n].map((v,k)=>v+shift[k]*limit*weight);
    }
  }
  return pose;
}
// The lion donor's short tail has an animated base outside the smaller cat
// haunch in several poses. Place the first joint inside its pelvis volume,
// then extend the remaining three articulated segments, preserving bends.
function fitPantherTail(pose){
  const names=['tailBase','tailMid','tailEnd','tailTip'],old=names.map(n=>pose[n].slice());
  const delta=old[0].map((v,i)=>v-pose.pelvis[i]),distance=Math.hypot(...delta)||1;
  pose.tailBase=pose.pelvis.map((v,i)=>v+delta[i]*Math.min(1,4.5/distance));
  for(let i=1;i<names.length;i++){
    const previous=pose[names[i-1]];
    pose[names[i]]=old[i].map((v,k)=>previous[k]+(v-old[i-1][k])*[0,1.70,1.85,1.90][i]);
    if(pose[names[i]][2]<1.2)pose[names[i]][2]=1.2;
  }
  return pose;
}
export function dreadmaneRenderPose(actor,time,model=dreadmaneLionMotion){
  const action=dreadmaneLionAction(actor),frame=dreadmaneLionFrame(actor,time,model);
  const panther=model.type==='night_stalker';
  let pose;
  if(action==='jump'&&model.clips.jump_start&&model.clips.jump_land)pose=airbornePose(model,actor,frame);
  else if(actor.hp>0&&actor.landTime>0&&!actor.animationAction&&!actor.attack&&!actor.jumpHeight&&model.clips.jump_land){
    const t=clamp01(1-actor.landTime/.22);
    pose=poseAt(model,'jump_land',4+t*(model.clips.jump_land.length-5));
  }else{
    pose=poseAt(model,action,frame);
    if(clawSide[action])pose=plantedClaw(model,action,pose,frame);
    if(panther&&action==='pounce'){
      const t=clamp01(Number.isFinite(actor.poseTime)?actor.poseTime:frame/Math.max(1,model.clips.pounce.length-1));
      // Keep the existing donor pounce height/contact. Rotate the airborne
      // torso into the refined arc, returning to its planted end posture.
      const now=Math.atan2(pose.chest[2]-pose.pelvis[2],pose.chest[1]-pose.pelvis[1]);
      const envelope=smooth((t-.08)/.12)*smooth((.75-t)/.14);
      if(envelope>0)pose=pitchPose(pose,now+(arcPitch(clamp01((t-.10)/.62))-now)*envelope);
    }
  }
  return panther?fitPantherTail(pose):pose;
}
export function drawDreadmaneLion(
  c,
  actor,
  time,
  model = dreadmaneLionMotion,
  suppliedPose = null,
) {
  loadDreadmaneLionArt();
  const d = facingIndex(actor.faceX, actor.faceY),
    pose =
      suppliedPose ||
      dreadmaneRenderPose(actor, time, model),
    p = Object.fromEntries(
      Object.entries(pose).map(([n, v]) => [n, projectPoint(v, d)]),
    ),
    panther = model.type === "night_stalker",
    crownedLion = !panther && (actor.kind === "dreadmane_lion" || (!actor.kind && model === dreadmaneLionMotion)),
    pal =
      model.palette.maneShade && model.palette.maneHighlight
        ? model.palette
        : upgradeDreadmaneLionArt(model).palette,
    q = [];
  const add = (bone, id, bones, fn, depth = p[bone].depth, anchor = bone) => {
    if (model.visibility?.[bone]?.[d] !== false)
      q.push({ bone: anchor, id, bones, depth, fn });
  };
  // Preserve whole-part Studio paintings and explicit per-facing orders.
  // Stock parts instead sort at their articulated sections, so a swinging paw
  // cannot pull its shoulder (or an entire leg) through the torso or mane.
  const wholePart = (id) =>
    model.boneSprites?.[id]?.[d] || model.renderOrder?.[d]?.includes(id);
  const midpointDepth = (a, b) => (p[a].depth + p[b].depth) * 0.5;
  const segment = (a, b, width, color) =>
    drawDreadmaneLimb(c, a, b, width, color, pal);
  if (wholePart("Dreadmane tail"))
    add(
      "tailBase",
      "Dreadmane tail",
      ["tailBase", "tailMid", "tailEnd", "tailTip"],
      () => {
        segment(p.tailBase, p.tailMid, model.shape.tailWidth, pal.shade);
        segment(p.tailMid, p.tailEnd, model.shape.tailWidth * 0.8, pal.tail);
        segment(p.tailEnd, p.tailTip, model.shape.tailWidth * 0.65, pal.tail);
        if (!panther) drawDreadmaneTuft(c, p.tailEnd, p.tailTip, pal);
      },
    );
  else {
    const names = ["tailBase", "tailMid", "tailEnd", "tailTip"];
    for (let i = 0; i < 3; i++)
      add(
        "tailBase",
        `Dreadmane tail section ${i + 1}`,
        names.slice(i, i + 2),
        () => {
          segment(
            p[names[i]],
            p[names[i + 1]],
            model.shape.tailWidth * [1, 0.8, 0.65][i],
            i === 0 ? pal.shade : pal.tail,
          );
        },
        midpointDepth(names[i], names[i + 1]),
        names[i],
      );
    add(
      "tailBase",
      "Dreadmane tail tuft",
      ["tailTip"],
      () => { if (!panther) drawDreadmaneTuft(c, p.tailEnd, p.tailTip, pal); },
      p.tailTip.depth,
      "tailTip",
    );
  }
  for (const s of ["L", "R"])
    for (const front of [true, false]) {
      const chain = front
        ? ["shoulder", "elbow", "wrist", "frontPaw"]
        : ["hip", "knee", "hock", "ankle", "rearPaw"];
      const names = chain.map((n) => n + s),
        a = names[0],
        end = names.at(-1);
      const id = (front ? "Front" : "Rear") + " leg " + s;
      const legColor = p[a].depth < p.spine.depth ? pal.shade : pal.legs;
      if (wholePart(id))
        add(
          a,
          (front ? "Front" : "Rear") + " leg " + s,
          names,
          () => {
            for (let i = 0; i < names.length - 1; i++)
              segment(
                p[names[i]],
                p[names[i + 1]],
                model.shape.legWidth * (i === 0 ? 1.8 : 0.95),
                legColor,
              );
            drawDreadmanePaw(c, pose[end], pose[names.at(-2)], d, pal);
          },
          (p[a].depth + p[end].depth) * 0.5,
        );
      else {
        for (let i = 0; i < names.length - 1; i++)
          add(
            a,
            `${id} section ${i + 1}`,
            names.slice(i, i + 2),
            () => {
              segment(
                p[names[i]],
                p[names[i + 1]],
                model.shape.legWidth * (i === 0 ? 1.8 : 0.95),
                legColor,
              );
            },
            midpointDepth(names[i], names[i + 1]),
            names[i],
          );
        add(
          a,
          `${id} paw`,
          [end],
          () => {
            drawDreadmanePaw(c, pose[end], pose[names.at(-2)], d, pal);
          },
          p[end].depth + 0.01,
          end,
        );
      }
    }

  if (wholePart("Dreadmane body"))
    add(
      "spine",
      "Dreadmane body",
      ["pelvis", "spine", "chest", "neck"],
      () => drawDreadmaneBody(c, pose, d, pal, model.shape.bodyWidth, panther, crownedLion),
      (p.pelvis.depth + p.chest.depth) * 0.5,
    );
  else
    dreadmaneBodyParts(pose, pal, model.shape.bodyWidth, panther, crownedLion).forEach((part, i) => {
      const bone = ["pelvis", "spine", "chest", "neck"][i];
      add(
        "spine",
        [
          "Dreadmane haunch",
          "Dreadmane torso",
          "Dreadmane chest",
          "Dreadmane neck",
        ][i],
        [bone],
        () => drawDreadmaneBodyPart(c, part, d),
        projectPoint(part.center, d).depth,
        bone,
      );
    });
  if (!panther) add(
    "neck",
    "Dreadmane mane",
    ["neck", "head"],
    () => drawDreadmaneMane(c, pose, d, pal, model.shape.maneSize, crownedLion),
    projectPoint(dreadmaneManeCenter(pose), d).depth,
  );
  // Native skull and cheeks follow the head frame; facial pieces remain separate.
  add(
    "head",
    "Dreadmane skull",
    ["head"],
    () => drawDreadmaneSkull(c, pose, d, pal, model.shape.headSize / 9),
    p.head.depth + 0.2,
  );
  for (const side of ["L", "R"]) {
    const ear = "ear" + side,
      tip = "earTip" + side;
    add(
      ear,
      "Dreadmane ear " + side,
      [ear, tip],
      () => {
        const a = p[ear],
          b = p[tip],
          x = (a.x + b.x) / 2,
          y = (a.y + b.y) / 2 - (crownedLion && [2, 6].includes(d) ? 1.5 : 0);
        if(pal.felinePattern==='tiger'){
          ellipse(c,x,y,2.9,2.9,pal.outline);
          ellipse(c,x,y-.15,2.15,2.20,pal.body);
          if(d!==4)ellipse(c,x,y+.12,1.35,1.72,pal.cream);
        }else{
          ellipse(c, x, y, 2.3, 2.5, pal.maneShade);
          ellipse(c, x, y - 0.5, 1.6, 1.9, pal.body);
          if (d !== 4) ellipse(c, x, y + 0.3, 0.8, 1, pal.mane);
        }
      },
      midpointDepth(ear, tip),
    );
    const eye = "eye" + side;
    add(
      eye,
      "Dreadmane eye " + side,
      [eye],
      () => {
        const a = p[eye],
          across = { x: p.eyeL.x - p.eyeR.x, y: p.eyeL.y - p.eyeR.y };
        const length = Math.hypot(across.x, across.y) || 1,
          ux = across.x / length,
          uy = across.y / length;
        const at = (x, y) => ({
          x: a.x + ux * x - uy * y,
          y: a.y + uy * x + ux * y,
        });
        if(pal.felinePattern==='tiger'){
          pixelPolygon(c,[at(-2.0,-.6),at(-1.1,-2.0),at(1.2,-2.0),at(2.1,-.4),at(1.4,1),at(-1.2,1)],pal.outline);
          pixelPolygon(c,[at(-1.35,-.55),at(-.65,-1.25),at(.85,-1.2),at(1.35,-.4),at(.85,.65),at(-.7,.65)],pal.cream);
        }else pixelPolygon(
          c,
          [at(-2, -1), at(1.8, -1.7), at(2, 0), at(-1.8, 0.6)],
          pal.outline,
        );
        const iris = at(0, 0);
        c.fillStyle = pal.eyes;
        paintWildEye(c,actor,iris.x,iris.y,pal.eyes);
      },
      p[eye].depth + 0.05,
    );
  }
  add(
    "jaw",
    "Dreadmane jaw",
    ["jaw", "jawTip"],
    () => {
      drawDreadmaneJaw(c, pose, d, pal);
    },
    midpointDepth("jaw", "jawTip"),
  );
  add(
    "muzzle",
    "Dreadmane muzzle",
    ["muzzle"],
    () => {
      drawDreadmaneMuzzle(c, pose, d, pal);
    },
    midpointDepth("muzzle", "nose"),
  );
  add(
    "nose",
    "Dreadmane nose",
    ["nose"],
    () => {
      const x = Math.round(p.nose.x),
        y = Math.round(p.nose.y);
      pixelPolygon(
        c,
        [
          { x: x - 2, y: y - 1 },
          { x: x + 2, y: y - 1 },
          { x: x + 1, y: y + 1 },
          { x, y: y + 2 },
          { x: x - 1, y: y + 1 },
        ],
        pal.felinePattern==='tiger'?(pal.nose||'#bc6458'):pal.outline,
      );
      c.fillStyle = pal.shade;
      c.fillRect(x - 1, y - 1, 2, 1);
    },
    p.nose.depth + 0.05,
  );
  // The skull sits inside the mane. Nearly edge-on head centers exchange
  // depth during a roar, but that must not flip the entire face behind fur.
  // Resolve this overlapping assembly by its posed forward axis, including
  // the camera's elevation, then keep facial attachments on that skull.
  if (!model.renderOrder?.[d]?.length) {
    const forward = pose.nose.map((v, i) => v - pose.head[i]);
    const toward =
      (projectPoint(forward, d).depth + forward[2] * 0.5) /
      (Math.hypot(...forward) || 1);
    const attach = (id, anchors, behind = false) => {
      const part = q.find((part) => part.id === id);
      if (part) part.attachmentOrder = { anchors, behind };
    };
    // Side and near-side profiles have nearly equal chest/neck depth.
    // Keep the neck overlay attached to the shoulder rather than flipping
    // across it on alternating gait frames. The near limbs still depth-sort.
    if(!panther&&[1,2,6,7].includes(d)){
      attach("Dreadmane neck", ["Dreadmane chest"]);
      attach("Dreadmane mane", ["Dreadmane neck"]);
    }
    attach("Dreadmane skull", ["Dreadmane mane"], toward < -0.3);
    for (const side of ["L", "R"]) {
      attach(
        "Dreadmane ear " + side,
        ["Dreadmane skull"],
        p["ear" + side].depth < p.head.depth,
      );
      attach("Dreadmane eye " + side, ["Dreadmane skull"]);
    }
    attach("Dreadmane jaw", ["Dreadmane skull"]);
    attach("Dreadmane muzzle", ["Dreadmane skull", "Dreadmane jaw"]);
    attach("Dreadmane nose", ["Dreadmane skull", "Dreadmane muzzle"]);
  }
  paintLayers(q, model, d, c, p);
  return p;
}
