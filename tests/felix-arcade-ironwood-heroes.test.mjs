import test from 'node:test';
import assert from 'node:assert/strict';
import {createIronwoodSiegeGame,IRONWOOD_HEROES,IRONWOOD_STAGES} from '../src/felix-arcade-ironwood-siege.mjs';
import {ironwoodHeroPose} from '../src/felix-arcade-ironwood-heroes.mjs';
const step=(g,n,input={})=>{for(let i=0;i<n;i++)g.update(1/60,input)};
function setup(id,x=150){
 const g=createIronwoodSiegeGame({seed:42});g.start(42,id);
 const v=g.exportSave(),e=v.enemies[0];Object.assign(v.player,{x:55,y:166,dir:1});Object.assign(e,{x,y:166,phase:'approach',stun:99,emerge:0,entryPortal:0,hp:100,maxHp:100});
 v.enemies=[e];v.props=[];assert.ok(g.importSave(v));return g;
}
test('hero selection is explicit, cycles once per direction edge, touch selects a card, and new runs retain the class',()=>{
 const g=createIronwoodSiegeGame();assert.equal(g.confirmStart(),true);assert.equal(g.getState().mode,'title');assert.ok(g.getState().heroChoosing);
 g.update(.016,{x:1});assert.equal(g.getState().heroClass,'archer');step(g,20,{x:1});assert.equal(g.getState().heroClass,'archer');
 g.update(.016,{});g.update(.016,{secondary:true});assert.equal(g.getState().heroClass,'wizard');assert.equal(g.selectHeroAt(40,85),true);assert.equal(g.getState().heroClass,'barbarian');
 assert.ok(g.selectHeroAt(190,100));assert.ok(g.confirmStart());assert.equal(g.getState().heroClass,'archer');
 g.restart();assert.equal(g.snapshot().player.heroClass,'archer');
 g.returnToTitle();assert.equal(g.getState().heroChoosing,true);assert.equal(g.getState().heroClass,'archer');
});
test('native class gaits have moving feet, alternating lift; attacks progress through six non-looped phases and hurt/dodge are distinct',()=>{
 for(const h of IRONWOOD_HEROES){
  const gait=Array.from({length:8},(_,walkPhase)=>ironwoodHeroPose({heroClass:h.id,moving:true,walkPhase}));
  assert.equal(new Set(gait.map(p=>JSON.stringify(p.feet))).size,8);assert.ok(gait.some(p=>p.feet[0][1]<-1)&&gait.some(p=>p.feet[1][1]<-1));
  const phases=Array.from({length:6},(_,i)=>ironwoodHeroPose({heroClass:h.id,attack:{kind:'light',elapsed:i/6+.01,time:1}}));
  assert.deepEqual(phases.map(p=>p.phase),[0,1,2,3,4,5]);assert.equal(ironwoodHeroPose({heroClass:h.id,hurt:.2}).action,'hurt');assert.equal(ironwoodHeroPose({heroClass:h.id,attack:{kind:'dodge',elapsed:.1,time:.4}}).action,'dodge');
 }
});
test('barbarian uses closer sword, archer fires real traveling arrows, wizard casts a damaging arcane projectile',()=>{
 for(const h of IRONWOOD_HEROES){
  const g=setup(h.id,140);step(g,2,{fire:true});const attack=g.snapshot().player.attack;
  assert.ok(attack);assert.equal(attack.projectile,h.id==='archer'?'arrow':h.id==='wizard'?'orb':undefined);
  let seen=false;for(let i=0;i<58;i++){g.update(1/60);seen ||= g.snapshot().bolts.some(b=>b.friendly);}
  assert.equal(seen,h.id!=='barbarian');assert.equal(g.snapshot().enemies[0].hp<100,h.id!=='barbarian');
 }
 const g=setup('barbarian',80);step(g,1,{fire:true});step(g,35);assert.ok(g.snapshot().enemies[0].hp<100);
});
test('mana spells have separate mechanics, cost mana, regenerate, and retain movement dodge',()=>{
 for(const h of IRONWOOD_HEROES){
  const g=setup(h.id,105);step(g,1,{secondary:true});const m=g.snapshot().player.attack;
  assert.equal(m.kind,'heavy');assert.ok(g.getState().mana<90);
  assert.equal(!!m.fan,h.id==='archer');assert.equal(!!m.nova,h.id==='wizard');
  const low=g.getState().mana;step(g,100);assert.ok(g.getState().mana>low);
  g.restart();step(g,1,{x:1,secondary:true});assert.equal(g.snapshot().player.attack.kind,'dodge');assert.equal(g.getState().mana,100);
 }
});
test('10 HP heart, three and five heart potions, mana potion, legacy save, class/attack save are exact',()=>{
 const g=setup('wizard'),base=g.exportSave();
 for(const [drop,amount] of [[{kind:'heart'},10],[{kind:'heal',hearts:3},30],[{kind:'heal',hearts:5},50]]){
  const s=structuredClone(base);s.player.hp=30;s.drops=[{x:s.player.x,y:s.player.y,life:10,...drop}];assert.ok(g.importSave(s));step(g,1);assert.equal(g.getState().hp,30+amount);
 }
 const s=structuredClone(base);s.player.mana=20;s.drops=[{x:s.player.x,y:s.player.y,life:10,kind:'mana'}];assert.ok(g.importSave(s));step(g,1);assert.ok(g.getState().mana>=85);
 step(g,1,{fire:true});let state=g.exportSave();const restored=createIronwoodSiegeGame();assert.ok(restored.importSave(state));assert.deepEqual(restored.snapshot(),g.snapshot());assert.equal(restored.getState().heroClass,'wizard');
 delete state.player.heroClass;delete state.player.mana;delete state.player.walkPhase;assert.ok(restored.importSave(state));assert.equal(restored.getState().heroClass,'barbarian');assert.equal(restored.getState().mana,100);
});
test('taking a real enemy bolt cancels attack, applies visible hurt, reduces hearts and creates OOF cue',()=>{
 const g=setup('archer');const s=g.exportSave();s.bolts=[{x:s.player.x,y:s.player.y,vx:0,vy:0,life:1,damage:10,color:'#fff'}];assert.ok(g.importSave(s));step(g,1);
 assert.equal(g.getState().hp,90);assert.equal(ironwoodHeroPose(g.snapshot().player).action,'hurt');assert.ok(g.exportSave().fx.some(f=>f.value==='OOF!'));
});


test('Archer and Wizard can each beat all twenty-five authored stages with normal movement and combat input',()=>{
 for(const type of ['archer','wizard']){
  const g=createIronwoodSiegeGame({seed:42});g.start(42,type);
  for(let frame=0;frame<60*1500&&['playing','map'].includes(g.getState().mode);frame++){
   if(g.getState().mode==='map'){if(g.getState().mapTraveling)g.update(1/60,{});else assert(g.confirmMap());continue;}const {state,player:p,enemies,drops}=g.snapshot();let x=0,y=0,fire=false,secondary=false;
   const cand=enemies.sort((a,b)=>Math.hypot(a.x-p.x,(a.y-p.y)*1.5)-Math.hypot(b.x-p.x,(b.y-p.y)*1.5))[0],heal=drops.find(d=>['heart','heal'].includes(d.kind));
   if(state.gateOpen){x=1;if(heal&&p.hp<90&&Math.abs(p.x-heal.x)<70)y=Math.sign(heal.y-p.y);}
   else if(heal&&p.hp<68&&Math.hypot(heal.x-p.x,heal.y-p.y)<100){x=Math.abs(heal.x-p.x)>8?Math.sign(heal.x-p.x):0;y=Math.abs(heal.y-p.y)>7?Math.sign(heal.y-p.y):0;}
   else if(cand){
    const dx=cand.x-p.x,dy=cand.y-p.y,range=type==='archer'?120:94;
    x=Math.abs(dx)>range||Math.sign(dx)!==p.dir?Math.sign(dx):0;y=Math.abs(dy)>7?Math.sign(dy):0;
    if(Math.abs(dx)<range&&Math.abs(dy)<12){fire=true;if(Math.abs(dx)<50&&p.mana>35&&frame%47===0){secondary=true;x=0;y=0;}}
    if((cand.phase==='windup'&&cand.timer<.16||cand.type==='golem'&&cand.phase==='strike')&&p.stamina>25&&!p.attack){x=0;y=p.y>160?-1:1;secondary=true;fire=false;}
   }
   g.update(1/60,{x,y,fire,secondary});
  }
  assert.equal(g.getState().mode,'won',JSON.stringify(g.getState()));assert.equal(g.getState().kills,IRONWOOD_STAGES.flatMap(s=>s.waves.flat()).length);assert.equal(g.getState().stage,25);assert.equal(g.getState().completedStages.length,25);
 }
});
