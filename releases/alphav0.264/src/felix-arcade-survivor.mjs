// Midnight Hunt — the local, host-driven cabinet game for Felix's Arcade.
// Broad phase and pool classes vendored under MIT; weapon level scaling /
// spread and chain-hit algorithms adapted from upstream weapons.js. Provenance:
// https://github.com/ricardo-foundry/canvas-vampire-survivors/tree/e616704889e57efc9c1f49098786a95c364008d3
// See docs/licenses/FELIX-ARCADE-SURVIVOR-MIT.txt and FELIX-ARCADE-SURVIVOR.md.
import {SpatialHash,Pool} from './felix-arcade-survivor-broadphase.mjs';
import * as art from './felix-arcade-sprite-art.mjs';

export const SURVIVOR_WIDTH=384, SURVIVOR_HEIGHT=216;
export const SURVIVOR_WAVE_SECONDS=40, SURVIVOR_TOTAL_WAVES=13;
const WW=1120,WH=704,CAP=176,GEM_CAP=180,PROJECTILE_CAP=150,FX_CAP=108,MAX_STEP=1/60;
const TAU=Math.PI*2, clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fmtTime=t=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
const px=x=>Math.round(x);
function rng(seed){
 let n=(Number(seed)||0x53a7d249)>>>0;
 return ()=>{n=(n+0x6d2b79f5)>>>0; let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};
}
// 0=S, 1=SW, ... 7=SE; independent of the world game's controller bindings.
export function survivorDirection(x,y,fallback=0){return Math.hypot(x,y)<.03?fallback:((Math.round(Math.atan2(-x,y)/(Math.PI/4))%8)+8)%8;}
export function survivorMoveInput(input={}){
 let x=Number(input.x)||0,y=Number(input.y)||0;
 if (!Number.isFinite(x)||!Number.isFinite(y)) return {x:0,y:0};
 const mag=Math.hypot(x,y); if(mag<.12) return {x:0,y:0};
 const m=Math.min(1,mag);return {x:x/mag*m,y:y/mag*m};
}
export const SURVIVOR_ENEMIES=Object.freeze([
 {id:'skeleton',title:'Restless Bones',hp:12,speed:30,damage:7,xp:1,r:7,behavior:'chase'},
 {id:'zombie',title:'Grave Walkers',hp:23,speed:22,damage:8,xp:2,r:8,behavior:'tank'},
 {id:'slime',title:'Ooze Tide',hp:12,speed:27,damage:6,xp:2,r:7,behavior:'hop'},
 {id:'bat',title:'Vesper Swarm',hp:10,speed:38,damage:6,xp:2,r:6,behavior:'sway'},
 {id:'ghost',title:'Pale Apparitions',hp:22,speed:25,damage:9,xp:3,r:7,behavior:'phase'},
 {id:'spider',title:'Silken Ambush',hp:27,speed:27,damage:10,xp:3,r:7,behavior:'dash'},
 {id:'wolf',title:'Moonlit Pack',hp:25,speed:42,damage:10,xp:3,r:8,behavior:'pounce'},
 {id:'werewolf',title:'The Howling',hp:52,speed:36,damage:13,xp:4,r:9,behavior:'flank'},
 {id:'imp',title:'Ember Mischief',hp:27,speed:25,damage:9,xp:4,r:7,behavior:'archer'},
 {id:'skeleton_wizard',title:'Hexed Legion',hp:41,speed:20,damage:11,xp:5,r:8,behavior:'mage'},
 {id:'tree_ent',title:'Briar Awakening',hp:69,speed:16,damage:14,xp:5,r:10,behavior:'root'},
 {id:'golem',title:'Stone March',hp:96,speed:14,damage:16,xp:6,r:10,behavior:'stomp'},
 {id:'beholder',title:'The Midnight Eye',hp:4500,speed:25,damage:16,xp:24,r:15,behavior:'boss'},
].map(Object.freeze));
const WEAPONS=Object.freeze({
 wand:{id:'wand',title:'Thorn Wand',description:'Fires enchanted bolts at the nearest foe.',kind:'bolt',baseDamage:18,baseCooldown:.82,baseRange:135,color:'#91e6c3',count:1},
 sword:{id:'sword',title:'Wayfarer Blade',description:'Sweeps steel in a close arc around you.',kind:'sword',baseDamage:16,baseCooldown:1.35,baseRange:36,color:'#f8d484',count:1},
 charms:{id:'charms',title:'Warding Charms',description:'Protective charms orbit and strike nearby monsters.',kind:'orbit',baseDamage:10,baseCooldown:.35,baseRange:27,color:'#dcb3f4',count:2},
 frost:{id:'frost',title:'Frost Rune',description:'A freezing pulse slows and damages nearby foes.',kind:'nova',baseDamage:14,baseCooldown:3.1,baseRange:52,color:'#8cdbf4',count:1},
 spark:{id:'spark',title:'Storm Lantern',description:'Lightning leaps between clustered enemies.',kind:'chain',baseDamage:24,baseCooldown:2.3,baseRange:125,color:'#fff09a',count:2},
 arrows:{id:'arrows',title:'Rowan Bow',description:'Launches a spread of piercing rowan arrows.',kind:'bolt',baseDamage:17,baseCooldown:1.2,baseRange:154,color:'#f6c2a0',count:2,pierce:true},
});
const PASSIVES=Object.freeze({
 might:{title:'Iron Resolve',description:'+15% weapon damage',max:6},
 haste:{title:'Quick Hands',description:'10% shorter attack cooldowns',max:6},
 range:{title:'Star Silver',description:'+12% weapon range and area',max:5},
 swift:{title:'Travel Boots',description:'+8% movement speed',max:5},
 magnet:{title:'Amber Amulet',description:'+18% gem magnet radius',max:5},
 heart:{title:'Campfire Heart',description:'+18 maximum HP and restore 18 HP',max:5},
 guard:{title:'Oakguard Talisman',description:'Reduce contact and projectile damage by 8%',max:5},
});
const UPSTREAM_STAT_NOTE='MIT upstream weapons.js getDamage/getCooldown/getRange and projectile spread + chain strategy adapted';
// Small hand-authored 5×7 glyphs avoid fuzzy web-font rasterization on a 384×216 screen.
const GLYPHS={
 'A':['01110','10001','10001','11111','10001','10001','10001'],'B':['11110','10001','10001','11110','10001','10001','11110'],
 'C':['01111','10000','10000','10000','10000','10000','01111'],'D':['11110','10001','10001','10001','10001','10001','11110'],
 'E':['11111','10000','10000','11110','10000','10000','11111'],'F':['11111','10000','10000','11110','10000','10000','10000'],
 'G':['01111','10000','10000','10111','10001','10001','01111'],'H':['10001','10001','10001','11111','10001','10001','10001'],
 'I':['111','010','010','010','010','010','111'],'J':['00111','00010','00010','00010','10010','10010','01100'],
 'K':['10001','10010','10100','11000','10100','10010','10001'],'L':['10000','10000','10000','10000','10000','10000','11111'],
 'M':['10001','11011','10101','10101','10001','10001','10001'],'N':['10001','11001','10101','10011','10001','10001','10001'],
 'O':['01110','10001','10001','10001','10001','10001','01110'],'P':['11110','10001','10001','11110','10000','10000','10000'],
 'Q':['01110','10001','10001','10001','10101','10010','01101'],'R':['11110','10001','10001','11110','10100','10010','10001'],
 'S':['01111','10000','10000','01110','00001','00001','11110'],'T':['11111','00100','00100','00100','00100','00100','00100'],
 'U':['10001','10001','10001','10001','10001','10001','01110'],'V':['10001','10001','10001','10001','10001','01010','00100'],
 'W':['10001','10001','10001','10101','10101','11011','10001'],'X':['10001','10001','01010','00100','01010','10001','10001'],
 'Y':['10001','10001','01010','00100','00100','00100','00100'],'Z':['11111','00001','00010','00100','01000','10000','11111'],
 '0':['01110','10001','10011','10101','11001','10001','01110'],'1':['010','110','010','010','010','010','111'],
 '2':['01110','10001','00001','00010','00100','01000','11111'],'3':['11110','00001','00001','01110','00001','00001','11110'],
 '4':['00010','00110','01010','10010','11111','00010','00010'],'5':['11111','10000','10000','11110','00001','00001','11110'],
 '6':['01110','10000','10000','11110','10001','10001','01110'],'7':['11111','00001','00010','00100','01000','01000','01000'],
 '8':['01110','10001','10001','01110','10001','10001','01110'],'9':['01110','10001','10001','01111','00001','00001','01110'],
 ':':['0','1','1','0','1','1','0'],'/':['00001','00001','00010','00100','01000','10000','10000'],
 '-':['000','000','000','111','000','000','000'],'+':['000','010','010','111','010','010','000'],
 '.':['0','0','0','0','0','1','1'],'!':['1','1','1','1','1','0','1'],'?':['11110','00001','00001','00110','00100','00000','00100'],
 ' ':['000','000','000','000','000','000','000'],"'":['1','1','0','0','0','0','0'],'%':['11001','11010','00010','00100','01000','01011','10011']};
function textWidth(str,size=1){return [...String(str).toUpperCase()].reduce((w,c)=>w+((GLYPHS[c]||GLYPHS['?'])[0].length+1)*size,0)-size}
function pixText(ctx,str,x,y,color='#f2eccb',size=1,align='left'){
 str=String(str).toUpperCase();if(align==='center')x-=textWidth(str,size)/2;if(align==='right')x-=textWidth(str,size);x=px(x);y=px(y);
 ctx.fillStyle=color;for(const c of str){const g=GLYPHS[c]||GLYPHS['?'];for(let r=0;r<7;r++)for(let k=0;k<g[r].length;k++)if(g[r][k]==='1')ctx.fillRect(x+k*size,y+r*size,size,size);x+=(g[0].length+1)*size}
}
function weaponStats(w,p){
 const def=WEAPONS[w.id],l=w.level-1,evolved=w.level>=5;
 // Adapted from the exact MIT upstream Weapon scaling functions.
 return {damage:def.baseDamage*(1+l*.2)*(1+(p.passives.might||0)*.15)*(evolved?1.35:1),
 cooldown:def.baseCooldown*Math.pow(.92,l)*Math.pow(.90,p.passives.haste||0)*(evolved?.83:1),
 range:def.baseRange*(1+l*.1)*(1+(p.passives.range||0)*.12),
 evolved};
}
function makeTerrain(seed){
 const r=rng(seed^0x293abf);const decor=[];
 for(let y=20;y<WH-20;y+=16) for(let x=18;x<WW-18;x+=16){
   let t=r();if(t<.18) decor.push({x:x+Math.floor(r()*9)-4,y:y+Math.floor(r()*7)-3,k:Math.floor(r()*5),variant:Math.floor(r()*4)});
 }
 // Larger visual landmarks scattered deterministically in a haunted Wilds clearing.
 for(let i=0;i<35;i++)decor.push({x:28+r()*(WW-56),y:27+r()*(WH-54),k:5+Math.floor(r()*3),variant:Math.floor(r()*3)});
 return decor;
}

export function createSurvivorGame({canvas=null, assets=null, onStateChange=null, seed=0x53a7d249,highScore=0,bestTime=0,onHighScore=null,rules={}}={}){
 const readySeed=Number(seed)||0x53a7d249;
 // Testing and accessibility hosts may shorten rounds or set fixed limits, while
 // every real cabinet uses the documented default 40-second 13-wave rules.
 const waveSeconds=Number.isFinite(rules.waveSeconds)?clamp(rules.waveSeconds,1,90):SURVIVOR_WAVE_SECONDS;
 let ctx=canvas?.getContext?.('2d')||null,groundCache=null;
 if(canvas){canvas.width=SURVIVOR_WIDTH;canvas.height=SURVIVOR_HEIGHT;if(ctx)ctx.imageSmoothingEnabled=false;}
 let atlas=assets?.atlas||assets?.sprites||null, terrainAtlas=assets?.terrain||null, disposed=false, spriteError=false;
 const pending=[];
 if(!atlas&&canvas&&typeof art.loadArcadeSpriteAtlas==='function')pending.push(Promise.resolve(art.loadArcadeSpriteAtlas()).then(a=>{if(!disposed){atlas=a;if(!a)spriteError=true}}).catch(()=>{spriteError=true}));
 if(!terrainAtlas&&canvas&&typeof art.loadArcadeTerrainAtlas==='function')pending.push(Promise.resolve(art.loadArcadeTerrainAtlas()).then(a=>{if(!disposed){terrainAtlas=a;groundCache=null}}).catch(()=>{}));
 const assetsReady=Promise.allSettled(pending);
 let high=Math.max(0,Math.floor(Number(highScore)||0)), best=Math.max(0,Number(bestTime)||0);
 let random=rng(readySeed), terrain=makeTerrain(readySeed),attractTime=0;
 const spatial=new SpatialHash(28);
 // Exact upstream free-list class handles high-churn effects and projectiles.
 const projPool=new Pool(()=>({}), (p,o)=>Object.assign(p,o), {maxSize:PROJECTILE_CAP,prealloc:50});
 const fxPool=new Pool(()=>({}), (p,o)=>Object.assign(p,o), {maxSize:FX_CAP,prealloc:32});
 let mode='title', resumeMode='playing',p=null,time=0,level=1,xp=0,wave=1,score=0,kills=0,spawnClock=0,burstClock=0,clock=0,uid=0,bossSpawned=false,bossDead=false;
 let enemies=[],gems=[],projectiles=[],hazards=[],fx=[],deaths=[],choices=[],stateSig='',waveBanner=0;
 const available=()=>!disposed;
 const xpNeeded=()=>Math.round(6+(level-1)*2.85+Math.pow(level-1,1.42)*1.6);
 function getState(){
   const boss=enemies.find(e=>e.id==='beholder'&&!e.dead);
   return {title:'MIDNIGHT HUNT',mode,score,highScore:high,bestTime:best,time,wave,waveName:SURVIVOR_ENEMIES[wave-1]?.title||'The Midnight Eye',totalWaves:13,
    level,xp,xpNeeded:xpNeeded(),hp:p?.hp??100,maxHp:p?.maxHp??100,kills,bossHp:boss?Math.max(0,boss.hp):0,bossMaxHp:boss?.maxHp||0,
    choices:choices.map(c=>({...c})),weapons:(p?.weapons||[]).map(w=>({id:w.id,title:WEAPONS[w.id].title,level:w.level})),passives:{...(p?.passives||{})}};
 }
 function notify(force=false){
   if(!available()||!onStateChange)return;const s=getState();
   const sig=JSON.stringify([s.mode,s.score,s.wave,s.level,s.hp,s.maxHp,s.xp,s.choices,s.highScore,s.kills,Math.floor(s.time),s.bossHp?Math.floor(s.bossHp):0]);
   if(force||sig!==stateSig){stateSig=sig;onStateChange(s);}
 }
 function recycle(){for(const e of projectiles)projPool.release(e);for(const e of fx)fxPool.release(e);}
 function start(newSeed=readySeed){
  if(!available())return false;recycle();random=rng(newSeed);terrain=makeTerrain(newSeed);groundCache=null;
  mode='playing';resumeMode='playing';time=score=kills=xp=clock=uid=0;wave=level=1;spawnClock=.14;burstClock=9;bossSpawned=bossDead=false;
  p={x:WW/2,y:WH/2,hp:100,maxHp:100,dir:0,moving:false,inv:0,attack:0,passives:{},weapons:[{id:'wand',level:1,cd:0},{id:'sword',level:1,cd:.2}]};
  enemies=[];gems=[];projectiles=[];hazards=[];fx=[];deaths=[];choices=[];spatial.clear();waveBanner=3.2;stateSig='';
  // A small, approachable initial group on the four surrounding sides.
  for(let n=0;n<10;n++)spawnEnemy(0,true);
  notify(true);return true;
 }
 const restart=()=>start(readySeed);
 function setPaused(value=true){
  if(!available())return false;
  if(value&&mode==='playing'){resumeMode=mode;mode='paused';notify(true);return true}
  if(!value&&mode==='paused'){mode=resumeMode;notify(true);return true}return false;
 }
 function finish(won){
  if(mode==='lost'||mode==='won')return;
  mode=won?'won':'lost';if(won)score+=2000+Math.ceil(p.hp)*4;
  const wasHigh=high;high=Math.max(high,score);best=Math.max(best,time);if(onHighScore&&(high!==wasHigh||won))onHighScore({score,highScore:high,time,bestTime:best,won});
  choices=[];notify(true);
 }
 function upgradeChoices(){
   const all=[];for(const def of Object.values(WEAPONS)){const w=p.weapons.find(q=>q.id===def.id);if(w?.level>=5)continue;
     if(!w&&p.weapons.length>=5)continue;
     all.push({id:'w:'+def.id,title:w?def.title+' '+(w.level+1):def.title,description:w?(w.level===4?'Evolve! Greater power and new attack pattern.':'Increase damage, fire rate and range.') : def.description});
   }
   for(const [id,v] of Object.entries(PASSIVES))if((p.passives[id]||0)<v.max)all.push({id:'p:'+id,title:v.title,description:v.description});
   all.push({id:'heal',title:'Wildberry Tonic',description:'Restore 40 HP and gain 30 score.'});
   // Fisher–Yates driven by run seed; no repeating cards or reliance on Math.random.
   for(let i=all.length-1;i>0;i--){let j=Math.floor(random()*(i+1));[all[i],all[j]]=[all[j],all[i]];}
   // First upgrades always offer one weapon choice when available.
   const first=all.find(v=>v.id.startsWith('w:'));
   return first?[first,...all.filter(v=>v!==first).slice(0,2)]:all.slice(0,3);
 }
 function enterUpgrade(){
  if(mode!=='playing'||xp<xpNeeded())return false;xp-=xpNeeded();level++;choices=upgradeChoices();mode='upgrade';notify(true);return true;
 }
 function chooseUpgrade(index){
  if(!available()||mode!=='upgrade')return false;const choice=typeof index==='number'?choices[index]:choices.find(c=>c.id===index);
  if(!choice)return false;const id=choice.id;
  if(id.startsWith('w:')){const key=id.slice(2), w=p.weapons.find(v=>v.id===key);if(w)w.level=Math.min(5,w.level+1);else p.weapons.push({id:key,level:1,cd:0});}
  else if(id.startsWith('p:')){const key=id.slice(2);p.passives[key]=Math.min(PASSIVES[key].max,(p.passives[key]||0)+1);if(key==='heart'){p.maxHp+=18;p.hp=Math.min(p.maxHp,p.hp+18)}}
  else if(id==='heal'){p.hp=Math.min(p.maxHp,p.hp+40);score+=30;}
  // Small recovery keeps an arcade-length run forgiving, while enemies scale up.
  p.hp=Math.min(p.maxHp,p.hp+6);choices=[];mode='playing';p.inv=Math.max(.52,p.inv);enterUpgrade();notify(true);return true;
 }
 function addFx(o){if(fx.length>=FX_CAP)return;fx.push(fxPool.acquire({kind:'spark',t:.36,max:.36,x:0,y:0,color:'#f4ddb3',...o}));}
 function addBolt(o){if(projectiles.length>=PROJECTILE_CAP)return false;projectiles.push(projPool.acquire({uid:++uid,age:0,life:3,r:3,hostile:false,damage:1,pierce:0,color:'#b5e4bb',hit:new Set(),...o}));return true;}
 function spawnEnemy(index,close=false,placement=null){
  const def=SURVIVOR_ENEMIES[index];if(!def||!p||enemies.length>=CAP||(index===12&&bossSpawned))return false;
  const angle=placement?.angle??random()*TAU, radius=placement?.radius??(close?80+random()*36:128+random()*72);
  let x=clamp(p.x+Math.cos(angle)*radius,12,WW-12), y=clamp(p.y+Math.sin(angle)*radius*.85,16,WH-12);
  // At corners, clamping can land a spawn directly on a player. Choose an inward angle instead.
  if(Math.hypot(x-p.x,y-p.y)<55){const a=Math.atan2(WH/2-p.y,WW/2-p.x)+(random()-.5)*1.1;x=clamp(p.x+Math.cos(a)*radius,12,WW-12);y=clamp(p.y+Math.sin(a)*radius,12,WH-12);}
  const hp=Math.round(def.hp*(index===12?1:1+(wave-1)*.06+Math.max(0,wave-7)*.035));
  enemies.push({id:def.id,uid:++uid,def,x,y,hp,maxHp:hp,age:0,phase:random()*TAU,dir:survivorDirection(p.x-x,p.y-y),dead:false,slow:0,hit:0,cast:2.3+random()*2.3,attack:0,warning:0,bossPhase:0});
  if(index===12){bossSpawned=true;waveBanner=4.7;addFx({kind:'ring',x,y,color:'#ea9df5',range:50,t:.65,max:.65});}
  return true;
 }
 function moveActor(e,vx,vy,h){e.x=clamp(e.x+vx*h,9,WW-9);e.y=clamp(e.y+vy*h,12,WH-8);}
 function shootAt(e,a,speed,damage,color){return addBolt({x:e.x,y:e.y-5,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:3.6,r:3,hostile:true,damage,color});}
 function damagePlayer(a){
  if(mode!=='playing'||p.inv>0)return false;
  const reduce=1-(p.passives.guard||0)*.08;p.hp=Math.max(0,p.hp-Math.max(1,Math.round(a*reduce)));p.inv=.72;
  addFx({kind:'float',x:p.x,y:p.y-19,text:'-'+Math.max(1,Math.round(a*reduce)),color:'#ffb0a3',t:.65,max:.65});
  if(p.hp<=0)finish(false);return true;
 }
 function dropGem(e){
  const newGem={x:e.x,y:e.y,xp:e.def.xp,kind:'xp',age:0};
  if(gems.length>=GEM_CAP){
     // Preserve experience rather than dropping value at the cap.
     let nearest=gems.find(g=>g.kind==='xp');let d=Infinity;
     for(const g of gems)if(g.kind==='xp'){const dx=g.x-e.x,dy=g.y-e.y,dd=dx*dx+dy*dy;if(dd<d){nearest=g;d=dd}}
     if(nearest)nearest.xp+=newGem.xp;
  }else gems.push(newGem);
  if((kills%18===0||random()<.016)&&gems.length<GEM_CAP)gems.push({x:e.x+4,y:e.y-2,kind:'health',xp:0,age:0});
 }
 function killEnemy(e){
  if(e.dead)return; e.dead=true;kills++;score+=Math.max(10,Math.round(e.def.xp*12))+(e.id==='beholder'?1500:0);
  if(deaths.length<36)deaths.push({id:e.id,x:e.x,y:e.y,dir:e.dir,t:.42});
  dropGem(e);addFx({kind:'burst',x:e.x,y:e.y-7,color:e.id==='beholder'?'#e6a1ef':'#d4bb98',t:.32,max:.32});
  if(e.id==='beholder'){bossDead=true;finish(true);}
 }
 function damageEnemy(e,damage,slow=0){
  if(!e||e.dead||!available()||mode!=='playing')return 0;
  const amt=Math.max(1,Math.round(damage)); e.hp-=amt;e.hit=.14;if(slow)e.slow=Math.max(slow,e.slow);
  if(e.hp<=0)killEnemy(e);
  return amt;
 }
 function nearestEnemy(x,y,range,excluded=null){
  let bestE=null,bestD=range;
  // Reuses upstream exact SpatialHash query, while filtering dead records.
  for(const e of spatial.queryRect(x,y,range)){if(e.dead||excluded?.has(e.uid))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bestD){bestD=d;bestE=e}}
  return bestE;
 }
 function weaponAttack(w,h){
  const def=WEAPONS[w.id], a=weaponStats(w,p);w.cd-=h;
  if(def.kind==='orbit'){
    // OrbitShard level scaling and evenly spaced angle adapted from upstream.
    const n=Math.min(10,def.count+Math.floor((w.level-1)/2)+(a.evolved?2:0)), radius=a.range;
    if(w.cd<=0){w.cd=a.cooldown;for(let i=0;i<n;i++){const angle=time*2.5+i*TAU/n;const x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius*.72;for(const e of spatial.queryRect(x,y,14))if(!e.dead&&Math.hypot(e.x-x,e.y-y)<e.def.r+6)damageEnemy(e,a.damage);}}
    return;
  }
  if(w.cd>0)return;
  const target=nearestEnemy(p.x,p.y,a.range);if(!target){w.cd=.12;return;}
  w.cd=a.cooldown;
  switch(def.kind){
   case 'bolt':{
    // Adapted _fireProjectile(): closest aim + symmetrical level-scaled spread.
    const count=def.count+Math.floor((w.level-1)/2)+(a.evolved?1:0),ang=Math.atan2(target.y-p.y,target.x-p.x);
    const spread=(a.evolved?19:13)*Math.PI/180;
    for(let i=0;i<count;i++){
      let t=ang+(i-(count-1)/2)*spread;addBolt({x:p.x,y:p.y-6,vx:Math.cos(t)*126,vy:Math.sin(t)*126,life:1.8,r:def.pierce?2:3,damage:a.damage,color:def.color,pierce:def.pierce?(a.evolved?4:2):0});
    }
    p.attack=.21;p.dir=survivorDirection(target.x-p.x,target.y-p.y,p.dir);break;
   }
   case 'sword':{
    const angle=Math.atan2(target.y-p.y,target.x-p.x),wide=a.evolved?TAU:Math.PI*1.25;
    for(const e of spatial.queryRect(p.x,p.y,a.range))if(!e.dead){let d=dist(e,p),b=Math.atan2(e.y-p.y,e.x-p.x),diff=Math.abs(Math.atan2(Math.sin(b-angle),Math.cos(b-angle)));if(d<=a.range+e.def.r&&diff<=wide/2)damageEnemy(e,a.damage);}
    addFx({kind:'slash',x:p.x,y:p.y-5,angle,wide,range:a.range,color:def.color,t:.23,max:.23});p.attack=.25;p.dir=survivorDirection(target.x-p.x,target.y-p.y,p.dir);break;
   }
   case 'nova':{
    for(const e of spatial.queryRect(p.x,p.y,a.range))if(!e.dead&&dist(p,e)<a.range+e.def.r)damageEnemy(e,a.damage,a.evolved?3:1.5);
    addFx({kind:'ring',x:p.x,y:p.y,range:a.range,color:def.color,t:.45,max:.45});break;
   }
   case 'chain':{
    // Adapted upstream _fireInstant chain extension: Set prevents duplicate
    // strikes, each next hop finds a nearby foe using the spatial broad phase.
    const hit=new Set();let current=target,origin={x:p.x,y:p.y-7};const count=def.count+Math.floor(w.level/2)+(a.evolved?2:0);
    for(let i=0;i<count&&current;i++){
      hit.add(current.uid);damageEnemy(current,a.damage*Math.pow(.87,i));addFx({kind:'lightning',x:origin.x,y:origin.y,x2:current.x,y2:current.y-6,color:def.color,t:.22,max:.22});
      origin=current;current=nearestEnemy(current.x,current.y,a.range*.6,hit);
    }break;
   }
  }
 }
 function addHazard(e,r,damage,delay=.9){
  if(hazards.length>=25)return;
  hazards.push({x:e.x,y:e.y,r,damage,t:delay,max:delay,active:false});e.attack=.45;
 }
 function updateEnemy(e,dt){
  if(e.dead)return;e.age+=dt;e.cast-=dt;e.hit=Math.max(0,e.hit-dt);e.attack=Math.max(0,e.attack-dt);e.slow=Math.max(0,e.slow-dt);
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,angle=Math.atan2(dy,dx),u=dx/d,v=dy/d;
  let speed=e.def.speed*(e.slow>0?.58:1),mx=u,my=v;let move=true;
  const beat=e.age+e.phase;
  switch(e.def.behavior){
   case 'tank': speed*=.92;break;
   case 'hop':speed*=.18+Math.max(0,Math.sin(beat*4.4))*1.7;break;
   case 'sway':{const a=Math.sin(beat*5)*.88;mx=Math.cos(angle+a);my=Math.sin(angle+a);break;}
   case 'phase': speed*=.62+.7*Math.abs(Math.sin(beat*1.7));break;
   case 'dash':{
     if(e.warning>0){e.warning-=dt;speed=0;if(e.warning<=0){e.charge=.44;e.angle=angle;e.attack=.44;}}
     else if(e.charge>0){e.charge-=dt;speed*=2.6;mx=Math.cos(e.angle);my=Math.sin(e.angle);}
     else if(d<77&&e.cast<=0){e.cast=3.2+random();e.warning=.48;speed=0;}
     break;
   }
   case 'pounce':{
     if(d<70&&e.cast<=0){e.cast=2.8;e.pounce=.38;e.angle=angle;e.attack=.38;}
     if(e.pounce>0){e.pounce-=dt;mx=Math.cos(e.angle);my=Math.sin(e.angle);speed=82;} break;
   }
   case 'flank':{let a=.54*Math.sin(beat*.8)+(e.uid%2?+.39:-.39);if(d<29)a*=.25;mx=Math.cos(angle+a);my=Math.sin(angle+a);speed*=1.05;break;}
   case 'archer':case 'mage':{
     const desired=e.def.behavior==='archer'?67:94;
     if(d<desired-14){mx=-u;my=-v;speed*=.8}else if(d<desired+10){mx=-v*(e.uid%2?1:-1);my=u*(e.uid%2?1:-1);speed*=.35;}
     if(e.cast<=0&&d<170){
       e.cast=e.def.behavior==='archer'?3.5:4.2;e.attack=.38;
       if(e.def.behavior==='archer')shootAt(e,angle,63,e.def.damage,'#f6ab79');
       else for(const i of [-1,0,1])shootAt(e,angle+i*.24,53,e.def.damage,'#bda7ee');
     }break;
   }
   case 'root':
    if(d<52){speed=0;if(e.cast<=0){e.cast=4.4;addHazard(e,34,e.def.damage,1.05)}}break;
   case 'stomp':
    if(d<43&&e.cast<=0){e.cast=4.2;addHazard(e,38,e.def.damage,.82);e.warning=.82}
    if(e.warning>0){e.warning-=dt;speed=0;}break;
   case 'boss':{
     const phase=e.hp/e.maxHp<.5?2:1;
     if(d<73){mx=-u*.5-v*.5;my=-v*.5+u*.5;speed*=.7;}
     if(e.cast<=0){e.cast=phase===2?2.4:3.4;e.attack=.58;e.bossPhase++;
       if(e.bossPhase%2===0){for(let i=0;i<(phase===2?12:9);i++)shootAt(e,i*TAU/(phase===2?12:9)+beat,44+phase*5,12,'#f2a0db')}
       else{for(const i of [-2,-1,0,1,2])shootAt(e,angle+i*.15,64,14,'#f8c17f');if(phase===2)addHazard(e,49,18,1)}
       if(e.bossPhase%3===0&&enemies.length<CAP-3)for(let i=0;i<3;i++)spawnEnemy(9,false);
     }break;
   }
  }
  // Light separation keeps hordes readable without O(n²). Reused uniform grid.
  // Query subset bounded by a low local cap to keep dense late waves stable.
  let n=0,ax=0,ay=0;for(const s of spatial.queryRect(e.x,e.y,e.def.r+8)){
    if(s===e||s.dead||n>=6)continue;const sx=e.x-s.x,sy=e.y-s.y,dd=Math.hypot(sx,sy)||.1,r=e.def.r+s.def.r;
    if(dd<r){ax+=sx/dd*(r-dd)/r;ay+=sy/dd*(r-dd)/r;n++;}
  }
  if(move){const vvX=mx*speed+ax*16,vvY=my*speed+ay*16;moveActor(e,vvX,vvY,dt);if(Math.hypot(vvX,vvY)>.2)e.dir=survivorDirection(vvX,vvY,e.dir);e.moving=Math.hypot(vvX,vvY)>2;}
  if(dist(e,p)<e.def.r+6){if(damagePlayer(e.def.damage))e.attack=.26;}
 }
 function updateProjectiles(dt){
   for(let i=projectiles.length-1;i>=0;i--){const b=projectiles[i];b.age+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt;
    let remove=b.age>=b.life||b.x<0||b.y<0||b.x>WW||b.y>WH;
    if(!remove&&b.hostile){if(Math.hypot(p.x-b.x,p.y-6-b.y)<b.r+5){damagePlayer(b.damage);remove=true;}}
    if(!remove&&!b.hostile)for(const e of spatial.queryRect(b.x,b.y,21)){if(e.dead||b.hit.has(e.uid))continue;
       if(Math.hypot(e.x-b.x,e.y-6-b.y)<e.def.r+b.r){b.hit.add(e.uid);damageEnemy(e,b.damage);addFx({kind:'burst',x:b.x,y:b.y,color:b.color,t:.17,max:.17});if(b.pierce<=0){remove=true;break}b.pierce--;}
    }
    if(remove){projectiles.splice(i,1);projPool.release(b);}
   }
 }
 function collectGems(dt){
  const magnet=38*(1+(p.passives.magnet||0)*.18);
  for(let i=gems.length-1;i>=0;i--){const g=gems[i];g.age+=dt;
   const d=dist(g,p);if(d<magnet){const t=Math.min(1,dt*(g.age<.4?5:8));g.x+=(p.x-g.x)*t;g.y+=(p.y-g.y)*t;}
   if(d<8){
     if(g.kind==='xp'){xp+=g.xp;score+=g.xp;}
     else{p.hp=Math.min(p.maxHp,p.hp+18);addFx({kind:'float',x:p.x,y:p.y-19,text:'+18',color:'#abe995',t:.6,max:.6});}
     gems.splice(i,1);
   }
  }
 }
 function step(dt,move){
  if(mode!=='playing')return;time+=dt;waveBanner=Math.max(0,waveBanner-dt);p.inv=Math.max(0,p.inv-dt);p.attack=Math.max(0,p.attack-dt);
  let desired=Math.min(13,Math.floor(time/waveSeconds)+1);
  if(desired>wave){wave=desired;waveBanner=3.3;score+=wave*30;
    if(wave===13){
      // Guarantee the final boss even if normal foes reached cap: retire the
      // most distant regular enemy (without XP or score) to free one slot.
      if(enemies.length>=CAP){let far=0;for(let i=1;i<enemies.length;i++)if(dist(enemies[i],p)>dist(enemies[far],p))far=i;enemies.splice(far,1);}
      spawnEnemy(12,true);
    }else {
      spawnEnemy(wave-1,true);spawnEnemy(wave-1,false);
    }
  }
  if(wave===13&&!bossSpawned&&enemies.length<CAP)spawnEnemy(12,true);
  const speed=69*(1+(p.passives.swift||0)*.08);moveActor(p,move.x*speed,move.y*speed,dt);p.moving=Math.hypot(move.x,move.y)>.12;if(p.moving)p.dir=survivorDirection(move.x,move.y,p.dir);
  spawnClock-=dt;
  if(spawnClock<=0&&enemies.length<CAP){
    // Escalating spawn density, with named type introduced each wave and older
    // threats retained. Final boss keeps a manageable escort.
    const maxType=Math.min(11,wave-1), roll=random();
    let i=roll<.55?maxType:Math.floor(random()*(maxType+1));
    if(wave===13)i=roll<.38?0:roll<.7?8:Math.floor(random()*12);
    spawnEnemy(i);
    spawnClock=wave===13?.44:Math.max(.16,.78-wave*.049);
    if(wave>=3&&wave<13&&random()<(wave>=9?.52:.38)&&enemies.length<CAP)spawnEnemy(Math.floor(random()*(maxType+1)));
  }
  // Periodic packs/rings produce the characteristic horde pressure rather
  // than relying solely on single enemies from random sides. Lower waves
  // introduce modest packs; later waves squeeze running paths from all sides.
  // Burst admission obeys the same hard live-entity cap.
  burstClock-=dt;
  if(burstClock<=0){
    const count=Math.min(CAP-enemies.length,wave===13?12:Math.min(24,4+Math.floor(wave*1.55)));
    const a=random()*TAU, ring=wave>=4&&random()<.68;
    for(let i=0;i<count;i++){
      const angle=ring?a+i*TAU/count+(random()-.5)*.12:a+(i-(count-1)/2)*.18;
      const radius=(ring?108:145)+random()*37;
      const kind=wave===13?(random()<.52?0:random()<.7?8:Math.floor(random()*12)):random()<.65?wave-1:Math.floor(random()*wave);
      spawnEnemy(kind,false,{angle,radius});
    }
    burstClock=wave===13?7:Math.max(6.5,15-wave*.7);
  }
  spatial.insertAll(enemies);for(const e of enemies){if(mode!=='playing')break;updateEnemy(e,dt);}
  if(mode!=='playing')return;
  // Refresh index after actual movement before checking weapons and projectiles.
  spatial.insertAll(enemies);
  for(const w of p.weapons){if(mode!=='playing')break;weaponAttack(w,dt);}
  if(mode!=='playing')return;
  updateProjectiles(dt);
  if(mode!=='playing')return;
  for(let i=hazards.length-1;i>=0;i--){const h=hazards[i];h.t-=dt;if(!h.active&&h.t<=0){h.active=true;h.t=.27;h.max=.27;if(dist(h,p)<h.r)damagePlayer(h.damage);}else if(h.active&&h.t<=0)hazards.splice(i,1);}
  if(mode!=='playing')return;
  enemies=enemies.filter(e=>!e.dead);
  collectGems(dt);
  // A continuous trickle of score rewards survival rather than only kills.
  clock+=dt;while(clock>=1){clock-=1;score+=1;}
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t-=dt;if(f.kind==='float')f.y-=12*dt;if(f.t<=0){fx.splice(i,1);fxPool.release(f)}}
  for(let i=deaths.length-1;i>=0;i--){deaths[i].t-=dt;if(deaths[i].t<=0)deaths.splice(i,1);}
  if(bossDead&&mode==='playing')finish(true);else enterUpgrade();
 }
 function update(dt,input={}){
  if(!available())return getState();
  const delta=clamp(Number(dt)||0,0,.15);
  if(mode==='title'){attractTime+=delta;return getState();}
  if(mode!=='playing'||!p)return getState();
  let t=delta, move=survivorMoveInput(input);
  while(t>1e-7&&mode==='playing'){const h=Math.min(t,MAX_STEP);step(h,move);t-=h}
  notify();return getState();
 }
 function drawTile(c,id,x,y,scale=1){if(!terrainAtlas||typeof art.drawArcadeTile!=='function')return false;return art.drawArcadeTile(c,terrainAtlas,{id,x,y,scale});}
 function groundTile(c,x,y,xx,yy){
   const noise=((x*17+y*23)^((x+y)*31))>>>0;
   // A winding crossing recalls the Wild Lands; a weathered shrine at its
   // centre and three small crypt pockets break up the forest floor.
   const roadA=Math.abs(y-(WH*.48+Math.sin(x*.015)*42))<17;
   const roadB=Math.abs(x-(WW*.49+Math.sin(y*.019)*34))<13;
   const chapel=Math.hypot(x-WW*.50,y-WH*.50)<59;
   const grv=(x<225&&y<160)||(x>WW-225&&y<160)||(x>WW-250&&y>WH-170);
   let id=chapel?(noise%3?'paving':'paving2'):(roadA||roadB?'path':['grass','grass2','grass3'][noise%3]);
   if(drawTile(c,id,xx,yy)){if(grv&&noise%5===0)drawTile(c,'moss_stones',xx,yy);return;}
   c.fillStyle=chapel?'#38463f':roadA||roadB?'#465442':['#18292b','#223b32','#233d35','#203a31'][noise%4];c.fillRect(px(xx),px(yy),16,16);
   if(noise%6===0){c.fillStyle='#304a3c';c.fillRect(px(xx+3),px(yy+11),2,1);}
 }
 function createGroundCache(){
   // Cache opaque native 16px terrain once per run and atlas arrival; the
   // cabinet redraws only the 384×216 crop. No browser globals at module import.
   let off;
   try{if(typeof OffscreenCanvas!=='undefined')off=new OffscreenCanvas(WW,WH);else if(canvas?.ownerDocument?.createElement){off=canvas.ownerDocument.createElement('canvas');off.width=WW;off.height=WH}}
   catch{return null}
   if(!off)return null;let cc=off.getContext?.('2d');if(!cc)return null;
   cc.imageSmoothingEnabled=false;for(let y=0;y<WH;y+=16)for(let x=0;x<WW;x+=16)groundTile(cc,x,y,x,y);
   // Muted scenery makes high-key micro sprites readable, but keeps the
   // explicitly authored green Wildbound turf, blue stones and tan trails.
   cc.fillStyle='rgba(22,31,37,.16)';cc.fillRect(0,0,WW,WH);
   return off;
 }
 function background(c,cx,cy){
   c.fillStyle='#17262b';c.fillRect(0,0,SURVIVOR_WIDTH,SURVIVOR_HEIGHT);
   if(!groundCache)groundCache=createGroundCache();
   if(groundCache)c.drawImage(groundCache,cx,cy,SURVIVOR_WIDTH,SURVIVOR_HEIGHT,0,0,SURVIVOR_WIDTH,SURVIVOR_HEIGHT);
   else {
     const tx0=Math.floor(cx/16)*16,ty0=Math.floor(cy/16)*16;
     for(let y=ty0;y<cy+SURVIVOR_HEIGHT;y+=16)for(let x=tx0;x<cx+SURVIVOR_WIDTH;x+=16)groundTile(c,x,y,x-cx,y-cy);
   }
   // Native-inspired flora, pine clusters and crystals. Decorations are quiet
   // background landmarks rather than collision traps; solid map edge only.
   for(const v of terrain){if(v.x<cx-28||v.x>cx+SURVIVOR_WIDTH+28||v.y<cy-28||v.y>cy+SURVIVOR_HEIGHT+28)continue;
    const x=px(v.x-cx),y=px(v.y-cy);
    if(v.k<5){
      if(v.k<=2&&drawTile(c,v.k===2?'flowers':'sprigs',x-7,y-11))continue;
      c.fillStyle=v.k===0?'#305047':v.k===1?'#293f3a':v.k===2?'#526548':'#263936';c.fillRect(x,y,2,1);if(v.k<3){c.fillRect(x+1,y-2,1,2);c.fillRect(x-1,y-1,1,1);}
    }else {
      const id=v.k===5?'gravestone':v.k===6?(v.variant%2===0?'pine':'tree'):'crystal';
      if(id==='tree'||id==='pine'){
        if(drawTile(c,id,x-16,y-29,2)||drawTile(c,'tree',x-16,y-29,2))continue;
      }else if(drawTile(c,id,x-8,y-10)||drawTile(c,v.k===7?'shrine':'gravestone',x-8,y-10))continue;
      if(v.k===5){c.fillStyle='#253638';c.fillRect(x-3,y-9,7,9);c.fillRect(x-2,y-10,5,2);c.fillStyle='#36494a';c.fillRect(x-2,y-7,5,1);c.fillRect(x-1,y-5,3,1);}
      else{c.fillStyle='#283e38';c.fillRect(x-4,y-4,9,4);c.fillRect(x-2,y-7,5,3);c.fillStyle='#34483e';c.fillRect(x-2,y-5,2,2);}
    }
   }
   if(cx<WW/2&&cx+SURVIVOR_WIDTH>WW/2&&cy<WH/2&&cy+SURVIVOR_HEIGHT>WH/2)drawTile(c,'shrine',WW/2-cx-8,WH/2-cy-8);
   c.strokeStyle='#5a6050';c.lineWidth=2;c.strokeRect(px(-cx)+2,px(-cy)+2,WW-4,WH-4);
 }
 function fallbackSprite(c,id,x,y,flash){
   const hero=id==='hero'; c.fillStyle=flash?'#fff3cc':hero?'#b6ca93':'#ab8d8a';c.fillRect(px(x)-3,px(y)-11,7,8);
   c.fillStyle=hero?'#edc5a4':'#cdbda7';c.fillRect(px(x)-2,px(y)-15,5,4);
   c.fillStyle='#1d2532';c.fillRect(px(x)-3,px(y)-3,2,3);c.fillRect(px(x)+2,px(y)-3,2,3);
 }
 function drawSprite(c,id,x,y,dir,action,frame,scale=1,flash=false){
   if(atlas&&typeof art.drawArcadeSprite==='function'&&art.drawArcadeSprite(c,atlas,{id,x:px(x),y:px(y),direction:dir,action,frame,scale,flash}))return;
   fallbackSprite(c,id,x,y,flash);
 }
 function ring(c,x,y,r,color,width=1){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(px(x),px(y),Math.max(1,r),Math.max(1,r*.76),0,0,TAU);c.stroke();
 }
 function drawGame(c){
  if(!p)return;const cx=px(clamp(p.x-SURVIVOR_WIDTH*.5,0,WW-SURVIVOR_WIDTH)),cy=px(clamp(p.y-SURVIVOR_HEIGHT*.5,0,WH-SURVIVOR_HEIGHT));
  background(c,cx,cy);
  const onscreen=(o,m=40)=>o.x>=cx-m&&o.x<=cx+SURVIVOR_WIDTH+m&&o.y>=cy-m&&o.y<=cy+SURVIVOR_HEIGHT+m;
  for(const h of hazards){if(!onscreen(h,50))continue;ring(c,h.x-cx,h.y-cy,h.r,h.active?'#f9cd8b':Math.floor(time*8)%2?'#c87970':'#774548',h.active?3:1);}
  for(const g of gems){if(!onscreen(g,8))continue;const x=px(g.x-cx),y=px(g.y-cy);if(g.kind==='xp'){
     c.fillStyle=g.xp>=5?'#d4a5ed':'#6fcbbb';c.fillRect(x-1,y-3,3,6);c.fillRect(x-2,y-2,5,4);c.fillStyle='#effac7';c.fillRect(x-1,y-3,1,2);
   }else{c.fillStyle='#d48c71';c.fillRect(x-2,y-3,5,6);c.fillStyle='#f9dcaf';c.fillRect(x-1,y-1,3,1);c.fillRect(x,y-2,1,3);}
  }
  for(const w of p.weapons)if(WEAPONS[w.id].kind==='orbit'){
    const a=weaponStats(w,p),n=Math.min(10,WEAPONS[w.id].count+Math.floor((w.level-1)/2)+(a.evolved?2:0));
    for(let i=0;i<n;i++){const an=time*2.5+i*TAU/n,x=px(p.x-cx+Math.cos(an)*a.range),y=px(p.y-cy+Math.sin(an)*a.range*.72);c.fillStyle='#6a487d';c.fillRect(x-3,y-3,7,7);c.fillStyle='#e4baf3';c.fillRect(x-2,y-2,5,5);c.fillStyle='#fff3cb';c.fillRect(x-1,y-2,2,2);}
  }
  for(const d of deaths)if(onscreen(d))drawSprite(c,d.id,d.x-cx,d.y-cy,d.dir,'death',clamp(Math.floor((.42-d.t)/.105),0,3),d.id==='beholder'?2:1);
  const actors=[...enemies.filter(e=>!e.dead&&onscreen(e)),{...p,id:'hero',hero:true}].sort((a,b)=>a.y-b.y);
  for(const e of actors){
    const x=e.x-cx,y=e.y-cy; const boss=e.id==='beholder';
    if(e.warning>0){ring(c,x,y,e.def?.r+8||18,'#e6a476',1);}
    if(!e.hero){const appear=clamp(e.age/.32,0.22,1);c.globalAlpha=appear*(e.id==='ghost'?.63+.28*Math.abs(Math.sin(e.age*2+e.phase)):1);if(e.age<.32)ring(c,x,y,e.def.r+3+e.age*7,'#78988b',1);}
    if(e.hero&&p.inv>0&&Math.floor(time*12)%2)c.globalAlpha=.45;
    c.fillStyle='#101c20';c.fillRect(px(x)-(boss?9:5),px(y)-1,boss?19:11,boss?3:2);
    const action=e.attack>0?'attack':e.moving?'walk':'idle',frame=Math.floor(time*(action==='idle'?3:8)+(e.phase||0))%4;
    drawSprite(c,e.id,x,y,e.dir,action,frame,boss?2:1,e.hit>0);
    c.globalAlpha=1;
    if(!e.hero&&!boss&&e.hp<e.maxHp&&e.hit>0){c.fillStyle='#38232a';c.fillRect(px(x)-7,px(y)-23,14,2);c.fillStyle='#d5a08a';c.fillRect(px(x)-7,px(y)-23,Math.max(1,Math.floor(14*e.hp/e.maxHp)),2);}
  }
  for(const b of projectiles){if(!onscreen(b,8))continue;const x=px(b.x-cx),y=px(b.y-cy);c.fillStyle=b.color;c.fillRect(x-2,y-1,5,3);c.fillRect(x-1,y-2,3,5);c.fillStyle='#fff3ca';c.fillRect(x,y,1,1);}
  for(const f of fx){if(!onscreen(f,140))continue;const x=f.x-cx,y=f.y-cy,progress=1-f.t/f.max;c.globalAlpha=Math.min(1,f.t/f.max*2);c.strokeStyle=f.color;c.fillStyle=f.color;
    if(f.kind==='float'){pixText(c,f.text,x,y,f.color,1,'center');}
    else if(f.kind==='ring'){ring(c,x,y,f.range*(.3+.7*progress),f.color,2);}
    else if(f.kind==='slash'){c.lineWidth=3;c.beginPath();c.arc(x,y,f.range*.86,f.angle-f.wide*.5,f.angle+f.wide*.5);c.stroke();c.lineWidth=1;}
    else if(f.kind==='lightning'){c.lineWidth=2;c.beginPath();c.moveTo(px(x),px(y));c.lineTo(px((x+f.x2-cx)/2+6),px((y+f.y2-cy)/2-7));c.lineTo(px(f.x2-cx),px(f.y2-cy));c.stroke();}
    else{for(let i=0;i<4;i++){const a=i*TAU/4+progress*2;c.fillRect(px(x+Math.cos(a)*(2+progress*9)),px(y+Math.sin(a)*(2+progress*9)),2,2)}}
    c.globalAlpha=1;
  }
  if(p.inv>0){c.strokeStyle='#b16e65';c.lineWidth=1;c.strokeRect(.5,.5,SURVIVOR_WIDTH-1,SURVIVOR_HEIGHT-1);}
 }
 function panel(c,x,y,w,h,fill='#14232b',edge='#456061'){
   c.fillStyle=fill;c.fillRect(x,y,w,h);c.fillStyle=edge;c.fillRect(x,y,w,1);c.fillRect(x,y+h-1,w,1);c.fillRect(x,y,1,h);c.fillRect(x+w-1,y,1,h);
 }
 function bar(c,x,y,w,h,ratio,fg,bg){c.fillStyle=bg;c.fillRect(x,y,w,h);c.fillStyle=fg;c.fillRect(x,y,Math.max(0,Math.floor(w*clamp(ratio,0,1))),h);}
 function hud(c){
  c.fillStyle='#111e24';c.fillRect(0,0,SURVIVOR_WIDTH,31);
  pixText(c,'HP',7,5,'#f0b1aa');bar(c,21,5,63,7,p.hp/p.maxHp,'#dc827c','#50363b');pixText(c,Math.ceil(p.hp)+'/'+p.maxHp,91,5,'#f9e0cd');
  pixText(c,fmtTime(time),SURVIVOR_WIDTH/2,3,'#f0d59d',2,'center');
  pixText(c,'WAVE '+String(wave).padStart(2,'0')+'/13',SURVIVOR_WIDTH-7,5,'#dfcba0',1,'right');
  pixText(c,'LV '+level,7,17,'#bddfb1');bar(c,43,17,113,6,xp/xpNeeded(),'#96d6ac','#2d4c45');pixText(c,'XP '+xp+'/'+xpNeeded(),162,17,'#b6ceac');
  pixText(c,'SCORE '+score,SURVIVOR_WIDTH-7,17,'#f0d59d',1,'right');
  if(wave===13){const boss=enemies.find(e=>e.id==='beholder'&&!e.dead);if(boss){bar(c,54,24,276,3,boss.hp/boss.maxHp,'#ca88e0','#3f304a');}}
  c.fillStyle='#111e24';c.fillRect(0,SURVIVOR_HEIGHT-12,SURVIVOR_WIDTH,12);
  let x=6;for(const w of p.weapons){const d=WEAPONS[w.id];c.fillStyle=d.color;c.fillRect(x,205,5,6);pixText(c,w.id.toUpperCase().slice(0,3)+' '+w.level,x+7,207,d.color);x+=48;}
  pixText(c,'KILLS '+kills,SURVIVOR_WIDTH-6,207,'#9fbda7',1,'right');
  if(waveBanner>0&&mode==='playing'){
   c.globalAlpha=Math.min(1,waveBanner/.45);panel(c,58,43,268,20,'#17232b','#b49c6a');pixText(c,(wave===13?'BOSS: ':'WAVE '+wave+': ')+SURVIVOR_ENEMIES[wave-1].title,192,49,'#f2d69c',1,'center');c.globalAlpha=1;
  }
 }
 function drawAttract(c){
   const t=Math.floor(attractTime*4)%4; // host-driven cabinet attract animation
   background(c,WW/2-SURVIVOR_WIDTH/2,WH/2-SURVIVOR_HEIGHT/2);
   c.fillStyle='rgba(10,13,22,.58)';c.fillRect(0,0,384,216);
   panel(c,15,15,354,186,'#171c2d','#8b8d74');
   pixText(c,"FELIX'S ARCADE",192,25,'#a6c2bc',1,'center');
   pixText(c,'MIDNIGHT',192,39,'#ffdfa0',3,'center');pixText(c,'HUNT',192,66,'#f1b8a0',3,'center');
   drawSprite(c,'skeleton',84,122,6,'idle',t,2);drawSprite(c,'hero',192,125,0,'idle',t,2);drawSprite(c,'beholder',303,122,2,'idle',t,2);
   pixText(c,'13 WAVES - SURVIVE UNTIL DAWN',192,137,'#d8e6bc',1,'center');
   pixText(c,'MOVE - WEAPONS ATTACK AUTOMATICALLY',192,150,'#a4c6c0',1,'center');
   pixText(c,'PRESS START',192,168,Math.floor(attractTime*2)%2?'#c78a64':'#ffc77f',2,'center');
   pixText(c,'HIGH SCORE '+high,192,190,'#ddceac',1,'center');
   if(spriteError)pixText(c,'SPRITE LOAD FAILED',192,208,'#e9a899',1,'center');
 }
 function draw(){
   if(!available()||!ctx)return false;
   const c=ctx;c.imageSmoothingEnabled=false;c.globalAlpha=1;
   if(mode==='title'||!p){drawAttract(c);return true}
   drawGame(c);hud(c);
   if(mode!=='playing'){
     c.fillStyle='rgba(8,12,19,.70)';c.fillRect(0,31,384,173);
     if(mode==='upgrade'){
       // Actual selectable cards are also accessible from the cabinet DOM.
       panel(c,13,43,358,145,'#16242d','#88b6a3');
       pixText(c,'LEVEL '+level+' - CHOOSE YOUR GIFT',192,50,'#f6e1b6',1,'center');
       choices.forEach((choice,i)=>{panel(c,25,65+i*37,334,31,'#21363b','#4e776d');pixText(c,(i+1)+'. '+choice.title,32,70+i*37,'#f4d89e');
         const line=choice.description.toUpperCase();const split=line.length>50?line.lastIndexOf(' ',50):line.length;
         pixText(c,line.slice(0,split),32,81+i*37,'#c0dcbd');if(split<line.length)pixText(c,line.slice(split+1),32,89+i*37,'#c0dcbd');});
     }else{
       panel(c,58,58,268,112,'#16242d','#9d9c76');
       pixText(c,mode==='paused'?'PAUSED':mode==='lost'?'GAME OVER':'DAWN BREAKS',192,68,mode==='lost'?'#f3aa99':'#ffe6ad',3,'center');
       pixText(c,mode==='paused'?'TAKE YOUR TIME':mode==='won'?'THE MIDNIGHT EYE IS DEFEATED':'THE WILDS CLAIMED ANOTHER',192,98,'#c8d9c0',1,'center');
       pixText(c,'SCORE '+score+'   TIME '+fmtTime(time),192,113,'#e2cfa2',1,'center');
       pixText(c,'HIGH SCORE '+high,192,127,'#bde4b8',1,'center');
       pixText(c,mode==='paused'?'START - RESUME':'START - PLAY AGAIN',192,148,'#f9cf8e',1,'center');
     }
   }
   return true;
 }
 function dispose(){if(disposed)return false;disposed=true;recycle();enemies=[];gems=[];projectiles=[];hazards=[];fx=[];deaths=[];choices=[];spatial.clear();projPool.clear();fxPool.clear();ctx=null;atlas=null;terrainAtlas=null;groundCache=null;return true;}
 // Copy-only diagnostic snapshot helps deterministic gameplay tests and does
 // not allow the cabinet or tests to mutate physics internals.
 function inspect(){return {state:getState(),player:p?{x:p.x,y:p.y,moving:p.moving,dir:p.dir,inv:p.inv}:null,enemies:enemies.filter(e=>!e.dead).map(e=>({id:e.id,uid:e.uid,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,behavior:e.def.behavior})),gems:gems.map(g=>({...g})),projectiles:projectiles.map(b=>({x:b.x,y:b.y,vx:b.vx,vy:b.vy,hostile:b.hostile})),hazards:hazards.map(h=>({...h})),counts:{enemies:enemies.length,gems:gems.length,projectiles:projectiles.length,hazards:hazards.length,effects:fx.length},waveSeconds,disposed,assets:{sprites:!!atlas,terrain:!!terrainAtlas},upstream:UPSTREAM_STAT_NOTE};}
 notify(true);
 return Object.freeze({update,draw,start,restart,chooseUpgrade,setPaused,dispose,getState,inspect,assetsReady});
}
