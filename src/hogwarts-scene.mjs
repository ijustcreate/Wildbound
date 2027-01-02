import {flyingLibraryActors} from './flying-library-books.mjs';
import {greenhouseWaterPresentation} from './hogwarts-greenhouse-water.mjs';
import {applyCinematicWorldBlur} from './cinematic-depth-blur.mjs';
import {paintActorAO} from './ambient-occlusion.mjs';
import {drawStarGlobeFloor,starGlobeSubjects} from './starglobe-art.mjs';
import {drawKnownHearthRunes} from './floo-travel.mjs';
import {ALLEY_SHOP_HEARTH as RUNE_SHOP} from './diagon-alley.mjs';
import {renderedEnemyActors} from './editor-render-visibility.mjs';
import {drawHogwartsCastleGround,drawHogwartsCastleMinimap,hogwartsCastleRoomDisplayName,hogwartsCastleSubjects} from './hogwarts-castle.mjs';
import {drawHogwartsTunnelGround,drawHogwartsTunnelMinimap,hogwartsTunnelSubjects} from './hogwarts-tunnel.mjs';
import {drawHogwartsTunnelWadeRipples,drawHogwartsTunnelForegroundFalls} from './hogwarts-tunnel-art.mjs';
import {drawWaterActor} from './actor-water-art.mjs';
import {HOGWARTS_ORIGIN,HOGWARTS_TUNNEL_ROOM,hogwartsLocalPoint,hogwartsMap} from './hogwarts-layout.mjs';
import {flooFireTint} from './floo-travel.mjs';
import {drawExpeditionCompanion} from './expedition-companion-art.mjs';
import {drawDiagonVisitingCreature} from './diagon-visiting-creature-art.mjs';
import {expeditionCompanionsFor} from './expedition-companions.mjs';
import {flooCompanionPose} from './floo-companions.mjs';
import {expeditionPlayers,expeditionRoom} from './expedition-player-layers.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {drawMinimapPlayer} from './minimap-player.mjs';
import {drawCastleMapTransitions} from './castle-minimap-transitions.mjs';
import {placePlayMap,registerPlayMap} from './play-map-layout.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';
import {drawTwilightMinimapFrame,recolorTwilightRoomMap,twilightMapColors} from './twilight-minimap-style.mjs';
import {PLAYER_RENDER_SIZE} from './render-settings.mjs';
import {drawCastlePrompts,drawRailwayRoomNotice} from './wild-castle-scene.mjs';
import {hogwartsCastActors,hogwartsCastSpeech} from './hogwarts-cast.mjs';
import {hogwartsCritterSubjects} from './hogwarts-critters.mjs';
import {hogwartsPropActive} from './hogwarts-interior-life.mjs';
import {drawHogwartsRoomLight} from './hogwarts-light.mjs';
import {drawWorldSpeech} from './pixel-chat.mjs';
import {cameraSettings} from './multiplayer-camera.mjs';
import {hogwartsPortraitSubjects} from './hogwarts-portraits.mjs';
import {observatoryViewer} from './observatory-ui.mjs';
import {astronomyTowerMounts} from './hogwarts-astronomy-tower-art.mjs';
import {MOVING_GALLERY,movingStairsMap,movingStairsPoses,movingStairsRegionAt} from './hogwarts-moving-stairs.mjs';
import {drawMovingGalleryGround,drawMovingGalleryMinimap,drawMovingGalleryMinimapStairs,
 movingGalleryEntranceSubject,movingGallerySubjects} from './hogwarts-moving-gallery-art.mjs';
import {DIVINATION_CLASSROOM,HOGWARTS_DIVINATION_ROOM} from './hogwarts-divination-room.mjs';
import {divinationTowerEntranceSubject,divinationTowerSubjects,drawDivinationTowerGround,drawDivinationTowerMinimap} from './hogwarts-divination-art.mjs';
import {geometryTeacherActor,geometrySeatedSubject} from './hogwarts-geometry-classroom.mjs';
import {geometryClassroomSubjects} from './hogwarts-geometry-art.mjs';
import {activeDivinationSeat,divinationCrystalActive,divinationSeatedSubject} from './hogwarts-divination-interactions.mjs';
import {hogwartsBalconyPose} from './hogwarts-balcony-travel.mjs';
import {hogwartsBalconyPetPose} from './hogwarts-balcony-companions.mjs';
import {museumPresentation} from './museum-exhibits.mjs';
import {drawMuseumExhibit,drawMuseumGalleryFloor} from './museum-gallery-art.mjs';
import {hovercarsFor} from './museum-hovercar.mjs';
import {drawMuseumHovercar} from './museum-hovercar-art.mjs';
import {hogwartsGreenhouseMap} from './hogwarts-greenhouses.mjs';
import {drawHogwartsGreenhouseGround,drawHogwartsGreenhouseMinimap,hogwartsGreenhouseSubjects} from './hogwarts-greenhouse-art.mjs';
import {drawHogwartsDuellingStatus,hogwartsDuellingActors} from './hogwarts-duelling-club.mjs';
import {drawHogwartsDirectionTrails,drawHogwartsRoomBanner} from './hogwarts-portrait-directions.mjs';
import {SCOOBY_PAW_LAYOUT as pawHub} from './scooby-paw-layout.mjs';
import {pawChamberView} from './scooby-tunnel-cases.mjs';
import {drawElementalFireballs} from './hazards.mjs';
import {libraryWorldActors,libraryShelfSubjects,libraryRoomName} from './hogwarts-library.mjs';
import {libraryFurnitureSubjects,librarySeatedSubject} from './hogwarts-library-life.mjs';
import {tunnelLibraryHearthSubject} from './tunnel-library-hearth.mjs';

const minimaps=new Map();
function mapImage(room,map,width,height,twilight){
 const key=`${room}:${width}:${twilight}`;
 if(minimaps.has(key))return minimaps.get(key);
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const ctx=canvas.getContext('2d'),scale=width/map.width;
 ctx.scale(scale,scale);
 if(hogwartsGreenhouseMap(room))drawHogwartsGreenhouseMinimap(ctx,map);
 else if(room===HOGWARTS_TUNNEL_ROOM)drawHogwartsTunnelMinimap(ctx);
 else if(room===HOGWARTS_DIVINATION_ROOM)drawDivinationTowerMinimap(ctx,map);
 else if(movingStairsMap(room))drawMovingGalleryMinimap(ctx,map);
 else drawHogwartsCastleMinimap(ctx,room);
 ctx.setTransform(1,0,0,1,0,0);
 if(twilight)recolorTwilightRoomMap(ctx,width,height);
 const ports=room===HOGWARTS_TUNNEL_ROOM?Object.values(map.entrances).map(p=>({...p,kind:'up'})):
  map.ports.map(p=>p.to===HOGWARTS_TUNNEL_ROOM?{...p,kind:'down'}:p);
 const hearths=(map.hearths||[]).map(hearth=>({...hearth,kind:'portal'}));
 drawCastleMapTransitions(ctx,[...ports,...hearths],x=>x*scale,y=>y*scale,{left:0,top:0,right:width,bottom:height},twilight);
 if(minimaps.size>=16)minimaps.delete(minimaps.keys().next().value);
 minimaps.set(key,canvas);
 return canvas;
}

export function drawHogwartsMap(renderer,g,w,h){
 if(renderer.splitChild)return;
 const room=g.trainTest.design.activeRoom,map=hogwartsMap(room),ctx=renderer.ctx,twilight=g.trainTest.activeTwilightReality===true;
 const mw=renderer.webPopupMap?Math.min(w*.8,(h-54)*map.width/map.height):Math.min(118,Math.round(w*.24)),mh=Math.ceil(mw*map.height/map.width);
 const party=g.players.filter(p=>!p.room),lead=party[0];
 const at=lead&&hogwartsLocalPoint(lead);
 const moving=movingStairsMap(room);
 const atPaw=room===HOGWARTS_TUNNEL_ROOM&&at&&Math.hypot(at.x-pawHub.platform.local.x,at.y-pawHub.platform.local.y)<185;
 const localName=atPaw?'Paw Chamber':libraryRoomName(room,at)||(room===HOGWARTS_DIVINATION_ROOM?DIVINATION_CLASSROOM:room!==HOGWARTS_TUNNEL_ROOM&&at?
  (moving?movingStairsRegionAt(room,at.x,at.y,g.trainTest.time):hogwartsCastleRoomDisplayName(room,at.x,at.y)):null);
 const {x,y}=placePlayMap(renderer,w,h,mw,mh,{above:16,below:localName?16:3});
 registerPlayMap(renderer,{x,y,w:mw,h:mw*map.height/map.width},
  {left:HOGWARTS_ORIGIN.x,top:HOGWARTS_ORIGIN.y,width:map.width,height:map.height},{room});
 ctx.save();
 ctx.fillStyle=twilight?twilightMapColors.panel:'#18191fee';ctx.fillRect(x-3,y-16,mw+6,mh+19+(localName?13:0));
 ctx.fillStyle=twilight?twilightMapColors.trim:'#9e846978';ctx.fillRect(x-2,y-16,mw+4,1);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(mapImage(room,map,mw,mh,twilight),x,y);
 if(room===HOGWARTS_TUNNEL_ROOM){
  const u=Math.round(x+pawHub.platform.local.x*mw/map.width),v=Math.round(y+pawHub.platform.local.y*mw/map.width);
  ctx.fillStyle='#13212e';ctx.fillRect(u-5,v-5,10,9);
  ctx.fillStyle=lead?.npcQuests?.scoobyTunnel?.attuned?'#77efd2':'#ffd17b';
  ctx.fillRect(u-2,v,5,3);
  for(const dx of [-4,-2,1,3])ctx.fillRect(u+dx,v-(Math.abs(dx+.5)>2?2:4),2,2);
 }
 if(room===MOVING_GALLERY)drawMovingGalleryMinimapStairs(ctx,movingStairsPoses(g.trainTest.time),x,y,mw/map.width,twilight);
 ctx.font='600 9px system-ui';ctx.textAlign='center';ctx.fillStyle=twilight?twilightMapColors.title:'#eddbb4';
 ctx.fillText(room===HOGWARTS_TUNNEL_ROOM?'The Tunnel':`Hogwarts · ${map.name}`,x+mw/2,y-5,mw+2);
 if(localName)ctx.fillText(localName,x+mw/2,y+mh+11,mw+2);
 for(let i=party.length-1;i>=0;i--){
  const p=party[i],pos=hogwartsLocalPoint(p);
  drawMinimapPlayer(ctx,x+pos.x*mw/map.width,y+pos.y*mw/map.width,p,1);
 }
 ctx.restore();
 if(twilight)drawTwilightMinimapFrame(ctx,x-3,y-16,mw+6,mh+19+(localName?13:0),g.trainTest.time);
}

export function drawHogwartsScene(renderer,g,w,h,bounds,party,promptFor,followingHeroes=[]){
 const ctx=renderer.ctx,room=g.trainTest.design.activeRoom,tunnel=room===HOGWARTS_TUNNEL_ROOM;
 const map=hogwartsMap(room),divination=room===HOGWARTS_DIVINATION_ROOM,settings=cameraSettings();
 const moving=movingStairsMap(room),stairs=room===MOVING_GALLERY?movingStairsPoses(g.trainTest.time):[];
 const {x,y}=HOGWARTS_ORIGIN;
 const view={left:bounds.left-x,top:bounds.top-y,right:bounds.right-x,bottom:bounds.bottom-y};
 ctx.save();ctx.translate(x,y);
 const greenhouse=hogwartsGreenhouseMap(room);
 if(greenhouse)drawHogwartsGreenhouseGround(ctx,greenhouse,g.time);
 else if(tunnel)drawHogwartsTunnelGround(ctx,g.time,view,pawChamberView(g,party));
 else if(divination)drawDivinationTowerGround(ctx,map,g.time,view,settings);
 else if(moving)drawMovingGalleryGround(ctx,moving,stairs,g.time);
 else{
  drawHogwartsCastleGround(ctx,room,view,g.liveEditView?.shadows!==false);
  if(room==='hogwarts-b2'&&view.left<1184&&view.right>936&&view.top<2040&&view.bottom>1841)drawMuseumGalleryFloor(ctx);
  drawHogwartsRoomLight(ctx,g,room,view,settings);
  drawStarGlobeFloor(ctx,g,room,view,party,renderer.cameraOwnerIds);
 }
 drawHogwartsDirectionTrails(ctx,g,party,room,view,renderer.cameraOwnerIds);
 ctx.restore();
 renderer.drawWorldLoot(g,w,h);
 renderer.drawCombatGround(g,w,h);
 const actors=[...party,...followingHeroes,...renderedEnemyActors(g),...(g.villageFollowers||[]),...(g.ghosts||[]),...hogwartsCastActors(g),...hogwartsDuellingActors(g),...libraryWorldActors(g),...flyingLibraryActors(g)];
 const geometryTeacher=geometryTeacherActor(g);if(geometryTeacher)actors.push(geometryTeacher);
 const museum=museumPresentation(g);
 if(museum)actors.push(museum.attendant);
 const visible=actor=>!actor.room&&(!actor.controlledBy||actor.isPlayer)&&actor.x>=bounds.left-96&&actor.x<=bounds.right+96&&
  actor.y>=bounds.top-94&&actor.y<=bounds.bottom+96;
 const pets=[];
 for(const owner of expeditionPlayers(g))if(!owner.room)for(const pet of expeditionCompanionsFor(g,owner)){
  if(pet.controlledBy)continue;
  const exit=flooCompanionPose(g,pet);
  const flight=exit||hogwartsBalconyPetPose(g,pet),actor=flight?.actor||pet;
  if(exit?.phase==='waiting'||(flight?.room??expeditionRoom(g,owner))!==room||!visible(actor))continue;
  pets.push({depth:actor.y-y,pet:actor,owner,emerging:Boolean(flight&&flight.phase!=='approach')});
 }
 const props=greenhouse?hogwartsGreenhouseSubjects(greenhouse,g.time,g):tunnel?hogwartsTunnelSubjects(g.time,view):divination?divinationTowerSubjects(map,g.time,view,
  {...settings,crystalActive:id=>divinationCrystalActive(g,id)}):moving?movingGallerySubjects(moving,stairs,view):[
  ...hogwartsCastleSubjects(room,g.time,id=>flooFireTint(g,id),view,id=>hogwartsPropActive(g,id),g.trainTest.design,g.liveEditView?.shadows!==false),
  ...hogwartsCritterSubjects(g,view,renderer.animator),
 ];
 props.push(...geometryClassroomSubjects(g,view));
 props.push(...starGlobeSubjects(g,room,view,party,renderer.cameraOwnerIds));
 props.push(...libraryShelfSubjects(room,view,g.trainTest.design),...libraryFurnitureSubjects(g,room,view));
 if(tunnel)props.push(...tunnelLibraryHearthSubject(g,view));
 const galleryEntrance=map.ports?.find(port=>port.id==='moving-gallery');
 if(galleryEntrance)props.push(movingGalleryEntranceSubject(galleryEntrance,g.time));
 const divinationEntrance=map.ports?.find(port=>port.id==='divination-up');
 if(divinationEntrance)props.push(divinationTowerEntranceSubject(divinationEntrance,g.time));
 if(!tunnel)props.push(...hogwartsPortraitSubjects(g,room,view,renderer.animator));
 if(room==='hogwarts-floor-3')props.push(...astronomyTowerMounts(view));
 if(museum)for(const exhibit of museum.exhibits){
  if(visible(exhibit))props.push({depth:exhibit.y-y,paint:c=>drawMuseumExhibit(c,exhibit)});
 }
 const subjects=[...props,...pets,...hovercarsFor(g).filter(visible).map(hovercar=>({hovercar,depth:hovercar.y-y})),...actors.filter(actor=>visible(actor)&&!actor.vehicleId).map(actor=>{
  const geometrySeat=geometrySeatedSubject(g,actor);if(geometrySeat)return geometrySeat;
  const seat=divination&&activeDivinationSeat(g,actor);
  if(seat)return divinationSeatedSubject(actor,seat);
  const librarySeat=librarySeatedSubject(g,actor);if(librarySeat)return librarySeat;
  const pose=hogwartsBalconyPose(g,actor);
  return {actor:pose,depth:pose.y-y,overOpening:pose!==actor};
 })].sort((a,b)=>a.depth-b.depth);
 for(const subject of subjects){
  if(subject.hovercar){drawMuseumHovercar(ctx,g,subject.hovercar);continue;}
  if(subject.pet){
   drawExpeditionCompanion(ctx,{...subject,actor:subject.pet},g.time,PLAYER_RENDER_SIZE);
   continue;
  }
  const actual=subject.actor;
  if(!actual){ctx.save();ctx.translate(x,y);subject.paint(ctx);ctx.restore();continue;}
  if(actual.visitorCreature){drawDiagonVisitingCreature(ctx,actual,g.time);continue;}
  const lift=(actual.jumpHeight||0)+(actual.groundHeight||0)+(actual.owlHeight||0);
  if(actual.hp>0&&!subject.seated&&!subject.overOpening){if(g.liveEditView?.shadows!==false&&!tunnel)paintActorAO(ctx,actual,actual.size||PLAYER_RENDER_SIZE,{},'stone');ctx.fillStyle='#16152275';ctx.fillRect(Math.round(actual.x-10),Math.round(actual.y-2),20,4);}
  let actor=lift?{...actual,y:actual.y-lift}:actual;
  if(greenhouse)actor=greenhouseWaterPresentation(g,actor);
  const size=actor.size||PLAYER_RENDER_SIZE;
  drawActorGameplayFx(ctx,g,actor,size,'back');
  if(tunnel){
    if(drawWaterActor(ctx,g,actor,size,pose=>renderer.animator.draw(ctx,pose,g.time,size)))
      drawHogwartsTunnelWadeRipples(ctx,actor,g.time);
  }else renderer.animator.draw(ctx,actor,g.time,size);
  if(actor.magic>0){
   const sparkX=Math.round(actor.x+actor.faceX*(15+actor.magic*9)),sparkY=Math.round(actor.y-27-actor.magic*10);
   ctx.fillStyle='#9ed8db';ctx.fillRect(sparkX-3,sparkY,7,1);ctx.fillRect(sparkX,sparkY-3,1,7);
   ctx.fillStyle='#ecf5de';ctx.fillRect(sparkX,sparkY,1,1);
  }
  drawActorGameplayFx(ctx,g,actor,size,'front');
 }
 if(tunnel){ctx.save();ctx.translate(x,y);drawHogwartsTunnelForegroundFalls(ctx,g.time,view);ctx.restore();}
 renderer.drawCombatProjectiles(g,w,h);
 if(room==='hogwarts-b1')drawElementalFireballs(ctx,g);
 renderer.drawCombatEffects(g);
 drawKnownHearthRunes(ctx,g,RUNE_SHOP,renderer.cameraOwnerIds);
 drawHogwartsDuellingStatus(ctx,g);
 ctx.restore();
 drawTwilightWorld(renderer,g,w,h);
 applyCinematicWorldBlur(renderer,g,w,h,party);
 const observer=observatoryViewer(g);
 const viewing=observer&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(observer.id));
 const speech=!viewing&&hogwartsCastSpeech(g);
 if(speech&&visible(speech)){
  const {camera}=renderer;
  const anchorX=w/2+(speech.x-camera.x)*camera.zoom,anchorY=h/2+(speech.y-camera.y-31)*camera.zoom;
  if(anchorX>=0&&anchorX<w&&anchorY>=0&&anchorY<h)drawWorldSpeech(ctx,{...speech,anchorX,anchorY,width:w,height:h,
   maxWidth:210,maxLines:divination?4:3,topInset:47,bottomInset:42});
 }
 drawCastlePrompts(ctx,renderer,w,h,party.filter(player=>player!==observer).map(player=>{
  const seat=divination&&activeDivinationSeat(g,player);
  return {player:geometrySeatedSubject(g,player)?.actor||(seat?divinationSeatedSubject(player,seat).actor:librarySeatedSubject(g,player)?.actor||player),prompt:promptFor(g,player)};
 }));
 if(!viewing)drawRailwayRoomNotice(ctx,renderer,g.trainTest,w,h);
 if(!viewing){
  const hero=party.find(p=>!p.room&&(!renderer.cameraOwnerIds?.length||renderer.cameraOwnerIds.includes(p.id)));
  if(hero){
   const position=hogwartsLocalPoint(hero);
   const reading=greenhouse?.name||(divination?DIVINATION_CLASSROOM:tunnel?(Math.hypot(hero.x-pawHub.platform.world.x,hero.y-pawHub.platform.world.y)<185?'Paw Chamber':libraryRoomName(room,position)||'Secret Passage'):moving?
    movingStairsRegionAt(room,position.x,position.y,g.trainTest.time):hogwartsCastleRoomDisplayName(room,position.x,position.y));
   drawHogwartsRoomBanner(ctx,g,hero,reading||map.name,w);
  }
 }
 drawPortalFlash(ctx,g,w,h,renderer.cameraOwnerIds);
}
