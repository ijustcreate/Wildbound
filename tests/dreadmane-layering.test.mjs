import test from "node:test";
import assert from "node:assert/strict";
import {
  defaultDreadmaneLionMotion,
  drawDreadmaneLion,
  upgradeDreadmaneLionArt,
} from "../src/dreadmane-lion-motion.mjs";
import { directionVector, poseAt } from "../src/player-motion.mjs";
import source from "../src/dreadmane-lion-data.mjs";
import {
  renderLayers,
  captureLayers,
  releaseLayers,
  capturedLayers,
} from "../src/render-order.mjs";

const actor = (d, action = "idle", frame = 0) => {
  const [faceX, faceY] = directionVector(d);
  return { faceX, faceY, animationAction: action, playerFrame: frame };
};
test("art palette upgrades old stock without replacing custom colors, sprites or animation data", () => {
  const old = structuredClone(source),
    before = JSON.stringify(old);
  const upgraded = upgradeDreadmaneLionArt(old);
  assert.notEqual(upgraded.palette.mane, old.palette.mane);
  assert.equal(JSON.stringify(old), before);
  assert.equal(upgraded.clips, old.clips);
  assert.equal(upgraded.joints, old.joints);
  old.palette.mane = "#123456";
  old.palette.body = "#654321";
  old.boneSprites = {
    "Dreadmane skull": {
      0: {
        width: 1,
        height: 1,
        x: 0,
        y: 0,
        palette: ["transparent", "#abcdef"],
        pixels: [1],
      },
    },
  };
  const custom = upgradeDreadmaneLionArt(old);
  assert.equal(custom.palette.mane, "#123456");
  assert.equal(custom.palette.body, "#654321");
  assert.equal(custom.boneSprites, old.boneSprites);
  assert.deepEqual(upgradeDreadmaneLionArt(custom), custom);
  const raw = structuredClone(source),
    saved = JSON.stringify(raw);
  drawDreadmaneLion(
    {
      fillRect() {
        assert.match(this.fillStyle, /^#[0-9a-f]{6}$/i);
      },
    },
    actor(0),
    0,
    raw,
  );
  assert.equal(
    JSON.stringify(raw),
    saved,
    "previewing an old rig must not mutate it",
  );
});
test("all 49 clips render every frame and half-frame in eight directions on the native grid", () => {
  const model = defaultDreadmaneLionMotion(),
    before = JSON.stringify(model);
  let invalid = false,
    rectangles = 0,
    poses = 0;
  const c = {
    fillRect(...values) {
      rectangles++;
      if (values.some((v) => !Number.isFinite(v) || !Number.isInteger(v)))
        invalid = true;
    },
  };
  for (const [name, clip] of Object.entries(model.clips))
    for (let d = 0; d < 8; d++) {
      for (let frame = 0; frame < clip.length; frame += 0.5) {
        drawDreadmaneLion(c, actor(d, name, frame), 0, model);
        poses++;
        const order = renderLayers(model, d);
        assert.equal(
          new Set(order).size,
          order.length,
          `${name}/${d}/${frame}: duplicate layers`,
        );
        for (const id of [
          "Dreadmane torso",
          "Dreadmane mane",
          "Dreadmane skull",
          "Dreadmane tail tuft",
          "Front leg L paw",
          "Front leg R paw",
          "Rear leg L paw",
          "Rear leg R paw",
        ])
          assert.ok(order.includes(id), id);
      }
    }
  assert.equal(poses, 26000);
  assert.ok(rectangles > 0);
  assert.equal(invalid, false);
  assert.equal(
    JSON.stringify(model),
    before,
    "rendering must preserve authored rig data",
  );
});
test("profile faces stay outside the mane throughout idle and roar; rear idle skull stays inside it", () => {
  const model = defaultDreadmaneLionMotion(),
    c = { fillRect() {} };
  for (const name of ["idle", "roar"])
    for (const d of [2, 6])
      for (let f = 0; f < model.clips[name].length; f += 0.5) {
        drawDreadmaneLion(c, actor(d, name, f), 0, model);
        const order = renderLayers(model, d),
          at = (id) => order.indexOf("Dreadmane " + id);
        assert.ok(at("mane") < at("skull"), `${name}/${d}/${f}: skull buried`);
        assert.ok(at("skull") < at("muzzle"));
        assert.ok(at("muzzle") < at("nose"));
      }
  for (const d of [3, 4, 5]) {
    drawDreadmaneLion(c, actor(d), 0, model);
    const order = renderLayers(model, d);
    assert.ok(
      order.indexOf("Dreadmane skull") < order.indexOf("Dreadmane mane"),
    );
    assert.ok(!order.includes("Dreadmane nose"));
  }
});
test("a forward paw does not pull its upper leg through the torso", () => {
  const model = defaultDreadmaneLionMotion(),
    c = { fillRect() {} },
    a = actor(6),
    pose = poseAt(model, "idle", 0);
  drawDreadmaneLion(c, a, 0, model, pose);
  const before = renderLayers(model, 6),
    upper = "Front leg R section 1";
  pose.frontPawR[0] = -50;
  drawDreadmaneLion(c, a, 0, model, pose);
  const after = renderLayers(model, 6);
  assert.equal(
    before.indexOf(upper) < before.indexOf("Dreadmane torso"),
    after.indexOf(upper) < after.indexOf("Dreadmane torso"),
  );
  assert.ok(
    after.indexOf("Front leg R paw") > after.indexOf("Dreadmane torso"),
  );
});
test("whole-part paintings and orders survive; new segments capture at their own joints", () => {
  const model = defaultDreadmaneLionMotion(),
    c = { fillRect() {} },
    a = actor(0);
  captureLayers(model);
  drawDreadmaneLion(c, a, 0, model);
  releaseLayers(model);
  const parts = capturedLayers(model, 0);
  assert.equal(
    parts.find((p) => p.id === "Front leg L section 2").bone,
    "elbowL",
  );
  assert.equal(parts.find((p) => p.id === "Front leg L paw").bone, "frontPawL");
  assert.equal(
    parts.find((p) => p.id === "Dreadmane tail tuft").bone,
    "tailTip",
  );
  const sprite = {
    width: 1,
    height: 1,
    x: 0,
    y: 0,
    palette: ["transparent", "#ff00ff"],
    pixels: [1],
  };
  model.boneSprites = {
    "Dreadmane body": { 0: sprite },
    "Front leg L": { 0: sprite },
    "Dreadmane tail": { 0: sprite },
  };
  const colors = [];
  c.fillRect = function () {
    colors.push(this.fillStyle);
  };
  drawDreadmaneLion(c, a, 0, model);
  const order = renderLayers(model, 0);
  assert.equal(colors.filter((v) => v === "#ff00ff").length, 3);
  for (const id of [
    "Dreadmane torso",
    "Dreadmane haunch",
    "Front leg L section 1",
    "Front leg L paw",
    "Dreadmane tail tuft",
  ])
    assert.ok(!order.includes(id), id);
  model.renderOrder = {
    0: ["Dreadmane skull", "Dreadmane mane", "Dreadmane body"],
  };
  drawDreadmaneLion(c, a, 0, model);
  assert.deepEqual(renderLayers(model, 0).slice(0, 3), model.renderOrder[0]);
});
