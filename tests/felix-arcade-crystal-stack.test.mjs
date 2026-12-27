import test from 'node:test';
import assert from 'node:assert/strict';
import {createCrystalStackGame,crystalStackCells,crystalStackPreview,crystalStackBag,CRYSTAL_STACK_COLS as C,CRYSTAL_STACK_ROWS as R} from '../src/felix-arcade-crystal-stack.mjs';
const release=g=>g.update(0,{});
function press(g,input,dt=0){release(g);g.update(dt,input);release(g);}
function tick(g,seconds,input={}){for(let i=0;i<Math.ceil(seconds*120);i++)g.update(1/120,input);}
function settle(g){tick(g,.16);}
const occupancy=g=>g.inspect().board.flat().filter(Boolean).length;
function playPlacement(g,p){
 const s=g.inspect();
 if(p.hold)press(g,{secondary:true});
 const v=g.inspect().active;
 if(!v)return false;
 for(let i=0;i<(p.rotation-v.rotation+4)%4;i++)press(g,{action:true});
 let steps=0;
 while(g.inspect().active&&g.inspect().active.x!==p.x&&steps++<20){
  const a=g.inspect().active,dx=Math.sign(p.x-a.x);press(g,{x:dx});
  if(g.inspect().active?.x===a.x)break;
 }
 if(!g.inspect().active||g.inspect().active.x!==p.x||g.inspect().active.rotation!==p.rotation)return false;
 press(g,{drop:true});settle(g);return true;
}
function options(board,type,hold=false){
 const can=(cells,x,y)=>cells.every(([cx,cy])=>cx+x>=0&&cx+x<C&&cy+y<R&&cy+y>=-4&&(cy+y<0||board[cy+y][cx+x]===0));
 const out=[];
 for(let n=0;n<4;n++){
  if(type==='O'&&n)continue;
  const cells=crystalStackCells(type,n);
  for(let x=-3;x<C;x++){
   let y=-1;if(!can(cells,x,y))continue;
   while(can(cells,x,y+1))y++;
   if(cells.some(([,cy])=>cy+y<0))continue;
   let b=board.map(r=>r.slice());for(const [cx,cy] of cells)b[cy+y][cx+x]=1;
   const oldHeight=b.length;b=b.filter(r=>r.some(v=>!v));const cleared=oldHeight-b.length;
   while(b.length<R)b.unshift(new Array(C).fill(0));
   let heights=[],holes=0,wells=0;
   for(let xx=0;xx<C;xx++){
    let top=b.findIndex(row=>row[xx]);if(top<0){heights.push(0);continue;}
    heights.push(R-top);for(let yy=top;yy<R;yy++)if(!b[yy][xx])holes++;
   }
   const agg=heights.reduce((a,v)=>a+v,0),bump=heights.slice(1).reduce((a,h,i)=>a+Math.abs(h-heights[i]),0),max=Math.max(...heights);
   for(let xx=0;xx<C;xx++)wells+=Math.max(0,Math.min(heights[xx-1]??R,heights[xx+1]??R)-heights[xx]-2);
   out.push({rotation:n,x,hold,rating:cleared*4-agg*.51-holes*4.2-bump*.45-max*.15-wells*.35-(hold?.04:0)});
  }
 }
 return out;
}
function autoTurn(g){
 const s=g.inspect();if(!s.active)return false;
 let choices=options(s.board,s.active.type);
 if(!s.holdUsed){const h=s.held||s.queue[0];choices=choices.concat(options(s.board,h,true));}
 choices.sort((a,b)=>b.rating-a.rating);
 // We never mutate engine state; public input-only progression.
 const p=choices[0];return p&&playPlacement(g,p);
}
test('licensed bitmask shape data covers exactly four distinct cells in every rotation',()=>{
 for(const type of ['I','J','L','O','S','T','Z'])for(let r=0;r<4;r++){
  const cells=crystalStackCells(type,r);assert.equal(cells.length,4);assert.equal(new Set(cells.map(v=>v.join(','))).size,4);assert.ok(cells.every(([x,y])=>x>=0&&x<4&&y>=0&&y<4));
 }
});
test('seven-bag fair and deterministic',()=>{
 for(let seed=0;seed<50;seed++){const a=crystalStackBag(seed);assert.equal(new Set(a).size,7);assert.deepEqual(a,crystalStackBag(seed));}
 assert.notDeepEqual(crystalStackBag(1),crystalStackBag(2));
});
test('title/start, next preview and seeded bag stream',()=>{
 const g=createCrystalStackGame({seed:39}),h=createCrystalStackGame({seed:39});
 assert.equal(g.getState().mode,'title');assert.ok(g.start());assert.ok(h.start());
 assert.deepEqual(g.inspect(),h.inspect());assert.equal(g.getState().next.length,3);
 const s=g.inspect();assert.equal(new Set([s.active.type,...s.queue.slice(0,6)]).size,7);
 assert.equal(s.board.length,R);assert.ok(s.board.every(row=>row.length===C));
});
test('left/right edge and autorepeat, collision and wall kicks',()=>{
 const g=createCrystalStackGame({seed:8});g.start();const a=g.inspect().active;
 press(g,{x:-1});assert.equal(g.inspect().active.x,a.x-1);
 tick(g,.65,{x:-1});release(g);
 const b=g.inspect().active;assert.ok(b.cells.every(([x])=>x>=0&&x<C));
 assert.ok(b.x<=a.x-2);
 press(g,{action:true});const d=g.inspect().active;assert.ok(d.cells.every(([x])=>x>=0&&x<C));
 if(d.type!=='O')assert.notEqual(d.rotation,b.rotation);
 tick(g,.65,{x:1});release(g);const right=g.inspect().active;
 assert.ok(right.cells.every(([x])=>x>=0&&x<C));
 press(g,{fire:true});assert.ok(g.inspect().active.cells.every(([x])=>x>=0&&x<C));
});
test('edge rotation and hold cannot retrigger from a held button',()=>{
 const g=createCrystalStackGame({seed:8});g.start();let a=g.inspect().active;
 tick(g,.06,{action:true});assert.equal(g.inspect().active.rotation,a.type==='O'?0:1);
 release(g);press(g,{fire:true});assert.equal(g.inspect().active.rotation,0);
 const type=g.inspect().active.type,next=g.getState().next[0];press(g,{secondary:true});
 let s=g.inspect();assert.equal(s.held,type);assert.equal(s.active.type,next);assert.equal(s.holdUsed,true);
 press(g,{secondary:true});assert.equal(g.inspect().active.type,next);
 press(g,{drop:true});settle(g);assert.equal(g.inspect().holdUsed,false);
 const newType=g.inspect().active.type;press(g,{secondary:true});assert.equal(g.inspect().active.type,type);assert.equal(g.inspect().held,newType);
});
test('soft/gravity drop and lock delay; hard drop locks exactly once per press',()=>{
 const g=createCrystalStackGame({seed:8});g.start();const a=g.inspect().active;tick(g,.22,{y:1});
 assert.ok(g.inspect().active.y>=a.y+3);assert.ok(g.getState().score>=3);release(g);
 const before=g.inspect().active.y;tick(g,.9);assert.ok(g.inspect().active.y>before);
 const p=g.inspect().ghost,dist=p.y-g.inspect().active.y,beforeScore=g.getState().score;
 g.update(0,{drop:true});assert.equal(g.getState().pieces,1);assert.equal(g.getState().score,beforeScore+2*dist);
 assert.equal(occupancy(g),4);tick(g,.17,{drop:true});assert.equal(g.getState().pieces,1);
 release(g);press(g,{drop:true});assert.equal(g.getState().pieces,2);assert.equal(occupancy(g),8);
 const h=createCrystalStackGame({seed:8});h.start();
 // soft to the bottom, then stop: piece waits on surface for lock delay.
 for(let i=0;i<240&&h.inspect().active.y!==h.inspect().ghost.y;i++)h.update(.01,{y:1});
 assert.equal(h.inspect().active.y,h.inspect().ghost.y);assert.equal(h.getState().pieces,0);
 release(h);tick(h,.2);assert.equal(h.getState().pieces,0);tick(h,.26);assert.equal(h.getState().pieces,1);
});
test('pause freezes board and time; restart retains high score; dispose safe',()=>{
 const reports=[],g=createCrystalStackGame({seed:8,highScore:123,onStateChange:m=>reports.push(m)});
 g.start();press(g,{drop:true});const before=g.inspect(),best=g.getState().highScore;
 assert.ok(g.setPaused(true));tick(g,1.2,{x:1,y:-1,drop:true,secondary:true});assert.deepEqual(g.inspect().board,before.board);
 assert.equal(g.getState().time,before.state.time);
 assert.ok(g.setPaused(false));release(g);assert.ok(g.restart());assert.equal(g.getState().score,0);assert.equal(g.getState().highScore,best);
 assert.equal(g.getState().lines,0);assert.ok(reports.some(r=>r.mode==='paused'));assert.ok(g.dispose());assert.equal(g.update(.1,{y:1}),false);assert.equal(g.restart(),false);assert.equal(g.draw(),false);
});
test('real input-only player clears many rows, increases levels, and wins',()=>{
 const g=createCrystalStackGame({seed:12,rules:{targetLines:100}});g.start();
 for(let n=0;n<900&&g.getState().mode==='playing';n++){assert.ok(autoTurn(g),'placement '+n+' '+JSON.stringify(g.getState()));}
 const s=g.getState();assert.equal(s.mode,'won');assert.ok(s.lines>=100);assert.ok(s.level>=11);assert.ok(s.score>3000);assert.equal(s.highScore,s.score);
 assert.ok(g.inspect().board.every(row=>row.some(v=>!v)));
});
test('normal play tops out, preserves score, and restarts',()=>{
 const g=createCrystalStackGame({seed:11});g.start();
 for(let n=0;n<100&&g.getState().mode==='playing';n++){press(g,{drop:true});settle(g);}
 assert.equal(g.getState().mode,'lost');const score=g.getState().highScore;assert.ok(score>0);assert.ok(g.restart());assert.equal(g.getState().mode,'playing');assert.equal(occupancy(g),0);assert.equal(g.getState().highScore,score);
});
test('inspect is a copy, and callbacks are bounded to meaningful state changes',()=>{
 const calls=[],g=createCrystalStackGame({seed:2,onStateChange:s=>calls.push(s)});
 g.start();const i=g.inspect();i.board[0][0]=5;i.queue[0]='bad';i.active.x=99;
 assert.equal(g.inspect().board[0][0],0);assert.notEqual(g.inspect().queue[0],'bad');assert.notEqual(g.inspect().active.x,99);
 const count=calls.length;tick(g,.2);assert.equal(calls.length,count);press(g,{drop:true});assert.ok(calls.length>count);
});

test('skill scoring: a true four-line prism, back-to-back prism chain, and perfect clear',()=>{
 const g=createCrystalStackGame({seed:44});g.start();let snap=g.exportSave();
 const well=()=>Array.from({length:R},(_,y)=>Array.from({length:C},(_,x)=>y>=R-4&&x!==4?1:0));
 // The exact same legal public engine input as usual, with a constructed
 // checkpoint to isolate one rare four-line clear.
 Object.assign(snap,{board:well(),active:{type:'I',rotation:1,x:2,y:0},pendingRows:[]});
 assert.ok(g.importSave(snap));assert.ok(g.setPaused(false));press(g,{drop:true});settle(g);
 assert.equal(g.getState().quads,1);assert.equal(g.getState().perfectClears,1);assert.equal(g.getState().streak,1);
 snap=g.exportSave();Object.assign(snap,{board:well(),active:{type:'I',rotation:1,x:2,y:0},pendingRows:[]});
 assert.ok(g.importSave(snap));g.setPaused(false);press(g,{drop:true});settle(g);assert.equal(g.getState().streak,2);assert.equal(g.getState().perfectClears,2);
});
test('versioned save restores precise board, bag stream and time, rejects malformed checkpoint',()=>{
 const g=createCrystalStackGame({seed:17});g.start();for(let i=0;i<15;i++)assert.ok(autoTurn(g));
 const snap=JSON.parse(JSON.stringify(g.exportSave())),h=createCrystalStackGame({seed:900,highScore:999999});
 assert.ok(h.importSave(snap));assert.equal(h.getState().mode,'paused');assert.equal(h.getState().highScore,999999);
 assert.deepEqual(g.inspect().board,h.inspect().board);assert.deepEqual(g.inspect().queue,h.inspect().queue);
 assert.ok(h.setPaused(false));for(let i=0;i<35;i++){assert.ok(autoTurn(g));assert.ok(autoTurn(h));}
 assert.deepEqual(g.inspect().board,h.inspect().board);assert.deepEqual(g.inspect().queue,h.inspect().queue);assert.equal(g.getState().score,h.getState().score);assert.equal(g.getState().time,h.getState().time);
 const before=h.exportSave();snap.board[0][0]=99;assert.equal(h.importSave(snap),false);assert.deepEqual(h.exportSave(),before);
});
test('depth theme changes on progression milestones without disrupting the board',()=>{
 const g=createCrystalStackGame({seed:12});g.start();assert.equal(g.getState().stratum,'MOSS VAULT');
 for(let n=0;n<250&&g.getState().lines<20;n++)assert.ok(autoTurn(g));
 assert.ok(g.getState().lines>=20);assert.equal(g.getState().stratum,'AMBER MINE');
});

test('three-corner T rotation earns a spin clear, but the same unrotated placement does not',()=>{
 const g=createCrystalStackGame();g.start();const save=g.exportSave();
 save.board=Array.from({length:R},()=>Array(C).fill(0));save.board[18]=Array(C).fill(1);for(const x of [3,4,5])save.board[18][x]=0;
 save.board[17][3]=1;save.board[17][5]=1;save.board[19][3]=1;save.board[19][5]=1;
 save.active={type:'T',rotation:0,x:3,y:17};save.rotatedLast=true;
 assert.ok(g.importSave(save));g.setPaused(false);press(g,{drop:true});settle(g);assert.equal(g.getState().spinClears,1);const score=g.getState().score;
 save.rotatedLast=false;const h=createCrystalStackGame();assert.ok(h.importSave(save));h.setPaused(false);press(h,{drop:true});settle(h);assert.equal(h.getState().spinClears,0);assert.ok(score>h.getState().score);
});

test('up slows and never drops; dedicated drop impact preserves logical board and expires',()=>{
 const g=createCrystalStackGame({seed:8});g.start();const before=g.inspect();
 press(g,{y:-1});assert.equal(g.getState().pieces,0);assert.equal(occupancy(g),0);
 press(g,{drop:true});assert.equal(g.getState().pieces,1);assert.equal(occupancy(g),4);assert.equal(g.inspect().effects.impact.locked,true);
 const grid=g.inspect().board;tick(g,.2);assert.equal(g.inspect().effects.impact,null);assert.deepEqual(g.inspect().board,grid);
});
test('hold label changes to swap, stays swap across saved checkpoints and clears on restart',()=>{
 const g=createCrystalStackGame({seed:8});g.start();assert.equal(g.getState().holdLabel,'HOLD');press(g,{secondary:true});assert.equal(g.getState().holdLabel,'SWAP');
 const h=createCrystalStackGame();assert.ok(h.importSave(g.exportSave()));assert.equal(h.getState().holdLabel,'SWAP');h.restart();assert.equal(h.getState().holdLabel,'HOLD');
});
test('four-line clear gets a distinct long prism burst with more shards than single',()=>{
 const run=n=>{const g=createCrystalStackGame();g.start();const s=g.exportSave();s.board=Array.from({length:R},(_,y)=>Array.from({length:C},(_,x)=>y>=R-n&&x!==4?1:0));s.active={type:'I',rotation:1,x:2,y:0};assert.ok(g.importSave(s));g.setPaused(false);press(g,{drop:true});settle(g);return g;};
 const small=run(1),big=run(4);assert.equal(small.inspect().effects.burst.quad,false);assert.equal(big.inspect().effects.burst.quad,true);assert.ok(big.inspect().effects.shards>small.inspect().effects.shards*2);tick(small,.4);tick(big,.4);assert.equal(small.inspect().effects.burst,null);assert.equal(big.inspect().effects.burst.quad,true);tick(big,.3);assert.equal(big.inspect().effects.burst,null);
});
test('A rotates without hard dropping and Y drop remains a separate edge',()=>{const g=createCrystalStackGame({seed:8});g.start();const save=g.exportSave();save.active={type:'T',rotation:0,x:3,y:0};assert.ok(g.importSave(save));g.setPaused(false);const before=g.inspect().active;press(g,{action:true});assert.equal(g.inspect().active.rotation,1);assert.equal(g.inspect().active.y,before.y);assert.equal(occupancy(g),0);assert.equal(g.getState().pieces,0);press(g,{drop:true});assert.equal(g.getState().pieces,1);assert.equal(occupancy(g),4);});
test('Up slows natural fall by 25% while held; never rotates, freezes, scores, or delays lock',()=>{
 const a=createCrystalStackGame({seed:8}),b=createCrystalStackGame({seed:8});a.start();b.start();
 const start=a.inspect().active;
 tick(a,4.2);tick(b,4.2,{y:-1});assert.equal(b.inspect().active.rotation,start.rotation);
 const normal=a.inspect().active.y-start.y,slow=b.inspect().active.y-start.y;
 assert(slow>0&&slow<normal);assert.equal(b.getState().score,0);assert.equal(a.getState().score,0);
 const before=b.inspect().active.y;tick(b,.9);assert(b.inspect().active.y>before);
 const g=createCrystalStackGame({seed:8});g.start();const s=g.exportSave();s.active={type:'O',x:4,y:18,rotation:0};
 assert(g.importSave(s));g.setPaused(false);tick(g,.45,{y:-1});assert.equal(g.getState().pieces,1);
});
test('validateSave does not mutate title or invalid run; validates exact legacy checkpoint',()=>{
 const a=createCrystalStackGame(),b=createCrystalStackGame();a.start();press(a,{drop:true});const saved=a.exportSave();
 const before=b.inspect();assert(b.validateSave(saved));assert.deepEqual(b.inspect(),before);assert.equal(b.getState().mode,'title');
 assert(!b.validateSave({...saved,board:[]}));assert.deepEqual(b.inspect(),before);
});
test('contact ripple propagates only through occupied support, hard > soft > natural, bounded and visual only',()=>{
 const fixture=()=>{const g=createCrystalStackGame();g.start();let s=g.exportSave();s.board=Array.from({length:R},()=>Array(C).fill(0));for(let y=16;y<R;y++)s.board[y][4]=1;s.board[16][3]=2;s.active={type:'O',x:4,y:13,rotation:0};assert(g.importSave(s));g.setPaused(false);return g;};
 const hard=fixture();press(hard,{drop:true});const ripple=hard.inspect().effects.ripple;assert(ripple&&ripple.strength===1);
 assert(ripple.cells.some(v=>v.x===4&&v.y===16&&v.scale===1));assert(ripple.cells.some(v=>v.y===19&&v.delay>0));
 assert(ripple.cells.every(v=>v.x===4||v.x===3));const board=hard.inspect().board;
 tick(hard,.36);assert.equal(hard.inspect().effects.ripple,null);assert.deepEqual(hard.inspect().board,board);
 const soft=fixture();tick(soft,.10,{y:1});assert.equal(soft.inspect().effects.ripple.strength,.72);assert.equal(soft.getState().pieces,0);
 const normal=fixture();tick(normal,.86);assert.equal(normal.inspect().effects.ripple.strength,.48);
});

test('all seven native preview shapes fit and center; J/L rotate only for display',()=>{
 for(const type of ['I','O','T','S','Z','J','L']){const p=crystalStackPreview(type,77,16,7);assert.equal(p.cells.length,4);assert(p.x>=1&&p.y>=1&&p.x+p.width<=76&&p.y+p.height<=15);assert(Math.abs(p.x-(77-p.x-p.width))<=1);assert(Math.abs(p.y-(16-p.y-p.height))<=1);assert.equal(p.rotation,['J','L'].includes(type)?1:0);if(['J','L'].includes(type))assert(p.width>p.height);const held=crystalStackPreview(type,108,29,8);assert(held.y>=1&&held.y+held.height<=28);}
 const g=createCrystalStackGame({seed:12});g.start();let s=g.exportSave();s.queue=['L','J','O','T','S','Z','I'];assert(g.importSave(s));g.setPaused(false);g.update(0,{drop:true});g.update(.15,{});assert.equal(g.inspect().active.type,'L');assert.equal(g.inspect().active.rotation,0);
});
