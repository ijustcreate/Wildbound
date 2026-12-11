import {pointInCell} from './split-screen-motion.mjs';
import {recordPlayHud,touchHudClearance} from './play-hud-bounds.mjs';

const edge = 6;
export const MAP_LABEL_SPACE = 16;

export function drawPortraitWebMap(renderer, draw) {
  const doc=renderer.canvas?.ownerDocument;
  if(renderer.canvas?.id!=='game-canvas'||!doc?.body.classList.contains('portrait-web-game'))return false;
  const dialog=doc.getElementById('web-map-dialog');
  if(!dialog?.open)return true;
  const canvas=doc.getElementById('web-map-canvas'),ctx=canvas.getContext('2d');
  ctx.clearRect(0,0,canvas.width,canvas.height);
  const view=Object.assign(Object.create(renderer),{
    canvas,ctx,webPopupMap:true,hudAnchor:null,playHudMap:null,minimapTravelTargets:[],playHudBounds:[],
  });
  draw(view,canvas.width,canvas.height);
  if(!view.playHudMap){
    ctx.font='14px system-ui';ctx.textAlign='center';ctx.fillStyle='#efe4c6';
    ctx.fillText('No map for this area.',canvas.width/2,canvas.height/2);
  }
  return true;
}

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

export function touchMapDock(renderer, width, height) {
  const canvas = renderer.canvas;
  const doc = canvas?.ownerDocument;
  if (renderer.webPopupMap||renderer.splitChild || !doc?.body?.classList.contains('touch-input-playing')) return null;
  const controls = doc.querySelector('.touch-controls:not([hidden])');
  const pause = controls?.querySelector('.touch-pause:not([hidden])');
  const actions = controls?.querySelector('.touch-actions:not([hidden])');
  if (!pause || !actions) return null;
  const view = canvas.getBoundingClientRect();
  if (!view.width || !view.height) return null;
  const ratio = height / view.height;
  const top = Math.ceil((pause.getBoundingClientRect().bottom + 34 - view.top) * ratio) + 4;
  const bottom = Math.floor((actions.getBoundingClientRect().top - 22 - view.top) * ratio);
  const size = Math.min(65, bottom - top);
  const badgeRight = doc.getElementById('pvp-safe-indicator')?.getBoundingClientRect().right;
  const right = badgeRight > view.left ? Math.floor((badgeRight - view.left) * width / view.width) : width - edge;
  return size >= 30 ? {top, right, size} : null;
}

export function placePlayMap(renderer, width, height, mapWidth, mapHeight, {border=3, above=border, below=border, dock=null}={}) {
  const x = renderer.webPopupMap?(width-mapWidth)/2:renderer.hudAnchor?.x ?? (dock?.right ?? width - edge) - mapWidth - border;
  const touchClearance = touchHudClearance(renderer, height);
  const y = renderer.webPopupMap?Math.max(edge+above,(height-mapHeight-below)/2):renderer.hudAnchor?.y ?? dock?.top ?? Math.max(edge + above, height - touchClearance - mapHeight - edge - below);
  recordPlayHud(renderer, x - border, y - above, mapWidth + border * 2, mapHeight + above + below,'map');
  if (!renderer.hudAnchor && !renderer.splitChild) {
    renderer.playHudMap = {left:x-border, right:x+mapWidth+border, top:y-above, bottom:y+mapHeight+below, docked:!!dock};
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
  const docked = renderer.playHudMap?.docked;
  const dockBottom = docked ? Math.ceil(renderer.playHudMap.bottom * renderer.canvas.clientHeight / renderer.viewport.h) : 0;
  if (dockBottom !== renderer.playHudMapDockBottom) {
    play.style.setProperty('--touch-docked-map-bottom', dockBottom + 'px');
    renderer.playHudMapDockBottom = dockBottom;
  }
}
