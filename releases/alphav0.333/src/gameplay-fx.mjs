import {drawDirectionalFx} from './directional-fx.mjs';
import {drawVerdantRitualCircle} from './verdant-ritual-circle.mjs';
import {timedStatusActive} from './timed-status.mjs';
import {drawParticleEffect,effects,DEFAULT_EFFECTS,particleFrameStats,reserveDirectionalParticleFrame} from './particles.mjs';
import {GAMEPLAY_FX} from './gameplay-fx-presets.mjs';
import {ITEMS,RARITIES} from './items.mjs';
import {magicBoltColor,magicChargePalette} from './magic-bolt-render.mjs';
import {wandTipWorld} from './player-motion.mjs';
import {drawManaWardSparkles} from './diagon-garden-ward-art.mjs';
import {drawReturnedHeartGlow} from './returned-heart-glow.mjs';
import {activeLevelUp,drawLevelUp,drawResurrectionLight} from './level-up.mjs';
import {iceSpinReadyCue} from './ice-skating.mjs';
export {GAMEPLAY_FX};
// Purposeful opt-in mappings. Existing editor values, authored palettes,
 // terrain splashes, sword ribbons, loot glints and specialized effects win.
const directionalContact={
 hit:['light_hit',22],heavy:['heavy_hit',38],block:['block_spark',25],parry:['parry',31],
 'ice-break':['ice_shatter',44],magic:['arcane_explosion',38],coin:['coin_burst',30],
 'cut-impact':['slash_hit',29],'wall-impact':['rubble',35],'thermal-burst':['critical_hit',39],
 muzzle:['muzzle_flash',25],bullet:['light_hit',21],travel:['teleport_blink',42],
 debris:['rubble',30],heal:['heal',46],
};
const directionalStatuses={burning:'burning',poison:'poisoned',sleep:'sleep',charm:'charm',slow:'slow'};
const stockCache=new WeakMap();
function stockDirectional(slot,value){
 if(!value||!DEFAULT_EFFECTS[slot])return false;
 let known=stockCache.get(value);
 if(!known||known.slot!==slot){known={slot,stock:JSON.stringify(value)===JSON.stringify(DEFAULT_EFFECTS[slot])};stockCache.set(value,known);}
 return known.stock;
}
function drawDirectionalContact(c,fx,x,y,target){
 const v=directionalContact[fx.gameplayFx],entry=GAMEPLAY_FX[fx.gameplayFx];
 if(!v||!entry||fx.particle!==entry.slot||fx.pxOptions||!stockDirectional(entry.slot,effects[entry.slot]))return false;
 const factor=Math.max(.35,Math.min(1.6,(fx.scale||entry.scale)/entry.scale));
 const directional=Number.isFinite(fx.angle),size=v[1]*factor,age=Math.max(0,fx.duration-fx.life);
 const feet=['coin','travel','heal'].includes(fx.gameplayFx);
 return drawDirectionalFx(c,v[0],x,y,age,{size,duration:fx.duration,loop:false,anchor:feet?'feet':'contact',
   faceX:directional?Math.cos(fx.angle):target?.faceX,faceY:directional?Math.sin(fx.angle):target?.faceY,
   opacity:fx.opacity??1,permit:reserveDirectionalParticleFrame});
}
const limits=new WeakMap();
export function emitGameplayFx(g,id,point,options={}){
 const entry=GAMEPLAY_FX[id];if(!g||!entry||!point)return false;
 const room=options.room??point.room??null,x=room?(point.roomX??point.x):point.x,y=room?(point.roomY??point.y):point.y;
 if(!Number.isFinite(x)||!Number.isFinite(y))return false;
 let limit=limits.get(g);if(!limit||limit.time!==g.time){limit={time:g.time,count:0};limits.set(g,limit);}if(limit.count>=24)return false;
 const list=g.effects??=[];if(list.filter(f=>f.gameplayFx).length>=96)return false;limit.count++;
 const life=options.life??effects[entry.slot].life;
 list.push({gameplayFx:id,particle:entry.slot,x,y,room,life,duration:life,seed:Number(point.id)||0,...options});return true;
}
export function drawGameplayFx(c,id,x,y,time,seed=0,context,overrides){
 const slot=GAMEPLAY_FX[id]?.slot;if(!slot)return;
 // Leave the majority of the native raster allowance available for combat/status feedback.
 if(['loot','fog','fireflies','leaves','rain-splash','snow'].includes(id)&&particleFrameStats(c).pixelFxEmitters>=4)return;
 const actor=context?.actor,mark=directionalStatuses[id];
 if(mark&&actor&&!overrides&&stockDirectional(slot,effects[slot])&&drawDirectionalFx(c,mark,x,y,time,{
   size:Math.max(24,Math.min(72,(context.size||43)*.96)),faceX:actor.faceX,faceY:actor.faceY,layer:context.layer||'front',seed,loop:true,opacity:.9,permit:reserveDirectionalParticleFrame,
 }))return;
 const effect=overrides?{...effects[slot],...overrides}:slot;
 drawParticleEffect(c,effect,x,y,time,seed,context);
}
const lootBeamHeights={rare:19,unique:23,legendary:27};

export function playCollectFeedback(g,item,collector,owner=collector){
 const rare=Object.hasOwn(lootBeamHeights,ITEMS[item.type]?.rarity);
 g.onSound?.(rare?'rareFind':'loot',owner);
 if(rare)emitGameplayFx(g,'salvage',item,{room:collector.room,targetId:collector.id,collectGlint:true,life:.32,fromX:item.x,fromY:item.y});
}

export function drawLootDropGlow(c,rarity,x,y,time,id){
 const height=lootBeamHeights[rarity];
 if(!Number.isFinite(height))return;
 const color=RARITIES[rarity],slot=effects[GAMEPLAY_FX.loot.slot];
 if(slot.pixelfx!==GAMEPLAY_FX.loot.module){
  c.save();
  c.globalAlpha*=.48;
  drawGameplayFx(c,'loot',x,y,time,id,undefined,{
   pxScale:Math.min(slot.pxScale??.22,.22),start:color,end:color,
   pxOptions:{...slot.pxOptions,palette:magicChargePalette(color)},
  });
  c.restore();
  return;
 }
 const base=c.globalAlpha,px=Math.round(x),py=Math.round(y);
 const wave=(time*.65+(Number(id)||0)*.219)%1;
 c.save();
 c.fillStyle=color;
 c.globalAlpha=base*.11;
 c.fillRect(px-6,py-1,13,2);
 c.fillRect(px-3,py-2,7,4);
 c.globalAlpha=base*.13;
 c.fillRect(px-2,py-Math.floor(height*.64),5,Math.floor(height*.64)-3);
 c.globalAlpha=base*.38;
 c.fillRect(px-1,py-Math.floor(height*.75),3,Math.floor(height*.75)-5);
 c.globalAlpha=base*.22;
 c.fillRect(px,py-height,1,height-9);
 c.globalAlpha=base*.42*Math.sin(wave*Math.PI);
 c.fillRect(px+1,py-8-Math.floor(wave*(height-8)),1,2);
 c.restore();
}
function drawLandingDust(c,x,y,age,weight,seed){
 const reach=6+4*weight;
 const fade=Math.min(1,age*12)*(1-age)**1.45;
 const base=c.globalAlpha;
 for(let i=0;i<5;i++){
  const angle=i*Math.PI*2/5+seed*.73;
  const spread=3+(1-(1-age)**2)*reach;
  const height=Math.sin(age*Math.PI)*(2+i%3+weight*2);
  const px=Math.round(x+Math.cos(angle)*spread);
  const py=Math.round(y+Math.sin(angle)*spread*.55-height);
  const width=2+(i+Math.floor(weight*2))%3;
  c.globalAlpha=base*fade*.66;
  c.fillStyle='#8e765f';
  c.fillRect(px-1,py,width+1,2);
  c.fillStyle='#bca58a';
  c.fillRect(px,py-1,width,2);
  if(i%2===0){
   c.fillStyle='#d0bca0';
   c.fillRect(px+1,py-2,width-1,1);
  }
 }
}
export function drawGameplayTransient(c,g,fx){
 const target=fx.targetId!=null?[...(g.players||[]),...(g.enemies||[]),...(g.ghosts||[])].find(a=>a.id===fx.targetId):null;
 if(target&&(target.room||null)!==(fx.room||null))return;
 const x=target?(fx.room?(target.roomX??target.x):target.x):fx.x,y=target?(fx.room?(target.roomY??target.y):target.y)-(target.jumpHeight||0)-(target.groundHeight||0):fx.y;
 if(fx.gameplayFx==='chest'&&effects[fx.particle]?.pixelfx===GAMEPLAY_FX.chest.module){
  // Only glints above the open lid. The stock pickup animation includes another chest and a ground burst.
  const age=fx.duration-fx.life;
  c.save();
  for(let i=0;i<18;i++){
   const t=(age-(i%6)*.065)/.8;
   if(t<0||t>=1)continue;
   const px=Math.round(x+(i*17%31)-15+Math.sin(i+t*4)*2),py=Math.round(y-12-t*(16+i%5*4));
   const r=Math.round(Math.sin(t*Math.PI)*(i%3?1:2));
   c.globalAlpha=Math.sin(t*Math.PI);c.fillStyle='#ffc854';
   c.fillRect(px-r,py,1+2*r,1);c.fillRect(px,py-r,1,1+2*r);
   c.fillStyle='#fff6bc';c.fillRect(px,py,1,1);
  }
  c.restore();return;
 }
 if(Number.isFinite(fx.landingDust)){
  c.save();
  drawLandingDust(c,x,y,Math.max(0,Math.min(1,1-fx.life/fx.duration)),fx.landingDust,Number(fx.seed)||0);
  c.restore();
  return;
 }
 if(fx.collectGlint){
  if(!target)return;
  const t=Math.min(1,Math.max(0,1-fx.life/fx.duration)),u=1-(1-t)**2;
  const px=Math.round(fx.fromX+(x+(target.faceX||0)*7-fx.fromX)*u);
  const py=Math.round(fx.fromY+(y-17-fx.fromY)*u-12*Math.sin(t*Math.PI));
  c.save();c.globalAlpha*=Math.min(1,(1-t)*8);c.fillStyle='#e6a447';
  c.fillRect(px-3,py,7,1);c.fillRect(px,py-3,1,7);c.fillStyle='#fff4c0';c.fillRect(px-1,py-1,3,3);c.restore();return;
 }
 if(drawDirectionalContact(c,fx,x,y,target))return;
 c.save();c.globalAlpha*=fx.opacity??1;
 const slot=effects[fx.particle],overrides={loop:false,life:fx.duration,...(fx.angle!=null?{pxAngle:fx.angle*180/Math.PI}:{}),...(fx.scale?{pxScale:fx.scale}:{}),...(fx.pxOptions?{pxOptions:fx.pxOptions}:{})};
 if(fx.gameplayFx==='life-steal'){
  overrides.pxOptions={...slot.pxOptions,target:[(fx.fromX-x)/slot.pxScale,(fx.fromY-y)/slot.pxScale]};
  // Dark Essence consumes the struck creature's vitality, not its position.
  // This exact CC0 aperture is brief visual feedback at the struck point;
  // the original travelling absorption stream and healing remain unchanged.
  const age=Math.max(0,fx.duration-fx.life),span=Math.min(1.15,fx.duration);
  if(age<span&&stockDirectional(fx.particle,slot)&&Number.isFinite(fx.fromX)&&Number.isFinite(fx.fromY)){
   const fade=Math.min(1,(age+.035)/.12,(span-age)/.22);
   drawDirectionalFx(c,'black_hole',fx.fromX,fx.fromY+18,age,{size:84,pixelScale:84/128,loop:true,opacity:fade,
    faceX:x-fx.fromX,faceY:y-(fx.fromY+18),permit:reserveDirectionalParticleFrame});
  }
 }
 // Blink-in uses the same editable travel slot with the inverse module.
 if(fx.arrive)overrides.pixelfx='arcane/blink-in';
 drawParticleEffect(c,{...slot,...overrides},x,y,Math.max(0,fx.duration-fx.life),Number(fx.seed)||0,slot.directionalFx?{actor:target,time:g.time,size:43,fallbackSlot:fx.particle,...(Number.isFinite(fx.angle)?{directionalFaceX:Math.cos(fx.angle),directionalFaceY:Math.sin(fx.angle)}:{})}:target?{actor:target,time:g.time,size:43}:undefined);c.restore();
}
export function actorGameplayStatuses(a,time){
 if(a.hp<=0)return [];
 return [['burning',timedStatusActive(a,'burning')],['poison',timedStatusActive(a,'poison')],['frozen',timedStatusActive(a,'frozen')||timedStatusActive(a,'bansheeIce')],['stunned',timedStatusActive(a,'stun')],['sleep',(a.sleeping===true||timedStatusActive(a,'sleeping'))&&!a.bedRest],['charm',!a.room&&Number.isFinite(a.succubusCharm?.remaining)&&a.succubusCharm.remaining>1e-9],['slow',Number.isFinite(a.slowUntil)&&a.slowUntil>time]].filter(([,on])=>on).map(([id])=>id);
}
export function drawActorLevelUp(c,g,a,x,y,layer='both'){
 drawResurrectionLight(c,a,g.time,x,y,layer);
 if(!activeLevelUp(a,g.time))return;
 if(layer==='back'){
  drawLevelUp(c,a,g.time,{x,y,layer});
  return;
 }
 const room=a.room||null,actorX=room?(a.roomX??a.x):a.x,actorY=room?(a.roomY??a.y):a.y;
 let labelOffset=0,nearby=0;
 for(const hero of g.players||[]){
  if(hero.id===a.id)break;
  if((hero.room||null)!==room||!activeLevelUp(hero,g.time))continue;
  const heroX=room?hero.roomX:hero.x,heroY=room?hero.roomY:hero.y;
  if(Math.abs(heroX-actorX)<132&&Math.abs(heroY-actorY)<68){
   nearby++;
   labelOffset=Math.max(labelOffset,nearby*25+actorY-heroY);
  }
 }
 drawLevelUp(c,a,g.time,{x,y,layer,labelOffset:labelOffset+(g.players?.length>1?18:0)});
}
// Original skate landing glints, reused at smaller range for the planted
// blade's readiness pulse. The full landing effect remains unchanged.
export function drawIceSpinGlints(c,x,y,age,fade,scale=1){
 c.save();c.globalAlpha*=fade;
 for(let i=0;i<5;i++){const phase=(age*.9+i*.19)%1,angle=i*Math.PI*2/5+age*.8;const px=Math.round(x+Math.cos(angle)*(6+phase*13)*scale),py=Math.round(y-3*scale+Math.sin(angle)*(3+phase*5)*scale-Math.sin(phase*Math.PI)*8*scale);
  c.fillStyle='#b4f3f4';c.fillRect(px-1,py,3,1);c.fillRect(px,py-1,1,3);if(phase<.5){c.fillStyle='#ffffff';c.fillRect(px,py,1,1);}}c.restore();
}
export function drawActorGameplayFx(c,g,a,size,layer='front'){
 const x=a.room?(a.roomX??a.x):a.x,y=(a.room?(a.roomY??a.y):a.y)-(a.jumpHeight||0)-(a.groundHeight||0),context={actor:a,time:g.time,size,layer};
 drawReturnedHeartGlow(c,a,g.time,x,y,size,layer);
 // Real minion summons already set this finite pulse on the necromancer.
 // Keep the circle on the ground/back pass, never over the actor.
 if(layer==='back'&&a.kind==='necromancer'&&a.hp>0&&a.summonPulse>0)
  drawVerdantRitualCircle(c,x,y+(a.jumpHeight||0)+(a.groundHeight||0),{radius:Math.max(20,size*.78),age:.8-a.summonPulse,opacity:Math.min(1,a.summonPulse/.24),reducedMotion:particleFrameStats(c).reducedMotion});

 // Grounded status accents use finite native clocks, not new status mechanics.
 if(layer==='back'&&a.hp>0){
  if(timedStatusActive(a,'stun')&&Number.isFinite(a.stunMax)&&a.stunMax>0&&stockDirectional(GAMEPLAY_FX.stunned.slot,effects[GAMEPLAY_FX.stunned.slot])){
   const span=a.stunMax,age=Math.max(0,span-a.stun);
   drawDirectionalFx(c,'time_stop',x,y,age,{size:Math.max(30,Math.min(68,size*1.15)),duration:span,loop:false,opacity:Math.min(.9,a.stun/.18),faceX:a.faceX,faceY:a.faceY,permit:reserveDirectionalParticleFrame});
  }
  if((a.state==='snared'&&a.timer>0)||timedStatusActive(a,'rooted')){
   const left=a.state==='snared'?a.timer:a.rooted;
   drawDirectionalFx(c,'tar_trap',x,y,g.time,{size:Math.max(28,Math.min(60,size*.95)),loop:true,opacity:Math.min(.84,left/.18),seed:a.id,faceX:a.faceX,faceY:a.faceY,permit:reserveDirectionalParticleFrame});
  }
 }
 if(layer==='front'&&a.hp>0&&a.attack>0&&a.energyBladeActive!==false&&['hand1','hand2'].some(slot=>a.equipment?.[slot]==='energy_blade_green')){
  const span=a.attackDuration||.34,age=Math.max(0,span-a.attack);
  // The native saber remains attached to the hand; this short pixel arc
  // accents the real green energy blade swing only, not a new damage zone.
  drawDirectionalFx(c,'laser_sweep',x,y,age,{size:Math.max(44,Math.min(86,size*1.42)),duration:span,loop:false,opacity:Math.min(.85,a.attack/.08),faceX:a.faceX,faceY:a.faceY,permit:reserveDirectionalParticleFrame});
 }
 for(const id of actorGameplayStatuses(a,g.time))drawGameplayFx(c,id,x,y,g.time,Number(a.id)||0,context);
 if(layer==='front')drawManaWardSparkles(c,a,g.time,x,y);
 if(layer==='front'&&a.iceSpinSparkle>0&&a.hp>0)drawIceSpinGlints(c,x,y,2-a.iceSpinSparkle,Math.min(1,a.iceSpinSparkle/.4));
 if(layer==='front'){
  const ready=iceSpinReadyCue(a);
  if(ready)drawIceSpinGlints(c,x+ready.x,y+ready.y,ready.age,ready.fade,.52);
 }
 if(layer==='front'&&a.moving&&['hand1','hand2'].some(slot=>ITEMS[a.equipment?.[slot]]?.quidditchCup))
  drawGameplayFx(c,'scooby-snack-sparkle',x,y-16,g.time,Number(a.id)||0);
 drawActorLevelUp(c,g,a,x,y,layer);
 if(layer!=='front'||a.hp<=0||!(a.charge>0))return;
 const effect=effects[GAMEPLAY_FX.charge.slot];
 for(const slot of ['hand1','hand2']){
  const def=ITEMS[a.equipment?.[slot]];
  if(!def?.magic)continue;
  const color=magicBoltColor(def),palette=magicChargePalette(color);
  if(effect.pixelfx!=='arcane/spell-charge'){
   drawGameplayFx(c,'charge',x,y,g.time,Number(a.id)||0,context,{start:palette[6],end:color});
   continue;
  }
  const tip=wandTipWorld(a.room?{...a,x,y:a.roomY??a.y}:a,slot,g.time,undefined,size);
  if(!tip)continue;
  const angle=effect.pxAngle*Math.PI/180,localX=(effect.pxFlip?-15:15)*effect.pxScale,localY=-22*effect.pxScale;
  const fxX=tip.x-(localX*Math.cos(angle)-localY*Math.sin(angle));
  const fxY=tip.y-(localX*Math.sin(angle)+localY*Math.cos(angle));
  drawGameplayFx(c,'charge',fxX,fxY,g.time,(Number(a.id)||0)+(slot==='hand2'?479:0),{layer},
   {pxOptions:{...effect.pxOptions,palette}});
 }
}
// Player water-entry particles are rendered in the existing depth-sorted
// scenery pass. Keep shot, spell, puddle, puck, net and other FX untouched.
export function waterEntrySplashFx(fx){return !!(fx?.waterEntry&&!fx.room&&fx.trainCar==null&&fx.life>0);}
export function drawWaterEntrySplash(c,g,fx){
 c.save();c.globalAlpha*=Math.min(1,fx.life*2);drawGameplayTransient(c,g,fx);c.restore();
}
export function drawGroundRainAccents(c,g,camera,w,h){
 if(g.phase!=='play'||g.players?.every(p=>p.room)||!['monsoon','thunderstorm'].includes(g.weather?.type))return;
 const left=camera.x-w/camera.zoom/2,top=camera.y-h/camera.zoom/2,time=g.time||0;
 for(let i=0;i<2;i++){const x=left+w/camera.zoom*(.3+i*.4),y=top+h/camera.zoom*(.65+i*.2);
  if(!(g.house?.floors||[]).some(f=>x>=f.x&&x<f.x+f.w&&y>=f.y&&y<f.y+f.h))drawGameplayFx(c,'rain-splash',x,y,time+i*.3,20+i);}
}
// Only local accents: existing weather, fog, trees and collectible wildlife remain authoritative.
export function drawGameplayAtmosphere(c,g,camera,w,h,visible=()=>true){
 if(g.phase!=='play'||g.players?.every(p=>p.room))return;
 const env=g.generatedEnvironment,left=camera.x-w/camera.zoom/2,top=camera.y-h/camera.zoom/2;
 const time=g.time||0;
 if(env==='graveyard'){c.save();c.globalAlpha*=.2;drawGameplayFx(c,'fog',camera.x,camera.y+35,time,3);c.restore();}
 if(env==='swamp'&&((g.sky?.elapsed||0)%480)>=300&&((g.sky?.elapsed||0)%480)<450)for(const a of (g.realmState?.animals||[]).filter(a=>a.kind==='marsh_firefly').slice(0,2))if(visible(a,100)){c.save();c.globalAlpha*=.3;drawGameplayFx(c,'fireflies',a.x,a.y,time,7);c.restore();}
 if(env==='forest'){
  const tree=(g.scenery||[]).find(a=>['tree','oak','pine'].includes(a.kind)&&!a.fallen&&visible(a,120));
  if(tree){c.save();c.globalAlpha*=.45;drawGameplayFx(c,'leaves',tree.x,tree.y-35,time,5);c.restore();}
 }
 if(env==='ice'){c.save();c.globalAlpha*=.45;drawGameplayFx(c,'snow',camera.x,camera.y,time,11);c.restore();}
}
