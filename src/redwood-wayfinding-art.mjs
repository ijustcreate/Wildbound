import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {REDWOOD_HEIGHTS,REDWOOD_HOLLOWS,REDWOOD_SPANS,redwoodBridgeThresholds,redwoodDockingDeck} from './redwood-layout.mjs';

const mainLandings=[[],['first-hollow','feather-bend','bend-hollow'],['bend-upper','split-oak','third-hollow'],
 ['third-upper','bridge-turn','village'],['crown-top','crown-outlook']];
const routes=new WeakMap();
const frame='#372b27',wood='#795539',worn='#aa7950';
const amber={edge:'#8a542d',metal:'#c39451',glass:'#f4ad55',lit:'#ffe0a2',spill:'#f3ab6544'};
const teal={edge:'#426058',metal:'#6e8c77',glass:'#74b6a7',lit:'#b7dfc1'};
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const line=(c,color,[x,y],[u,v],width=1)=>pixelLine(c,{x,y},{x:u,y:v},color,width);
const polygon=(c,color,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);

export function redwoodWayfinding(span){
 let route=routes.get(span);
 if(route)return route;
 const a=redwoodDockingDeck(span,0),b=redwoodDockingDeck(span,1);
 const order=mainLandings[span.tier],start=order.indexOf(a?.id),end=order.indexOf(b?.id);
 const main=start>=0&&end>=0&&Math.abs(start-end)===1;
 route={a,b,main,forward:!main||start<end};routes.set(span,route);return route;
}

function lantern(c,x,y,main,time){
 const height=main?14:6,palette=main?amber:teal,base=main?6:4;
 rect(c,'#30272065',x-4,y-1,8,3);
 rect(c,frame,x-3,y-height,6,height+1);
 rect(c,wood,x-2,y-height+1,4,height-2);
 rect(c,worn,x-2,y-height+2,1,height-4);
 if(main&&Math.sin(time*15+x*.19)>.3){
  rect(c,palette.spill,x-6,y-height-6,12,8);rect(c,palette.spill,x-4,y-height-2,8,4);
 }
 polygon(c,frame,[[x-4,y-height-2],[x-4,y-height-7],[x-2,y-height-10],
  [x+2,y-height-10],[x+4,y-height-7],[x+4,y-height-2],[x+2,y-height],[x-2,y-height]]);
 rect(c,palette.metal,x-3,y-height-7,6,base);
 rect(c,palette.glass,x-2,y-height-7,4,base-1);
 rect(c,palette.lit,x-1,y-height-6,2,Math.max(2,base-3));
 rect(c,palette.edge,x-3,y-height-8,6,1);
 rect(c,palette.metal,x-1,y-height-11,2,2);
 rect(c,palette.edge,x-3,y-height-2,6,2);
}

function markArrow(c,point,main){
 const palette=main?amber:teal;
 polygon(c,frame,[point(-6,-5),point(7,-5),point(7,5),point(-6,5)]);
 polygon(c,wood,[point(-5,-4),point(5,-4),point(5,4),point(-5,4)]);
 for(const u of [-2,2]){
  line(c,palette.metal,point(u-2,-2.5),point(u,0));
  line(c,palette.lit,point(u,0),point(u-2,2.5));
 }
}

function onSpan(span,t,w=0){
 const {a,b,length,tier}=span,dx=(b.x-a.x)/length,dy=(b.y-a.y)/length;
 return [a.x+dx*t*length-dy*w,a.y+dy*t*length+dx*w-REDWOOD_HEIGHTS[tier]];
}

export function drawRedwoodSpanWayfinding(c,span,viewTier,time){
 const route=redwoodWayfinding(span);
 if(viewTier!==span.tier&&viewTier!==0)return;
 const [start,end]=redwoodBridgeThresholds(span),length=(end-start)*span.length;
 if(length<3)return;
 const along=(t,w=0)=>onSpan(span,start+t*(end-start),w);
 c.save();
 if(viewTier===0)c.globalAlpha*=span.tier===1?.8:.40;
 // Both ends visibly dock into the landing with paired threshold caps.
 for(const t of [0,1]){
  const edge=span.width*.78,offset=Math.min(.13,7/length),inside=t?1-offset:offset;
  polygon(c,route.main?'#b59464':'#887a60',[along(t,-edge),along(inside,-edge),along(inside,edge),along(t,edge)]);
  line(c,frame,along(t,-edge),along(t,edge),2);line(c,'#d9bb84',along(inside,-edge),along(inside,edge),1);
 }
 if(route.main){
  const edge=span.width*(span.kind==='bridge'?.88:.77);
  // Pegged edge beams connect the amber lamps even on an unplanked bough.
  for(const side of [-edge,edge]){
   line(c,frame,along(.02,side),along(.98,side),3);
   line(c,worn,along(.02,side-1),along(.98,side-1));
  }
  if(span.kind==='branch'){
   const steps=Math.max(1,Math.round(length/10)),w=edge-1;
   for(let i=0;i<steps;i++){
    const t=i/steps,u=(i+.86)/steps,n=i%2?-.35:.15;
    polygon(c,i%3===2?'#a57951':'#92704a',[along(t,-w),along(u,-w),along(u,w),along(t,w)]);
    line(c,'#ba9667',along(t,-w+2),along(t,edge-2));
    line(c,'#765738',along(t+.035,n*edge),along(u,n*edge+2));
   }
  }
  for(const t of length>46?[.14,.86]:[.32,.68])lantern(c,...along(t,(t<.5?-1:1)*(edge-2)),true,time);
 }else{
  const side=span.width*.72;
  lantern(c,...along(.26,side),false,time);
  if(length>=46)lantern(c,...along(.78,side),false,time);
 }
 c.restore();
}

export function drawRedwoodLandingWayfinding(c,deck,viewTier,time){
 if(viewTier!==deck.tier)return;
 for(const span of REDWOOD_SPANS){
  if(span.tier!==deck.tier)continue;
  const route=redwoodWayfinding(span),from=route.forward?route.a:route.b,to=route.forward?route.b:route.a;
  const other=from===deck?to:to===deck?from:null;if(!other)continue;
  const dx=other.x-deck.x,dy=other.y-deck.y,dist=Math.hypot(dx,dy)||1;
  const vx=dx/dist,vy=dy/dist,radius=1/Math.hypot(vx/deck.rx,vy/deck.ry);
  const x=deck.x+vx*radius*.64,y=deck.y-REDWOOD_HEIGHTS[deck.tier]+vy*radius*.64;
  markArrow(c,(u,v)=>[x+vx*u-vy*v,y+vy*u+vx*v],route.main&&from===deck);
 }
 const climb=REDWOOD_HOLLOWS.find(link=>link.lower===deck.tier&&
   Math.hypot((link.a.x-deck.x)/deck.rx,(link.a.y-deck.y)/deck.ry)<.90);
 if(climb){
  const y=climb.a.y-REDWOOD_HEIGHTS[deck.tier]+9;
  lantern(c,climb.a.x-15,y,true,time);lantern(c,climb.a.x+15,y,true,time);
 }
}

export function drawRedwoodClimbMarker(c,link,viewTier,time){
 const up=viewTier===link.lower,mouth=up?link.a:link.b,x=mouth.x,y=mouth.y-REDWOOD_HEIGHTS[viewTier];
 c.save();
 polygon(c,'#332720',[[x-14,y+4],[x-12,y-19],[x-7,y-26],[x+7,y-26],[x+12,y-19],[x+14,y+4]]);
 polygon(c,'#242321',[[x-9,y+1],[x-8,y-18],[x-4,y-22],[x+4,y-22],[x+8,y-18],[x+9,y+1]]);
 for(const dx of [-8,8]){line(c,'#a7784e',[x+dx,y+1],[x+dx,y-20],3);line(c,'#e1ba79',[x+dx-1,y],[x+dx-1,y-19]);}
 for(let k=0;k<5;k++){const yy=y-k*4;line(c,'#d8ac6d',[x-7,yy],[x+7,yy],2);line(c,'#6c4d38',[x-7,yy+1],[x+7,yy+1]);}
 rect(c,'#403126',x-13,y+2,26,4);rect(c,'#bf9865',x-13,y+2,26,1);
 const dy=up?-1:1,ay=y+11;markArrow(c,(u,v)=>[x-v,ay+u*dy],true);
 lantern(c,x-18,y+3,true,time);lantern(c,x+18,y+3,true,time);c.restore();
}
