import test from 'node:test';
import assert from 'node:assert/strict';
import {NOTHING_PORTAL,syncNothingDesktopFrame,beginNothingDrop} from '../src/wildbound-desktop-portal.mjs';

test('distant cameras avoid layout, second pane, wide views and teleports still get projections',t=>{
  const original=globalThis.desktop;
  t.after(()=>{if(original===undefined)delete globalThis.desktop;else globalThis.desktop=original;});
  const geometry={supported:true,content:{x:0,y:0},displays:[{x:0,y:0,width:1920,height:1080}]};
  globalThis.desktop={nothingDesktop:{geometry:async()=>geometry,onGeometry:cb=>cb(geometry),overlay(){}}};
  const player={id:1,hp:10,device:'keyboard'},second={id:2};
  const game={phase:'play',time:1,players:[player,second],trainTest:{design:{wildLands:true}}};
  let reads=0;
  const camera={x:4000,y:5400,zoom:1};
  const renderer={viewport:{w:900,h:500},camera,canvas:{getBoundingClientRect(){
    reads++;return {width:1800,height:1000,left:0,top:0};
  }}};
  const draw=()=>syncNothingDesktopFrame(game,renderer,true);
  draw();
  for(let i=0;i<60;i++)draw();
  assert.equal(reads,1);
  const view={x:0,y:0,w:450,h:500,camera,players:[player]};
  renderer.splitViews=[view,{...view,x:450,camera:{...NOTHING_PORTAL,zoom:1},players:[second]}];
  draw();assert.equal(reads,2);
  renderer.splitViews[1].camera={x:NOTHING_PORTAL.x+1000,y:NOTHING_PORTAL.y,zoom:.25};
  draw();assert.equal(reads,3);
  renderer.splitViews[1].camera=camera;
  game.trainTest.desktopRips=[{id:1}];draw();assert.equal(reads,4);
  game.trainTest.desktopRips=[];draw();assert.equal(reads,4);
  Object.assign(player,{x:NOTHING_PORTAL.x+80,y:NOTHING_PORTAL.y,jumpVelocity:-1,jumpHeight:2});
  assert.ok(beginNothingDrop(game,player,{jumpHeight:3}));
  assert.equal(reads,5);
  assert.equal(player.nothingDesktop.x,1919);
  assert.equal(player.nothingDesktop.y,0);
});
