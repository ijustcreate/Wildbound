import {huntContactRadius,clipHuntBodyMotion} from './felix-arcade-survivor-body.mjs';
import {huntZombieVariant,huntZombieDef,huntRunnerSteer,HUNT_BLOAT_FUSE,HUNT_BLOAT_RADIUS,HUNT_SLIME_TRAIL_TIME,huntPoisonApply,huntPoisonStep,huntPoisonHazard,validHuntZombieVariant,validHuntPoison,drawHuntZombieVariant,drawHuntPoisonActor,drawHuntPoisonPool} from './felix-arcade-survivor-zombies.mjs';
import {huntUpgradeCardRect} from './felix-arcade-survivor-upgrade-ui.mjs';
import {huntPressure} from './felix-arcade-survivor-pressure.mjs';
import {huntOpeningPhase,huntOpeningTarget,huntOpeningKind,huntSpawnIntensity} from './felix-arcade-survivor-opening.mjs';
import {drawHuntRat,huntRatSteering} from './felix-arcade-survivor-rat.mjs';
import {drawHuntEmber,drawHuntEmberImpact} from './felix-arcade-survivor-ember.mjs';
import {drawHuntLightning,huntStormCounts,huntStormPrimaryTargets} from './felix-arcade-survivor-lightning.mjs';
import {drawHuntLanternGlow} from './felix-arcade-survivor-lantern.mjs';
// Midnight Hunt â€” the local, host-driven cabinet game for Felix's Arcade.
// Broad phase and pool classes vendored under MIT; weapon level scaling /
// spread and chain-hit algorithms adapted from upstream weapons.js. Provenance:
// https://github.com/ricardo-foundry/canvas-vampire-survivors/tree/e616704889e57efc9c1f49098786a95c364008d3
// See docs/licenses/FELIX-ARCADE-SURVIVOR-MIT.txt and FELIX-ARCADE-SURVIVOR.md.
import {SpatialHash,Pool} from './felix-arcade-survivor-broadphase.mjs';
import {HUNT_ELITE_WAVES,huntEliteProfile,huntEliteHp,huntDeathDuration,drawHuntDeath,drawHuntBow,drawHuntRootFoot,drawHuntArrow} from './felix-arcade-survivor-bosses.mjs';
import * as art from './felix-arcade-sprite-art.mjs';
import {drawMidnightHuntTitle} from './felix-arcade-survivor-title.mjs';
import {huntEnemyTactics,huntPursuit,huntArcherSteer,huntSkeletonGear,huntSkeletonHp,huntMeleeDamage,validHuntSkeletonGear} from './felix-arcade-survivor-tactics.mjs';
import {drawHuntEquippedHero,HUNT_GEAR_WEAPONS} from './felix-arcade-survivor-gear.mjs';
import {drawHuntSkeletonGear} from './felix-arcade-survivor-skeleton-gear.mjs';
import {HUNT_WEB,huntWebDuration,applyHuntWebRoot,tickHuntWeb,validHuntWeb,drawHuntWebWarning,drawHuntWebProjectile,drawHuntWebSnare,drawHuntWebSplat} from './felix-arcade-survivor-web.mjs';
import {createFlamePath,validFlamePath,flamePathStats,drawFlamePatch,drawHuntArea} from './felix-arcade-survivor-effects.mjs';
import {drawSurvivorIcon} from './felix-arcade-survivor-icons.mjs';
import {survivorLayout,survivorPathAt} from './felix-arcade-survivor-layout.mjs';
import {huntKeyDrop} from './felix-arcade-survivor-key-drop.mjs';
import {HUNT_ZONE_RADIUS,HUNT_ZONE_DURATION,HUNT_ZONE_HALF,huntZoneContains,huntZoneGuardianKind,drawHuntControlZone,drawHuntZoneEdge} from './felix-arcade-survivor-objectives.mjs';
import {huntWallHit,huntWallClear,huntWallDepth,huntShotActorHit,huntWallContact,huntNearbyWallBreach,damageHuntWall,exportHuntWallDamage,restoreHuntWallDamage} from './felix-arcade-survivor-building-collision.mjs';
import {HUNT_WORLD_WIDTH,HUNT_WORLD_HEIGHT,huntClimate,huntDecorTile,huntGroundFlowerAllowed,huntWater,huntBuildings,huntInside,huntSolid,huntDoorRoute,huntLocalTypes,paintHuntGround,paintHuntHouseBase,paintHuntHouseTop,huntHouseDepthSubjects,paintHuntWaterActor} from './felix-arcade-survivor-world.mjs';

import {drawHuntWaterRipples} from './felix-arcade-survivor-water-ripples.mjs';
import {HUNT_MAP_VERSION,migrateHuntMap} from './felix-arcade-survivor-map-save.mjs';
import {huntTerrainIndex} from './felix-arcade-survivor-terrain-index.mjs';
import {drawHuntSnow} from './felix-arcade-survivor-snow.mjs';
import {createHuntTreeWiggle} from './felix-arcade-survivor-tree-wiggle.mjs';
export const SURVIVOR_WIDTH=384, SURVIVOR_HEIGHT=216;
export const SURVIVOR_WAVE_SECONDS=40, SURVIVOR_TOTAL_WAVES=13;
const WW=HUNT_WORLD_WIDTH,WH=HUNT_WORLD_HEIGHT,CAP=176,GEM_CAP=180,PROJECTILE_CAP=150,FX_CAP=108,MAX_STEP=1/60,DASH_COOLDOWN=3.2;
const TAU=Math.PI*2, clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fmtTime=t=>Math.floor(t/60).toString().padStart(2,'0')+':'+Math.floor(t%60).toString().padStart(2,'0');
const px=x=>Math.round(x);
function rng(seed){
 let n=(Number(seed)||0x53a7d249)>>>0;
 const next=()=>{n=(n+0x6d2b79f5)>>>0; let t=n;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296};next.state=()=>n;next.restore=v=>{n=v>>>0};return next;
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
 {id:'imp',title:'Ember Mischief',hp:27,speed:25,damage:9,xp:4,r:5,behavior:'archer'},
 {id:'skeleton_wizard',title:'Hexed Legion',hp:41,speed:20,damage:11,xp:5,r:8,behavior:'mage'},
 {id:'tree_ent',title:'Briar Awakening',hp:69,speed:16,damage:14,xp:5,r:10,behavior:'root'},
 {id:'golem',title:'Stone March',hp:96,speed:14,damage:16,xp:6,r:10,behavior:'stomp'},
 {id:'beholder',title:'The Midnight Eye',hp:4500,speed:25,damage:16,xp:24,r:15,behavior:'boss'},
 {id:'skeleton_archer',title:'Grave Bowmen',hp:20,speed:23,damage:6,xp:2,r:7,behavior:'bowman'},
 // Appended to keep every established numeric wave and save identity intact.
 {id:'rat',title:'Grave Rats',hp:8,speed:44,damage:4,xp:1,r:5,behavior:'skitter'},
].map(Object.freeze));
// Every region occupies a permanent place in the Wilds; time-of-night
// lighting progresses as waves advance, but the collision map never jumps.
const REGIONS=[
 {id:'hollow',name:'THE HOLLOW',ground:['grass','grass2','grass3'],path:'path',shade:'#112c25'},
 {id:'grave',name:'OLD GRAVES',ground:['grass3','grass2','grass4'],path:'stone_path',shade:'#2e344b'},
 {id:'marsh',name:'MOON MARSH',ground:['grass2','grass3','grass4'],path:'path',shade:'#113939'},
 {id:'ruin',name:'FALLEN ABBEY',ground:['grass4','grass3','grass'],path:'paving',shade:'#393746'},
 {id:'frost',name:'FROST GROVE',ground:['grass4','grass3','grass2'],path:'stone_path',shade:'#243b57'},
];
const WAVE_STORIES=[
 'BONES RISE FROM THE OLD GRAVES','GRAVE WALKERS SHAMBLE IN','WATCH THE HOPPING OOZE',
 'BAT SWARMS CIRCLE WIDE','THE PALE WALK THROUGH SHADOWS','SILK TRAPS FLASH BEFORE THE DASH',
 'KEEP CLEAR OF THE WOLF POUNCE','THE HOWLING PACK FLANKS',
 'EMBERS FIRE FROM A DISTANCE','HEXED MAGES CAST THREE BOLTS','BRIAR CIRCLES WARN OF THORNS',
 'GOLEMS RUMBLE BEFORE THEY STOMP','BREAK THE MIDNIGHT EYE'
];
function regionAt(x,y){
 if(Math.hypot(x-WW/2,y-WH/2)<55)return REGIONS[0];
 const cl=huntClimate(x,y);
 if(cl==='forest'&&x<WW*.33&&y<WH*.43)return REGIONS[1];
 if(cl==='marsh')return REGIONS[2];
 if(cl==='desert')return Math.hypot(x-1854,y-1076)<65?REGIONS[3]:{...REGIONS[3],name:'SANDSTONE REACH'};
 if(cl==='snow')return REGIONS[4];
 return REGIONS[0];
}
const LANDMARKS=[{x:400,y:300,kind:'grave'},{x:342,y:1080,kind:'marsh'},{x:1854,y:1076,kind:'ruin'},{x:1828,y:312,kind:'frost'},{x:WW/2,y:WH/2,kind:'shrine'}];
export const WEAPONS=Object.freeze({
 wand:{id:'wand',title:'Thorn Wand',description:'Fires enchanted bolts at the nearest foe.',kind:'bolt',baseDamage:18,baseCooldown:.82,baseRange:135,color:'#91e6c3',count:1},
 sword:{id:'sword',title:'Wayfarer Blade',description:'Face a foe to sweep steel in a short forward arc.',kind:'sword',baseDamage:16,baseCooldown:.90,baseRange:36,color:'#f8d484',count:1},
 charms:{id:'charms',title:'Warding Charms',description:'Protective charms orbit and strike nearby monsters.',kind:'orbit',baseDamage:10,baseCooldown:.35,baseRange:27,color:'#dcb3f4',count:2},
 frost:{id:'frost',title:'Frost Rune',description:'A freezing pulse slows and damages nearby foes.',kind:'nova',baseDamage:14,baseCooldown:3.1,baseRange:52,color:'#8cdbf4',count:1},
 spark:{id:'spark',title:'Storm Lantern',description:'Player-centered bolts leap between clustered enemies.',kind:'chain',baseDamage:24,baseCooldown:2.3,baseRange:125,color:'#fff09a',count:2},
 arrows:{id:'arrows',title:'Rowan Bow',description:'Launches a spread of piercing rowan arrows.',kind:'bolt',baseDamage:17,baseCooldown:1.2,baseRange:154,color:'#f6c2a0',count:2,pierce:true},
 flamepath:{id:'flamepath',title:'Flame Path',description:'Walking leaves burning ground that damages pursuing foes.',kind:'trail',baseDamage:8,baseCooldown:.4,baseRange:11,color:'#f4a15d',count:1},
 fire:{id:'fire',title:'Ember Flask',description:'Lob embers that burst in a burning circle.',kind:'burst',baseDamage:31,baseCooldown:2.25,baseRange:126,color:'#fa9256',count:1},
 boomerang:{id:'boomerang',title:'Ashwood Crescent',description:'Returning crescent strikes on both passes.',kind:'return',baseDamage:20,baseCooldown:1.65,baseRange:140,color:'#e2b181',count:1},
 comet:{id:'comet',title:'Comet Sigil',description:'Call falling stars upon distant targets.',kind:'meteor',baseDamage:38,baseCooldown:3.4,baseRange:170,color:'#c1aff8',count:1},
 roots:{id:'roots',title:'Bramble Seed',description:'Roots sprout at the nearest enemy and hold foes.',kind:'trap',baseDamage:17,baseCooldown:2.8,baseRange:104,color:'#92cd69',count:1},
 pulse:{id:'pulse',title:'Silver Bell',description:'A wide expanding shockwave repels the horde.',kind:'repel',baseDamage:17,baseCooldown:2.2,baseRange:58,color:'#d7dfec',count:1},
 cross:{id:'cross',title:'Compass Needles',description:'Four piercing needles fire in cardinal directions.',kind:'cardinal',baseDamage:17,baseCooldown:1.4,baseRange:126,color:'#fadb9c',count:4},
 moon:{id:'moon',title:'Moon Sickle',description:'Piercing crescent cuts through a narrow line.',kind:'beam',baseDamage:22,baseCooldown:1.65,baseRange:135,color:'#a5a0ed',count:1},
});
export const PASSIVES=Object.freeze({
 might:{title:'Iron Resolve',description:'+15% weapon damage',max:6},
 haste:{title:'Quick Hands',description:'10% shorter attack cooldowns',max:6},
 range:{title:'Star Silver',description:'+12% weapon range and area',max:5},
 swift:{title:'Travel Boots',description:'+8% movement speed',max:5},
 slickboots:{title:'Slick Boots',description:'Waxed soles loosen sticky silk. Web roots are 40% shorter.',max:3},
 magnet:{title:'Amber Amulet',description:'+18% XP gem magnet radius',max:5},
 itemmagnet:{title:'Copper Lodestone',description:'Draws keys and health items toward you; each rank increases reach.',max:5},
 heart:{title:'Campfire Heart',description:'+18 maximum HP and restore 18 HP',max:5},
 guard:{title:'Oakguard Talisman',description:'Reduce contact and projectile damage by 8%',max:5},
 harvest:{title:'Sage Pouch',description:'+12% experience from gems',max:5},
 regen:{title:'Dewdrop Brooch',description:'Recover 1 HP every 4 seconds per rank',max:4},
 fortune:{title:'Lucky Moon Coin',description:'+12% score from monsters and chests',max:4},
});
// Orbiting Warding Charms occupy their own supporting talisman slot;
// the five ordinary offensive skill slots and all passive items remain separate.
const HUNT_ACTIVE_SLOTS=5,HUNT_TALISMAN='charms';
const huntReplacement=(weapons,id)=>id===HUNT_TALISMAN?null:weapons.filter(w=>w.id!==HUNT_TALISMAN).length>=HUNT_ACTIVE_SLOTS?weapons.filter(w=>w.id!==HUNT_TALISMAN).sort((a,b)=>a.level-b.level)[0]:null;
const EVOLUTIONS={flamepath:'Blazing ground lasts much longer and deals stronger burn damage.',wand:'Twin thorn bolts burst into a wide fan.',sword:'Full circle sweep cuts every nearby enemy.',charms:'Two extra orbiting talismans guard the circle.',frost:'Longer freezes and a wider ice pulse.',spark:'Four primary bolts leap through extra targets.',arrows:'More arrows pierce four extra enemies.',fire:'Three flasks explode in larger circles.',boomerang:'Three crescents sweep out and return.',comet:'Three falling stars strike a broad area.',roots:'Three root patches slow enemy groups.',pulse:'Stronger shockwave pushes the horde back.',cross:'Eight needles pierce five extra foes.',moon:'Wider crescent slices through the enemy line.'};
const UPSTREAM_STAT_NOTE='MIT upstream weapons.js getDamage/getCooldown/getRange and projectile spread + chain strategy adapted';
// Small hand-authored 5Ã—7 glyphs avoid fuzzy web-font rasterization on a 384Ã—216 screen.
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
 const tierDamage=def.kind==='sword'?(.92+l*.02):(.75+l*.0625),tierRange=.72+l*.07;
 return {damage:def.baseDamage*tierDamage*(1+l*.2)*(1+(p.passives.might||0)*.15+(p.focus||0))*(evolved?1.35:1),
 cooldown:def.baseCooldown*Math.pow(.92,l)*Math.pow(.90,p.passives.haste||0)*(evolved?.83:1),
 range:def.baseRange*tierRange*(1+l*.1)*(1+(p.passives.range||0)*.12),
 evolved};
}
const terrainBySeed=new Map();
function makeTerrain(seed){
 if(terrainBySeed.has(seed))return terrainBySeed.get(seed);
 const r=rng(seed^0x293abf);const decor=[];
 for(let y=20;y<WH-20;y+=16) for(let x=18;x<WW-18;x+=16){
   let t=r();if(t<.18) decor.push({x:x+Math.floor(r()*9)-4,y:y+Math.floor(r()*7)-3,k:Math.floor(r()*5),variant:Math.floor(r()*4)});
 }
 // Larger visual landmarks scattered deterministically in a haunted Wilds clearing.
 const layout=survivorLayout(seed),buildings=huntBuildings(layout);
 for(let i=0;i<2960;i++){const x=28+r()*(WW-56),y=27+r()*(WH-54);
  if(survivorPathAt(layout,x,y)||survivorPathAt(layout,x+12,y)||survivorPathAt(layout,x-12,y)||survivorPathAt(layout,x,y+9)||survivorPathAt(layout,x,y-9)||LANDMARKS.some(l=>dist(l,{x,y})<47)||huntWater(x,y)!=='land'||buildings.some(b=>x>b.x-24&&x<b.x+b.w+24&&y>b.y-20&&y<b.y+b.h+25)||decor.some(l=>l.k>=5&&dist(l,{x,y})<16))continue;
  const cl=huntClimate(x,y);if(cl==='desert'&&r()<.78)continue;
  decor.push({x,y,k:r()<.76?6:5+Math.floor(r()*3),variant:Math.floor(r()*3)});}
 for(const l of layout.ruins)if(!LANDMARKS.some(a=>dist(a,l)<65)&&huntWater(l.x,l.y)==='land'&&!buildings.some(b=>Math.hypot(l.x-b.x-b.w/2,l.y-b.y-b.h/2)<65))decor.push({...l,k:8});
 decor.sort((a,b)=>a.y-b.y);
 if(terrainBySeed.size>=12)terrainBySeed.delete(terrainBySeed.keys().next().value);terrainBySeed.set(seed,decor);return decor;
}

// Native tree art has a wide canopy but a narrow trunk at the anchor.
// Only real trunk/stone bases block movement, not shadow, grass or foliage.
function terrainFootprints(decor){
 const footprints=[];
 for(const v of decor){
   if(huntWater(v.x,v.y)!=='land'||huntClimate(v.x,v.y)==='desert')continue;
   if(v.k===6)footprints.push({x:v.x,y:v.y-1,rx:4,ry:3,kind:'tree'});
   if(v.k===5&&regionAt(v.x,v.y).id!=='marsh'&&regionAt(v.x,v.y).id!=='frost')footprints.push({x:v.x,y:v.y-1,rx:4,ry:3,kind:'grave'});
 }
 const grave=LANDMARKS.find(l=>l.kind==='grave');
 for(const [dx,dy] of [[-34,-15],[10,-17],[-35,17],[15,15]])footprints.push({x:grave.x+dx+12,y:grave.y+dy+19,rx:6,ry:4,kind:'grave'});
 return footprints;
}
export function createSurvivorGame({canvas=null, assets=null, onStateChange=null, seed=0x53a7d249,highScore=0,bestTime=0,onHighScore=null,onSound=null,rules={}}={}){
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
 let runSeed=readySeed,random=rng(readySeed), terrain=makeTerrain(readySeed),buildings=huntBuildings(survivorLayout(readySeed)),footprints=terrainFootprints(terrain),terrainIndex=huntTerrainIndex(terrain),footprintIndex=huntTerrainIndex(footprints),attractTime=0;
 const treeWiggle=createHuntTreeWiggle((...bounds)=>terrainIndex.query(...bounds),v=>v.k===6&&huntClimate(v.x,v.y)!=='desert'&&huntWater(v.x,v.y)==='land');
 const spatial=new SpatialHash(28);
 // Exact upstream free-list class handles high-churn effects and projectiles.
 const projPool=new Pool(()=>({}), (p,o)=>Object.assign(p,o), {maxSize:PROJECTILE_CAP,prealloc:50});
 const fxPool=new Pool(()=>({}), (p,o)=>Object.assign(p,o), {maxSize:FX_CAP,prealloc:32});
 let playerMotionX=0,playerMotionY=0;
 let mode='title', resumeMode='playing',p=null,time=0,level=1,xp=0,wave=1,score=0,kills=0,spawnClock=0,burstClock=0,clock=0,uid=0,bossSpawned=false,bossDead=false;
 let enemies=[],gems=[],projectiles=[],hazards=[],fx=[],deaths=[],choices=[],stateSig='',waveBanner=0,shrines=[],objectives=[],trails=[],friendlyZones=[],miniWaves=[],regenClock=0,pendingChestRewards=0,rewardSource='level',upgradeSelection=0;
 const flamePath=createFlamePath();
 const available=()=>!disposed;
 const emitSound=id=>{try{onSound?.(id)}catch{}};
 const xpNeeded=()=>Math.round(6+(level-1)*2.25+Math.pow(level-1,1.37)*1.3);
 function getState(){
   const boss=enemies.find(e=>e.id==='beholder'&&!e.dead)||enemies.find(e=>e.mini&&!e.dead);
   return {title:'MIDNIGHT HUNT',mode,score,highScore:high,bestTime:best,time,wave,waveName:SURVIVOR_ENEMIES[wave-1]?.title||'The Midnight Eye',totalWaves:13,
    level,xp,xpNeeded:xpNeeded(),rewardSource,pendingChestRewards,hp:p?.hp??100,maxHp:p?.maxHp??100,kills,keys:p?.keys||0,bossHp:boss?Math.max(0,boss.hp):0,bossMaxHp:boss?.maxHp||0,bossName:boss?(huntEliteProfile(boss.id)?.name||'THE MIDNIGHT EYE'):null,
    region:p?regionAt(p.x,p.y).name:'THE HOLLOW',moonSigils:shrines.filter(s=>s.claimed).length,totalSigils:4,layoutId:survivorLayout(runSeed).id,objectives:objectives.map(o=>({...o})),dashReady:!p||p.dashCd<=0&&!(p.webRoot>0),dashCooldown:p?.dashCd||0,webRoot:p?.webRoot||0,choices:choices.map(c=>({...c})),weapons:(p?.weapons||[]).map(w=>({id:w.id,title:WEAPONS[w.id].title,level:w.level})),passives:{...(p?.passives||{})}};
 }
 function notify(force=false){
   if(!available()||!onStateChange)return;const s=getState();
   const sig=JSON.stringify([s.mode,s.score,s.wave,s.level,s.rewardSource,s.pendingChestRewards,s.hp,s.maxHp,s.xp,!!s.webRoot,s.choices,s.highScore,s.kills,s.keys,Math.floor(s.time),s.bossHp?Math.floor(s.bossHp):0]);
   if(force||sig!==stateSig){stateSig=sig;onStateChange(s);}
 }
 function recycle(){for(const e of projectiles)projPool.release(e);for(const e of fx)fxPool.release(e);}
 function start(newSeed=readySeed){
  if(!available())return false;recycle();runSeed=Number(newSeed)||readySeed;random=rng(runSeed);terrain=makeTerrain(runSeed);buildings=huntBuildings(survivorLayout(runSeed));footprints=terrainFootprints(terrain);terrainIndex=huntTerrainIndex(terrain);footprintIndex=huntTerrainIndex(footprints);treeWiggle.reset();groundCache=null;
  mode='playing';resumeMode='playing';time=score=kills=xp=clock=uid=0;wave=level=1;spawnClock=.14;burstClock=9;bossSpawned=bossDead=false;
  p={x:WW/2,y:WH/2,hp:100,maxHp:100,dir:0,moving:false,inv:0,attack:0,dashCd:0,dash:0,dashX:0,dashY:0,lastSecondary:false,webRoot:0,webGrace:0,webOfferShown:false,keys:0,passives:{},weapons:[{id:'sword',level:1,cd:0}],visualWeapon:'sword'};
  enemies=[];gems=[];projectiles=[];hazards=[];fx=[];deaths=[];choices=[];spatial.clear();waveBanner=3.2;stateSig='';shrines=LANDMARKS.filter(l=>l.kind!=='shrine').map(l=>({x:l.x,y:l.y,kind:l.kind,claimed:false}));objectives=[];trails=[];friendlyZones=[];miniWaves=[];regenClock=0;pendingChestRewards=0;rewardSource='level';flamePath.reset();
  // One initial enemy. All subsequent early admissions are staggered and
  // limited by the living/arriving target rather than raw batch counts.
  spawnEnemy(0,true);emitSound('start');
  notify(true);return true;
 }
 const restart=()=>start(readySeed);
 function continueRun(){if(!available()||mode!=='lost'||!p)return false;p.hp=p.maxHp;p.inv=3;p.poison=0;p.webRoot=0;p.webGrace=2;p.attack=0;p.lastSecondary=false;p.moving=false;mode='playing';resumeMode='playing';choices=[];notify(true);return true;}
 function setPaused(value=true){
  if(!available())return false;
  if(value&&mode==='playing'){resumeMode=mode;mode='paused';notify(true);return true}
  if(!value&&mode==='paused'){mode=resumeMode;notify(true);return true}return false;
 }
 function finish(won){
  if(mode==='lost'||mode==='won')return;
  mode=won?'won':'lost';emitSound(won?'win':'lose');if(won)score+=2000+Math.ceil(p.hp)*4;
  const wasHigh=high;high=Math.max(high,score);best=Math.max(best,time);if(onHighScore&&(high!==wasHigh||won))onHighScore({score,highScore:high,time,bestTime:best,won});
  choices=[];notify(true);
 }
 function upgradeChoices(){
   const owned=new Set(p.weapons.map(w=>w.id)),pick=a=>a[Math.floor(random()*a.length)];
   const skill=pick(Object.values(WEAPONS).filter(d=>!owned.has(d.id)));
   const replace=huntReplacement(p.weapons,skill.id);
   const skills={id:'w:'+skill.id,category:'SKILL',icon:skill.id,title:skill.title,description:skill.id===HUNT_TALISMAN?'Separate talisman slot. '+skill.description:replace?'Swap '+WEAPONS[replace.id].title+'. '+skill.description:skill.description};
   const upgrades=p.weapons.filter(w=>w.level<5),u=upgrades.length?pick(upgrades):null;
   const upgrade=u?{id:'w:'+u.id,category:'UPGRADE',icon:u.id,title:WEAPONS[u.id].title+' '+(u.level+1),description:u.level===4?EVOLUTIONS[u.id]:u.id==='flamepath'?'Burns hotter and lingers longer.':'More damage, attack rate and range.'}:{id:'u:focus',category:'UPGRADE',icon:'might',title:'Veteran Focus',description:'Gain +3% permanent weapon damage.'};
   const items=Object.entries(PASSIVES).filter(([id,v])=>(p.passives[id]||0)<v.max).map(([id,v])=>{
    const rank=p.passives[id]||0;
    return {id:'p:'+id,icon:id,title:id==='slickboots'&&rank?v.title+' '+(rank+1):v.title,description:id==='slickboots'?(rank===1?'Web roots are 72% shorter.':rank===2?'Sticky silk cannot root you.':v.description):v.description};
   });
   if(p.hp<p.maxHp-15||!items.length)items.push({id:'heal',icon:'tonic',title:'Wildberry Tonic',description:'Restore 40 HP and gain 30 score.'});
   items.push({id:'i:cache',icon:'cache',title:'Moonstone Cache',description:'Collect 12 XP and 80 score instantly.'});
   let item=pick(items);
   // Once before/around the Matriarch wave, make her counter available as
   // an explicit tradeoff. Subsequent upgrades return to the regular item pool.
   const boots=items.find(v=>v.id==='p:slickboots');
   if(wave>=5&&!p.webOfferShown&&!p.passives.slickboots&&boots){p.webOfferShown=true;item=boots;}
   return [skills,upgrade,{...item,category:'ITEM'}];
 }
 function enterUpgrade(){
  if(mode!=='playing')return false;if(pendingChestRewards>0){pendingChestRewards--;rewardSource='chest';}else{if(xp<xpNeeded())return false;xp-=xpNeeded();level++;rewardSource='level';}choices=upgradeChoices();upgradeSelection=0;mode='upgrade';emitSound('level-up');notify(true);return true;
 }
 function setUpgradeSelection(index){if(mode!=='upgrade'||!Number.isInteger(index)||index<0||index>=choices.length)return false;upgradeSelection=index;return true;}
 function chooseUpgrade(index){
  if(!available()||mode!=='upgrade')return false;const choice=typeof index==='number'?choices[index]:choices.find(c=>c.id===index);
  if(!choice)return false;const id=choice.id;emitSound('upgrade');
  if(id.startsWith('w:')){const key=id.slice(2), w=p.weapons.find(v=>v.id===key);if(w)w.level=Math.min(5,w.level+1);else {const replace=huntReplacement(p.weapons,key);if(replace)p.weapons=p.weapons.filter(v=>v!==replace);p.weapons.push({id:key,level:1,cd:0});}if(Object.hasOwn(HUNT_GEAR_WEAPONS,key))p.visualWeapon=key;}
  else if(id.startsWith('p:')){const key=id.slice(2);p.passives[key]=Math.min(PASSIVES[key].max,(p.passives[key]||0)+1);if(key==='slickboots')p.webRoot=Math.min(p.webRoot||0,huntWebDuration(p.passives[key]));if(key==='heart'){p.maxHp+=18;p.hp=Math.min(p.maxHp,p.hp+18)}}
  else if(id==='heal'){p.hp=Math.min(p.maxHp,p.hp+40);score+=30;}
   else if(id==='i:cache'){xp+=12;score+=80;}else if(id==='u:focus'){p.focus=(p.focus||0)+.03;}
  // Small recovery keeps an arcade-length run forgiving, while enemies scale up.
  if(rewardSource==='level')p.hp=Math.min(p.maxHp,p.hp+(wave<=3?10:wave<=7?7:5));rewardSource='level';choices=[];mode='playing';p.inv=Math.max(.52,p.inv);enterUpgrade();notify(true);return true;
 }
 function addFx(o){if(fx.length>=FX_CAP)return;if(o.kind==='ring')treeWiggle.shock(o.x,o.y,o.range,o.max||o.t||.4,time);fx.push(fxPool.acquire({kind:'spark',t:.36,max:.36,x:0,y:0,color:'#f4ddb3',...o}));}
 function addBolt(o){if(projectiles.length>=PROJECTILE_CAP)return false;projectiles.push(projPool.acquire({uid:++uid,age:0,life:3,r:3,hostile:false,damage:1,pierce:0,color:'#b5e4bb',hit:new Set(),style:'bolt',returned:false,blast:0,lobFlight:0,...o}));return true;}
 function spawnEnemy(index,close=false,placement=null){
  const def=SURVIVOR_ENEMIES[index];if(!def||!p||enemies.length>=CAP||(index===12&&bossSpawned))return false;
  const cx=clamp(p.x-SURVIVOR_WIDTH*.5,0,WW-SURVIVOR_WIDTH),cy=clamp(p.y-SURVIVOR_HEIGHT*.5,-31,WH-SURVIVOR_HEIGHT+12);
   const outside=(x,y)=>x<cx-17||x>cx+SURVIVOR_WIDTH+17||y<cy-22||y>cy+SURVIVOR_HEIGHT+17;
   let x,y,found=false;const gap=def.r+5,base=placement?.angle??random()*TAU,guardian=placement?.guardian;
   const valid=(x,y)=>!huntSolid(buildings,x,y,3)&&!buildings.some(b=>huntInside(b,x,y))&&(!placement?.local||huntLocalTypes(x,y,wave).includes(index))&&!(huntWater(x,y)==='deep'&&![2,3,4,12].includes(index));
   // A zone guardian approaches from beyond its actual colored perimeter.
   // Never teleport into the player's feet, building or crowded mob.
   if(guardian)for(let n=0;n<42&&!found;n++){const angle=base+(n%14)*TAU/14,reach=HUNT_ZONE_RADIUS+20+Math.floor(n/14)*21;
     x=clamp(guardian.x+Math.cos(angle)*reach,12,WW-12);y=clamp(guardian.y+Math.sin(angle)*reach,16,WH-12);
     found=dist(p,{x,y})>50&&dist(guardian,{x,y})>HUNT_ZONE_RADIUS+7&&valid(x,y)&&!enemies.some(e=>!e.dead&&dist(e,{x,y})<gap+e.def.r);
   }
   for(let n=0;n<40&&!found;n++){const angle=base+(n===0?0:(n%2?1:-1)*Math.ceil(n/2)*.23);
     const reach=Math.max(placement?.radius??150,Math.min((SURVIVOR_WIDTH*.5+36)/Math.max(.01,Math.abs(Math.cos(angle))),(SURVIVOR_HEIGHT*.5+40)/Math.max(.01,Math.abs(Math.sin(angle)))))+random()*24;
     x=clamp(p.x+Math.cos(angle)*reach,12,WW-12);y=clamp(p.y+Math.sin(angle)*reach,16,WH-12);
     found=outside(x,y)&&valid(x,y)&&!enemies.some(e=>!e.dead&&dist(e,{x,y})<gap+e.def.r);
   }
   if(!found)for(let n=0;n<80&&!found;n++){x=20+random()*(WW-40);y=20+random()*(WH-40);found=outside(x,y)&&valid(x,y)&&!enemies.some(e=>!e.dead&&dist(e,{x,y})<gap+e.def.r);}
   if(!found)return false;
   const mini=!!placement?.mini;
   const zombieVariant=def.id==='zombie'&&!placement?huntZombieVariant(runSeed,uid+1,enemies,x,y,wave):null,actualDef=huntZombieDef(def,zombieVariant);
   const huntGear=huntSkeletonGear(def.id,wave,uid+1,runSeed,mini);
   const hp=huntSkeletonHp(huntEliteHp(actualDef,wave,mini),huntGear);
  enemies.push({id:def.id,uid:++uid,def:actualDef,x,y,mini,...(huntGear?{huntGear}:{}),...(zombieVariant?{zombieVariant}:{}),local:!!placement?.local,...(guardian?{guardianZone:guardian.id}:{}),hp,maxHp:hp,age:0,phase:random()*TAU,dir:survivorDirection(p.x-x,p.y-y),dead:false,slow:0,hit:0,cast:guardian?1.35+random()*.55:2.3+random()*2.3,attack:0,warning:0,bossPhase:0});
  if(mini||index===12)emitSound('boss-arrive');
  if(index===12){bossSpawned=true;waveBanner=4.7;addFx({kind:'ring',x,y,color:'#ea9df5',range:50,t:.65,max:.65});}
  return true;
 }
 function moveActor(e,vx,vy,h){
 const water=huntWater(e.x,e.y),factor=e===p?(water==='deep'?.70:water==='shallow'?.88:1):(['bat','ghost','beholder','slime'].includes(e.id)?1:water==='deep'?.82:water==='shallow'?.94:1);
 // The 32px hero sprite is anchored at (16,27); retain it on the actual map.
 const hero=e===p,nx=clamp(e.x+vx*h*factor,hero?16:9,WW-(hero?16:9)),ny=clamp(e.y+vy*h*factor,hero?27:12,WH-8);
 // Sweep the actual actor footprint, including high-speed dash/repel.
 const radius=e===p?2:Math.min(4,Math.max(2,(e.def?.r||5)*.42));
 const solid=(x,y)=>huntSolid(buildings,x,y,radius)||(e===p&&footprintIndex.query(x-8,y-8,x+8,y+8).some(o=>Math.abs(x-o.x)<o.rx+2&&Math.abs(y-o.y)<o.ry+2));
 const pass=(x,y)=>{
   const depth=huntWallDepth(buildings,e.x,e.y,radius);
   if(depth>0)return huntWallDepth(buildings,x,y,radius)<depth;
   if(solid(e.x,e.y)&&e===p&&!huntSolid(buildings,e.x,e.y,radius))return !huntSolid(buildings,x,y,radius);
   return !solid(x,y)&&huntWallClear(buildings,e.x,e.y,x,y,radius);
 };
 const bodyClip=(x,y)=>{
   if(e!==p)return clipHuntBodyMotion(e.x,e.y,x,y,p.x,p.y,huntContactRadius(e));
   // Dash remains the deliberate escape through a crowd. Walking uses solid
   // bodies so ordinary movement cannot embed the hero in an approaching foe.
   if(p.dash>0)return {x,y};
   let next={x,y};for(const foe of enemies){if(foe.dead||Math.abs(foe.x-e.x)>30+Math.abs(x-e.x)||Math.abs(foe.y-e.y)>30+Math.abs(y-e.y))continue;next=clipHuntBodyMotion(e.x,e.y,next.x,next.y,foe.x,foe.y,huntContactRadius(foe));}return {x:clamp(next.x,16,WW-16),y:clamp(next.y,27,WH-8)};
 };
 const first=bodyClip(nx,e.y);if(pass(first.x,first.y)){e.x=first.x;e.y=first.y;}
 const second=bodyClip(e.x,ny);if(pass(second.x,second.y)){e.x=second.x;e.y=second.y;}
 }
 function shootAt(e,a,speed,damage,color){emitSound('enemy-shot');return addBolt({x:e.x,y:e.y-5,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,life:3.6,r:e.id==='imp'?2.5:3,hostile:true,damage,color,style:e.id==='imp'?'enemy-fire':e.id==='skeleton_archer'?'enemy-arrow':'bolt'});}
 function shootWeb(e,a,damage){
  const dx=Math.cos(a),dy=Math.sin(a),x=e.x+dx*14,y=e.y-5+dy*11;
  // Launch from the actual jaw instead of hidden inside the 2x sprite, but
  // never move a shot past a wall segment during the initial placement.
  const blocked=huntWallHit(buildings,e.x,e.y-5,x,y,HUNT_WEB.radius)!==null;
  emitSound('enemy-shot');return addBolt({x:blocked?e.x:x,y:blocked?e.y-5:y,vx:dx*HUNT_WEB.speed,vy:dy*HUNT_WEB.speed,life:HUNT_WEB.life,r:HUNT_WEB.radius,hostile:true,damage,color:'#c8e1dc',style:'enemy-web'});
 }
 function damagePlayer(a,poisonTick=false){
  if(mode!=='playing'||p.inv>0)return false;
  const reduce=1-(p.passives.guard||0)*.08,amount=Math.max(1,Math.round(a*reduce*huntPressure(wave).damage));p.hp=Math.max(0,p.hp-amount);if(!poisonTick)p.inv=.72;
  addFx({kind:'float',x:p.x,y:p.y-19,text:'-'+amount,color:'#ffb0a3',t:.65,max:.65});
  emitSound('hurt');if(p.hp<=0)finish(false);return true;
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
 function dropKey(e){
  // Each boss guarantees one; deterministic rare ordinary drop (1/96)
  // does not perturb the run's random upgrade or spawn stream.
  const boss=e.mini||e.id==='beholder';
  if(!huntKeyDrop(e.uid,runSeed,boss))return;
  if(gems.length>=GEM_CAP){
    const health=gems.findIndex(g=>g.kind==='health');
    if(health>=0)gems.splice(health,1);
    else {const a=gems.findIndex(g=>g.kind==='xp'),b=gems.findIndex((g,i)=>g.kind==='xp'&&i!==a);
      if(a>=0&&b>=0){gems[b].xp+=gems[a].xp;gems.splice(a,1);}
      else {const k=gems.find(g=>g.kind==='key');if(k){k.xp++;return;}p.keys++;return;}
    }
  }
  gems.push({x:e.x+7,y:e.y-2,kind:'key',xp:1,age:0});
 }
 function killEnemy(e){
  if(e.dead)return; e.dead=true;kills++;emitSound(e.mini||e.id==='beholder'?'boss-death':'enemy-death');score+=Math.round((Math.max(10,e.def.xp*12)+(e.id==='beholder'?1500:e.mini?250:0))*(1+(p.passives.fortune||0)*.12));
   if(e.mini)spawnTreasure(e.x,e.y,'mini:'+e.uid);
  if(deaths.length<36)deaths.push({id:e.id,x:e.x,y:e.y,dir:e.dir,t:huntDeathDuration(e.id)});
  dropGem(e);dropKey(e);if(!['ghost','skeleton','skeleton_wizard','skeleton_archer'].includes(e.id))addFx({kind:'burst',x:e.x,y:e.y-7,color:e.id==='beholder'?'#e6a1ef':e.id==='rat'?'#bda083':'#d4bb98',t:.32,max:.32});
  if(e.id==='beholder'){bossDead=true;finish(true);}
 }
 function damageEnemy(e,damage,slow=0){
  if(!e||e.dead||!available()||mode!=='playing')return 0;
  const amt=Math.max(1,Math.round(damage)); e.hp-=amt;emitSound(e.mini||e.id==='beholder'?'boss-hit':'enemy-hit');e.hit=.14;if(slow)e.slow=Math.max(slow,e.slow);
  if(e.hp<=0)killEnemy(e);
  return amt;
 }
 function nearestEnemy(x,y,range,excluded=null,visible=null){
  let bestE=null,bestD=range;
  // Reuses upstream exact SpatialHash query, while filtering dead records.
  for(const e of spatial.queryRect(x,y,range)){if(e.dead||excluded?.has(e.uid))continue;const d=Math.hypot(e.x-x,e.y-y);if(d<bestD&&(!visible||visible(e))){bestD=d;bestE=e}}
  return bestE;
 }
 function weaponAttack(w,h){
  const def=WEAPONS[w.id], a=weaponStats(w,p);if(def.kind==='trail')return;w.cd-=h;
  if(def.kind==='orbit'){
    // OrbitShard level scaling and evenly spaced angle adapted from upstream.
    const n=Math.min(10,def.count+Math.floor((w.level-1)/2)+(a.evolved?2:0)), radius=a.range;
    if(w.cd<=0){w.cd=a.cooldown;for(let i=0;i<n;i++){const angle=time*2.5+i*TAU/n;const x=p.x+Math.cos(angle)*radius,y=p.y+Math.sin(angle)*radius*.72;for(const e of spatial.queryRect(x,y,14))if(!e.dead&&Math.hypot(e.x-x,e.y-y)<e.def.r+6)damageEnemy(e,a.damage);}}
    return;
  }
  if(w.cd>0)return;
  const aimed=['burst','return','bolt','beam','chain'].includes(def.kind),sword=def.kind==='sword';
  const facing=Math.atan2(Math.cos(p.dir*Math.PI/4),-Math.sin(p.dir*Math.PI/4)),arc=a.evolved?TAU:Math.PI*(.66+(w.level-1)*.13);
  const facingEnemy=e=>{const angle=Math.atan2(e.y-p.y,e.x-p.x),diff=Math.abs(Math.atan2(Math.sin(angle-facing),Math.cos(angle-facing)));return diff<=arc/2&&huntWallClear(buildings,p.x,p.y-5,e.x,e.y-6,1);};
  const target=nearestEnemy(p.x,p.y,a.range,null,sword?facingEnemy:aimed?e=>huntWallClear(buildings,p.x,p.y-6,e.x,e.y-6,def.kind==='burst'||def.kind==='return'?4:2):null);if(!target&&def.kind!=='cardinal'){w.cd=.12;return;}
  w.cd=a.cooldown;emitSound(def.kind==='sword'?'sword':def.kind==='bolt'?'wand':'magic');
  switch(def.kind){
   case 'burst':case 'return':{
      const angle=Math.atan2(target.y-p.y,target.x-p.x),returning=def.kind==='return',count=a.evolved?3:1;
      for(let i=0;i<count;i++){const t=angle+(i-(count-1)/2)*.24,vx=Math.cos(t)*(returning?105:94),vy=Math.sin(t)*(returning?105:94),life=returning?2.2:Math.min(1.2,dist(target,p)/94+.1);
       const hit=returning?null:huntShotActorHit(p.x,p.y-6,p.x+vx*life,p.y-6+vy*life,target.x,target.y-6,target.def.r+4),lobFlight=returning?0:Math.max(.08,(hit??1)*life);
       addBolt({x:p.x,y:p.y-6,vx,vy,life,r:4,damage:a.damage,color:def.color,pierce:returning?8:0,style:returning?'return':'fire',blast:returning?0:(a.evolved?33:23),lobFlight});}break;
    }
    case 'meteor':case 'trap':{
      const count=a.evolved?3:1;for(let j=0;j<count&&friendlyZones.length<20;j++)friendlyZones.push({x:clamp(target.x+(j-(count-1)/2)*24,12,WW-12),y:target.y,r:def.kind==='meteor'?30:24,t:def.kind==='meteor'?.52:.30,damage:a.damage,color:def.color,kind:def.kind,slow:def.kind==='trap'?2.8:0});break;
    }
    case 'repel':{
      for(const e of spatial.queryRect(p.x,p.y,a.range))if(!e.dead&&dist(p,e)<a.range+e.def.r){damageEnemy(e,a.damage,.9);if(!e.mini&&e.id!=='beholder'){let d=dist(p,e)||1;moveActor(e,(e.x-p.x)/d*90,(e.y-p.y)/d*90,a.evolved?.32:.21)}}
      addFx({kind:'ring',x:p.x,y:p.y,range:a.range,color:def.color,t:.45,max:.45});break;
    }
    case 'cardinal':{
      const n=a.evolved?8:4;for(let i=0;i<n;i++){const ang=i*TAU/n;addBolt({x:p.x,y:p.y-6,vx:Math.cos(ang)*130,vy:Math.sin(ang)*130,life:Math.min(1.8,a.range/130+.08),r:2,damage:a.damage,color:def.color,pierce:a.evolved?5:2,style:'needle'});}break;
    }
    case 'beam':{
      const ang=Math.atan2(target.y-p.y,target.x-p.x),dx=Math.cos(ang),dy=Math.sin(ang),wide=a.evolved?18:9;
      for(const e of spatial.queryRect(p.x,p.y,a.range))if(!e.dead){const x=e.x-p.x,y=e.y-p.y;if(x*dx+y*dy>0&&x*dx+y*dy<a.range&&Math.abs(x*dy-y*dx)<wide+e.def.r&&huntWallClear(buildings,p.x,p.y-5,e.x,e.y-6,1))damageEnemy(e,a.damage)}
      const reach=(huntWallHit(buildings,p.x,p.y-5,p.x+dx*a.range,p.y-5+dy*a.range,1)??1)*a.range;
      addFx({kind:'lightning',x:p.x,y:p.y-5,x2:p.x+dx*reach,y2:p.y-5+dy*reach,color:def.color,t:.24,max:.24});break;
    }
    case 'bolt':{
    // Adapted _fireProjectile(): closest aim + symmetrical level-scaled spread.
    const count=def.count+Math.floor((w.level-1)/2)+(a.evolved?1:0),ang=Math.atan2(target.y-p.y,target.x-p.x);
    const spread=(a.evolved?19:13)*Math.PI/180;
    for(let i=0;i<count;i++){
      let t=ang+(i-(count-1)/2)*spread;addBolt({x:p.x,y:p.y-6,vx:Math.cos(t)*126,vy:Math.sin(t)*126,life:Math.min(1.8,a.range/126+.08),r:def.pierce?2:3,damage:a.damage,color:def.color,pierce:def.pierce?(a.evolved?4:2):0,style:def.pierce?'needle':'bolt'});
    }
    p.attack=.21;if(!p.moving)p.dir=survivorDirection(target.x-p.x,target.y-p.y,p.dir);break;
   }
   case 'sword':{
    const angle=facing,wide=arc;
    for(const e of spatial.queryRect(p.x,p.y,a.range+9))if(!e.dead&&dist(e,p)<=a.range+e.def.r&&facingEnemy(e))damageEnemy(e,a.damage);
    addFx({kind:'slash',x:p.x,y:p.y-5,angle,wide,range:a.range,color:def.color,t:.23,max:.23});p.attack=.25;break;
   }
   case 'nova':{
    for(const e of spatial.queryRect(p.x,p.y,a.range))if(!e.dead&&dist(p,e)<a.range+e.def.r)damageEnemy(e,a.damage,a.evolved?3:1.5);
    addFx({kind:'ring',x:p.x,y:p.y,range:a.range,color:def.color,t:.45,max:.45});break;
   }
   case 'chain':{
    // Adapted upstream _fireInstant chain extension: Set prevents duplicate
    // strikes, each next hop finds a nearby foe using the spatial broad phase.
    const {primary,chain,total}=huntStormCounts(w.level),roots=huntStormPrimaryTargets(p,target,spatial.queryRect(p.x,p.y,a.range),a.range,primary,e=>huntWallClear(buildings,p.x,p.y-7,e.x,e.y-6,2));
    const hit=new Set(roots.map(e=>e.uid)),endpoints=[...roots];
    const strike=(origin,current,i)=>{damageEnemy(current,a.damage*Math.pow(.87,i));addFx({kind:'lightning',x:origin.x,y:origin.y,x2:current.x,y2:current.y-6,color:def.color,t:.22,max:.22});};
    // Reserve all player-origin targets first so a chain never steals another
    // primary bolt. Then extend chains in rounds, sharing one hit set.
    for(const e of roots)strike({x:p.x,y:p.y-7},e,0);
    for(let i=1;i<chain&&hit.size<total;i++){for(let j=0;j<endpoints.length&&hit.size<total;j++){const origin=endpoints[j];if(!origin)continue;const current=nearestEnemy(origin.x,origin.y,a.range*.6,hit,e=>huntWallClear(buildings,origin.x,origin.y-6,e.x,e.y-6,1));endpoints[j]=current;if(!current)continue;hit.add(current.uid);strike({x:origin.x,y:origin.y-6},current,i);}}break;
   }
  }
 }
 function addHazard(e,r,damage,delay=.9){
  if(hazards.length>=25)return;
  hazards.push({x:e.x,y:e.y,r,damage,t:delay,max:delay,active:false});e.attack=.45;
 }
 function releaseBodyOverlap(e){
  if(p.dash>0||e.dead)return;
  const r=huntContactRadius(e),dx=e.x-p.x,dy=e.y-p.y,d=Math.hypot(dx,dy);
  if(d>=r-.025)return;
  // Repair old saves and the end of an intentional player dash, only by
  // moving away through a legal wall-swept path. Never teleport a trapped foe
  // through a building or displace the player.
  const a=d>.01?Math.atan2(dy,dx):(e.uid*1.618)%TAU,radius=Math.min(4,Math.max(2,(e.def?.r||5)*.42));
  for(const offset of [0,.55,-.55,1.1,-1.1]){
   const x=p.x+Math.cos(a+offset)*(r+.03),y=p.y+Math.sin(a+offset)*(r+.03);
   if(x<9||x>WW-9||y<12||y>WH-8||huntSolid(buildings,x,y,radius)||!huntWallClear(buildings,e.x,e.y,x,y,radius))continue;
   e.x=x;e.y=y;return;
  }
 }
 function updateEnemy(e,dt){
  if(e.dead)return;releaseBodyOverlap(e);e.age+=dt;const pressure=huntPressure(wave);e.cast-=dt/(e.warning>0?1:pressure.rest);e.hit=Math.max(0,e.hit-dt);e.attack=Math.max(0,e.attack-dt);e.slow=Math.max(0,e.slow-dt);e.wallStrikeCd=Math.max(0,(e.wallStrikeCd||0)-dt);
  const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1,angle=Math.atan2(dy,dx),u=dx/d,v=dy/d;
  const tactic=huntEnemyTactics(e,runSeed);
  let speed=e.def.speed*pressure.speed*tactic.speed*(e.slow>0?.58:1),mx=u,my=v;let move=true;
  const beat=e.age+e.phase;
  const elite=e.mini?huntEliteProfile(e.id):null;
  if(elite){
    // Attack commitment is fixed before the windup: marked zones never track
    // the player after warning, and lateral movement is a clear counter.
    speed*=.90;
    if(e.eliteCharge>0){e.eliteCharge=Math.max(0,e.eliteCharge-dt);mx=Math.cos(e.angle);my=Math.sin(e.angle);speed=103;}
    else if(e.warning>0){
      e.warning=Math.max(0,e.warning-dt);speed=0;
      if(e.warning<=0){
        e.attack=.5;e.bossPhase++;e.cast=elite.rest;
        if(elite.kind==='ring'){const start=e.angle+.18;for(let i=0;i<8;i++)shootAt(e,start+i*TAU/8,48,elite.damage,'#aebce9');}
        else if(elite.kind==='web'){shootWeb(e,e.angle,elite.damage);}
        else if(elite.kind==='lunge'){e.eliteCharge=.55;}
        else if(elite.kind==='embers'){for(const i of [-1,0,1])shootAt(e,e.angle+i*.27,68,elite.damage,'#ffb066');}
      }
    }else if(e.cast<=0&&d<142){
      e.cast=elite.rest+elite.windup;e.warning=elite.windup;e.angle=angle;e.dir=survivorDirection(dx,dy,e.dir);speed=0;
      if(elite.kind==='slam')addHazard({x:p.x,y:p.y},elite.radius,elite.damage,elite.windup);
      else if(elite.kind==='roots'){for(const i of [-1,0,1])addHazard({x:p.x+Math.cos(angle+Math.PI/2)*i*35,y:p.y+Math.sin(angle+Math.PI/2)*i*35},25,elite.damage,elite.windup);}
      else if(elite.kind==='stomp')addHazard(e,elite.radius,elite.damage,elite.windup);
      else if(elite.kind==='embers')addHazard({x:p.x,y:p.y},21,elite.damage,elite.windup+.18);
    }
    if(elite.kind==='ring'&&d<65&&e.warning<=0){mx=-v;my=u;}
  }else switch(e.def.behavior){
   case 'tank': {
     if(e.zombieVariant==='runner'){const steer=huntRunnerSteer(angle,beat);mx=steer.x;my=steer.y;speed*=steer.surge;break;}
     if(e.zombieVariant==='bloated'){
       if(e.fuse>0){
         e.fuse=Math.max(0,e.fuse-dt);e.warning=e.fuse;e.moving=false;
         if(e.fuse<=0){
           e.dead=true;emitSound('enemy-death');
           addFx({kind:'ring',x:e.x,y:e.y,color:'#c7df7e',range:HUNT_BLOAT_RADIUS,t:.48,max:.48});
           addFx({kind:'burst',x:e.x,y:e.y-8,color:'#9ac068',t:.5,max:.5});
           if(dist(e,p)<HUNT_BLOAT_RADIUS&&huntWallClear(buildings,e.x,e.y,p.x,p.y,0)){if(damagePlayer(16))huntPoisonApply(p);}
           if(hazards.length<25)hazards.push(huntPoisonHazard(e.x,e.y));
         }
         return;
       }
       if(d<33&&huntWallClear(buildings,e.x,e.y,p.x,p.y,0)){e.fuse=HUNT_BLOAT_FUSE;e.warning=e.fuse;e.dir=survivorDirection(dx,dy,e.dir);e.moving=false;return;}
     }
     speed*=.92;break;
   }
   case 'skitter':{const steer=huntRatSteering(angle,beat,d);mx=steer.x;my=steer.y;speed*=steer.surge;break;}
   case 'hop':speed*=.18+Math.max(0,Math.sin(beat*4.4))*1.7;break;
   case 'chase':{if(e.id==='skeleton'){const steer=huntPursuit(tactic,dx,dy,playerMotionX,playerMotionY,e.id);mx=steer.x;my=steer.y;}break;}
   case 'sway':break; // bats use uncomplicated direct pursuit
   case 'phase':{speed*=.62+.7*Math.abs(Math.sin(beat*1.7));const steer=huntPursuit(tactic,dx,dy,playerMotionX,playerMotionY,e.id);mx=steer.x;my=steer.y;break;}
   case 'dash':{
     if(e.warning>0){e.warning-=dt;speed=0;if(e.warning<=0){e.charge=.44;e.attack=.44;}}
     else if(e.charge>0){e.charge-=dt;speed*=2.6;mx=Math.cos(e.angle);my=Math.sin(e.angle);}
     else{const steer=huntPursuit(tactic,dx,dy,playerMotionX,playerMotionY,e.id);mx=steer.x;my=steer.y;if(d<77&&e.cast<=0){e.cast=3.2+random();e.warning=.48;e.angle=Math.atan2(my,mx);e.dir=survivorDirection(mx,my,e.dir);speed=0;}}
     break;
   }
   case 'pounce':{
     if(e.warning>0){e.warning=Math.max(0,e.warning-dt);speed=0;if(e.warning<=0){e.pounce=.44;e.attack=.44;}}
     else if(e.pounce>0){e.pounce=Math.max(0,e.pounce-dt);mx=Math.cos(e.angle);my=Math.sin(e.angle);speed=96;if(e.pounce<=0)e.recovery=.38;}
     else if(e.recovery>0){e.recovery=Math.max(0,e.recovery-dt);speed=0;}
     else if(d<76&&e.cast<=0){e.cast=3.3;e.warning=.52;e.angle=angle;e.dir=survivorDirection(dx,dy,e.dir);speed=0;}break;
   }
   case 'flank':{let a=.54*Math.sin(beat*.8)+(e.uid%2?+.39:-.39);if(d<29)a*=.25;mx=Math.cos(angle+a);my=Math.sin(angle+a);speed*=1.05;break;}
   case 'bowman':{
     if(e.warning>0){e.warning=Math.max(0,e.warning-dt);speed=0;if(e.warning<=0){e.attack=.3;e.cast=3.7;shootAt(e,e.angle,72,e.def.damage,'#d8c49c');}}
     else{const steer=huntArcherSteer(tactic,dx,dy);mx=steer.x;my=steer.y;speed*=steer.speed;
       if(e.cast<=0&&d<135){e.warning=.65;e.angle=angle;e.dir=survivorDirection(dx,dy,e.dir);speed=0;}
     }break;
   }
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
     if(e.warning>0){e.warning=Math.max(0,e.warning-dt);speed=0;if(e.warning>0)break;e.cast=phase===2?2.4:3.4;e.attack=.58;e.bossPhase++;
       if(e.bossPhase%2===0){for(let i=0;i<(phase===2?12:9);i++)shootAt(e,i*TAU/(phase===2?12:9)+beat,44+phase*5,12,'#f2a0db')}
       else{for(const i of [-2,-1,0,1,2])shootAt(e,e.angle+i*.15,64,14,'#f8c17f');if(phase===2)addHazard(e,49,18,1)}
       if(e.bossPhase%3===0&&enemies.length<CAP-3)for(let i=0;i<3;i++)spawnEnemy(9,false);
     }else if(e.cast<=0&&d<185){e.warning=phase===2?.72:.93;e.angle=angle;speed=0;}
     break;
   }
  }
  // Enemies physically strike a shelter only when their path to the player
  // is blocked by a nearby wall slab. Ranged units must instead collide
  // with an actual hostile shot; player attacks never chip walls.
  if(d<105&&!huntSolid(buildings,e.x,e.y,Math.min(4,Math.max(2,(e.def?.r||5)*.42)))&&!['bowman','archer','mage','boss'].includes(e.def.behavior)&&e.warning<=0&&!(e.charge>0||e.pounce>0||e.recovery>0||e.eliteCharge>0)){
    const contact=huntWallContact(buildings,e.x,e.y,p.x,p.y,0);
    if(contact&&!huntNearbyWallBreach(buildings,contact,Math.min(4,Math.max(2,(e.def?.r||5)*.42)))&&Math.hypot(contact.x-e.x,contact.y-e.y)<=e.def.r+9){
      e.moving=false;e.dir=survivorDirection(dx,dy,e.dir);
      if(e.wallStrikeCd<=0){
        e.wallStrikeCd=.76+(e.uid%5)*.07;e.attack=.3;
        const hit=damageHuntWall(buildings,contact,Math.max(2,Math.min(9,huntMeleeDamage(e.def.damage,e)*.70)));
        if(hit)addFx({kind:'burst',x:contact.x,y:contact.y,color:hit.broken?'#d8b38a':'#b19a7e',t:hit.broken?.32:.18,max:hit.broken?.32:.18});
      }
      return;
    }
  }
  // Light separation keeps hordes readable without O(nÂ²). Reused uniform grid.
  // Query subset bounded by a low local cap to keep dense late waves stable.
  let n=0,ax=0,ay=0;for(const s of spatial.queryRect(e.x,e.y,e.def.r+8)){
    if(s===e||s.dead||n>=6)continue;const sx=e.x-s.x,sy=e.y-s.y,dd=Math.hypot(sx,sy)||.1,r=e.def.r+s.def.r;
    if(dd<r){const theta=(e.uid*1.618+s.uid*.31)%TAU;ax+=(dd<.11?Math.cos(theta):sx/dd)*(r-dd)/r;ay+=(dd<.11?Math.sin(theta):sy/dd)*(r-dd)/r;n++;}
  }
  if(e.id==='slime'&&e.age>.2&&(!e.trailX||Math.hypot(e.x-e.trailX,e.y-e.trailY)>8)){e.trailX=e.x;e.trailY=e.y;if(trails.length<126)trails.push({x:e.x,y:e.y,t:HUNT_SLIME_TRAIL_TIME});}
   if(move){const radius=Math.min(4,Math.max(2,(e.def?.r||5)*.42)),route=huntDoorRoute(buildings,e,p,radius);if(route&&!(e.warning>0||e.recovery>0||e.eliteCharge>0||e.pounce>0||e.charge>0)){speed=Math.max(speed,e.def.speed*(e.slow>0?.58:1)*.74);const d=Math.hypot(route.x-e.x,route.y-e.y)||1;mx=(route.x-e.x)/d;my=(route.y-e.y)/d;ax=ay=0;}const vvX=mx*speed+ax*16,vvY=my*speed+ay*16,ox=e.x,oy=e.y;moveActor(e,vvX,vvY,dt);if(Math.hypot(e.x-ox,e.y-oy)>.02)e.dir=survivorDirection(e.x-ox,e.y-oy,e.dir);e.moving=Math.hypot(e.x-ox,e.y-oy)>dt*2;}
  if(dist(e,p)<e.def.r+6&&huntWallClear(buildings,e.x,e.y,p.x,p.y,0)){if(damagePlayer(huntMeleeDamage(e.def.damage,e))){e.attack=.26;if(e.id==='slime')huntPoisonApply(p);}}
 }
 function updateProjectiles(dt){
   for(let i=projectiles.length-1;i>=0;i--){
    const b=projectiles[i];b.age+=dt;
    if(b.style==='return'&&b.age>=.72){if(!b.returned){b.hit=new Set();b.returned=true;}const dx=p.x-b.x,dy=p.y-6-b.y,n=Math.hypot(dx,dy)||1;b.vx=dx/n*140;b.vy=dy/n*140;if(n<9)b.age=b.life;}
    const x=b.x,y=b.y,xx=x+b.vx*dt,yy=y+b.vy*dt,wall=huntWallHit(buildings,x,y,xx,yy,b.r);
    const limit=wall===null?1:Math.max(0,wall-.001);b.x=x+(xx-x)*limit;b.y=y+(yy-y)*limit;
    let remove=b.age>=b.life||b.x<0||b.y<0||b.x>WW||b.y>WH;
    if(!remove&&b.hostile){
      const t=huntShotActorHit(x,y,xx,yy,p.x,p.y-6,b.r+5);
      if(t!==null&&t<=limit&&huntWallClear(buildings,x+(xx-x)*t,y+(yy-y)*t,p.x,p.y-6,.1)){b.x=x+(xx-x)*t;b.y=y+(yy-y)*t;
       const landed=damagePlayer(b.damage);
       if(b.style==='enemy-web'){
        addFx({kind:'silk-splat',x:b.x,y:b.y,color:'#d7e9db',t:.28,max:.28});
        if(landed&&mode==='playing'){
         const status=applyHuntWebRoot(p);
         if(status!=='grace')addFx({kind:'float',x:p.x,y:p.y-28,text:status==='root'?'SNARED':'WEB SHED',color:'#cfece1',t:.75,max:.75});
        }
       }
       remove=true;}
    }
    if(!remove&&!b.hostile){
     const hits=[];
     for(const e of spatial.queryRect((x+b.x)/2,(y+b.y)/2,Math.hypot(b.x-x,b.y-y)/2+23)){
       if(e.dead||b.hit.has(e.uid))continue;
       const t=huntShotActorHit(x,y,xx,yy,e.x,e.y-6,e.def.r+b.r);
       if(t===null||t>limit||!huntWallClear(buildings,x+(xx-x)*t,y+(yy-y)*t,e.x,e.y-6,.1))continue;hits.push({e,t});
     }
     if(hits.length>1)hits.sort((a,b)=>a.t-b.t);
     for(const {e,t} of hits){if(e.dead)continue;b.hit.add(e.uid);damageEnemy(e,b.damage);const hx=x+(xx-x)*t,hy=y+(yy-y)*t;addFx({kind:'burst',x:hx,y:hy,color:b.color,t:.17,max:.17});if(b.pierce<=0){b.x=hx;b.y=hy;remove=true;break;}b.pierce--;}
    }
    if(wall!==null&&!remove){remove=true;let broken=false;if(b.hostile){const contact=huntWallContact(buildings,x,y,xx,yy,b.r),hit=damageHuntWall(buildings,contact,Math.max(2,Math.min(13,b.damage*.85)));broken=!!hit?.broken;}addFx({kind:b.style==='enemy-web'&&!broken?'silk-splat':'burst',x:b.x,y:b.y,color:broken?'#d8b38a':b.style==='enemy-web'?'#d7e9db':'#b3a18c',t:broken?.32:.22,max:broken?.32:.22});}
    if(remove){if(b.blast>0){for(const e of spatial.queryRect(b.x,b.y,b.blast))if(!e.dead&&dist(e,b)<b.blast+e.def.r&&huntWallClear(buildings,b.x,b.y,e.x,e.y-6,.1))damageEnemy(e,b.damage*.75);addFx({kind:'ring',x:b.x,y:b.y,range:b.blast,color:b.color,t:.4,max:.4});if(b.style==='fire')addFx({kind:'ember-impact',x:b.x,y:b.y,color:b.color,t:.34,max:.34});}projectiles.splice(i,1);projPool.release(b);}
   }
 }
 function collectGems(dt){
  const xpMagnet=52*(1+(p.passives.magnet||0)*.18),itemRank=p.passives.itemmagnet||0,itemMagnet=itemRank>0?28+(itemRank-1)*10:0;
  for(let i=gems.length-1;i>=0;i--){const g=gems[i];g.age+=dt;
   const d=dist(g,p),magnet=g.kind==='xp'?xpMagnet:itemMagnet;if(d<magnet){const t=Math.min(1,dt*(g.age<.4?5:8));g.x+=(p.x-g.x)*t;g.y+=(p.y-g.y)*t;}
   if(d<8){
     if(g.kind==='xp'){emitSound('pickup');p.harvestCarry=(p.harvestCarry||0)+g.xp*(p.passives.harvest||0)*.12;const bonus=Math.floor(p.harvestCarry);p.harvestCarry-=bonus;xp+=g.xp+bonus;score+=g.xp;}
     else if(g.kind==='key'){p.keys=(p.keys||0)+g.xp;emitSound('key-pickup');addFx({kind:'float',x:p.x,y:p.y-19,text:'KEY +'+g.xp,color:'#f7d780',t:.8,max:.8});}
     else{emitSound('heal');p.hp=Math.min(p.maxHp,p.hp+18);addFx({kind:'float',x:p.x,y:p.y-19,text:'+18',color:'#abe995',t:.6,max:.6});}
     gems.splice(i,1);
   }
  }
 }
 function beginDash(move){
  if(p.dashCd>0||p.dash>0||p.webRoot>0)return false;
  const mag=Math.hypot(move.x,move.y);
  if(mag>.12){p.dashX=move.x/mag;p.dashY=move.y/mag;}
  else {p.dashX=-Math.sin(p.dir*Math.PI/4);p.dashY=Math.cos(p.dir*Math.PI/4);}
  emitSound('dash');p.dash=.23;p.dashCd=DASH_COOLDOWN;p.inv=Math.max(p.inv,.29);
  addFx({kind:'ring',x:p.x,y:p.y,color:'#96dbd5',range:20,t:.28,max:.28});
  return true;
 }
 function collectSigils(){
   // Explore the four named areas. Each shrine can be claimed only once
   // per run. No random item drops or inaccessible one-time traps.
   for(const shrine of shrines){
     if(shrine.claimed||Math.hypot(shrine.x-p.x,shrine.y-p.y)>13)continue;
     shrine.claimed=true;emitSound('sigil');score+=350;p.hp=Math.min(p.maxHp,p.hp+20);p.dashCd=0;
     addFx({kind:'ring',x:p.x,y:p.y,range:48,color:'#c9efd3',t:.5,max:.5});
     addFx({kind:'float',x:p.x,y:p.y-24,text:'SIGIL +350',color:'#e5f3bd',t:1.25,max:1.25});
   }
 }
 function spawnTreasure(x,y,id){
    if(objectives.some(o=>o.id===id)||objectives.length>=24)return;
    objectives.push({id,kind:'chest',x:clamp(x,20,WW-20),y:clamp(y,20,WH-20),progress:0,done:false});
 }
 function startObjective(w){
   const sites=LANDMARKS.filter(l=>l.kind!=='shrine'),site=sites[(w+Math.floor(random()*sites.length))%sites.length],offset=((w>>1)%3-1)*19;
   if(w>=2&&w<=12&&w%2===0)spawnTreasure(site.x+24+offset,site.y-10+offset,'wave:'+w);
   if(w>=3&&w<=11&&w%2===1)objectives.push({id:'zone:'+w,kind:'zone',x:site.x-25+offset,y:site.y+18-offset,progress:0,done:false});
 }
 function wakeZoneGuardian(o){
  if(o.guardianSpawned)return true;
  const existing=enemies.find(e=>e.guardianZone===o.id);
  if(existing){o.guardianSpawned=true;o.guardianUid=existing.uid;return true;}
  if(time<(o.guardianRetryAt||0))return false;
  o.guardianRetryAt=time+.5;
  if(enemies.length>=CAP){let far=-1,gap=-1;for(let i=0;i<enemies.length;i++){const e=enemies[i];if(e.mini||e.id==='beholder'||e.dead)continue;const d=dist(e,p);if(d>gap){gap=d;far=i;}}if(far<0)return false;enemies.splice(far,1);}
  const id=huntZoneGuardianKind(huntClimate(o.x,o.y),Number(String(o.id).split(':')[1])||wave),index=SURVIVOR_ENEMIES.findIndex(e=>e.id===id);
  if(index<0||!spawnEnemy(index,false,{mini:true,guardian:o}))return false;
  o.guardianSpawned=true;o.guardianUid=uid;delete o.guardianRetryAt;
  addFx({kind:'float',x:o.x,y:o.y-18,text:'GUARDIAN!',color:'#ffd38e',t:1.5,max:1.5});
  return true;
 }
 function updateObjectives(dt){
   for(const o of objectives){if(o.done)continue;
     if(o.kind==='zone'){if(huntZoneContains(o,p))o.progress=Math.min(HUNT_ZONE_DURATION,o.progress+dt);else o.progress=Math.max(0,o.progress-dt*.35);if(o.progress>=HUNT_ZONE_HALF&&!o.guardianSpawned)wakeZoneGuardian(o);if(o.progress>=HUNT_ZONE_DURATION){o.done=true;emitSound('treasure');score+=400;xp+=10;p.hp=Math.min(p.maxHp,p.hp+15);addFx({kind:'ring',x:o.x,y:o.y,range:HUNT_ZONE_RADIUS+12,color:'#c6ecb0',t:.65,max:.65});spawnTreasure(o.x,o.y,'reward:'+o.id)}}
     else if(dist(o,p)<15){if(!p.keys){if(!o.lockNotice||time-o.lockNotice>2){o.lockNotice=time;emitSound('chest-locked');addFx({kind:'float',x:o.x,y:o.y-19,color:'#f2b58a',text:'NEED KEY',t:1,max:1});}continue;}p.keys--;o.done=true;pendingChestRewards++;emitSound('chest-open');score+=Math.round(220*(1+(p.passives.fortune||0)*.12));xp+=8;p.hp=Math.min(p.maxHp,p.hp+25);p.dashCd=0;addFx({kind:'float',x:o.x,y:o.y-19,color:'#fbe4a0',text:'TREASURE',t:1,max:1});}
   }
 }
 function step(dt,move,secondary=false){
  if(mode!=='playing')return;const oldTime=time;time+=dt;waveBanner=Math.max(0,waveBanner-dt);p.inv=Math.max(0,p.inv-dt);p.attack=Math.max(0,p.attack-dt);
  p.dashCd=Math.max(0,p.dashCd-dt);tickHuntWeb(p,dt);
  if(secondary&&!p.lastSecondary)beginDash(move);
  p.lastSecondary=secondary;
  p.dash=Math.max(0,p.dash-dt);
  let desired=Math.min(13,Math.floor(time/waveSeconds)+1);
  if(desired>wave){wave=desired;emitSound('wave');waveBanner=3.3;score+=wave*30;startObjective(wave);
    if(wave===13){
      // Guarantee the final boss even if normal foes reached cap: retire the
      // most distant regular enemy (without XP or score) to free one slot.
      if(enemies.length>=CAP){let far=0;for(let i=1;i<enemies.length;i++)if(dist(enemies[i],p)>dist(enemies[far],p))far=i;enemies.splice(far,1);}
      spawnEnemy(12,true);
    }else {
      spawnEnemy(wave-1,true);spawnEnemy(wave-1,false);if(wave===3)spawnEnemy(13,false);
    }
  }
  if(wave===13&&!bossSpawned&&enemies.length<CAP)spawnEnemy(12,true);
 if(HUNT_ELITE_WAVES.includes(wave)&&!miniWaves.includes(wave)&&time%waveSeconds>Math.min(8,waveSeconds*.2)&&spawnEnemy(wave-1,false,{mini:true})){miniWaves.push(wave);waveBanner=Math.max(waveBanner,1.7);}
 regenClock+=dt;if(regenClock>=4){regenClock-=4;p.hp=Math.min(p.maxHp,p.hp+(p.passives.regen||0));}
  const speed=69*(1+(p.passives.swift||0)*.08),dashing=p.dash>0;
  const rooted=p.webRoot>0,mx=rooted?0:dashing?p.dashX:move.x,my=rooted?0:dashing?p.dashY:move.y;
  if(dashing&&Math.floor(time*45)%2===0)addFx({kind:'dash',x:p.x,y:p.y,color:'#83c4bc',t:.20,max:.20,dir:p.dir});
  const beforeX=p.x,beforeY=p.y;
  moveActor(p,mx*speed*(dashing?2.6:1),my*speed*(dashing?2.6:1),dt);p.moving=Math.hypot(mx,my)>.12;if(p.moving)p.dir=survivorDirection(mx,my,p.dir);else if(rooted&&Math.hypot(move.x,move.y)>.12)p.dir=survivorDirection(move.x,move.y,p.dir);
  playerMotionX=(p.x-beforeX)/dt;playerMotionY=(p.y-beforeY)/dt;
  treeWiggle.approach(p.x,p.y,p.x-beforeX,p.y-beforeY,time);
  const flameWeapon=p.weapons.find(w=>w.id==='flamepath');
  if(flameWeapon&&Math.hypot(p.x-beforeX,p.y-beforeY)>.01&&huntWater(p.x,p.y)==='land')flamePath.deposit(p.x,p.y,flamePathStats(flameWeapon.level,weaponStats(flameWeapon,p)));

  // Ambient ecology is a separate low-frequency pulse. Wave mobs still
  // arrive in their original escalating order; the local population never
  // outnumbers the wave population or violates the offscreen admission rule.
  if(wave>=2&&Math.floor(time/12)>Math.floor(oldTime/12)&&enemies.filter(e=>e.local).length<6){
    const pool=huntLocalTypes(p.x,p.y,wave);if(pool.length){const i=pool[Math.floor(random()*pool.length)];spawnEnemy(i,false,{local:true});}
  }
  spawnClock-=dt;
  if(spawnClock<=0&&enemies.length<CAP&&wave===1){
    const phase=huntOpeningPhase(time,waveSeconds),target=huntOpeningTarget(time,waveSeconds);
    const alive=enemies.reduce((n,e)=>n+Number(!e.dead),0);
    if(alive<target){
      // Every admitted enemy is outside the viewport and counts as incoming
      // until defeated; extra faraway mobs cannot turn the screen into a
      // surprise horde when a target briefly falls.
      const roll=random(),needsRat=phase>=1&&phase<=3&&alive>0&&!enemies.some(e=>!e.dead&&e.id==='rat');
      spawnEnemy(needsRat?14:huntOpeningKind(phase,roll),false);
      spawnClock=Math.max(.30,Math.min(1,waveSeconds/40*.82));
    }else spawnClock=Math.max(.18,Math.min(.42,waveSeconds/40*.36));
  }
  if(spawnClock<=0&&enemies.length<CAP&&wave>=2){
    // Escalating spawn density, with named type introduced each wave and older
    // threats retained. Final boss keeps a manageable escort.
    const maxType=Math.min(11,wave-1), roll=random();
    let i=roll<.55?maxType:Math.floor(random()*(maxType+1));
    if(wave===13)i=roll<.38?0:roll<.7?8:Math.floor(random()*12);
    if(wave>=2&&wave<=9&&roll>1-(wave<=4?.20:wave<=6?.16:.10))i=13;
    if(wave<=4&&roll<[.27,.19,.12,.07][wave-1])i=14;
    spawnEnemy(i);
    spawnClock=huntPressure(wave).spawn/huntSpawnIntensity(time,waveSeconds);
    if(wave>=3&&random()<huntPressure(wave).extra&&enemies.length<CAP)spawnEnemy(Math.floor(random()*(maxType+1)));
  }
  // Periodic packs/rings produce the characteristic horde pressure rather
  // than relying solely on single enemies from random sides. Lower waves
  // introduce modest packs; later waves squeeze running paths from all sides.
  // Burst admission obeys the same hard live-entity cap.
  if(wave>=2)burstClock-=dt;
  if(wave>=2&&burstClock<=0){
    const count=Math.min(CAP-enemies.length,huntPressure(wave).pack);
    const a=random()*TAU, pattern=wave%4;
    for(let i=0;i<count;i++){
      const angle=pattern===0?a+i*TAU/count:pattern===1?a+(i-(count-1)/2)*.13:pattern===2?a+(i%2)*Math.PI+(Math.floor(i/2)-count/4)*.19:a+(i%3)*TAU/3+(Math.floor(i/3)-count/6)*.16;
      const radius=185+random()*37;
      let kind=wave===13?(random()<.52?0:random()<.7?8:Math.floor(random()*12)):random()<.65?wave-1:Math.floor(random()*wave);if(wave>=2&&wave<=6&&i%7===6)kind=13;if(wave<=3&&i%4===1)kind=14;
      spawnEnemy(kind,false,{angle,radius});
    }
    burstClock=huntPressure(wave).packTime;
  }
  spatial.insertAll(enemies);for(const e of enemies){if(mode!=='playing')break;updateEnemy(e,dt);}
  if(mode!=='playing')return;
  // Refresh index after actual movement before checking weapons and projectiles.
  spatial.insertAll(enemies);
  for(const w of p.weapons){if(mode!=='playing')break;weaponAttack(w,dt);}
  if(mode!=='playing')return;
  flamePath.update(dt,(x,y,r)=>spatial.queryRect(x,y,r),damageEnemy);
  if(mode!=='playing')return;
  updateProjectiles(dt);
 for(let i=friendlyZones.length-1;i>=0;i--){const z=friendlyZones[i];z.t-=dt;if(z.t<=0){for(const e of spatial.queryRect(z.x,z.y,z.r))if(!e.dead&&dist(e,z)<z.r+e.def.r)damageEnemy(e,z.damage,z.slow);addFx({kind:'ring',x:z.x,y:z.y,range:z.r,color:z.color,t:.38,max:.38});friendlyZones.splice(i,1);}}
 for(const t of trails){t.t-=dt;if(t.t>0&&p.inv<=0&&dist(t,p)<8&&huntWallClear(buildings,t.x,t.y,p.x,p.y,0))huntPoisonApply(p);}trails=trails.filter(t=>t.t>0);
  if(mode!=='playing')return;
  for(let i=hazards.length-1;i>=0;i--){const h=hazards[i];h.t-=dt;if(h.kind==='poison'){if(h.t<=0)hazards.splice(i,1);else if(p.inv<=0&&dist(h,p)<h.r&&huntWallClear(buildings,h.x,h.y,p.x,p.y,0))huntPoisonApply(p);continue;}if(!h.active&&h.t<=0){h.active=true;h.t=.27;h.max=.27;if(dist(h,p)<h.r)damagePlayer(h.damage);}else if(h.active&&h.t<=0)hazards.splice(i,1);}
  if(mode!=='playing')return;
  huntPoisonStep(p,dt,a=>damagePlayer(a,true));if(mode!=='playing')return;
  enemies=enemies.filter(e=>!e.dead);
  collectGems(dt);collectSigils();updateObjectives(dt);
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
  while(t>1e-7&&mode==='playing'){const h=Math.min(t,MAX_STEP);step(h,move,!!input.secondary);t-=h}
  notify();return getState();
 }
 function drawTile(c,id,x,y,scale=1){if(!terrainAtlas||typeof art.drawArcadeTile!=='function')return false;return art.drawArcadeTile(c,terrainAtlas,{id,x,y,scale});}
 function groundTile(c,x,y,xx,yy){
   const layout=survivorLayout(runSeed);
   paintHuntGround(c,x,y,xx,yy,(a,b)=>survivorPathAt(layout,a,b)||Math.hypot(a-WW*.50,b-WH*.50)<24||buildings.some(h=>Math.abs(a-h.x-h.w/2)<6&&b>h.y+h.h-2&&b<h.y+h.h+18),layout.id);
 }
 function groundChunk(x,y){
   const size=128,key=x+':'+y;
   groundCache??=new Map();
   if(groundCache.has(key)){const off=groundCache.get(key);groundCache.delete(key);groundCache.set(key,off);return off;}
   let off;
   try{if(typeof OffscreenCanvas!=='undefined')off=new OffscreenCanvas(size,size);else if(canvas?.ownerDocument?.createElement){off=canvas.ownerDocument.createElement('canvas');off.width=size;off.height=size}}
   catch{return null}
   if(!off)return null;const cc=off.getContext?.('2d');if(!cc)return null;
   cc.imageSmoothingEnabled=false;
   for(let j=0;j<size;j+=16)for(let i=0;i<size;i+=16)groundTile(cc,x+i,y+j,i,j);
   cc.fillStyle='rgba(22,31,37,.16)';cc.fillRect(0,0,size,size);
   if(groundCache.size>=28)groundCache.delete(groundCache.keys().next().value);
   groundCache.set(key,off);return off;
 }
 function landmark(c,l,cx,cy){
   const x=px(l.x-cx),y=px(l.y-cy);
   if(l.kind==='grave'){
     for(const [dx,dy] of [[-34,-15],[10,-17],[-35,17],[15,15]]){if(mode==='title'||!p)drawTile(c,'gravestone',x+dx,y+dy,1.5);drawTile(c,'moss_stones',x+dx+2,y+dy+16);}
   }else if(l.kind==='marsh'){
     for(const [dx,dy] of [[-20,-11],[1,-8],[-8,7],[17,12]])drawTile(c,'fern',x+dx,y+dy);
     c.fillStyle='#60857c';for(let i=0;i<5;i++)c.fillRect(x-20+i*9,y+8+(i%2)*4,4,1);
   }else if(l.kind==='ruin'){
     // Plinths and fallen wall faces, warm edge highlights and long contact shadows.
     for(const [dx,dy,height] of [[-30,-15,17],[-8,-20,25],[17,-17,13],[27,17,18],[-23,17,9]]){
       c.fillStyle='#171e24';c.fillRect(x+dx,y+dy+4,17,5);c.fillStyle='#565c5d';c.fillRect(x+dx,y+dy-height,12,height+4);
       c.fillStyle='#363d49';c.fillRect(x+dx+8,y+dy-height,4,height+4);c.fillStyle='#84887d';c.fillRect(x+dx-1,y+dy-height-2,13,3);
       c.fillStyle='#353b42';for(let b=5;b<height;b+=5)c.fillRect(x+dx,y+dy-height+b,12,1);
       drawTile(c,'moss_stones',x+dx-2,y+dy+2);
     }
   }else if(l.kind==='frost'){
     for(const [dx,dy] of [[-26,-10],[19,-16],[-14,15],[20,13]])drawTile(c,'snow_pine',x+dx,y+dy-17,2);
     if(huntClimate(l.x,l.y)==='snow'){drawTile(c,'ice_crystal',x-8,y-10,1.5);drawTile(c,'ice_crystal',x+5,y+7);}
   }else{
     // Courtyard with a stepped moon shrine and matching four watch lanterns.
     for(const [dx,dy] of [[-39,-26],[32,-26],[-39,23],[32,23]]){drawHuntLanternGlow(c,x+dx+7,y+dy+15);drawTile(c,'lantern',x+dx,y+dy);}
     c.fillStyle='#1d2b32';c.fillRect(x-16,y+8,33,6);c.fillStyle='#687576';c.fillRect(x-15,y+4,31,6);c.fillStyle='#a2a49a';c.fillRect(x-13,y+3,27,1);
     drawTile(c,'shrine',x-12,y-17,1.5);drawTile(c,'runes',x-8,y+12);
     // Grounded low monastery walls frame the sanctuary, but stay passable.
     for(const [xx,yy] of [[-47,-34],[35,-34],[-47,31],[35,31]]){c.fillStyle='#263b3f';c.fillRect(x+xx,y+yy+3,15,5);c.fillStyle='#5f726b';c.fillRect(x+xx,y+yy-1,14,5);c.fillStyle='#829487';c.fillRect(x+xx+1,y+yy-2,12,2);}
   }
 }
 function background(c,cx,cy){
   c.fillStyle='#17262b';c.fillRect(0,0,SURVIVOR_WIDTH,SURVIVOR_HEIGHT);
   for(let y=Math.floor(cy/128)*128;y<cy+SURVIVOR_HEIGHT;y+=128)for(let x=Math.floor(cx/128)*128;x<cx+SURVIVOR_WIDTH;x+=128){
    const off=groundChunk(x,y);
    if(off)c.drawImage(off,x-cx,y-cy);
    else for(let j=0;j<128;j+=16)for(let i=0;i<128;i+=16)groundTile(c,x+i,y+j,x+i-cx,y+j-cy);
   }
   drawHuntWaterRipples(c,cx,cy,SURVIVOR_WIDTH,SURVIVOR_HEIGHT,mode==='title'?attractTime:time);
   // Native-inspired flora, pine clusters and crystals. Decorations are quiet
   // background landmarks rather than collision traps; solid map edge only.
   for(const v of terrainIndex.query(cx-32,cy-32,cx+SURVIVOR_WIDTH+32,cy+SURVIVOR_HEIGHT+32)){if(v.x<cx-28||v.x>cx+SURVIVOR_WIDTH+28||v.y<cy-28||v.y>cy+SURVIVOR_HEIGHT+28)continue;
    const x=px(v.x-cx),y=px(v.y-cy);
    if(huntWater(v.x,v.y)==='deep'||huntWater(v.x,v.y)==='shallow'||buildings.some(b=>v.x>b.x-12&&v.x<b.x+b.w+12&&v.y>b.y-16&&v.y<b.y+b.h+12))continue;
    if(huntClimate(v.x,v.y)==='desert'&&v.k!==8){if(v.k>=5){c.fillStyle='#536746';c.fillRect(x-2,y-7,4,8);c.fillRect(x-5,y-5,3,2);c.fillRect(x+2,y-3,3,2);c.fillStyle='#91a568';c.fillRect(x-1,y-6,1,6);}continue;}
    if(v.k===8){
      c.fillStyle='#15282c';c.fillRect(x-18,y-7,37,15);c.fillStyle='#263337';c.fillRect(x-17,y-11,35,18);c.fillStyle='#535d59';c.fillRect(x-16,y-9,32,14);
      c.fillStyle='#4c5c67';c.fillRect(x-17,y-23,15,11);c.fillRect(x-14,y-26,11,4);c.fillStyle='#84918e';c.fillRect(x-16,y-24,11,3);c.fillStyle='#313f43';c.fillRect(x-15,y-19,12,2);c.fillStyle='#627570';c.fillRect(x-15,y-16,4,3);
      c.fillStyle='#90958a';c.fillRect(x-16,y-13,32,3);c.fillRect(x-16,y-13,4,18);c.fillRect(x+12,y-13,4,18);
      c.fillStyle='#717d73';c.fillRect(x-15,y-10,3,13);c.fillRect(x+13,y-10,2,13);
      c.fillStyle='#b1b3a0';c.fillRect(x-15,y-13,3,2);c.fillRect(x+12,y-13,3,2);
      for(const [dx,dy] of [[-12,-8],[4,-8],[11,2],[-16,2]])drawTile(c,'moss_stones',x+dx,y+dy);
    }else if(v.k<5){
      if(v.k===2&&!huntGroundFlowerAllowed(v.x,v.y))continue;
      if(v.k<=2&&drawTile(c,v.k===2?'flowers':'sprigs',x-7,y-11))continue;
      c.fillStyle=v.k===0?'#305047':v.k===1?'#293f3a':v.k===2?'#526548':'#263936';c.fillRect(x,y,2,1);if(v.k<3){c.fillRect(x+1,y-2,1,2);c.fillRect(x-1,y-1,1,1);}
    }else {
      const region=regionAt(v.x,v.y);
      if(v.k===5&&region.id!=='marsh'&&region.id!=='frost'&&mode!=='title'&&p)continue;
      const id=huntDecorTile(v.x,v.y,v.k,v.variant,region.id);
      if(id==='tree'||id==='pine'||id==='snow_pine'){
        if(mode!=='title'&&p)continue;
        const scale=v.variant===0?1.5:2; if(drawTile(c,id,x-8*scale,y-14.5*scale,scale)||drawTile(c,'tree',x-8*scale,y-14.5*scale,scale))continue;
      }else if(drawTile(c,id,x-8,y-10)||drawTile(c,v.k===7?'shrine':'gravestone',x-8,y-10))continue;
      if(v.k===5){c.fillStyle='#253638';c.fillRect(x-3,y-9,7,9);c.fillRect(x-2,y-10,5,2);c.fillStyle='#36494a';c.fillRect(x-2,y-7,5,1);c.fillRect(x-1,y-5,3,1);}
      else{c.fillStyle='#283e38';c.fillRect(x-4,y-4,9,4);c.fillRect(x-2,y-7,5,3);c.fillStyle='#34483e';c.fillRect(x-2,y-5,2,2);}
    }
   }
   for(const l of LANDMARKS)if(l.x>cx-70&&l.x<cx+SURVIVOR_WIDTH+70&&l.y>cy-70&&l.y<cy+SURVIVOR_HEIGHT+70)landmark(c,l,cx,cy);
   // Progressive night-to-dawn palette; deliberately shade only the floor so
   // sprites, gems and attack telegraphs retain their high contrast.
   c.globalAlpha=wave>=11?.10:wave>=8?.13:wave>=4?.08:.04;
   c.fillStyle=wave>=11?'#e4bc79':wave>=8?'#5d486f':wave>=4?'#3b5577':'#1d3144';
   c.fillRect(0,0,SURVIVOR_WIDTH,SURVIVOR_HEIGHT);c.globalAlpha=1;
   c.strokeStyle='#5a6050';c.lineWidth=2;c.strokeRect(px(-cx)+2,px(-cy)+2,WW-4,WH-4);
 }
 function fallbackSprite(c,id,x,y,flash){
   const hero=id==='hero'; c.fillStyle=flash?'#fff3cc':hero?'#b6ca93':'#ab8d8a';c.fillRect(px(x)-3,px(y)-11,7,8);
   c.fillStyle=hero?'#edc5a4':'#cdbda7';c.fillRect(px(x)-2,px(y)-15,5,4);
   c.fillStyle='#1d2532';c.fillRect(px(x)-3,px(y)-3,2,3);c.fillRect(px(x)+2,px(y)-3,2,3);
 }
 function drawSprite(c,id,x,y,dir,action,frame,scale=1,flash=false){
   if(id==='rat'){drawHuntRat(c,{x,y,dir,action,frame,scale,flash});return;}
   if(atlas&&typeof art.drawArcadeSprite==='function'&&art.drawArcadeSprite(c,atlas,{id,x:px(x),y:px(y),direction:dir,action,frame,scale,flash}))return;
   fallbackSprite(c,id,x,y,flash);
 }
 function ring(c,x,y,r,color,width=1,aspect=.76){
   c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.ellipse(px(x),px(y),Math.max(1,r),Math.max(1,r*aspect),0,0,TAU);c.stroke();
 }
 function drawKey(c,x,y){ // 13px brass key: round open bow, long shaft and two distinct teeth.
   const rows=['..ooo........','.ohgdo.......','og...do......','oh...hogggooo','od...goggggdo','.ogggdo...dgo','..ooo....ogo.','.........ooo.'],pal={o:'#493d30',g:'#e4b655',h:'#fff1a2',d:'#a07136'};
   for(let dy=0;dy<rows.length;dy++)for(let dx=0;dx<rows[dy].length;dx++){const col=pal[rows[dy][dx]];if(col){c.fillStyle=col;c.fillRect(x+dx-5,y+dy-4,1,1);}}
 }
 function drawHeart(c,x,y){
  // Six-pixel-high original red heart, with low-cost stepped rose glow.
  const old=c.globalAlpha;c.globalAlpha=old*.12;c.fillStyle='#fa8d92';c.fillRect(x-4,y-3,9,7);c.fillRect(x-3,y-4,7,9);
  c.globalAlpha=old;const rows=['.oo.oo.','ohrorho','orRRRro','.orRro.','..oro..','...o...'],pal={o:'#653b47',r:'#d85b69',R:'#f38991',h:'#ffd9cd'};
  for(let yy=0;yy<rows.length;yy++)for(let xx=0;xx<rows[yy].length;xx++){const color=pal[rows[yy][xx]];if(color){c.fillStyle=color;c.fillRect(x+xx-3,y+yy-3,1,1);}}
 }
 function drawGame(c){
  if(!p)return;const cx=px(clamp(p.x-SURVIVOR_WIDTH*.5,0,WW-SURVIVOR_WIDTH)),cy=px(clamp(p.y-SURVIVOR_HEIGHT*.5,-31,WH-SURVIVOR_HEIGHT+12));
  background(c,cx,cy);
  // Weather is behind pickups, combat feedback, actors, roofs and the HUD.
  drawHuntSnow(c,runSeed,time,cx,cy,SURVIVOR_WIDTH,SURVIVOR_HEIGHT);
  for(const b of buildings)if(b.x+b.w>cx-16&&b.x<cx+SURVIVOR_WIDTH+16&&b.y+b.h>cy-16&&b.y<cy+SURVIVOR_HEIGHT+20)paintHuntHouseBase(c,b,cx,cy);
  const onscreen=(o,m=40)=>o.x>=cx-m&&o.x<=cx+SURVIVOR_WIDTH+m&&o.y>=cy-m&&o.y<=cy+SURVIVOR_HEIGHT+m;
  for(const shrine of shrines){if(!onscreen(shrine,18))continue;
    const x=px(shrine.x-cx),y=px(shrine.y-cy),lift=shrine.claimed?0:Math.round(Math.sin(time*3)*2);
    c.fillStyle='#14272e';c.fillRect(x-10,y-3,20,6);c.fillStyle='#627879';c.fillRect(x-7,y-3,14,4);c.fillStyle='#8ca19a';c.fillRect(x-5,y-4,10,2);
    if(!shrine.claimed){ring(c,x,y,13,'#a2bb9c',1);const b=y-9+lift;
      c.fillStyle='#46777c';c.fillRect(x-4,b-2,9,5);c.fillRect(x-2,b-4,5,9);c.fillStyle='#b7efe4';c.fillRect(x-3,b-2,7,4);c.fillRect(x-1,b-4,3,8);c.fillStyle='#f7ffdc';c.fillRect(x-1,b-2,2,3);
    }else{c.fillStyle='#41514f';c.fillRect(x-3,y-6,7,3);}
   }
   for(const o of objectives){if(o.done||!onscreen(o,HUNT_ZONE_RADIUS+12))continue;const x=px(o.x-cx),y=px(o.y-cy);
    if(o.kind==='zone'){drawHuntControlZone(c,x,y,o,huntZoneContains(o,p));bar(c,x-23,y-HUNT_ZONE_RADIUS-7,46,3,o.progress/HUNT_ZONE_DURATION,'#d0e99c','#304e46');}
    else{c.fillStyle='#34282e';c.fillRect(x-7,y-6,15,11);c.fillStyle='#b27b50';c.fillRect(x-6,y-5,13,8);c.fillStyle='#f1d283';c.fillRect(x-5,y-6,11,2);c.fillRect(x-1,y-4,3,5);c.fillStyle='#f8ecc2';c.fillRect(x,y-2,1,2);}
  }
  for(const t of trails){if(!onscreen(t,8))continue;const x=px(t.x-cx),y=px(t.y-cy),r=Math.ceil(Math.min(1,t.t/HUNT_SLIME_TRAIL_TIME)*5);c.globalAlpha=Math.min(.65,t.t);c.fillStyle='#99bd60';c.fillRect(x-r,y-2,r*2+1,3);c.fillStyle='#bbd47e';c.fillRect(x-r+1,y-2,Math.max(1,r*2-1),1);c.globalAlpha=1;}
  for(const z of flamePath.patches)if(onscreen(z,20))drawFlamePatch(c,z,cx,cy,time);
  for(const f of fx)if(f.kind==='ring'&&onscreen(f,f.range))drawHuntArea(c,f.x-cx,f.y-cy,f.range,f.color,1-f.t/f.max,'impact');
  for(const z of friendlyZones){if(onscreen(z,45)){drawHuntArea(c,z.x-cx,z.y-cy,z.r,z.color,1-Math.max(0,z.t)/(z.kind==='meteor'?.52:.3),'warning');if(z.kind==='meteor'){c.fillStyle=z.color;c.fillRect(px(z.x-cx)-1,px(z.y-cy-z.t*50),3,7);}}}
  for(const h of hazards){if(!onscreen(h,50))continue;if(h.kind==='poison')drawHuntPoisonPool(c,h,h.x-cx,h.y-cy,time);else drawHuntArea(c,h.x-cx,h.y-cy,h.r,h.active?'#f9cd8b':'#d57566',1-h.t/h.max,h.active?'impact':'warning');}
  for(const g of gems){if(!onscreen(g,8))continue;const x=px(g.x-cx),y=px(g.y-cy);if(g.kind==='xp'){
     const hue=g.xp>=5?'#d4a5ed':'#6fcbbb',by=y+Math.round(Math.sin(time*2.8+(g.x+g.y)*.13));c.fillStyle=hue;c.globalAlpha=.13;c.fillRect(x-2,by-4,5,8);c.fillRect(x-4,by-2,9,4);c.globalAlpha=.26;c.fillRect(x-2,by-2,5,4);c.globalAlpha=.82;c.fillRect(x-1,by-2,3,4);c.fillRect(x-2,by-1,5,2);c.globalAlpha=1;c.fillStyle='#effac7';c.fillRect(x-1,by-2,1,2);
   }else if(g.kind==='key'){const by=y-1+Math.round(Math.sin(time*2.8+(g.x+g.y)*.13));c.fillStyle='#19282c66';c.fillRect(x-3,y+4,9,2);drawKey(c,x,by);}else{const by=y+Math.round(Math.sin(time*2.8+(g.x+g.y)*.13));drawHeart(c,x,by);}
  }
  for(const w of p.weapons)if(WEAPONS[w.id].kind==='orbit'){
    const a=weaponStats(w,p),n=Math.min(10,WEAPONS[w.id].count+Math.floor((w.level-1)/2)+(a.evolved?2:0));
    for(let i=0;i<n;i++){const an=time*2.5+i*TAU/n,x=px(p.x-cx+Math.cos(an)*a.range),y=px(p.y-cy+Math.sin(an)*a.range*.72);for(let t=3;t>=1;t--){const b=an-t*.18;c.globalAlpha=.15+.11*(4-t);c.fillStyle='#d9a1ec';c.fillRect(px(p.x-cx+Math.cos(b)*a.range)-1,px(p.y-cy+Math.sin(b)*a.range*.72)-1,3-t%2,3-t%2);}c.globalAlpha=1;c.fillStyle='#6a487d';c.fillRect(x-3,y-3,7,7);c.fillStyle='#e4baf3';c.fillRect(x-2,y-2,5,5);c.fillStyle='#fff3cb';c.fillRect(x-1,y-2,2,2);}
  }
  for(const d of deaths)if(onscreen(d)&&!drawHuntDeath(c,d,d.x-cx,d.y-cy))drawSprite(c,d.id,d.x-cx,d.y-cy,d.dir,'death',clamp(Math.floor((.42-d.t)/.105),0,3),d.id==='beholder'?2:1);
  const visibleBuildings=buildings.filter(b=>b.x+b.w>cx-16&&b.x<cx+SURVIVOR_WIDTH+16&&b.y+b.h>cy-16&&b.y<cy+SURVIVOR_HEIGHT+20);
  const visibleDecor=terrainIndex.query(cx-34,cy-34,cx+SURVIVOR_WIDTH+34,cy+SURVIVOR_HEIGHT+34);
  const trees=visibleDecor.filter(v=>v.k===6&&huntClimate(v.x,v.y)!=='desert'&&huntWater(v.x,v.y)==='land'&&onscreen(v,34));
  for(const v of trees){const x=px(v.x-cx),y=px(v.y-cy),r=v.variant===0?9:12;c.fillStyle='rgba(24,43,40,.38)';c.fillRect(x-r+2,y-5,r*2-4,7);c.fillRect(x-r,y-3,r*2,3);c.fillStyle='rgba(23,38,35,.20)';c.fillRect(x-r+4,y+2,r*2-5,2);}
  const graves=visibleDecor.filter(v=>v.k===5&&huntClimate(v.x,v.y)!=='desert'&&huntWater(v.x,v.y)==='land'&&!['frost','marsh'].includes(regionAt(v.x,v.y).id)).map(v=>({x:v.x,y:v.y,scale:1}));
  const site=LANDMARKS.find(v=>v.kind==='grave');
  for(const [dx,dy] of [[-34,-15],[10,-17],[-35,17],[15,15]]){const v={x:site.x+dx+12,y:site.y+dy+19,scale:1.5};if(onscreen(v,28))graves.push(v);}
  for(const v of graves){c.fillStyle='rgba(20,28,34,.30)';c.fillRect(px(v.x-cx-5*v.scale),px(v.y-cy-2),Math.round(10*v.scale),3);}
  const actors=[...enemies.filter(e=>!e.dead&&onscreen(e)),{...p,id:'hero',hero:true},...visibleBuildings.flatMap(b=>huntHouseDepthSubjects(b,p)),...trees.map(v=>({tree:v,y:v.y})),...graves.map(v=>({grave:v,y:v.y})),...projectiles.filter(b=>onscreen(b,b.style==='fire'?30:8)).map(b=>({bullet:b,y:b.y}))].sort((a,b)=>a.y-b.y);
  for(const e of actors){
    if(e.bullet){const b=e.bullet;const x=px(b.x-cx),y=px(b.y-cy);if(b.style==='fire'&&!b.hostile){drawHuntEmber(c,b,x,y);continue;}if(b.style==='enemy-web'){drawHuntWebProjectile(c,x,y,b.vx,b.vy,b.age);continue;}if(b.style==='enemy-arrow'){drawHuntArrow(c,x,y,b.vx,b.vy);continue;}if(b.style==='enemy-fire'){const v=Math.hypot(b.vx,b.vy)||1,dx=b.vx/v,dy=b.vy/v;c.fillStyle='#f7a14d';c.globalAlpha=.15;c.fillRect(x-4,y-5,9,11);c.fillRect(x-5,y-4,11,9);c.globalAlpha=.28;c.fillRect(x-3,y-3,7,7);c.globalAlpha=1;for(let j=4;j>=1;j--){c.fillStyle=j>2?'#ae4b39':'#f18a43';const sz=j>2?1:2;c.fillRect(px(x-dx*j*2),px(y-dy*j*2),sz,sz);}c.fillStyle='#ef793c';c.fillRect(x-2,y-1,5,3);c.fillRect(x-1,y-2,3,5);c.fillStyle='#ffe4a1';c.fillRect(px(x+dx),px(y+dy),2,2);continue;}if(!b.hostile){c.globalAlpha=.32;c.fillStyle=b.color;c.fillRect(px(x-b.vx*.03),px(y-b.vy*.03),2,2);c.globalAlpha=1;}c.fillStyle=b.color;c.fillRect(x-2,y-1,5,3);c.fillRect(x-1,y-2,3,5);c.fillStyle='#fff3ca';c.fillRect(x,y,1,1);continue;}
    if(e.house){paintHuntHouseTop(c,e.house,cx,cy,e.cutaway,e.part);continue;}
    if(e.grave){const v=e.grave,x=px(v.x-cx),y=px(v.y-cy);
      if(!drawTile(c,'gravestone',x-8*v.scale,y-13*v.scale,v.scale)){c.fillStyle='#37464a';c.fillRect(x-4,y-10,8,10);c.fillStyle='#788582';c.fillRect(x-3,y-9,5,7);c.fillStyle='#53645f';c.fillRect(x-3,y-4,5,1);}continue;}
    if(e.tree){const v=e.tree,x=px(v.x-cx),y=px(v.y-cy),scale=v.variant===0?1.5:2,cl=huntClimate(v.x,v.y);
      const id=cl==='snow'?'snow_pine':regionAt(v.x,v.y).id==='marsh'?'tree':v.variant%2===0?'pine':'tree';
      // The entire sprite is anchored at its trunk. Actor feet north of
      // that contact are behind the crown; foreground players draw over it.
      // A close player remains visible through a restrained translucent canopy.
      if(p.y<v.y&&p.y>v.y-27&&Math.abs(p.x-v.x)<14)c.globalAlpha=.58;
      treeWiggle.draw(c,v,x,y,14.5*scale,time,()=>{if(!drawTile(c,id,x-8*scale,y-14.5*scale,scale)){c.fillStyle='#283e38';c.fillRect(x-6,y-14,13,11);c.fillStyle='#69543d';c.fillRect(x-1,y-3,3,3);}});
      c.globalAlpha=1;continue;}
    const x=e.x-cx,y=e.y-cy; const boss=e.id==='beholder';
    if(e.mini){ring(c,x,y,16,'#e4c17b',1);pixText(c,huntEliteProfile(e.id)?.name||'ELITE',x,y-43,'#f6cf8d',1,'center');}
    if(e.warning>0&&e.id!=='spider'){if(e.zombieVariant==='bloated')ring(c,x,y,HUNT_BLOAT_RADIUS,'#d5db7a',1,1);else ring(c,x,y,e.def?.r+8||18,'#e6a476',1);
      if((['dash','pounce','bowman'].includes(e.def?.behavior)||boss||['fan','lunge','embers'].includes(huntEliteProfile(e.mini?e.id:'')?.kind))&&Number.isFinite(e.angle)){
       c.fillStyle='#e7ad7e';const range=e.def.behavior==='dash'?32:25;
       for(let j=11;j<=range;j+=5)c.fillRect(px(x+Math.cos(e.angle)*j),px(y+Math.sin(e.angle)*j)-1,2,2);
      }
    }
    if(!e.hero){const appear=clamp(e.age/.32,0.22,1);c.globalAlpha=appear*(e.id==='ghost'?.63+.28*Math.abs(Math.sin(e.age*2+e.phase)):1);if(e.age<.32)ring(c,x,y,e.def.r+3+e.age*7,'#78988b',1);}
    if(e.hero&&p.inv>0&&Math.floor(time*12)%2)c.globalAlpha=.45;
    c.fillStyle='rgba(24,39,37,.42)';c.fillRect(px(x)-(boss?9:5),px(y)-1,boss?19:11,boss?3:2);
    if(e.hero){c.fillStyle='#9bc1a1';c.fillRect(px(x)-5,px(y)+2,2,1);c.fillRect(px(x)+4,px(y)+2,2,1);}
    const action=e.attack>0||e.warning>0&&(e.id==='wolf'||e.id==='spider'&&e.mini||e.zombieVariant==='bloated')?'attack':e.moving?'walk':'idle',frame=e.warning>0&&(e.id==='wolf'||e.id==='spider'&&e.mini)?0:Math.floor(time*(action==='idle'?3:e.zombieVariant==='runner'?13:e.zombieVariant==='bloated'?5:8)+(e.phase||0))%4;
    const water=huntWater(e.x,e.y),swims=water==='deep'&&!['bat','ghost','beholder'].includes(e.id);
    const actorDraw=(yy)=>{const poseAction=swims?'walk':action,scale=boss?2:e.mini?2:e.id==='imp'?.75:e.id==='tree_ent'?1.25:1,drawBase=()=>drawSprite(c,e.id==='skeleton_archer'?'skeleton':e.id,x,yy,e.dir,poseAction,frame,scale,e.hit>0);if(e.hero)drawHuntPoisonActor(c,p,x,yy,()=>drawHuntEquippedHero(c,p,{x,y:yy,dir:e.dir,action:poseAction,frame,scale,drawBase}));else{if(e.id==='tree_ent')drawHuntRootFoot(c,x,yy,e.dir,frame,scale);if(e.id==='skeleton'&&e.huntGear)drawHuntSkeletonGear(c,e,{x,y:yy,dir:e.dir,action:poseAction,frame,scale,drawBase});else drawHuntZombieVariant(c,e,x,yy,drawBase);if(e.id==='skeleton_archer')drawHuntBow(c,x,yy,e.dir,e.warning,e.attack);}};
    if(swims||water==='shallow'&&!['bat','ghost','beholder'].includes(e.id))paintHuntWaterActor(c,x,y,swims,frame,actorDraw);else actorDraw(y);
    c.globalAlpha=1;
    if(e.mini&&e.id==='spider'&&e.warning>0&&Number.isFinite(e.angle))drawHuntWebWarning(c,x,y,e.angle,e.warning,time);
    if(e.hero&&p.webRoot>0)drawHuntWebSnare(c,x,y,p.webRoot);
    if(!e.hero&&!boss&&(e.mini||e.hp<e.maxHp&&e.hit>0)){c.fillStyle='#38232a';const width=e.mini?32:14,top=px(y)-(e.mini?37:23);c.fillRect(px(x)-width/2,top,width,2);c.fillStyle='#d5a08a';c.fillRect(px(x)-width/2,top,Math.max(1,Math.floor(width*e.hp/e.maxHp)),2);}
  }

  for(const f of fx){if(!onscreen(f,140))continue;const x=f.x-cx,y=f.y-cy,progress=1-f.t/f.max;c.globalAlpha=Math.min(1,f.t/f.max*2);c.strokeStyle=f.color;c.fillStyle=f.color;
    if(f.kind==='float'){pixText(c,f.text,x,y,f.color,1,'center');}
    else if(f.kind==='dash'){drawSprite(c,'hero',x,y,f.dir||0,'walk',0,1,false);}
    else if(f.kind==='ring'){/* already painted below actors */}
    else if(f.kind==='slash'){c.lineWidth=3;c.beginPath();c.arc(x,y,f.range*.86,f.angle-f.wide*.5,f.angle+f.wide*.5);c.stroke();c.lineWidth=1;}
    else if(f.kind==='silk-splat'){drawHuntWebSplat(c,x,y,progress);}
    else if(f.kind==='ember-impact'){drawHuntEmberImpact(c,x,y,progress);}
    else if(f.kind==='lightning'){drawHuntLightning(c,x,y,f.x2-cx,f.y2-cy,f.color,c.globalAlpha);}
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
  c.fillStyle='#101e29';c.fillRect(0,0,SURVIVOR_WIDTH,31);c.fillStyle='#4b6160';c.fillRect(0,30,SURVIVOR_WIDTH,1);
   c.fillStyle='#334548';c.fillRect(4,3,150,11);c.fillRect(4,15,152,11);
  pixText(c,'HP',7,5,'#f0b1aa');bar(c,21,5,63,7,p.hp/p.maxHp,'#dc827c','#50363b');pixText(c,Math.ceil(p.hp)+'/'+p.maxHp,91,5,'#f9e0cd');
  pixText(c,fmtTime(time),SURVIVOR_WIDTH/2,3,'#f0d59d',2,'center');
  pixText(c,'WAVE '+String(wave).padStart(2,'0')+'/13',SURVIVOR_WIDTH-7,5,'#dfcba0',1,'right');
  pixText(c,'LV '+level,7,17,'#bddfb1');bar(c,43,17,61,6,xp/xpNeeded(),'#96d6ac','#2d4c45');pixText(c,'XP '+xp+'/'+xpNeeded(),108,17,'#b6ceac');
  pixText(c,'SCORE '+score,SURVIVOR_WIDTH-7,17,'#f0d59d',1,'right');
  if(wave<13){const progress=(time%waveSeconds)/waveSeconds;
    bar(c,271,25,106,2,progress,'#c5a16e','#3a3b41');
  }
  {const boss=enemies.find(e=>e.id==='beholder'&&!e.dead)||enemies.find(e=>e.mini&&!e.dead);if(boss){bar(c,54,24,276,3,boss.hp/boss.maxHp,boss.mini?'#f5bd75':'#ca88e0','#3f304a');}}
  c.fillStyle='#111e24';c.fillRect(0,SURVIVOR_HEIGHT-12,SURVIVOR_WIDTH,12);
  let x=6;const skillSpacing=p.weapons.length>5?24:29;for(const w of p.weapons){const d=WEAPONS[w.id];drawSurvivorIcon(c,w.id,x,204,1);pixText(c,String(w.level),x+13,207,d.color);x+=skillSpacing;}
  let itemX=150;for(const [id,count] of Object.entries(p.passives).slice(0,6)){drawSurvivorIcon(c,id,itemX,204,1);itemX+=15;}
  pixText(c,p.webRoot>0?'WEB':'DASH',246,207,p.webRoot>0?'#dcebdc':p.dashCd>0?'#a8b4bb':'#a4ead7');
   bar(c,273,208,24,3,p.webRoot>0?p.webRoot/HUNT_WEB.root:1-p.dashCd/DASH_COOLDOWN,p.webRoot>0?'#dcebdc':'#91d4c6','#3b5157');
   pixText(c,'KILLS '+kills,SURVIVOR_WIDTH-6,207,'#9fbda7',1,'right');
   // A small region placard gives exploration a spatial identity.
   const name=regionAt(p.x,p.y).name;
   panel(c,5,33,Math.max(80,name.length*6+9),11,'#17272b','#405555');pixText(c,name,9,35,'#b2cdb3');
   drawKey(c,235,39);pixText(c,String(p.keys||0),247,35,'#f5d783');
   const remaining=shrines.filter(v=>!v.claimed),goal=objectives.filter(o=>!o.done).sort((a,b)=>dist(a,p)-dist(b,p))[0],next=goal||remaining.sort((a,b)=>dist(a,p)-dist(b,p))[0];
   panel(c,283,33,96,12,'#17272b','#405555');pixText(c,goal?(goal.kind==='chest'?(p.keys?'TREASURE':'LOCKED'):'HOLD '+Math.ceil(HUNT_ZONE_DURATION-goal.progress)+'S'):'SIGIL '+(4-remaining.length)+'/4',288,35,'#cddab2');
   if(mode==='playing')drawHuntZoneEdge(c,{player:p,objectives,viewX:px(clamp(p.x-SURVIVOR_WIDTH*.5,0,WW-SURVIVOR_WIDTH)),viewY:px(clamp(p.y-SURVIVOR_HEIGHT*.5,-31,WH-SURVIVOR_HEIGHT+12)),width:SURVIVOR_WIDTH,height:SURVIVOR_HEIGHT,top:46,bottom:waveBanner>0?46:12});
   if(next){const ang=Math.atan2(next.y-p.y,next.x-p.x),cx=369,cy=39;
    c.fillStyle='#b7e3cd';for(let i=0;i<5;i++)c.fillRect(px(cx+Math.cos(ang)*i),px(cy+Math.sin(ang)*i),1,1);
    for(const a of [-.75,.75])for(let i=0;i<3;i++)c.fillRect(px(cx+Math.cos(ang)*4-Math.cos(ang+a)*i),px(cy+Math.sin(ang)*4-Math.sin(ang+a)*i),1,1);
   }
  if(waveBanner>0&&mode==='playing'){
   const bannerY=SURVIVOR_HEIGHT-46; c.globalAlpha=Math.min(1,waveBanner/.45);panel(c,35,bannerY,314,30,'#17232b','#b49c6a');pixText(c,(wave===13?'BOSS: ':'WAVE '+wave+': ')+SURVIVOR_ENEMIES[wave-1].title,192,bannerY+5,'#f2d69c',1,'center');pixText(c,WAVE_STORIES[wave-1],192,bannerY+17,'#b8d6ca',1,'center');c.globalAlpha=1;
  }
 }
 function drawAttract(c){
   drawMidnightHuntTitle(c,{time:attractTime,drawSprite,text:pixText,spriteError});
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
       pixText(c,rewardSource==='chest'?'TREASURE - CHOOSE YOUR GIFT':'LEVEL '+level+' - CHOOSE YOUR GIFT',192,50,'#f6e1b6',1,'center');
       choices.forEach((choice,i)=>{const r=huntUpgradeCardRect(i),selected=i===upgradeSelection;panel(c,r.x,r.y,r.w,r.h,selected?'#344a50':'#21363b',selected?'#f9d88b':'#4e776d');if(selected){c.fillStyle='#f9d88b';c.fillRect(r.x+1,r.y+5,2,r.h-10);}drawSurvivorIcon(c,choice.icon||'tonic',29,68+i*37,1);pixText(c,(choice.category||'GIFT')+' '+choice.title,46,70+i*37,'#f4d89e');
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
 function exportSave(){
   if(!available()||!p||!['playing','paused','upgrade'].includes(mode))return null;
   const compactEnemies=enemies.map(({def,...e})=>e);
   const compactShots=projectiles.map(b=>({...b,hit:[...b.hit]}));
   return JSON.parse(JSON.stringify({version:1,mapVersion:HUNT_MAP_VERSION,game:'midnight-hunt',waveSeconds,runSeed,prng:random.state(),mode,resumeMode,p,time,level,xp,wave,score,kills,spawnClock,burstClock,clock,uid,bossSpawned,bossDead,waveBanner,enemies:compactEnemies,gems,projectiles:compactShots,hazards,fx,deaths,choices,shrines,objectives,trails,friendlyZones,miniWaves,regenClock,pendingChestRewards,rewardSource,wallDamage:exportHuntWallDamage(buildings),flamePath:flamePath.exportSave()}));
 }
 function importSave(raw){
   if(!available()||!raw||raw.version!==1||raw.game!=='midnight-hunt'||raw.waveSeconds!==waveSeconds||!['playing','paused','upgrade'].includes(raw.mode))return false;
   let d;try{d=JSON.parse(JSON.stringify(raw));}catch{return false;}
   if(!migrateHuntMap(d))return false;
   const finite=(o,keys)=>!!o&&keys.every(k=>Number.isFinite(o[k]));
   const within=(a,cap,check)=>Array.isArray(a)&&a.length<=cap&&a.every(check);
   const defMap=new Map(SURVIVOR_ENEMIES.map(def=>[def.id,def]));
   const choiceId=id=>['heal','i:cache','u:focus'].includes(id)||typeof id==='string'&&((id.startsWith('w:')&&Object.hasOwn(WEAPONS,id.slice(2)))||(id.startsWith('p:')&&Object.hasOwn(PASSIVES,id.slice(2))));
   if(!finite(d,['runSeed','prng','time','level','xp','wave','score','kills','spawnClock','burstClock','clock','uid','waveBanner'])||
      !Number.isInteger(d.wave)||d.wave<1||d.wave>13||d.level<1||d.score<0||d.time<0||d.resumeMode!=='playing'||typeof d.bossSpawned!=='boolean'||typeof d.bossDead!=='boolean'||
      !finite(d.p,['x','y','hp','maxHp','dir','inv','attack','dashCd','dash','dashX','dashY'])||d.p.hp<1||d.p.hp>d.p.maxHp||d.p.x<9||d.p.x>WW-9||d.p.y<12||d.p.y>WH-8||
      !validHuntWeb(d.p)||!validHuntPoison(d.p)||!d.p.passives||typeof d.p.passives!=='object'||!Object.entries(d.p.passives).every(([k,v])=>Object.hasOwn(PASSIVES,k)&&Number.isInteger(v)&&v>=0&&v<=PASSIVES[k].max)||
      !within(d.p.weapons,HUNT_ACTIVE_SLOTS+1,w=>Object.hasOwn(WEAPONS,w.id)&&finite(w,['level','cd'])&&Number.isInteger(w.level)&&w.level>=1&&w.level<=5)||d.p.weapons.length<1||new Set(d.p.weapons.map(w=>w.id)).size!==d.p.weapons.length||d.p.weapons.filter(w=>w.id!==HUNT_TALISMAN).length>HUNT_ACTIVE_SLOTS||
      !within(d.enemies,CAP,e=>finite(e,['uid','x','y','hp','maxHp','age','phase','dir','slow','hit','cast','attack','warning','bossPhase'])&&defMap.has(e.id)&&validHuntZombieVariant(e)&&validHuntSkeletonGear(e))||
      !within(d.gems,GEM_CAP,g=>finite(g,['x','y','age','xp'])&&['xp','health','key'].includes(g.kind)&&(g.kind!=='key'||Number.isSafeInteger(g.xp)&&g.xp>0&&g.xp<=GEM_CAP))||
      !within(d.projectiles,PROJECTILE_CAP,b=>finite(b,['uid','x','y','vx','vy','age','life','r','damage','pierce'])&&within(b.hit,CAP,v=>Number.isFinite(v))&&typeof b.color==='string')||
      !within(d.hazards,25,h=>finite(h,['x','y','r','damage','t','max'])&&h.r>0&&h.max>0&&typeof h.active==='boolean'&&(h.kind===undefined||h.kind==='poison'&&h.active&&h.r<=19&&h.max<=4.4&&h.t<=h.max))||
      !within(d.fx,FX_CAP,f=>finite(f,['x','y','t','max'])&&f.max>0&&typeof f.kind==='string'&&typeof f.color==='string'&&
        (f.kind==='ring'?Number.isFinite(f.range):f.kind==='slash'?finite(f,['range','angle','wide']):f.kind==='lightning'?finite(f,['x2','y2']):true))||
      !within(d.shrines,4,v=>finite(v,['x','y'])&&LANDMARKS.some(l=>l.kind===v.kind&&l.x===v.x&&l.y===v.y)&&typeof v.claimed==='boolean')||d.shrines.length!==4||
      !within(d.deaths,36,a=>finite(a,['x','y','t','dir'])&&defMap.has(a.id))||
      !within(d.choices,3,c=>choiceId(c.id)&&typeof c.title==='string'&&typeof c.description==='string')||
      (d.mode==='upgrade'&&d.choices.length!==3))return false;
   for(const k of ['objectives','trails','friendlyZones','miniWaves'])d[k]??=[];
   d.regenClock??=0;d.pendingChestRewards??=0;d.rewardSource??='level';if(!Number.isSafeInteger(d.pendingChestRewards)||d.pendingChestRewards<0||d.pendingChestRewards>24||!['level','chest'].includes(d.rewardSource)||d.rewardSource==='chest'&&d.mode!=='upgrade')return false;d.flamePath??={patches:[],clock:0};if(!validFlamePath(d.flamePath))return false;d.p.keys??=0;d.p.x=clamp(d.p.x,16,WW-16);d.p.y=clamp(d.p.y,27,WH-8);
   if(!Number.isSafeInteger(d.p.keys)||d.p.keys<0||d.p.keys>10000)return false;
   if(!within(d.objectives,24,o=>finite(o,['x','y','progress'])&&['zone','chest'].includes(o.kind)&&typeof o.id==='string'&&typeof o.done==='boolean'&&(o.guardianSpawned===undefined||typeof o.guardianSpawned==='boolean')&&(o.guardianUid===undefined||Number.isSafeInteger(o.guardianUid)&&o.guardianUid>0)&&(o.guardianRetryAt===undefined||Number.isFinite(o.guardianRetryAt)))||
     !within(d.trails,126,t=>finite(t,['x','y','t']))||
     !within(d.friendlyZones,20,z=>finite(z,['x','y','r','t','damage','slow'])&&['meteor','trap'].includes(z.kind)&&typeof z.color==='string')||
     !within(d.miniWaves,HUNT_ELITE_WAVES.length,n=>HUNT_ELITE_WAVES.includes(n))||!Number.isFinite(d.regenClock)||d.p.focus!==undefined&&(!Number.isFinite(d.p.focus)||d.p.focus<0)||d.p.harvestCarry!==undefined&&(!Number.isFinite(d.p.harvestCarry)||d.p.harvestCarry<0||d.p.harvestCarry>=1))return false;
   const savedBuildings=huntBuildings(survivorLayout(d.runSeed));if(!restoreHuntWallDamage(savedBuildings,d.wallDamage??[]))return false;
   if(d.enemies.some(e=>e.wallStrikeCd!==undefined&&(!Number.isFinite(e.wallStrikeCd)||e.wallStrikeCd<0||e.wallStrikeCd>4)))return false;
   recycle();({runSeed,mode,resumeMode,p,time,level,xp,wave,score,kills,spawnClock,burstClock,clock,uid,bossSpawned,bossDead,waveBanner,gems,hazards,deaths,choices,shrines,objectives,trails,friendlyZones,miniWaves,regenClock,pendingChestRewards,rewardSource}=d);flamePath.importSave(d.flamePath);
   random=rng(runSeed);random.restore(d.prng);terrain=makeTerrain(runSeed);buildings=savedBuildings;footprints=terrainFootprints(terrain);terrainIndex=huntTerrainIndex(terrain);footprintIndex=huntTerrainIndex(footprints);treeWiggle.reset();groundCache=null;
   p.lastSecondary=false;p.webRoot??=0;p.webGrace??=0;p.webOfferShown??=false;
   enemies=d.enemies.map(e=>({...e,def:huntZombieDef(defMap.get(e.id),e.zombieVariant)}));projectiles=d.projectiles.map(b=>projPool.acquire({style:'bolt',returned:false,blast:0,lobFlight:0,...b,hit:new Set(b.hit)}));fx=d.fx.map(f=>fxPool.acquire(f));
   spatial.insertAll(enemies);stateSig='';notify(true);return true;
 }
 function dispose(){if(disposed)return false;disposed=true;recycle();enemies=[];gems=[];projectiles=[];hazards=[];fx=[];deaths=[];choices=[];shrines=[];objectives=[];trails=[];friendlyZones=[];miniWaves=[];flamePath.reset();spatial.clear();projPool.clear();fxPool.clear();ctx=null;atlas=null;terrainAtlas=null;groundCache=null;return true;}
 // Copy-only diagnostic snapshot helps deterministic gameplay tests and does
 // not allow the cabinet or tests to mutate physics internals.
 function inspect(){return {state:getState(),player:p?{x:p.x,y:p.y,moving:p.moving,dir:p.dir,inv:p.inv,poison:p.poison||0,webRoot:p.webRoot||0,webGrace:p.webGrace||0,climate:huntClimate(p.x,p.y),water:huntWater(p.x,p.y),inside:buildings.find(b=>huntInside(b,p.x,p.y))?.id||null}:null,buildings:buildings.map(b=>({...b,...(b.wallDamage?{wallDamage:{...b.wallDamage}}:{})})),wallDamage:exportHuntWallDamage(buildings),footprints:footprints.map(b=>({...b})),treeReactions:treeWiggle.inspect(time),enemies:enemies.filter(e=>!e.dead).map(e=>({id:e.id,uid:e.uid,x:e.x,y:e.y,hp:e.hp,maxHp:e.maxHp,behavior:e.def.behavior,tacticRole:huntEnemyTactics(e,runSeed).role,speedVariance:huntEnemyTactics(e,runSeed).speed,huntGear:e.huntGear||null,zombieVariant:e.zombieVariant||null,fuse:e.fuse||0,mini:!!e.mini,local:!!e.local,age:e.age,warning:e.warning,attack:e.attack,bossPhase:e.bossPhase,eliteCharge:e.eliteCharge||0})),objectives:objectives.map(o=>({...o})),trails:trails.map(t=>({...t})),friendlyZones:friendlyZones.map(z=>({...z})),flamePath:flamePath.exportSave(),gems:gems.map(g=>({...g})),projectiles:projectiles.map(b=>({x:b.x,y:b.y,vx:b.vx,vy:b.vy,hostile:b.hostile,style:b.style})),hazards:hazards.map(h=>({...h})),deaths:deaths.map(d=>({...d})),counts:{enemies:enemies.length,gems:gems.length,projectiles:projectiles.length,hazards:hazards.length,effects:fx.length,flamePatches:flamePath.patches.length},waveSeconds,disposed,assets:{sprites:!!atlas,terrain:!!terrainAtlas},upstream:UPSTREAM_STAT_NOTE};}
 notify(true);
 return Object.freeze({update,draw,start,restart,continueRun,chooseUpgrade,setUpgradeSelection,setPaused,dispose,getState,inspect,assetsReady,exportSave,importSave});
}
