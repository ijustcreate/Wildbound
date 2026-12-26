import {FELIX_ARCADE_NAME,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,FELIX_ARCADE_HEARTH,arcadeCabinetFootprint} from './felix-arcade-layout.mjs';
import {drawArcadeGround,drawArcadeContactShadows,drawArcadeCabinet,drawArcadeCabinetMarquee,drawArcadeFurniture,drawArcadeHearth} from './felix-arcade-room-art.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {flooFireGreen} from './floo-travel.mjs';
import {PLAYER_RENDER_SIZE,creatureRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {tickFlooCompanion} from './floo-companions.mjs';

export function drawFelixArcadeScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx,t=g.trainTest;
 drawArcadeGround(c);drawArcadeContactShadows(c);renderer.drawWorldLoot(g,w,h);
 const entries=[
  ...FELIX_ARCADE_CABINETS.map(o=>({depth:o.y+arcadeCabinetFootprint(o).hy,paint:()=>{
   drawArcadeCabinet(c,o);if(o.playable)drawArcadeCabinetMarquee(c,o);
  }})),
  ...FELIX_ARCADE_FURNITURE.map(o=>({depth:o.y+o.hy,paint:()=>drawArcadeFurniture(c,o)})),
  {depth:FELIX_ARCADE_HEARTH.y+2,paint:()=>drawArcadeHearth(c,t?.time||0,{lit:t?.hearthLit?.[FELIX_ARCADE_HEARTH.id]!==false,travel:flooFireGreen(g,FELIX_ARCADE_HEARTH.id)})}
 ];
 const seen=new Set();
 const actors=party.filter(p=>!p.room&&p.hp>0);
 for(const owner of actors){
  for(const pet of expeditionCompanionsFor(g,owner)){
   if(!pet||pet.hp<=0||pet.hidden||seen.has(pet))continue;
   seen.add(pet);
   const transition=tickFlooCompanion(g,owner,pet),drawActor=transition?.actor||pet;
   entries.push({depth:drawActor.y,paint:()=>{
    const lift=(drawActor.jumpHeight||0)+(drawActor.groundHeight||0)+(drawActor.owlHeight||0);
    const actor=lift?{...drawActor,y:drawActor.y-lift}:drawActor,size=creatureRenderSize(pet.kind);
    drawActorGameplayFx(c,g,drawActor,size,'back');renderer.animator.draw(c,actor,g.time,size);drawActorGameplayFx(c,g,drawActor,size,'front');
   }});
  }
 }
 for(const p of actors)entries.push({depth:p.y,paint:()=>{
  c.save();c.fillStyle='rgba(15,16,27,.39)';c.beginPath();c.ellipse(p.x,p.y+2,9.5,3,0,0,Math.PI*2);c.fill();c.restore();
  const lift=(p.jumpHeight||0)+(p.groundHeight||0);
  const actor=lift?{...p,y:p.y-lift}:p;
  drawActorGameplayFx(c,g,p,PLAYER_RENDER_SIZE,'back');
  renderer.animator.draw(c,actor,g.time,PLAYER_RENDER_SIZE);
  drawActorGameplayFx(c,g,p,PLAYER_RENDER_SIZE,'front');
 }});
 entries.sort((a,b)=>a.depth-b.depth);for(const e of entries)e.paint();
 renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);
 c.restore();drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.fillStyle='#202232ed';c.fillRect(12,11,139,26);c.fillStyle='#e9dfc2';c.font='bold 12px system-ui';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(FELIX_ARCADE_NAME,20,28);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
