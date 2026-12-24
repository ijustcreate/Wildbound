import test from 'node:test';
import assert from 'node:assert/strict';
import {radarPoint,radarHeading,radarActorCategory,RADAR_RADIUS,RADAR_MAX_DOTS,radarDotColors,transitionPoints} from '../src/radar-minimap.mjs';
import {radarMinimapEnabled,setRadarMinimapEnabled} from '../src/radar-minimap-setting.mjs';

test('all eight headings preserve north-up landmarks and rotate the heading arrow',()=>{
 for(let i=0;i<8;i++){
  const theta=i*Math.PI/4,p={x:700,y:400,faceX:Math.sin(theta),faceY:-Math.cos(theta)},front={x:p.x+p.faceX*200,y:p.y+p.faceY*200};
  const f=radarPoint(p,front,400,60);assert.ok(Math.abs(f.x-30*Math.sin(theta))<1e-8);assert.ok(Math.abs(f.y+30*Math.cos(theta))<1e-8);
  const north=radarPoint(p,{x:p.x,y:p.y-200},400,60);assert.equal(north.x,0);assert.equal(north.y,-30);
  assert.ok(Math.abs(Math.sin(radarHeading(p))-Math.sin(theta))<1e-8);assert.ok(Math.abs(Math.cos(radarHeading(p))-Math.cos(theta))<1e-8);
 }
});
test('far board directional hint clamps to circular rim; far actors do not appear on radar',()=>{
 const p={x:0,y:0,faceX:0,faceY:-1},a={x:200,y:-200};
 assert.equal(radarPoint(p,a,100,60),null);
 const board=radarPoint(p,a,100,60,true);assert.ok(Math.abs(Math.hypot(board.x,board.y)-60)<1e-8);
 assert.ok(board.x>0&&board.y<0);
});
test('distinct hostile, friendly creature, NPC and player marker colors follow live faction',()=>{
 assert.equal(radarActorCategory({id:1,kind:'wolf',hp:5}),'enemy');
 assert.equal(radarActorCategory({id:2,kind:'wolf',hp:5,faction:'neutral'}),'neutral');
 assert.equal(radarActorCategory({id:3,kind:'wolf',hp:5,pet:true}),'neutral');
 assert.equal(radarActorCategory({id:4,kind:'npc',hp:5}),'npc');
 assert.equal(radarActorCategory({id:5,kind:'player'},'player'),'player');
 assert.equal(new Set(Object.values(radarDotColors)).size,4);
 assert.equal(RADAR_MAX_DOTS,64);assert.equal(RADAR_RADIUS,580);
});
test('radar defaults on independently for each character, including old records',()=>{
 const old={},a={id:'hero-a'},b={id:'hero-b'};
 assert.equal(radarMinimapEnabled(old),true);
 setRadarMinimapEnabled(a,false);assert.equal(radarMinimapEnabled(a),false);
 assert.equal(radarMinimapEnabled(b),true);
 assert.equal(radarMinimapEnabled(JSON.parse(JSON.stringify(a))),false);
 setRadarMinimapEnabled(a,true);assert.equal(radarMinimapEnabled(a),true);
});

test('circular radar omits ordinary house doors but keeps authored special entrances and portals',()=>{
 const p={id:1,x:0,y:0};const game={players:[p],house:{doors:[{x:100,y:100,w:20,h:10}]},portals:[{id:2,x:180,y:240}]};const special={kind:'door',x:22,y:48};const marks=transitionPoints(game,p,{markers:[special]});
 assert.deepEqual(marks.map(m=>[m.kind,m.x,m.y]),[['door',22,48],['portal',180,240]]);
});
