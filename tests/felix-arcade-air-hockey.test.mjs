import test from 'node:test';import assert from 'node:assert/strict';
import {AIR_HOCKEY as C,createFelixAirHockeyEngine as make,sweptCircle,hockeyPanelToWorld,hockeyPanelVector,hockeyRankScore,hockeySkaterPose,HOCKEY_DIFFICULTIES} from '../src/felix-arcade-air-hockey.mjs';
const frame=(e,num=1)=>{for(let i=0;i<num;i++)e.tick(1/60);};
function ready(match='duo',seed=10){const e=make({seed});e.start(match);frame(e,64);return e;}
test('directed cabin engine starts, pauses, restarts and returns to lobby',()=>{
 const e=make();assert.equal(e.getState().mode,'lobby');e.start('solo');frame(e,10);assert.equal(e.getState().mode,'playing');
 const t=e.getState().time;assert.ok(e.pause());frame(e,60);assert.equal(e.getState().time,t);
 assert.ok(e.resume());frame(e,1);assert.ok(e.getState().time>t);e.restart();assert.deepEqual(e.getState().scores,[0,0]);e.menu();assert.equal(e.getState().mode,'lobby');
});
test('bounded swept circle catches a high-speed collision and moving target',()=>{
 assert.ok(Math.abs(sweptCircle({x:0,y:10},{x:1000,y:0},{x:40,y:10},{x:0,y:0},10,.05)-.03)<1e-9);
 assert.ok(Math.abs(sweptCircle({x:0,y:10},{x:1000,y:0},{x:40,y:10},{x:-500,y:0},10,.05)-.02)<1e-9);
 assert.equal(sweptCircle({x:0,y:25},{x:1000,y:0},{x:40,y:10},{x:0,y:0},10,.05),null);
});
test('two mallets controlled independently and stay on their halves',()=>{
 const e=ready();e.setTarget(0,640,0);e.setTarget(1,0,360);frame(e,120);const [a,b]=e.getState().mallets;
 assert.ok(Math.abs(a.x-C.width/2)<.01&&Math.abs(b.x-C.width/2)<.01);
 assert.ok(a.y<=C.malletRadius+4&&b.y>=C.height-C.malletRadius-4);
 const old=b.x;e.releaseTarget(1);e.setVector(1,1,0);e.releaseTarget(0);frame(e,5);assert.ok(e.getState().mallets[1].x>old);
});
test('puck reflects at side rails and goals award opposite player only',()=>{
 const e=ready();let p=e.getState().puck;Object.assign(p,{x:200,y:10,vx:0,vy:-500});frame(e,2);assert.ok(p.vy>0&&p.y>=C.puckRadius);
 Object.assign(p,{x:10,y:30,vx:-600,vy:0});frame(e,3);assert.ok(p.vx>0);assert.deepEqual(e.getState().scores,[0,0]);
 Object.assign(p,{x:12,y:180,vx:-700,vy:0});frame(e,4);assert.deepEqual(e.getState().scores,[0,1]);
});
test('actual puck strike reflects and limits max speed, tracks rally',()=>{
 const e=ready();const m=e.getState().mallets[0],p=e.getState().puck;
 Object.assign(p,{x:m.x+45,y:m.y,vx:-950,vy:0});frame(e,2);
 assert.ok(p.vx>0);assert.ok(Math.hypot(p.vx,p.vy)<=C.maxPuckSpeed+1e-4);assert.equal(e.getState().lastHit,0);
});
test('first seven goals ends match and restart clears scores',()=>{
 const e=ready();
 for(let i=0;i<7;i++){
  const s=e.getState();s.serve=0;Object.assign(s.puck,{x:C.width-5,y:C.height/2,vx:900,vy:0});frame(e,2);
 }
 assert.equal(e.getState().mode,'won');assert.deepEqual(e.getState().scores,[7,0]);assert.equal(e.getState().winner,0);
 e.restart();assert.equal(e.getState().mode,'playing');assert.equal(e.getState().scores[0],0);
});
test('solo AI moves to intercept and deterministic physics remain finite',()=>{
 const a=ready('solo',77),b=ready('solo',77);
 for(let i=0;i<2000;i++){
  const x=Math.sin(i/100),y=Math.cos(i/100);for(const e of [a,b]){e.setVector(0,x,y);e.tick(1/60);}
 }
 assert.deepEqual(a.getState(),b.getState());const s=a.getState();assert.ok(Number.isFinite(s.puck.x));assert.ok(s.bestRally>=1||s.scores[1]>0);
});
test('portrait panel transforms top to P2 and bottom to P1, preserving playable directions',()=>{
 const rect={left:10,top:20,width:360,height:640};
 assert.deepEqual(hockeyPanelToWorld(190,20,rect,true),{x:640,y:180});
 assert.deepEqual(hockeyPanelToWorld(190,660,rect,true),{x:0,y:180});
 assert.deepEqual(hockeyPanelVector(0,-1,true),{x:1,y:0});
});

test('three solo circuit difficulty presets change serve speed and CPU intercept; versus stays balanced',()=>{
 const rookie=make({seed:77}),ace=make({seed:77});rookie.start('solo','rookie');ace.start('solo','ace');frame(rookie,64);frame(ace,64);
 assert.equal(rookie.getState().difficulty,'rookie');assert.equal(ace.getState().difficulty,'ace');
 assert.ok(Math.hypot(ace.getState().puck.vx,ace.getState().puck.vy)>Math.hypot(rookie.getState().puck.vx,rookie.getState().puck.vy)+60);
 ace.start('duo','ace');assert.equal(ace.getState().difficulty,'classic');
});
test('solo match serializes scores, puck and exact CPU trajectory in paused state, with corruption rejected',()=>{
 const a=make({seed:32}),b=make({seed:9});a.start('solo','ace');frame(a,200);a.setVector(0,.5,-.8);frame(a,35);
 const saved=JSON.parse(JSON.stringify(a.exportSave()));
 assert.equal(b.importSave(saved),true);assert.equal(b.getState().mode,'paused');assert.deepEqual(a.getState().puck,b.getState().puck);
 b.resume();
 for(let i=0;i<800;i++){const x=Math.sin(i/80),y=Math.cos(i/70);for(const e of [a,b]){e.setVector(0,x,y);e.tick(1/60);}}
 for(const k of ['puck','mallets','time','scores','bankShots','bestRally','spin','fastestShot'])assert.deepEqual(a.getState()[k],b.getState()[k],k);
 assert.equal(b.importSave({...saved,state:{...saved.state,scores:[7,7]}}),false);
});

test('completed hockey wins score by CPU difficulty, margin and rally; unfinished matches have no rank',()=>{
 const s={mode:'won',winner:0,scores:[7,3],difficulty:'classic',match:'solo',bestRally:8};
 assert.equal(hockeyRankScore(s),2408);assert.ok(hockeyRankScore({...s,difficulty:'ace'})>hockeyRankScore(s));
 assert.equal(hockeyRankScore({...s,mode:'playing'}),0);assert.equal(hockeyRankScore({...s,match:'duo'}),1008);
});

test('rebalanced speed and puck sizes; touch target remains responsive',()=>{
 assert.equal(C.puckRadius,16);assert.equal(C.malletRadius,21);assert.equal(C.maxPuckSpeed,727.5*.9);assert.equal(C.maxMalletSpeed,465*.9);
 const a=ready(),b=ready();const x=a.getState().mallets[0].x;a.setVector(0,1,0);b.setTarget(0,290,180);frame(a,1);frame(b,1);
 assert.ok(Math.abs(a.getState().mallets[0].x-x-C.maxMalletSpeed/60)<.01);assert.ok(b.getState().mallets[0].x-a.getState().mallets[0].x>1);
});
test('larger disc scores in either mouth but cannot slip through the edge beside a post',()=>{
 for(const side of [0,1]){const e=ready(),p=e.getState().puck,dir=side?1:-1;
 Object.assign(p,{x:side?C.width-20:20,y:C.height/2-C.goal/2+4,vx:dir*650,vy:0});frame(e,8);assert.deepEqual(e.getState().scores,[0,0]);assert.ok(p.x>=C.puckRadius-1&&p.x<=C.width-C.puckRadius+1);
 Object.assign(p,{x:side?C.width-10:10,y:C.height/2,vx:dir*650,vy:0});frame(e,5);assert.deepEqual(e.getState().scores,side?[1,0]:[0,1]);}
});
test('legacy small-puck checkpoint migrates velocity, rail and mallet clearances; v3 remains exact',()=>{
 const a=ready(),old=a.exportSave();old.version=1;Object.assign(old.state.puck,{x:10,y:10,vx:960,vy:0});old.state.fastestShot=950;
 const b=make();assert.ok(b.importSave(old));assert.equal(b.getState().puck.vx,720*.9);assert.equal(b.getState().puck.x,C.puckRadius);assert.equal(b.getState().puck.y,C.puckRadius);assert.equal(b.getState().fastestShot,712.5*.9);
 const old2=a.exportSave();old2.version=1;const m=old2.state.mallets[0];Object.assign(old2.state.puck,{x:m.x,y:m.y-29,vx:0,vy:0});assert.ok(b.importSave(old2));assert.ok(Math.hypot(b.getState().puck.x-m.x,b.getState().puck.y-m.y)>=C.puckRadius+C.malletRadius);
 const c=make();assert.ok(c.importSave(b.exportSave()));assert.deepEqual(c.getState().puck,b.getState().puck);
});
test('skater appearance is cosmetic only and persisted across restart/save; legacy defaults mallets',()=>{
 const a=ready('duo',54),b=ready('duo',54);b.setAppearance('skaters');
 for(let i=0;i<300;i++){const x=Math.sin(i/36),y=Math.cos(i/39);for(const e of [a,b]){e.setVector(0,x,y);e.setVector(1,-x,-y);e.tick(1/60);}}
 const {appearance:aa,...as}=a.getState(),{appearance:ba,...bs}=b.getState();assert.equal(aa,'mallets');assert.equal(ba,'skaters');assert.deepEqual(as,bs);
 const c=make();assert.ok(c.importSave(b.exportSave()));assert.equal(c.getState().appearance,'skaters');c.restart();assert.equal(c.getState().appearance,'skaters');
 const old=a.exportSave();old.version=1;delete old.state.appearance;assert.ok(c.importSave(old));assert.equal(c.getState().appearance,'mallets');
});
test('fresh easy CPU, exact ten-percent speed reductions and active classic save preference',()=>{
 const a=make({seed:17});assert.equal(a.getState().difficulty,'rookie');assert.equal(HOCKEY_DIFFICULTIES[0].name,'EASY');
 assert.equal(HOCKEY_DIFFICULTIES[0].speed,C.maxMalletSpeed*.9*.9);assert.equal(HOCKEY_DIFFICULTIES[1].speed,315*.9);assert.equal(HOCKEY_DIFFICULTIES[2].speed,416.25*.9);
 assert.equal(HOCKEY_DIFFICULTIES[0].serve,165*.9);assert.equal(HOCKEY_DIFFICULTIES[1].serve,195*.9);
 a.start('solo','classic');frame(a,64);const d=a.exportSave();d.version=2;d.state.puck.vx=400;d.state.puck.vy=-200;d.state.fastestShot=710;
 const b=make();assert(b.importSave(d));assert.equal(b.getState().difficulty,'classic');assert.equal(b.getState().puck.vx,360);assert.equal(b.getState().puck.vy,-180);assert.equal(b.getState().fastestShot,639);
});
test('skater side-facing landscape and forward/back portrait pose, animated idle and collision swing',()=>{
 const a=ready(),s=a.getState(),m=s.mallets[0];
 assert.deepEqual(hockeySkaterPose(m,0,s,false).direction,{x:1,y:0});assert.deepEqual(hockeySkaterPose(m,1,s,false).direction,{x:-1,y:0});
 assert.deepEqual(hockeySkaterPose(m,0,s,true).direction,{x:0,y:-1});assert.deepEqual(hockeySkaterPose(m,1,s,true).direction,{x:0,y:1});
 assert.notEqual(hockeySkaterPose(m,0,s,false).lean,hockeySkaterPose(m,0,{...s,time:s.time+.25},false).lean);
 Object.assign(s.puck,{x:m.x+45,y:m.y,vx:-500,vy:0});frame(a,2);const hit=a.getStickSwings()[0];assert(hit&&hit.x>.8);assert(hockeySkaterPose(m,0,s,false,hit).swing);frame(a,20);assert.equal(a.getStickSwings()[0],null);
});
test('corner pin unseats puck from actual mallet overlap and does not repeatedly count fake rail banks',()=>{
 const e=ready('solo',17),s=e.getState();s.difficulty='classic';s.serve=0;Object.assign(s.puck,{x:624,y:344,vx:0,vy:0});Object.assign(s.mallets[1],{x:616,y:336,vx:0,vy:0});s.lastHit=1;
 let cleared=false;for(let i=0;i<240;i++){frame(e);const p=e.getState().puck,m=e.getState().mallets[1];if(p.x<580||p.y<300)cleared=true;assert(Number.isFinite(p.x)&&Number.isFinite(p.y));}
 assert(cleared);assert(e.getState().bankShots[1]<12);
});

test('original legal Classic seed-17 100-second pilot no longer stalls lower-right nor inflates bank tally',()=>{
 const h=make({seed:17});h.start('solo','classic');
 for(let i=0;i<6000&&h.getState().mode==='playing';i++){const s=h.getState(),p=s.puck;const target=p.x<300?{x:p.x+Math.min(50,Math.max(-20,p.vx*.09)),y:p.y}:{x:110,y:180+(p.y-180)*.64};h.setTarget(0,target.x,target.y);h.tick(1/60);}
 const s=h.getState();assert(s.bankShots[1]<200);assert(s.bestRally>10);assert(s.mode==='won'||Math.hypot(s.puck.vx,s.puck.vy)>30);
});

test('controller vector alone moves ten percent slower; each mallet can half-overlap center line without intersecting other mallet',()=>{
 const key=ready(),pad=ready(),touch=ready();
 const x=key.getState().mallets[0].x;key.setVector(0,1,0);pad.setVector(0,1,0,true);touch.setTarget(0,C.width/2,180);frame(key);frame(pad);frame(touch);
 assert(Math.abs((pad.getState().mallets[0].x-x)/(key.getState().mallets[0].x-x)-.9)<1e-8);
 assert(touch.getState().mallets[0].x>key.getState().mallets[0].x);
 const e=ready();e.setTarget(0,320,70);e.setTarget(1,320,290);frame(e,180);
 let [a,b]=e.getState().mallets;assert.equal(a.x,320);assert.equal(b.x,320);
 const saved=e.exportSave();const restored=make();assert(restored.importSave(saved));assert.equal(restored.getState().mallets[0].x,320);
 e.setTarget(0,320,180);e.setTarget(1,320,180);frame(e,100);[a,b]=e.getState().mallets;
 assert(a.x<=320&&b.x>=320&&Math.hypot(a.x-b.x,a.y-b.y)>=2*C.malletRadius-.001);
});
test('Easy CPU moves at ninety percent of controller speed and overcommits away from center defense',()=>{
 const easy=ready('solo',71),classic=ready('solo',71);easy.start('solo','rookie');classic.start('solo','classic');frame(easy,64);frame(classic,64);
 for(const e of [easy,classic]){const s=e.getState();s.serve=0;Object.assign(s.puck,{x:180,y:52,vx:0,vy:0});frame(e,65);}
 const em=easy.getState().mallets[1],cm=classic.getState().mallets[1];
 assert(em.x<cm.x-80);assert(em.y<cm.y-55);
 for(const e of [easy,classic]){const s=e.getState();Object.assign(s.puck,{x:280,y:207,vx:620,vy:0});frame(e,60);}
 assert(easy.getState().scores[0]>=classic.getState().scores[0]);assert(easy.getState().scores[0]===1);
});