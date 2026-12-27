import {houseFloorZones} from './house-surfaces.mjs';
import {paintInteriorMaterial} from './interior-materials.mjs';
import {WALL_SECTION_SIZE} from './structure-destruction.mjs';
const floors=new WeakMap();
function floorKey(h){return JSON.stringify([h.floors,houseFloorZones(h)]);}
function garageWear(c,r){
 c.save();c.translate(r.x,r.y);
 const mark=(x,y,w,h,alpha)=>{c.globalAlpha=alpha;c.fillStyle='#312e29';c.fillRect(Math.round(x),y,w,h);};
 for(const offset of [-31,31])for(let i=0;i<62;i++){
  const y=46+3*i,x=124+offset+Math.sin(i*.07)*4;
  const fade=.095+.05*Math.sin(i*.38+offset);
  mark(x,y,8,3,fade);mark(x+1,y,2,2,fade);mark(x+5,y+1,2,2,fade);
  if(i>18)mark(x+Math.round((62-i)**2*.01),y,6,2,fade*.55);
 }
 for(const [x,y,r] of [[65,74,10],[140,155,12],[192,192,7],[176,51,4]]){
  for(let i=-r;i<=r;i++){
   const w=Math.round(Math.sqrt(r*r-i*i)*1.35+Math.sin(i*3.5)*2);
   mark(x-w,y+i,2*w+1,1,.19);if(w>6)mark(x-w+2,y+i,w,1,.11);
  }
  mark(x+16,y-7,3,3,.22);mark(x+21,y-9,2,1,.3);
 }
 c.restore();
}
function paintFloor(c,h){
 for(const r of h.floors||[])paintInteriorMaterial(c,r,r.material||'wood');
 c.save();c.beginPath();for(const r of h.floors||[])c.rect(r.x,r.y,r.w,r.h);c.clip();
 for(const r of houseFloorZones(h))paintInteriorMaterial(c,r,r.material);
 c.restore();
 for(const r of h.floors||[])if(r.garageBay)garageWear(c,r);
 for(const r of h.floors||[]){c.strokeStyle='#66523c';c.lineWidth=3;c.strokeRect(r.x+2,r.y+2,r.w-4,r.h-4);}
}
export function drawHouseFloor(c,h){
 if(!h?.floors?.length)return;
 const key=floorKey(h);let cached=floors.get(h);
 if(!cached||cached.key!==key){
  const x=Math.floor(Math.min(...h.floors.map(r=>r.x))),y=Math.floor(Math.min(...h.floors.map(r=>r.y)));
  const w=Math.min(1600,Math.ceil(Math.max(...h.floors.map(r=>r.x+r.w))-x)),height=Math.min(1600,Math.ceil(Math.max(...h.floors.map(r=>r.y+r.h))-y));
  if(typeof document==='undefined'){paintFloor(c,h,x,y,w,height);return;}
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=height;const cc=canvas.getContext('2d');cc.translate(-x,-y);paintFloor(cc,h,x,y,w,height);
  cached={key,canvas,x,y,w,height};floors.set(h,cached);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(cached.canvas,cached.x,cached.y);c.restore();
}
export const houseFloorCacheInfo=h=>{const cached=floors.get(h);return cached?{width:cached.w,height:cached.height}:null;};

function liveSpans(asset, horizontal) {
 const length = horizontal ? asset.w : asset.h;
 if (!asset.sectionDamage) return [[0, length]];
 const size = WALL_SECTION_SIZE, columns = Math.ceil(asset.w / size), rows = Math.ceil(asset.h / size);
 const spans = [];
 for (let at = 0; at < length; at += size) {
  const index = at / size;
  const cell = horizontal ? (rows - 1) * columns + index : index * columns + columns - 1;
  if (asset.sectionDamage[cell]?.broken) continue;
  const end = Math.min(length, at + size);
  if (spans.at(-1)?.[1] === at) spans.at(-1)[1] = end;
  else spans.push([at, end]);
 }
 return spans;
}

const wood = { outline: '#49392c', shade: '#684c35', base: '#9c744b', rail: '#bb9060', light: '#d6ac73' };
const iron = { outline: '#273839', base: '#4b6261', light: '#83938a', edge: '#b4b8a0' };

function crackedOffsets(asset, horizontal) {
 if (!asset.sectionDamage) return [];
 const columns = Math.ceil(asset.w / WALL_SECTION_SIZE), length = horizontal ? asset.w : asset.h;
 return Object.entries(asset.sectionDamage).flatMap(([index, record]) => {
  if (record.broken || record.damage < (asset.kind==='fence'&&asset.courtKey?20:40)) return [];
  const indexAlong = horizontal ? index % columns : Math.floor(index / columns);
  return [Math.min(length - 4, (indexAlong + .5) * WALL_SECTION_SIZE)];
 });
}

function fill(c, color, x, y, width, height) {
 if (width <= 0 || height <= 0) return;
 c.fillStyle = color;
 c.fillRect(x, y, width, height);
}

function shape(c, points, color) {
 c.fillStyle = color;
 c.beginPath();
 for (const [i, [x, y]] of points.entries()) {
  if (i) c.lineTo(x, y);
  else c.moveTo(x, y);
 }
 c.closePath();
 c.fill();
}

function leafCracks(c, cracks, bottom, height) {
 for (const at of cracks) shape(c, [[at + 2, bottom + height - 2], [at - 2, bottom + height * .6],
  [at + 1, bottom + height * .4], [at - 3, bottom + 3], [at + 3, bottom + height * .4],
  [at, bottom + height * .6], [at + 3, bottom + height - 2]], '#553e32');
}

function closedAxis(b) {
 const horizontal = b.w >= b.h;
 return { horizontal, length: horizontal ? b.w : b.h, x: horizontal ? b.x : b.x + b.w / 2,
  y: horizontal ? b.y + b.h - 4 : b.y, angle: horizontal ? 0 : Math.PI / 2 };
}

function plane(c, x, y, angle, a, b, depth, height, color) {
 if (b <= a) return;
 const dx = Math.cos(angle), dy = Math.sin(angle), nx = -dy * depth, ny = dx * depth;
 const ax = Math.round(x + dx * a), bx = Math.round(x + dx * b);
 const ay = Math.round(y + dy * a - height), by = Math.round(y + dy * b - height);
 shape(c, [[ax, ay], [bx, by], [Math.round(bx + nx), Math.round(by + ny)], [Math.round(ax + nx), Math.round(ay + ny)]], color);
}

function face(c, x, y, angle, paint) {
 const dx = Math.cos(angle), dy = Math.sin(angle);
 if (Math.abs(dx) < .01) return;
 c.save();
 c.transform(dx, dy, 0, -1, x, y);
 paint(c);
 c.restore();
}

function post(c, x, y, height = 25, width = 7) {
 const left = Math.round(x - width / 2), base = Math.round(y), top = base - height;
 fill(c, '#25302969', left + 3, base - 2, width + 3, 4);
 fill(c, wood.outline, left, top, width, height + 2);
 fill(c, wood.base, left + 1, top + 4, width - 3, height - 5);
 fill(c, wood.rail, left + 1, top + 5, 1, height - 7);
 fill(c, wood.shade, left + width - 3, top + 3, 2, height - 2);
 fill(c, wood.rail, left - 1, top, width + 2, 3);
 fill(c, wood.light, left, top - 1, width, 2);
}

function fence(c, b, groundShadow) {
 const axis = closedAxis(b), {horizontal, x, y, angle} = axis;
 const cracks = crackedOffsets(b, horizontal);
 for (const [start, end] of liveSpans(b, horizontal)) {
  if (groundShadow) fill(c, '#19232466', b.x + (horizontal ? start : 0) + 3,
   b.y + (horizontal ? 0 : start) + 5, horizontal ? end - start : b.w, horizontal ? b.h : end - start);
  if (horizontal) {
   face(c, x, y, angle, pen => {
    for (let at = start + 2; at < end - 1; at += 9) {
     const width = Math.min(7, end - at - 1), height = 21 + (Math.floor(at / 9) % 3 === 0 ? 1 : 0);
     fill(pen, wood.outline, at, 0, width, height);
     fill(pen, wood.base, at + 1, 2, width - 2, height - 4);
     fill(pen, wood.light, at + 2, height - 3, width - 3, 2);
    }
    for (const z of [5, 14]) {
     fill(pen, wood.outline, start, z, end - start, 4);
     fill(pen, wood.rail, start + 1, z + 2, end - start - 2, 1);
    }
    leafCracks(pen, cracks.filter(at => at > start + 4 && at < end - 4), 1, 20);
   });
   for (let at = start + 4; at < end - 3; at += 55) post(c, x + at, y, 25);
   if (end - start >= 16) post(c, x + end - 4, y, 25);
  } else {
   const w = Math.min(10, b.w - 2), left = x - w / 2;
   fill(c, wood.outline, left, y + start - 17, w, end - start + 17);
   fill(c, wood.base, left + 1, y + start - 17, w - 4, end - start + 16);
   fill(c, wood.light, left + 2, y + start - 17, 1, end - start + 10);
   for (let at = start - 11; at < end - 1; at += 9) {
    fill(c, wood.shade, left + 1, y + at, w - 3, 1);
   }
   for (const at of cracks) if (at > start + 4 && at < end - 4) fill(c, '#553e32', left + 2, y + at - 8, w - 4, 2);
   for (let at = start + 3; at < end - 2; at += 55) post(c, x, y + at, 25);
   if (end - start >= 16) post(c, x, y + end - 4, 25);
  }
 }
}

export const isVerticalHouseFence=asset=>asset.kind==='fence'&&asset.h>asset.w;

export function houseFenceBands(fence){
 const bands=[];
 for(let top=fence.y-28;top<fence.y+fence.h+9;top+=12)
  bands.push({top,bottom:top+12,depth:Math.min(fence.y+fence.h,Math.max(fence.y,top+21))});
 return bands;
}

export function drawHouseFenceBand(c,fence,band,options){
 c.save();c.beginPath();c.rect(fence.x-14,band.top,fence.w+28,band.bottom-band.top);c.clip();
 drawHouseWall(c,fence,options);c.restore();
}

export function drawHouseWall(c,b,{groundShadow=true}={}){
 const {x,y,w,h}=b,horizontal=w>h;c.save();
 if(b.kind==='fence'){
  if(!b.destroyed)fence(c,b,groundShadow);
  c.restore();return;
 }
 if(groundShadow){c.fillStyle='#19232466';c.fillRect(x+3,y+5,w,h+3);}
 c.fillStyle='#817e67';c.fillRect(x,y,w,h);
 paintInteriorMaterial(c,{x:x+1,y:y+1,w:w-2,h:h-3},'masonry',
   ['#a49678','#baac8e','#c8ba98','#d7c9a7','#efe0b5','#a19376']);
 c.fillStyle='#f0e2b8';c.fillRect(x+2,y+1,Math.max(1,w-4),1);
 c.fillStyle='#675943';c.fillRect(x+1,y+h-3,w-2,2);
 // A warm timber sill caps the pale stone. Its shadow sits below the lip.
 if(horizontal){
  fill(c,'#594938',x,y+h-6,w,5);
  fill(c,'#9f7957',x+1,y+h-6,w-2,2);
  fill(c,'#dbbe8d',x+2,y+h-7,w-4,1);
  for(let at=23;at<w-5;at+=43)fill(c,'#76583f',x+at,y+h-5,2,3);
 }else{
  fill(c,'#75664f',x+w-5,y+2,4,h-4);
  fill(c,'#c6ac80',x+w-6,y+2,1,h-4);
 }
 const length=horizontal?w:h;
 for(const end of [0,Math.max(0,length-5)]){
   const px=x+(horizontal?end:0),py=y+(horizontal?0:end);
   c.fillStyle='#725235';c.fillRect(px,py,horizontal?5:w,horizontal?h:5);
   c.fillStyle='#ba9460';c.fillRect(px+1,py+1,horizontal?2:Math.max(1,w-3),horizontal?Math.max(1,h-3):2);
 }
 c.restore();
}
function woodLeaf(c, x, y, angle, spans, width, height, gate, cracks) {
 face(c, x, y, angle, pen => {
  pen.beginPath();
  for (const [start, end] of spans) pen.rect(start, 0, end - start, height + 1);
  pen.clip();
  if (gate) {
   for (let at = 0; at < width; at += 9) {
    const board = Math.min(7, width - at);
    fill(pen, wood.outline, at, 2, board, height - 1);
    fill(pen, wood.base, at + 1, 3, board - 2, height - 5);
    fill(pen, wood.light, at + 1, height - 3, board - 2, 2);
   }
   for (const z of [6, height - 9]) {
    fill(pen, wood.outline, 0, z - 1, width, 5);
    fill(pen, wood.rail, 1, z + 1, width - 2, 2);
   }
   shape(pen, [[1, 8], [5, 8], [width - 2, height - 7], [width - 6, height - 7]], wood.shade);
  } else {
   fill(pen, wood.outline, 0, 1, width, height);
   fill(pen, wood.base, 2, 3, width - 4, height - 4);
   const panelWidth = (width - 18) / 2;
   for (const panelX of [6, width / 2 + 3]) {
    for (const [bottom, size] of [[5, height * .28], [height * .44, height * .40]]) {
     fill(pen, wood.shade, panelX, bottom, panelWidth, size);
     fill(pen, '#8a6442', panelX + 2, bottom + 2, panelWidth - 4, size - 4);
     fill(pen, wood.rail, panelX, bottom + size - 1, panelWidth, 1);
     fill(pen, '#785638', panelX + panelWidth - 3, bottom + 3, 1, size - 6);
    }
   }
   fill(pen, wood.light, 2, height - 2, width - 4, 1);
  }
  for (const z of [6, height - 9]) {
   fill(pen, '#302d28', 1, z, Math.min(10, width / 3), 4);
   fill(pen, '#9a9477', 3, z + 1, 2, 2);
  }
  fill(pen, '#514132', width - 9, height * .44, 7, 4);
  fill(pen, '#cfaa64', width - 7, height * .44 + 1, 4, 2);
  leafCracks(pen, cracks, 2, height - 3);
 });
 for (const [start, end] of spans) {
  if (!gate) plane(c, x, y, angle, start, end, -3, height + 1, wood.rail);
  if(!gate&&Math.sin(angle)>.7){
   // Give the swinging leaf a solid latch edge from sill to top rail.
   const u=Math.round(x+Math.cos(angle)*end),v=Math.round(y+Math.sin(angle)*end);
   fill(c,wood.outline,u-1,v-height-1,5,height+1);
   fill(c,wood.shade,u,v-height,3,height-1);
   fill(c,wood.rail,u+2,v-height,1,height-2);
   fill(c,wood.light,u,v-height,3,1);
   if(end===width){
    const latch=v-Math.round(height*.46);
    fill(c,'#503b28',u-3,latch-2,5,6);
    fill(c,'#d4a859',u-4,latch,5,3);
    fill(c,'#ffe0a0',u-4,latch,3,1);
   }
  }
  if (Math.abs(Math.cos(angle)) < .25) {
   plane(c, x, y, angle, start, end, -3, 8, wood.shade);
   plane(c, x, y, angle, start, end, -4, height - 4, wood.rail);
   plane(c, x, y, angle, Math.max(start, 2), Math.min(end, 9), -5, height - 4, iron.base);
   plane(c, x, y, angle, Math.max(start, width - 10), Math.min(end, width - 4), -6, height * .44, '#cfaa64');
  }
 }
}

function garagePanel(c, axis, spans, progress, height, cracks) {
 const {x, y, angle, length} = axis, raised = Math.floor(progress * (height - 5));
 face(c, x, y, angle, pen => {
  if (progress === 1) return;
  pen.beginPath();
  for (const [start, end] of spans) {
   const left = Math.max(start, 5), right = Math.min(end, length - 5);
   if (right > left) pen.rect(left, 0, right - left, height - 2);
  }
  pen.clip();
  fill(pen, iron.outline, 4, raised + 1, length - 8, height);
  for (let z = raised + 3; z < height; z += 7) {
   fill(pen, iron.base, 5, z, length - 10, 5);
   fill(pen, iron.light, 6, z + 4, length - 12, 1);
  }
  fill(pen, iron.edge, length / 2 - 8, raised + 4, 16, 2);
  leafCracks(pen, cracks, raised + 1, height - 2);
 });
}

export function drawHouseDoor(c,d,{progress=Number(!!d.open)}={}){
 if(d.destroyed)return;
 const axis=closedAxis(d),{horizontal,length,x,y,angle}=axis;
 const spans=liveSpans(d,horizontal),cracks=crackedOffsets(d,horizontal),gate=d.kind==='gate',garage=d.kind==='garage';
 const height=gate?24:garage?40:36, inset=Math.min(5,length/4);
 const endPoint=along=>[x+Math.cos(angle)*along,y+Math.sin(angle)*along];
 c.save();
 plane(c,x,y,angle,0,length,horizontal?-9:8,1,'#5b5545');
 plane(c,x,y,angle,inset,length-inset,horizontal?-5:5,1,'#a69672');
 if(garage)garagePanel(c,axis,spans,progress,height,cracks);
 else {
  const double=gate||length>=80;
  const pivots=double?[[inset,length/2-1],[length-inset,length/2+1]]:[[inset,length-inset]];
  for(const [start,end]of pivots){
   const reverse=end<start,width=Math.abs(end-start),[originX,originY]=endPoint(start);
   const yaw=angle+(reverse?Math.PI:0)+(reverse?-1:1)*progress*(gate?1.42:horizontal?1.26:1.5);
   const visible=spans.flatMap(([a,b])=>{
    const low=Math.max(a,Math.min(start,end)),high=Math.min(b,Math.max(start,end));
    return high>low?[reverse?[start-high,start-low]:[low-start,high-start]]:[];
   });
   const leafDamage=cracks.map(at=>reverse?start-at:at-start).filter(at=>at>2&&at<width-3);
   woodLeaf(c,originX,originY,yaw,visible,width,height-2,gate,leafDamage);
  }
 }
 if(!gate){
  face(c,x,y,angle,pen=>{
   fill(pen,wood.outline,0,height-4,length,7);
   fill(pen,wood.base,1,height-2,length-2,4);
   fill(pen,wood.light,2,height+1,length-4,1);
  });
  plane(c,x,y,angle,0,length,-5,height+3,wood.rail);
 }
 for(const at of [inset/2,length-inset/2])post(c,...endPoint(at),height+1,gate?9:7);
 c.restore();
}
