import test from 'node:test';
import assert from 'node:assert/strict';
import {createIronwoodSiegeGame,ironwoodContacts,ironwoodPursuit,ironwoodMove,IRONWOOD_STAGES,IRONWOOD_ARENA_WIDTH} from '../src/felix-arcade-ironwood-siege.mjs';
const tick=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
test('MIT adaptation preserves actor proximity, lane weighting and pursuit offset',()=>{
 const a=[{id:1,x:0,y:0},{id:2,x:10,y:0},{id:3,x:0,y:16},{id:4,x:0,y:0,enabled:false}];
 assert.deepEqual(ironwoodContacts(a).get(1),[2]);
 const v=ironwoodPursuit({x:0,y:0},{x:40,y:10},-1,22);assert.ok(Math.abs(v.x-Math.SQRT1_2)<1e-12&&Math.abs(v.y-Math.SQRT1_2)<1e-12);
});
test('controller clamp, diagonal normalization and nonfinite guard',()=>{
 const v=ironwoodMove({x:1,y:1});assert.ok(Math.abs(Math.hypot(v.x,v.y)-1)<1e-8);
 assert.deepEqual(ironwoodMove({x:Infinity,y:1}),{x:0,y:0});
});
test('title, start, responsive movement, pause/resume, restart and disposal',()=>{
 const g=createIronwoodSiegeGame();assert.equal(g.getState().mode,'title');assert.ok(g.start());
 const p=g.snapshot().player;tick(g,12,{x:1,y:-1});assert.ok(g.snapshot().player.x>p.x);assert.ok(g.snapshot().player.y<p.y);
 g.setPaused(true);const before=g.snapshot();tick(g,60,{x:1,fire:true});assert.equal(g.snapshot().player.x,before.player.x);assert.equal(g.getState().time,before.state.time);
 g.setPaused(false);tick(g,12);assert.equal(g.getState().mode,'playing');g.restart();assert.equal(g.getState().score,0);g.dispose();assert.equal(g.update(.1),false);assert.equal(g.start(),false);
});
test('A held repeats light combo, action is alias; X neutral sweep and moving dodge are real actions',()=>{
 const g=createIronwoodSiegeGame();g.start();g.update(1/60,{fire:true,action:true});assert.equal(g.snapshot().player.attack.kind,'light');
 tick(g,200,{});g.update(1/60,{secondary:true});assert.equal(g.snapshot().player.attack.kind,'heavy');assert.ok(g.snapshot().player.stamina<75);
 g.restart();g.update(1/60,{secondary:true,x:1});assert.equal(g.snapshot().player.attack.kind,'dodge');assert.ok(g.snapshot().player.inv>0);const x=g.snapshot().player.x;tick(g,10,{x:1,secondary:true});assert.ok(g.snapshot().player.x>x+10);
});
function play(g,maxFrames=60*1500,stopAtMap=false){
 let frame=0,bossSeen=false,bossNames=new Set(),damaged=false,stageSeen=new Set(),gates=0,previousGate=false,prevHP=100,rageSeen=false,finalPhaseSeen=false,hitstopSeen=false;
 for(;frame<maxFrames&&['playing','map'].includes(g.getState().mode);frame++){
  if(g.getState().mode==='map'){if(stopAtMap)break;if(g.getState().mapTraveling)g.update(1/60,{});else assert(g.confirmMap());continue;}const {state,player:p,enemies,drops,hitStop}=g.snapshot();stageSeen.add(state.stage);bossSeen ||= state.bossMaxHp>0;if(state.bossMaxHp>0)bossNames.add(state.bossName);rageSeen ||= state.bossMaxHp>0&&state.bossHp>0&&state.bossHp<state.bossMaxHp*.46;finalPhaseSeen ||= state.bossPhase===3;damaged ||= p.hp<prevHP;prevHP=p.hp;hitstopSeen ||= hitStop>0;if(state.gateOpen&&!previousGate)gates++;previousGate=state.gateOpen;
  let x=0,y=0,fire=false,secondary=false;
  const cand=enemies.sort((a,b)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.5)-Math.hypot(b.x-p.x,(b.y-p.y)*1.5))[0],heal=drops.find(d=>d.kind==='heal');
  if(state.gateOpen){x=1;if(heal&&p.hp<90&&Math.abs(p.x-heal.x)<70)y=Math.sign(heal.y-p.y);}
  else if(heal&&p.hp<68&&Math.hypot(heal.x-p.x,heal.y-p.y)<100){x=Math.abs(heal.x-p.x)>8?Math.sign(heal.x-p.x):0;y=Math.abs(heal.y-p.y)>7?Math.sign(heal.y-p.y):0;}
  else if(cand){
   const dx=cand.x-p.x,dy=cand.y-p.y;x=Math.abs(dx)>24||Math.sign(dx)!==p.dir?Math.sign(dx):0;y=Math.abs(dy)>8?Math.sign(dy):0;
   if(Math.abs(dx)<42&&Math.abs(dy)<17){fire=true;if(Math.abs(dx)<18&&p.stamina>50&&frame%50===0){secondary=true;x=0;y=0;}}
   // React to boss attack lane with a real directional dodge instead of
   // relying on permanent armor; same input available to every cabinet player.
   if(cand.type==='golem'&&cand.phase==='windup'&&cand.timer<.16&&p.stamina>25&&!p.attack){x=0;y=p.y>160?-1:1;secondary=true;fire=false;}
  }
  g.update(1/60,{x,y,fire,secondary});
 }
 return {frame,bossSeen,bossNames,rageSeen,finalPhaseSeen,damaged,stageSeen,gates,hitstopSeen};
}
test('complete 25-stage campaign follows the actual route through all waves, boss rage and win',()=>{
 let callback=null;const cues=[];const g=createIronwoodSiegeGame({seed:42,highScore:100,onHighScore:s=>callback=s,onSound:id=>cues.push(id)});g.start();
 const r=play(g);assert.equal(g.getState().mode,'won',JSON.stringify({r,state:g.getState()}));assert.equal(g.getState().kills,IRONWOOD_STAGES.flatMap(s=>s.waves.flat()).length);assert.equal(r.stageSeen.size,25);assert.equal(r.gates,24);assert.equal(g.getState().completedStages.length,25);assert.deepEqual([...r.bossNames],['MOONFANG ALPHA','ASH MAGUS','THORN ANCIENT','GATEKEEPER','IRONWOOD KING']);assert.ok(r.bossSeen&&r.rageSeen&&r.finalPhaseSeen&&r.hitstopSeen&&r.damaged);assert.ok(callback?.won&&g.getState().highScore===g.getState().score);assert.ok(g.getState().score>1000);for(const id of ['entry','wave','attack','hit','hurt','enemy','enemyDown','pickup','clear','boss','won'])assert.ok(cues.includes(id),id);
});
test('idle player eventually loses, high score retained across restart',()=>{
 const g=createIronwoodSiegeGame({highScore:4321});g.start();tick(g,60*180);
 assert.equal(g.getState().mode,'lost');assert.equal(g.getState().hp,0);assert.equal(g.getState().highScore,4321);g.restart();assert.equal(g.getState().hp,100);assert.equal(g.getState().highScore,4321);
});
test('locked gates cannot be skipped; draw safe with no canvas',()=>{
 const g=createIronwoodSiegeGame();g.start();tick(g,180,{x:1});assert.equal(g.getState().stage,1);assert.equal(g.getState().gateOpen,false);assert.equal(g.draw(),false);
});
test('seeded inputs are deterministic; all 14 native enemy ids are represented',()=>{
 const ids=new Set(IRONWOOD_STAGES.flatMap(s=>s.waves.flat()));assert.equal(ids.size,14);
 const a=createIronwoodSiegeGame({seed:7}),b=createIronwoodSiegeGame({seed:7});a.start();b.start();for(let i=0;i<700;i++){const v={x:i%90<45?1:-1,y:i%120<60?-.4:.4,fire:i%3!==0,secondary:i%31===0};a.update(1/60,v);b.update(1/60,v);}assert.deepEqual(a.snapshot(),b.snapshot());
});
test('breakable stage cache rewards stamina; serialized in-flight combat resumes exactly',()=>{
 const g=createIronwoodSiegeGame({seed:42});g.start();const initial=g.exportSave();
 assert.equal(g.snapshot().props.length,50);
 // Reach the first cache using real movement, then break it with a light swing.
 tick(g,33,{x:1,y:1});tick(g,26,{fire:true});
 const broken=g.snapshot().props.find(p=>p.id===-1);assert.ok(broken.hp<=0);assert.ok(g.snapshot().drops.some(d=>d.kind==='stamina')||g.getState().score>=30);
 const snapshot=JSON.parse(JSON.stringify(g.exportSave())),other=createIronwoodSiegeGame({seed:42});assert.ok(other.importSave(snapshot));assert.deepEqual(other.snapshot(),g.snapshot());
 for(let i=0;i<250;i++){const v={x:Math.sin(i/10),y:Math.cos(i/20),fire:i%5!==0,secondary:i%31===0};g.update(1/60,v);other.update(1/60,v);}assert.deepEqual(other.snapshot(),g.snapshot());
 assert.equal(other.importSave({...initial,stage:-1}),false);
});

test('25 bespoke stages, 5 chapters and boss nodes, meaningful star goals and unlocked map navigation',()=>{
 assert.equal(IRONWOOD_STAGES.length,25);assert.equal(new Set(IRONWOOD_STAGES.map(s=>s.id)).size,25);
 for(let i=0;i<25;i++){const d=IRONWOOD_STAGES[i];assert.equal(!!d.boss,(i+1)%5===0);assert(d.story&&d.timeGoal>0&&d.damageGoal>0);assert.equal(d.chapter,Math.floor(i/5));}
 assert(IRONWOOD_STAGES.slice(0,5).every(s=>s.biome===0));
 const g=createIronwoodSiegeGame({seed:42});g.start();assert(!g.returnToMap());play(g,60*120,true);assert.equal(g.getState().mode,'map');let st=g.getState();assert.deepEqual(st.completedStages,['bramble-road']);assert.equal(st.mapUnlocked,1);assert.equal(st.mapSelected,1);assert(st.stars['bramble-road']>=1);assert(!g.chooseMap(2));assert(!g.mapAt(191,99));assert(st.mapTraveling);assert(!g.confirmMap());while(g.getState().mapTraveling)g.update(1/60,{});
 g.update(1/60,{x:-1});assert.equal(g.getState().mapSelected,0);g.update(1/60,{});g.update(1/60,{x:1});assert.equal(g.getState().mapSelected,1);
 const save=g.exportSave(),h=createIronwoodSiegeGame();assert(h.importSave(save));assert.deepEqual(h.getState(),g.getState());assert(h.chooseMap(0));
});
test('replay may improve best stars but cannot farm campaign score, kills, health, mana, time or high score',()=>{
 const g=createIronwoodSiegeGame({seed:42});g.start();play(g,60*120,true);const low=g.exportSave();low.ratings['bramble-road']=1;
 assert(g.importSave(low));while(g.getState().mapTraveling)g.update(1/60,{});const before=g.getState(),p=g.snapshot().player;assert(g.chooseMap(0));assert(g.confirmMap());assert(g.getState().replaying);
 const inFlight=g.exportSave(),resumed=createIronwoodSiegeGame();assert(resumed.importSave(inFlight));assert(resumed.getState().replaying);play(resumed,60*120,true);
 const after=resumed.getState(),q=resumed.snapshot().player;assert.equal(after.mode,'map');assert.equal(after.score,before.score);assert.equal(after.kills,before.kills);assert.equal(after.highScore,before.highScore);assert.equal(after.time,before.time);assert.equal(q.hp,p.hp);assert.equal(q.mana,p.mana);assert.equal(q.stamina,p.stamina);assert.deepEqual(after.completedStages,before.completedStages);assert.equal(after.mapUnlocked,1);assert(after.stars['bramble-road']>1,'replay improves poor initial rating');
 assert(resumed.chooseMap(1));assert(resumed.confirmMap());assert.equal(resumed.getState().stage,2);assert(!resumed.getState().replaying);
});
test('legacy four and six stage saves preserve class, active wave and local coordinates without replaying earlier route',()=>{
 for(const [count,old,expected] of [[4,1,6],[4,3,24],[6,4,20]]){
  const g=createIronwoodSiegeGame({seed:99});g.start(99,'archer');const s=g.exportSave();
  delete s.routeVersion;delete s.arenaWidth;delete s.stageId;delete s.completed;delete s.ratings;delete s.mapSelected;delete s.stageStats;delete s.campaignWon;delete s.replay;
  s.stage=old;s.player.x=old*448+77;s.camera=old*448;s.player.hp=49;s.player.mana=37;s.score=1234;s.kills=9;s.time=123;s.props=s.props.slice(0,count*2).map((p,i)=>({...p,x:Math.floor(i/2)*448+(i%2?285:104)}));s.enemies=s.enemies.map(e=>({...e,x:old*448+130,emerge:0,entryPortal:0}));
  const h=createIronwoodSiegeGame();assert(h.importSave(s));assert.equal(h.getState().stage,expected+1);assert.equal(h.getState().mapUnlocked,expected);assert.equal(h.getState().completedStages.length,expected);assert.equal(h.getState().heroClass,'archer');assert.equal(h.getState().hp,49);assert.equal(h.getState().mana,37);assert.equal(h.getState().score,1234);assert.equal(h.snapshot().player.x,expected*IRONWOOD_ARENA_WIDTH+77);
  const current=h.exportSave();assert.equal(current.routeVersion,2);assert.equal(current.stageId,IRONWOOD_STAGES[expected].id);
 }
});

test('Ironwood event-driven class foley, pause, cache, loss and deterministic simulation',()=>{
 for(const [hero,cue] of [['barbarian','attack'],['archer','arrow'],['wizard','magic']]){
  const cues=[],a=createIronwoodSiegeGame({seed:42,onSound:id=>cues.push(id)}),b=createIronwoodSiegeGame({seed:42,onSound:()=>{throw Error('audio unavailable')}});
  a.start(42,hero);b.start(42,hero);assert.deepEqual(cues,['entry','wave']);
  const input=v=>{a.update(1/60,v);b.update(1/60,v)};
  for(let j=0;j<30;j++)input({fire:true});assert.ok(cues.includes(cue),hero+':'+cues);
  for(let j=0;j<180;j++)input({});
  input({secondary:true});assert.ok(cues.includes('spell'),hero);
  for(let j=0;j<180;j++)input({});
  input({secondary:true,x:-1});assert.ok(cues.includes('dodge'),hero);
  assert.deepEqual(a.snapshot(),b.snapshot());
  a.setPaused(true);const n=cues.length;tick(a,60,{fire:true});assert.equal(cues.length,n);assert.equal(cues.at(-1),'stop');
  a.dispose();const k=cues.length;a.dispose();assert.equal(cues.length,k);
 }
 const cues=[],a=createIronwoodSiegeGame({seed:42,onSound:id=>cues.push(id)});a.start();tick(a,33,{x:1,y:1});tick(a,26,{fire:true});assert.ok(cues.includes('break'));
 tick(a,60*180);assert.ok(cues.includes('lost'));assert.equal(a.getState().mode,'lost');
});
