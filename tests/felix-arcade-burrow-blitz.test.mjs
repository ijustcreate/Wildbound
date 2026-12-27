import test from 'node:test';import assert from 'node:assert/strict';
import {createBurrowBlitzGame as make,BurrowGrid,BURROW_RULES as R} from '../src/felix-arcade-burrow-blitz.mjs';
const steps=(g,num,input={})=>{for(let i=0;i<num;i++)g.update(1/60,input);};
const start=()=>{const g=make({seed:12345});g.start();steps(g,50);return g;};
const card=[{x:0,y:1},{x:-1,y:0},{x:0,y:-1},{x:1,y:0}];
function route(s){
 const p=s.player,foes=s.enemies;if(!foes.length)return {};
 const dd=e=>Math.hypot(p.x-e.x,p.y-e.y),distances=foes.filter(e=>!e.phase&&e.entering<=.15).sort((a,b)=>dd(a)-dd(b));
 const threat=distances.find(e=>e.uid!==s.latched&&dd(e)<20),shock=false;
 if((s.latched!=null||s.beam?.latch)&&(!threat||dd(threat)>=15))return {action:true};if(p.mine&&!threat)return {...card[p.mine.dir],secondary:p.mine.dir===2};
 const gx=Math.floor(p.x/16),gy=Math.floor(p.y/16);
 function shot(e){const dx=e.x-p.x,dy=e.y-p.y,d=Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?2:0,tx=Math.floor(e.x/16),ty=Math.floor(e.y/16);
  if(gx!==tx&&gy!==ty||dd(e)>50||Math.abs(dx*card[d].y-dy*card[d].x)>=8)return null;
  for(let i=0;i<=Math.max(Math.abs(tx-gx),Math.abs(ty-gy));i++)if(s.tiles[gy+Math.sign(ty-gy)*i]?.[gx+Math.sign(tx-gx)*i]!==0)return null;
  return d;
 }
 if(threat&&s.latched!=null&&dd(threat)<15)return {...card[shot(threat)??(p.dir||0)]};
 const ready=distances.find(e=>shot(e)!=null);if(ready)return {...card[shot(ready)],action:true};if(p.falling)return {};
 const a=distances[0]||foes[0];const dx=a.x-p.x,dy=a.y-p.y;
 const d=Math.abs(dx)>Math.abs(dy)?dx<0?1:3:dy<0?2:0;
 const tx=Math.floor(a.x/16),ty=Math.floor(a.y/16),sx=p.remaining>0?p.tx:p.gx,sy=p.remaining>0?p.ty:p.gy;
 // If the miner has a threat behind a corner, withdraw into a clear lane to
 // gain enough reaction distance for a shot instead of blindly entering it.
 if(threat&&dd(threat)<14&&!shock&&p.remaining<2){const escapes=card.map((u,k)=>({k,x:sx+u.x,y:sy+u.y})).filter(q=>s.tiles[q.y]?.[q.x]!==undefined&&s.tiles[q.y][q.x]!==2).sort((q,r)=>Math.hypot(r.x*16+8-threat.x,r.y*16+8-threat.y)-Math.hypot(q.x*16+8-threat.x,q.y*16+8-threat.y));if(escapes.length)return {...card[escapes[0].k],secondary:escapes[0].k===2};}
 const q=[{x:sx,y:sy,d:null}],seen=new Set([sx+','+sy]);
 for(let i=0;i<q.length;i++){const n=q[i];if(n.x===tx&&n.y===ty&&n.d!=null)return {...card[n.d],secondary:n.d===2};
  for(const j of [d,(d+1)%4,(d+3)%4,(d+2)%4]){let x=n.x+card[j].x,y=n.y+card[j].y,key=x+','+y;if(s.tiles[y]?.[x]===undefined||s.tiles[y][x]===2||seen.has(key))continue;seen.add(key);q.push({x,y,d:n.d??j});}
 }
 return {...card[d],secondary:d===2};
}
test('MIT grid adaptation preserves version, tunnel carving and rock support',()=>{
 const g=new BurrowGrid(),v=g.getStateHash();assert.ok(g.isEmpty(0,0));assert.ok(g.isDirt(3,5));assert.ok(g.dig(3,5));assert.ok(g.isEmpty(3,5));assert.equal(g.getStateHash(),v+1);assert.equal(g.dig(3,5),false);g.clearHorizontalTunnel(4,6,3);assert.ok(g.isEmpty(5,3));g.placeRock(4,4);assert.ok(g.isRock(4,4));assert.ok(g.hasDirtBelow(4,4));g.removeRock(4,4);assert.ok(g.isEmpty(4,4));
});
test('movement is four-way, carves tiles and awards score',()=>{
 const g=start(),a=g.inspect();steps(g,140,{x:0,y:1});const b=g.inspect();
 assert.ok(b.player.y>a.player.y+20);assert.equal(a.player.x,b.player.x);assert.ok(b.state.digs>a.state.digs&&b.state.score>a.state.score);
});
test('pause/resume/restart + score persistence',()=>{
 const g=start();steps(g,36,{x:-1});const a=g.getState();assert.ok(g.setPaused(true));steps(g,90,{y:1});assert.equal(g.getState().time,a.time);assert.ok(g.setPaused(false));steps(g,1,{x:1});assert.ok(g.getState().time>a.time);g.restart();assert.equal(g.getState().score,0);assert.ok(g.getState().highScore>=a.score);
});
test('explicit X builds a connected ladder; downward mining does not build outside the six starter segments',()=>{const g=start();steps(g,73,{y:1});steps(g,3,{});assert.equal(g.getState().ladders,6);const before=g.inspect().player.y;steps(g,15,{y:-1});assert.equal(g.inspect().player.y,before,'no jump');steps(g,40,{y:-1,secondary:true});assert(g.getState().ladders>=7);assert(g.inspect().player.y<before);});
test('deterministic full loss with idle explorer and enemy tunnel phasing',()=>{
 const g=start();let phase=false;for(let i=0;i<60*180&&g.getState().mode==='playing';i++){g.update(1/60,{});if(i%30===0)phase||=g.inspect().enemies.some(e=>e.phase);}
 assert.ok(phase);assert.equal(g.getState().mode,'lost');assert.equal(g.getState().lives,0);
});
test('deterministic actual game win across all five original wave rules with gameplay input only',()=>{
 const g=start();let started=false,pressure=false;let frame=0;
 for(;frame<60*320&&g.getState().mode==='playing';frame++){const s=g.inspect();for(const e of s.enemies){if(e.id!=='ghost'){assert.equal(e.phase,false);assert.equal(s.tiles[e.gy][e.gx],0);assert.equal(s.tiles[e.ty][e.tx],0);}}g.update(1/60,route(s));started ||= s.state.kills>0;pressure ||=s.enemies.some(e=>e.pressure>0);}
 console.log('Victory playthrough:',JSON.stringify(g.getState()),'frames',frame);
 assert.ok(started&&pressure);assert.equal(g.getState().mode,'won');assert.equal(g.getState().wave,R.waves);assert.ok(g.getState().kills>=25);assert.ok(g.getState().lives>=1);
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
test('ore is exposed, collected exactly once, and persisted across local resume',()=>{
 const g=start();let a=g.inspect();assert.ok(a.ore.some(o=>o.x===9&&o.y===1));
 steps(g,73,{y:1});steps(g,3,{});steps(g,73,{x:-1});a=g.inspect();assert.equal(a.state.oreCount,1);assert.ok(a.ore.find(o=>o.x===9&&o.y===1).claimed);
 const saved=JSON.parse(JSON.stringify(g.exportSave())),h=make({highScore:20000});assert.equal(h.importSave(saved),true);
 assert.deepEqual(h.inspect().tiles,a.tiles);assert.deepEqual(h.inspect().ore,a.ore);assert.equal(h.getState().oreCount,a.state.oreCount);assert.equal(h.getState().highScore,20000);
 steps(h,25,{x:1});steps(h,25,{x:-1});assert.equal(h.getState().oreCount,1);
 const bad=JSON.parse(JSON.stringify(saved));bad.tiles[0][0]=17;assert.equal(h.importSave(bad),false);
});


test('only a ghost may leave a genuinely isolated pocket after seven seconds',()=>{
 const g=start();let phased=false,spiderSurfaces=new Set();
 for(let i=0;i<60*30;i++){g.update(1/60,{});const st=g.inspect();for(const e of st.enemies){
  if(e.id==='spider')spiderSurfaces.add(e.wall);
  if(e.phase){assert.equal(e.id,'ghost');assert.ok(e.stuckTime>=R.ghostStuckSeconds);phased=true;}
  if(e.id!=='ghost'){assert.equal(st.tiles[e.gy][e.gx],0);assert.equal(st.tiles[e.ty][e.tx],0);}
 }if(st.state.mode!=='playing')break;}
 assert.ok(phased);assert.ok(spiderSurfaces.has(0)&&spiderSurfaces.has(2),'spider follows both floor and ceiling');
});
test('a connected ghost walks in its tunnel and never phases arbitrarily',()=>{
 const g=start(),save=g.exportSave();const e=save.foes.find(e=>e.id==='ghost');Object.assign(e,{gx:11,gy:5,tx:11,ty:5,x:184,y:88,remaining:0,stuckTime:0,entering:0,phase:false});save.state.inv=30;assert.ok(g.importSave(save));
 for(let i=0;i<60*9;i++){g.update(1/60,{});assert.equal(g.inspect().enemies.find(e=>e.id==='ghost').phase,false);}
});
test('rock drops only after excavation and crushes a tangible tunnel foe',()=>{
 const g=start(),save=g.exportSave(),r=save.rocks[0];const gx=r.x-1,gy=r.y+1;
 Object.assign(save.player,{gx,gy,tx:gx,ty:gy,x:gx*16+8,y:gy*16+8,remaining:0,dir:3,moveDir:3,entering:0});save.tiles[gy][gx]=0;save.tiles[gy][r.x]=1;save.tiles[gy][r.x+1]=0;save.tiles[gy+1][r.x]=0;
 const e=save.foes.find(e=>e.id==='slime');Object.assign(e,{gx:r.x,gy:gy+1,tx:r.x,ty:gy+1,x:r.x*16+8,y:(gy+1)*16+8,remaining:0,phase:false,stun:3,entering:0});save.state.inv=4;assert.ok(g.importSave(save));
 steps(g,5,{x:1});assert.equal(g.inspect().tiles[gy][r.x],1);assert.equal(g.inspect().rocks[0].mode,'fixed');steps(g,69,{x:1});steps(g,90,{});assert.ok(g.getState().rockKills>=1);assert.ok(g.getState().kills>=1);
});
test('legacy v1 non-ghost in dirt is restored to a valid open tunnel, without changing its identity',()=>{
 const g=start(),save=g.exportSave();const e=save.foes.find(e=>e.id==='slime');Object.assign(e,{gx:0,gy:4,tx:1,ty:4,x:8,y:72,remaining:16,phase:true,dir:3});assert.ok(g.importSave(save));const st=g.inspect(),q=st.enemies.find(q=>q.uid===e.uid&&q.id==='slime');assert.equal(q.phase,false);assert.equal(st.tiles[q.gy][q.gx],0);assert.equal(q.id,'slime');
});


test('an actual mid-stride pump can stop a foe in connected air without corrupting movement or facing',()=>{
 const g=start(),save=g.exportSave();save.tiles[1][12]=0;save.tiles[1][13]=0;save.tiles[2][11]=1;save.ladders=save.ladders.filter(k=>k!=='11,2');Object.assign(save.player,{gx:11,gy:1,tx:11,ty:1,x:184,y:24,remaining:0,dir:3,moveDir:3,entering:0});const e=save.foes.find(e=>e.id==='slime');Object.assign(e,{gx:13,gy:1,tx:13,ty:1,x:216,y:24,remaining:0,phase:false,stun:2,entering:0});assert.ok(g.importSave(save));
 steps(g,4,{x:1});const a=g.inspect();assert.ok(a.player.remaining>0);steps(g,16,{x:1,action:true});const b=g.inspect();assert.equal(b.player.dir,3);assert.equal(b.player.remaining,a.player.remaining);assert.ok(b.enemies.find(q=>q.id==='slime').pressure>0);steps(g,8,{x:-1});const c=g.inspect();assert.ok(c.player.x<b.player.x);assert.equal(c.player.dir,1);
});

test('mining requires exactly three taps across one full second held, release cancels and no other ladder is built',()=>{
 const g=start(),a=g.inspect(),x=a.player.gx,y=a.player.gy+1;steps(g,10,{y:1});steps(g,1,{});assert.equal(g.inspect().player.mine,null);assert.equal(g.inspect().tiles[y][x],1);assert.equal(g.getState().miningTaps,0);
 steps(g,20,{y:1});let t=g.inspect();assert(t.player.mine&&t.player.mine.t>0);assert.equal(t.player.x,a.player.x);assert.equal(t.player.y,a.player.y);assert.equal(t.tiles[y][x],1);assert.equal(t.state.ladders,6);assert.equal(t.state.miningTaps,1);
 steps(g,20,{y:1});assert.equal(g.getState().miningTaps,2);assert.equal(g.inspect().tiles[y][x],1);
 steps(g,19,{y:1});assert.equal(g.inspect().tiles[y][x],1);steps(g,1,{y:1});t=g.inspect();assert.equal(t.state.miningTaps,3);assert.equal(t.tiles[y][x],0);assert.equal(t.state.ladders,6);steps(g,2,{y:1});assert(g.inspect().player.y>a.player.y);
});
test('authored shaft starts with six ladders; the route down and up works without constructing any',()=>{
 const g=start();assert.deepEqual(g.inspect().ladders,Array.from({length:6},(_,i)=>'11,'+i));steps(g,1,{x:1});steps(g,16);assert.equal(g.inspect().player.gx,11);steps(g,55,{y:1});steps(g,5);assert.equal(g.inspect().player.gy,5);assert.equal(g.getState().digs,0);steps(g,55,{y:-1});steps(g,5);assert.equal(g.inspect().player.gy,0);assert.equal(g.getState().ladders,6);const save=g.exportSave();save.ladders=save.ladders.filter(k=>k!=='11,3');assert(g.importSave(save));assert(!g.inspect().ladders.includes('11,3'),'broken ladder not resurrected on restore');
});
test('one freestanding ladder on flat ground supports climbing atop, stable standing and sideways dismount',()=>{
 const g=start(),s=g.exportSave();for(let x=7;x<=10;x++){s.tiles[4][x]=0;s.tiles[5][x]=0;s.tiles[6][x]=1;}s.ladders=[];Object.assign(s.player,{gx:8,gy:5,tx:8,ty:5,x:136,y:88,remaining:0,entering:0});for(const e of s.foes)e.stun=999;s.state.inv=999;s.state.roundDelay=0;assert(g.importSave(s));
 steps(g,1,{secondary:true});steps(g,12,{y:-1});steps(g,5);assert.equal(g.inspect().player.gy,4);assert.deepEqual(g.inspect().ladders,['8,5']);steps(g,60);assert.equal(g.inspect().player.gy,4);assert(!g.inspect().player.falling);steps(g,30,{x:1});steps(g,10);assert(g.inspect().player.gx>8);assert.equal(g.inspect().player.gy,5);assert.equal(g.getState().ladders,1);
});
test('rock crushes ladder segments, hurts player (normal life rules), and lost support makes invulnerable player fall',()=>{
 for(const immune of [0,5]){
  const g=start(),s=g.exportSave(),r=s.rocks[0],gy=r.y+1;for(let y=gy;y<=gy+3;y++)s.tiles[y][r.x]=0;s.tiles[gy+4][r.x]=1;
  s.ladders=[r.x+','+gy,r.x+','+(gy+1)];Object.assign(s.player,{gx:r.x,tx:r.x,gy,ty:gy,x:r.x*16+8,y:gy*16+8,remaining:0,entering:0});s.state.inv=immune;s.state.roundDelay=0;for(const e of s.foes)e.stun=10;
  assert(g.importSave(s));steps(g,120,{});const q=g.inspect();assert(!q.ladders.includes(r.x+','+gy));assert(!q.ladders.includes(r.x+','+(gy+1)));assert(['fall','gone'].includes(q.rocks[0].mode));if(immune)assert(q.player.y>s.player.y&&q.state.lives===3);else assert.equal(q.state.lives,2);
 }
});
test('sticky white spider web slows movement, alive owner reacts; slick slime slides, silk rappel stays in actual air; trails save and expire',()=>{
 const g=start(),base=g.exportSave(),sp=base.foes.find(e=>e.id==='spider');Object.assign(base.player,{gx:4,gy:0,tx:4,ty:0,x:72,y:8,remaining:0,entering:0});base.state.inv=20;
 const web=structuredClone(base);web.trails=[{x:4,y:0,kind:'web',owner:sp.uid,t:5.5}];assert(g.importSave(web));steps(g,9,{x:1});let a=g.inspect();assert(a.player.webbed);assert(a.enemies.find(e=>e.uid===sp.uid).webHunt>0);
 const h=make();assert(h.importSave(g.exportSave()));assert.deepEqual(h.inspect().trails,a.trails);const slow=a.player.x;
 assert(g.importSave(base));steps(g,9,{x:1});assert(g.inspect().player.x>slow);
 const slick=structuredClone(base);slick.trails=[{x:4,y:0,kind:'slime',owner:0,t:5.5}];assert(g.importSave(slick));steps(g,10,{x:1});steps(g,12,{});assert(g.inspect().player.x>base.player.x+16);
 const rap=structuredClone(base);rap.tiles[4][11]=rap.tiles[5][11]=0;Object.assign(rap.player,{gx:11,gy:5,tx:11,ty:5,x:184,y:88,remaining:0});Object.assign(rap.foes.find(e=>e.id==='spider'),{gx:11,gy:4,tx:11,ty:4,x:184,y:72,remaining:0,wall:2,wallVisual:Math.PI,entering:0,phase:false,stun:0,rappelCd:0});for(const e of rap.foes)if(e.id!=='spider')e.stun=20;
 assert(g.importSave(rap));steps(g,1);a=g.inspect();assert(a.enemies.find(e=>e.id==='spider').rappel>0);steps(g,10);a=g.inspect();assert(a.enemies.find(e=>e.id==='spider').y>72);assert(a.enemies.every(e=>e.id==='ghost'||a.tiles[e.gy][e.gx]===0));steps(g,420);assert(g.inspect().trails.every(t=>t.t>0&&t.t<=5.5));
});
test('one distinct buried treasure per actual wave is reachable with normal mining and explicit ladders; no duplicate claim',()=>{
 const g=start(),snapshots=new Map([[1,g.exportSave()]]);
 for(let i=0;i<60*240&&g.getState().mode==='playing';i++){g.update(1/60,route(g.inspect()));const wave=g.getState().wave;if(!snapshots.has(wave))snapshots.set(wave,g.exportSave());}
 assert.equal(snapshots.size,5);const ids=new Set();
 for(const [wave,s] of snapshots){const h=make({seed:12345});for(const e of s.foes)e.stun=999;s.state.inv=999;assert(h.importSave(s));steps(h,60);const t=h.inspect().treasure;ids.add(t.id);assert.equal(t.id,'treasure-'+wave);assert(!t.claimed);
  // Traverse surface; a shaft must be climbed with genuine built ladder cells.
  for(let i=0;i<1800&&!h.inspect().treasure.claimed;i++){
   const p=h.inspect().player;let input={};if(p.mine)input=card[p.mine.dir];else if(p.falling)input={};else if(p.gx!==t.x&&p.gy>0)input={y:-1,secondary:true};else if(p.gx!==t.x)input={x:Math.sign(t.x-p.gx)};else if(p.gy<t.y)input={y:1};else if(p.gy>t.y)input={y:-1,secondary:true};h.update(1/60,input);
  }
  assert(h.inspect().treasure.claimed,'treasure '+wave+' reachable');const old=h.getState().treasures,save=h.exportSave();assert(h.importSave(save));steps(h,60);assert.equal(h.getState().treasures,old);
 }
 assert.equal(ids.size,5);
});

test('walkable surface crosses adjacent open shafts, Down enters explicitly, existing ladder exits',()=>{
 const g=start(),s=g.exportSave();s.state.roundDelay=0;s.state.inv=999;for(const e of s.foes)e.stun=999;
 for(let j=9;j<=10;j++){s.tiles[1][j]=0;s.tiles[2][j]=0;}
 s.ladders=s.ladders.filter(k=>!/^9,|^10,/.test(k));
 const pos=(x,y,dir=3)=>({gx:x,gy:y,tx:x,ty:y,x:x*16+8,y:y*16+8,remaining:0,dir,moveDir:dir,entering:0,mine:null,falling:false,fallSpeed:0});
 Object.assign(s.player,pos(8,0));assert(g.importSave(s));steps(g,45,{x:1});steps(g,10);assert(g.inspect().player.gx>=12);assert.equal(g.inspect().player.gy,0);
 const q=g.exportSave();Object.assign(q.player,pos(10,0));assert(g.importSave(q));steps(g,24,{y:1});steps(g,18);assert(g.inspect().player.gy>=1);assert.equal(g.inspect().player.gx,10);
 const r=g.exportSave();Object.assign(r.player,pos(11,2,2));assert(g.importSave(r));steps(g,36,{y:-1});steps(g,8);assert.equal(g.inspect().player.gy,0);
});
