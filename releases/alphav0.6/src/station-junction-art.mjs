import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';

export const JUNCTION_SIGN=Object.freeze({
 A:Object.freeze({line:'MAINLAND',ink:'#263c33',body:'#536e52',edge:'#a6ab71',text:'#faf0c6'}),
 B:Object.freeze({line:'NORTHERN',ink:'#243746',body:'#4b6b80',edge:'#91afba',text:'#e2f4ed'}),
});
const block=(c,x,y,w,h,color)=>{
 c.fillStyle=color;
 c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
};
const ink=(c,points,color)=>pixelPolygon(c,points,color);
const vertices=points=>points.map(([x,y])=>({x,y}));

function closestSample(samples,x){
 return samples.reduce((closest,current)=>Math.abs(current.far.x-x)<Math.abs(closest.far.x-x)?current:closest);
}

function walkway(from,to,halfWidth){
 const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy)||1;
 const nx=-dy/length*halfWidth,ny=dx/length*halfWidth;
 return [
  {x:from.x+nx,y:from.y+ny},{x:to.x+nx,y:to.y+ny},
  {x:to.x-nx,y:to.y-ny},{x:from.x-nx,y:from.y-ny},
 ];
}

export function junctionTransferLayout(a,b,mainlandSamples,northSamples){
 const eastOfHall=a.x+a.w/2+165;
 const mainland=closestSample(mainlandSamples,eastOfHall).far;
 const northern=closestSample(northSamples,eastOfHall).far;
 const boothRow=closestSample(northSamples,b.platformX-275);
 const booth={x:Math.round(boothRow.far.x),y:Math.round(boothRow.far.y-9)};
 const shelterRow=closestSample(northSamples,b.platformX+96);
 const shelter={x:Math.round(shelterRow.far.x),y:Math.round(shelterRow.far.y-5)};
 const ways=[];
 const pad=(x,y)=>vertices([[x-44,y-9],[x+43,y-9],[x+53,y+13],[x+45,y+51],[x-45,y+51],[x-52,y+16]]);
 ways.push(walkway(northern,mainland,28),pad(booth.x,booth.y),pad(shelter.x,shelter.y));
 return {booth,shelter,ways,mainland,northern};
}

export function junctionPlatformMarker(station,samples){
 if(!station.platform)return null;
 const target=station.platformX+(station.platform==='A'?180:210);
 const row=closestSample(samples,target),near=row.near,far=row.far;
 return {x:near.x*.24+far.x*.76,y:near.y*.24+far.y*.76,platform:station.platform};
}

function boltedPlate(c,x,y,label,style){
 const width=Math.max(67,pixelChatTextWidth(label)+13),left=x-Math.ceil(width/2);
 block(c,left-2,y-2,width+4,17,'#2c2d30');
 block(c,left,y,width,13,style.body);
 block(c,left,y,width,1,style.edge);
 block(c,left+1,y+12,width-2,1,style.ink);
 drawPixelChatText(c,label,x-Math.floor(pixelChatTextWidth(label)/2),y+4,style.text);
 block(c,left+2,y+5,2,2,style.edge);
 block(c,left+width-4,y+5,2,2,style.edge);
}

export function drawJunctionPlatformMarker(c,p){
 const style=JUNCTION_SIGN[p.platform],{x,y}=p;
 ink(c,vertices([[x-20,y+2],[x-16,y-3],[x+13,y-4],[x+26,y+1],[x+22,y+6],[x-16,y+7]]),'#2c332e68');
 for(const offset of [-22,22]){
  block(c,x+offset-3,y-39,6,40,'#3a403b');
  block(c,x+offset-1,y-40,2,39,'#8e8571');
  block(c,x+offset-4,y-2,8,4,'#777469');
 }
 boltedPlate(c,x,y-38,'PLATFORM '+p.platform,style);
 const width=pixelChatTextWidth(style.line);
 block(c,x-width/2-5,y-23,width+10,11,style.ink);
 drawPixelChatText(c,style.line,x-Math.floor(width/2),y-20,style.text);
}

function drawPaving(c,points){
 ink(c,points,'#555b54');
 const [a,b,c1,d]=points;
 pixelLine(c,a,b,'#838377',2);
 pixelLine(c,c1??b,d??a,'#474d48',2);
 c.save();c.beginPath();
 for(const [i,p] of points.entries())i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);
 c.closePath();c.clip();
 const left=Math.floor(Math.min(...points.map(p=>p.x))/10)*10;
 const top=Math.floor(Math.min(...points.map(p=>p.y))/7)*7;
 const right=Math.ceil(Math.max(...points.map(p=>p.x))),bottom=Math.ceil(Math.max(...points.map(p=>p.y)));
 for(let y=top,row=0;y<bottom;y+=7,row++){
  block(c,left,y,right-left,1,'#4e554e');
  for(let x=left+(row%2)*8,col=0;x<right;x+=17,col++){
   block(c,x,y+1,1,6,'#4d544e');
   if((row+col)%3===0)block(c,x+2,y+2,7,1,'#77796a');
  }
 }
 c.restore();
}

export function drawJunctionConcourse(c,station,bounds){
 for(const polygon of station.transferGround||[]){
  if(bounds&&(polygon.every(point=>point.x<bounds.left)||polygon.every(point=>point.x>bounds.right)||
      polygon.every(point=>point.y<bounds.top)||polygon.every(point=>point.y>bounds.bottom)))continue;
  drawPaving(c,polygon);
 }
}

export function drawJunctionShelter(c,p){
 const {x,y}=p,style=JUNCTION_SIGN.B;
 ink(c,vertices([[x-49,y+2],[x-42,y-8],[x+45,y-9],[x+56,y+3],[x+38,y+9],[x-44,y+8]]),'#2b34345e');
 for(const dx of [-35,34]){
  block(c,x+dx-3,y-42,6,45,'#343d3c');
  block(c,x+dx-1,y-40,2,42,'#83908c');
  block(c,x+dx-5,y-1,10,4,'#6d7467');
 }
 block(c,x-23,y-13,46,10,'#503f37');
 block(c,x-25,y-14,50,4,'#9f805d');
 block(c,x-23,y-15,46,2,'#ba9a70');
 block(c,x-20,y-8,3,9,'#433d35');block(c,x+18,y-8,3,9,'#433d35');
 ink(c,vertices([[x-46,y-38],[x-38,y-48],[x-27,y-57],[x+28,y-57],[x+42,y-47],
  [x+48,y-37],[x+42,y-31],[x-43,y-31]]),style.ink);
 ink(c,vertices([[x-44,y-39],[x-36,y-48],[x-26,y-55],[x+26,y-55],[x+41,y-46],[x+45,y-39]]),style.body);
 for(const [dy,wide] of [[41,87],[45,78],[49,67],[53,57]]){
  block(c,x-wide/2,y-dy,wide,1,'#344d5c');
  for(let n=0;n<wide-6;n+=10)block(c,x-wide/2+n+2,y-dy-1,5,1,'#869c9e');
 }
 block(c,x-42,y-36,84,3,'#708995');
 const label='NORTHBOUND';
 const width=pixelChatTextWidth(label);
 block(c,x-width/2-5,y-36,width+10,10,style.ink);
 drawPixelChatText(c,label,x-Math.floor(width/2),y-33,style.text);
}
