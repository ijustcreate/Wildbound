import test from 'node:test';import assert from 'node:assert/strict';
import {ghostLocalLightColor,ghostLocalLightAlpha,ghostLocalLightCells,prepareGhostGardenLights,GHOST_LIGHT_RADIUS} from '../src/felix-arcade-ghost-local-light.mjs';
const geo={W:7,H:7,T:10,OX:10,OY:3};const pos=(x,y)=>({x:geo.OX+x*10+5,y:geo.OY+y*10+5});
test('ghost light colors retain distinct profiles, frightened blue and flashing white, and no return/pen light',()=>{
 const colors=['#e34651','#f0a4ca','#75dce6','#efad67'],lit=colors.map(c=>ghostLocalLightColor(c,'chase'));
 assert.equal(new Set(lit).size,4);assert.equal(lit[0],'#ff7580');assert.equal(ghostLocalLightColor(colors[0],'frightened'),'#b5d6ff');assert.equal(ghostLocalLightColor(colors[0],'frightened',true),'#f0f4e5');assert.equal(ghostLocalLightColor(colors[0],'return'),null);assert.equal(ghostLocalLightColor(colors[0],'pen'),null);
});
test('the small radial light falls smoothly away in bounded steps and reaches zero at its edge',()=>{
 let previous=Infinity;for(let x=0;x<=GHOST_LIGHT_RADIUS;x++){const a=ghostLocalLightAlpha(x,0);assert(a<=previous);previous=a;}assert.equal(ghostLocalLightAlpha(GHOST_LIGHT_RADIUS,0),0);assert(ghostLocalLightAlpha(0,0)>.9);assert.equal(ghostLocalLightAlpha(0,50),0);
});
test('the actual exposed hedge receives light but blocks a path behind it; local work is bounded',()=>{
 const cells=Array(49).fill('.');for(let y=0;y<7;y++)cells[y*7+3]='#';const a=pos(2,3),q=ghostLocalLightCells({cells},geo,a.x,a.y);
 assert(q.walls.some(w=>w.id===3*7+3));assert(q.paths.some(w=>w.id===3*7+2));assert(!q.paths.some(w=>w.id===3*7+4),'no light transmitted through the hedge');assert(q.paths.length+q.walls.length<36);
});
test('portal edge creates a bounded counterpart light without including out-of-board cells',()=>{
 const cells=Array(49).fill('.'),a=pos(0,3),q=prepareGhostGardenLights({cells},geo,[{...a,color:'#ff7580',strength:1},{...pos(2,3),color:null}]);assert.equal(q.length,2);assert.equal(q[1].x-q[0].x,geo.W*geo.T);assert(q[1].paths.some(w=>w.id%geo.W===geo.W-1));assert(q.every(x=>x.paths.every(v=>v.id>=0&&v.id<49)));
});
