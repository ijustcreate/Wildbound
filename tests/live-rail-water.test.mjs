import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {paintTerrainPoint,applyTerrainCell} from '../src/live-edit-terrain.mjs';
import {worldGrid} from '../src/live-world-grid.mjs';
import {nearestTrainTrack} from '../src/train-track.mjs';
import {railwayBridgeState,bridgeSupportAt} from '../src/train-bridges.mjs';
import {updateTrainWater} from '../src/train-test.mjs';

test('Fern Glade water edits update nearby rail tiles and walkable support without resetting bridge damage',()=>{
 const game=new Game(()=>.5,{deferWorld:true}),p=game.addPlayer('keyboard');
 game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 const t=game.trainTest,d=t.design,q=nearestTrainTrack(t.route,6581,3472);
 const state=railwayBridgeState(d);
 state.broken.add('other:1');
 const grid=worldGrid(d,true);
 const support=()=>bridgeSupportAt(t,q.x,q.y);
 assert.equal(support(),false);
 for(const brush of ['water','shallow']){
  const version=grid.railTiles.get('8:4')||0;
  const change=paintTerrainPoint(game,q,brush);
  assert.ok(grid.railTiles.get('8:4')>version);
  assert.equal(grid.railTiles.has('0:0'),false);
  assert.ok(support());
  Object.assign(p,{x:q.x,y:q.y,swimming:false,trainDeck:false});
  updateTrainWater(t,p,{x:q.x-100,y:q.y});
  assert.equal(p.trainDeck,true);
  assert.equal(p.swimming,false);
  assert.equal(p.trainGround,10);
  assert.ok(applyTerrainCell(game,change.id,change.before));
  assert.equal(support(),false);
  assert.ok(applyTerrainCell(game,change.id,change.after));
  assert.ok(support());
  assert.ok(paintTerrainPoint(game,q,'grass'));
  assert.equal(support(),false);
 }
 assert.ok(state.broken.has('other:1'));
});

test('cached gameplay and atlas rails refresh on water edits and reuse the unchanged result',async context=>{
 const {drawRailwayTrack}=await import('../src/train-world-art.mjs');
 const {drawAtlasTerrain}=await import('../src/live-edit-terrain.mjs');
 const game=new Game(()=>.5,{deferWorld:true});
 game.addPlayer('keyboard');game.persist=()=>{};
 assert.ok(enterWildLands(game,{persistent:true}).ok);
 const t=game.trainTest,d=t.design,q=nearestTrainTrack(t.route,6581,3472);
 const pen=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})});
 const old=globalThis.document;
 context.after(()=>{if(old)globalThis.document=old;else delete globalThis.document;});
 globalThis.document={createElement:()=>({getContext:()=>pen})};
 const track=()=>{
  let canvas;
  drawRailwayTrack({drawImage:c=>canvas=c},d,t.route,{left:q.x,top:q.y,right:q.x+1,bottom:q.y+1});
  assert.ok(canvas);return canvas;
 };
 let renders=0;
 const atlas=()=>drawAtlasTerrain(pen,game,{...q,zoom:.3},640,400,()=>{renders++;return {};});
 const dry=track();
 assert.equal(track(),dry);
 const edit=paintTerrainPoint(game,q,'water');
 const wet=track();
 assert.notEqual(wet,dry);
 assert.equal(track(),wet);
 atlas();atlas();assert.equal(renders,1);
 assert.ok(applyTerrainCell(game,edit.id,'shallow'));
 atlas();atlas();assert.equal(renders,2);
 assert.ok(applyTerrainCell(game,edit.id,null));
 assert.notEqual(track(),wet);
 assert.equal(bridgeSupportAt(t,q.x,q.y),false);
});
