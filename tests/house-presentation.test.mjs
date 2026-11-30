import test from 'node:test';
import assert from 'node:assert/strict';
import {defaultHouse} from '../src/house-design.mjs';
import {vegetationBlocked,houseFloorZones,furnishSurface,interactHouseSurface} from '../src/house-surfaces.mjs';
import {houseLightSources} from '../src/house-lights.mjs';
import {worldGridSettings,setWorldGridSettings,drawWorldGrid} from '../src/world-grid.mjs';
import {Game} from '../src/core.mjs';
import {saveSession,restoreSession} from '../src/session.mjs';
import {drawHouseApplianceEffect} from '../src/house-appliance-art.mjs';
import {drawRefinedFurniture} from '../src/furniture-art.mjs';
import {interactHouseLiving,tickHouseLiving} from '../src/house-living.mjs';
import {damageStructureProjectile} from '../src/structure-destruction.mjs';

test('grid is an independent opt-in layer with persistent bounded style and opacity',()=>{
 const old=globalThis.localStorage,data=new Map();globalThis.localStorage={setItem:(k,v)=>data.set(k,v)};
 try{
  setWorldGridSettings({enabled:false});let strokes=0;const c={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){strokes++;},setLineDash(value){this.dashes=value;}};
  drawWorldGrid(c,{x:200,y:200,zoom:1},320,240);assert.equal(strokes,0);
  setWorldGridSettings({enabled:true,style:'dotted',opacity:2});drawWorldGrid(c,{x:200,y:200,zoom:1},320,240);
  assert.equal(strokes,1);assert.deepEqual(c.dashes,[1,4]);assert.equal(worldGridSettings().opacity,1);assert.equal(JSON.parse(data.get('wildbound-world-grid')).style,'dotted');
  setWorldGridSettings({style:'solid',opacity:.25});drawWorldGrid(c,{x:200,y:200,zoom:2},320,240);assert.deepEqual(c.dashes,[]);assert.equal(c.globalAlpha,.25);
 }finally{setWorldGridSettings({enabled:false,style:'solid',opacity:.18});globalThis.localStorage=old;}
});

test('room finishes preserve custom houses and ground vegetation cannot occupy solid furniture',()=>{
 const house=defaultHouse();assert.equal(houseFloorZones(house).filter(r=>r.material==='carpet').length,2);assert.ok(houseFloorZones(house).some(r=>r.material==='checker'));
 assert.deepEqual(houseFloorZones({...house,name:'My custom plan'}),[]);
 const g={house:{furniture:[{kind:'table',x:100,y:100,w:80,h:48}],floors:[]}};
 assert.ok(vegetationBlocked(g,140,125));assert.ok(!vegetationBlocked(g,200,190));g.house.furniture[0].destroyed=true;assert.ok(!vegetationBlocked(g,140,125));
});

test('decorative household props are quiet and never consume ingredients or grant rewards',()=>{
 const g={house:{furniture:[{kind:'stove',x:100,y:100,w:48,h:32},{kind:'desk',x:300,y:100,w:100,h:40,surfaceItems:[{kind:'recipe_book',u:.4,v:.5}]}]},message(){throw Error('decorative message');}};
 const p={x:126,y:114,hp:20,coins:0,inventory:[{type:'meat',qty:2},{type:'fruit',qty:1}]};
 assert.equal(interactHouseSurface(g,p),false);assert.equal(p.hp,20);assert.equal(p.coins,0);assert.equal(p.inventory[0].qty,2);
 p.x=340;p.y=120;assert.equal(interactHouseSurface(g,p),false);
});

test('surface candles preserve edited positions and actually feed the house lighting system',()=>{
 const f={kind:'table',x:100,y:100,w:80,h:48,surfaceItems:[{kind:'candle',u:.7,v:.4}]},g={house:{furniture:[f]},sky:{elapsed:320},message(){},persist(){}},p={x:156,y:119};
 assert.ok(interactHouseSurface(g,p));assert.equal(f.surfaceItems[0].lit,true);const source=houseLightSources(g)[0];assert.equal(source.x,156);assert.equal(source.houseFixture,true);
 const saved=JSON.parse(JSON.stringify(f));assert.deepEqual(furnishSurface(saved),f.surfaceItems);interactHouseSurface(g,p);assert.equal(houseLightSources(g).length,0);
});

test('normal Interact toggles the stove and session restore retains the appliance state',()=>{
 const g=new Game(()=>.5);Object.assign(g,{house:defaultHouse(),generatedEnvironment:'house',environment:'house',phase:'play',openingBoard:false,enemies:[],scenery:[],portals:[]});
 const p=g.addPlayer('keyboard'),stove=g.house.furniture.find(f=>f.kind==='stove');Object.assign(p,{x:stove.x+stove.w*.55,y:stove.y+stove.h+18,hp:50,inventory:[{type:'meat',qty:1},{type:'fruit',qty:1}]});
 const coins=p.coins;g.update(.05,{keyboard:{interact:true}});g.update(.05,{keyboard:{}});
 assert.equal(p.coins,coins);assert.equal(stove.applianceOn,true);assert.equal(p.inventory[0].qty,1);
 const restored=restoreSession(JSON.parse(JSON.stringify(saveSession(g))));assert.equal(restored.house.furniture.find(f=>f.kind==='stove').applianceOn,true);
});

test('animated appliance pixels stay on the native models across all four headings',()=>{
 const record=()=>{
  const rectangles=[];
  const c={save(){},restore(){},translate(){},scale(){},beginPath(){},rect(){},clip(){},
   fillRect(x,y,w,h){rectangles.push({x,y,w,h,color:c.fillStyle});}};
  return {c,rectangles};
 };
 const covers=(r,x,y)=>x>=r.x&&x<r.x+r.w&&y>=r.y&&y<r.y+r.h;
 for(let artTurn=0;artTurn<4;artTurn++){
  const f={x:200,y:100,w:48,h:32,artTurn,applianceOn:true,waterLevel:1};
  const stove={...f,kind:'stove'},sink={...f,w:40,kind:'sink'};
  for(const fixture of [stove,sink]){
   const staticArt=record(),effect=record();
   drawRefinedFurniture(staticArt.c,fixture);drawHouseApplianceEffect(effect.c,fixture,1.2);
   const steel=staticArt.rectangles.filter(r=>r.color==='#263839');
   if(fixture.kind==='stove'){
    const lit=effect.rectangles.filter(r=>r.color==='#4a839a');
    assert.equal(lit.length,4);
    for(const flame of lit)assert.ok(steel.some(r=>covers(r,flame.x+Math.floor(flame.w/2),flame.y+1)),`burner ${artTurn}`);
   }else{
    const wet=effect.rectangles.find(r=>r.color==='#4d8eaa');
    assert.ok(wet);
    for(const y of [wet.y,wet.y+wet.h-1])for(const x of [wet.x,wet.x+wet.w-1])
     assert.ok(staticArt.rectangles.some(r=>r.color==='#293f48'&&covers(r,x,y)),`water within basin ${artTurn}`);
    const stream=effect.rectangles.find(r=>r.color==='#b6e9df');
    assert.ok(stream&&steel.some(r=>covers(r,stream.x,stream.y-1)),`faucet ${artTurn}`);
    assert.ok(covers(wet,stream.x,stream.y+stream.h-1),`stream lands in basin ${artTurn}`);
   }
   const off=record();drawHouseApplianceEffect(off.c,{...fixture,applianceOn:false,waterLevel:0},1.2);
   assert.equal(off.rectangles.length,0);
  }
 }
});

test('partially broken appliances stop interaction and live effects immediately',()=>{
 for(const kind of ['sink','stove']){
  const fixture={kind,x:200,y:100,w:48,h:32,applianceOn:true,waterLevel:.5};
  const player={x:222,y:145,hp:100},g={house:{walls:[],doors:[],furniture:[fixture]},players:[player]};
  assert.ok(damageStructureProjectile(g,{x:225,y:112,size:2,damage:100,structureCharge:1,vx:260,vy:0}));
  assert.ok(fixture.sectionDamage[0].broken);
  assert.equal(Boolean(fixture.destroyed),false);
  assert.equal(interactHouseLiving(g,player),false);
  assert.equal(houseLightSources(g).some(light=>light.color==='#ffb66b'),false);
  assert.doesNotThrow(()=>drawHouseApplianceEffect({},fixture,1.2));
  tickHouseLiving(g,1);
  assert.equal(fixture.waterLevel,.5);
  assert.equal(fixture.applianceOn,true);
 }
});
