import test from 'node:test';import assert from 'node:assert/strict';
import {createSkySquadronGame,SKY_REGIONS} from '../src/felix-arcade-sky-squadron.mjs';
import {skyDragonRecipe,skyDragonMotion} from '../src/felix-arcade-sky-dragon-pixels.mjs';
const tick=(g,n=1,i={})=>{for(let k=0;k<n;k++)g.update(1/60,i)};
const w=s=>{const a=s.pixels.flatMap((v,i)=>v?[i%s.width]:[]);return Math.max(...a)-Math.min(...a)+1};
const clean=s=>{const a=structuredClone(s);delete a.visualTheme;return a;};
test('free title skin toggle, explicit airplane selection, same simulation, v2 snapshot and legacy recovery',()=>{
 const plane=createSkySquadronGame({seed:42,visualTheme:'planes'}),dragon=createSkySquadronGame({seed:42,visualTheme:'planes'});assert.equal(dragon.getState().visualTheme,'planes');assert.ok(dragon.cycleTheme());assert.equal(dragon.getState().visualTheme,'dragons');assert.equal(dragon.getState().mode,'title');plane.start();dragon.start();assert.equal(dragon.cycleTheme(),false);
 for(let n=0;n<2300&&plane.getState().mode==='playing';n++){const i={x:Math.sin(n*.1),y:Math.cos(n*.06)*.4,fire:true,secondary:n%63===5};plane.update(1/60,i);dragon.update(1/60,i);if(n%50===0)assert.deepEqual(clean(plane.inspect()),clean(dragon.inspect()));}
 assert.deepEqual(clean(plane.inspect()),clean(dragon.inspect()));const s=dragon.exportSave();if(s){assert.ok(plane.importSave(s));assert.equal(plane.getState().visualTheme,'dragons');const legacy=structuredClone(s);delete legacy.visualTheme;assert.ok(plane.importSave(legacy));assert.equal(plane.getState().visualTheme,'planes');}
 const g=createSkySquadronGame();const before=g.getState().visualTheme;g.cycleTheme();g.cycleTheme();assert.equal(g.getState().visualTheme,before);
});
test('dragon recipes depict distinct enemies, widened boss, calm wingbeats, pitch and smooth bank/roll silhouettes',()=>{
 const types=['player','scout','wing','interceptor','bomber','ace','boss'];const masks=types.map(t=>skyDragonRecipe(t).sprite.pixels.map(Boolean).join(''));assert.equal(new Set(masks).size,7);
 const pose=(bank=0,roll=false,dir=1,progress=0,flap=0,span=0,t='player')=>skyDragonRecipe(t,bank,roll,dir,progress,1,flap,false,1,span).sprite;
 const n=pose(),forward=pose(0,false,1,0,0,-1),back=pose(0,false,1,0,0,1);
 assert.ok(w(forward)<w(n)&&w(n)<w(back));assert.notDeepEqual(pose(-1).pixels,pose(1).pixels);assert.notDeepEqual(pose(0,false,1,0,2).pixels,n.pixels);
 assert.ok(w(pose(0,true,1,.25))<w(n)*.55);assert.ok(w(pose(0,true,-1,.25))<w(n)*.55);assert.notDeepEqual(pose(0,true,1,.375).pixels,pose(0,true,-1,.375).pixels);assert.ok(w(pose(0,false,1,0,0,0,'boss'))>w(n)*1.3);
 for(const type of types)for(const dir of [-1,1])for(let k=0;k<=24;k++){const s=pose(0,true,dir,k/24,k%4,0,type);assert.ok(s.pixels.some(Boolean));}
});
test('bomb spawns under either skin and travels forward over moving terrain, impacts ahead and clears the targeted fort',()=>{
 for(const visualTheme of ['planes','dragons']){
  const g=createSkySquadronGame({visualTheme,seed:45});g.start();tick(g,2);let s=g.exportSave(),t=s.targets.find(q=>q.type==='fort'||q.type==='turret'||q.type==='hangar');assert.ok(t);assert.ok(t.y+34.3>32&&t.y+34.3<196);s.player.x=t.x;s.player.y=t.y+34.3;s.player.vx=s.player.vy=0;s.player.inv=4;assert.ok(g.importSave(s));g.setPaused(false);const y=s.player.y;tick(g,1,{secondary:true});const first=g.inspect().bombs[0];assert.ok(Math.abs(first.y-y)<7&&first.x===s.player.x);tick(g,28);const late=g.inspect().bombs[0];assert.ok(late.y<y-15&&late.y<first.y-20);tick(g,8);assert.equal(g.inspect().targets.some(q=>q.id===t.id),false);assert.equal(g.getState().groundKills,1);
 }
});
test('boss arrival never deletes visible target identity, target position follows terrain, damage and same volleys across skins',()=>{
 let shots=[];for(const visualTheme of ['planes','dragons']){const g=createSkySquadronGame({visualTheme,seed:45});g.start();tick(g,2);let s=g.exportSave();const t=s.targets.find(q=>q.y>33&&q.y<154);assert.ok(t);s.stageTime=SKY_REGIONS[0].length-.005;s.player.inv=5;assert.ok(g.importSave(s));g.setPaused(false);tick(g,2);assert.equal(g.getState().phase,'boss');let q=g.inspect().targets.find(q=>q.id===t.id);assert.ok(q);assert.ok(q.y>t.y&&q.y-t.y<2);tick(g,30);let q2=g.inspect().targets.find(q=>q.id===t.id);assert.ok(q2&&q2.y>q.y);s=g.exportSave();const boss=s.enemies.find(e=>e.type==='boss');boss.y=57;boss.shot=.001;boss.phase=2;boss.age=12;assert.ok(g.importSave(s));g.setPaused(false);tick(g,1);const bullets=g.inspect().hostiles.filter(b=>!b.surface);assert.ok(bullets.length>=3);shots.push(bullets);}
 assert.deepEqual(shots[0],shots[1]);
});
test('dragon double-tap both ways rolls exactly once, eased movement input unchanged',()=>{for(const x of [-1,1]){const g=createSkySquadronGame({visualTheme:'dragons'});g.start();tick(g,3,{x});tick(g,3,{});tick(g,3,{x});assert.equal(g.inspect().player.rollStock,1);assert.equal(g.inspect().player.rollDir,x);assert.ok(g.inspect().player.roll>0);tick(g,30,{x});assert.equal(g.inspect().player.rollStock,1);}});

test('Dragon Riders fresh default, saved explicit preference and stable old game key',()=>{const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');let value=null;try{Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:()=>value,setItem:(_,v)=>{value=v}}});const fresh=createSkySquadronGame();assert.equal(fresh.getState().visualTheme,'dragons');assert.equal(fresh.getState().title,'DRAGON RIDERS');assert.ok(fresh.cycleTheme());assert.equal(value,'planes');const later=createSkySquadronGame();assert.equal(later.getState().visualTheme,'planes');later.start();assert.equal(later.exportSave().kind,'sky-squadron');assert.equal(later.exportSave().visualTheme,'planes');}finally{if(prior)Object.defineProperty(globalThis,'localStorage',prior);else delete globalThis.localStorage;}});


test('native wing flaps flex a continuous sail, tails lag and each jaw has real open/closing poses',()=>{
 const types=['player','scout','wing','interceptor','bomber','ace','boss'];
 for(const type of types){
  const p=(flap=0,tail=0,lag=0,jaw=0,roll=false,progress=0)=>skyDragonRecipe(type,0,roll,1,progress,type==='player'?1:-1,flap,false,1,0,tail,lag,jaw).sprite;
  const calm=p(),up=p(3),down=p(6);
  assert(w(up)<w(calm)&&w(down)<w(calm),type+' real folded width');assert.notDeepEqual(up.pixels,down.pixels);
  assert.notDeepEqual(calm.pixels,p(0,2,-2).pixels,type+' flexible solid tail changes with delayed phase');
  const opened=p(0,0,0,1),closing=p(0,0,0,2);assert.notDeepEqual(calm.pixels,opened.pixels,type+' open jaw');assert.notDeepEqual(calm.pixels,closing.pixels,type+' closing jaw');
  const side=p(0,0,0,0,true,.25);assert(side.pixels.filter(Boolean).length>40,type+' visible side body in barrel roll');
 }
 const phases=[.05,.15,.35,.55,.73,1.2,1.8].map(t=>skyDragonMotion('player',t));assert(new Set(phases.map(v=>v.stroke)).size>=4);assert.equal(phases.at(-1).stroke,0);
 assert.equal(skyDragonMotion('player',2,0,false,0,-1).mouth,0);assert.equal(skyDragonMotion('player',2,0,false,0,.03).mouth,1);assert.equal(skyDragonMotion('player',2,0,false,0,.10).mouth,2);assert.equal(skyDragonMotion('player',2,0,false,0,.14).mouth,0);
});
test('breath timestamp follows actual shot creation, never input alone or hostile cap',()=>{
 const game=createSkySquadronGame({seed:42,visualTheme:'dragons'});game.start();tick(game,1,{fire:true});let d=game.inspect();assert.equal(d.player.breathAt,d.time);const stamp=d.player.breathAt;
 tick(game,2,{fire:true});assert.equal(game.inspect().player.breathAt,stamp,'cooldown cannot invent extra mouth opening');
 let s=game.exportSave();s.enemies=[{uid:44,type:'ace',x:130,y:74,base:130,age:2,dir:1,hp:4,maxHp:4,shot:.001,phase:0,flash:0}];s.hostiles=Array.from({length:96},(_,i)=>({x:100+i%40,y:80,vx:0,vy:10,t:3}));assert(game.importSave(s));game.setPaused(false);tick(game,1);assert.equal(game.inspect().enemies[0].breathAt,undefined,'rejected shot stays closed');
});
