import {handheldMapHud,handheldRadarY} from './handheld-map-hud.mjs';
import {drawRadarMinimap} from './radar-minimap.mjs';
import {radarMinimapEnabled} from './radar-minimap-setting.mjs';
import {radarPlayer} from './radar-minimap.mjs';
import {pointInCell} from './split-screen-motion.mjs';
import {recordPlayHud,touchHudClearance} from './play-hud-bounds.mjs';

import {portraitTouchCanvas} from './touch-controls.mjs';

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
  const portrait=portraitTouchCanvas(canvas)&&doc.body.classList.contains('portrait-web-game');
  const pause = controls?.querySelector(portrait?'[data-touch-action="pause"]:not([hidden])':'.touch-pause:not([hidden])');
  const actions = controls?.querySelector('.touch-actions:not([hidden])');
  if (!pause || !actions) return null;
  const view = canvas.getBoundingClientRect();
  if (!view.width || !view.height) return null;
  const ratio = height / view.height;
  if(portrait){
    const pack=controls.querySelector('[data-touch-action="inventory"]')?.getBoundingClientRect();
    const right=Math.floor(((pack?.right||view.right)-view.left)*width/view.width);
    const top=Math.ceil((pause.getBoundingClientRect().bottom+54-view.top)*ratio);
    const bottom=Math.floor((actions.getBoundingClientRect().top-42-view.top)*ratio);
    const size=Math.min(Math.floor(116*width/view.width),bottom-top);
    return size>=24?{top,right,size,portrait:true}:null;
  }
  const top = Math.ceil((pause.getBoundingClientRect().bottom + 34 - view.top) * ratio) + 4;
  const bottom = Math.floor((actions.getBoundingClientRect().top - 22 - view.top) * ratio);
  const size = Math.min(65, bottom - top);
  const badgeRight = doc.getElementById('pvp-safe-indicator')?.getBoundingClientRect().right;
  const right = badgeRight > view.left ? Math.floor((badgeRight - view.left) * width / view.width) : width - edge;
  return size >= 30 ? {top, right, size} : null;
}

export function placePlayMap(renderer, width, height, mapWidth, mapHeight, {border=3, above=border, below=border, dock=null}={}) {
  const portraitDock=!renderer.webPopupMap&&portraitTouchCanvas(renderer.canvas)?touchMapDock(renderer,width,height):null;
  if(portraitDock?.portrait)dock=portraitDock;
  const x = renderer.webPopupMap?(width-mapWidth)/2:renderer.hudAnchor?.x ?? (dock?.right ?? width - edge) - mapWidth - border;
  const touchClearance = touchHudClearance(renderer, height);
  const y = renderer.webPopupMap?Math.max(edge+above,(height-mapHeight-below)/2):renderer.hudAnchor?.y ?? (dock?.portrait?dock.top+above:dock?.top) ?? Math.max(edge + above, height - touchClearance - mapHeight - edge - below);
  recordPlayHud(renderer, x - border, y - above, mapWidth + border * 2, mapHeight + above + below,'map');
  if (!renderer.hudAnchor && !renderer.splitChild) {
    renderer.playHudMap = {left:x-border, right:x+mapWidth+border, top:y-above, bottom:y+mapHeight+below, mapBottom:y+mapHeight, docked:!!dock};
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

const sharedMapScope='shared';
const gHasClock=g=>!!g.trainTest?.design.wildLands&&g.phase==='play';
function ensureMapState(root,game){
  if(!root.mapHudState||root.mapHudState.game!==game){
    // A new expedition starts with the local compact radar, not a large
    // unexplored map slab. Explicit map choices remain per-session/scope.
    root.mapHudState={game,sharedOpen:false,privateOpen:new Map(),owners:new Map(),separate:false};
  }
  return root.mapHudState;
}
export function beginMapHudFrame(root,game){
  ensureMapState(root,game);
  root.playHudMap=null; (root.mapHudButtons??=new Map()).clear();
}
export function configureMapHud(root,game,groups=null){
  const state=ensureMapState(root,game),owners=new Map(),active=new Set();
  if(groups?.length>1){
    for(const group of groups){
      active.add(group.key);
      for(const id of group.ids)owners.set(id,group.key);
      if(!state.privateOpen.has(group.key))state.privateOpen.set(group.key,false);
    }
    for(const key of state.privateOpen.keys())if(!active.has(key))state.privateOpen.delete(key);
    state.separate=true;
  }else{
    for(const p of game.players||[])owners.set(p.id,sharedMapScope);
    state.privateOpen.clear();
    state.separate=false;
  }
  state.owners=owners;
}
export function toggleMapHud(root,game,playerId){
  if(!root)return;
  const state=ensureMapState(root,game);
  const key=state.owners.get(playerId)||(!state.separate?sharedMapScope:null);
  if(key)toggleMapScope(state,key);
}
function toggleMapScope(state,key){
  if(key===sharedMapScope)state.sharedOpen=!state.sharedOpen;
  else if(state.privateOpen.has(key))state.privateOpen.set(key,!state.privateOpen.get(key));
}
export function drawVisiblePlayMap(renderer,game,w,h,paint,hiddenPaint=null){
  const root=renderer.mapHudRoot||renderer;
  const state=ensureMapState(root,game),pane=renderer.mapHudPane;
  if(renderer.splitChild&&!pane)return;
  const key=pane?.key||sharedMapScope,visible=key===sharedMapScope?state.sharedOpen:!!state.privateOpen.get(key);
  if(visible){
    renderer.playHudMap=null;
    paint(renderer,w,h);
  }else{
    renderer.playHudMap=null;
    hiddenPaint?.();
    const hiddenClockBounds=renderer.playHudMap;
    if(radarMinimapEnabled(radarPlayer(game,renderer))){
      const real=root.canvas?.getBoundingClientRect?.(),ratio=real?.width&&root.viewport?.w?real.width/root.viewport.w:2;
      const dock=!pane&&touchMapDock(renderer,w,h),clearance=!pane?touchHudClearance(renderer,h):0;
      const diameter=Math.max(24,Math.floor(Math.min(116/ratio,w*.31,h*.33,dock?.size??Infinity)));
      const below=gHasClock(game)?26:8;
      const x=Math.max(4,(dock?.right??w-edge)-diameter-2);
      const quiet=handheldMapHud(renderer)&&gHasClock(game)&&game.trainTest?.finalGame;
      const y=dock?.top??(quiet?handheldRadarY(h,diameter,clearance):Math.max(4,h-clearance-diameter-below-18));
      if(drawRadarMinimap(renderer,game,{x,y,diameter},paint)){
        renderer.playHudMap={left:quiet?Math.min(x,hiddenClockBounds?.left??x):x,right:quiet?Math.max(x+diameter,hiddenClockBounds?.right??x+diameter):x+diameter,top:y,bottom:y+diameter,docked:!!dock,radar:true};
        recordPlayHud(renderer,x,y,diameter,diameter,'radar');
      }
    }
  }
  // Keep the full-map reveal control; the small radar is not a dev-travel map.
  const bounds=renderer.playHudMap;
  const dock=!pane&&touchMapDock(renderer,w,h);
  const clearance=!pane?touchHudClearance(renderer,h):0;
  const anchor=mapHudAnchor(bounds,{visible,handheld:handheldMapHud(renderer),dock,clearance,w,h});
  const {x,y,bottomAnchor}=anchor;
  (root.mapHudButtons??=new Map()).set(key,{key,visible,radar:!!bounds?.radar,bottomAnchor,x:x+(pane?.x||0),y:y+(pane?.y||0),left:pane?.x||0,top:pane?.y||0,right:pane?(pane.x+w):w,bottom:pane?(pane.y+h):h,label:pane?.label||'',quiet:handheldMapHud(renderer),portrait:!!dock?.portrait});
}
// Use the painted map rectangle, not the explored footprint or a clock's
// combined HUD bounds. The collapse button follows its bottom edge even when
// the revealed terrain occupies only a tiny region of the full map.
export function mapHudAnchor(bounds,{visible,handheld=false,dock=null,clearance=0,w,h}){
  const right=bounds?.right??dock?.right??w-6;
  if(dock?.portrait)return {x:Math.max(4,Math.min(w-4,right)),y:Math.max(2,Math.min(h-18,(bounds?.bottom??dock.top)+2)),bottomAnchor:false};
  const bottomAnchor=!!(visible&&bounds&&!bounds.radar&&Number.isFinite(bounds.mapBottom));
  // The compact H700 radar sits immediately above its clock; an actually
  // visible Map button belongs to the left of that HUD, not over either.
  if(!visible&&handheld&&bounds)return {x:Math.max(4,Math.min(w-6,bounds.left-3)),y:Math.max(2,Math.min(h-18,bounds.top+1)),bottomAnchor:false};
  const target=bottomAnchor?bounds.mapBottom:bounds?(bounds.radar&&!handheld?bounds.bottom+2:bounds.top+1):dock?.top??Math.max(2,h-clearance-64);
  return {x:Math.max(4,Math.min(w-6,right)),y:Math.max(2,Math.min(h-(bottomAnchor?2:18),target)),bottomAnchor};
}
export function mapHudButtonPosition(view,d,sx,sy,width,height){
  const left=Math.max(view.left+d.left*sx+2,Math.min(view.left+d.x*sx-width,view.left+d.right*sx-width-2));
  const wantedTop=view.top+d.y*sy-(d.bottomAnchor?height+2:0);
  const top=Math.max(view.top+d.top*sy+2,Math.min(wantedTop,view.top+d.bottom*sy-height-2));
  return {left,top};
}
export function syncMapHudButtons(play,renderer){
  if(!play||!renderer?.viewport)return;
  const descriptors=renderer.mapHudButtons||new Map(),canvas=renderer.canvas;
  const view=canvas.getBoundingClientRect();
  if(!view.width||!view.height)return;
  const sx=view.width/renderer.viewport.w,sy=view.height/renderer.viewport.h,doc=play.ownerDocument;
  if(!renderer.mapHudElements){
    for(const stale of play.querySelectorAll('.play-map-toggle'))stale.remove();
    renderer.mapHudElements=new Map();
  }
  const buttons=renderer.mapHudElements;
  for(const [key,button] of buttons){
    if(!descriptors.has(key)){button.remove();buttons.delete(key);}
  }
  for(const [key,d] of descriptors){
    let button=buttons.get(key);
    if(!button){
      button=doc.createElement('button');button.type='button';button.className='play-map-toggle';
      button.dataset.mapScope=key;
      button.addEventListener('pointerdown',e=>e.stopPropagation());
      // Let window pointerup clear any previously held world click.
      button.addEventListener('click',e=>{e.stopPropagation();toggleMapScope(renderer.mapHudState,key);});
      play.append(button);buttons.set(key,button);
    }
    const label=(d.visible?'Hide map':'Show map')+(d.label?' for '+d.label:'');
    if(button.getAttribute('aria-label')!==label){button.setAttribute('aria-label',label);button.setAttribute('aria-expanded',String(d.visible));button.title=label+' (M / D-pad Down)';}
    // The compact view must visibly advertise the expand action, even
    // on handheld; the former quiet badge hid the only Map button.
    button.classList.remove('handheld-quiet-map');
    const text=d.visible?'−':d.portrait?'+':'Map';if(button.textContent!==text)button.textContent=text;
    const touch=doc.body.classList.contains('touch-input-playing')||doc.body.classList.contains('portrait-web-game')||doc.defaultView?.matchMedia?.('(pointer: coarse)').matches;const width=d.portrait?32:d.visible?(touch?44:36):48,height=d.portrait?30:d.radar?(touch?30:25):touch?44:36;
    const {left,top}=mapHudButtonPosition(view,d,sx,sy,width,height);
    const pos=Math.round(left)+':'+Math.round(top)+':'+width+':'+height;
    if(button.dataset.pos!==pos){button.dataset.pos=pos;button.style.left=Math.round(left)+'px';button.style.top=Math.round(top)+'px';button.style.width=width+'px';button.style.height=height+'px';}
  }
}

