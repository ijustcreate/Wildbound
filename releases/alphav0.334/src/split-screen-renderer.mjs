import {arcadeSplitActive} from './felix-arcade-session-view.mjs';
import {ASHEN_ROOM,ashenDuelState} from './ashen-duel.mjs';
import {drawAshenDuelHud} from './ashen-duel-art.mjs';
import {drawSpeedometer,mapleActive,withMapleView} from './car-time.mjs';
import {cameraParty} from './camera-party.mjs';
import {celShadingEnabled} from './cel-shading.mjs';
import {multiplayerViewMode,effectiveMultiplayerViewMode} from './multiplayer-view-setting.mjs';
import {MultiplayerCamera,cameraSettings,cameraFit} from './multiplayer-camera.mjs';
import {drivingCameraTarget} from './driving-camera.mjs';
import {trainCameraTarget} from './train-camera.mjs';
import {railwayServiceCars} from './railway-dual-service.mjs';
import {trainCars} from './train-track.mjs';
import {SplitScreenMotion,drawSplitSeams,smooth,pointInCell,splitViewZoomFactor} from './split-screen-motion.mjs';
import {DecorationCache,ActorPoseCache} from './render-lod.mjs';
import {GrassFieldRenderer} from './grass-field.mjs';
import {drawNightStatus} from './night-cycle.mjs';
import {snapPortalCamera,portalCutOpacity} from './portal-transition.mjs';
import {drawTrainTestMap} from './train-world-art.mjs';
import {recordPlayHud} from './play-hud-bounds.mjs';
import {configureMapHud,drawVisiblePlayMap} from './play-map-layout.mjs';
import {drawTrainToast} from './train-toast.mjs';
import {visibleTrainArrivalNotice,visibleTrainNotice} from './train-arrival-notice.mjs';
import {presentTrainActor} from './train-render-motion.mjs';
import {twilightRippleActive} from './twilight-reality-art.mjs';
import {expeditionLayersActive,expeditionRoom,expeditionReality,expeditionSceneFor,withExpeditionLayer,withExpeditionTravellers} from './expedition-player-layers.mjs';
import {drawWhaleRoom} from './whale-art.mjs';
import {WHALE_ROOM} from './whale.mjs';
import {aquariumPoint} from './northern-rail-layout.mjs';
import {isSharedWorldRoom} from './room-windows.mjs';
const blend=(a,b,t)=>a+(b-a)*t;
function globalToCell(camera,cell,w,h){return {x:camera.x+(cell.x+cell.w/2-w/2)/camera.zoom,y:camera.y+(cell.y+cell.h/2-h/2)/camera.zoom,zoom:camera.zoom};}
function path(c,poly,dx=0,dy=0){c.beginPath();poly.forEach((p,i)=>i?c.lineTo(p.x-dx,p.y-dy):c.moveTo(p.x-dx,p.y-dy));c.closePath();}

function drawSharedLayer(root,game,dt,player,partitioned){
 if(!partitioned)return false;
 withPlayerScene(game,player,()=>{
  root.draw(game,dt,{sealCapture:true});
  if(!game.trainTest.wildLandsOverview)drawSpeedometer(root.ctx,game,root.viewport.w,root.viewport.h,root.cameraOwnerIds);
 });
 root.drawRoomWindows(root.ctx,game,root.viewport.w,root.viewport.h);
 return true;
}
const withPlayerScene=(game,player,paint)=>withExpeditionLayer(game,expeditionRoom(game,player),()=>withMapleView(game,player,paint),expeditionReality(game,player));

export function drawMultiplayerFrame(root,game,dt,Renderer){
 const trainMotion=root.trainMotionFrame?.train===game.trainTest?root.trainMotionFrame:null;
 const cameraPlayers=cameraParty(game.players);
 const whaleScene=p=>p.room===WHALE_ROOM?'whale:'+(p.whaleCabin?'cabin':'belly'):null;
 const whalePlayers=cameraPlayers.filter(whaleScene);
 const whaleScenesOnly=whalePlayers.length&&cameraPlayers.every(p=>whaleScene(p)||p.room&&!isSharedWorldRoom(game,p));
 // A cold lobby Floo visit (or a restored whale checkpoint) can enter a
 // self-contained whale scene before any outdoor terrain is rendered. Don't
 // wait for outdoor terrain: that view isn't being drawn, and its startup
 // gate would indefinitely pause the room simulation and arrival fade.
 if(whaleScenesOnly&&game.phase==='play'&&game.trainTest?.preparing)game.trainTest.preparing=false;
 const whaleOnly=whaleScenesOnly&&whalePlayers.every(p=>whaleScene(p)===whaleScene(whalePlayers[0]));
 if(whaleOnly&&whalePlayers.length&&game.phase==='play'){
  configureMapHud(root,game);
  root.splitViews=null;root.cameraOverride=null;root.cameraOwnerIds=whalePlayers.map(p=>p.id);root.clearSplitRenderers();root.splitMotion?.clearPanePositions();
  const {w,h}=root.resize();drawWhaleRoom(root.ctx,game,whalePlayers[0],root.animator,{width:w,height:h,fullScreen:true});return true;
 }
 const whaleMixed=whalePlayers.length>0;
 const aquariumView=p=>!!(p.northernAquarium||p.northernTunnel||p.trainRide&&p.trainVisualLift<2&&aquariumPoint(p));
 const aquariumMixed=cameraPlayers.some(aquariumView)&&cameraPlayers.some(p=>!aquariumView(p));
 const players=cameraPlayers.filter(p=>!p.room||whaleScene(p)||whaleMixed&&isSharedWorldRoom(game,p)).map(p=>p.room?{...p,x:p.roomX,y:p.roomY}:presentTrainActor(trainMotion,p));
 const maple=mapleActive(game);
 const partitioned=expeditionLayersActive(game)||maple&&players.some(p=>!!p.mapleWest!==!!players[0].mapleWest);
 const roomFor=p=>whaleScene(p)||(whaleMixed&&p.room?'room:'+p.room:expeditionSceneFor(game,p)+(maple&&p.mapleWest?':west':'')+(aquariumView(p)?':aquarium':''));
 const maps=new Map(game.players.map(p=>[p.id,roomFor(p)]));
 const differentMaps=(partitioned||whaleMixed||aquariumMixed)&&new Set(players.map(p=>maps.get(p.id))).size>1;
 // Coordinates on different maps have no bearing on the pane divider.
 const saved=cameraSettings(),mode=arcadeSplitActive(game)?'vertical':effectiveMultiplayerViewMode(multiplayerViewMode(),game.players.length),fixedParty=(mode==='vertical'||mode==='horizontal')&&players.length===2;
 const together=mode==='together'&&!differentMaps;
 if(mode==='together'&&differentMaps&&!game.sharedViewReunionNotice){game.sharedViewReunionNotice=true;game.message?.('Reunite your party to restore Shared screen only. Existing separate areas stay visible until then.');}
 else if(!differentMaps&&game.sharedViewReunionNotice)delete game.sharedViewReunionNotice;
 const s={...saved,enabled:fixedParty||together||saved.enabled||differentMaps,gameplayScale:true,fixedParty,
  twoLayout:fixedParty?mode:saved.twoLayout,dynamicSplit:!fixedParty&&saved.dynamicSplit&&!differentMaps,disconnectedMaps:differentMaps&&!fixedParty,reducedMotion:saved.reducedMotion||!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches};
 const dimensions=root.resize();game.multiplayerViewBounds={w:dimensions.w,h:dimensions.h};
 root.frameSerial=(root.frameSerial||0)+1;
 root.multiplayerPolicy ||= new MultiplayerCamera();root.splitMotion ||= new SplitScreenMotion();
 root.splitMotion.tick(cameraPlayers,dt,s.reducedMotion);
 const epoch=game.portalTransition?.serial||0;
 const changedMaps=cameraPlayers.filter(p=>root.expeditionCameraRooms?.has(p.id)&&root.expeditionCameraRooms.get(p.id)!==maps.get(p.id));
 for(const p of changedMaps)root.splitMotion.cuts.add(p.id);
 if(root.motionEpoch!==undefined&&epoch!==root.motionEpoch){for(const p of cameraPlayers)if(game.portalTransition?.ids==null||game.portalTransition.ids.includes(p.id))root.splitMotion.cuts.add(p.id);}
 if(root.splitMotion.cuts.size)root.splitMotion.holdUntil=root.splitMotion.time+.2;
 root.motionEpoch=epoch;root.expeditionCameraRooms=maps;
 const rooms=cameraPlayers.map(p=>`${p.id}:${p.room||'world'}`).join('|'),roomChanged=changedMaps.length>0||root.cameraRooms!==undefined&&root.cameraRooms!==rooms;root.cameraRooms=rooms;
 if(!differentMaps&&(!s.enabled||players.length<2||game.trainTest?.wildLandsOverview)||game.phase!=='play'||game.openingBoard||game.worldTravel||game.realm){
  if(root.splitViews?.length&&game.phase==='play'){root.fadingSeams={lines:root.splitSeams||[],alpha:root.seamAlpha||0,at:root.splitMotion.time};const previous=root.splitViews.find(v=>v.players.some(p=>players.some(q=>q.id===p.id)));if(roomChanged&&previous&&players.length===1){root.camera={x:players[0].x,y:players[0].y,zoom:previous.camera.zoom};root.portalActors=null;}}
  configureMapHud(root,game);
  root.splitViews=null;root.cameraOverride=null;root.cameraOwnerIds=players.map(p=>p.id);root.multiplayerPolicy=new MultiplayerCamera();root.clearSplitRenderers();root.splitMotion.clearPanePositions();root.splitBirth=null;root.topologyFrame=null;
  return drawSharedLayer(root,game,dt,players[0],partitioned&&players.length>0);
 }
 const {w,h}=root.resize(),area=root.uiPlayArea;
 s.sharedWidth=w*Math.max(.15,area.width);
 const sharedFit=cameraFit(players,s.sharedWidth,h,s);
 const roadShared=!differentMaps&&players.some(p=>p.vehicleId)?
  drivingCameraTarget(game,players,sharedFit,s.sharedWidth,h,{minZoom:s.minZoom}):null;
 const railGroups=game.trainTest&&players.some(p=>p.trainRide)?
  (trainMotion?.groups||railwayServiceCars(game.trainTest)||{A:trainCars(game.trainTest)}):null;
 const railShared=!differentMaps&&railGroups?trainCameraTarget(game.trainTest,players,sharedFit,s.sharedWidth,h,railGroups,{minZoom:s.minZoom}):null;
 const shared={...(railShared||roadShared||sharedFit)};
 const sharedOffsetX=-(area.x-.5)*w;
 shared.x+=sharedOffsetX/shared.zoom;
 if(railShared)shared.railFrame={...railShared.railFrame,offsetX:sharedOffsetX};
 const raw=together?[]:root.multiplayerPolicy.update(players,w,h,dt,s,partitioned||whaleMixed||aquariumMixed?roomFor:()=>null);
 if(together){root.multiplayerPolicy=new MultiplayerCamera();if(!game.players.some(p=>p.room)){
  // Follow the whole party immediately, so camera lag cannot leave a member behind.
  shared.zoom=Math.min(sharedFit.zoom,shared.zoom,sharedFit.needed);
  if(railShared){
   const offsetY=-(area.y-.5)*h;shared.x=railShared.x+sharedOffsetX/shared.zoom;shared.y=railShared.y+offsetY/shared.zoom;
   shared.railFrame={...shared.railFrame,offsetY};
  }else{shared.x=sharedFit.x-(area.x-.5)*w/shared.zoom;shared.y=sharedFit.y-(area.y-.5)*h/shared.zoom;}
  // The Ashen encounter camera frames everyone within its authored arena.
  // Do not overwrite its easing every frame in Shared screen only mode.
  const ashenFit=game.trainTest?.design?.activeRoom===ASHEN_ROOM&&((ashenDuelState(game)?.mode||'idle')!=='idle'||root.ashenCameraRelease>0);
  if(!ashenFit)root.camera={...shared};
 }}
 root.cameraFollowSpeed=s.followSpeed;root.cameraZoomFloor=s.minZoom;root.cameraOwnerIds=players.map(p=>p.id);
 if(raw.length<2){configureMapHud(root,game);const wasSplit=!!root.splitViews;if(wasSplit)root.fadingSeams={lines:root.splitSeams||[],alpha:root.seamAlpha||0,at:root.splitMotion.time};root.splitViews=null;root.cameraOverride=shared;if(wasSplit)root.camera={...root.cameraOverride};root.clearSplitRenderers();root.splitMotion.clearPanePositions();root.splitBirth=null;root.topologyFrame=null;root.multiplayerPolicy.availableBounds=null;return drawSharedLayer(root,game,dt,players[0],partitioned);}
 const {cells,seams}=root.splitMotion.layout(raw,w,h,dt,s);
 const paneKey=cell=>'pane:'+cell.players.map(p=>p.id).sort().join(',')+':'+maps.get(cell.players[0].id);
 configureMapHud(root,game,differentMaps?cells.map(cell=>({key:paneKey(cell),ids:cell.players.map(p=>p.id)})):null);root.multiplayerPolicy.availableBounds=s.dynamicSplit?new Map(cells.map(c=>[c.key,{w:c.safe,h:c.safe}])):null;
 const oldKeys=root.splitViews?.map(v=>v.key).join('|'),newKeys=cells.map(v=>v.key).join('|');if(oldKeys&&oldKeys!==newKeys&&!roomChanged&&!root.splitMotion.cuts.size){const canvas=document.createElement('canvas');canvas.width=root.canvas.width;canvas.height=root.canvas.height;canvas.getContext('2d').drawImage(root.canvas,0,0);root.topologyFrame={canvas,at:root.splitMotion.time};}else if(roomChanged||root.splitMotion.cuts.size)root.topologyFrame=null;
 const starting=!root.splitViews?.length;if(starting){root.splitBirth=root.splitMotion.time;root.splitFrom=!differentMaps&&root.sharedFrame?.game===game?{...root.sharedFrame.camera}:null;}
 if(differentMaps)root.splitFrom=null;
 const splitAge=root.splitMotion.time-root.splitBirth,immediate=s.reducedMotion||differentMaps||arcadeSplitActive(game),reveal=immediate?1:smooth(splitAge/s.splitDuration),zoomReveal=immediate?1:smooth(splitAge/Math.max(s.splitDuration*1.24,s.splitDuration+.14)),merge=smooth(root.multiplayerPolicy.mergeProgress||0);
 const cacheWorld=game.seed+':'+game.generatedEnvironment;if(root.cacheWorld!==cacheWorld){root.decorationCache=new DecorationCache();root.actorPoseCache=new ActorPoseCache();root.cacheWorld=cacheWorld;}root.decorationCache ||= new DecorationCache();root.actorPoseCache ||= new ActorPoseCache();root.grassField ||= new GrassFieldRenderer();root.railwayGrass ||= new GrassFieldRenderer();
 // Root observes discontinuities once; individual panes own their cuts and fades.
 snapPortalCamera(root,game,cells[0].camera);root.cameraOverride=null;root.splitRenderers ||= new Map();const keep=new Set(cells.map(v=>v.key)),ctx=root.ctx,direct=!celShadingEnabled()&&!twilightRippleActive(game),rootDensity=root.canvas.width/w;
 // Capture a traveling pane from the previous composed frame before clearing it.
 for(const cell of cells){const child=root.splitRenderers.get(cell.key);if(child?.cell&&cell.players.some(p=>root.splitMotion.cuts.has(p.id))){const old=child.cell,canvas=document.createElement('canvas');canvas.width=Math.ceil(old.w*rootDensity);canvas.height=Math.ceil(old.h*rootDensity);canvas.getContext('2d').drawImage(root.canvas,old.x*rootDensity,old.y*rootDensity,old.w*rootDensity,old.h*rootDensity,0,0,canvas.width,canvas.height);child.cutFrame={canvas,w:old.w,h:old.h,at:root.splitMotion.time};}}
 ctx.fillStyle='#10271f';ctx.fillRect(0,0,w,h);
 const drawOptions = root.dynamicShadows && !game.trainTest ? {sharedWorldShadows:{}} : undefined;
 const trainRenderFrame=game.trainTest?{staff:new Map()}:null;
 const nothingScreen=game.trainTest?.design.wildLands?{canvas:root.canvas,w,h}:null;
 for(const cell of cells){
  let child=root.splitRenderers.get(cell.key),created=false;
  if(!child){const canvas=document.createElement('canvas');canvas.getContext('2d',{alpha:false});child=new Renderer(canvas,root.assets);child.splitChild=true;child.skipRoomWindows=true;child.portalEpoch=game.portalTransition?.serial||0;child.portalActors=new Map(game.players.map(p=>[p.id,{x:p.x,y:p.y,room:p.room||null}]));root.splitRenderers.set(cell.key,child);created=true;}
  let target={...cell.camera};
  if(cell.players.some(p=>p.vehicleId)){
   const width=s.dynamicSplit?cell.safe:cell.w,height=s.dynamicSplit?cell.safe:cell.h;
   const base=cameraFit(cell.players,width,height,s);
   const road=drivingCameraTarget(game,cell.players,base,width,height,{minZoom:s.minZoom});
   if(road){const zoom=road.zoom*splitViewZoomFactor(cells);target={...road,zoom,x:road.x+(cell.x+cell.w/2-cell.centroid.x)/zoom,y:road.y+(cell.y+cell.h/2-cell.centroid.y)/zoom};}
  }
  if(railGroups&&cell.players.some(p=>p.trainRide)){
   const width=s.dynamicSplit?cell.safe:cell.w,height=s.dynamicSplit?cell.safe:cell.h;
   const base=cameraFit(cell.players,width,height,s);
   const rail=trainCameraTarget(game.trainTest,cell.players,base,width,height,railGroups,{minZoom:s.minZoom});
   if(rail){
    const zoom=rail.zoom*splitViewZoomFactor(cells),offsetX=cell.x+cell.w/2-cell.centroid.x,offsetY=cell.y+cell.h/2-cell.centroid.y;
    target={...rail,zoom,x:rail.x+offsetX/zoom,y:rail.y+offsetY/zoom,railFrame:{...rail.railFrame,offsetX,offsetY}};
   }
  }
  if(root.splitFrom&&(reveal<1||zoomReveal<1)){const from=globalToCell(root.splitFrom,cell,w,h);target.x=blend(from.x,target.x,reveal);target.y=blend(from.y,target.y,reveal);target.zoom=blend(from.zoom,target.zoom,zoomReveal);}
  if(merge>0){const joined=globalToCell(shared,cell,w,h);for(const k of ['x','y','zoom'])target[k]=blend(target[k],joined[k],merge);}
  const cut=cell.players.some(p=>root.splitMotion.cuts.has(p.id)),ownerIds=cell.players.map(p=>p.id);

  if(created||cut||merge>=1){child.camera={...target};}else if(child.cell){child.camera.x+=(cell.x+cell.w/2-child.cell.x-child.cell.w/2)/child.camera.zoom;child.camera.y+=(cell.y+cell.h/2-child.cell.y-child.cell.h/2)/child.camera.zoom;}
  child.trainRenderFrame=trainRenderFrame;
  child.trainMotionFrame=trainMotion;
  child.nothingScreen=nothingScreen;
  child.ashenSharedHud=!differentMaps&&game.trainTest?.design?.activeRoom===ASHEN_ROOM&&ashenDuelState(game)?.mode!=='idle';child.frameSerial=root.frameSerial;child.cell={x:cell.x,y:cell.y,w:cell.w,h:cell.h,poly:cell.poly};child.sharedGrass=true;child.dynamicCell=s.dynamicSplit;child.cameraOwnerIds=ownerIds;child.grassField=root.grassField;child.railwayGrass=root.railwayGrass;child.setDynamicShadows(root.dynamicShadows);child.decorationCache=root.decorationCache;child.actorPoseCache=root.actorPoseCache;child.groundChunks=root.groundChunks;child.cacheWorld=root.cacheWorld;child.cameraViewId=cell.key;child.showLootDetails=root.showLootDetails;child.cameraOverride=target;child.cameraFollowSpeed=merge>0||reveal<1?9:(target.roadCamera||target.railCamera)?Math.max(8,s.followSpeed):s.followSpeed;child.cameraZoomFloor=s.minZoom;
  const radius=(cell.safe||Math.min(cell.w,cell.h))/.99;child.hudAnchor=s.dynamicSplit?{x:cell.centroid.x-cell.x+radius*.16,y:cell.centroid.y-cell.y+radius*.2}:null;
  // Direct clipped rendering avoids a GPU synchronization/copy for every pane.
  // Cel shading and Twilight refraction sample an isolated pane.
  const density=direct?rootDensity:root.pixelScale<2?1:child.renderDensity===1?(target.zoom>1.05?2:1):(target.zoom<.8?1:2);child.renderDensity=density;
  if(!direct){const cw=Math.ceil(w*density/64)*64,ch=Math.ceil(h*density/64)*64;if(child.canvas.width!==cw||child.canvas.height!==ch){child.canvas.width=cw;child.canvas.height=ch;}}
  child.ctx=direct?ctx:child.canvas.getContext('2d');child.resize=()=>{child.ctx.setTransform(density,0,0,density,direct?cell.x*density:0,direct?cell.y*density:0);child.ctx.imageSmoothingEnabled=false;child.viewport={w:cell.w,h:cell.h};return child.viewport;};
  child.ctx.save();
  if(direct){path(ctx,cell.poly);ctx.clip();}else{child.ctx.setTransform(density,0,0,density,0,0);path(child.ctx,cell.poly,cell.x,cell.y);child.ctx.clip();}
  const paint=()=>{
   const whalePlayer=game.players.find(p=>p.id===cell.players[0].id&&p.room===WHALE_ROOM);
   if(whalePlayer){child.resize();drawWhaleRoom(child.ctx,game,whalePlayer,child.animator,{width:cell.w,height:cell.h,fullScreen:true});}
   else if(whaleMixed&&cell.players[0].room){child.resize();root.drawRoomWindows(child.ctx,game,cell.w,cell.h,{roomId:cell.players[0].room});}
   else child.draw(game,dt,drawOptions);
   child.drawCosts={...game.trainTest?.drawCosts};
   const stream=game.trainTest?.terrainStream,plan=stream?.views?.get('split:'+cell.key);
   child.terrainReady=!stream||stream.failed||!plan||[...plan.wanted].filter(k=>k.startsWith('forest:')||k.startsWith('floor:')).every(k=>stream.ready.has(k));
   if(differentMaps&&!whalePlayer&&!(whaleMixed&&cell.players[0].room)){
    child.resize();
    // Each independently located party starts minimized. Opening its map uses a centered popup in that pane only.
    const pane={key:paneKey(cell),x:cell.x,y:cell.y,label:cell.players.map(p=>p.name||'Player '+p.id).join(' + ')};
    const mapRenderer=Object.assign(Object.create(child),{ctx:child.ctx,splitChild:false,webPopupMap:true,hudAnchor:null,playHudMap:null,playHudBounds:[],minimapTravelTargets:[],mapHudRoot:root,mapHudPane:pane,trainMotionFrame:trainMotion});
    const owners=game.players.filter(p=>ownerIds.includes(p.id));
    withExpeditionTravellers(game,owners,()=>{
      if(whaleMixed&&!game.trainTest)drawVisiblePlayMap(mapRenderer,game,cell.w,cell.h,(r,mw,mh)=>r.minimap(r.ctx,game,mw,mh));
      else drawTrainTestMap(mapRenderer,game,cell.w,cell.h);
    });
    for(const {x,y,width,height,kind} of mapRenderer.playHudBounds||[])recordPlayHud(child,x,y,width,height,kind);
    for(const map of mapRenderer.minimapTravelTargets||[]){
     (root.minimapTravelTargets??=[]).push({...map,x:map.x+cell.x,y:map.y+cell.y,clip:cell.poly});
    }
   }
  };
  try {
   if(partitioned)withPlayerScene(game,cell.players[0],paint);
   else paint();
  }finally{child.ctx.restore();}
  for(const {x,y,width,height,kind} of child.playHudBounds||[])recordPlayHud(root,x+cell.x,y+cell.y,width,height,kind);
  ctx.save();path(ctx,cell.poly);ctx.clip();if(!direct)ctx.drawImage(child.canvas,0,0,cell.w*density,cell.h*density,cell.x,cell.y,cell.w,cell.h);
  if(child.cutFrame){const opacity=portalCutOpacity(child.cutFrame,root.splitMotion.time,child.terrainReady,s.reducedMotion);if(opacity>.001){ctx.globalAlpha=opacity;const scale=Math.max(cell.w/child.cutFrame.w,cell.h/child.cutFrame.h),cw=child.cutFrame.w*scale,ch=child.cutFrame.h*scale;ctx.drawImage(child.cutFrame.canvas,cell.x+(cell.w-cw)/2,cell.y+(cell.h-ch)/2,cw,ch);ctx.globalAlpha=1;if(child.cutFrame.readyAt===undefined){ctx.fillStyle='#10272455';ctx.fillRect(cell.x,cell.y,cell.w,cell.h);ctx.fillStyle='#d2e4db';ctx.font='7px monospace';ctx.textAlign='center';ctx.fillText('Traveling...',cell.centroid.x,cell.centroid.y+24);ctx.textAlign='start';}}else{child.cutFrame.canvas.width=child.cutFrame.canvas.height=1;child.cutFrame=null;}}
  ctx.font='bold 7px monospace';const label=cell.players.map(p=>p.name||'Player '+p.id).join(' + '),textWidth=ctx.measureText(label).width,labelWidth=Math.min(cell.w-12,textWidth+14),lx=cell.centroid.x-labelWidth/2,ly=differentMaps&&root.mapHudButtons?.get(paneKey(cell))?.visible?cell.y+3:cell.centroid.y-Math.min(cell.safe*.5,cell.h*.35);ctx.font='bold 7px monospace';ctx.textBaseline='middle';ctx.fillStyle=expeditionReality(game,cell.players[0])?'#251c38e6':'#10271fd9';ctx.fillRect(lx,ly,labelWidth,13);ctx.fillStyle=cell.players[0].color||'#c9f4df';ctx.fillText(label,lx+7,ly+7);ctx.restore();
  recordPlayHud(root,lx,ly,Math.max(labelWidth,textWidth+7),13);
  cell.camera={...child.camera};
 }
 for(const key of root.splitRenderers.keys())if(!keep.has(key)){root.releaseSplitRenderer(root.splitRenderers.get(key));root.splitRenderers.delete(key);}
 root.splitViews=cells;root.splitSeams=seams;root.seamAlpha=(1-merge)*reveal;root.camera={...cells[0].camera};root.age+=dt;if(root.topologyFrame){const duration=s.reducedMotion?.1:.24,age=root.splitMotion.time-root.topologyFrame.at;if(age<duration){ctx.save();ctx.globalAlpha=1-smooth(age/duration);ctx.drawImage(root.topologyFrame.canvas,0,0,w,h);ctx.restore();}else root.topologyFrame=null;}drawSplitSeams(ctx,seams,root.splitMotion.time,root.seamAlpha,s);
 if(!game.trainTest&&!whaleMixed){drawVisiblePlayMap(root,game,w,h,(r,mw,mh)=>r.minimap(r.ctx,game,mw,mh));drawNightStatus(ctx,game,w,h,root.playHudMap);}else if(game.trainTest&&!differentMaps){
  const paint=()=>drawTrainTestMap(root,game,w,h);
  if(partitioned)withPlayerScene(game,players[0],paint);
  else paint();
 }
 if(game.trainTest){
  const t=game.trainTest;
  for(const cell of cells){
   const ownsNotice=!differentMaps&&cell.players.some(player=>player.id===players[0].id)&&t.noticeUntil>t.time;
   const arrival=()=>visibleTrainArrivalNotice(game,cell.players.map(player=>player.id));
   const text=ownsNotice?visibleTrainNotice(game,cell.players[0]):partitioned?withPlayerScene(game,cell.players[0],arrival):arrival();
   drawTrainToast(root,w,h,text,cell);
  }
 }
 if(!whaleMixed)root.drawRoomWindows(ctx,game,w,h);if(!differentMaps&&game.trainTest?.design?.activeRoom===ASHEN_ROOM&&ashenDuelState(game)?.mode!=='idle')drawAshenDuelHud(root,game,w,h);return true;
}
export function finishSharedCamera(root,game,w,h){if(root.splitChild)return;root.sharedFrame={camera:{...root.camera},w,h,game};const fade=root.fadingSeams;if(fade){const t=(root.splitMotion.time-fade.at)/.22;if(t<1)drawSplitSeams(root.ctx,fade.lines,root.splitMotion.time,fade.alpha*(1-smooth(t)),cameraSettings());else root.fadingSeams=null;}}
export {pointInCell};
