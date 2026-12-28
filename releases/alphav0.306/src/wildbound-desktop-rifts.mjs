import { pixelLine, pixelPolygon } from './pixel-shapes.mjs';

const sides = ['left','right','top','bottom'];
const MAX_FRAME_BREACHES = 8;
const MAX_WORLD_RIFTS = 64;
export const DESKTOP_RIP_HALF = 26;
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
const vertical = side => side==='left'||side==='right';

export function desktopEdgePoint(frame, side, offset) {
  return vertical(side) ? {x:frame.x+(side==='right'?frame.width:0),y:frame.y+frame.height*offset} :
    {x:frame.x+frame.width*offset,y:frame.y+(side==='bottom'?frame.height:0)};
}

export function desktopBreachAt(breaches, frame, contact) {
  return breaches.find(breach => {
    if (breach.side!==contact.side) return false;
    const point=desktopEdgePoint(frame,breach.side,breach.offset);
    return Math.hypot(contact.x-point.x,contact.y-point.y)<=DESKTOP_RIP_HALF;
  });
}

export function strikeDesktopBreach(breaches, frame, contact, owner, time, openRift) {
  const existing=desktopBreachAt(breaches,frame,contact);
  if (existing?.open) return existing;
  if (existing) {
    const rift=openRift(existing);
    if (rift) Object.assign(existing,{open:true,riftId:rift.id,openedAt:time,owner});
    existing.touchedAt=time;
    return existing;
  }
  const relative=vertical(contact.side)?(contact.y-frame.y)/frame.height:(contact.x-frame.x)/frame.width;
  const breach={side:contact.side,offset:clamp(relative,.01,.99),owner,touchedAt:time,open:false};
  if (breaches.length>=MAX_FRAME_BREACHES) {
    const at=breaches.findIndex(value=>!value.open||value.crossedAt!==undefined);
    if (at<0) return null;
    breaches.splice(at,1);
  }
  breaches.push(breach);
  return breach;
}

export function sanitizeDesktopRips(raw) {
  if (!Array.isArray(raw)) return [];
  const list=[];
  for (const value of raw.slice(-MAX_WORLD_RIFTS)) {
    if (!value||!Number.isFinite(value.x)||!Number.isFinite(value.y)||!Number.isFinite(value.returnX)||
        !Number.isFinite(value.returnY)||typeof value.id!=='string'||value.id.length>80||!sides.includes(value.side)) continue;
    list.push({id:value.id,x:value.x,y:value.y,returnX:value.returnX,returnY:value.returnY,side:value.side});
  }
  return list;
}

export function addDesktopWorldRift(train, spot, landing, side) {
  const active=train.desktopRips??=[];
  const existing=active.find(rift=>rift.side===side&&Math.hypot(spot.x-rift.x,spot.y-rift.y)<24);
  if(existing)return existing;
  const x=Math.round(spot.x),y=Math.round(spot.y);
  const rift={id:`nothing-${side}-${x}-${y}`,x,y,returnX:landing.x,returnY:landing.y,side};
  // Existing markers retain their location and direction. Keep a bounded set per world.
  if(active.length>=MAX_WORLD_RIFTS)active.shift();
  active.push(rift);
  return rift;
}

export function desktopWorldRiftAt(train, x, y) {
  return (train.desktopRips||[]).find(rift=>vertical(rift.side)
    ? Math.abs(x-rift.x)<9&&Math.abs(y-rift.y)<24
    : Math.abs(x-rift.x)<24&&Math.abs(y-rift.y)<9);
}

export function desktopBreachFrame(breach, frame) {
  return {...desktopEdgePoint(frame,breach.side,breach.offset),side:breach.side,
    progress:breach.open?1:.45,open:breach.open};
}

export function desktopBreachHole(breach, frame, content) {
  const point=desktopBreachFrame(breach,frame);
  const isVertical=vertical(breach.side),right=breach.side==='right',bottom=breach.side==='bottom';
  const mid=isVertical?point.y-content.y:point.x-content.x;
  const edge=isVertical?(right?content.width:0):(bottom?content.height:0);
  const sign=right||bottom?-1:1;
  return [[-25,0],[-19,7],[-11,11],[-3,8],[5,14],[15,10],[25,0]].map(([offset,depth])=>
    isVertical?[edge+depth*sign,mid+offset]:[mid+offset,edge+depth*sign]);
}

function paintRift(c,x,y,side,time,open) {
  const along=vertical(side), reach=open?24:16;
  const point=(u,v)=>({x:x+(along?v:u),y:y+(along?u:v)});
  const positions=[[-reach,0],[-reach*.72,-1],[-reach*.5,2],[-reach*.16,-2],[reach*.12,2],
    [reach*.37,-1],[reach*.62,2],[reach*.85,-2],[reach,0]];
  const traces=positions.map(([u,v])=>point(u,v));
  for(let i=1;i<traces.length;i++){
    if(open)pixelLine(c,traces[i-1],traces[i],'#75479b79',8);
    pixelLine(c,traces[i-1],traces[i],open?'#382748':'#30263b',open?4:3);
    pixelLine(c,traces[i-1],traces[i],open?'#bb73e5':'#b493ce',1);
  }
  if(!open){
    pixelLine(c,point(-8,-1),point(-14,-8),'#b493ce');
    pixelLine(c,point(5,1),point(11,8),'#b493ce');
    return;
  }
  for(let i=0;i<6;i++){
    const age=(time*.55+i/6)%1, at=point((i-2.5)*7,Math.round((i%2?1:-1)*(3+age*9)));
    c.globalAlpha=(1-age)*.74;
    pixelPolygon(c,[{x:at.x,y:at.y-1},{x:at.x+2,y:at.y},{x:at.x+1,y:at.y+2}], '#daa0f2');
  }
  c.globalAlpha=1;
}

export function drawDesktopBreach(c, breach, x, y, time) {
  c.save();paintRift(c,x,y,breach.side,time,breach.open);c.restore();
}

export function drawDesktopWorldRips(c, train, bounds) {
  for (const rift of train.desktopRips||[]) {
    if(rift.x+28<bounds.left||rift.x-28>bounds.right||rift.y+28<bounds.top||rift.y-28>bounds.bottom)continue;
    c.save();paintRift(c,rift.x,rift.y,rift.side,train.time,true);c.restore();
  }
}
