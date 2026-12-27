import test from 'node:test';import assert from 'node:assert/strict';
import {createBurrowBlitzGame as make} from '../src/felix-arcade-burrow-blitz.mjs';
import {burrowSpiderTurn,burrowSpiderSegments,burrowSpiderRappelTarget} from '../src/felix-arcade-burrow-spider.mjs';
const pos=(x,y,dir=3)=>({gx:x,gy:y,tx:x,ty:y,x:x*16+8,y:y*16+8,remaining:0,dir,moveDir:dir,entering:0});
function setup(rappel=false,blocked=false){
 const g=make({seed:12345});g.start();const s=g.exportSave();s.state.roundDelay=0;s.state.inv=rappel?0:999;s.rocks=[];s.trails=[];
 for(const e of s.foes){e.stun=999;e.entering=0;}
 const spider=s.foes.find(e=>e.id==='spider');Object.assign(spider,pos(7,6),{wall:0,wallVisual:0,wallRear:0,wallHand:1,stun:0,rappelCd:0,rappel:0,wallTurn:0});
 if(!rappel){for(let y=2;y<=7;y++)for(let x=6;x<=13;x++)s.tiles[y][x]=(x>=7&&x<=12&&y>=3&&y<=6)?0:1;Object.assign(s.player,pos(0,0));s.ladders=s.ladders.filter(k=>{const [x,y]=k.split(',').map(Number);return s.tiles[y][x]===0});}
 else{for(let y=2;y<=8;y++)s.tiles[y][11]=y>=3&&y<=7?0:1;if(blocked)s.tiles[5][11]=2;Object.assign(spider,pos(11,3),{wall:2,wallVisual:Math.PI,wallRear:Math.PI});Object.assign(s.player,pos(11,7));s.ladders=s.ladders.filter(k=>{const[x,y]=k.split(',').map(Number);return s.tiles[y][x]===0});}
 assert(g.importSave(s));return {g,s,spider};
}
const delta=(a,b)=>Math.abs((((a-b+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2))-Math.PI);
test('actual four-sided tunnel perimeter leaves wall-specific silk, independently bent front and rear, never through dirt/rock',()=>{
 const {g}=setup(),surfaces=new Set(),webs=new Set();let prev=0,maxStep=0,bend=0,changed=0;
 for(let i=0;i<60*45;i++){g.update(1/60,{});const s=g.inspect(),e=s.enemies.find(e=>e.id==='spider');assert.equal(s.tiles[e.gy][e.gx],0);assert.equal(s.tiles[e.ty][e.tx],0);surfaces.add(e.wall);for(const t of s.trails)if(t.kind==='web')webs.add(t.wall);
  maxStep=Math.max(maxStep,delta(e.wallVisual,prev));prev=e.wallVisual;bend=Math.max(bend,delta(e.wallVisual,e.wallRear));if(delta(e.wallVisual,e.wallRear)>.1)changed++;
  assert(s.trails.length<=72&&s.trails.every(t=>t.t>0&&t.t<=5.5));}
 console.log({surfaces:[...surfaces],webs:[...webs],maxStep,bend,changed});assert.equal(surfaces.size,4);assert.equal(webs.size,4);assert(maxStep<.18&&bend>.25&&changed>30);
 const save=g.exportSave(),h=make();assert(h.importSave(save));assert.deepEqual(h.inspect().trails,g.inspect().trails);assert.equal(h.inspect().enemies.find(e=>e.id==='spider').wallRear,g.inspect().enemies.find(e=>e.id==='spider').wallRear);
});
test('ceiling spider rappels down four open cells and lands an actual attack; rock blocks descent',()=>{
 const {g}=setup(true);let descending=false,furthest=0,hit=false;for(let i=0;i<120;i++){g.update(1/60,{});const s=g.inspect(),e=s.enemies.find(e=>e.id==='spider');descending ||= e.rappel>0&&e.rappelTargetY===7;furthest=Math.max(furthest,e.y);assert.equal(s.tiles[e.gy][e.gx],0);assert.equal(s.tiles[e.ty][e.tx],0);if(s.state.lives<3){hit=true;break;}}
 assert(descending&&furthest>100&&hit);const {g:b}=setup(true,true);for(let i=0;i<30;i++){b.update(1/60,{});const e=b.inspect().enemies.find(e=>e.id==='spider');assert.notEqual(e.rappelTargetY,7);assert(b.inspect().tiles[e.ty][e.tx]===0);}
});
test('articulation uses bounded rotational ease; legacy spider renderer provides finite distinct body anchors',()=>{
 const a=burrowSpiderTurn(0,Math.PI/2,1/60,10),b=burrowSpiderTurn(0,a,1/60,5.4);assert(a>0&&a<.18&&b>0&&b<a);
 const s=burrowSpiderSegments({wall:1,wallVisual:Math.PI/2,wallRear:.3,dir:2},20,20);assert(Number.isFinite(s.head.x)&&Number.isFinite(s.abdomen.y));assert.notDeepEqual(s.head,s.abdomen);
});
import {burrowSpiderLegs,burrowSpiderSurfaceAir} from '../src/felix-arcade-burrow-spider.mjs';
const normals=[[0,1],[-1,0],[0,-1],[1,0]],gridFor=tiles=>({isEmpty:(x,y)=>tiles[y]?.[x]===0});
const solidNeighbor=(grid,f)=>normals.some(([dx,dy])=>!burrowSpiderSurfaceAir(grid,Math.round(f.x)+dx,Math.round(f.y)+dy));
test('eight planted toes meet the last open native pixel of every real wall independent of sprite scale',()=>{
 const tiles=Array.from({length:9},(_,y)=>Array.from({length:9},(_,x)=>x>=2&&x<=6&&y>=2&&y<=6?0:1)),grid=gridFor(tiles);
 const starts=[[4,6],[2,4],[4,2],[6,4]];
 for(let wall=0;wall<4;wall++)for(const scale of [1.06,1.3,1.64]){const [gx,gy]=starts[wall],e={...pos(gx,gy,(wall+3)%4),wall,wallVisual:wall*Math.PI/2,wallRear:wall*Math.PI/2},legs=burrowSpiderLegs(e,e.x,e.y,scale,0,{grid,cellSize:16,yOffset:0});assert.equal(legs.filter(l=>l.planted).length,8,`wall${wall} scale${scale}`);for(const l of legs){assert(burrowSpiderSurfaceAir(grid,l.foot.x,l.foot.y));assert(solidNeighbor(grid,l.foot));assert.equal(Math.hypot(l.foot.x-l.contact.x,l.foot.y-l.contact.y),0)}}
});
test('crawl gait alternates planted/support pairs and lifted toes while sampled actual turns preserve open contacts',()=>{
 const {g}=setup();let states=0,planted=0,lifted=0,bent=0,min=8,surfaceSet=new Set();
 for(let i=0;i<60*25;i++){g.update(1/60,{});const s=g.inspect(),e=s.enemies.find(e=>e.id==='spider'),grid=gridFor(s.tiles);if(e.rappel>0||e.entering>.12)continue;const legs=burrowSpiderLegs(e,e.x,e.y,1.06,s.state.time,{grid,cellSize:16,yOffset:0});states++;surfaceSet.add(e.wall);const support=legs.filter(l=>l.planted);min=Math.min(min,support.length);planted+=support.length;lifted+=legs.filter(l=>l.contact&&!l.planted&&l.lift>0).length;if(delta(e.wallVisual,e.wallRear)>.15)bent++;for(const l of support){assert(burrowSpiderSurfaceAir(grid,l.foot.x,l.foot.y));assert(solidNeighbor(grid,l.foot));}}
 assert(states>1000&&surfaceSet.size===4&&bent>20&&planted>2000&&lifted>1000&&min>=2,JSON.stringify({states,surfaces:[...surfaceSet],bent,planted,lifted,min}));console.log({states,bent,planted,lifted,min});
});
test('idle, stunned, and latched spider settle all available toes rather than freezing mid-swing',()=>{const tiles=Array.from({length:9},(_,y)=>Array.from({length:9},(_,x)=>y===5?0:1)),grid=gridFor(tiles),e={...pos(4,5,3),wall:0,wallVisual:0,wallRear:0};const surface={grid,cellSize:16,yOffset:0};for(const [actor,surf]of [[{...e,moving:true,remaining:0},surface],[{...e,remaining:3,stun:1},surface],[{...e,remaining:3},{...surface,frozen:true}]]){const legs=burrowSpiderLegs(actor,actor.x,actor.y,1.06,12,surf);assert.equal(legs.filter(l=>l.planted).length,8);assert(legs.every(l=>l.lift===0));}});
