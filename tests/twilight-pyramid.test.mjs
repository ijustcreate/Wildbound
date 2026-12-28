import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/core.mjs';
import {pullCenter,tickQuicksand} from '../src/quicksand.mjs';
import { waterAt } from '../src/environment.mjs';
import { enableExpeditionLayers, expeditionRoom, focusExpeditionLayer, withExpeditionPlayer } from '../src/expedition-player-layers.mjs';
import { give } from '../src/items.mjs';
import { ASTRAL_BRIDLE } from '../src/museum-relic-items.mjs';
import { restoreSession, saveSession } from '../src/session.mjs';
import { trainInteraction, trainPrompt, trainWorldBlocked } from '../src/train-test.mjs';
import { tickTwilightConsumption } from '../src/twilight-reality.mjs';
import { TWILIGHT_PYRAMID_ARRIVAL, TWILIGHT_PYRAMID_CHAMBER, TWILIGHT_PYRAMID_EXIT, TWILIGHT_PYRAMID_RETURN,
  TWILIGHT_PYRAMID_RING, TWILIGHT_PYRAMID_ROOM, VOID_PYRAMID_DOOR_SILL, voidPyramidBodyBlocked, voidPyramidDoorAt,
  voidPyramidPose, voidPyramidQuicksandAt } from '../src/twilight-pyramid-layout.mjs';
import { twilightPyramidCanEnter } from '../src/twilight-pyramid-travel.mjs';
import { enterWildLands } from '../src/wild-lands.mjs';
import { MOONWALKER_SHOES } from '../src/wildbound-desktop-items.mjs';

const position = ({ x, y }) => ({ x, y });
const doorApproach = (door, gap = 18) => ({ x: door.x + door.normalX * gap, y: door.y + door.normalY * gap });

function expedition() {
  const game = new Game(() => .37, { deferWorld: true });
  const hero = game.addPlayer('keyboard', 'Iris');
  const guest = game.addPlayer('pad:0', 'Rowan');
  assert.ok(enterWildLands(game, { persistent: true }).ok);
  game.persist = () => {};
  game.trainTest.preparing = false;
  enableExpeditionLayers(game);
  hero.equipment.feet = MOONWALKER_SHOES;
  hero.twilightReality = true;
  focusExpeditionLayer(game);
  Object.assign(hero, TWILIGHT_PYRAMID_RETURN);
  return { game, hero, guest };
}

test('continuous quicksand basin has no solid island or invisible inner rim, but entrance still requires flight', () => {
  const { game, hero, guest } = expedition();
  const { x, y, innerY, outerY } = TWILIGHT_PYRAMID_RING;
  assert.equal(voidPyramidQuicksandAt(x, y + outerY - 5), true);
  assert.equal(voidPyramidQuicksandAt(x, y + outerY + 5), false);
  assert.equal(voidPyramidQuicksandAt(x, y + innerY - 5), true);
  assert.equal(voidPyramidQuicksandAt(x,y),true);
  assert.equal(waterAt(game,x,y),'quicksand');
  assert.deepEqual(position(pullCenter(game,x,y+90)),{x,y});
  Object.assign(hero,{x,y:y+90,jumpHeight:0,groundHeight:0,sink:9,wingHover:false});
  tickQuicksand(game,hero,{},.2);
  assert.ok(hero.y<y+90&&hero.sink>9,'inward drift continues across the former island');
  assert.equal(waterAt(game, x, y + outerY - 5), 'quicksand');
  const front = { x, y: y + innerY + 11 };
  const target = { x, y: y + innerY - 8 };
  Object.assign(hero, front, { jumpHeight: 75 });
  assert.equal(trainWorldBlocked(game, target.x, target.y, 8, false, true, 75, false, hero), false);
  hero.wingHover = true;
  assert.equal(trainWorldBlocked(game, target.x, target.y, 8, false, true, 75, false, hero), false);
  withExpeditionPlayer(game, guest, () => {
    assert.equal(waterAt(game, x, y + outerY - 5), 'grass');
    assert.equal(trainWorldBlocked(game, target.x, target.y, 8, false, true, 0, false, front), false);
  });
  Object.assign(hero, doorApproach(voidPyramidDoorAt(game.trainTest.time)), { jumpHeight: 75, wingHover: false });
  assert.equal(twilightPyramidCanEnter(game, hero), false);
  hero.broomMount = { kind: 'astral-steed', longJump: false };
  assert.equal(twilightPyramidCanEnter(game, hero), false);
  hero.broomMount.longJump = true;
  assert.equal(twilightPyramidCanEnter(game, hero), true);
});

test('the visible door follows the painted face across the die as it turns', () => {
  const { game, hero } = expedition();
  const center = TWILIGHT_PYRAMID_RING, earlier = voidPyramidDoorAt(-4);
  for (const time of [-4, 4]) {
    game.trainTest.time = time;
    const pose = voidPyramidPose(time), door = pose.door;
    assert.equal(pose.faces.length, 8);
    const face = pose.faces.find(side => side.index === 0 && side.lower);
    assert.ok(door.visible && face.visible);
    const sill = face.tip.map((coordinate, axis) => coordinate +
      ((face.a[axis] + face.b[axis]) / 2 - coordinate) * VOID_PYRAMID_DOOR_SILL);
    assert.ok(Math.abs(sill[0] - (door.x - center.x)) < 1e-9);
    assert.ok(Math.abs(sill[1] - (door.y - center.y - door.elevation)) < 1e-9);
    Object.assign(hero, doorApproach(door), { jumpHeight: 38, wingHover: true });
    assert.equal(twilightPyramidCanEnter(game, hero), true);
    Object.assign(hero, doorApproach(door, -12));
    assert.equal(twilightPyramidCanEnter(game, hero), false);
  }
  Object.assign(hero, doorApproach(earlier));
  assert.equal(twilightPyramidCanEnter(game, hero), false);
  Object.assign(hero, { x: center.x, y: center.y + 98 });
  assert.equal(twilightPyramidCanEnter(game, hero), false);
  game.trainTest.time = 14;
  const back = voidPyramidDoorAt(game.trainTest.time);
  assert.equal(back.visible, false);
  Object.assign(hero, doorApproach(back));
  assert.equal(twilightPyramidCanEnter(game, hero), false);
});

test('the solid cross-section turns and allows a visitor caught by a moving face to step out', () => {
  const { x, y } = TWILIGHT_PYRAMID_RING;
  const point = { x: x + 112, y };
  assert.equal(voidPyramidBodyBlocked(point.x, point.y, 0, 112, 0), false);
  assert.equal(voidPyramidBodyBlocked(point.x, point.y, 0, 112, -Math.PI / .88), true);
  assert.equal(voidPyramidBodyBlocked(x, y, 0, 0, 0), false);
  assert.equal(voidPyramidBodyBlocked(x, y, 0, 220, 0), false);
  assert.equal(voidPyramidBodyBlocked(point.x, point.y, 0, 112, -Math.PI / .88, { x: x + 103, y }), false);
});

test('normal broom controls reach the entrance, preserve the other explorer, and return via the chamber door', () => {
  const { game, hero, guest } = expedition();
  const guestStart = position(guest);
  assert.match(trainPrompt(game, hero), /FLY ACROSS THE QUICKSAND/);
  assert.ok(give(hero.inventory, 'flying_broom'));
  game.openInventory(hero);
  hero.ui.panel = 'pack';
  hero.ui.index = hero.inventory.findIndex(i => i?.type === 'flying_broom');
  game.inventoryAction(hero, 'use');
  assert.ok(hero.broomMount);
  const step = input => game.update(.05, { keyboard: input });
  for (let frame = 0; frame < 50 && !twilightPyramidCanEnter(game, hero); frame++) step({ y: -1 });
  assert.match(trainPrompt(game, hero), /ENTER THE VOID PYRAMID/);
  step({ interact: true });
  assert.equal(expeditionRoom(game, hero), TWILIGHT_PYRAMID_ROOM);
  assert.deepEqual(position(hero), TWILIGHT_PYRAMID_ARRIVAL);
  assert.equal(hero.broomMount, undefined);
  assert.equal(hero.inventory.filter(i => i?.type === 'flying_broom').length, 1);
  assert.equal(expeditionRoom(game, guest), null);
  assert.deepEqual(position(guest), guestStart);
  assert.equal(trainWorldBlocked(game, TWILIGHT_PYRAMID_CHAMBER.x + 195, TWILIGHT_PYRAMID_CHAMBER.y), true);

  const restored = restoreSession(JSON.parse(JSON.stringify(saveSession(game))));
  const copy = restored.players[0];
  assert.equal(expeditionRoom(restored, copy), TWILIGHT_PYRAMID_ROOM);
  assert.equal(copy.twilightReality, true);
  assert.deepEqual(position(copy), TWILIGHT_PYRAMID_ARRIVAL);
  for (let frame = 0; frame < 11; frame++) step({ y: 1 });
  assert.match(trainPrompt(game, hero), /LEAVE THE VOID PYRAMID/);
  step({ interact: true });
  assert.equal(expeditionRoom(game, hero), null);
  assert.deepEqual(position(hero), TWILIGHT_PYRAMID_RETURN);
  assert.equal(hero.twilightReality, true);

  // A traveler who abandons the Moonwalker Shoes inside returns to dry desert in surface reality.
  Object.assign(hero, doorApproach(voidPyramidDoorAt(game.trainTest.time)), { jumpHeight: 42, wingHover: true });
  assert.equal(trainInteraction(game, hero), true);
  assert.equal(expeditionRoom(game, hero), TWILIGHT_PYRAMID_ROOM);
  Object.assign(hero, TWILIGHT_PYRAMID_EXIT);
  hero.equipment.feet = null;
  assert.equal(tickTwilightConsumption(game, hero, 8), true);
  assert.equal(expeditionRoom(game, hero), null);
  assert.deepEqual(position(hero), TWILIGHT_PYRAMID_RETURN);
  assert.equal(hero.twilightReality, false);
});

test('a held Astral Steed jump reaches the door from the dry bank', () => {
  const { game, hero } = expedition();
  assert.ok(give(hero.inventory, ASTRAL_BRIDLE));
  game.openInventory(hero);
  hero.ui.panel = 'pack';
  hero.ui.index = hero.inventory.findIndex(i => i?.type === ASTRAL_BRIDLE);
  game.inventoryAction(hero, 'summon-astral-steed');
  assert.equal(hero.jumpHeight, 0);
  for (let frame = 0; frame < 45 && !expeditionRoom(game, hero); frame++)
    game.update(.05, { keyboard: { y: -1, jump: true, interact: true } });
  assert.equal(expeditionRoom(game, hero), TWILIGHT_PYRAMID_ROOM);
  assert.deepEqual(position(hero), TWILIGHT_PYRAMID_ARRIVAL);
});

test('wearable wings can carry an explorer from the dry bank to the entrance', () => {
  const { game, hero } = expedition();
  hero.equipment.shoulders = 'succubus_wings';
  for (let frame = 0; frame < 60 && !twilightPyramidCanEnter(game, hero); frame++)
    game.update(.05, { keyboard: { y: -1, jump: true } });
  assert.match(trainPrompt(game, hero), /ENTER THE VOID PYRAMID/);
  game.update(.05, { keyboard: { jump: true, interact: true } });
  assert.equal(expeditionRoom(game, hero), TWILIGHT_PYRAMID_ROOM);
  assert.equal(hero.wingHover, false);
});
