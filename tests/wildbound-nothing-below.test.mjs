import assert from 'node:assert/strict';
import test from 'node:test';
import { Game } from '../src/core.mjs';
import { enterWildLands } from '../src/wild-lands.mjs';
import { saveSession, restoreSession } from '../src/session.mjs';
import {desktopExplorerScale,DESKTOP_EXPLORER_MIN_SCALE} from '../src/wildbound-desktop-platforms.mjs';
import { belowWalkablePane, tickBelowNothing } from '../src/wildbound-nothing-below.mjs';
import { NOTHING_PORTAL, NOTHING_SHORE, NOTHING_EMPRESS_ARRIVAL, nothingHoleAt } from '../src/wildbound-nothing-layout.mjs';
import { EMPRESS_PEARL } from '../src/wildbound-desktop-items.mjs';

test('a browser jump can miss the islet, move below, and open real inventory with Interact and explicitly recall using pearl or safe no-pearl option', () => {
  const game = new Game(() => .42, {deferWorld:true});
  const player = game.addPlayer('keyboard', 'Explorer');
  assert.ok(enterWildLands(game, {persistent:true}).ok);
  game.trainTest.preparing = false;
  game.trainTest.streamDisabled = true;
  game.persist = () => {};
  const step = input => game.update(1/60, {keyboard:input});
  function jumpFromBank() {
    const x = NOTHING_PORTAL.x - 93;
    let y = NOTHING_SHORE.y;
    while (y > NOTHING_PORTAL.y && !nothingHoleAt(x,y-1)) y--;
    Object.assign(player, {x, y:y+2});
    step({});
    for (let i = 0; i < 75 && !player.nothingDesktop; i++) step({jump:i<20, y:-1});
    assert.equal(player.nothingDesktop?.mode, 'below');
    return player.nothingDesktop;
  }
  const lower = jumpFromBank();
  const first = {x:lower.x, y:lower.y};
  assert.equal(desktopExplorerScale(lower),1);
  for (let i = 0; i < 42; i++) step({x:1});
  assert.equal(desktopExplorerScale(lower),DESKTOP_EXPLORER_MIN_SCALE);
  assert.ok(lower.x > first.x + 24 && lower.y > first.y + 8);
  const reopened = restoreSession(JSON.parse(JSON.stringify(saveSession(game)))).players[0];
  assert.equal(reopened.nothingDesktop, undefined);
  assert.ok(!nothingHoleAt(reopened.x, reopened.y));
  step({interact:true});assert.ok(player.ui&&player.nothingDesktop);
  player.ui.panel='pack';player.ui.index=0;game.inventoryAction(player,'nothing-shore');
  assert.equal(player.nothingDesktop, undefined);
  assert.deepEqual({x:player.x, y:player.y}, lower.home);
  jumpFromBank();player.inventory.unshift({type:EMPRESS_PEARL,qty:1});
  step({interact:true});assert.ok(player.ui&&player.nothingDesktop);game.inventoryAction(player,'close');assert.equal(player.ui,null);step({interact:true});assert.ok(player.nothingDesktop&&!player.ui,'held Y cannot reopen or return');step({});step({interact:true});assert.ok(player.ui&&player.nothingDesktop);
  player.ui.panel='pack';player.ui.index=0;game.inventoryAction(player,'empress-pearl');assert.ok(player.nothingDesktop.pearlReturn&&!player.ui);
  for(let i=0;i<20;i++)step({interact:true});assert.ok(player.nothingDesktop,'portal charges before recall');
  for(let i=0;i<25;i++)step({});assert.equal(player.nothingDesktop, undefined);
  assert.deepEqual({x:player.x, y:player.y}, NOTHING_EMPRESS_ARRIVAL);assert.equal(player.inventory.filter(v=>v?.type===EMPRESS_PEARL).length,1);assert.ok(game.effects.some(e=>e.text==='Welcome back.'));assert.equal(game.portalTransition.effect,'portkey');
});

test('the lower explorer slides along a diagonal pane edge and stays visible after a resize', () => {
  const area = points => belowWalkablePane({paneOutline:points, unproject:(x,y)=>[x,y]});
  const state = {x:40, y:55, fallTime:0, step:0, walkablePane:area([[0,0],[200,0],[0,200]])};
  for (let i = 0; i < 240; i++) tickBelowNothing(state,{x:1,y:1},1/60);
  assert.ok(state.x + state.y <= 183 && state.x > 40 && state.y > 55);
  state.walkablePane = area([[0,0],[90,0],[90,75],[0,75]]);
  tickBelowNothing(state,{},1/60);
  assert.ok(state.x <= 76 && state.y <= 71);
});
