import test from 'node:test';
import assert from 'node:assert/strict';
import {createUnderholdGame,underholdPath,UNDERHOLD_COLS as C,UNDERHOLD_ROWS as R,UNDERHOLD_TOOLS,underholdRoomOutput,underholdUpgradeCost} from '../src/felix-arcade-underhold.mjs';
const cell=(x,y)=>y*C+x;
function input(g){const tap=(x,y)=>{g.update(.034,{pointerX:x,pointerY:y,pointerTap:true});g.update(.034,{})};const tool=i=>tap(3+i*54+20,201),tile=(x,y)=>tap(3+x*18+9,20+y*18+9);return {tap,tool,tile,build:(i,x,y)=>{tool(i);tile(x,y)}}}
const advance=(g,seconds)=>{for(let i=0;i<seconds*10&&g.getState().mode==='playing';i++)g.update(.1,{})};
test('BFS shortest route, target set and nonmutating failed search',()=>{
 const grid=Array.from({length:C*R},()=>({kind:'rock'}));for(const i of [cell(2,2),cell(3,2),cell(4,2),cell(4,3),cell(4,4),cell(5,4)])grid[i].kind='floor';
 const old=JSON.stringify(grid);assert.deepEqual(underholdPath(grid,cell(2,2),cell(4,4)),[cell(2,2),cell(3,2),cell(4,2),cell(4,3),cell(4,4)]);
 assert.deepEqual(underholdPath(grid,cell(2,2),[cell(4,3),cell(5,4)]).at(-1),cell(4,3));assert.deepEqual(underholdPath(grid,cell(2,2),cell(2,3)),[]);assert.equal(JSON.stringify(grid),old);
});
test('title/start/restart/pause, edge-latched directional cursor and tool',()=>{
 const g=createUnderholdGame({seed:88,highScore:99});assert.equal(g.getState().mode,'title');assert.equal(g.getState().highScore,99);g.start();
 const before=g.getState();g.update(.05,{x:1});assert.deepEqual(g.getState().cursor,[5,4]);g.update(.05,{x:1});assert.deepEqual(g.getState().cursor,[5,4]);g.update(.05,{secondary:true});assert.equal(g.getState().tool,'lair');g.update(.05,{secondary:true});assert.equal(g.getState().tool,'lair');
 g.setPaused();const t=g.getState().time;g.update(.2,{x:1});assert.equal(g.getState().time,t);assert.equal(g.getState().mode,'paused');g.setPaused(false);g.update(.1,{});assert.ok(g.getState().time>t);
 g.restart();assert.equal(g.getState().mode,'playing');assert.deepEqual(g.getState().cursor,before.cursor);assert.equal(g.getState().gold,before.gold);g.dispose();assert.equal(g.start(),false);
});
test('fog, actual dig queue, ore hauled by imps over routing and treasury expands storage',()=>{
 const g=createUnderholdGame({seed:1234});g.start();const {tool,tile,build}=input(g);const before=g.getState();assert.equal(before.tiles[cell(9,1)].seen,false);
 tool(0);tile(9,1);assert.equal(g.getState().tiles[cell(9,1)].mark,false);
 tile(2,1);assert.equal(g.getState().tiles[cell(2,1)].mark,true);advance(g,.7);assert.ok(g.getState().imps.some(a=>a.task==='dig'));advance(g,10);let s=g.getState();assert.equal(s.tiles[cell(2,1)].kind,'floor');assert.ok(s.gold>before.gold);
 build(4,4,3);assert.equal(g.getState().rooms.gold,1);assert.ok(g.getState().gold<s.gold);
});
test('food and lair required to recruit, training levels guards, room and trap affordability',()=>{
 const g=createUnderholdGame({seed:1234});g.start();const {build}=input(g);build(1,3,3);advance(g,5);assert.equal(g.getState().creatures,0);
 build(2,5,3);build(3,5,5);advance(g,16);let s=g.getState();assert.ok(s.creatures>=1);assert.ok(s.roster.some(a=>a.level>1));assert.ok(s.food>0);
 build(5,10,4);assert.equal(g.getState().tiles[cell(10,4)].charges,3);
 build(1,16,4);assert.equal(g.getState().tiles[cell(16,4)].kind,'portal');
});
test('seeded complete dungeon: mark ore, build/maintain 4 guards, five invasions and real victory',()=>{
 const g=createUnderholdGame({seed:1234});g.start();const {tool,tile,build}=input(g);
 build(1,3,3);build(1,3,5);build(2,5,3);build(3,5,5);build(4,4,3);
 tool(0);for(const p of [[2,1],[3,1],[5,1],[6,1],[1,3],[1,5],[2,7],[5,7],[8,3],[10,3],[12,5],[14,3]])tile(...p);
 let max=0,usedTrap=false;
 for(let i=0;i<3600;i++){const s=g.update(.1,{});max=Math.max(max,s.invaders.length);
  if(s.time>15&&s.gold>55&&s.rooms.trap<3)for(const x of [10,12,14])if(s.tiles[cell(x,4)].kind==='floor'){build(5,x,4);break}
  if([10,12,14].some(x=>s.tiles[cell(x,4)].kind==='trap'&&s.tiles[cell(x,4)].charges<3))usedTrap=true;
  if(s.heart<65&&s.gold>22)build(6,4,4);if(s.mode!=='playing')break;
 }
 const s=g.getState();assert.equal(s.mode,'won');assert.equal(s.wave,5);assert.equal(s.kills,20);assert.ok(s.heart>0&&s.highScore===s.score&&s.score>1000);assert.ok(max>=5&&usedTrap);
 console.log('pilot',s.time,s.heart,s.score,max);
});
test('unmanaged dungeon is naturally destroyed, score retained after restart, pointer bounds',()=>{
 let g=createUnderholdGame({seed:5});g.start();const {tap}=input(g);tap(-20,-20);assert.equal(g.getState().rooms.lair,0);advance(g,150);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().heart,0);let high=g.getState().highScore;g.restart();assert.equal(g.getState().highScore,high);assert.equal(g.getState().heart,100);
});

test('MIT Reborn room output/upgrade rules: repeat room build upgrades existing tile without duplicate capacity counts',()=>{const g=createUnderholdGame({seed:12});g.start();const {build}=input(g);assert.equal(underholdRoomOutput(2),1.6);assert.equal(underholdUpgradeCost(32,1),45);build(1,3,3);const bank=g.getState().gold;build(1,3,3);const s=g.getState();assert.equal(s.rooms.lair,1);assert.equal(s.tiles[cell(3,3)].level,2);assert.equal(s.gold,bank-45);});
