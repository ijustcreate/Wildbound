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
      poseAt(
        model,
        dreadmaneLionAction(actor),
        dreadmaneLionFrame(actor, time, model),
      ),
    p = Object.fromEntries(
      Object.entries(pose).map(([n, v]) => [n, projectPoint(v, d)]),
    ),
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
        drawDreadmaneTuft(c, p.tailEnd, p.tailTip, pal);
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
      () => drawDreadmaneTuft(c, p.tailEnd, p.tailTip, pal),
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
      () => drawDreadmaneBody(c, pose, d, pal, model.shape.bodyWidth),
      (p.pelvis.depth + p.chest.depth) * 0.5,
    );
  else
    dreadmaneBodyParts(pose, pal, model.shape.bodyWidth).forEach((part, i) => {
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
  add(
    "neck",
    "Dreadmane mane",
    ["neck", "head"],
    () => drawDreadmaneMane(c, pose, d, pal, model.shape.maneSize),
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
          y = (a.y + b.y) / 2;
        ellipse(c, x, y, 2.3, 2.5, pal.maneShade);
        ellipse(c, x, y - 0.5, 1.6, 1.9, pal.body);
        if (d !== 4) ellipse(c, x, y + 0.3, 0.8, 1, pal.mane);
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
        pixelPolygon(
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
        pal.outline,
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
