import {forestBossProfile} from './forest-boss-profile.mjs';
import {dragonAttackTell} from './dragon-attack-profiles.mjs';
import {GIANT_BITE,STALKER_STRIKE as strikeSpec,hiveStrikeProfile} from "./boss-strike-profiles.mjs";
import {combatTuning} from "./combat-workshop-settings.mjs";
import {waterVoid,waterDreamSources,paintWaterRealities} from './water-reality-visual.mjs';
// One restrained footprint per committed attack. No runes, nested rings,
// distance ticks or decorative ground particles.
export function enemyTelegraph(e){
 if(e.hp<=0||e.room||e.trainRide)return null;
 const b=readableBossTell(e);if(b)return b;
 if(e.combatRole)return null;
 if(e.reedPounce&&e.state==='windup'){
  const {x,y,radius}=e.reedPounce;
  return {shape:'circle',x,y,range:radius};
 }
 const s=e.speciesCombat;
 if(s?.vigil)return null; // The crypt paints its locked ring or cross instead of a melee cone.
 if(e.kind==='dragon'&&e.dragonAttack)return dragonAttackTell(e);
 if(e.kind==='dragon'&&e.fireAction&&e.fireActionTimer>0)return {shape:'cone',x:e.x,y:e.y,angle:Math.atan2(e.faceY,e.faceX)+(e.fireAction==='tail'?Math.PI:0),range:e.fireAction==='tail'?86:(e.flameRange||190),arc:e.fireAction==='tail'?Math.acos(-.8):Math.acos(.72)};
 if(s?.phase==='windup'&&s.channel)return {shape:'lane',x:e.x,y:e.y,angle:Math.atan2(s.dy,s.dx),range:s.reach??285,width:s.width??30,start:0};
 if(s?.phase==='windup'&&s.style!=='ranged')return {shape:s.style==='rush'?'lane':'cone',x:e.x,y:e.y,angle:Math.atan2(s.dy,s.dx),range:s.reach||60,width:s.width||26,arc:s.arc,start:s.style==='rush'?-(s.width||26)/2:0};
 if(e.eldritchWindup>0&&e.eldritchAim){
  const a=e.eldritchAim,base={x:e.x,y:e.y,angle:Math.atan2(a.dy,a.dx)};
  if(e.kind==='tree_ent')return {...base,shape:'circle',x:a.x,y:a.y,range:53};
  if(e.kind==='spore')return {...base,shape:'circle',range:78};
  if(['arcane_eye','watcher','eye_tentacle','jade_tentacle'].includes(e.kind))return {...base,shape:'lane',range:a.range||210,width:(a.width||15)*2};
  if(e.kind==='butterfly_dragon')return {...base,shape:'cone',range:230,arc:.68};
  return null;
 }
 if(e.constructAI?.phase==='specialWindup'){
  const radius=({ogre:91,enchanted_broom:82,forest_golem:98,mindflayer:145})[e.kind];
  if(radius)return {shape:'circle',x:e.x,y:e.y,range:radius};
  if(e.kind==='voodoo_doll'&&e.constructAI.aim)return {shape:'circle',x:e.constructAI.aim.x,y:e.constructAI.aim.y,range:24};
 }
 if(e.kind==='golem'&&e.state==='windup')return {shape:'circle',x:e.x,y:e.y,range:95};
 if(e.kind==='vine'&&e.state==='windup')return {shape:'cone',x:e.x,y:e.y,range:120,angle:Math.atan2(e.dy??e.faceY,e.dx??e.faceX),arc:.86};
 return null;
}
// Contours use the same one-world-pixel density as the native 48px actors.
// Round AFTER rotation so diagonal tells keep a crisp, world-aligned staircase.
export function telegraphContour(a){
 let points=[];
 if(a.shape==='cross'){
  const r=a.range,w=a.width/2;
  points=[[-w,-r],[w,-r],[w,-w],[r,-w],[r,w],[w,w],[w,r],[-w,r],[-w,w],[-r,w],[-r,-w],[-w,-w]];
 }else if(a.shape==='sweptCone'){
  const r=a.range,tr=a.travel||0,arc=a.arc??1.1,y=Math.sin(arc)*r,x=Math.cos(arc)*r;
  points=[[0,0],[x,-y],[x+tr,-y]];
  for(let i=0;i<=16;i++){const v=-arc+2*arc*i/16;points.push([tr+Math.cos(v)*r,Math.sin(v)*r]);}
  points.push([x+tr,y],[x,y]);
 }else if(a.shape==='lane')points=[[a.start||0,-a.width/2],[a.range,-a.width/2],[a.range,a.width/2],[a.start||0,a.width/2]];
 else{
  const arc=a.shape==='circle'?Math.PI:a.arc??1.1,steps=Math.max(12,Math.ceil(arc*a.range/5));
  if(a.shape!=='circle')points.push([0,0]);
  for(let i=0;i<=steps;i++){const angle=-arc+2*arc*i/steps;points.push([Math.cos(angle)*a.range,Math.sin(angle)*a.range]);}
 }
 const cos=Math.cos(a.angle||0),sin=Math.sin(a.angle||0);
 return points.map(([x,y])=>[Math.round(a.x+x*cos-y*sin),Math.round(a.y+x*sin+y*cos)]);
}
/** Inset native-pixel fill bands feather the warning inside its true hit footprint.
 * The faint outer band never extends beyond the collision geometry.
 * Annular warnings keep their safe center clear at every layer. */
export function telegraphFillLayers(a){
 const range=Math.max(1,Number(a.range)||1),inner=Math.max(0,Number(a.inner)||0);
 const width=Number(a.width)||range,edge=Math.min(8,Math.max(0,(range-inner)*.22),['lane','cross'].includes(a.shape)?width*.28:range*.18);
 const offsets=edge<1?[0]:[0,edge*.30,edge*.60,edge];
 const colors=a.imminent?['#f2ad5e13','#efa45e1b','#ed9e5323','#f2b46c2a']:['#dfab6610','#dfab6614','#e1a86a16','#e3ad7219'];
 return offsets.map((offset,i)=>{
  const shape={...a,range:range-offset};
  if(a.shape==='lane'){shape.width=Math.max(1,width-offset*2);shape.start=(a.start||0)+offset;}
  if(a.shape==='cross')shape.width=Math.max(1,width-offset*2);
  if(a.shape==='cone')shape.arc=Math.max(.015,(a.arc??1.1)-offset/range);
  const contours=[telegraphContour(shape)];
  if(inner)contours.push(telegraphContour({...shape,range:inner+offset}));
  return {contours,color:colors[i]};
 });
}
export function drawEnemyTelegraph(c,e,g,owners){
 const a=enemyTelegraph(e);if(!a)return;
 if(!(e.kind==='water_elemental'&&e.speciesCombat?.channel))return drawAttackFootprint(c,a);
 const r=a.range+20;
 paintWaterRealities(c,waterVoid(g,e),waterDreamSources(g,owners),[a.x-r,a.y-r,r*2,r*2],twilight=>{
  c.save();
  const tipX=a.x+Math.cos(a.angle)*Math.max(1,a.range),tipY=a.y+Math.sin(a.angle)*Math.max(1,a.range);
  const tint=twilight?'164,125,211':'94,179,210';
  for(const [i,{contours}] of telegraphFillLayers(a).entries()){
   const grad=c.createLinearGradient(a.x,a.y,tipX,tipY),alpha=[.055,.07,.085,.10][i]||.06;
   grad.addColorStop(0,'rgba('+tint+','+alpha+')');grad.addColorStop(.55,'rgba('+tint+','+(alpha*.57)+')');grad.addColorStop(1,'rgba('+tint+','+(alpha*.12)+')');
   c.beginPath();for(const points of contours){points.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
   c.fillStyle=grad;c.fill('evenodd');
  }c.restore();
 });
}
export function drawAttackFootprint(c,a){
 c.save();
 for(const {contours,color} of telegraphFillLayers(a)){
  c.beginPath();
  for(const points of contours){
   points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
   c.closePath();
  }
  c.fillStyle=color;c.fill('evenodd');
 }
 if(a.bossTell){
  const pts=telegraphContour(a);c.beginPath();
  pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
  c.strokeStyle=a.imminent?'#ffe0a6c9':'#eabf8290';c.lineWidth=1;c.stroke();
  const n=Math.max(0,Math.min(1,a.progress||0)),angle=a.angle||0,length=(a.range+(a.travel||0))*n;
  c.beginPath();c.moveTo(Math.round(a.x),Math.round(a.y));c.lineTo(Math.round(a.x+Math.cos(angle)*length),Math.round(a.y+Math.sin(angle)*length));c.strokeStyle='#f7e6bed4';c.stroke();
 }
 c.restore();
}
// Only the new selected encounter cues obey this independent toggle. Existing
// water channel, Warden, crypt, and other established tells remain unchanged.
export function readableBossTell(e){
 if(!combatTuning.bossWindupFootprints||e.hp<=0||e.room||e.trainRide||e.stun>0||e.frozen>0||e.sleeping>0)return null;
 const base={x:e.x,y:e.y,shape:'cone',bossTell:true};
 const cone=(dx,dy,range,arc,progress)=>({...base,angle:Math.atan2(dy,dx),range,arc:Math.acos(arc),progress,imminent:progress>.7});
 if(e.forestGiant&&e.giantBite?.phase==='windup'){const a=e.giantBite,p=forestBossProfile(e)||GIANT_BITE,leap=a.move==='leap'&&p.leapWindup;return cone(a.dx,a.dy,leap?(a.travel||0)+p.leapReach:p.range,p.arc,1-a.remaining/(leap?p.leapWindup:p.windup));}
 if(e.stalkerPhase==='telegraph'&&e.stalkerAim){
  const a=e.stalkerAim,p=e.stalkerAge/Math.max(.01,e.stalkerDuration);
  if(e.stalkerMove==='lunge'){
   // Swept cone hull covers the committed leap corridor; the real strike also
   // checks obstruction and the victim's actual height.
   const q=cone(a.faceX,a.faceY,strikeSpec.lungeReach,strikeSpec.lungeArc,p);
   return {...q,shape:'sweptCone',travel:strikeSpec.lungeSpeed*strikeSpec.lungeDuration*strikeSpec.lungeMoveFraction};
  }
  return cone(a.faceX,a.faceY,strikeSpec.clawReach,strikeSpec.clawArc,p);
 }
 if(['xeno_stalker','xeno_queen'].includes(e.kind)&&e.xenoPhase==='windup'){
  const d=hiveStrikeProfile(e)[e.xenoAttack];if(d)return cone(e.xenoAimX,e.xenoAimY,d[3],d[5],e.xenoPhaseTime/d[0]);
 }
 if(e.kind==='olthoi_classic_queen'&&e.speciesCombat?.phase==='windup'){
  const s=e.speciesCombat;return {...base,angle:Math.atan2(s.dy,s.dx),range:s.reach||76,arc:s.arc??Math.acos(.12),progress:1-s.remaining/Math.max(.01,s.duration),imminent:s.remaining<s.duration*.3};
 }
 return null;
}
