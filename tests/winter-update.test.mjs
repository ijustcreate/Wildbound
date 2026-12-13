import test from 'node:test';import assert from 'node:assert/strict';
import {Game,EVENTS} from '../src/core.mjs';import {iceWorld,iceMotion,tickSnow,interactIce,ICE_PROPS,snowCoverDepth,snowShadowFactor} from '../src/ice-world.mjs';import {meleeProfile,meleeTargetInArc} from '../src/melee-geometry.mjs';import {navigateEnemy} from '../src/navigation.mjs';import {waterAt} from '../src/environment.mjs';import {saveSession,restoreSession} from '../src/session.mjs';
import {winterLanternFrame,winterLightSources} from '../src/winter-night.mjs';
const game=(env,seed)=>{const g=new Game();if(seed!==undefined)g.seed=seed;g.environment=env;g.addPlayer('keyboard');g.start();g.openingBoard=false;g.scenery=[];return g;};

test('the ice lodge lantern loops through six poses while the frame stays anchored', () => {
  const frames = [0, .15, .28, .40, .50, .65].map(winterLanternFrame);
  const first = frames[0];
  assert.equal(new Set(frames.map(frame => frame.pixels.join(','))).size, 6);
  assert.equal(winterLanternFrame(.129), first);
  assert.equal(winterLanternFrame(.130), frames[1]);
  assert.equal(winterLanternFrame(.710), first);
  for (const frame of frames) {
    assert.deepEqual([frame.width, frame.height, frame.x, frame.y], [25, 65, -11, -62]);
    for (const [index, pixel] of frame.pixels.entries()) {
      const x = index % first.width, y = Math.floor(index / first.width);
      if (x >= 8 && x <= 13 && y >= 10 && y <= 18) continue;
      assert.equal(pixel, first.pixels[index]);
    }
  }
  const snow = {...iceWorld(42), generatedEnvironment: 'ice'};
  const fixture = snow.scenery.find(prop => prop.id === 'winter:lantern:0');
  const light = winterLightSources(snow).find(source => source.owner === 'prop:winter:lantern:0');
  assert.equal(fixture.kind, 'winter_lantern');
  assert.equal(light.x, fixture.x);
  assert.equal(light.y, fixture.y + fixture.size * .19);
});

test('ice has distinct winter scenery and a contiguous frozen lake',()=>{const w=iceWorld(42);assert.ok(w.scenery.every(p=>ICE_PROPS.includes(p.kind)));for(const kind of ICE_PROPS)assert.ok(w.scenery.some(p=>p.kind===kind),kind);for(let y=10;y<18;y++)for(let x=10;x<17;x++)assert.equal(w.terrain[y*50+x],'ice');});
test('ice caches are uncommon and roll potion quantity plus the Santa hat chance',()=>{const w=iceWorld(42);assert.ok(w.scenery.filter(p=>p.kind==='winter_cache').length<10);const g=game('ice'),p=g.players[0];p.x=500;p.y=500;g.scenery=[{kind:'winter_cache',x:500,y:490,size:40}];g.random=()=>.05;assert.equal(interactIce(g,p),true);assert.equal(g.storageFor(p).find(l=>l.type==='potion').qty,1);assert.ok(g.storageFor(p).some(l=>l.type==='santa_hat'));});
test('deep snow buries the lower sprite edge and softens ground shadows',()=>{const g=game('ice');g.snowDepth=0;assert.equal(snowCoverDepth(g,800,800),0);assert.equal(snowShadowFactor(g,800,800),1);g.snowDepth=1;assert.ok(snowCoverDepth(g,800,800)>=13.5);assert.ok(snowCoverDepth(g,800,800)<=18);assert.ok(snowShadowFactor(g,800,800)<=.37);});
test('ice builds momentum, coasts on release, brakes with snow, and stops on snow terrain',()=>{const g=game('ice'),p=g.players[0];p.x=432;p.y=448;for(let i=0;i<20;i++)iceMotion(g,p,1,0,133,.05);assert.ok(p.slideX>100);const drift=iceMotion(g,p,0,0,133,.05).dx;assert.ok(drift>0);const v=p.slideX;g.snowDepth=1;const snowDrift=iceMotion(g,p,0,0,133,.05).dx;assert.ok(snowDrift<v*.05);g.terrain.fill('snow');assert.equal(iceMotion(g,p,0,0,133,.05).dx,0);assert.equal(p.slideX,0);});
test('blizzard only starts on ice, builds slowing snow, and persists in saves',()=>{const i=EVENTS.findIndex(e=>e.type==='blizzard');assert.ok(i>=0);for(const env of ['house','forest','desert']){const g=game(env);g.spawnEvent(i);assert.equal(g.weather,null);}const g=game('ice');g.spawnEvent(i);tickSnow(g,22);assert.equal(g.snowDepth,1);const p=g.players[0];p.x=600;p.y=600;g.moveActor(p,40,0);assert.ok(p.x<630);const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(restored.snowDepth,1);assert.equal(restored.weather.type,'blizzard');g.weather=null;tickSnow(g,150);assert.equal(g.snowDepth,0);});
test('winter berries gather once and winter caches reopen without refilling',()=>{
 const g=game('ice'),p=g.players[0];p.x=500;p.y=500;
 g.scenery=[{kind:'frost_shrub',x:500,y:490,size:40}];assert.equal(interactIce(g,p),true);assert.equal(interactIce(g,p),false);
 g.scenery=[{kind:'winter_cache',x:500,y:490,size:40}];const floor=g.loot.length;assert.equal(interactIce(g,p),true);assert.equal(g.loot.length,floor);
 const loot=g.storageFor(p);g.inventoryAction(p,'lootAll');assert.equal(loot.some(Boolean),false);assert.equal(interactIce(g,p),true);assert.equal(g.storageFor(p),loot);assert.equal(loot.some(Boolean),false);
});

test('Krampus is ice-only and drops his whip',()=>{const index=EVENTS.findIndex(e=>e.kind==='krampus');assert.ok(index>=0);const g=game('ice');g.spawnEvent(index);assert.equal(g.enemies[0].kind,'krampus');g.enemyLoot(g.enemies[0]);assert.ok(g.loot.some(l=>l.type==='krampus_whip'));});
test('melee reach separates daggers, swords, and the Krampus whip',()=>{const p={x:0,y:0,faceX:1,faceY:0,attackReach:1,attackArc:90,equipment:{hand1:'dagger'}};assert.equal(meleeProfile(p).range,54);assert.equal(meleeTargetInArc(p,{x:50,y:0},meleeProfile(p)),true);p.equipment.hand1='sword';assert.equal(meleeTargetInArc(p,{x:70,y:0},meleeProfile(p)),true);p.equipment.hand1='krampus_whip';assert.equal(meleeProfile(p).range,112);assert.equal(meleeTargetInArc(p,{x:105,y:0},meleeProfile(p)),true);});
test('lion prowls when locked out, then routes through an open front door to its target',()=>{const g=game('house',42);g.terrain.fill('grass');const lion={kind:'lion',x:1200,y:800,speed:85,hp:100,state:'hunt'},p={x:900,y:904};const initial={x:lion.x,y:lion.y};for(let i=0;i<50;i++){g.time+=.05;navigateEnemy(g,lion,p,.05);}assert.ok(Math.hypot(lion.x-initial.x,lion.y-initial.y)>50,'prowls outside');const front=g.house.doors.find(d=>d.kind==='door'&&d.y===1104&&d.x<=800&&d.x+d.w>800);assert.ok(front,'front door spans central gallery');front.open=true;for(let i=0;i<450;i++){g.time+=.05;navigateEnemy(g,lion,p,.05);}assert.ok(Math.hypot(lion.x-p.x,lion.y-p.y)<60,JSON.stringify(lion));});
test('house walls and furniture stop feet at visible edges; players can enter exact-bound pools',()=>{const g=game('house'),p=g.players[0];g.terrain.fill('grass');p.x=540;p.y=450;g.moveActor(p,0,100);assert.ok(Math.abs(p.y-472)<3,p.y);p.x=560;p.y=560;g.moveActor(p,0,40);const table=g.house.furniture.find(o=>o.kind==='table'&&o.x<=p.x&&o.x+o.w>=p.x&&o.y>560);
 assert.ok(table);assert.ok(Math.abs(p.y-(table.y-8))<3,p.y);g.house.pools=[{x:900,y:242,w:250,h:158}];assert.equal(waterAt(g,901,241),'grass');assert.equal(waterAt(g,901,243),'water');assert.equal(waterAt(g,1151,300),'grass');p.x=1000;p.y=220;g.moveActor(p,0,100);assert.ok(Math.abs(p.y-320)<.01);});
