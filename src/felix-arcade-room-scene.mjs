import {arcadeFelixRenderActor,arcadeFelixResident,FELIX_ARCADE_REMAINS} from './felix-arcade-resident.mjs';
import {drawArcadeFelixRemains} from './felix-arcade-resident-art.mjs';
import {worldMouth} from './dialogue-mouth.mjs';
import {FELIX_ARCADE_NAME,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,FELIX_ARCADE_HEARTH,arcadeCabinetFootprint,nearestArcadeCabinet,nearArcadeAirHockey,FELIX_ARCADE_AIR_HOCKEY,nearArcadeSkeeBall} from './felix-arcade-layout.mjs';
import {drawArcadeAttract,drawArcadeAmbient,drawArcadeGround,drawArcadeContactShadows,drawArcadeCabinet,drawArcadeCabinetMarquee,drawArcadeFurniture,drawArcadeHearth} from './felix-arcade-room-art.mjs';
import {arcadeSkeeBallView,arcadeSkeeBallActor} from './felix-arcade-skeeball.mjs';
import {activeArcadeSeat,arcadeSeatPose} from './felix-arcade-seating.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {flooFireTint} from './floo-travel.mjs';
import {drawDigitalFlooActor} from './digital-floo-art.mjs';
import {PLAYER_RENDER_SIZE,creatureRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {readArcadeLeaderboard} from './felix-arcade-persistence.mjs';
import {tickFlooCompanion} from './floo-companions.mjs';

let rowCache=null,rowCacheUntil=0;
function readBoardRows(){
 const now=globalThis.performance?.now?.()??Date.now();
 if(rowCache===null||now>=rowCacheUntil){rowCache=readArcadeLeaderboard();rowCacheUntil=now+400;}
 return rowCache;
}

export function drawFelixArcadeScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx,t=g.trainTest;
 const time=t?.time||0;
 drawArcadeGround(c);drawArcadeContactShadows(c);renderer.drawWorldLoot(g,w,h);
 const owners=Array.from(renderer.cameraOwnerIds||[]);
 const nearby=new Set(party.filter(p=>!owners?.length||owners.includes(p.id)).map(p=>nearArcadeAirHockey(p)?'air-hockey':nearArcadeSkeeBall(p)?'skee-ball':nearestArcadeCabinet(p)?.id).filter(Boolean));
 const entries=[
  ...FELIX_ARCADE_CABINETS.map(o=>({depth:o.y+arcadeCabinetFootprint(o).hy,paint:()=>{
   drawArcadeCabinet(c,o,time);drawArcadeAttract(c,o,time);if(nearby.has(o.id))drawArcadeCabinetMarquee(c,o);
  }})),
  ...FELIX_ARCADE_FURNITURE.map(o=>({depth:o.y+o.hy,paint:()=>{drawArcadeFurniture(c,o,o.kind==='leaderboard'?readBoardRows():undefined,time,o.kind==='skee-ball'?arcadeSkeeBallView(g):null);if(o.kind==='cocktail')drawArcadeAttract(c,o,time);if(nearby.has(o.id)&&o.kind!=='pinball'&&o.kind!=='skee-ball')drawArcadeCabinetMarquee(c,o.kind==='air-hockey'?{...o,title:'Air Hockey',theme:'ice'}:o);}})),
  {depth:FELIX_ARCADE_HEARTH.y+2,paint:()=>drawArcadeHearth(c,t?.time||0,{lit:t?.hearthLit?.[FELIX_ARCADE_HEARTH.id]!==false,travel:!!flooFireTint(g,FELIX_ARCADE_HEARTH.id)})}
 ];
 for(const o of FELIX_ARCADE_REMAINS)entries.push({depth:o.y,paint:()=>drawArcadeFelixRemains(c,o)});
 const felix=arcadeFelixRenderActor(g,PLAYER_RENDER_SIZE),resident=arcadeFelixResident(g);
 if(felix)entries.push({depth:resident.phase==='sleeping'?191.1:felix.y,paint:()=>{renderer.animator.draw(c,{...felix,speechMouth:worldMouth(party,resident)},g.time,PLAYER_RENDER_SIZE);if(resident.phase==='sleeping'){c.save();c.fillStyle='#ddd0f6';c.font='bold 8px monospace';c.fillText('z',felix.x+5,felix.y-31-Math.sin(time*2)*2);c.restore();}}});
 const seen=new Set();
 const actors=party.filter(p=>!p.room&&p.hp>0);
 for(const owner of actors){
  for(const pet of expeditionCompanionsFor(g,owner)){
   if(!pet||pet.hp<=0||pet.hidden||seen.has(pet))continue;
   seen.add(pet);
   const transition=tickFlooCompanion(g,owner,pet),drawActor=transition?.actor||pet;
   entries.push({depth:drawActor.y,paint:()=>{
    const size=creatureRenderSize(pet.kind);
    drawActorGameplayFx(c,g,drawActor,size,'back');renderer.animator.draw(c,drawActor,g.time,size);drawActorGameplayFx(c,g,drawActor,size,'front');
   }});
  }
 }
 for(const p of actors){const seat=activeArcadeSeat(g,p),actor=seat?arcadeSeatPose(p,PLAYER_RENDER_SIZE):arcadeSkeeBallActor(g,p);entries.push({depth:seat?seat.y+seat.hy+.1:p.y,paint:()=>{
  if(!seat){c.save();c.fillStyle='rgba(15,16,27,.39)';c.beginPath();c.ellipse(p.x,p.y+2,9.5,3,0,0,Math.PI*2);c.fill();c.restore();}
  // Animator.draw applies native jump/ground lift itself. Pass the original
  // ground anchor and native pose to avoid a second vertical displacement.
  drawActorGameplayFx(c,g,actor,PLAYER_RENDER_SIZE,'back');
  drawDigitalFlooActor(c,g,actor,PLAYER_RENDER_SIZE,()=>renderer.animator.draw(c,actor,g.time,PLAYER_RENDER_SIZE));
  drawActorGameplayFx(c,g,actor,PLAYER_RENDER_SIZE,'front');
 }});}
 entries.sort((a,b)=>a.depth-b.depth);for(const e of entries)e.paint();
 drawArcadeAmbient(c,time,actors);renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);
 c.restore();drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.fillStyle='#202232ed';c.fillRect(12,11,139,26);c.fillStyle='#e9dfc2';c.font='bold 12px system-ui';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(FELIX_ARCADE_NAME,20,28);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
