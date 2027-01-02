import source from "./oathless-captain-data.mjs";
import {
  poseAt,
  projectPoint,
  facingIndex,
  limb,
  ellipse,
  validateMotion,
} from "./player-motion.mjs";
import { drawOrientedPixelVolume as volume } from "./murk-wolf-pixels.mjs";
import { pixelPolygon } from "./pixel-shapes.mjs";
import { paintLayers } from "./render-order.mjs";
import {drawCaptainHead} from "./captain-head-art.mjs";
import {drawFacialHair} from './hair-design.mjs';
import {drawFittedExplorerHair,drawTurnaroundSkull,drawTurnaroundEars,explorerEyeBounds} from './explorer-turnaround-art.mjs';
import {directionalHelmet} from './wearable-art.mjs';
import { validateSprite } from "./pixels.mjs";
import { jointAngle } from "./joint-angles.mjs";
import { drawItem } from "./item-art.mjs";
import { ITEMS } from "./items.mjs";

export const CAPTAIN_EQUIPMENT = Object.freeze({
  hand1: "sword",
  hand2: "shield",
});
export const defaultOathlessCaptainMotion = () => structuredClone(source);
export const oathlessCaptainMotion = defaultOathlessCaptainMotion();
export const loadOathlessCaptainArt = () => Promise.resolve(true);
export function validateOathlessCaptainMotion(m) {
  return (
    m?.type === "oathless_captain" &&
    validateMotion(m, source) &&
    (!m.visibility ||
      Object.entries(m.visibility).every(
        ([n, v]) =>
          source.joints[n] &&
          Array.isArray(v) &&
          v.length === 8 &&
          v.every((x) => typeof x === "boolean"),
      )) &&
    (!m.boneSprites ||
      Object.values(m.boneSprites).every(
        (v) =>
          v &&
          Object.entries(v).every(
            ([d, s]) =>
              Number.isInteger(+d) &&
              +d >= 0 &&
              +d < 8 &&
              validateSprite(s) &&
              Number.isFinite(s.x) &&
              Number.isFinite(s.y),
          ),
      ))
  );
}
export function replaceOathlessCaptainMotion(m) {
  if (!validateOathlessCaptainMotion(m))
    throw Error("Invalid Oathless Captain rig");
  const copy = structuredClone(m);
  for (const k of Object.keys(oathlessCaptainMotion))
    delete oathlessCaptainMotion[k];
  Object.assign(oathlessCaptainMotion, copy);
}
export function captainAction(a) {
  if (a.hp <= 0) return "death";
  if (a.flash > 0 || a.hit > 0) return "hurt";
  if (a.jumpHeight > 0 && ["", "run", "walk", "idle", "jump"].includes(a.animationAction || "")) return "jump";
  if(a.kind==="oathless_captain"&&!a.villagerId&&a.landTime>0&&!a.captainAction&&!a.controlledAttack)return "land";
  if (a.swimming && ["", "run", "walk", "idle"].includes(a.animationAction || ""))
    return a.moving ? "swim" : "swim_idle";
  if (a.animationAction)
    return a.animationAction === "attack" ? "slash" : a.animationAction;
  if (a.jumpHeight > 0) return "jump";
  if (a.swimming) return a.moving ? "swim" : "swim_idle";
  return a.moving ? (a.walking ? "walk" : "run") : "idle";
}
export function captainFrame(a, t, m = oathlessCaptainMotion) {
  const c = m.clips[captainAction(a)] || m.clips.idle;
  if (Number.isFinite(a.playerFrame)) return a.playerFrame;
  if(a.kind==="oathless_captain"&&!a.villagerId&&captainAction(a)==="jump"&&a.jumpHeight>0){
    const height=Math.max(0,Math.min(1,a.jumpHeight/Math.max(1,a.jumpPeakHeight||a.jumpHeight)));
    return ((a.jumpVelocity||0)>0?Math.min(.5,(a.jumpAge||0)/.56):.5+.5*(1-height))*(c.length-1);
  }
  if(a.kind==="oathless_captain"&&!a.villagerId&&captainAction(a)==="land")return Math.max(0,Math.min(1,1-a.landTime/.22))*(c.length-1);
  if (a.hp <= 0) return Math.min(c.length - 1, (a.deathTime || 0) * c.fps);
  if (Number.isFinite(a.poseTime)) return a.poseTime * (c.length - 1);
  return (a.captainClock ?? t) * c.fps;
}
const sub = (a, b) => a.map((v, i) => v - b[i]),
  add = (a, b) => a.map((v, i) => v + b[i]);
const norm = (v) => {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
};
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const mid = (a, b, t = 0.5) => a.map((v, i) => v + (b[i] - v) * t);
function basis(right, up) {
  const u = norm(up),
    r = norm(right),
    f = norm(cross(u, r));
  return [norm(cross(f, u)), f, u];
}
const local = (o, b, v) =>
  o.map((x, i) => x + v.reduce((n, k, j) => n + k * b[j][i], 0));

export function drawOathlessCaptain(
  c,
  a,
  t,
  m = oathlessCaptainMotion,
  suppliedPose = null,
) {
  const d = facingIndex(a.faceX, a.faceY),
    action = captainAction(a),
    frame = captainFrame(a,t,m),
    pose = suppliedPose || poseAt(m, action, frame),
    p = Object.fromEntries(
      Object.entries(pose).map(([n, v]) => [n, projectPoint(v, d)]),
    ),
    pal = m.palette,
    q = [],
    gear = { ...CAPTAIN_EQUIPMENT, ...a.equipment };
  const skin = {
      body: pal.skin,
      shade: pal.skinShade,
      light: pal.skinLight,
      outline: pal.outline,
    },
    gold = {
      body: pal.gold,
      shade: pal.goldShade,
      light: pal.goldLight,
      outline: pal.outline,
    },
    blue = {
      body: pal.blue,
      shade: pal.blueShade,
      light: pal.blueLight,
      outline: pal.outline,
    },
    steel = {
      body: pal.steel,
      shade: pal.steelShade,
      light: pal.steelLight,
      outline: pal.outline,
    },
    hair = {
      body: pal.hair,
      shade: pal.hairShade,
      light: pal.hairLight,
      outline: pal.outline,
    };
  const torso = basis(
      sub(pose.shoulderR, pose.shoulderL),
      sub(pose.chest, pose.pelvis),
    ),
    head = basis(sub(pose.earR, pose.earL), sub(pose.headUp, pose.head));
  const look={hair:'sidepart',hairColor:pal.hair,skin:pal.skin,...a.appearance};
  const authoredFace=Object.entries(m.boneSprites||{}).some(([id,views])=>
    /face|head|eye|ear|nose|mouth/i.test(id)&&views[d]?.pixels?.some(Boolean));
  const originalCaptain=a.kind==='oathless_captain'&&!a.villagerId&&!authoredFace;
  const part = (bone, id, bones, paint, depth = p[bone].depth) => {
    if (m.visibility?.[bone]?.[d] !== false)
      q.push({
        bone,
        id,
        bones,
        depth,
        fn: () => {
          const angle =
            jointAngle(
              m,
              action,
              captainFrame(a, t, m),
              d,
              { swordGrip: "handR", shieldGrip: "handL" }[bone] || bone,
            ) || 0;
          c.save();
          if (angle) {
            c.translate(p[bone].x, p[bone].y);
            c.rotate((angle * Math.PI) / 180);
            c.translate(-p[bone].x, -p[bone].y);
          }
          try {
            paint();
          } finally {
            c.restore();
          }
        },
      });
  };
  const poly = (pts, color) =>
    pixelPolygon(
      c,
      pts.map((v) => {
        const s = projectPoint(v, d);
        return s;
      }),
      color,
    );
  const segment = (a, b, w, pal) => {
    limb(c, a, b, w + 1, pal.outline);
    limb(c, a, b, w, pal.body);
    limb(
      c,
      { x: a.x - 0.5, y: a.y - 0.5 },
      { x: b.x - 0.5, y: b.y - 0.5 },
      Math.max(1, w * 0.3),
      pal.light,
    );
  };
  const wear = (id, anchor, paint) => {
    const fit = m.wearables?.[id]?.[d];
    if (!fit) return paint();
    c.save();
    c.translate(anchor.x + (fit.x || 0), anchor.y + (fit.y || 0));
    c.rotate(((fit.rotation || 0) * Math.PI) / 180);
    c.scale(fit.scale || 1, fit.scale || 1);
    if (fit.pixels?.some(Boolean)) {
      fit.pixels.forEach((color, i) => {
        if (color) {
          c.fillStyle = color;
          c.fillRect((i % 16) - 8, Math.floor(i / 16) - 8, 1, 1);
        }
      });
    } else {
      c.translate(-anchor.x, -anchor.y);
      paint();
    }
    c.restore();
  };
  for (const s of ["L", "R"]) {
    part(
      "hip" + s,
      "Captain thigh " + s,
      ["hip" + s, "knee" + s],
      () => segment(p["hip" + s], p["knee" + s], m.shape.legWidth, steel),
      (p["hip" + s].depth + p["knee" + s].depth) * 0.5,
    );
    part(
      "knee" + s,
      "Captain greave " + s,
      ["knee" + s, "foot" + s, "toe" + s],
      () => {
        segment(p["knee" + s], p["foot" + s], m.shape.legWidth, originalCaptain?{...gold,body:pal.steel,shade:pal.steelShade,light:pal.goldLight}:gold);
        if(originalCaptain){
          const k=p["knee"+s],f=p["foot"+s],dx=f.x-k.x,dy=f.y-k.y,n=Math.hypot(dx,dy)||1,x=dy/n,y=-dx/n;
          pixelPolygon(c,[{x:k.x+x*2.5,y:k.y+y*2.5},{x:k.x+dx*.35+x*1.8,y:k.y+dy*.35+y*1.8},{x:k.x+dx*.35-x*1.8,y:k.y+dy*.35-y*1.8},{x:k.x-x*2.5,y:k.y-y*2.5}],pal.goldShade);
          pixelPolygon(c,[{x:k.x+x*1.8,y:k.y+y*1.8},{x:k.x+dx*.24+x*1.2,y:k.y+dy*.24+y*1.2},{x:k.x+dx*.24-x*1.2,y:k.y+dy*.24-y*1.2},{x:k.x-x*1.8,y:k.y-y*1.8}],pal.goldLight);
        }
        segment(p["foot" + s], p["toe" + s], 4.4, {
          ...gold,
          body: pal.leather,
        });
      },
      (p["knee" + s].depth + p["foot" + s].depth) * 0.5,
    );
    part(
      "shoulder" + s,
      "Captain sleeve " + s,
      ["shoulder" + s, "elbow" + s],
      () => segment(p["shoulder" + s], p["elbow" + s], m.shape.armWidth, blue),
      (p["shoulder" + s].depth + p["elbow" + s].depth) * 0.5,
    );
    part(
      "elbow" + s,
      "Captain gauntlet " + s,
      ["elbow" + s, "hand" + s],
      () => {
        segment(p["elbow" + s], p["hand" + s], m.shape.armWidth, gold);
        ellipse(c, p["hand" + s].x, p["hand" + s].y, 2, 2, pal.leather);
      },
      (p["elbow" + s].depth + p["hand" + s].depth) * 0.5,
    );
    part(
      "shoulder" + s,
      "Captain pauldron " + s,
      ["shoulder" + s],
      () => {
        if(!originalCaptain)return volume(c,pose["shoulder"+s],torso,[3.8,3.4,2.4],d,gold);
        const o=pose["shoulder"+s],n=s==="L"?-1:1;
        volume(c,o,torso,[3.9,3.2,2.6],d,{...steel,body:pal.blueShade,light:pal.blueLight});
        const ground=local(o,torso,[n*.9,1.8,.2]);
        poly([[n*-3,0,1],[n*1.5,0,2.4],[n*4.1,0,.2],[n*3,0,-1.6],[0,0,-3],[n*-2.4,0,-1]].map(v=>local(ground,torso,v)),pal.goldShade);
        poly([[n*-2.2,.2,1],[n*1.3,.2,1.8],[n*3.3,.2,.2],[n*2.3,.2,-1],[0,.2,-2.1],[n*-1.8,.2,-.9]].map(v=>local(ground,torso,v)),pal.gold);
        poly([[n*-2,.4,1],[n*1.4,.4,1.8],[n*2.7,.4,.4],[n*1.5,.4,0]].map(v=>local(ground,torso,v)),pal.goldLight);
      },
      p["shoulder" + s].depth + 0.3,
    );
  }
  part(
    "chest",
    "Captain breastplate",
    ["chest", "spine", "pelvis"],
    () =>
      wear(gear.chest || "captain-breastplate", p.chest, () => {
        const coat =
          gear.chest && ITEMS[gear.chest]
            ? { ...blue, body: ITEMS[gear.chest].color }
            : originalCaptain?{...steel,body:pal.blueShade,shade:'#202e47',light:pal.blueLight}:blue;
        volume(
          c,
          mid(pose.pelvis, pose.chest, 0.56),
          torso,
          [
            m.shape.bodyWidth,
            2.9,
            Math.hypot(...sub(pose.chest, pose.pelvis)) * 0.62,
          ],
          d,
          coat,
        );
        volume(c, pose.pelvis, torso, [3.7, 2.9, 2.3], d, gold);
        if(!originalCaptain||d<3||d>5){
        const panel = [
          [-2.9, 3, -1.5],
          [2.9, 3, -1.5],
          [2.3, 3, -8.5],
          [-2.3, 3, -8.5],
        ].map((v) => local(pose.chest, torso, v));
        poly(panel, pal.gold);
        poly(
          [
            [-2.1, 3.1, -2.1],
            [2.1, 3.1, -2.1],
            [1.6, 3.1, -7.8],
            [-1.6, 3.1, -7.8],
          ].map((v) => local(pose.chest, torso, v)),
          pal.blueShade,
        );
        // Forged chest plate's gold trim, split belt and angular steel ribs.
        if(originalCaptain){
          const chest=pose.chest;
          poly([[-4.5,3.2,.4],[-2.5,3.5,1.6],[0,3.6,-.5],[2.5,3.5,1.6],[4.5,3.2,.4],[3.4,3.1,-3.8],[0,3.7,-5],[-3.4,3.1,-3.8]].map(v=>local(chest,torso,v)),pal.goldShade);
          poly([[-3.8,3.45,.25],[-2.1,3.7,1],[0,3.8,-.8],[2.1,3.7,1],[3.8,3.45,.25],[2.9,3.4,-3.4],[0,3.9,-4.3],[-2.9,3.4,-3.4]].map(v=>local(chest,torso,v)),pal.steel);
          poly([[-3.2,3.8,-.2],[-1.8,3.9,.5],[0,4.1,-1.2],[1.8,3.9,.5],[3.2,3.8,-.2],[0,4.2,-2]].map(v=>local(chest,torso,v)),pal.steelLight);
          const belt=projectPoint(local(pose.pelvis,torso,[0,3.1,.1]),d);
          ellipse(c,belt.x,belt.y,2.0,1.3,pal.goldShade);ellipse(c,belt.x-.2,belt.y-.25,1.2,.7,pal.goldLight);
        }
        // Simple original sun badge; readable at game scale.
        const badge = projectPoint(local(pose.chest, torso, [0, 3.3, -4.5]), d);
        ellipse(c, badge.x, badge.y, originalCaptain?1.1:1.5, originalCaptain?1.3:1.8, pal.goldLight);
        }else if(originalCaptain){
          poly([[-4.3,-3,-.5],[4.3,-3,-.5],[3.4,-3,-6.7],[0,-3,-8],[-3.4,-3,-6.7]].map(v=>local(pose.chest,torso,v)),pal.goldShade);
          poly([[-3.6,-3.2,-1],[3.6,-3.2,-1],[2.7,-3.2,-6],[0,-3.2,-7.1],[-2.7,-3.2,-6]].map(v=>local(pose.chest,torso,v)),pal.blueShade);
          poly([[-1.0,-3.3,-1.5],[1,-3.3,-1.5],[1,-3.3,-6.5],[-1,-3.3,-6.5]].map(v=>local(pose.chest,torso,v)),pal.gold);
        }
      }),
    p.chest.depth,
  );
  part(
    "tabard",
    "Captain tabard",
    ["tabard", "tabardEnd"],
    () => {
      const top = local(pose.pelvis, torso, [0, 3, -0.4]),
        end = add(pose.tabardEnd, [0, 1, 0]);
      poly(
        [
          local(top, torso, [-2.9, 0, 0]),
          local(top, torso, [2.9, 0, 0]),
          local(end, torso, [2.6, 0, 0]),
          local(end, torso, [0, 0, -1.5]),
          local(end, torso, [-2.6, 0, 0]),
        ],
        pal.goldShade,
      );
      poly(
        [
          local(top, torso, [-2.1, 0.1, -0.5]),
          local(top, torso, [2.1, 0.1, -0.5]),
          local(end, torso, [1.9, 0.1, 0.5]),
          local(end, torso, [0, 0.1, -0.8]),
          local(end, torso, [-1.9, 0.1, 0.5]),
        ],
        pal.blue,
      );
    },
    originalCaptain?projectPoint(local(pose.pelvis,torso,[0,3,-.4]),d).depth+.12:p.pelvis.depth + 3.1,
  );
  part("neck", "Captain neck", ["neck"], () =>
    segment(p.neck, p.head, 3.5, skin),
  );
  if(originalCaptain){
    part("head","Captain face",["head","eyeL","eyeR","nose","mouth","hair"],()=>drawCaptainHead(c,p.head,d,{...pal,skin:look.skin||pal.skin},action),p.head.depth+.45);
  }else{
  part(
    "hair",
    "Captain hair rear",
    ["hair"],
    () => {
      return drawFittedExplorerHair(c,p.head,look,d,frame,action,'rear');
    },
    projectPoint(local(pose.head, head, [0, -3, -1.8]), d).depth + 1.3,
  );
  part(
    "head",
    "Captain face",
    ["head"],
    () =>
      authoredFace?volume(
        c,
        pose.head,
        head,
        [m.shape.headWidth, m.shape.headDepth, m.shape.headHeight],
        d,
        skin,
      ):drawTurnaroundSkull(c,p.head,d,look.skin,look.face),
    p.head.depth,
  );
  for (const s of ["L", "R"])
    part(
      "ear" + s,
      "Captain ear " + s,
      ["ear" + s],
      () => {
        if(authoredFace)volume(c, pose["ear" + s], head, [1.1, 1.2, 1.6], d, skin);
        else drawTurnaroundEars(c,p,d,look.skin,id=>id==='ear'+s,look.face);
      },
      p["ear" + s].depth + 0.2,
    );
  part(
    "hair",
    "Captain hair crown",
    ["hair"],
    () =>
      wear("hair:captain", p.hair, () => {
        return drawFittedExplorerHair(c,p.head,look,d,frame,action,'front');
      }),
    p.head.depth + 5,
  );
  for (const s of ["L", "R"])
    part(
      "eye" + s,
      "Captain eye " + s,
      ["eye" + s],
      () => {
        const h = { ...p["eye" + s] };
        if (d === 2) h.x += 1;
        if (d === 6) h.x -= 1;
        const closed = ["death", "sleep"].includes(action);
        if(!authoredFace){
          const {x,y,w}=explorerEyeBounds({...p,['eye'+s]:h},d,look,'eye'+s);
          const left=Math.round(x*2)/2,top=Math.round(y*2)/2;
          c.fillStyle='#281818';
          c.fillRect(left,top,w,closed?.5:2.25);
          if(!closed){c.fillStyle=pal.white;c.fillRect(left+.25,top+.5,.5,.5);}
          return;
        }
        c.fillStyle = pal.outline;
        c.fillRect(Math.round(h.x) - 1, Math.round(h.y) - 1, 3, closed ? 1 : 3);
        if (!closed) {
          c.fillStyle = pal.white;
          c.fillRect(Math.round(h.x) - 1, Math.round(h.y), 3, 2);
          c.fillStyle = pal.eyes;
          c.fillRect(Math.round(h.x), Math.round(h.y), 1, 2);
          c.fillStyle = pal.outline;
          c.fillRect(Math.round(h.x), Math.round(h.y) + 1, 1, 1);
        }
      },
      p.head.depth + 7,
    );
  part(
    "nose",
    "Captain nose",
    ["nose"],
    () => {
      c.fillStyle = pal.skinShade;
      c.fillRect(Math.round(p.nose.x), Math.round(p.nose.y), 1, 2);
      c.fillStyle = pal.skinLight;
      c.fillRect(Math.round(p.nose.x) - 1, Math.round(p.nose.y), 1, 1);
    },
    p.head.depth + 8,
  );
  part(
    "mouth",
    "Captain mouth",
    ["mouth"],
    () => {
      drawFacialHair(c,p.head,{hairColor:pal.hair,...a.appearance},d);
      c.fillStyle = pal.skinShade;
      c.fillRect(Math.round(p.mouth.x) - 1, Math.round(p.mouth.y), 2, 1);
    },
    p.head.depth + 7,
  );
  }
  const handsVisible = !a.ragdollPose && ![
    "salute",
    "talk",
    "kneel",
    "kneel_down",
    "kneel_up",
    "swim",
    "swim_idle",
    "swim_left",
    "swim_right",
  ].includes(action);
  if (handsVisible && gear.hand1)
    part(
      "swordGrip",
      "Captain weapon",
      ["swordGrip", "swordTip"],
      () =>
        wear(gear.hand1, p.swordGrip, () => {
          const a = p.swordGrip,
            b = p.swordTip,
            dx = b.x - a.x,
            dy = b.y - a.y,
            n = Math.hypot(dx, dy) || 1;
          if (ITEMS[gear.hand1]?.base === "sword" || gear.hand1 === "sword") {
            segment(a, b, 2.4, steel);
            const h = { x: a.x + dx * 0.13, y: a.y + dy * 0.13 };
            limb(
              c,
              { x: h.x - (dy / n) * 3, y: h.y + (dx / n) * 3 },
              { x: h.x + (dy / n) * 3, y: h.y - (dx / n) * 3 },
              1.6,
              pal.goldLight,
            );
            limb(
              c,
              a,
              { x: a.x - (dx / n) * 2, y: a.y - (dy / n) * 2 },
              2,
              pal.leather,
            );
          } else drawItem(c, gear.hand1, 0, 0, 15);
        }),
      Math.max(p.handR.depth, p.swordGrip.depth) + 0.3,
    );
  if (handsVisible && gear.hand2)
    part(
      "shieldGrip",
      "Captain offhand",
      ["shieldGrip", "shieldTop"],
      () =>
        wear(gear.hand2, p.shieldGrip, () => {
          const h = p.shieldGrip,
            dx = p.shieldTop.x - h.x,
            dy = p.shieldTop.y - h.y,
            ang = Math.atan2(dx, -dy);
          c.save();
          c.translate(h.x, h.y);
          c.rotate(ang);
          if (gear.hand2 === "shield") {
            pixelPolygon(
              c,
              [
                [-4, -5],
                [4, -5],
                [4, 1],
                [0, 6],
                [-4, 1],
              ].map(([x, y]) => ({ x, y })),
              pal.outline,
            );
            pixelPolygon(
              c,
              [
                [-3, -4],
                [3, -4],
                [3, 1],
                [0, 4],
                [-3, 1],
              ].map(([x, y]) => ({ x, y })),
              pal.gold,
            );
            pixelPolygon(
              c,
              [
                [-2, -3],
                [2, -3],
                [2, 0],
                [0, 3],
                [-2, 0],
              ].map(([x, y]) => ({ x, y })),
              pal.blue,
            );
            ellipse(c, 0, -0.5, 1.2, 1.2, pal.goldLight);
          } else drawItem(c, gear.hand2, 0, 0, 13);
          c.restore();
        }),
      p.shieldGrip.depth + 0.4,
    );
  if (gear.head)
    part(
      "head",
      "Captain headgear",
      ["head"],
      () =>
        wear(gear.head, p.head, () => {
          if(!directionalHelmet(c,gear.head,p.head,d))drawItem(c, gear.head, p.head.x, p.head.y - 2, 13);
        }),
      p.head.depth + 9,
    );
  if(originalCaptain){
    const chest=q.find(v=>v.id==='Captain breastplate');
    for(const [id,side] of [['Captain weapon','R'],['Captain offhand','L']]){const v=q.find(v=>v.id===id);if(!v)continue;const hand=p['hand'+side];if(hand.depth<p.chest.depth-.25)v.finalOccluders=['Captain breastplate','Captain face'];}
  }
  paintLayers(q, m, d, c, p,originalCaptain&&!m.renderOrder?.[d]?.length);
  return p;
}
