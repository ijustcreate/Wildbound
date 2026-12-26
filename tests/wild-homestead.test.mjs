import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {defaultHouse,HOUSE_KEY,HOUSE_STATE_KEY} from '../src/house-design.mjs';
import publishedVilla from '../src/published-garden-villa.mjs';
import {insideHouse} from '../src/expansion.mjs';
import {waterAt} from '../src/environment.mjs';
import {WILD_HOMESTEAD,WILDS_OVERLOOK,VILLA_OVERLOOK,alignOverlookGate,removeOverlookBorderTrees,hasOverlookGarden} from '../src/overlook-maze-layout.mjs';
import {trainInteraction,trainPrompt} from '../src/train-test.mjs';
import {enterWildLands,wildLandsDesign} from '../src/wild-lands.mjs';
import {restoreWildLands,snapshotWildLands} from '../src/wild-lands-session.mjs';
import {HOMESTEAD_HEARTH,wildHomestead,snapshotWildHomestead,restoreWildHomestead} from '../src/wild-homestead-layout.mjs';
import {wildLandsGround,wildLandsSurface} from '../src/wild-lands-world.mjs';
import {nativeWildBiome,nativeWildIceMotion,nativeWildTile} from '../src/wild-native-biomes.mjs';
import {supportHeight} from '../src/jumping.mjs';

test('Villa gameplay sizes preserve authored coordinates in save IDs and close the wall gaps',()=>{
 for(const source of [defaultHouse(),structuredClone(publishedVilla)]){
  const original=structuredClone(source);
  const home=wildHomestead({wildLands:true,wildHomesteadSource:source});
  const bed=home.furniture.find(f=>f.kind==='bed'),old=source.furniture.find(f=>f.kind==='bed');
  assert.deepEqual([bed.w,bed.h,bed.id],[51,56,`homestead:bed:${old.x}:${old.y}`]);
  for(const [i,d] of home.doors.entries()){
   const raw=source.doors[i];
   assert.equal(d.id,`homestead:${raw.kind}:${raw.x}:${raw.y}`);
   if(d.kind==='garage'){assert.equal(d.w,raw.w);continue;}
   assert.equal(Math.max(d.w,d.h),d.kind==='gate'?52:36);
   const horizontal=d.w>d.h;
   for(let n=-1;n<=Math.max(d.w,d.h);n++){
    const x=d.x+(horizontal?n:8),y=d.y+(horizontal?8:n);
    const solid=home.walls.some(w=>x>=w.x&&x<w.x+w.w&&y>=w.y&&y<w.y+w.h);
    assert.equal(solid,n===-1||n===Math.max(d.w,d.h),d.id+' at '+n);
   }
  }
  assert.deepEqual(source,original);
 }
});

function start(){
 const game=new Game(()=>.5);game.addPlayer('keyboard','Homestead visitor');
 game.start();game.openingBoard=false;game.persist=()=>{};game.onSound=()=>{};
 assert.ok(enterWildLands(game).ok);game.trainTest.preparing=false;
 game.update(.05,{keyboard:{}});
 return {game,player:game.players[0],home:wildHomestead(game.trainTest.design)};
}

test('the Homestead and Overlook flanks stay grassy as Frostmere snow reaches the north entrance',()=>{
 const design=wildLandsDesign(),trainTest={design,streamDisabled:true};
 const {entrance,gate}=WILDS_OVERLOOK;
 for(const [x,y] of [[7484,5518],[8844,5518],[gate.x,gate.y+64],[WILD_HOMESTEAD.x,WILD_HOMESTEAD.y]]){
  assert.equal(wildLandsGround(design,x,y),'house');
  assert.equal(nativeWildBiome(design,x,y),'house');
  assert.equal(wildLandsSurface(design,x,y),'grass');
  const p={x,y,slideX:12,slideY:5};
  assert.deepEqual(nativeWildIceMotion({trainTest},p,1,0,120,1/60),{dx:2,dy:0});
  assert.equal(p.slideX,0);
 }
 const northY=entrance.y-80;
 assert.equal(wildLandsGround(design,entrance.x,northY),'ice');
 assert.equal(nativeWildBiome(design,entrance.x,northY),'ice');
 assert.equal(nativeWildTile(trainTest,entrance.x,northY),'snow');
 assert.equal(wildLandsGround(design,8200,4240),'ice');
 assert.equal(nativeWildBiome(design,9380,5500),'ice');
 assert.equal(nativeWildTile(trainTest,9200,5712),'ice','the eastern frozen lake keeps its slide surface');
 const pool=wildHomestead(design).pools[0];
 assert.equal(wildLandsSurface(design,pool.x+pool.w/2,pool.y+pool.h/2),'water');
});

test('both stock Villas move the board onto a walkable rug left of the carpeted room',()=>{
 const previous=globalThis.document;
 try{
  for(const browser of [false,true]){
   if(browser)globalThis.document={};
   else delete globalThis.document;
   const source=defaultHouse();
   const home=wildHomestead({wildLands:true,wildHomesteadSource:source});
   const rug=home.furniture.find(f=>f.id==='homestead:board-rug');
   assert.ok(rug&&home.board.x<WILD_HOMESTEAD.x);
   assert.ok(rug.x<home.board.x&&rug.y<home.board.y&&rug.x+rug.w>home.board.x+home.board.w);
   assert.ok(rug.y+rug.h>=home.board.y+home.board.h+24,'the rug extends out into the approach');
   assert.ok(home.floors.some(f=>rug.x>=f.x&&rug.y>=f.y&&rug.x+rug.w<=f.x+f.w&&rug.y+rug.h<=f.y+f.h));
   assert.ok(!source.furniture.some(f=>f.id===rug.id),'the authored house stays intact');
  }
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('Wilds loads the active main-game house and leaves its saved library and draft intact',()=>{
 const old=globalThis.localStorage,design=defaultHouse();
 design.name='A saved custom house';
 design.floorZones=[{x:496,y:496,w:240,h:176,material:'carpet'}];
 design.furniture.push({kind:'bed',x:670,y:698,w:24,h:48});
 const draft=JSON.stringify({draft:{id:'uncommitted',house:defaultHouse()}});
 const library=JSON.stringify({active:'custom',designs:[{id:'custom',house:design}]});
 const values=new Map([[HOUSE_KEY,library],[HOUSE_STATE_KEY,draft]]);
 globalThis.localStorage={getItem:key=>values.get(key)??null,setItem:(key,value)=>values.set(key,value)};
 try{
  const {game,home}=start(),dx=WILD_HOMESTEAD.x-800,dy=WILD_HOMESTEAD.y-800;
  assert.equal(home.name,design.name);
  assert.deepEqual(home.paths.map(({x,y})=>[x-dx,y-dy]),design.paths.map(({x,y})=>[x,y]));
  assert.equal(home.floorZones[0].material,'carpet');
  assert.deepEqual([home.floorZones[0].x,home.floorZones[0].y],[496+dx,496+dy]);
  assert.equal(home.rooms.length,design.rooms.length);
  assert.equal(home.trees.length,design.trees.length);
  assert.notDeepEqual(home.hearth,HOMESTEAD_HEARTH,'the authored bed occupies the original hearth position');
  assert.ok(insideHouse(home.hearth.x,home.hearth.y,game.house));
  assert.equal(waterAt(game,home.pools[0].x+16,home.pools[0].y+16),'water');
  assert.equal(values.get(HOUSE_KEY),library);
  assert.equal(values.get(HOUSE_STATE_KEY),draft);
 }finally{if(old===undefined)delete globalThis.localStorage;else globalThis.localStorage=old;}
});

test('saved Villa progress keeps the board and woven rug on the left',()=>{
 const variant=defaultHouse(),original=wildHomestead({wildLands:true,wildHomesteadSource:variant});
 variant.furniture=variant.furniture.map(asset=>asset.kind==='wrapped_gift'?{...asset,opened:true}:asset);
 variant.designVersion=4;
 const restored=wildHomestead({wildLands:true,wildHomesteadSource:JSON.parse(JSON.stringify(variant))});
 assert.deepEqual(restored.board,original.board);
 assert.ok(restored.board.x<WILD_HOMESTEAD.x);
 assert.deepEqual(restored.furniture.find(asset=>asset.id==='homestead:board-rug'),
  original.furniture.find(asset=>asset.id==='homestead:board-rug'));
});

test('Homestead furniture blocks player movement even when the station furniture cache is empty',()=>{
 const {game,player,home}=start();
 game.house={...game.house,furniture:[]};
 for(const kind of ['table','bed','sofa','piano','dresser','sink','counter']){
  const piece=home.furniture.find(f=>f.kind===kind);
  const x=piece.x+piece.w/2,y=piece.y+piece.h/2;
  assert.ok(game.blocked(x,y,7,false,true,false,0,0,false,player),kind+' footprint');
  if(['bed','table'].includes(kind))assert.equal(supportHeight(game,{x,y}),16);
 }
 const bed=home.furniture.find(f=>f.kind==='bed');
 Object.assign(player,{x:bed.x+bed.w/2,y:bed.y+bed.h+26});
 const startY=player.y;
 game.moveActor(player,0,-50);
 assert.ok(player.y<startY&&player.y>=bed.y+bed.h,'walking stops at the bed');
 const rug=home.furniture.find(f=>f.id==='homestead:board-rug');
 assert.ok(!game.blocked(rug.x+rug.w/2,rug.y+rug.h-9,4,false,true,false,0,0,false,player),'rug stays walkable');
 assert.deepEqual(home.furniture.filter(f=>['piano','sofa'].includes(f.kind)).map(f=>[f.kind,f.w,f.h]).sort(),
  [['piano',24,60],['sofa',28,90]]);
});

test('Wilds uses the main house appliances, bed, chests, garage car, and checkpoint state',()=>{
 const {game,player,home}=start(),step=(input={})=>game.update(.05,{keyboard:input});
 assert.deepEqual(home.hearth,{...HOMESTEAD_HEARTH,destroyed:false});
 const sink=home.furniture.find(f=>f.kind==='sink');
 Object.assign(player,{x:sink.x+sink.w/2,y:sink.y+sink.h+14});
 assert.match(trainPrompt(game,player),/TAP ON/);
 assert.ok(trainInteraction(game,player));assert.ok(sink.applianceOn);
 for(let i=0;i<5;i++)step();
 assert.ok(sink.waterLevel>0);
 const bed=home.furniture.find(f=>f.kind==='bed');
 Object.assign(player,{x:bed.x-21,y:bed.y+65,hp:player.maxHp*.5});
 assert.ok(trainInteraction(game,player));assert.ok(player.bedRest);
 const health=player.hp;
 step();assert.ok(player.hp>health);step({y:1});assert.ok(!player.bedRest);
 const chest=home.furniture.find(f=>f.chestId==='house-car-key');
 Object.assign(player,{x:chest.x+chest.w/2,y:chest.y+chest.h+14});
 assert.ok(trainInteraction(game,player));assert.ok(chest.opened);
 assert.equal(player.ui.panel,'chest');
 game.inventoryAction(player,'close');
 assert.equal(player.ui,null,'close the chest before driving');
 const car=home.vehicles[0];
 Object.assign(player,{x:car.x,y:car.y});
 assert.ok(trainInteraction(game,player));assert.equal(player.vehicleId,car.id);
 const before=car.y;
 // Allow one second for the sedan to reverse from rest.
 for(let i=0;i<20;i++)step({y:1});
 assert.ok(car.speed<0 && car.y>before+8,'the sedan reverses out of the garage');
 assert.equal(player.y,car.y);
 const restored=restoreWildLands(JSON.parse(JSON.stringify(snapshotWildLands(game.trainTest))));
 const saved=wildHomestead(restored.design);
 assert.equal(saved.furniture.find(f=>f.id===sink.id).applianceOn,true);
 assert.equal(saved.furniture.find(f=>f.id===chest.id).opened,true);
 assert.equal(saved.vehicles[0].y,car.y);
});


test('Overlook stock and published garden gate aligns with stone landing and old gap is fenced, six border trees only',()=>{
 const dx=WILD_HOMESTEAD.x-800,dy=WILD_HOMESTEAD.y-800;
 for(const source of [defaultHouse(),structuredClone(publishedVilla)]){
  const before=structuredClone(source),design={wildLands:true,wildHomesteadSource:source},home=wildHomestead(design);
  const raw=source.doors.find(d=>d.kind==='gate'&&d.y===144),gate=home.doors.find(d=>d.kind==='gate'&&d.y===144+dy);
  assert.equal(gate.x+gate.w/2,WILDS_OVERLOOK.southEntrance.x);
  assert.equal(gate.id,'homestead:gate:'+raw.x+':144');
  assert.ok(home.walls.some(w=>w.kind==='fence'&&w.y===gate.y&&w.x<=raw.x+raw.w/2+dx&&w.x+w.w>raw.x+raw.w/2+dx));
  const top=home.walls.filter(w=>w.y===gate.y&&w.h===16);
  for(let x=320+dx;x<1280+dx;x++)assert.equal(top.some(w=>x>=w.x&&x<w.x+w.w),!(x>=gate.x&&x<gate.x+gate.w));
  const row=source.trees.filter(t=>t.y===64&&t.size===96);
  assert.equal(home.trees.length,source.trees.length-(row.length===6?6:0));
  assert.deepEqual(home.trees.map(t=>t.id),source.trees.filter(t=>!(row.length===6&&row.includes(t))).map(t=>'homestead:tree:'+(t.x===232&&t.y===1248?400:t.x)+':'+t.y));
  gate.open=true;const saved=snapshotWildHomestead(design),fresh={wildLands:true,wildHomesteadSource:structuredClone(source)};
  restoreWildHomestead(fresh,saved);assert.equal(wildHomestead(fresh).doors.find(d=>d.id===gate.id).open,true);
  assert.deepEqual(source,before,'editor source must not change');
 }
});

test('edited fence placements and altered tree row are not overwritten',()=>{
 const source=structuredClone(publishedVilla);
 source.walls.find(w=>w.x===320&&w.y===144).w-=8;
 source.trees.find(t=>t.x===368&&t.y===64).x+=10;
 const home=wildHomestead({wildLands:true,wildHomesteadSource:source});
 assert.notEqual(home.doors.find(d=>d.kind==='gate'&&d.y===WILDS_OVERLOOK.gate.y).x+26,WILDS_OVERLOOK.gate.x);
 assert.equal(home.trees.length,source.trees.length);
});

test('Overlook closed gate blocks, open gate walks into the maze, old slot stays closed',()=>{
 const {game,player,home}=start(),gate=home.doors.find(d=>d.kind==='gate'&&d.y===WILDS_OVERLOOK.gate.y),center=gate.x+gate.w/2;
 player.x=center;player.y=gate.y+47;player.room=null;player.jumpHeight=0;
 gate.open=false;for(let n=0;n<16;n++)game.moveActor(player,0,-7);
 assert.ok(player.y>gate.y,'closed gate physically blocks traversal');
 gate.open=true;for(let n=0;n<16;n++)game.moveActor(player,0,-7);
 assert.ok(player.y<WILDS_OVERLOOK.southOpening.y-8,'open gate enters the first maze lane '+player.y);
 player.x=WILD_HOMESTEAD.x;player.y=gate.y+38;for(let n=0;n<16;n++)game.moveActor(player,0,-7);
 assert.ok(player.y>gate.y,'old opening is physically fenced');
});
