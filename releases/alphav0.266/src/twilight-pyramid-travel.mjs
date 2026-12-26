import { dismountBroom, isAstralSteed, isAstralSteedFlying } from './broom-mount.mjs';
import { enableExpeditionLayers, expeditionReality, expeditionRoom, switchPartitionedExpeditionLayer, withExpeditionPlayer, withExpeditionTravellers } from './expedition-player-layers.mjs';
import { spellTransition } from './portal-transition.mjs';
import { TWILIGHT_PYRAMID_ARRIVAL, TWILIGHT_PYRAMID_EXIT, TWILIGHT_PYRAMID_RETURN, TWILIGHT_PYRAMID_RING, TWILIGHT_PYRAMID_ROOM, voidPyramidDoorAt } from './twilight-pyramid-layout.mjs';

const near = (player, point, radius) => Math.hypot(player.x - point.x, player.y - point.y) <= radius;
const eligible = p => p.hp > 0 && !p.ui && !p.room && !p.nothingDesktop && !p.trainRide && !p.pirateRide &&
  !p.vehicleId && !p.controlledFollowerId && !p.swimming;

export function voidPyramidFlying(p) {
  return p?.jumpHeight >= 24 && Boolean(p.wingHover || isAstralSteedFlying(p) || p.broomMount && !isAstralSteed(p));
}

export function twilightPyramidCanEnter(g, p) {
  if (!expeditionReality(g, p) || expeditionRoom(g, p) || !eligible(p) || !voidPyramidFlying(p) ||
    !near(p, TWILIGHT_PYRAMID_RING, 112)) return false;
  const door = voidPyramidDoorAt(g.trainTest.time);
  if (!door.visible || p.jumpHeight < door.elevation - 17 || p.jumpHeight > door.crownElevation + 13) return false;
  const dx = p.x - door.x, dy = p.y - door.y;
  const outward = dx * door.normalX + dy * door.normalY;
  return outward >= -2 && outward <= 64 && Math.abs(dx * door.tangentX + dy * door.tangentY) <= 28;
}

export function twilightPyramidPrompt(g, p) {
  if (!expeditionReality(g, p) || !eligible(p)) return '';
  const room = expeditionRoom(g, p);
  if (room === TWILIGHT_PYRAMID_ROOM)
    return !p.broomMount && !p.wingHover && !(p.jumpHeight > 3) && near(p, TWILIGHT_PYRAMID_EXIT, 30) ? 'LEAVE THE VOID PYRAMID' : '';
  if (room) return '';
  if (twilightPyramidCanEnter(g, p)) return 'ENTER THE VOID PYRAMID';
  if (voidPyramidFlying(p) && near(p, TWILIGHT_PYRAMID_RING, 154))
    return voidPyramidDoorAt(g.trainTest.time).visible ? 'FOLLOW THE ROTATING ENTRANCE' : 'WAIT FOR THE ENTRANCE TO TURN';
  if (near(p, TWILIGHT_PYRAMID_RETURN, 86) || near(p, TWILIGHT_PYRAMID_RING, 155)) return 'FLY ACROSS THE QUICKSAND TO ENTER';
  return '';
}

export function placeTwilightPyramidTraveler(p, point) {
  Object.assign(p, point, {
    ui: null, faceX: 0, faceY: point === TWILIGHT_PYRAMID_ARRIVAL ? -1 : 1,
    moving: false, walking: false, moveSpeed: 0, jumpHeight: 0, jumpVelocity: 0,
    groundHeight: 0, trainGround: 0, trainDeck: false, trainVisualLift: 0,
    wingHover: false, swimming: false, underBridge: false, diveDepth: 0,
    dashTime: 0, dashRecovery: 0, attack: 0, charge: 0,
    slideX: 0, slideY: 0, sink: 0, quicksandUnder: false,
  });
}

import {requestPartyTravel} from './party-travel.mjs';
export function interactTwilightPyramid(g, p, agreed=false) {
  const leaving = expeditionRoom(g, p) === TWILIGHT_PYRAMID_ROOM;
  if (leaving ? !twilightPyramidPrompt(g, p) : !twilightPyramidCanEnter(g, p)) return false;
  if(!agreed&&requestPartyTravel(g,p,'pyramid:'+leaving,leaving?'leave the Void Pyramid':'enter the Void Pyramid',()=>interactTwilightPyramid(g,p,true),{canJoin:q=>!q.broomMount||q===p}))return true;
  if (p.broomMount && !dismountBroom(g, p)) return true;
  enableExpeditionLayers(g);
  const travellers=agreed?g.players:[p];
  withExpeditionPlayer(g, p, () => withExpeditionTravellers(g, travellers, () =>
    switchPartitionedExpeditionLayer(g, leaving ? null : TWILIGHT_PYRAMID_ROOM)));
  const anchor=leaving?TWILIGHT_PYRAMID_RETURN:TWILIGHT_PYRAMID_ARRIVAL;
  for(const [i,q] of travellers.entries())placeTwilightPyramidTraveler(q,i?{...anchor,x:anchor.x+i*16}:anchor);
  spellTransition(g, travellers);
  g.persist?.();
  return true;
}
