import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/core.mjs';
import {enterWildLands} from '../src/wild-lands.mjs';
import {greywakeShoreProfile,greywakeShoreAt,greywakeShoreDepth,GREYWAKE_SHORE_BOUNDS} from '../src/wild-mountain-shore.mjs';
import {nativeWaterRuns} from '../src/wild-lands-art.mjs';
import {wildLandsSurfaceAt,wildLandsGround} from '../src/wild-lands-world.mjs';
import {mysteryVisitors} from '../src/mystery-inc.mjs';
import {trainWorldBlocked,trainPrompt} from '../src/train-test.mjs';

test('Greywake shore has a smooth bounded profile with ordered sand/water/depth',()=>{
 const {left,right,top,bottom}=GREYWAKE_SHORE_BOUNDS;
 assert.equal(greywakeShoreProfile(left-1),null);
 assert.equal(greywakeShoreProfile(right),null);
 let last;
 for(let x=left;x<right;x+=2){
  const [cliff,water,reef]=greywakeShoreProfile(x);
  assert.ok(cliff>=top&&cliff<=water&&water<=reef&&reef<bottom,'profile ordering at '+x);
  if(last)assert.ok(Math.abs(water-last)<=5,'no short sawtooth at '+x);
  last=water;
  if(reef-water<6||water-cliff<6)continue;
  assert.equal(greywakeShoreAt(x,water-1),'sand');
  assert.equal(greywakeShoreAt(x,water+1),'shallow');
  assert.ok(greywakeShoreDepth(x,water-1)===0);
  assert.ok(Math.abs(greywakeShoreDepth(x,(water+reef)/2)-.5)<.000001);
  assert.equal(greywakeShoreAt(x,reef+1),null);
 }
});

test('Mystery Inc. beach contour agrees with the native 2px water mask at tile seams',()=>{
 const game=new Game(()=>.5,{deferWorld:true});const p=game.addPlayer('keyboard','shore');
 game.start();game.persist=()=>{};assert.ok(enterWildLands(game,{persistent:true}).ok);
 const d=game.trainTest.design;
 for(const npc of mysteryVisitors(game)){
  assert.equal(wildLandsSurfaceAt(d,npc.x,npc.y),'grass');
  assert.equal(wildLandsGround(d,npc.x,npc.y),'beach');
  assert.equal(trainWorldBlocked(game,npc.x,npc.y,8,false,true),false);
 }
 for(let x=16000;x<17700;x+=32){
  const [,water,reef]=greywakeShoreProfile(x+16);
  for(const y of [Math.floor(water/32)*32-32,Math.floor(water/32)*32,Math.floor(reef/32)*32]){
   const tile=nativeWaterRuns(d,x,y);
   for(let py=y+1;py<y+32;py+=2)for(let px=x+1;px<x+32;px+=2){
    const sample=wildLandsSurfaceAt(d,px,py);
    const contains=runs=>runs.some(([rx,ry,w,h])=>px>=rx&&px<rx+w&&py>=ry&&py<ry+h);
    assert.equal(contains(tile.wet),sample!=='grass','wet mask '+px+','+py);
    assert.equal(contains(tile.shallow),sample==='shallow','shallow mask '+px+','+py);
   }
  }
 }
 const shaggy=mysteryVisitors(game).find(n=>n.id==='shaggy');Object.assign(p,{x:shaggy.x,y:shaggy.y+15});assert.match(trainPrompt(game,p),/SHAGGY/);
});
