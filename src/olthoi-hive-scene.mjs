import {readableBossTell,drawAttackFootprint} from "./enemy-telegraphs.mjs";
import {underhiveLightingFrame,drawUnderhiveGroundLighting,drawUnderhiveIllumination,drawHiveCrystalArt} from './olthoi-hive-lighting.mjs';
import {hiveEcologyEntries} from './olthoi-hive-ecology-art.mjs';
import {hiveCareRenderPose} from './olthoi-hive-ecology.mjs';
import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {OLTHOI_HIVE_NAME,OLTHOI_HIVE_ENTRANCES,OLTHOI_HIVE_BOUNDS,HIVE_CHAMBERS,hiveChamberAt,hiveSurface} from './olthoi-hive-layout.mjs';
import {drawOlthoiHiveGround,olthoiHiveFixtureEntries,drawHiveShaft,drawOlthoiHiveAmbient,drawOlthoiHiveWater} from './olthoi-hive-art.mjs';
import {drawSwimmer,drawBreath} from './swim-render.mjs';
import {drawWaterActor} from './actor-water-art.mjs';
import {PLAYER_RENDER_SIZE,actorRenderSize} from './render-settings.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {drawStoragePortals} from './storage-portals.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';

export function drawOlthoiHiveScene(renderer,g,w,h,party,promptFor){
 const c=renderer.ctx,t=g.trainTest,time=t.time||0,cam=renderer.camera;
 const hx=w/2/cam.zoom,hy=h/2/cam.zoom,visible=(q,pad=56)=>Math.abs(q.x-cam.x)<=hx+pad&&Math.abs(q.y-cam.y)<=hy+pad;
 t.preparing=false;t.streamCoverage={groundReady:true,groundPending:0};g.scenery=[];
 const lightActors=[...party,...renderedEnemyActors(g)].filter(a=>!a.room&&a.hp>0);
 const lighting=underhiveLightingFrame(renderer,g,party,visible,lightActors),oldLighting=renderer.animator.lighting;
 renderer.animator.lighting=lighting;
 drawOlthoiHiveGround(c);drawUnderhiveGroundLighting(renderer,c,lighting,visible);
 for(const s of lighting.crystals)if(visible(s,25))drawHiveCrystalArt(c,s,time);
 drawOlthoiHiveWater(c,time,visible);renderer.drawWorldLoot?.(g,w,h);drawStoragePortals(c,g,()=>true);
 const entries=olthoiHiveFixtureEntries(c,time,visible,!!t.olthoiEcology),seen=new Set();
 for(const e of OLTHOI_HIVE_ENTRANCES)if(visible(e.inside,85))entries.push({depth:e.inside.y+8,paint:()=>drawHiveShaft(c,e,time)});
 entries.push(...hiveEcologyEntries(c,g,time,visible));
 const explorers=party.filter(p=>!p.room&&p.hp>0),enemies=renderedEnemyActors(g).filter(e=>!e.room&&(e.hp>0||(e.deathTimer||0)<3.5)),allies=[...(g.ghosts||[]),...(g.villageFollowers||[])].filter(a=>!a.room&&!a.hidden&&a.hp>0);
 for(const e of enemies)if(visible(e,120)){const tell=readableBossTell(e);if(tell)drawAttackFootprint(c,tell);}
 const add=(a,size)=>{
  if(!a||!visible(a,size+70)||seen.has(a.id??a))return;seen.add(a.id??a);
  entries.push({depth:a.y,paint:()=>{
   const water=hiveSurface(a.x,a.y),scout=a.hiveRole==='scout';
   if(!a.flying&&!a.ghost&&a.hp>0&&water==='grass'){c.fillStyle='#1818208f';c.beginPath();c.ellipse(a.x,a.y+2,size*.27,size*.09,0,0,Math.PI*2);c.fill();}
   drawActorGameplayFx(c,g,a,size,'back');
   const draw=pose=>renderer.animator.draw(c,hiveCareRenderPose(pose),g.time,size);
   if(!scout&&a.swimming&&water==='water'){drawSwimmer(c,a,g.time,draw);drawBreath(c,a);}
   else if(!scout&&water==='shallow'&&!(a.jumpHeight>0))drawWaterActor(c,g,a,size,draw);
   else draw(a);
   if(!scout&&water!=='grass'&&!(a.jumpHeight>0)&&a.hp>0){
    const rx=water==='water'?8:4,phase=(time*2.6+(a.id||0)*.17)%1;
    c.save();c.globalAlpha*=.42*(1-phase*.6);c.fillStyle='#b7d6cc';
    for(const side of [-1,1]){const xx=Math.round(a.x+side*(rx+phase*3)),yy=Math.round(a.y+1+phase*2);if(hiveSurface(xx,yy)!=='grass')c.fillRect(xx-1,yy,3,1);}
    c.restore();
   }
   drawActorGameplayFx(c,g,a,size,'front');
   if(a.hiveScoutSignal&&a.hp>0){c.fillStyle='#372731';c.fillRect(Math.round(a.x)-3,Math.round(a.y-size*.73)-2,6,11);c.fillStyle='#efb963';c.fillRect(Math.round(a.x)-1,Math.round(a.y-size*.73),2,5);c.fillRect(Math.round(a.x)-1,Math.round(a.y-size*.73)+7,2,2);}
  }});
 };
 for(const p of explorers){add(p,PLAYER_RENDER_SIZE);for(const pet of expeditionCompanionsFor(g,p))if(pet?.hp>0&&!pet.hidden)add(pet,actorRenderSize(pet));}
 for(const e of [...enemies,...allies])add(e,actorRenderSize(e));
 entries.sort((a,b)=>a.depth-b.depth);for(const e of entries)e.paint();
 drawOlthoiHiveAmbient(c,time,visible,true);renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);
 drawUnderhiveIllumination(renderer,c,g,lighting,w,h,party,lightActors,visible);renderer.animator.lighting=oldLighting;
 c.restore();applyCinematicWorldBlur(renderer,g,w,h,party);drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 const leader=party.find(p=>p.hp>0&&!p.room)||party[0],chamber=leader&&HIVE_CHAMBERS.find(q=>q.id===hiveChamberAt(leader.x,leader.y)),surface=leader?hiveSurface(leader.x,leader.y):'grass';
 c.save();c.fillStyle='#1c2930ee';c.fillRect(8,8,174,28);c.fillStyle='#bb986b';c.fillRect(8,8,174,1);c.fillStyle='#f2e0c4';c.textAlign='left';c.font='bold 12px system-ui';c.fillText(OLTHOI_HIVE_NAME,14,20);c.fillStyle=surface==='water'?'#9ed3d1':surface==='shallow'?'#b1cebb':'#c5b58e';c.font='9px system-ui';c.fillText((chamber?.name||'Excavated passage')+(surface==='water'?' · swim':surface==='shallow'?' · wade':''),14,31);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
