import test from 'node:test';
import assert from 'node:assert/strict';
import {createUnderholdGame,underholdPath,UNDERHOLD_COLS as C,UNDERHOLD_ROWS as R,UNDERHOLD_TOOLS,underholdRoomOutput,underholdUpgradeCost} from '../src/felix-arcade-underhold.mjs';
const cell=(x,y)=>y*C+x;
function input(g){const tap=(x,y)=>{g.update(.034,{pointerX:x,pointerY:y,pointerTap:true});g.update(.034,{})};const tool=i=>tap(3+(i+1)%8*47+20,195),tile=(x,y)=>tap(3+x*18+9,20+y*18+9);return {tap,tool,tile,build:(i,x,y)=>{tool(i);tile(x,y)}}}
const advance=(g,seconds)=>{for(let i=0;i<seconds*10&&g.getState().mode==='playing';i++)g.update(.1,{})};
test('BFS shortest route, target set and nonmutating failed search',()=>{
 const grid=Array.from({length:C*R},()=>({kind:'rock'}));for(const i of [cell(2,2),cell(3,2),cell(4,2),cell(4,3),cell(4,4),cell(5,4)])grid[i].kind='floor';
 const old=JSON.stringify(grid);assert.deepEqual(underholdPath(grid,cell(2,2),cell(4,4)),[cell(2,2),cell(3,2),cell(4,2),cell(4,3),cell(4,4)]);
 assert.deepEqual(underholdPath(grid,cell(2,2),[cell(4,3),cell(5,4)]).at(-1),cell(4,3));assert.deepEqual(underholdPath(grid,cell(2,2),cell(2,3)),[]);assert.equal(JSON.stringify(grid),old);
});
test('title/start/restart/pause, edge-latched directional cursor and tool',()=>{
 const g=createUnderholdGame({seed:88,highScore:99});assert.equal(g.getState().mode,'title');assert.equal(g.getState().highScore,99);g.start();
 const before=g.getState();g.update(.05,{x:1});assert.deepEqual(g.getState().cursor,[5,4]);g.update(.05,{x:1});assert.deepEqual(g.getState().cursor,[5,4]);g.update(.05,{secondary:true});assert.equal(g.getState().tool,'dig');g.update(.05,{secondary:true});assert.equal(g.getState().tool,'dig');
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

test('keeper can rally guards on claimed floor and cancel without spending gold',()=>{
 const g=createUnderholdGame({seed:7});g.start();const {build}=input(g);
 build(1,3,3);build(2,5,3);advance(g,12);assert.ok(g.getState().creatures>=1);
 const gold=g.getState().gold;build(6,8,4);assert.deepEqual(g.getState().rally,[8,4]);assert.equal(g.getState().gold,gold);
 build(6,8,4);assert.equal(g.getState().rally,null);assert.equal(g.getState().gold,gold);
});
test('raid tactics expose unique scouts, shield vanguard and hexer classes',()=>{
 const g=createUnderholdGame({seed:1234});g.start();const {tool,tile,build}=input(g);
 build(1,3,3);build(1,3,5);build(2,5,3);build(3,5,5);build(4,4,3);
 tool(0);for(const p of [[2,1],[3,1],[5,1],[6,1],[1,3],[1,5],[2,7],[5,7],[8,3],[10,3],[12,5],[14,3]])tile(...p);
 const roles=new Set(),names=new Set();
 for(let i=0;i<1800&&g.getState().mode==='playing';i++){
  const s=g.update(.1,{});for(const a of s.invaders)roles.add(a.role);names.add(s.raidName);
  if(s.gold>55&&s.rooms.trap<3)for(const x of [10,12,14])if(s.tiles[cell(x,4)].kind==='floor'){build(5,x,4);break}
  if(s.heart<65&&s.gold>22)build(6,4,4);
 }
 assert.ok(['scout','shield','hexer','siege','champion'].every(r=>roles.has(r)));assert.equal(names.size,5);assert.equal(g.getState().mode,'won');
});
test('checkpoint resumes dungeon simulation and random stream including jobs and live enemies',()=>{
 const g=createUnderholdGame({seed:1234});g.start();const {tool,tile,build}=input(g);build(1,3,3);build(2,5,3);build(3,5,5);tool(0);tile(2,1);tile(3,1);advance(g,29);
 const save=JSON.parse(JSON.stringify(g.exportSave())),h=createUnderholdGame({seed:987});
 assert.ok(h.importSave(save));assert.equal(h.getState().mode,'paused');assert.deepEqual(g.getState().tiles,h.getState().tiles);
 assert.ok(h.setPaused(false));advance(g,12);advance(h,12);
 assert.deepEqual(g.getState(),h.getState());assert.deepEqual(g.exportSave(),h.exportSave());
 const before=h.exportSave();save.tiles[0].kind='unknown';assert.equal(h.importSave(save),false);assert.deepEqual(h.exportSave(),before);
});

test('three campaign depths use distinct traversable dungeon plans and save unlock in active run',()=>{
 const g=createUnderholdGame({seed:1234});g.start();
 const plans=[];
 for(let d=1;d<=3;d++){
  const snap=g.getState();assert.equal(snap.depth,d);assert.ok(underholdPath(snap.tiles,cell(16,4),cell(4,4)).length);
  plans.push(snap.tiles.map(t=>t.kind).join(','));
  const {tool,tile,build}=input(g);
  build(1,3,3);build(1,3,5);build(2,5,3);build(3,5,5);build(4,4,3);
  tool(0);for(let y=1;y<R-1;y++)for(let x=1;x<C-1;x++)if(g.getState().tiles[cell(x,y)].seen&&g.getState().tiles[cell(x,y)].kind==='ore')tile(x,y);
  const path=underholdPath(snap.tiles,cell(16,4),cell(4,4)).slice(1,-1);
  for(let i=0;i<2600&&g.getState().mode==='playing';i++){
   const s=g.update(.1,{});if(s.gold>55&&s.rooms.trap<3)for(const j of path)if(s.tiles[j].kind==='floor'){build(5,j%C,Math.floor(j/C));break}
   if(s.heart<80&&s.gold>22)build(6,4,4);
   if(s.gold>100&&s.creatures>=3&&s.rooms.food===1)build(2,5,2);
  }
  assert.equal(g.getState().mode,'won','depth '+d);assert.equal(g.getState().kills,20);
  if(d<3){
   const winSave=JSON.parse(JSON.stringify(g.exportSave())),reopened=createUnderholdGame({seed:999});assert.ok(reopened.importSave(winSave));assert.equal(reopened.getState().mode,'paused');assert.equal(reopened.getState().depth,d+1);
   g.restart();assert.deepEqual(reopened.getState().tiles,g.getState().tiles);
  }else assert.equal(g.exportSave().nextDepth,4);
 }
 assert.equal(new Set(plans).size,3);
});

test('academy inspection selects unlocked recruits and upgrades stronger tech with cost',()=>{
 const g=createUnderholdGame({seed:8});g.start();const {build,tile,tap}=input(g);
 build(1,3,3);build(2,5,3);build(3,5,5);assert.equal(g.getState().recruitType,'skeleton');
 tile(5,5);assert.equal(g.getState().unitMenu.kind,'ACADEMY');tap(192,35+5*19+8);assert.equal(g.getState().recruitType,'skeleton');
 tile(5,5);tap(192,35+2*19+8);assert.equal(g.getState().recruitType,'wolf');advance(g,14);assert.ok(g.getState().roster.some(x=>x.id==='wolf'));
});
test('unit menu picks up an imp, forbids walls, drops on unoccupied ground, saves safe release',()=>{
 const g=createUnderholdGame();g.start();const {tap,tile}=input(g);tap(355,160);assert.equal(g.getState().tool,'interact');
 tile(3,3);assert.equal(g.getState().unitMenu.kind,'IMP ORDERS');tap(192,43);assert.ok(g.getState().carried);
 tile(0,0);assert.ok(g.getState().carried);assert.equal(g.getState().message,'DROP ON CLEAR FLOOR');
 const s=g.exportSave(),h=createUnderholdGame();assert.ok(h.importSave(s));assert.equal(h.getState().carried,null);
 tile(3,4);assert.equal(g.getState().carried,null);assert.ok(g.getState().imps.some(a=>a.x===3&&a.y===4));
});
test('original second map zooms and pans, new depths are larger, connected and save accurately',()=>{
 const g=createUnderholdGame();for(const [d,cols,rows] of [[2,18,9],[4,24,13],[5,30,17]]){
 assert.ok(g.importSave({v:1,kind:'underhold',campaignSeed:1234,nextDepth:d,high:10,score:10}));g.setPaused(false);
 const s=g.getState();assert.equal(s.cols,cols);assert.equal(s.rows,rows);assert.ok(underholdPath(s.tiles,4*cols+(d<=3?16:cols-2),4*cols+4).length);
 const {tap}=input(g);tap(355,132);assert.equal(g.getState().zoomed,true);
 for(let i=0;i<50;i++){g.update(.1,{x:1});g.update(0,{});}assert.ok(g.getState().view[0]>0);assert.equal(g.getState().cursor[0],cols-1);
 const h=createUnderholdGame();assert.ok(h.importSave(g.exportSave()));assert.equal(h.getState().zoomed,true);assert.deepEqual(h.getState().tiles,g.getState().tiles);assert.deepEqual(h.getState().cursor,g.getState().cursor);
 }
});
test('larger depths are winnable through real input with five raids each',()=>{
 for(const depth of [4,5]){const g=createUnderholdGame();assert.ok(g.importSave({v:1,kind:'underhold',campaignSeed:1234,nextDepth:depth,high:0,score:0}));g.setPaused(false);
 const {cols,rows}=g.getState(),{build,tile,tool}=input(g);build(1,3,3);build(1,3,5);build(2,5,3);build(3,5,5);build(4,4,3);
 tool(0);for(let y=1;y<8;y++)for(let x=1;x<17;x++)if(g.getState().tiles[y*cols+x].seen&&g.getState().tiles[y*cols+x].kind==='ore')tile(x,y);
 const path=underholdPath(g.getState().tiles,4*cols+cols-2,4*cols+4).slice(1,-1).reverse().filter(i=>i%cols<18&&Math.floor(i/cols)<9);
 for(let i=0;i<3400&&g.getState().mode==='playing';i++){const s=g.update(.1,{});if(s.gold>55&&s.rooms.trap<4)for(const j of path)if(s.tiles[j].kind==='floor'){build(5,j%cols,Math.floor(j/cols));break;}if(s.heart<80&&s.gold>22)build(6,4,4);if(s.gold>70&&s.rooms.food===1)build(2,5,2);if(s.gold>65&&s.rooms.lair===2)build(1,2,3);if(s.gold>65&&s.rooms.lair===3)build(1,2,5);}
 assert.equal(g.getState().mode,'won','depth '+depth);assert.equal(g.getState().kills,20);assert.equal(g.exportSave()?.nextDepth??null,depth===4?5:null);
 }
});
test('visible Use / Grab first, X cycles all eight tool hints and PAN arrows move exactly four cells',()=>{
 const g=createUnderholdGame();g.start();const expected=['interact','dig','lair','food','train','gold','trap','repair'];
 assert.deepEqual(UNDERHOLD_TOOLS.map(t=>t.id),expected);assert.equal(g.getState().tool,'interact');
 for(let i=0;i<8;i++){assert.equal(g.getState().tool,expected[i]);assert.equal(g.getState().toolHint,UNDERHOLD_TOOLS[i].hint);assert.ok(g.getState().toolHint.length>16);g.update(.04,{secondary:true});g.update(.04,{});}
 assert.equal(g.getState().tool,'interact');const {tap}=input(g);tap(374,9);assert.deepEqual(g.getState().cursor,[8,4]);tap(335,9);assert.deepEqual(g.getState().cursor,[4,4]);tap(349,9);assert.deepEqual(g.getState().cursor,[4,0]);tap(362,9);assert.deepEqual(g.getState().cursor,[4,4]);
 for(let i=0;i<8;i++){tap(3+i*47+20,195);assert.equal(g.getState().tool,expected[i]);}
 const legacy=g.exportSave();delete legacy.toolId;legacy.selected=0;const h=createUnderholdGame();assert(h.importSave(legacy));assert.equal(h.getState().tool,'dig');legacy.selected=7;assert(h.importSave(legacy));assert.equal(h.getState().tool,'interact');
});
test('three starter workers naturally interrupt jobs to fight and defeat a scout; no guard recruit required',()=>{
 const g=createUnderholdGame({seed:1234});g.start();let defended=false,damaged=false;
 for(let i=0;i<600&&g.getState().mode==='playing';i++){
  const s=g.update(.1,{});defended ||= s.imps.some(a=>a.task==='defend');damaged ||= s.imps.some(a=>a.hp<a.maxHp);if(s.kills>0)break;
 }
 const s=g.getState();assert(defended&&damaged);assert(s.kills>=1);assert.equal(s.creatures,0);assert.equal(s.workers,3);
 const copy=g.exportSave();if(copy){const h=createUnderholdGame();assert(h.importSave(copy));assert.deepEqual(h.getState().imps,s.imps);}
});
test('marked ore yields carried gold, deposit action credits exactly once and resumes another dig',()=>{
 const g=createUnderholdGame({seed:1234});g.start();const {tool,tile}=input(g);tool(0);tile(2,1);tile(3,1);
 const initial=g.getState().gold;let cargo=false,deposit=false,credit=false;
 for(let i=0;i<250;i++){
  const before=g.getState(),s=g.update(.1,{});
  if(s.imps.some(a=>a.cargo>0)){cargo=true;if(!credit&&s.gold===before.gold)assert.equal(s.gold,initial);}
  if(s.imps.some(a=>a.deposit>0)){deposit=true;const clone=createUnderholdGame();assert(clone.importSave(g.exportSave()));assert.deepEqual(clone.getState().imps,s.imps);}
  if(s.gold>before.gold){const delta=s.gold-before.gold,used=before.imps.reduce((n,a)=>n+a.cargo,0)-s.imps.reduce((n,a)=>n+a.cargo,0);assert.equal(delta,used);credit=true;}
  if(credit&&s.tiles[cell(2,1)].kind==='floor'&&s.tiles[cell(3,1)].kind==='floor'&&!s.imps.some(a=>a.cargo))break;
 }
 assert(cargo&&deposit&&credit);assert.equal(g.getState().tiles[cell(2,1)].kind,'floor');assert.equal(g.getState().tiles[cell(3,1)].kind,'floor');assert(g.getState().gold>initial);
});
