import {poolFloatUnderwaterCeiling} from './floating-platforms.mjs';
import {UNDER_ICE_CEILING_DEPTH} from './wild-ice-depth.mjs';
import {emitGameplayFx} from './gameplay-fx.mjs';
import {beachShore} from './beach-world.mjs';
import {waterAt} from './environment.mjs';
import {bridgeAt} from './terrain-support.mjs';
import {reindeerFrostAt} from './reindeer-frost.mjs';
import {extinguishBurn} from './burn-status.mjs';
import {twilightSwimRenderOffset,twilightVoidSwimmer} from './wildbound-twilight-edge.mjs';
import {crossTwilightReality} from './twilight-reality.mjs';
export const BREATH_SECONDS=20;
export function splashOnWaterLanding(g,p,depth=waterAt(g,p.x,p.y)){
 const shallow=depth==='shallow',weight=Math.max(0,Math.min(1,p.landingWeight??.5));
 const scale=(shallow?.34:.50)+weight*(shallow?.12:.20);
 const waterImpact=(shallow?.58:.88)+weight*(shallow?.17:.24);
 // Same native particle and sound, with the shared gameplay effect budget.
 if(emitGameplayFx(g,'splash',p,{particle:'jump-splash',life:1,scale,waterImpact,waterEntry:true}))g.onSound?.('splash',p);
}
export function waterLandingDepth(g,p){
 if(p.hp<=0||p.room||p.underWildIce||p.trainRide||p.trainDeck||p.pirateRide||p.vehicleId||p.playLogId||p.broomMount||p.wingHover||p.jumpHeight>0||p.groundHeight>0||p.trainGround>0||bridgeAt(g,p.x,p.y)&&!p.underBridge)return null;
 const depth=waterAt(g,p.x,p.y);return depth==='water'||depth==='shallow'?depth:p.swimming?'water':null;
}
export function waterBelowBridge(g,x,y){if(!bridgeAt(g,x,y))return waterAt(g,x,y);if((g.generatedEnvironment||g.environment)==='beach'){const shore=beachShore(x,g.seed||0);return y<shore-62?'water':y<shore+18?'shallow':'sand';}for(let ring=1;ring<=4;ring++){const kinds=[[ring*32,0],[-ring*32,0],[0,ring*32],[0,-ring*32]].map(([dx,dy])=>waterAt(g,x+dx,y+dy)).filter(kind=>!['bridge','floodbridge','wood'].includes(kind));if(!kinds.length)continue;if(kinds.includes('shallow'))return 'shallow';const wet=kinds.filter(k=>'water'===k).length;if(wet===kinds.length)return 'water';if(wet)return 'shallow';return kinds[0];}return 'shallow';}
export function inDeepWater(g,p){if(g.trainTest)return !p.trainRide&&!!p.swimming;return !p.room&&!reindeerFrostAt(g,p.x,p.y)&&(bridgeAt(g,p.x,p.y)?!!(p.underBridge||p.swimming)&&waterBelowBridge(g,p.x,p.y)==='water':waterAt(g,p.x,p.y)==='water');}
export function updateSwimSurface(g,p){
 const onBridge=bridgeAt(g,p.x,p.y);
 const below=onBridge?waterBelowBridge(g,p.x,p.y):waterAt(g,p.x,p.y);p.underBridge=onBridge&&['water','shallow'].includes(below)&&!!(p.underBridge||p.swimming)&&!(p.jumpHeight>0);
 if(p.underBridge)p.groundHeight=0;
 if(onBridge&&!p.underBridge&&!(p.jumpHeight>0))p.groundHeight=10;
 const deep=inDeepWater(g,p),airborne=(p.jumpHeight||0)>0||(p.groundHeight||0)>0;
 p.swimming=deep&&!airborne&&p.hp>0;
 if(p.swimming&&p.burning>0)extinguishBurn(p);
 return below;
}
export function tickSwimming(g,p,input,dt){
 if(p.vehicleId){p.swimming=false;p.diveDepth=0;return;}
 const wasSwimming=!!p.swimming,below=updateSwimSurface(g,p);
 const airborne=(p.jumpHeight||0)>0||(p.groundHeight||0)>0;
 const jumpWater=!airborne&&p.landTime>0&&!!p.wasWaterAirborne&&!reindeerFrostAt(g,p.x,p.y)&&['water','shallow'].includes(waterAt(g,p.x,p.y));
 p.wasWaterAirborne=airborne;
 if(jumpWater)splashOnWaterLanding(g,p);
 if(!jumpWater&&((p.swimming&&!wasSwimming)||(wasSwimming&&!p.swimming&&below==='shallow'&&!airborne))){
  g.effects||=[];g.effects.push({particle:'splash',x:p.x,y:p.y,life:.8,duration:.8,seed:p.id||0});
  g.onSound?.('splash',p);
 }
 tickSwimBreath(g,p,input,dt);
}
export function tickSwimBreath(g,p,input,dt){
 p.breath=Number.isFinite(p.breath)?p.breath:BREATH_SECONDS;
 if(p.swimming){
  p.groundHeight=0;p.charge=0;
  const dive=!!input.attack&&!p.ui&&!p.consumeInput;
  p.diveDepth=Math.max(p.underWildIce?UNDER_ICE_CEILING_DEPTH:poolFloatUnderwaterCeiling(g.trainTest,p)?.16:0,Math.min(1,(p.diveDepth||0)+(dive?.6:-.85)*dt));
  if(p.diveDepth>.12){
   p.attack=0;delete p.queuedAttack;delete p.swordStrike;delete p.swordFacing;
   p.divedOnHold=true;
  }
 }else{p.diveDepth=0;delete p.divedOnHold;delete p.underWildIce;}
 const underwater=(p.swimming&&(p.underWildIce||p.diveDepth>.12))||!!p.quicksandUnder;
 if(underwater){
  const before=p.breath;p.breath=Math.max(0,p.breath-dt);p.breathVisible=1;
  if(p.breath===0){
   if(p.swimming&&p.diveDepth>.12&&twilightVoidSwimmer(g,p))return crossTwilightReality(g,p);
   p.drownClock=(p.drownClock||0)+Math.max(0,dt-before);
   while(p.drownClock>=1){p.drownClock-=1;p.hp=Math.max(0,p.hp-(p.maxHp||100)*.25);p.hit=.15;}
  }
 }else{
  p.drownClock=0;p.breath=Math.min(BREATH_SECONDS,p.breath+dt*16);
  p.breathVisible=p.breath<BREATH_SECONDS?1:Math.max(0,(p.breathVisible||0)-dt*3);
 }
 p.waterEmit=Math.max(0,(p.waterEmit||0)-dt);
 if(p.swimming&&p.waterEmit===0&&underwater&&!p.northernAquarium){
  p.waterEmit=.52;g.effects||=[];
  g.effects.push({particle:'bubbles',swimDepth:p.diveDepth,x:p.x-(p.faceX||0)*3,y:p.y+2+twilightSwimRenderOffset(p),life:.56,duration:.56,seed:p.id||0});
 }
}
