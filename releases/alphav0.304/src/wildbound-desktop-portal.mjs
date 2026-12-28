import {growthScale} from './strange-mushroom.mjs';
import {desktopExplorerScale,desktopStampVisualY,DESKTOP_ENTRY_FALL_SECONDS} from './wildbound-desktop-platforms.mjs';
import {desktopLanternEffect} from './wildbound-desktop-held-light.mjs';
import {PEARL_RECALL_SECONDS,paintPearlRecall} from './nothing-pearl-recall.mjs';
import {togetherParty} from './party-travel.mjs';
import {prepareNothingBackdrop} from './wildbound-nothing-backdrop.mjs';
import { enableExpeditionLayers, expeditionLayersActive, expeditionPlayers, expeditionReality, expeditionRoom, withExpeditionPlayer } from './expedition-player-layers.mjs';
import { spellTransition } from './portal-transition.mjs';
import { EMPRESS_PEARL, MOONWALKER_SHOES } from './wildbound-desktop-items.mjs';
import { clipNothingShapeToPane, nearestDesktopPoint, nothingDesktopItemAt, pointInsideNothingShape } from './wildbound-desktop-traversal.mjs';
import { tickDesktopExcursion } from './wildbound-desktop-combat.mjs';
import { desktopGhostFrame } from './wildbound-desktop-ghosts.mjs';
import { addDesktopWorldRift, desktopBreachAt, desktopBreachFrame, desktopBreachHole, desktopEdgePoint,
  desktopWorldRiftAt, strikeDesktopBreach } from './wildbound-desktop-rifts.mjs';
import { PLAYER_RENDER_SIZE } from './render-settings.mjs';
import { moonwalkUnavailable, startMoonwalk } from './wildbound-desktop-moonwalk.mjs';
import { collectPlayHudBounds, playHudCovers } from './play-hud-bounds.mjs';
import { NOTHING_PORTAL, NOTHING_CUTOUT_WORLD,NOTHING_EMPRESS_ARRIVAL,NOTHING_EMPRESS,NOTHING_SHORE,nothingHoleAt } from './wildbound-nothing-layout.mjs';

import { belowEntry, belowWalkablePane, tickBelowNothing } from './wildbound-nothing-below.mjs';
export * from './wildbound-nothing-layout.mjs';

const NOW = () => globalThis.performance.now() / 1000;
let nativePlatform = null;
let geometry = null;
let initialized = false;
let activeGame = null;
let lastPublish = 0;
const gameFrames = new WeakMap();
const stampCache = new WeakMap();
const returnGrace = new WeakMap();
let stampSurface = null;

function paintStamp(paint, size = 120) {
  stampSurface ||= document.createElement('canvas');
  if (stampSurface.width !== size || stampSurface.height !== size) stampSurface.width = stampSurface.height = size;
  const ctx = stampSurface.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  try { paint(ctx); } finally { ctx.restore(); }
  return stampSurface.toDataURL('image/png');
}

export const nothingWorld = game => !!game.trainTest?.design.wildLands && !game.trainTest.design.activeRoom && !expeditionReality(game);

function resetMovement(p) {
  Object.assign(p, { jumpHeight: 0, jumpVelocity: 0, jumpHeld: false, groundHeight: 0, trainGround: 0, trainDeck: false,
    swimming: false, underBridge: false, moving: false, moveSpeed: 0, movementGait: 'idle', wingHover: false, dashTime: 0,
    dashRecovery: 0, diveDepth: 0, charge: 0, attack: 0, ui: null });
  delete p.animationAction;
  delete p.trainRide;
  delete p.pirateRide;
}

function enterNothing(game, player, entry) {
  game.effects?.push({ particle: 'jump-splash', x: player.x, y: player.y, life: .35, duration: .35, seed: player.id || 0 });
  resetMovement(player);
  Object.assign(player, entry.home);
  Object.defineProperty(player, 'nothingDesktop', { configurable: true, writable: true,
    value: { fallTime:0, ...entry, landedAt: NOW(), step: 0, faceX:player.faceX, faceY:player.faceY } });
}

export function returnFromNothing(game, player, usePearl = true) {
  if (!game.trainTest?.design.wildLands || expeditionReality(game, player) ||
    !player.inventory?.some(item => item?.type === EMPRESS_PEARL) && usePearl) return false;
  if (game.trainTest.design.activeRoom && !expeditionLayersActive(game)) enableExpeditionLayers(game);
  if (expeditionLayersActive(game)) player.wildLandsRoom = null;
  const shore = player.nothingDesktop?.home || NOTHING_SHORE;
  return returnToWorld(game,player,usePearl ? NOTHING_EMPRESS_ARRIVAL : shore,{pearl:usePearl,welcomed:usePearl&&!!player.nothingDesktop});
}

function returnToWorld(game,player,landing,{pearl=false,welcomed=false}={}){
  Object.assign(player,landing);
  delete player.nothingDesktop;
  delete player.vehicleId;
  if (game.trainTest.driver === player.id) game.trainTest.driver = null;
  player.room = null;
  delete player.broomMount;
  resetMovement(player);
  returnGrace.set(player,game.time+1.5);
  spellTransition(game, player,pearl?{effect:'portkey'}:{});
  if(welcomed){game.effects?.push({x:NOTHING_EMPRESS.x,y:NOTHING_EMPRESS.y-30,text:'Welcome back.',color:'#fff1c4',life:2.8,duration:2.8});game.effects?.push({particle:'portal-runes',x:player.x,y:player.y-12,life:.7,duration:.7,seed:player.id||0});}
  game.persist?.();
  return true;
}

const controllerPlayer = player => player.device?.startsWith('pad:') === true;

function desktopPlayer(player) {
  return player.device === 'keyboard' || controllerPlayer(player);
}

function safeReturnGround(game, x, y) {
  return !nothingHoleAt(x, y) && !game.blocked?.(x, y, 8, false, false, false, 0);
}

function dragReturnPoint(game, player, view, screenX, screenY) {
  const [x, y] = view.unproject(screenX, screenY);
  return withExpeditionPlayer(game, player, () => {
    if (safeReturnGround(game, x, y)) return { x, y };
    for (const radius of [18, 36, 60, 96, 144]) {
      for (let index = 0; index < 12; index++) {
        const angle = index * Math.PI / 6;
        const point = { x: x + Math.cos(angle) * radius, y: y + Math.sin(angle) * radius };
        if (safeReturnGround(game, point.x, point.y)) return point;
      }
    }
    return player.nothingDesktop.home || NOTHING_SHORE;
  });
}

function updateDesktopDrag({ playerId, phase, x, y } = {}) {
  if (!activeGame) return;
  const player = expeditionPlayers(activeGame).find(player => String(player.id) === String(playerId));
  const state = player?.nothingDesktop;
  if (!state || state.mode === 'below') return;
  const drag = state.drag;
  if (phase === 'cancel' || phase === 'drop') delete state.drag;
  if (phase === 'cancel') return;
  if (!controllerPlayer(player) || player.hp <= 0 || player.ui || expeditionReality(activeGame, player) ||
      !Number.isFinite(x) || !Number.isFinite(y)) return;
  const frame = gameFrames.get(activeGame);
  if (!frame?.surfaceViews.length || !geometry?.content) return;
  if (phase === 'start' && !drag) {
    const footY = state.y - (state.jumpHeight || state.groundHeight || 0);
    state.drag = { offsetX: state.x - x, offsetY: footY - y, x: state.x, y: footY };
    state.charge = 0;
  } else if (phase === 'move' && drag) {
    drag.x = x + drag.offsetX;
    drag.y = y + drag.offsetY;
  } else if (phase === 'drop' && drag) {
    const screenX = x - geometry.content.x;
    const screenY = y - geometry.content.y;
    if (playHudCovers(frame.protectedRects, screenX, screenY)) return;
    const view = frame.surfaceViews.find(view => pointInsideNothingShape(view.paneOutline, screenX, screenY));
    if (view) returnToWorld(activeGame, player, dragReturnPoint(activeGame, player, view, screenX, screenY));
  }
}

function playerView(game,player) {
  const views=gameFrames.get(game)?.surfaceViews;
  return views?.find(view=>view.players.includes(player.id))||views?.[0];
}

function riftFromBorder(game,player,breach) {
  const view=playerView(game,player),frame=geometry.frame,content=geometry.content;
  if(!view||!frame||!content)return null;
  const edge=desktopEdgePoint(frame,breach.side,breach.offset);
  const bounds=view.screenBounds;
  const screenX=Math.max(bounds.left+23,Math.min(bounds.right-23,edge.x-content.x));
  const screenY=Math.max(bounds.top+38,Math.min(bounds.bottom-28,edge.y-content.y));
  const [x,y]=view.unproject(screenX,screenY);
  const axis=breach.side==='left'?{x:1,y:0}:breach.side==='right'?{x:-1,y:0}:
    breach.side==='top'?{x:0,y:1}:{x:0,y:-1};
  const clear=point=>safeReturnGround(game,point.x,point.y);
  for(const outward of [0,16,-16,32,-32,56,80,120])for(const sideways of [0,16,-16,32,-32,54,-54]){
    const spot={x:x+axis.x*outward-axis.y*sideways,y:y+axis.y*outward+axis.x*sideways};
    const landing={x:spot.x+axis.x*34,y:spot.y+axis.y*34};
    if(!clear(spot)||!clear(landing))continue;
    const rift=addDesktopWorldRift(game.trainTest,spot,landing,breach.side);
    game.persist?.();
    return rift;
  }
  const shore=player.nothingDesktop.home||NOTHING_SHORE;
  // A camera can be centered over the lake or another impassable surface.
  // The excursion's last safe shore still makes a walkable return point.
  const rift=addDesktopWorldRift(game.trainTest,shore,{x:shore.x+axis.x*30,y:shore.y+axis.y*30},breach.side);
  if(!clear({x:rift.returnX,y:rift.returnY}))Object.assign(rift,{returnX:shore.x,returnY:shore.y});
  game.persist?.();
  return rift;
}

export function beginNothingRiftDrop(game,player,previous) {
  if(!nothingWorld(game)||expeditionReality(game,player)||!geometry?.supported||!desktopPlayer(player)||player.hp<=0||player.nothingDesktop||
     player.trainRide||player.pirateRide||player.vehicleId||player.broomMount||player.wingHover||
     player.jumpHeight>8||game.time<(returnGrace.get(player)||0))return false;
  const rift=desktopWorldRiftAt(game.trainTest,player.x,player.y);
  if(!rift||desktopWorldRiftAt(game.trainTest,previous.x,previous.y)===rift)return false;
  if(togetherParty(game)){player.x=previous.x;player.y=previous.y;player.moving=false;return true;}
  const view=playerView(game,player);
  if(!view)return false;
  const [localX,localY]=view.project(rift.x,rift.y);
  const point=nearestDesktopPoint(geometry.displays,localX+geometry.content.x,localY+geometry.content.y);
  if(!point)return false;
  enterNothing(game,player,{...point,home:{x:rift.returnX,y:rift.returnY}});
  return true;
}

export function nothingUseItem(game, player, action, type, equipped) {
  const wielded = equipped && type === MOONWALKER_SHOES && ['moonwalk', 'use'].includes(action);
  if (wielded) {
    startMoonwalk(game, player);
    return true;
  }
  if(action==='nothing-shore'&&player.nothingDesktop&&!player.inventory?.some(item=>item?.type===EMPRESS_PEARL)){return returnFromNothing(game,player,false);}
  if (type === EMPRESS_PEARL && ['use', 'equip', 'empress-pearl'].includes(action)) {
    if(player.nothingDesktop&&player.inventory?.some(item=>item?.type===EMPRESS_PEARL)){const state=player.nothingDesktop;if(!state.pearlReturn){state.pearlReturn={age:0};state.moving=false;state.charge=0;state.attack=0;player.ui=null;player.consumeInput=true;game.onSound?.('magic',player);}return true;}
    if (!returnFromNothing(game, player) && player.ui) player.ui.notice = expeditionReality(game,player)
      ? 'The pearl is silent in Twilight.' : 'The pearl can call you from anywhere in the Wild Lands.';
    return true;
  }
  return false;
}

export function nothingItemAction(game, player, type, equipped) {
  if (type === EMPRESS_PEARL && !equipped) return { action: 'empress-pearl', label: 'Return to the Empress',
    reason: expeditionReality(game,player) ? 'The pearl is silent in Twilight.' : undefined };
  if (type === MOONWALKER_SHOES && equipped) return { action: 'moonwalk', label: 'Moonwalk', reason: moonwalkUnavailable(game, player) };
  return null;
}

export function beginNothingDrop(game, player, previous) {
  if (!nothingWorld(game) || expeditionReality(game,player) || player.nothingDesktop || player.wingHover || player.broomMount ||
      player.trainRide || player.vehicleId || player.pirateRide || player.hp <= 0 ||
      !nothingHoleAt(player.x, player.y) || !(player.jumpHeight > 0 || previous.jumpHeight > 0) ||
      player.jumpHeight > 8 || !(player.jumpVelocity <= 0)) return false;
  if(togetherParty(game)){player.jumpHeight=0;player.jumpVelocity=0;player.moving=false;return true;}
  // The world contour decides the landing. A HUD card or camera movement
  // between this simulation tick and the last draw must not cancel a fall.
  if (geometry?.supported && geometry.displays.length && desktopPlayer(player)) {
    const view = gameFrames.get(game)?.surfaceViews.find(view => view.players.includes(player.id));
    if (view) {
      const [x, y] = view.project(player.x, player.y);
      const point = nearestDesktopPoint(geometry.displays, x + geometry.content.x, y + geometry.content.y);
      enterNothing(game, player, { ...point, home: belowEntry(game,player).home });
      return true;
    }
  }
  enterNothing(game, player, belowEntry(game, player));
  return true;
}

export function tickNothingDesktopPlayer(game, player, input, previous, dt) {
  const state = player.nothingDesktop;
  if (!state) return false;
  if (player.hp <= 0 || (state.mode !== 'below' && !(geometry?.supported && geometry.displays.length))) {
    returnFromNothing(game, player, false);
    return true;
  }
  if(state.pearlReturn){
    state.pearlReturn.age+=dt;state.moving=false;state.charge=0;
    if(state.pearlReturn.age>=PEARL_RECALL_SECONDS){delete state.pearlReturn;if(!returnFromNothing(game,player)){game.openInventory?.(player);if(player.ui)player.ui.notice='The pearl is no longer in your backpack.';}}
    return true;
  }
  if (state.drag) return true;
  if (input.interact && !previous.interact && !player.ui) {
    game.openInventory?.(player);player.consumeInput=true;state.charge=0;state.moving=false;
    if(player.ui&&!player.inventory?.some(item=>item?.type===EMPRESS_PEARL))player.ui.notice='No pearl in your bag. Use Return to shore to recover safely.';
    return true;
  }
  if (player.ui){state.charge=0;return true;}
  if (state.mode === 'below') {
    tickBelowNothing(state, input, dt);
    return true;
  }
  const frame=runtimeFrame(game),nativeFrame=geometry.frame;
  tickDesktopExcursion(game,player,state,input,previous,dt,geometry,nativeFrame?{
    strike:point=>{
      const hit=strikeDesktopBreach(frame.breaches,nativeFrame,point,player.id,NOW(),value=>riftFromBorder(game,player,value));
      if(hit)game.onSound?.(hit.open?'magic':'hit',player);
    },
    openAt:point=>{
      const breach=desktopBreachAt(frame.breaches,nativeFrame,point);
      return breach?.open?breach:null;
    },
    jumpAt:point=>{
      const open=value=>riftFromBorder(game,player,value),now=NOW();
      let breach=strikeDesktopBreach(frame.breaches,nativeFrame,point,player.id,now,open);
      if(breach&&!breach.open)breach=strikeDesktopBreach(frame.breaches,nativeFrame,point,player.id,now,open);
      if(breach?.open){game.onSound?.('magic',player);return breach;}
      return null;
    },
    enter:breach=>{
      const rift=game.trainTest.desktopRips?.find(value=>value.id===breach.riftId);
      if(!rift)return false;
      breach.crossedAt=NOW();breach.returnedPlayer=player.id;
      return returnToWorld(game,player,{x:rift.returnX,y:rift.returnY});
    },
  }:{});
  return true;
}

export function dropNothingDesktopItem(game, player, type, metadata = {}) {
  const state = player.nothingDesktop;
  if (!state || type === EMPRESS_PEARL) return false;
  if (state.mode === 'below') {
    state.items = state.items.filter(item => nothingDesktopItemAt(item, game.time)).slice(-27);
    state.items.push({ x: state.x + (state.faceX || 0) * 8, y: state.y + (state.faceY ?? 1) * 5,
      type, dye: metadata.dye, arrivedAt: game.time });
    return true;
  }
  const point = nearestDesktopPoint(geometry?.displays || [], state.x + (state.faceX || 0) * 14, state.y + (state.faceY || 1) * 8);
  if (!point) return false;
  const frame = gameFrames.get(game);
  if (!frame) return false;
  frame.items.push({ ...point, type, dye: metadata.dye, arrivedAt: NOW() });
  if (frame.items.length > 28) frame.items.shift();
  return true;
}

function runtimeFrame(game) {
  if (!gameFrames.has(game)) gameFrames.set(game, {
    items: [], views: [], projections: [], breaches: [], overlaySent: false, trees: new Map(),protectedRects:[],
    get surfaceViews(){
      // A new rift or a teleport can need a projection between draws.
      const renderer=this.deferredRenderer;
      if(renderer){
        this.projections=paneProjections(game,renderer,renderer.canvas.getBoundingClientRect());
        this.deferredRenderer=null;
      }
      return this.projections;
    }
  });
  return gameFrames.get(game);
}

export function recordNothingDesktopTrees(game, players, trees) {
  if (players.some(player => player.nothingDesktop)) runtimeFrame(game).trees.set(players[0]?.id, trees);
}

function paneProjections(game, renderer, canvas) {
  const { w, h } = renderer.viewport;
  const sx = canvas.width / w, sy = canvas.height / h;
  const toCanvas = (x, y) => [canvas.left + x * sx, canvas.top + y * sy];
  const panes = renderer.splitViews?.length ? renderer.splitViews : [{ x: 0, y: 0, w, h, camera: renderer.camera, players: game.players }];
  return panes.filter(pane => pane.players.some(player => !expeditionRoom(game, player) && !expeditionReality(game, player))).map(pane => {
    const { camera } = pane;
    const project = (x, y) => [canvas.left + (pane.x + pane.w / 2 + (x - camera.x) * camera.zoom) * sx,
      canvas.top + (pane.y + pane.h / 2 + (y - camera.y) * camera.zoom) * sy];
    const unproject = (x,y) => [camera.x+((x-canvas.left)/sx-pane.x-pane.w/2)/camera.zoom,
      camera.y+((y-canvas.top)/sy-pane.y-pane.h/2)/camera.zoom];
    const paneOutline = (pane.poly || [{x: pane.x, y: pane.y}, {x: pane.x + pane.w, y: pane.y},
      {x: pane.x + pane.w, y: pane.y + pane.h}, {x: pane.x, y: pane.y + pane.h}])
      .map(point => toCanvas(point.x, point.y));
    // Clip to this pane so a partial opening can never erase a neighboring view.
    const cutout = clipNothingShapeToPane(NOTHING_CUTOUT_WORLD.map(([x, y]) => project(x, y)), paneOutline);
    const cutouts = cutout.length >= 3 ? [cutout] : [];
    const [left,top]=toCanvas(pane.x,pane.y),[right,bottom]=toCanvas(pane.x+pane.w,pane.y+pane.h);
    return { project, unproject, paneOutline, screenBounds:{left,top,right,bottom}, visible: cutouts.length > 0, cutouts,
      players: pane.players.map(player => player.id), camera, sx, sy };
  });
}

function actorFrame(player, time, content, views, game, animator) {
  const state = player.nothingDesktop;
  const dragging = !!state.drag;
  const view = views.find(item => item.players.includes(player.id)) || views[0];
  // A physical window silhouette stays opaque while a character passes behind it.
  const treeView = view && (gameFrames.get(game)?.trees.get(view.players[0]) || []);
  const occluded = !dragging && !!treeView?.some(tree => {
    const [x, y] = view.project(tree.x, tree.y);
    const zoom = view.camera.zoom;
    return Math.abs(state.x - content.x - x) < 23 * zoom * view.sx && state.y - content.y < y + 4 * zoom * view.sy && state.y - content.y > y - 54 * zoom * view.sy;
  });
  const scale=PLAYER_RENDER_SIZE*(view?.camera.zoom||1)*(view?.sy||2);
  const sizeFactor = desktopExplorerScale(state);
  const falling=state.fallTime<DESKTOP_ENTRY_FALL_SECONDS;
  const growth=growthScale(player),stampSize=Math.ceil(Math.max(120,Math.ceil(scale*1.55))*growth);
  const anchorX=stampSize/2,anchorY=Math.round(stampSize*2/3);
  const visual = {
    id: 'nothing-' + player.id, x: anchorX, y: desktopStampVisualY(anchorY,dragging?0:state.jumpHeight), sprite: player.sprite || 'player', skin: player.skin,
    appearance: player.appearance, equipment: player.equipment, field:player.field, color: player.color, hp: player.hp,
    faceX: state.faceX ?? player.faceX, faceY: state.faceY ?? player.faceY, moving: !dragging && !!state.moving,
    step: state.step, moveSpeed: !dragging && state.moving ? 162 : 0, movementGait: !dragging && state.moving ? 'run' : 'idle',
    wingHover: !dragging && !!state.wingHover,
    jumpHeight:dragging?0:state.jumpHeight||0,jumpVelocity:dragging?0:state.jumpVelocity||0,jumpAge:state.jumpAge||0,landTime:state.landTime||0,
    attack:dragging?0:state.attack||0,attackDuration:state.attackDuration||0,attackClip:state.attackClip,charge:state.charge||0,
    animationAction:dragging?'idle':falling?'jump_fall':state.attack>0?null:state.jumpHeight>0?'jump':state.moving?'run':'idle',
  };
  const key = [dragging,visual.wingHover,visual.faceX,visual.faceY,Math.floor(visual.step*4),visual.moving,visual.attackClip,
    Math.floor(visual.attack*28),Math.floor(visual.jumpAge*24),Math.floor(time*12),Math.round(scale),visual.animationAction,visual.equipment?.hand1,visual.equipment?.hand2,visual.field?.shrinkingCandyRemaining>0,growth,state.pearlReturn?Math.floor(state.pearlReturn.age*32):-1].join('/');
  let cached = stampCache.get(player);
  if(cached?.key!==key){
    const heldLights=[];
    const stamp=paintStamp(ctx => {
      if(state.pearlReturn)paintPearlRecall(ctx,visual.x,anchorY,scale,state.pearlReturn.age);
      animator.draw(ctx,visual,time,scale,false,torch=>heldLights.push({...torch,x:torch.x-anchorX,y:torch.y-anchorY,kind:'torch'}));
    },stampSize);
    const lantern=desktopLanternEffect(player,scale,heldLights.length);
    if(lantern)heldLights.push(lantern);
    cached={key,stamp,heldLights};
    stampCache.set(player,cached);
  }
  return {playerId:player.id,controller:controllerPlayer(player),dragging,sizeFactor,gripSize:scale*sizeFactor,
    x:state.drag?.x??state.x,y:state.drag?.y??state.y,lift:dragging?0:state.jumpHeight||state.groundHeight||0,
    platformId:dragging?null:state.platformId||state.launchPlatformId,
    landingAge:falling?-1:state.entryLandingAge??time-state.landedAt-DESKTOP_ENTRY_FALL_SECONDS,
    stamp:cached.stamp,heldLights:cached.heldLights,lightTime:time,occluded,anchorX,anchorY};
}

// Include the wallpaper prefetch radius and the entire cutout even for
// very wide, zoomed-out panes. Test every pane before skipping layout.
function nearLake({camera,w,h}){
  if(!(camera?.zoom>0&&w>0&&h>0))return true;
  return Math.abs(camera.x-NOTHING_PORTAL.x)<=Math.max(900,w/(2*camera.zoom)+160)
    && Math.abs(camera.y-NOTHING_PORTAL.y)<=Math.max(700,h/(2*camera.zoom)+100);
}

export function syncNothingDesktopFrame(game, renderer, visible, drawItem) {
  if (!initialized) {
    initialized = true;
    nativePlatform = globalThis.desktop?.nothingDesktop || null;
    nativePlatform?.onGeometry(next => { geometry = next; });
    nativePlatform?.onDrag?.(updateDesktopDrag);
    nativePlatform?.geometry().then(next => { geometry = next; }).catch(() => {});
  }
  const active = visible && renderer?.viewport && game?.trainTest?.design.wildLands && game.phase === 'play';
  const below = active ? expeditionPlayers(game).filter(player => player.nothingDesktop?.mode === 'below') : [];
  if (!geometry?.supported && !below.length) return;
  const frame = game ? runtimeFrame(game) : null;
  if(active&&game===activeGame&&!frame.overlaySent&&!frame.breaches.length&&!frame.items.length&&
     !game.trainTest.desktopRips?.length&&!expeditionPlayers(game).some(player=>player.nothingDesktop)&&
     !(renderer.splitViews?.length?renderer.splitViews.some(nearLake):nearLake({...renderer.viewport,camera:renderer.camera}))){
    // Reading layout after the HUD wrote to the DOM can synchronously
    // flush a whole page. Keep the projection available on demand.
    frame.deferredRenderer=renderer;
    frame.views.length=0;
    frame.projections.length=0;
    if(frame.protectedRects.length)frame.protectedRects=[];
    return;
  }
  const canvas = active ? renderer.canvas.getBoundingClientRect() : null;
  const views = canvas ? paneProjections(game, renderer, canvas) : [];
  for (const view of views) {
    const owners = below.filter(player => view.players.includes(player.id));
    if (!owners.length) continue;
    const area = belowWalkablePane(view);
    for (const player of owners) player.nothingDesktop.walkablePane = area;
  }
  if (!geometry?.supported) return;
  if (game !== activeGame) {
    activeGame = game;
    nativePlatform.overlay({ actors: [], items: [], shots:[],impacts:[] });
  }
  const time = NOW();
  const alive = active ? expeditionPlayers(game).filter(player => player.nothingDesktop && player.nothingDesktop.mode !== 'below' && !expeditionReality(game, player)) : [];
  if (frame) {
    frame.views=views.filter(view=>view.visible);frame.projections=views;frame.deferredRenderer=null;
    frame.breaches=frame.breaches.filter(breach=>{
      if(!breach.open)return time-breach.touchedAt<8;
      if(alive.some(player=>player.id===breach.owner))return true;
      const returned=game.players.find(player=>player.id===breach.returnedPlayer);
      const rift=game.trainTest?.desktopRips?.find(rift=>rift.id===breach.riftId);
      return returned&&rift?!expeditionRoom(game,returned)&&!expeditionReality(game,returned)&&Math.hypot(returned.x-rift.x,returned.y-rift.y)<145:
        time-breach.openedAt<8;
    });
  }
  const lakeHoles = active ? frame.views.flatMap(view => view.cutouts) : [];

  const breachHoles = [];
  if(active&&views.length&&geometry.frame)for(const breach of frame.breaches)if(breach.open){
    const hole=desktopBreachHole(breach,geometry.frame,geometry.content);
    if(!renderer.splitViews?.length)breachHoles.push(hole);
    else for(const view of views){
      const fragment=clipNothingShapeToPane(hole,view.paneOutline);
      if(fragment.length>=3)breachHoles.push(fragment);
    }
  }
  const holes = [...lakeHoles, ...breachHoles];
  // Warm the wallpaper on approach, before the rim enters the camera.
  if (active && (lakeHoles.length || views.some(({camera}) =>
    Math.abs(camera.x - NOTHING_PORTAL.x) < 900 && Math.abs(camera.y - NOTHING_PORTAL.y) < 700))) {
    prepareNothingBackdrop(nativePlatform, geometry.content, geometry.displays);
  }
  const protectedRects = breachHoles.length || alive.length ? collectPlayHudBounds(renderer, canvas) : [];
  if (frame) frame.protectedRects = protectedRects;
  // The overlay paints frame seams and the canvas paints the lake. Neither
  // needs a physical opening in the game's input or title-bar region.
  if (time - lastPublish < 1 / 32) return;
  lastPublish = time;
  if (frame?.items.length) frame.items = frame.items.filter(item => nothingDesktopItemAt(item, time));
  if (!alive.length && !frame?.overlaySent) return;
  frame.overlaySent = !!alive.length;
  if (drawItem) for (const item of frame.items) item.stamp ||= paintStamp(ctx => drawItem(ctx, item.type, 9, 9, 18, item.dye), 18);
  const spirits=alive.map(player=>desktopGhostFrame(player.nothingDesktop));
  nativePlatform.overlay({ actors: alive.map(player => actorFrame(player, time, geometry.content, views, game, renderer.animator)),
    items: frame.items.map(item => nothingDesktopItemAt(item, time)).filter(Boolean),
    ghosts:spirits.flatMap(part=>part.ghosts),ghostLoot:spirits.flatMap(part=>part.ghostLoot),
    breaches:geometry.frame?frame.breaches.map(breach=>desktopBreachFrame(breach,geometry.frame)):[],
    shots:alive.flatMap(player=>player.nothingDesktop.shots||[]),impacts:alive.flatMap(player=>player.nothingDesktop.impacts||[]),holes,protectedRects });
}

