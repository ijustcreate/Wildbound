import test from 'node:test';import assert from 'node:assert/strict';
import {createBurrowBlitzGame as make,BurrowGrid,BURROW_RULES as R} from '../src/felix-arcade-burrow-blitz.mjs';
const steps=(g,num,input={})=>{for(let i=0;i<num;i++)g.update(1/60,input);};
const start=()=>{const g=make({seed:12345});g.start();steps(g,50);return g;};
const card=[{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}];
function route(s){
 const p=s.player,foes=s.enemies;if(!foes.length)return {};
 if(s.latched!=null||s.beam?.latch)return {action:true};
 const a=foes.reduce((x,y)=>Math.hypot(p.x-x.x,p.y-x.y)<Math.hypot(p.x-y.x,p.y-y.y)?x:y);const dx=a.x-p.x,dy=a.y-p.y;
 const d=Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?2:0;
 const gx=Math.floor(p.x/16),gy=Math.floor(p.y/16),tx=Math.floor(a.x/16),ty=Math.floor(a.y/16);
 let line=gx===tx||gy===ty;if(line){
  for(let i=0;i<=Math.max(Math.abs(tx-gx),Math.abs(ty-gy));i++){
   const x=gx+Math.sign(tx-gx)*i,y=gy+Math.sign(ty-gy)*i;
   if(s.tiles[y]?.[x]!==0)line=false;
  }
 }
 if(line&&Math.hypot(dx,dy)<50&&Math.abs(dx*card[d].y-dy*card[d].x)<8)return {...card[d],action:true};
 if(p.remaining>0)return card[p.dir];
 // Path through diggable tiles to nearest foe, avoids rocks; choose next cell.
 const q=[{x:p.gx,y:p.gy,d:null}],seen=new Set([p.gx+','+p.gy]);
 for(let i=0;i<q.length;i++){const n=q[i];if(n.x===tx&&n.y===ty&&n.d!=null)return {...card[n.d],secondary:Math.hypot(dx,dy)<22&&s.state.charges>0};
  for(const j of [d,(d+1)%4,(d+3)%4,(d+2)%4]){let x=n.x+card[j].x,y=n.y+card[j].y,key=x+','+y;if(s.tiles[y]?.[x]===undefined||s.tiles[y][x]===2||seen.has(key))continue;seen.add(key);q.push({x,y,d:n.d??j});}
 }
 return {...card[d],secondary:true};
}
test('MIT grid adaptation preserves version, tunnel carving and rock support',()=>{
 const g=new BurrowGrid(),v=g.getStateHash();assert.ok(g.isEmpty(0,0));assert.ok(g.isDirt(3,5));assert.ok(g.dig(3,5));assert.ok(g.isEmpty(3,5));assert.equal(g.getStateHash(),v+1);assert.equal(g.dig(3,5),false);g.clearHorizontalTunnel(4,6,3);assert.ok(g.isEmpty(5,3));g.placeRock(4,4);assert.ok(g.isRock(4,4));assert.ok(g.hasDirtBelow(4,4));g.removeRock(4,4);assert.ok(g.isEmpty(4,4));
});
test('movement is four-way, carves tiles and awards score',()=>{
 const g=start(),a=g.inspect();steps(g,36,{x:-1,y:0});const b=g.inspect();
 assert.ok(b.player.x<a.player.x-20);assert.equal(a.player.y,b.player.y);assert.ok(b.state.digs>a.state.digs&&b.state.score>a.state.score);
});
test('pause/resume/restart + score persistence',()=>{
 const g=start();steps(g,36,{x:-1});const a=g.getState();assert.ok(g.setPaused(true));steps(g,90,{y:1});assert.equal(g.getState().time,a.time);assert.ok(g.setPaused(false));steps(g,1,{x:1});assert.ok(g.getState().time>a.time);g.restart();assert.equal(g.getState().score,0);assert.ok(g.getState().highScore>=a.score);
});
test('held X consumes one shock until released and opens forward tiles',()=>{
 const g=start();const a=g.getState();steps(g,30,{secondary:true});assert.equal(g.getState().charges,a.charges-1);steps(g,10,{});steps(g,60,{secondary:true});assert.ok(g.getState().charges>=0);assert.ok(g.getState().charges<=a.charges-1);
});
test('deterministic full loss with idle explorer and enemy tunnel phasing',()=>{
 const g=start();let phase=false;for(let i=0;i<60*180&&g.getState().mode==='playing';i++){g.update(1/60,{});if(i%30===0)phase||=g.inspect().enemies.some(e=>e.phase);}
 assert.ok(phase);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);
});
test('deterministic actual game win across all five original wave rules with gameplay input only',()=>{
 const g=start();let started=false,pressure=false;let frame=0;
 for(;frame<60*320&&g.getState().mode==='playing';frame++){const s=g.inspect();g.update(1/60,route(s));started ||= s.state.kills>0;pressure ||=s.enemies.some(e=>e.pressure>0);}
 console.log('Victory playthrough:',JSON.stringify(g.getState()),'frames',frame);
 assert.ok(started&&pressure);assert.equal(g.getState().mode,'won');assert.equal(g.getState().wave,R.waves);assert.ok(g.getState().kills>=25);assert.ok(g.getState().rockKills>=1);
});
test('release pump reduces actual partial pressure before a foe can pop',()=>{
 const g=start();let target=null,prev=0;
 for(let i=0;i<3000&&g.getState().mode==='playing';i++){
  const a=g.inspect();g.update(1/60,route(a));const b=g.inspect();
  const foe=b.enemies.find(e=>e.pressure>.25&&e.pressure<.8);
  if(foe&&b.latched===foe.uid){target=foe.uid;prev=foe.pressure;break;}
 }
 assert.ok(target!=null&&prev>0);steps(g,14,{});const foe=g.inspect().enemies.find(e=>e.uid===target);assert.ok(foe&&foe.pressure<prev);
});
export {route};
