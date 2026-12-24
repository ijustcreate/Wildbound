import test from 'node:test';
import assert from 'node:assert/strict';
import {SplitScreenMotion,partitionCells,polygonCenter,pointInCell,spring,splitViewZoomFactor} from '../src/split-screen-motion.mjs';
import {CAMERA_DEFAULTS as S,cameraRects,cameraFit} from '../src/multiplayer-camera.mjs';
import {spellTransition,snapPortalCamera,drawPortalFlash,portalCutOpacity} from '../src/portal-transition.mjs';
const area=poly=>Math.abs(poly.reduce((n,a,i)=>{const b=poly[(i+1)%poly.length];return n+a.x*b.y-b.x*a.y;},0)/2);
test('two, three and four spatial cells cover the viewport without gaps or overlap',()=>{for(const seeds of [[{x:100,y:150},{x:600,y:350}],[{x:100,y:100},{x:600,y:100},{x:400,y:400}],[{x:100,y:100},{x:600,y:100},{x:100,y:400},{x:600,y:400}]]){const cells=partitionCells(seeds,800,500);assert.ok(Math.abs(cells.reduce((n,c)=>n+area(c.poly),0)-400000)<.01);for(const c of cells){assert.ok(c.w>0&&c.h>0&&c.safe>0);assert.ok(pointInCell(c.centroid.x,c.centroid.y,c.poly));}for(let y=3.73;y<500;y+=13.17)for(let x=4.13;x<800;x+=11.91)assert.equal(cells.filter(c=>pointInCell(x,y,c.poly)).length,1);}});
test('divider rotates perpendicular to player relationship and keeps player identities',()=>{for(const [dx,dy]of [[700,0],[0,700],[600,450],[-600,450],[-500,-400]]){const players=[{id:1,x:0,y:0,color:'#80dfc2'},{id:2,x:dx,y:dy,color:'#ec88af'}],views=cameraRects(2,800,500).map((r,i)=>({...r,key:String(i+1),players:[players[i]]})),m=new SplitScreenMotion();m.tick(players,.016);const {cells,seams}=m.layout(views,800,500,.016,S);assert.equal(seams.length,1);const a=seams[0],dot=(a.b.x-a.a.x)*dx+(a.b.y-a.a.y)*dy;assert.ok(Math.abs(dot)<.1);assert.deepEqual(cells.map(c=>c.players[0].id),[1,2]);}});
test('spring remains bounded through slow frames and settles without jitter',()=>{const a={x:0};for(let i=0;i<180;i++)spring(a,'x',100,i%7===0?.1:1/60);assert.ok(Math.abs(a.x-100)<.01);assert.ok(Math.abs(a.xVelocity)<.01);});
test('teleports and storage changes are cuts, never huge separation-speed pulses',()=>{const m=new SplitScreenMotion(),p={id:1,x:0,y:0},q={id:2,x:1000,y:0};m.tick([p,q],.016);p.x=6000;m.tick([p,q],.016);assert.deepEqual([...m.cuts],[1]);q.room='storage';m.tick([p,q],.016);assert.deepEqual([...m.cuts],[2]);assert.ok(m.holdUntil>m.time);});
test('only the traveling camera snaps, and observers cannot prolong the transition',()=>{const g={players:[{id:1,x:10,y:20},{id:2,x:900,y:800}],onSound(){}},a={camera:{x:10,y:20,zoom:1},cameraOwnerIds:[1]},b={camera:{x:900,y:800,zoom:1},cameraOwnerIds:[2]};snapPortalCamera(a,g,a.camera);snapPortalCamera(b,g,b.camera);g.players[0].x=6000;spellTransition(g,g.players[0]);const at=g.portalTransition.at;assert.equal(snapPortalCamera(b,g,{x:6000,y:100,zoom:1}),false);assert.equal(b.camera.x,900);assert.equal(snapPortalCamera(a,g,{x:6000,y:20,zoom:1}),true);assert.equal(a.camera.x,6000);assert.equal(g.portalTransition.at,at);let painted=0;drawPortalFlash({save(){},restore(){},fillRect(){painted++;}},g,100,100,[2]);assert.equal(painted,0);});

test('static three-way divider uses exact shared segments at its T junction',()=>{const players=[{id:1,x:0,y:0},{id:2,x:2000,y:0},{id:3,x:0,y:2000}],views=cameraRects(3,800,500,S).map((r,i)=>({...r,key:String(i),players:[players[i]]})),m=new SplitScreenMotion();m.tick(players,.016);const {seams}=m.layout(views,800,500,.016,{...S,dynamicSplit:false});assert.equal(seams.length,3);assert.equal(seams.reduce((n,s)=>n+Math.hypot(s.b.x-s.a.x,s.b.y-s.a.y),0),1050);});
test('relative-speed signal reverses smoothly and suppresses teleport impulses',()=>{const p={id:1,x:0,y:0},q={id:2,x:800,y:0},m=new SplitScreenMotion(),run=step=>{q.x+=step;m.tick([p,q],1/60);return m.layout(cameraRects(2,800,500).map((r,i)=>({...r,key:String(i),players:[i?q:p]})),800,500,1/60,S).seams[0];};for(let i=0;i<60;i++)run(2);assert.ok(run(2).speed>100);for(let i=0;i<60;i++)run(-2);assert.ok(run(-2).speed < -100);assert.equal(run(2000).speed,0);});

test('travel fade waits for local terrain, then completes, with a bounded failure timeout',()=>{const f={at:0};assert.equal(portalCutOpacity(f,2,false),1);assert.equal(portalCutOpacity(f,3,true),1);assert.ok(portalCutOpacity(f,3.11,true)>.4);assert.equal(portalCutOpacity(f,3.3,true),0);const stalled={at:0};assert.equal(portalCutOpacity(stalled,6.1,false),1);assert.equal(portalCutOpacity(stalled,6.4,false),0);});

test('disconnected scenes keep reversed left/right ownership through travel and reunion',()=>{
 const m=new SplitScreenMotion(),players=[{id:1,x:1500,y:0},{id:2,x:0,y:0}],w=800,h=500;
 const run=(disconnected=false,settings={})=>{m.tick(players,1/60);const views=cameraRects(2,w,h).map((r,i)=>({...r,key:String(i+1),players:[players[i]]}));return m.layout(views,w,h,1/60,{...S,dynamicSplit:!disconnected,disconnectedMaps:disconnected,...settings}).cells;};
 let cells=run();assert.ok(cells[0].centroid.x>cells[1].centroid.x);
 players[0].x=-9000;players[0].y=9000;cells=run(true);assert.ok(cells[0].centroid.x>cells[1].centroid.x);
 players[0].x=9000;for(let i=0;i<30;i++)cells=run(true);assert.ok(cells[0].centroid.x>cells[1].centroid.x);
 players[0].x=-1500;players[0].y=0;for(let i=0;i<120;i++)cells=run();assert.ok(cells[0].centroid.x<cells[1].centroid.x,'connected geometry resumes on reunion');
});
test('disconnected auto layout keeps prior top/bottom sides; explicit orientation still works',()=>{
 const m=new SplitScreenMotion(),p=[{id:1,x:0,y:1500},{id:2,x:0,y:0}];
 const run=(w,h,s)=>{m.tick(p,.016);return m.layout(cameraRects(2,w,h).map((r,i)=>({...r,key:String(i+1),players:[p[i]]})),w,h,.016,s).cells;};
 let cells=run(800,500,S);assert.ok(cells[0].centroid.y>cells[1].centroid.y);
 p[0].x=-5000;p[0].y=-5000;cells=run(800,500,{...S,dynamicSplit:false,disconnectedMaps:true});assert.ok(cells[0].y>cells[1].y);
 cells=run(600,400,{...S,dynamicSplit:false,disconnectedMaps:true});assert.ok(cells[0].y>cells[1].y);
 cells=run(600,400,{...S,dynamicSplit:false,disconnectedMaps:true,twoLayout:'vertical'});assert.ok(cells.every(c=>c.y===0&&c.h===400));
});
test('four disconnected players retain each prior quadrant and all owners survive a group split',()=>{
 const m=new SplitScreenMotion(),ps=[{id:1,x:1500,y:1500},{id:2,x:0,y:0},{id:3,x:0,y:1500},{id:4,x:1500,y:0}];
 const run=(groups,s)=>{m.tick(ps,.016);return m.layout(cameraRects(groups.length,800,500).map((r,i)=>({...r,key:groups[i].map(p=>p.id).join(','),players:groups[i]})),800,500,.016,s).cells;};
 const side=c=>[c.centroid.x>400,c.centroid.y>250];const previous=run(ps.map(p=>[p]),S).map(side);
 for(const [i,p] of ps.entries()){p.x=i*10000;p.y=0;}
 const s={...S,dynamicSplit:false,disconnectedMaps:true};let cells=run(ps.map(p=>[p]),s);assert.deepEqual(cells.map(side),previous);
 cells=run([[ps[0],ps[1]],[ps[2]],[ps[3]]],s);assert.equal(cells.length,3);assert.equal(new Set(cells.flatMap(c=>c.players.map(p=>p.id))).size,4);assert.equal(cells.reduce((n,c)=>n+area(c.poly),0),400000);
 cells=run(ps.map(p=>[p]),s);assert.equal(new Set(cells.flatMap(c=>c.players.map(p=>p.id))).size,4);assert.equal(cells.reduce((n,c)=>n+area(c.poly),0),400000);
});

test('only two individual split views zoom out to 75% of their original settled scale',()=>{
 for(const dynamicSplit of [true,false])for(const gameplayScale of [true,false]){
  const settings={...S,dynamicSplit,gameplayScale};
  const players=[{id:1,x:0,y:0},{id:2,x:1500,y:900},{id:3,x:4500,y:0}];
  const layout=(groups)=>{
   const m=new SplitScreenMotion();m.tick(groups.flat(),.016);
   const views=cameraRects(groups.length,800,500,settings).map((r,i)=>({...r,key:String(i),players:groups[i]}));
   return m.layout(views,800,500,.016,settings).cells;
  };
  const prior=c=>{const f=cameraFit(c.players,dynamicSplit?c.safe:c.w,dynamicSplit?c.safe:c.h,settings);return gameplayScale?f.zoom:Math.max(settings.minZoom,f.zoom*.92);};
  const pair=layout([[players[0]],[players[1]]]);
  assert.equal(splitViewZoomFactor(pair),.75);for(const c of pair)assert.ok(Math.abs(c.camera.zoom-prior(c)*.75)<1e-10);
  const groups=layout([[players[0],players[1]],[players[2]]]);assert.equal(splitViewZoomFactor(groups),1);
  for(const c of groups)assert.ok(Math.abs(c.camera.zoom-prior(c))<1e-10);
  const three=layout(players.map(p=>[p]));assert.equal(splitViewZoomFactor(three),1);for(const c of three)assert.ok(Math.abs(c.camera.zoom-prior(c))<1e-10);
 }
});