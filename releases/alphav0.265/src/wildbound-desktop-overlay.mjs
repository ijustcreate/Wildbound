import { pointInsideNothingShape } from './wildbound-desktop-traversal.mjs';
import {desktopPlatformAt,desktopRectContains,desktopWindowPlatforms} from './wildbound-desktop-platforms.mjs';
import {drawDesktopGhost,drawDesktopGhostLoot} from './wildbound-desktop-ghost-art.mjs';
import {drawDesktopBreach} from './wildbound-desktop-rifts.mjs';

const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const actorLayer = document.createElement('canvas');
actorLayer.width = actorLayer.height = 120;
const actorContext = actorLayer.getContext('2d');
const outlineLayer = document.createElement('canvas');
outlineLayer.width = outlineLayer.height = 120;
const outlineContext = outlineLayer.getContext('2d');
const overlay = globalThis.nothingOverlay;

let grips = [], protectedRects = [], pointer = null, hovered = null, drag = null;
let gripKey = '';

function gripAt(point) {
  if (!point || protectedRects.some(rect => desktopRectContains(rect, point.x, point.y))) return null;
  return grips.findLast(({x,y,width,height}) => point.x >= x - width && point.x <= x + width &&
    point.y >= y - height && point.y <= y + 4)?.playerId ?? null;
}

function updateHover() {
  if (drag) return;
  const playerId = gripAt(pointer);
  if (playerId === hovered) return;
  hovered = playerId;
  canvas.style.cursor = playerId === null ? '' : 'grab';
}

function pointerPoint(event) {
  return {x:event.clientX,y:event.clientY};
}

function releasePointer(phase, point) {
  const held = drag;
  drag = null;
  pointer = hovered = null;
  canvas.style.cursor = '';
  if (!held) return;
  if (phase) overlay.pointer({phase,playerId:held.playerId,...point});
  if (canvas.hasPointerCapture(held.pointerId)) canvas.releasePointerCapture(held.pointerId);
}

canvas.addEventListener('pointermove', event => {
  if (event.pointerType !== 'mouse') return;
  pointer = pointerPoint(event);
  if (drag?.pointerId === event.pointerId) {
    overlay.pointer({phase:'move', playerId:drag.playerId, ...pointer});
  } else updateHover();
});
canvas.addEventListener('pointerleave', () => {
  if (drag) return;
  pointer = null;
  updateHover();
});
canvas.addEventListener('pointerdown', event => {
  if (drag || event.pointerType !== 'mouse' || event.button !== 0) return;
  pointer = pointerPoint(event);
  updateHover();
  if (hovered === null) return;
  event.preventDefault();
  canvas.setPointerCapture(event.pointerId);
  drag = {playerId:hovered,pointerId:event.pointerId};
  canvas.style.cursor = 'grabbing';
  overlay.pointer({phase:'start', playerId:drag.playerId, ...pointer});
});
canvas.addEventListener('pointerup', event => {
  if (drag?.pointerId === event.pointerId) releasePointer('drop',pointerPoint(event));
});
for (const type of ['pointercancel','lostpointercapture']) {
  canvas.addEventListener(type, event => {
    if (drag?.pointerId === event.pointerId) releasePointer('cancel',pointerPoint(event));
  });
}
overlay.onCancelPointer(() => releasePointer(null));

function place(point, content, holes, platforms, frame) {
  const x = point.x - content.x;
  const y = point.y - content.y;
  if(desktopRectContains(frame||content,point.x,point.y))
    return holes.some(hole=>pointInsideNothingShape(hole,x,y))?'opening':'below';
  const above=desktopPlatformAt(platforms,point.x,point.y);
  return above&&above.id!==point.platformId&&(point.lift||point.height||0)<above.heightZ?'below':'desktop';
}

function drawOutline(context,x,y) {
  const {width,height}=outlineLayer;
  outlineContext.clearRect(0,0,width,height);
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) outlineContext.drawImage(actorLayer, dx, dy);
  outlineContext.globalCompositeOperation = 'source-in';
  outlineContext.fillStyle = '#adbdc9';
  outlineContext.fillRect(0,0,width,height);
  outlineContext.globalCompositeOperation = 'destination-out';
  outlineContext.drawImage(actorLayer, 0, 0);
  outlineContext.globalCompositeOperation = 'source-over';
  context.drawImage(outlineLayer,x,y);
}

function drawDesktopActor(actor, image, x, y, layer) {
  if (layer === 'below' && actor.occluded) return;
  const age = Math.max(0, actor.landingAge || 0);
  const lift=Math.round(Math.max(0,actor.lift||0));
  if (age < .42 && layer !== 'below') {
    ctx.save();
    ctx.globalAlpha = .48 * (1 - age / .42);
    ctx.strokeStyle = '#c9bfd2';
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 6 + age * 34, 2 + age * 14, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if(lift>0&&layer!=='below'){
    ctx.save();ctx.globalAlpha=Math.max(.1,.38-lift*.003);ctx.fillStyle='#19222c';
    ctx.fillRect(x-6,y,12,3);ctx.fillRect(x-3,y-1,6,5);ctx.restore();
  }
  y-=lift;
  const width=image?.width||120,height=image?.height||120;
  if(actorLayer.width!==width||actorLayer.height!==height){
    actorLayer.width=outlineLayer.width=width;
    actorLayer.height=outlineLayer.height=height;
  }
  actorContext.clearRect(0,0,width,height);
  if (image) actorContext.drawImage(image, 0, 0);
  const left=-(actor.anchorX??60),top=-(actor.anchorY??80);
  ctx.save();
  ctx.translate(x,y);
  const scale=actor.sizeFactor??1;
  ctx.scale(scale,scale);
  if (layer === 'below') {
    ctx.globalAlpha = .4;
    drawOutline(ctx,left,top);
  } else {
    ctx.globalAlpha = layer === 'opening' ? .79 : .96;
    if (layer === 'opening') ctx.filter = 'blur(.65px)';
    ctx.drawImage(actorLayer,left,top);
  }
  ctx.restore();
}

function drawDesktopShot(shot,x,y,layer){
  ctx.save();ctx.translate(x,y);ctx.rotate(shot.angle);
  ctx.globalAlpha=layer==='below'?.35:layer==='opening'?.8:1;
  ctx.fillStyle=shot.color;
  if(shot.kind==='magic'){
    ctx.fillRect(-12,-1,11,2);ctx.fillRect(-4,-3,7,6);ctx.fillStyle='#f9f6db';ctx.fillRect(-1,-2,3,3);
  }else if(shot.kind==='throw'){
    ctx.rotate(shot.age*18);ctx.fillRect(-6,-2,12,4);ctx.fillRect(1,-5,4,9);ctx.fillStyle='#f7dfad';ctx.fillRect(-4,-3,6,1);
  }else{
    const arrow=shot.kind==='arrow';
    ctx.fillRect(arrow?-18:-12,-1,arrow?19:14,2);
    if(arrow){ctx.fillStyle='#f4f1d6';ctx.fillRect(-1,-2,4,4);ctx.fillStyle='#8db0b1';ctx.fillRect(-18,-3,4,6);}
  }
  ctx.restore();
}

function drawDesktopImpact(impact,x,y,layer){
  const age=1-Math.max(0,Math.min(1,impact.life/.26)),extent=2+age*14;
  ctx.save();ctx.translate(x,y);ctx.rotate(impact.angle);
  ctx.globalAlpha=(1-age)*(layer==='below'?.35:.9);
  ctx.fillStyle=impact.color;
  for(let i=0;i<5;i++){
    const fan=(i-2)*.56;
    ctx.fillRect(Math.round(-Math.cos(fan)*extent),Math.round(Math.sin(fan)*extent),i%2?2:3,i%2?2:3);
  }
  if(age<.45){ctx.fillStyle='#f7f5e4';ctx.fillRect(-2,-2,4,4);}
  ctx.restore();
}

function drawDesktopItem(item, image, x, y, layer) {
  if (layer === 'below') return;
  ctx.save();
  if (item.dissolving) {
    ctx.fillStyle = '#ac99b9';
    ctx.globalAlpha = .28 * (1 - item.dissolving);
    for (let i = 0; i < 6; i++) {
      ctx.fillRect(x + Math.round((i - 2.5) * (1 + 2 * item.dissolving)), y - 2 - Math.round(item.dissolving * (i % 3 + 4)), 2, 2);
    }
  } else {
    ctx.fillStyle = '#14152878';
    ctx.fillRect(x - 5, y + 1, 10, 2);
    ctx.globalAlpha = layer === 'opening' ? .8 : 1;
    const toss = Math.max(0, 1 - item.age / .22);
    if (image) ctx.drawImage(image, x - 9, y - 14 - Math.round(10 * toss * (1 - toss)), 18, 18);
  }
  ctx.restore();
}

let serial = 0;
const stamps = new Map();
let windowLayout={windows:[]},windowKey='';

function loadStamp(source) {
  if (!source) return null;
  if (!stamps.has(source)) {
    const image = new Image();
    image.src = source;
    stamps.set(source, image.decode().then(() => image, () => null));
    if (stamps.size > 56) stamps.delete(stamps.keys().next().value);
  }
  return stamps.get(source);
}

overlay.onPaint(async ({bounds,actors,items,shots=[],impacts=[],ghosts=[],ghostLoot=[],breaches=[],
  content,holes=[],protectedRects:gameUI=[],windows=[],frame:gameFrame}) => {
  const frame = ++serial;
  const actorImages = await Promise.all(actors.map(actor => loadStamp(actor.stamp)));
  const itemImages = await Promise.all(items.map(item => loadStamp(item.stamp)));
  if (frame !== serial) return;
  const density = globalThis.devicePixelRatio || 1;
  const width = Math.round(innerWidth * density), height = Math.round(innerHeight * density);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  ctx.imageSmoothingEnabled = false;
  const key=JSON.stringify(windows);
  if(key!==windowKey){windowLayout={windows};windowKey=key;}
  const platforms=desktopWindowPlatforms(windowLayout);
  const pointLayer=point=>place(point,content,holes,platforms,gameFrame);
  const px=point=>Math.round(point.x-bounds.x),py=point=>Math.round(point.y-bounds.y);
  for(const [index,item] of items.entries())drawDesktopItem(item,itemImages[index],px(item),py(item),pointLayer(item));
  for(const loot of ghostLoot)drawDesktopGhostLoot(ctx,loot,px(loot),py(loot),pointLayer(loot));
  for(const shot of shots)drawDesktopShot(shot,px(shot),py(shot),pointLayer(shot));
  for(const ghost of ghosts)drawDesktopGhost(ctx,ghost,px(ghost),py(ghost),pointLayer(ghost));
  grips = [];
  for (const [index, actor] of actors.entries()) {
    if (actor.dragging) continue;
    const x = px(actor), y = py(actor), layer = pointLayer(actor);
    drawDesktopActor(actor,actorImages[index],x,y,layer);
    if (actor.controller && actorImages[index] && !(layer === 'below' && actor.occluded)) {
      const size = actor.gripSize || 48;
      grips.push({playerId:actor.playerId,x,y:y-Math.round(Math.max(0,actor.lift||0)),width:size*.36,height:size});
    }
  }
  for(const impact of impacts)drawDesktopImpact(impact,px(impact),py(impact),pointLayer(impact));
  for(const breach of breaches)drawDesktopBreach(ctx,breach,px(breach),py(breach),performance.now()/1000);
  for (const [index, actor] of actors.entries()) {
    if (actor.dragging) drawDesktopActor(actor,actorImages[index],px(actor),py(actor),'desktop');
  }
  protectedRects = gameUI.map(rect => ({ ...rect, x: rect.x + content.x - bounds.x, y: rect.y + content.y - bounds.y }));
  for (const rect of protectedRects) ctx.clearRect(rect.x, rect.y, rect.width, rect.height);
  const currentGrips = JSON.stringify([grips, protectedRects]);
  if (currentGrips !== gripKey) {
    gripKey = currentGrips;
    overlay.pointer({ phase: 'grips', grips, protectedRects });
  }
  updateHover();
});
