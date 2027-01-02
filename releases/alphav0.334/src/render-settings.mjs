import {adultDragonScale} from './dragon-adult-variants.mjs';
import {cameraZoomMultiplier} from './graphics-camera-zoom.mjs';
import {FIELD_SHARK_SIZE_MULTIPLIER,reedSharkVisibleScale} from './reed-shark-data.mjs';
import {tarantulaScale} from './tarantula-variants.mjs';
import {crabScale} from './crab-variants.mjs';
import {shoreGoblinRenderScale} from './shore-goblin-scale.mjs';
export const PLAYER_RENDER_SIZE = 43;
export const WALK_ZOOM = 1;
// Exponential follow can stall a few representable numbers short of its
// target. Settle there so native-scale drawing uses the exact scale.
export function followZoom(current,target,k){
  const next=current+(target-current)*k;
  return k>0&&Math.abs(target-next)<=Number.EPSILON*16*Math.abs(target)?target:next;
}
export function playCameraZoom(players, fit=Infinity, pitch=false){
  const riding=players.some(p=>p.trainRide?.seat || p.trainRide?.driving || (p.vehicleId && p.vehicleSeat==='driver'));
  const onPitch=pitch||players.some(p=>p.wildLandsRoom==='quidditch-pitch');
  const preferred=onPitch ? .78 : riding ? .85 : WALK_ZOOM;
  return players.length>1 ? Math.min(preferred,fit) : preferred;
}

// The old preferred zoom remains available to simulation/tether code.
// Only visual cameras opt into the display preference; party-fit is a hard cap.
export function graphicsCameraZoom(players,fit=Infinity,pitch=false,multiplier=cameraZoomMultiplier()){
 const preferred=playCameraZoom(players,Infinity,pitch)*multiplier;
 return players.length>1?Math.min(preferred,fit):preferred;
}

// Keep the camera's world position continuous for input and movement. Round
// only its final raster origin, including the offset of a split-screen pane.
export function applyWorldCamera(ctx,camera,w,h){
  ctx.translate(w/2,h/2);
  ctx.scale(camera.zoom,camera.zoom);
  ctx.translate(-camera.x,-camera.y);
  const matrix=ctx.getTransform?.();
  if(matrix&&matrix.b===0&&matrix.c===0){
    ctx.setTransform(matrix.a,0,0,matrix.d,Math.round(matrix.e),Math.round(matrix.f));
  }
}
export const creatureRenderSize=kind=>['skeleton','archer','skeleton_unarmed','frost_skeleton_mage','skeleton_wizard'].includes(kind)?PLAYER_RENDER_SIZE:kind==='tiki_crab_witch_doctor'?78:kind==='ogre'?88:kind==='elephant'?64:kind==='zebra'?44:kind==='forest_fox'?32:kind==='reed_shark_field'?47*FIELD_SHARK_SIZE_MULTIPLIER:kind==='hive_skitterling'?27:kind==='baby_spider'?27:
  ['golem','crocodile','lion','tiger','white_lion','rhino','dragon','carnivorous_flower'].includes(kind)?61:
  ['bat','wasp','bee','tsetse'].includes(kind)?34:47;
export const LOBBY_WORLD_SCALE = 2;
export const LOBBY_PLAYER_SIZE = PLAYER_RENDER_SIZE * LOBBY_WORLD_SCALE;
export const REINDEER_RENDER_SCALE = .5;
export const actorRenderSize=actor=>actor?.isPlayer&&!(actor.controlledBy!=null&&actor.kind)?PLAYER_RENDER_SIZE:
  creatureRenderSize(actor?.kind==='fox'&&actor?.sprite==='forest_fox'?'forest_fox':actor?.kind)*reedSharkVisibleScale(actor?.kind)*(actor?.holidayReindeer?REINDEER_RENDER_SCALE:1)*(actor?.plantScale||actor?.boardPlantScale||1)*tarantulaScale(actor)*shoreGoblinRenderScale(actor)*crabScale(actor)*adultDragonScale(actor);

// Both scenes use the same logical viewport and nearest-neighbour sprite sampling.
export function resizeGameSurface(canvas,ctx,pixelScale=2,{densityLimit=2}={}){
  const w=Math.max(1,Math.round(canvas.clientWidth/2)),h=Math.max(1,Math.round(canvas.clientHeight/2));
  const density=Math.min(densityLimit,globalThis.devicePixelRatio||1),scale=pixelScale*density;
  const width=Math.round(w*scale),height=Math.round(h*scale);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  ctx.setTransform(scale,0,0,scale,0,0);ctx.imageSmoothingEnabled=false;
  return {w,h,scale};
}
