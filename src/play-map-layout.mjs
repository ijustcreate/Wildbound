import {pointInCell} from './split-screen-motion.mjs';
import {recordPlayHud,touchHudClearance} from './play-hud-bounds.mjs';

const edge = 6;
export const MAP_LABEL_SPACE = 16;

export function drawPlayMapLabel(ctx,x,y,width){
  ctx.save();
  ctx.font='600 10px system-ui';
  ctx.textAlign='center';
  ctx.textBaseline='middle';
  ctx.strokeStyle='#10231f';
  ctx.lineWidth=3;
  ctx.fillStyle='#f3e5c1';
  ctx.strokeText('Map',x+width/2,y+8);
  ctx.fillText('Map',x+width/2,y+8);
  ctx.restore();
}

export function placePlayMap(renderer, width, height, mapWidth, mapHeight, {border=3, above=border, below=border}={}) {
  const x = renderer.hudAnchor?.x ?? width - mapWidth - edge - border;
  const y = renderer.hudAnchor?.y ?? Math.max(edge + above, height - touchHudClearance(renderer, height) - mapHeight - edge - below);
  recordPlayHud(renderer, x - border, y - above, mapWidth + border * 2, mapHeight + above + below,'map');
  if (!renderer.hudAnchor && !renderer.splitChild) {
    renderer.playHudMap = {left:x-border, right:x+mapWidth+border, top:y-above};
  }
  return {x, y};
}

export function registerPlayMap(renderer,{x,y,w,h},world,{room=null,contains}={}){
  (renderer.minimapTravelTargets??=[]).push({x,y,w,h,world,room,contains});
}

export function minimapTravelPoint(renderer,clientX,clientY){
  const maps=renderer?.minimapTravelTargets,view=renderer?.viewport;
  if(!maps?.length||!view)return null;
  const canvas=renderer.canvas.getBoundingClientRect();
  if(!canvas.width||!canvas.height)return null;
  const x=(clientX-canvas.left)*view.w/canvas.width,y=(clientY-canvas.top)*view.h/canvas.height;
  for(const map of maps){
    if(x<map.x||x>=map.x+map.w||y<map.y||y>=map.y+map.h||map.clip&&!pointInCell(x,y,map.clip))continue;
    const {left,top,width,height}=map.world;
    const worldX=left+(x-map.x)*width/map.w,worldY=top+(y-map.y)*height/map.h;
    if(!map.contains||map.contains(worldX,worldY))return {x:worldX,y:worldY,room:map.room};
  }
  return null;
}

export function syncPlayMapOffset(play, renderer) {
  const width = renderer.viewport?.w;
  const inset = width && renderer.playHudMap ? Math.round((width - renderer.playHudMap.left) * renderer.canvas.clientWidth / width) : 0;
  if (inset !== renderer.playHudMapOffset) {
    play.style.setProperty('--play-map-right-space', `${inset}px`);
    renderer.playHudMapOffset = inset;
  }
}
