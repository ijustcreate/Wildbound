import {drawGuildReturnMarker} from './guild-challenge-art.mjs';
import {drawHiveVents} from './moonblossom-expansion-art.mjs';
import {readableBossTell,drawAttackFootprint} from "./enemy-telegraphs.mjs";
import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {drawHiveAcid,drawHiveAcidSplash} from './hive-acid.mjs';
import {MOONBLOSSOM_ROOM,MOONBLOSSOM_NAME,MOONBLOSSOM_BOUNDS,MOONBLOSSOM_HEARTH,MOONBLOSSOM_SPAWNS,moonblossomBlocked} from './moonblossom-sanctum-layout.mjs';
import {drawMoonblossomGround,moonblossomFixtureEntries,drawMoonblossomHearth,drawMoonblossomAmbient,drawMoonblossomMap} from './moonblossom-sanctum-art.mjs';
import {PLAYER_RENDER_SIZE,actorRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {flooCompanionPose} from './floo-companions.mjs';
import {drawStoragePortals} from './storage-portals.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {flooFireTint} from './digital-floo.mjs';
import {knowsFloo} from './floo-knowledge.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {handheldPerformanceProfile} from './handheld-profile.mjs';
import {MOONBLOSSOM_STALKER_KIND,MOONBLOSSOM_STALKER_SIZE,drawMoonblossomStalker} from './moonblossom-stalker-art.mjs';
import {drawMoonblossomStalkerHoles} from './moonblossom-stalker-holes.mjs';
import {drawHiveBroodShell,isBroodArtKind} from './moonblossom-brood-art.mjs';
import {drawHiveCreep} from './hive-creep.mjs';
import {hiveCreepFixtureImage} from './hive-creep-surfaces.mjs';

export function drawMoonblossomScene(renderer,g,w,h,party,promptFor){
 const c=renderer.ctx,t=g.trainTest,time=t.time||0;
 drawMoonblossomGround(c);drawGuildReturnMarker(c,g);const creep=drawHiveCreep(c,g);drawMoonblossomStalkerHoles(c,g,time);drawHiveVents(c,g,time);drawHiveAcid(c,g);
 renderer.drawWorldLoot?.(g,w,h);drawStoragePortals(c,g,()=>true);
 const explorers=party.filter(p=>!p.room&&p.hp>0);
 const enemies=renderedEnemyActors(g).filter(e=>!e.room&&(e.hp>0||e.kind===MOONBLOSSOM_STALKER_KIND&&e.stalkerPhase==='death'||(['xeno_stalker','xeno_queen'].includes(e.kind)||isBroodArtKind(e.kind))&&(e.deathTimer||0)<3.5)&&!(e.kind===MOONBLOSSOM_STALKER_KIND&&e.stalkerPhase==='hidden'));
 for(const e of enemies){const tell=readableBossTell(e);if(tell)drawAttackFootprint(c,tell);}
 const allies=[...(g.ghosts||[]),...(g.villageFollowers||[])].filter(a=>!a.room&&!a.hidden&&a.hp>0);
 const actors=[...explorers,...enemies,...allies],entries=moonblossomFixtureEntries(c,actors,time,(o,art)=>hiveCreepFixtureImage(creep,o,art));
 entries.push({depth:MOONBLOSSOM_HEARTH.y+3,paint:()=>drawMoonblossomHearth(c,time,explorers.some(p=>knowsFloo(p,MOONBLOSSOM_ROOM)),t.hearthLit?.[MOONBLOSSOM_ROOM]!==false,flooFireTint(g,MOONBLOSSOM_ROOM))});
 if(!t.activeTwilightReality)for(const shell of Object.values(t.hiveBroodShells||{}))entries.push({depth:shell.y,paint:()=>drawHiveBroodShell(c,shell,time)});
 const seen=new Set();
 const add=(actor,size)=>{const id=actor.id??actor;if(seen.has(id))return;seen.add(id);entries.push({depth:actor.y,paint:()=>{
  if(actor.kind===MOONBLOSSOM_STALKER_KIND){
   drawActorGameplayFx(c,g,actor,MOONBLOSSOM_STALKER_SIZE,'back');drawMoonblossomStalker(c,actor,g.time,MOONBLOSSOM_STALKER_SIZE);drawActorGameplayFx(c,g,actor,MOONBLOSSOM_STALKER_SIZE,'front');return;
  }
  if(!isBroodArtKind(actor.kind)&&!actor.flying&&!actor.ghost){c.fillStyle='#13132990';c.beginPath();c.ellipse(actor.x,actor.y+2,size*.225,size*.076,0,0,Math.PI*2);c.fill();}
  drawActorGameplayFx(c,g,actor,size,'back');renderer.animator.draw(c,actor,g.time,size);drawActorGameplayFx(c,g,actor,size,'front');
 }});};
 for(const p of explorers){
  add(p,PLAYER_RENDER_SIZE);
  for(const pet of expeditionCompanionsFor(g,p)){if(!pet||pet.hp<=0||pet.hidden)continue;add(flooCompanionPose(g,pet)?.actor||pet,actorRenderSize(pet));}
 }
 for(const e of [...enemies,...allies])add(e,actorRenderSize(e));
 entries.sort((a,b)=>a.depth-b.depth);for(const e of entries)e.paint();drawHiveAcidSplash(c,g);
 drawMoonblossomAmbient(c,time,{handheld:handheldPerformanceProfile()});
 renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);
 c.restore();
 applyCinematicWorldBlur(renderer,g,w,h,party);
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.fillStyle='#171b35ed';c.fillRect(8,8,153,28);c.fillStyle='#b38dcf';c.fillRect(8,8,153,1);c.fillStyle='#ebd5fa';c.textAlign='left';c.font='bold 12px system-ui';c.fillText(MOONBLOSSOM_NAME,14,20);c.fillStyle='#d2a4dc';c.font='9px system-ui';c.fillText('Floo sanctuary · moonlit grove',14,31);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
export const MOONBLOSSOM_ZONE=Object.freeze({room:MOONBLOSSOM_ROOM,name:MOONBLOSSOM_NAME,background:'#10182a',bounds:MOONBLOSSOM_BOUNDS,hearth:MOONBLOSSOM_HEARTH,blocked:moonblossomBlocked,drawScene:drawMoonblossomScene,drawMap:drawMoonblossomMap,spawns:MOONBLOSSOM_SPAWNS});
