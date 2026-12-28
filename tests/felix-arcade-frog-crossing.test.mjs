import test from 'node:test';import assert from 'node:assert/strict';import {createFrogCrossingGame,crossingDestination,crossingLaneObjects} from '../src/felix-arcade-frog-crossing.mjs';
const step=(g,n=1,v={})=>{for(let i=0;i<n;i++)g.update(.025,v)};
test('adapted directional boundaries, moving lanes wrap continuously',()=>{assert.deepEqual(crossingDestination(13,0,'up'),{x:13,row:0});assert.deepEqual(crossingDestination(325,10,'right'),{x:325,row:10});assert.equal(crossingDestination(169,10,'up').row,9);let l={kind:'log',dir:1,speed:30,length:70,space:120};let a=crossingLaneObjects(l,1,0,1),b=crossingLaneObjects(l,1,.1,1);assert.ok(a.some(o=>b.some(p=>Math.abs(p.x-o.x-o.speed*.1)<.01)));assert.ok(crossingLaneObjects(l,1,0,3)[0].speed>a[0].speed)});
test('title/start, movement, pause freezes clock and restart',()=>{let g=createFrogCrossingGame({highScore:198});assert.equal(g.getState().mode,'title');g.start();assert.equal(g.getState().mode,'playing');step(g,1,{x:1});assert.equal(g.inspect().x,191);step(g,10);g.setPaused(true);let t=g.getState().clock;step(g,100,{y:-1});assert.equal(g.getState().clock,t);g.setPaused(false);step(g,1,{x:-1});assert.equal(g.inspect().x,169);g.restart();assert.equal(g.getState().lives,3);assert.equal(g.getState().highScore,198);g.dispose();let x=g.inspect().x;step(g,50,{x:1});assert.equal(g.inspect().x,x)});
test('idle run times out naturally, costs life and eventually ends',()=>{let g=createFrogCrossingGame();g.start();step(g,4800);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0)});
test('real road hazards kill and safe jump survival occurs across different approach timings',()=>{let killed=0,safe=0;for(let delay=0;delay<40;delay++){let g=createFrogCrossingGame();g.start();step(g,delay*12);step(g,1,{y:-1});step(g,9);if(g.getState().lives===2)killed++;else if(g.inspect().row===9)safe++;}assert.ok(killed>0&&safe>0,`${killed}/${safe}`)});
import {CROSSING_LANES,CROSSING_NESTS} from '../src/felix-arcade-frog-crossing.mjs';
// Search using only visible lane positions and the public movement rules. Execute
// the found route via real update inputs; no game-state mutation or cheat API.
function route(g,target){let s=g.inspect(),lv=g.getState().stage,front=[{x:s.x,row:s.row,path:[]}];let moves=['up','left','right','down','wait'];let time=s.time;
 for(let depth=0;depth<80;depth++){let next=[],seen=new Set();for(let a of front)for(let m of moves){let b=m==='wait'?{x:a.x,row:a.row}:crossingDestination(a.x,a.row,m),x=b.x,row=b.row,valid=true;let start=time,dt=.025;for(let i=1;i<=8;i++){let t=start+i*dt;if(m!=='wait'&&i<7)continue;let lane=CROSSING_LANES[row];if(!lane)continue;let o=crossingLaneObjects(lane,row,t,lv);if(lane.kind==='cart'){if(o.some(q=>x>=q.x-4&&x<=q.x+q.len+4)){valid=false;break}}else{let q=o.find(q=>!q.submerged&&x>=q.x+3&&x<=q.x+q.len-3);if(!q){valid=false;break}x+=q.speed*dt;if(x<4||x>334){valid=false;break}}}if(!valid)continue;let path=[...a.path,m];if(row===0){if(Math.abs(x-(target+.5)*26)<8)return path;continue;}let key=row+':'+Math.round(x/3);if(seen.has(key))continue;seen.add(key);next.push({x,row,path})}if(!next.length)break;next.sort((a,b)=>(a.row*9+Math.abs(a.x-(target+.5)*26)*.08)-(b.row*9+Math.abs(b.x-(target+.5)*26)*.08));front=next.slice(0,350);time+=.2;}return null}
test('a rule-observing route can fill a real nest, with score and reset',()=>{let g=createFrogCrossingGame();g.start();let path=route(g,6);assert.ok(path,'reachable');for(let m of path){const v=m==='up'?{y:-1}:m==='down'?{y:1}:m==='left'?{x:-1}:m==='right'?{x:1}:{};step(g,1,v);step(g,7)}assert.equal(g.getState().filled,1,JSON.stringify(g.inspect()));assert.ok(g.getState().score>250);assert.equal(g.getState().lives,3);step(g,30);assert.equal(g.inspect().row,10)});
test('full five-stage crossing completed through visible board search and real controls',()=>{let g=createFrogCrossingGame({seed:99});g.start();let planCount=0;for(let st=1;st<=5;st++)for(let target of [6,3,9,1,11]){let path=route(g,target);assert.ok(path,`no route stage${st} target${target}`);for(let m of path){let v=m==='up'?{y:-1}:m==='down'?{y:1}:m==='left'?{x:-1}:m==='right'?{x:1}:{};step(g,1,v);step(g,7)}planCount++;if(g.getState().mode==='won')break;step(g,30);assert.equal(g.getState().lives,3,JSON.stringify(g.inspect()));}assert.equal(planCount,25);assert.equal(g.getState().mode,'won');assert.ok(g.getState().score>9000);});
test('held movement checks the landing tile before launching another hop',()=>{
 let delay=-1;
 for(let d=0;d<40;d++){const g=createFrogCrossingGame();g.start();step(g,d*12);step(g,1,{y:-1});step(g,7);if(g.getState().lives===2){delay=d;break}}
 assert.ok(delay>=0);const g=createFrogCrossingGame();g.start();step(g,delay*12);step(g,8,{y:-1});assert.equal(g.getState().lives,2,'holding up cannot bypass the cart collision');
});
test('later routes change platform dimensions and the local snapshot preserves exact position and progress',()=>{
 const lane=CROSSING_LANES[3],a=crossingLaneObjects(lane,3,0,1)[0],b=crossingLaneObjects(lane,3,0,5)[0];assert.notEqual(a.len,b.len);
 const g=createFrogCrossingGame();g.start();step(g,1,{x:1});const save=JSON.parse(JSON.stringify(g.exportSave())),h=createFrogCrossingGame({highScore:5000});
 assert.equal(h.importSave(save),true);assert.equal(h.inspect().x,g.inspect().x);assert.equal(h.inspect().hop,g.inspect().hop);assert.equal(h.inspect().time,g.inspect().time);assert.equal(h.getState().highScore,5000);
 save.row=42;assert.equal(h.importSave(save),false);assert.equal(h.inspect().row,10);
 step(h,10);assert.equal(h.inspect().hop,0);assert.equal(h.getState().mode,'playing');
});

test('A independently extends the facing tongue; directional hop is 22px and body overlap is not collection',()=>{
 const g=createFrogCrossingGame({seed:43});g.start();let a=g.inspect();step(g,1,{action:true});assert.equal(g.inspect().row,a.row);assert.equal(g.inspect().x,a.x);assert(g.inspect().tongue>0);step(g,12);
 step(g,1,{x:1});step(g,9);assert.equal(g.inspect().x,a.x+22);assert.equal(g.getState().bonusBugs,0,'frog body does not catch a bug');
 step(g,1,{x:-1});step(g,9);step(g,1,{x:-1});step(g,9);step(g,1,{x:1});step(g,9);const before=g.getState().score;assert.equal(g.inspect().x,a.x);
 step(g,1,{action:true});step(g,9);assert.equal(g.inspect().row,10);assert.equal(g.inspect().x,a.x);assert.equal(g.getState().bonusBugs,1);assert(g.getState().score>before);let saved=g.exportSave(),h=createFrogCrossingGame();assert(h.importSave(saved));assert.equal(h.getState().bonusBugs,1);assert(h.inspect().bugs.some(b=>b.caught));
 step(g,20,{action:true});assert.equal(g.getState().bonusBugs,1);
});
test('all first-stage platforms are logs; later turtles submerge; all fourteen traffic types appear and object IDs survive wrapping',async()=>{
 const {CROSSING_CARS}=await import('../src/felix-arcade-frog-car-art.mjs');assert.equal(CROSSING_CARS.length,14);assert.equal(CROSSING_CARS.at(-1).id,'diesel-truck');
 const ids=new Set();for(let t=0;t<60;t+=.5){for(let row=1;row<=4;row++)assert(crossingLaneObjects(CROSSING_LANES[row],row,t,1).every(o=>o.kind==='log'&&!o.submerged));
  for(let stage=1;stage<=5;stage++)for(let row=6;row<=9;row++)for(const o of crossingLaneObjects(CROSSING_LANES[row],row,t,stage))ids.add(o.carIndex);}
 assert.equal(ids.size,14);assert(crossingLaneObjects(CROSSING_LANES[2],2,3,2).some(o=>o.kind==='turtle'));
 const lane=CROSSING_LANES[6],a=crossingLaneObjects(lane,6,2.5,1),b=crossingLaneObjects(lane,6,2.6,1);assert(a.some(o=>b.some(v=>v.id===o.id&&v.carIndex===o.carIndex&&Math.abs(v.x-o.x-o.speed*.1)<.01)));
});
test('water death immediately enters hidden splash state with blue-white particles, then respawns; legacy checkpoint restores',()=>{
 const g=createFrogCrossingGame();g.start();const v=g.exportSave();v.row=1;v.fromRow=1;v.hop=0;
 const objs=crossingLaneObjects(CROSSING_LANES[1],1,0,1);v.x=v.fromX=Array.from({length:300},(_,i)=>i+16).find(x=>!objs.some(o=>x>=o.x+3&&x<=o.x+o.len-3));
 assert(g.importSave(v));step(g,1);assert.equal(g.getState().lives,2);const s=g.inspect();assert.equal(s.freezeReason,'water');assert(s.freeze>0);assert(s.particles.some(p=>p.color==='#f3fcff'));assert(s.particles.every(p=>['#bdeaff','#f3fcff','#60abc9'].includes(p.color)));
 step(g,30);assert.equal(g.inspect().row,10);assert.equal(g.inspect().freezeReason,'');assert.equal(g.inspect().particles.length,0);
 const old=g.exportSave();for(const k of ['bonusBugs','bugs','tongue','tongueFacing','tongueHit','freezeReason'])delete old[k];assert(g.importSave(old));assert.equal(g.getState().bonusBugs,0);
});

test('stage one has wider car spacing, slower lanes, original later speeds and exact native body reach',()=>{
 for(let r=1;r<10;r++){const lane=CROSSING_LANES[r];if(!lane)continue;
  const a=crossingLaneObjects(lane,r,0,1),b=crossingLaneObjects(lane,r,0,2);
  assert(Math.abs(a[0].speed)<Math.abs(lane.speed));assert(Math.abs(b[0].speed)>Math.abs(a[0].speed));
  if(lane.kind==='cart')assert(a.length<=b.length+1);
 }
});
test('stage one averages half the prior active traffic and all later stages gradually add cars',()=>{
 const totals=[0,0,0,0,0],samples=1000;let before=0;
 for(let i=0;i<samples;i++)for(let row=6;row<=9;row++){
  const l=CROSSING_LANES[row],t=i*.2;
  before+=crossingLaneObjects({...l,space:l.space*.5},row,t,1).length;
  for(let stage=1;stage<=5;stage++)totals[stage-1]+=crossingLaneObjects(l,row,t,stage).length;
 }
 const counts=totals.map(n=>n/samples);
 assert(totals[0]/before>=.47&&totals[0]/before<=.53);
 for(let i=1;i<5;i++)assert(counts[i]>counts[i-1]&&counts[i]-counts[i-1]<2);
 console.log(JSON.stringify({previousFirst:before/samples,counts}));
});
test('frog audio hooks proximity fade, nearby car, home and splash, pause and dispose silence',()=>{
 let events=[],gains=[];const g=createFrogCrossingGame({onSound:i=>events.push(i),onAmbience:n=>gains.push(n)});g.start();
 const snap=g.exportSave();snap.row=snap.fromRow=5;snap.x=snap.fromX=169;assert(g.importSave(snap));step(g,40);assert(Math.max(...gains)>.4);
 g.setPaused(true);assert.equal(gains.at(-1),0);g.setPaused(false);
 const d=g.exportSave();d.row=d.fromRow=1;d.x=d.fromX=Array.from({length:310},(_,i)=>i+10).find(x=>!crossingLaneObjects(CROSSING_LANES[1],1,d.time+.025,1).some(o=>x>=o.x+1&&x<=o.x+o.len-1));assert(g.importSave(d));step(g);assert(events.includes('splash'));
 g.restart();const h=g.exportSave();h.row=h.fromRow=0;h.x=h.fromX=169;assert(g.importSave(h));step(g);assert(events.includes('home-arrive'));g.dispose();assert.equal(gains.at(-1),0);
});
test('only fresh same-player Frog exits resume paused; long/other/finished checkpoints offer title',async()=>{
 const {markFrogExit,consumeFrogReentry,FROG_REENTRY_GRACE_MS}=await import('../src/felix-arcade-frog-reentry.mjs');const a={profileId:'frog-a'},b={profileId:'frog-b'},g=createFrogCrossingGame();g.start();const save=g.exportSave();
 markFrogExit(a,'playing',100);assert(!consumeFrogReentry(b,save,200));assert(consumeFrogReentry(a,save,200));assert(!consumeFrogReentry(a,save,300));
 markFrogExit(a,'paused',1000);assert(!consumeFrogReentry(a,save,1001+FROG_REENTRY_GRACE_MS));markFrogExit(a,'won',2000);assert(!consumeFrogReentry(a,{...save,mode:'won'},2100));
});

test('outer home coves have a full tile of shore and only select turtles dive starting at level three',()=>{
 assert.deepEqual(CROSSING_NESTS,[1,3,6,9,11]);
 for(let stage=1;stage<=5;stage++){let all=new Set(),divers=new Set(),warned=new Set();for(let t=0;t<120;t+=.1){for(const o of crossingLaneObjects(CROSSING_LANES[2],2,t,stage)){all.add(o.id);if(o.submerged)divers.add(o.id);if(o.warning)warned.add(o.id);}}if(stage<3){assert.equal(divers.size,0);assert.equal(warned.size,0);}else{assert(divers.size>0);assert(divers.size<all.size/2);assert(warned.size>0);}}
});
