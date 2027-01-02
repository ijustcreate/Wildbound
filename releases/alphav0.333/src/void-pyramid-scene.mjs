import {paintActorAO} from './ambient-occlusion.mjs';
import {trialRoom} from './sister-layout.mjs';
import {drawTrainToast} from './train-toast.mjs';
import {drawTrialGround,drawTrialMap,trialActor,trialShadow} from './sister-temple-art.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {drawExpeditionCompanion,expeditionCompanionSubjects} from './expedition-companion-art.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {drawMinimapPlayer} from './minimap-player.mjs';
import {drawMinimapTransitionIcon} from './minimap-transition-icon.mjs';
import {placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawTwilightMinimapFrame,twilightMapColors} from './twilight-minimap-style.mjs';
import {TWILIGHT_PYRAMID_CHAMBER,TWILIGHT_PYRAMID_EXIT,TWILIGHT_PYRAMID_ROOM,voidPyramidChamberBlocked} from './twilight-pyramid-layout.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawVoidPyramidChamber,drawVoidPyramidChamberMap,voidPyramidChamberMapBounds} from './void-pyramid-chamber-art.mjs';
import {drawVoidPrism,drawVoidPrismGround} from './void-pyramid-prism-art.mjs';
import {voidPrismMotion} from './void-prism-spin.mjs';
import {dreamRealmSources} from './iri-dream.mjs';
import {drawCastlePrompts,drawRailwayRoomNotice} from './wild-castle-scene.mjs';

export function drawVoidPyramidRoomMap(renderer,g,w,h){
 const c=renderer.ctx,mw=renderer.webPopupMap?Math.min(w*.8,(h-54)/.8):Math.min(116,Math.max(36,Math.round(w*.25))),mh=Math.round(mw*.80);
 const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:17});
 const bounds=voidPyramidChamberMapBounds(mw,mh);
 const mapX=wx=>x+(wx-bounds.left)*mw/bounds.width,mapY=wy=>y+(wy-bounds.top)*mh/bounds.height;
 registerPlayMap(renderer,{x,y,w:mw,h:mh},bounds,
  {room:TWILIGHT_PYRAMID_ROOM,contains:(wx,wy)=>!voidPyramidChamberBlocked(wx,wy)});
 c.save();
 c.fillStyle=twilightMapColors.panel;c.fillRect(x-3,y-16,mw+6,mh+19);
 drawVoidPyramidChamberMap(c,x,y,mw,mh);
 c.fillStyle=twilightMapColors.title;c.font='600 9px system-ui';c.textAlign='center';
 c.fillText('Void Pyramid',x+mw/2,y-5,mw);
 drawMinimapTransitionIcon(c,mapX(TWILIGHT_PYRAMID_EXIT.x),mapY(TWILIGHT_PYRAMID_EXIT.y),'door',.84,true);
 for(const p of [...g.players].reverse())if(!p.room)drawMinimapPlayer(c,mapX(p.x),mapY(p.y),p,.85);
 c.restore();
 drawTwilightMinimapFrame(c,x-3,y-16,mw+6,mh+19,g.trainTest.time);
}

export function drawVoidPyramidRoomScene(renderer,g,w,h,bounds,party,followers,promptFor){
 const c=renderer.ctx,t=g.trainTest;
 t.preparing=false;
 t.streamCoverage={groundReady:true,groundPending:0};
 g.scenery=[];
 const temple=trialRoom(t.design.activeRoom);
 const props=temple?drawTrialGround(c,g,bounds):[],dreamLights=temple?[]:dreamRealmSources(g,party);
 if(!temple){drawVoidPyramidChamber(c,g,bounds);drawVoidPrismGround(c,g.time,dreamLights);}
 renderer.drawWorldLoot(g,w,h);
 renderer.drawCombatGround(g,w,h);
 const actors=[...party,...followers,...renderedEnemyActors(g),...g.ghosts].filter(a=>!a.room&&!a.controlledBy);
 const companions=expeditionCompanionSubjects(g).map(subject=>({...subject,companion:true}));
 const subjects=[...actors.map(actor=>({actor,depth:actor.y})),...companions,...props,...(temple?[]:[{depth:TWILIGHT_PYRAMID_CHAMBER.y,paint:()=>drawVoidPrism(c,g.time,dreamLights,voidPrismMotion(g,party))}])].sort((a,b)=>a.depth-b.depth);
 for(const subject of subjects){
  if(subject.paint){subject.paint();continue;}
  if(subject.companion){drawExpeditionCompanion(c,subject,g.time);continue;}
  const a=subject.actor,size=a.size||PLAYER_RENDER_SIZE;
  if(g.liveEditView?.shadows!==false)paintActorAO(c,a,size,{},temple?'stone':'void');
  if(a.hp>0&&temple)trialShadow(c,a,size);
  else if(a.hp>0){
   c.fillStyle='#100c1b90';c.beginPath();c.ellipse(Math.round(a.x),Math.round(a.y),size*.21,size*.075,0,0,Math.PI*2);c.fill();
  }
  drawActorGameplayFx(c,g,a,size,'back');if(temple)trialActor(c,g,a,renderer.animator,size);else renderer.animator.draw(c,a,g.time,size);drawActorGameplayFx(c,g,a,size,'front');
 }
 renderer.drawCombatProjectiles(g,w,h);
 renderer.drawCombatEffects(g);
 c.restore();
 if(!temple)drawTwilightWorld(renderer,g,w,h);
 if(!renderer.splitChild)(temple?drawTrialMap:drawVoidPyramidRoomMap)(renderer,g,w,h);
 drawCastlePrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
 const trial=temple&&t.reedwatch.trials[t.design.activeRoom];
 if(trial?.noticeUntil>t.time){
  const notice=trial.raise>0?trial.notice+' · '+Math.ceil(trial.raise)+'s':trial.notice;
  if(renderer.splitChild)drawTrainToast(renderer,w,h,notice);
  else drawRailwayRoomNotice(c,renderer,{notice,noticeUntil:trial.noticeUntil,time:t.time},w,h);
 }else drawRailwayRoomNotice(c,renderer,t,w,h);
 drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
}
