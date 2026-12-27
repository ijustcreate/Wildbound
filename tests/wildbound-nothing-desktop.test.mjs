import {lighthousePeople} from '../src/wildbound-twilight-lighthouse.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import native from '../wildbound-desktop-nothing.cjs';
import { NOTHING_CUTOUT_WORLD, NOTHING_EMPRESS, NOTHING_PORTAL, nothingHoleAt } from '../src/wildbound-desktop-portal.mjs';
import { desktopContainsPoint, moveOnNothingDesktop, nothingDesktopItemAt } from '../src/wildbound-desktop-traversal.mjs';
import { MOONWALKER_SHOES } from '../src/wildbound-desktop-items.mjs';
import { MOONWALK_STEPS, startMoonwalk, tickMoonwalk } from '../src/wildbound-desktop-moonwalk.mjs';
import { NORTH_PYRAMID, northDesertBiome, northDesertLandMargin, northDesertPyramidBlocked } from '../src/wildbound-north-desert.mjs';
import { sketchGround, sketchSurface, sketchSurfaceAt } from '../src/wild-lands-geography.mjs';
import { tickTwilightCrossing, tickTwilightFall, twilightEdgeSample, twilightSwimPresentation,
  twilightVeilContour, twilightVoidSwimmer, TWILIGHT_MAP_BOUNDS,
  TWILIGHT_MOONWALKER_RETURN_DISTANCE, TWILIGHT_WING_BEACON_DISTANCE } from '../src/wildbound-twilight-edge.mjs';

test('native game-window mask cuts a pixel lake, keeps its castaway island, and preserves the title bar', () => {
  const frame = { x: -700, y: 120, width: 630, height: 500 };
  const content = { x: -692, y: 150, width: 614, height: 462 };
  const outline = NOTHING_CUTOUT_WORLD.map(([x, y]) => [300 + x - NOTHING_PORTAL.x, 220 + y - NOTHING_PORTAL.y]);
  const regions = native.createNothingWindowShape(frame, content, [outline]);
  const keeps = (x, y) => regions.some(r => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height);
  assert.ok(keeps(300, 15));
  assert.equal(keeps(308, 250), false);
  assert.ok(keeps(328, 227));
  assert.equal(keeps(400, 250), false);
  assert.equal(nothingHoleAt(NOTHING_EMPRESS.x, NOTHING_EMPRESS.y), false);
  assert.equal(nothingHoleAt(NOTHING_PORTAL.x + 90, NOTHING_PORTAL.y), true);
  assert.deepEqual(native.createNothingWindowShape(frame, content, []), []);
});

test('a tall native opening keeps the islet, title and HUD in their window region', () => {
  const frame = { x: -1000, y: 80, width: 1440, height: 990 };
  const content = { x: -994, y: 118, width: 1428, height: 944 };
  const portal = [[80, 35], [1300, 35], [1300, 720], [80, 720], [80, 35],
    [552, 240], [900, 240], [900, 480], [552, 480], [552, 240], [80, 35]];
  const { solid, openings } = native.createNothingWindowMask(frame, content, [portal]);
  const includes = (rectangles, x, y) => rectangles.some(r => x >= r.x && x < r.x + r.width && y >= r.y && y < r.y + r.height);
  const keeps = (x, y) => includes(solid, x, y);
  assert.ok(solid.length);
  assert.equal(keeps(106, 588), false);
  assert.ok(keeps(656, 388));
  assert.ok(keeps(650, 12));
  assert.ok(keeps(1350, 840));
  assert.ok(includes(openings, 100, 550));
  assert.equal(includes(openings, 650, 350), false);
  const first = openings[0], left = content.x - frame.x, top = content.y - frame.y;
  assert.ok(keeps(left + first.x - 1, top + first.y));
  assert.equal(keeps(left + first.x, top + first.y), false);
});

test('overlapping HUD and popup bounds stay solid in a desktop opening', () => {
  const frame = { x: 100, y: 40, width: 400, height: 320 };
  const content = { x: 108, y: 70, width: 384, height: 282 };
  const holes = [[[20, 20], [300, 20], [300, 240], [20, 240]]];
  const hud = { x: 40.5, y: 41.5, width: 109, height: 28 };
  const popup = { x: 95, y: 58, width: 102, height: 80 };
  const { solid, openings } = native.createNothingWindowMask(frame, content, holes, [hud, popup]);
  const includes = (rectangles, x, y) => rectangles.some(rect =>
    x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height);
  for (const [x, y] of [[45, 45], [108, 64], [190, 136]]) {
    assert.ok(includes(solid, x + 8, y + 30));
    assert.equal(includes(openings, x, y), false);
  }
  assert.ok(includes(openings, 209, 65));
  assert.equal(includes(solid, 217, 95), false);
  const fullCover = { x: 0, y: 0, width: content.width, height: content.height };
  assert.deepEqual(native.createNothingWindowMask(frame, content, holes, [fullCover]), { solid: [], openings: [] });
});

test('the line connecting the rim and islet contours leaves no solid pixels across the opening', () => {
  const frame = { x: 0, y: 0, width: 240, height: 220 };
  const hole = [[10, 10], [210, 10], [210, 190], [10, 190], [10, 10],
    [80, 72], [136, 72], [136, 118], [80, 118], [80, 72], [10, 10]];
  const { solid } = native.createNothingWindowMask(frame, frame, [hole]);
  const keeps = (x, y) => solid.some(rect =>
    x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height);
  assert.equal(keeps(44, 40), false);
  assert.equal(keeps(55, 50), false);
  assert.equal(keeps(100, 80), true);
});

test('desktop movement crosses only adjoining monitor surfaces, including negative origins', () => {
  const displays = [{ x: -100, y: -20, width: 100, height: 100 }, { x: 0, y: 10, width: 100, height: 66 }];
  const crossing = moveOnNothingDesktop(displays, { x: -3, y: 14 }, 8, 0);
  assert.ok(crossing.x > 4 && crossing.x < 6);
  const missingPixels = moveOnNothingDesktop(displays, { x: -3, y: 3 }, 50, 0);
  assert.ok(missingPixels.x < 0);
  const noGapWarp = moveOnNothingDesktop(displays, { x: 105, y: 153 }, 100, 20);
  assert.ok(desktopContainsPoint(displays, noGapWarp.x, noGapWarp.y));
});

test('desktop loot does not announce a prompt and starts its quiet dissolution at three seconds', () => {
  const item = { arrivedAt: 6, type: 'potion' };
  assert.equal(nothingDesktopItemAt(item, 8.999).dissolving, 0);
  assert.ok(nothingDesktopItemAt(item, 9).dissolving > 0);
  assert.equal(nothingDesktopItemAt(item, 9.2), null);
});

test('Moonwalk ignores intermediate collision and preserves facing and the companion position', () => {
  const pet = { x: 92, y: 120 };
  const player = { hp: 10, x: 100, y: 120, faceX: 1, faceY: 0, inventory: [], hunterPet: pet, equipment: { feet: MOONWALKER_SHOES } };
  let saves = 0;
  const game = { phase: 'play', blocked: x => x < 16 || x > 45 && x < 77, persist: () => saves++ };
  assert.equal(startMoonwalk(game, player), true);
  assert.equal(MOONWALK_STEPS, 8);
  tickMoonwalk(game, player, .42);
  assert.equal(player.x, 56);
  assert.equal(player.faceX, 1);
  assert.equal(player.animationAction, 'walk');
  tickMoonwalk(game, player, .43);
  assert.equal(player.x, 16);
  assert.equal(player.nothingMoonwalk, undefined);
  assert.equal(pet.x, 92);
  assert.equal(saves, 1);
});

test('the north-central desert replaces one-third of the adjacent sea and connects its dry pyramid cap to the mainland', () => {
  let dry = 0, samples = 0;
  for (let x = 7100; x < 11200; x += 40) for (let y = -4300; y < 0; y += 40) {
    dry += Number(northDesertLandMargin(x, y) >= 0);
    samples++;
  }
  assert.ok(dry / samples > .30 && dry / samples < .36);
  assert.equal(sketchGround(NORTH_PYRAMID.x, NORTH_PYRAMID.y), 'desert');
  for (let y = -1700; y <= 1040; y += 40) {
    assert.equal(sketchSurface(NORTH_PYRAMID.x, y), 'grass');
    assert.equal(sketchSurfaceAt(NORTH_PYRAMID.x, y), 'grass');
  }
  assert.equal(northDesertPyramidBlocked(NORTH_PYRAMID.x, NORTH_PYRAMID.y, 8), true);
  assert.equal(northDesertPyramidBlocked(NORTH_PYRAMID.x, NORTH_PYRAMID.y + 70, 8), false);
});

test('the two annotated wooded shoulders meet a continuous ocean-facing desert beach',()=>{
  const forest=[[5745,1082],[6630,990],[7930,616],[8160,822],[10470,183],[10613,36],[10830,598],[10523,860]];
  for(const [x,y] of forest){
    assert.equal(sketchGround(x,y),'forest');
    assert.equal(sketchSurface(x,y),'grass');
    assert.equal(sketchSurfaceAt(x,y),'grass');
  }
  for(const [dx,dy] of [[0,-1],[-1,-.28],[1,-.22],[-1,.08],[1,.08]]){
    let sawSand=false,sequentialBeach=0,reachedWater=false;
    for(let i=0;i<130;i++){
      const x=NORTH_PYRAMID.x+dx*i*18,y=NORTH_PYRAMID.y+dy*i*18;
      if(sketchSurfaceAt(x,y)!=='grass'){reachedWater=true;break;}
      const material=northDesertBiome(x,y);
      if(material==='beach'){sawSand=true;sequentialBeach++;}
      else if(sawSand)assert.fail('Ocean-facing beach coverage must continue to the waterline');
    }
    assert.ok(reachedWater&&sequentialBeach>=6);
  }
});

test('the Twilight Void fades ordinary falls, lets Moonwalkers swim freely, and returns both at their proper boundary', () => {
  for (const [anchorX, anchorY] of [[9530,-9300],[20600,5150],[11400,10560],[-1200,5480]]) {
    const edge = twilightEdgeSample(anchorX, anchorY);
    const at = distance => ({ x: edge.x + edge.inwardX * distance, y: edge.y + edge.inwardY * distance });
    const previous = at(20), over = at(-22), beyondWings = at(-115);
    const cues = [];
    const game = { time: 4, trainTest: { design: { wildLands: true } }, onSound: name => cues.push(name) };
    const { left, right, top, bottom } = TWILIGHT_MAP_BOUNDS;
    assert.ok(beyondWings.x > left + 10 && beyondWings.x < right - 10);
    assert.ok(beyondWings.y > top + 10 && beyondWings.y < bottom - 10);
    assert.equal(sketchSurface(previous.x, previous.y), 'water');
    const swimmer = { ...over, hp: 32, equipment: {} };
    assert.ok(tickTwilightCrossing(game, swimmer, previous, .1));
    assert.equal(swimmer.hp, 32);
    assert.ok(twilightSwimPresentation(swimmer).falling);
    assert.ok(tickTwilightFall(game, swimmer, .51));
    assert.equal(twilightSwimPresentation(swimmer).alpha, 0);
    assert.ok(twilightEdgeSample(swimmer.x, swimmer.y).signed < 0);
    assert.ok(tickTwilightFall(game, swimmer, .21));
    assert.ok(twilightSwimPresentation(swimmer).alpha > 0 && twilightSwimPresentation(swimmer).alpha < 1);
    assert.ok(swimmer.swimming);
    assert.ok(twilightEdgeSample(swimmer.x, swimmer.y).signed > 0);
    assert.ok(tickTwilightFall(game, swimmer, .4));
    assert.equal(twilightSwimPresentation(swimmer).alpha, 1);
    assert.equal(tickTwilightFall(game, swimmer, .1), false);
    const boots = { ...over, hp: 32, equipment: { feet: MOONWALKER_SHOES } };
    assert.equal(tickTwilightCrossing(game, boots, previous, .1), false);
    assert.ok(twilightVoidSwimmer(game, boots));
    assert.equal(tickTwilightCrossing(game, boots, previous, 85), false);
    assert.ok(twilightVoidSwimmer(game, boots));
    Object.assign(boots, at(-131));
    assert.equal(tickTwilightCrossing(game, boots, over, .1),false);
    assert.ok(twilightEdgeSample(boots.x, boots.y).signed > -131);
    assert.ok(twilightVoidSwimmer(game, boots));
    let pushed=false,faded=false,returned=false;
    for(let t=0;t<180;t++){if(!tickTwilightFall(game,boots,.05)){boots.x-=edge.inwardX*4;boots.y-=edge.inwardY*4;tickTwilightCrossing(game,boots,over,.05);}assert.ok(twilightEdgeSample(boots.x,boots.y).signed>=-155.1);const a=twilightSwimPresentation(boots).alpha;if(a<.7&&a>0)pushed=true;if(a===0)faded=true;if(twilightEdgeSample(boots.x,boots.y).signed>0){returned=true;break;}}
    assert.ok(pushed&&faded&&returned);for(let t=0;t<20;t++)tickTwilightFall(game,boots,.05);assert.equal(twilightSwimPresentation(boots).alpha,1);assert.ok(twilightEdgeSample(boots.x,boots.y).signed>0);assert.equal(twilightVoidSwimmer(game,boots),false);
    Object.assign(boots, over);
    assert.equal(tickTwilightCrossing(game, boots, previous, .1), false);
    assert.ok(twilightVoidSwimmer(game, boots));
    Object.assign(boots, previous);
    assert.equal(tickTwilightCrossing(game, boots, over, .1),true,'one-way waterfall cannot swim back uphill');
    assert.ok(twilightEdgeSample(boots.x,boots.y).signed<0);
    assert.ok(twilightVoidSwimmer(game,boots));
    const wings = { ...over, hp: 32, equipment: {}, wingHover: true };
    assert.equal(tickTwilightCrossing(game, wings, previous, .1), false);
    Object.assign(wings, beyondWings);
    assert.ok(tickTwilightCrossing(game, wings, previous, .1));
    assert.equal(wings.wingHover, false);
    assert.deepEqual(cues, ['splash','portal','splash','portal','portal']);
  }
});

test('the rendered Twilight Veil follows the corresponding return distance around sides and corners', () => {
  const walking = twilightVeilContour();
  const onBoots = { equipment: { feet: MOONWALKER_SHOES } };
  assert.equal(twilightVeilContour({ ...onBoots, broomMount: {} }), walking);
  assert.equal(twilightVeilContour({ ...onBoots, wingHover: true }), walking);

  for (const [contour, distance] of [[walking, TWILIGHT_WING_BEACON_DISTANCE],
    [twilightVeilContour(onBoots), TWILIGHT_MOONWALKER_RETURN_DISTANCE]]) {
    for (const [index, [x, y]] of contour.entries()) {
      const [nextX, nextY] = contour[(index + 1) % contour.length];
      for (const t of [0, .25, .5, .75]) {
        const sample = twilightEdgeSample(x + (nextX - x) * t, y + (nextY - y) * t);
        assert.ok(Math.abs(sample.signed + distance) < .1, `Contour segment ${index} at ${t}`);
      }
    }
  }
});

test('all three witnesses face their actual motion around the whole path',()=>{
  const witnesses=time=>lighthousePeople({time,players:[],trainTest:{design:{wildLands:true}}})
    .filter(actor=>actor.id.startsWith('nothing-witness-'));
  for(let i=0;i<128;i++){
    const t=i*.1, current=witnesses(t), next=witnesses(t+.001);
    assert.equal(current.length,3);
    current.forEach((actor,index)=>{
      const dx=next[index].x-actor.x,dy=next[index].y-actor.y;
      assert.ok(actor.moving && (actor.faceX*dx+actor.faceY*dy)>.999*Math.hypot(dx,dy));
    });
  }
});
