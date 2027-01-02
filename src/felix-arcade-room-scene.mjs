import {drawStoragePortals} from './storage-portals.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {arcadeFelixSpeech} from './felix-arcade-resident.mjs';
import {preserveDiagnosticLighting} from './ao-lighting-view.mjs';
import {paintActorAO,paintAmbientContact,paintAOSeam,ambientOcclusionStrength} from './ambient-occlusion.mjs';
import {arcadeFelixRenderActor,arcadeFelixResident,FELIX_ARCADE_REMAINS} from './felix-arcade-resident.mjs';
import {drawArcadeFelixRemains,drawArcadeFelixSleeper} from './felix-arcade-resident-art.mjs';
import {worldMouth} from './dialogue-mouth.mjs';
import {FELIX_ARCADE_NAME,FELIX_ARCADE_FLOOR,FELIX_ARCADE_DOORWAY,FELIX_ARCADE_ANNEX,FELIX_ARCADE_CABINETS,FELIX_ARCADE_FURNITURE,FELIX_ARCADE_FELIX_BED,FELIX_ARCADE_HEARTH,arcadeCabinetFootprint,nearestArcadeCabinet,nearArcadeAirHockey,FELIX_ARCADE_AIR_HOCKEY,nearArcadeSkeeBall,nearestArcadeSkeeBall} from './felix-arcade-layout.mjs';
import {drawArcadeAttract,drawArcadeAmbient,drawArcadeGround,drawArcadeContactShadows,drawArcadeCabinet,drawArcadeCabinetMarquee,drawArcadeFurniture,drawArcadeHearth} from './felix-arcade-room-art.mjs';
import {arcadeSkeeBallView,arcadeSkeeBallActor,createSkeeBallRound} from './felix-arcade-skeeball.mjs';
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
const pretend=new WeakMap();
function residentSkee(g,resident,lane,time){
 if(resident?.phase!=='playing'||resident.cabinet!==lane.id)return null;
 let demo=pretend.get(g);if(!demo||demo.lane!==lane.id||time<demo.time){demo={lane:lane.id,time,round:createSkeeBallRound(),wait:0};pretend.set(g,demo);}
 const dt=Math.min(.05,Math.max(0,time-demo.time));demo.time=time;
 const st=demo.round.state;demo.round.step(dt);
 if(st.mode==='ready'){demo.wait+=dt;if(demo.wait>.7){demo.round.roll(.64);demo.wait=0;}}
 if(st.mode==='finished'){demo.round=createSkeeBallRound();demo.wait=0;}
 return demo.round.state;
}
function readBoardRows(){
 const now=globalThis.performance?.now?.()??Date.now();
 if(rowCache===null||now>=rowCacheUntil){rowCache=readArcadeLeaderboard();rowCacheUntil=now+400;}
 return rowCache;
}

export function drawFelixArcadeScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx,t=g.trainTest;
 const time=t?.time||0;
 drawArcadeGround(c);
 if(ambientOcclusionStrength()&&g.liveEditView?.shadows!==false){
  const f=FELIX_ARCADE_FLOOR,a=FELIX_ARCADE_ANNEX,d=FELIX_ARCADE_DOORWAY,opts={depth:8,material:'interior'};
  c.save();c.beginPath();for(const r of [f,d,a])c.rect(r.left,r.top,r.right-r.left,r.bottom-r.top);c.clip();
  for(const r of [f,a]){paintAOSeam(c,r.left,r.top,r.right-r.left,'top',opts);paintAOSeam(c,r.left,r.bottom,r.right-r.left,'bottom',opts);}
  paintAOSeam(c,f.left,f.top,f.bottom-f.top,'left',opts);paintAOSeam(c,a.right,a.top,a.bottom-a.top,'right',opts);
  for(const [r,side,x] of [[f,'right',f.right],[a,'left',a.left]]){
   paintAOSeam(c,x,r.top,d.top-r.top,side,opts);paintAOSeam(c,x,d.bottom,r.bottom-d.bottom,side,opts);
  }
  for(const cab of FELIX_ARCADE_CABINETS){const p=arcadeCabinetFootprint(cab);paintAmbientContact(c,{x:cab.x,y:cab.y,rx:p.hx+6,ry:p.hy+5,box:true,material:'interior'});}
  for(const f of FELIX_ARCADE_FURNITURE)if(f.kind!=='leaderboard')paintAmbientContact(c,{x:f.x,y:f.y,rx:f.hx+5,ry:f.hy+5,box:true,material:'interior'});
  c.restore();
 }
 preserveDiagnosticLighting(c,()=>drawArcadeContactShadows(c));renderer.drawWorldLoot(g,w,h);
 drawStoragePortals(c,g,()=>true);
 const owners=Array.from(renderer.cameraOwnerIds||[]);
 const nearby=new Set(party.filter(p=>!owners?.length||owners.includes(p.id)).map(p=>nearArcadeAirHockey(p)?'air-hockey':nearArcadeSkeeBall(p)?nearestArcadeSkeeBall(p)?.id:nearestArcadeCabinet(p)?.id).filter(Boolean));
 const resident=arcadeFelixResident(g),bestSkee=readBoardRows().find(r=>r.gameId==='skee-ball')?.score||0;
 if(resident?.phase!=='playing'||!resident.cabinet?.startsWith('skee-ball'))pretend.delete(g);
 const physicalState=o=>o.kind==='skee-ball'?{state:arcadeSkeeBallView(g,o.id)||residentSkee(g,resident,o,time),best:bestSkee}:o.kind==='pinball'?{active:resident?.phase==='playing'&&resident.cabinet===o.id||!!globalThis.document?.querySelector?.('dialog[data-arcade-window][open][data-game="'+o.id+'"]')}:null;
 const entries=[
  ...FELIX_ARCADE_CABINETS.map(o=>({depth:o.y+arcadeCabinetFootprint(o).hy,paint:()=>{
   drawArcadeCabinet(c,o,time);drawArcadeAttract(c,o,time);if(nearby.has(o.id))drawArcadeCabinetMarquee(c,o);
  }})),
  ...FELIX_ARCADE_FURNITURE.map(o=>({depth:o.y+o.hy,paint:()=>{drawArcadeFurniture(c,o,o.kind==='leaderboard'?readBoardRows():undefined,time,physicalState(o));if(o.kind==='cocktail')drawArcadeAttract(c,o,time);if(nearby.has(o.id)&&o.kind!=='pinball'&&o.kind!=='skee-ball')drawArcadeCabinetMarquee(c,o.kind==='air-hockey'?{...o,title:'Air Hockey',theme:'ice'}:o);}})),
  {depth:FELIX_ARCADE_HEARTH.y+2,paint:()=>drawArcadeHearth(c,t?.time||0,{lit:t?.hearthLit?.[FELIX_ARCADE_HEARTH.id]!==false,travel:!!flooFireTint(g,FELIX_ARCADE_HEARTH.id)})}
 ];
 for(const o of FELIX_ARCADE_REMAINS)entries.push({depth:o.y,paint:()=>drawArcadeFelixRemains(c,o)});
 const felix=arcadeFelixRenderActor(g,PLAYER_RENDER_SIZE);
 if(felix)entries.push({depth:resident.phase==='sleeping'?FELIX_ARCADE_FELIX_BED.y+FELIX_ARCADE_FELIX_BED.hy+.1:felix.y,paint:()=>{
  if(resident.phase==='sleeping'){drawArcadeFelixSleeper(c,felix,FELIX_ARCADE_FELIX_BED,time,renderer.animator,PLAYER_RENDER_SIZE);return;}
  if(g.liveEditView?.shadows!==false)paintActorAO(c,felix,PLAYER_RENDER_SIZE,{},'interior');
  renderer.animator.draw(c,{...felix,speechMouth:worldMouth(party,resident)},g.time,PLAYER_RENDER_SIZE);
 }});
 const seen=new Set();
 const actors=party.filter(p=>!p.room&&p.hp>0);
 for(const owner of actors){
  for(const pet of expeditionCompanionsFor(g,owner)){
   if(!pet||pet.hp<=0||pet.hidden||seen.has(pet))continue;
   seen.add(pet);
   const transition=tickFlooCompanion(g,owner,pet),drawActor=transition?.actor||pet;
   entries.push({depth:drawActor.y,paint:()=>{
    const size=creatureRenderSize(pet.kind);
    if(g.liveEditView?.shadows!==false)paintActorAO(c,drawActor,size,{},'interior');
    drawActorGameplayFx(c,g,drawActor,size,'back');renderer.animator.draw(c,drawActor,g.time,size);drawActorGameplayFx(c,g,drawActor,size,'front');
   }});
  }
 }
 for(const p of actors){const seat=activeArcadeSeat(g,p),actor=seat?arcadeSeatPose(p,PLAYER_RENDER_SIZE):arcadeSkeeBallActor(g,p);entries.push({depth:seat?seat.y+seat.hy+.1:p.y,paint:()=>{
  if(!seat){if(g.liveEditView?.shadows!==false)paintActorAO(c,p,PLAYER_RENDER_SIZE,{},'interior');c.save();c.fillStyle='rgba(15,16,27,.39)';c.beginPath();c.ellipse(p.x,p.y+2,9.5,3,0,0,Math.PI*2);c.fill();c.restore();}
  // Animator.draw applies native jump/ground lift itself. Pass the original
  // ground anchor and native pose to avoid a second vertical displacement.
  drawActorGameplayFx(c,g,actor,PLAYER_RENDER_SIZE,'back');
  drawDigitalFlooActor(c,g,actor,PLAYER_RENDER_SIZE,()=>renderer.animator.draw(c,actor,g.time,PLAYER_RENDER_SIZE));
  drawActorGameplayFx(c,g,actor,PLAYER_RENDER_SIZE,'front');
 }});}
 entries.sort((a,b)=>a.depth-b.depth);for(const e of entries)e.paint();
 const speech=arcadeFelixSpeech(g);if(speech&&party.some(p=>p.id===speech.playerId&&Math.hypot(p.x-speech.actor.x,p.y-speech.actor.y)<150))drawWorldSpeech(c,{text:speech.text,name:'Felix',anchorX:speech.actor.x,anchorY:speech.actor.y-39,bounds,maxWidth:180,maxLines:4,page:Math.floor(speech.elapsed/3.2)});
 preserveDiagnosticLighting(c,()=>drawArcadeAmbient(c,time,actors));renderer.drawCombatProjectiles(g,w,h);renderer.drawCombatEffects(g);
 c.restore();preserveDiagnosticLighting(c,()=>{drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();c.fillStyle='#202232ed';c.fillRect(12,11,139,26);c.fillStyle='#e9dfc2';c.font='bold 12px system-ui';c.textAlign='left';c.textBaseline='alphabetic';c.fillText(FELIX_ARCADE_NAME,20,28);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));});
}
