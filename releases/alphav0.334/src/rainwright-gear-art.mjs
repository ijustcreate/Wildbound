import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {projectPoint} from './actor-projection.mjs';

// Broad material planes; no grain, dithering, or per-feather decoration.
const M={ink:'#1a2c34',shade:'#22434e',cloth:'#326e76',light:'#559a9b',jade:'#70b7a0',goldDark:'#785039',gold:'#bb8646',goldLight:'#e1b866',shine:'#f6dca0',eye:'#9aead1'};
const poly=(c,pts,color)=>pixelPolygon(c,pts.map(([x,y])=>({x,y})),color);
const line=(c,a,b,color,width=1)=>pixelLine(c,{x:a[0],y:a[1]},{x:b[0],y:b[1]},color,width);
function localPixels(output,anchor){
 const density=output.__humanoidDetail?2:1,x=Math.round(anchor.x*density)/density,y=Math.round(anchor.y*density)/density;
 return {__humanoidDetail:output.__humanoidDetail,set fillStyle(v){output.fillStyle=v;},get fillStyle(){return output.fillStyle;},fillRect(px,py,w,h){output.fillRect(px+x,py+y,w,h);}};
}

export function drawRainwrightMask(c,h,d){
 // Rasterize around the pivot before translation, avoiding floating point
 // edge changes when the same diagonal mask moves across the world.
 c=localPixels(c,h);h={x:0,y:0};
 const back=d>=3&&d<=5,profile=d===2||d===6;
 const at=([x,y,z])=>{const p=projectPoint([x,y,z],d);return [h.x+p.x,h.y+p.y];};
 const face=(points,color)=>poly(c,points.map(at),color);
 const stroke=(a,b,color,width=1)=>line(c,at(a),at(b),color,width);
 // Rear fan has its own exposed tips; profiles keep a swept plume behind the mask.
 const plumeSides=[-1,1].sort((a,b)=>projectPoint([a*9,-3,6],d).depth-projectPoint([b*9,-3,6],d).depth);
 for(const s of plumeSides){
  face([[s*3,-2,2],[s*6,-3,9],[s*15,-3,13],[s*12,-3,8],[s*7,-2,3]],M.ink);
  face([[s*4,-3,3],[s*7,-4,8],[s*14,-4,12],[s*10,-4,7]],s===-1?M.jade:M.light);
  face([[s*3,-3,4],[s*3,-4,12],[s*9,-4,17],[s*10,-4,12],[s*6,-3,5]],M.ink);
  face([[s*4,-4,5],[s*4,-5,12],[s*8,-5,16],[s*8,-5,11]],s===-1?M.light:M.cloth);
  face([[s*4,-2,0],[s*11,-3,5],[s*16,-3,5],[s*13,-3,1],[s*6,-2,-2]],M.shade);
  stroke([s*7,-3,1],[s*14,-3,4],M.light);
 }
 face([[-2,-3,5],[-3,-4,15],[0,-4,18],[3,-4,15],[2,-3,5]],M.ink);
 face([[-1,-4,7],[-2,-5,15],[0,-5,17],[1,-5,14],[1,-4,7]],M.jade);
 // Wrapped hood volume under the separate solid brass faceplate.
 face([[-6,-2,6],[6,-2,6],[7,1,0],[5,2,-6],[-5,2,-6],[-7,1,0]],M.ink);
 if(back){
  face([[-5,-4,5],[4,-4,5],[5,-4,-4],[1,-5,-6],[-5,-4,-3]],M.shade);
  face([[-5,-4,5],[-2,-5,6],[-2,-5,-4],[-4,-4,-3]],M.cloth);
  face([[-6,-5,3],[6,-5,3],[6,-5,1],[-6,-5,1]],M.gold);
  stroke([0,-6,4],[0,-6,-5],M.goldDark,2);
  return true;
 }
 // Mask is a volume: cheek planes turn away, ridge projects forward.
 if(!profile){
 face([[-6,2,6],[6,2,6],[6,4,-1],[3,5,-4],[2,5,-8],[-2,5,-8],[-3,5,-4],[-6,4,-1]],M.goldDark);
 face([[-5,3,5],[0,5,6],[0,6,-6],[-2,5,-5],[-3,5,-1],[-5,4,0]],M.goldLight);
 face([[0,5,6],[5,3,5],[5,4,0],[3,5,-2],[1,6,-7],[0,6,-6]],M.gold);
 }
 if(!profile){
  face([[-5,6,2],[-1,7,1],[-1,7,-2],[-4,6,-1]],M.ink);
  face([[1,7,1],[5,6,2],[4,6,-1],[1,7,-2]],M.ink);
  stroke([-4,7,.5],[-2,8,0],M.eye,.7);stroke([2,8,0],[4,7,.5],M.eye,.7);
 }else{
  // A single inset eye and a forward beak; no front mask pasted on the profile.
  const s=d===2?-1:1;
  poly(c,[[h.x+s*2,h.y-4],[h.x+s*6,h.y-3],[h.x+s*8,h.y+1],[h.x+s*5,h.y],[h.x+s*5,h.y+6],[h.x+s*3,h.y+4]],M.gold);
  line(c,[h.x+s*3,h.y-1],[h.x+s*5,h.y-1],M.ink,2);
  line(c,[h.x+s*4,h.y-1],[h.x+s*5,h.y-1],M.eye,.7);
 }
 stroke([0,6,4],[0,7,-6],M.shine,.8);
 for(const [x,z]of [[-4,10],[0,14],[4,11]]){
  face([[x-1,3,5],[x+1,3,5],[x+1,2,z],[x-1,2,z]],M.goldDark);
  stroke([x,3,6],[x,3,z-1],M.goldLight,1);
 }
 const eye=at([0,6,6]);line(c,eye,eye,M.ink,4);line(c,eye,eye,M.goldLight,2.5);line(c,eye,eye,M.eye,1);
 for(const s of [-1,1]){stroke([s*6,2,0],[s*6,2,-5],M.goldDark,2);stroke([s*6,3,-1],[s*6,3,-4],M.goldLight,1);}
 return true;
}

export function drawRainwrightMantle(c,a,d,side){
 c=localPixels(c,a);a={x:0,y:0};
 const rear=d>=3&&d<=5,profile=d===2||d===6;
 const s=(side==='L'?-1:1)*(rear?-1:1),width=profile?.65:1;
 const P=pts=>pts.map(([x,y])=>[a.x+x*s*width,a.y+y]);
 poly(c,P([[-3,1],[-2,-3],[1,-4],[5,-2],[8,3],[5,2],[6,7],[2,5],[2,9],[-2,6]]),M.ink);
 poly(c,P([[-2,0],[-1,-2],[1,-3],[4,-1],[6,2],[3,1],[4,5],[1,3],[1,6],[-1,4]]),rear?M.cloth:M.light);
 poly(c,P([[-2,1],[1,0],[2,4],[1,7],[-1,5]]),M.shade);
 line(c,...P([[-1,-2],[3,-1]]),M.jade,1);
 const pin=P([[0,0]])[0];line(c,pin,pin,M.goldDark,3);line(c,pin,pin,M.goldLight,1.5);
}

export function drawRainwrightLimb(c,id,a,d,side){
 c=localPixels(c,a);a={x:0,y:0};
 const rear=d>=3&&d<=5,profile=d===2||d===6;
 const at=points=>points.map(([x,y])=>[a.x+x,a.y+y]);
 if(id==='rainwright_sandals'){
  const toe=d===2?-2:d===6?2:0,w=profile?2.3:2;
  poly(c,at([[-w,-2],[w,-2],[w+toe,2],[w+toe-.5,3],[-w+toe-.5,3],[-w+toe-1,2]]),M.ink);
  poly(c,at([[-w+.6,-1],[w-.6,-1],[w+toe-.5,1.5],[-w+toe-.4,1.5]]),'#a17c59');
  line(c,...at([[-w+.4,-1],[w-.3,-1]]),M.goldDark,1);
  line(c,...at([[-w+toe,1],[w+toe-.5,1]]),M.gold,1);
  if(!rear)line(c,...at([[toe-.8,2],[toe+.7,2]]),'#c69b6b',1);
 }else{
  // Short wrist bindings leave the existing hand visible below the cuff.
  const s=side==='L'?-1:1;
  poly(c,at([[-2,-3],[2,-3],[2,0],[1,1],[-2,0]]),M.goldDark);
  line(c,...at([[-1.5,-3],[1.5,-3]]),M.goldLight,1);
  line(c,...at([[-1.5,-1],[1.5,-1]]),M.gold,1);
  line(c,...at([[s,-2],[s,-1]]),M.shine,1);
 }
}

export function drawRainwrightBodice(c,p,d){
 const rear=d>=3&&d<=5,side=d===2||d===6,ch=p.chest,hip=p.pelvis;
 const at=(t,x)=>[ch.x+(hip.x-ch.x)*t+x,ch.y+(hip.y-ch.y)*t],w=side?3.3:5.4;
 const panel=(pts,color)=>poly(c,pts.map(([t,x])=>at(t,x)),color);
 // True continuous torso through the waist, visible above both leg panels.
 // Full native torso silhouette sits beneath neck mask and pauldrons.
 panel([[.06,-w*.72],[.10,-w],[.36,-w],[.78,-w*.75],[1.13,-w*.84],[1.13,w*.84],[.78,w*.75],[.36,w],[.10,w],[.06,w*.72]],M.ink);
 panel([[.12,-w*.72],[.20,-w*.83],[.39,-w*.85],[.80,-w*.61],[1.06,-w*.65],[1.06,w*.65],[.80,w*.61],[.39,w*.85],[.20,w*.83],[.12,w*.72]],M.cloth);
 panel([[.18,-w*.72],[.23,-w*.25],[.7,-w*.13],[.84,-w*.63],[.40,-w*.77]],rear?M.shade:M.light);
 panel([[.2,w*.35],[.3,w*.75],[.76,w*.61],[1.02,w*.64],[.86,w*.15]],M.shade);
 panel([[.18,-w*.75],[.35,0],[.18,w*.75],[.30,w*.74],[.51,0],[.30,-w*.74]],rear?M.shade:M.goldDark);
 if(!rear){
  panel([[.20,-w*.71],[.38,0],[.20,w*.71],[.27,w*.68],[.48,0],[.27,-w*.68]],M.gold);
  const bead=at(.57,side?(d===2?-1:1):0);line(c,bead,bead,M.goldDark,3);line(c,bead,bead,M.goldLight,1.5);
 }else line(c,at(.19,0),at(.72,0),M.jade,1);
 panel([[.87,-w*.83],[.87,w*.83],[1.06,w*.78],[1.06,-w*.78]],M.goldDark);
 line(c,at(.92,-w*.7),at(.92,w*.7),M.gold,1);
}
export function drawRainwrightWrap(c,p,d){
 const side=d===2||d===6,rear=d>=3&&d<=5,a=p.pelvis;
 const width=side?3.6:5.3,hem=(p.kneeL.y+p.kneeR.y)/2+3;
 const bottom=Math.max(a.y+4,hem),drift=((p.kneeL.x+p.kneeR.x)/2-a.x)*.35;
 poly(c,[[a.x-width,a.y-1],[a.x+width,a.y-1],[a.x+width+drift+1,bottom],[a.x+1+drift,bottom-1],[a.x+drift,bottom-4],[a.x-1+drift,bottom],[a.x-width+drift-1,bottom-1]],M.ink);
 poly(c,[[a.x-width+.6,a.y],[a.x-.4,a.y],[a.x-1+drift,bottom-1],[a.x-width+drift,bottom-2]],rear?M.shade:M.cloth);
 poly(c,[[a.x+.5,a.y],[a.x+width-.6,a.y],[a.x+width+drift,bottom-1],[a.x+1+drift,bottom-2]],M.shade);
 if(!rear){line(c,[a.x-1,a.y],[a.x-1+drift,bottom-2],M.gold,1);line(c,[a.x-1+drift,bottom-2],[a.x-3+drift,bottom-2],M.gold,1);}
}

export function drawRainwrightStaff(c,hand,butt,tip,d){
 // R hand grip exact; stable direction-specific outward rake. The moving
 // hand still carries the staff through every channel and locomotion pose.
 const sign=d===2?1:d===6?-1:Math.cos(d*Math.PI/4)>=0?1:-1;
 const lenTop=Math.hypot(tip.x-hand.x,tip.y-hand.y)||23,lenBottom=Math.hypot(butt.x-hand.x,butt.y-hand.y)||7;
 const angle=.18*sign,ux=Math.sin(angle),uy=-Math.cos(angle);
 tip={x:hand.x+ux*lenTop,y:hand.y+uy*lenTop};butt={x:hand.x-ux*lenBottom,y:hand.y-uy*lenBottom};
 const dx=tip.x-butt.x,dy=tip.y-butt.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
 const along=(u,v)=>[tip.x+nx*u+dx/len*v,tip.y+ny*u+dy/len*v];
 line(c,[butt.x,butt.y],[tip.x,tip.y],M.ink,3);
 line(c,[butt.x-.5,butt.y],[tip.x-.5,tip.y],M.gold,1.4);
 const width=d===2||d===6?2.5:d%2?4:5.5,ring=[];
 for(let i=0;i<12;i++){const a=i*Math.PI/6;ring.push(along(Math.cos(a)*width,5+Math.sin(a)*5.5));}
 for(let i=0;i<12;i++)line(c,ring[i],ring[(i+1)%12],M.ink,3);
 for(let i=0;i<12;i++)line(c,ring[i],ring[(i+1)%12],i>5?M.goldLight:M.gold,1.4);
 line(c,along(-width+1,5),along(width-1,5),M.gold,.8);
 line(c,along(0,1),along(0,9),M.gold,.8);
 line(c,along(0,5),along(0,5),M.ink,3);line(c,along(0,5),along(0,5),M.eye,1.5);
 for(const u of [-width,width]){line(c,along(u,2),along(u,-3),M.goldDark,.8);line(c,along(u,-3),along(u,-3),M.goldLight,1.5);}
 line(c,[hand.x-nx,hand.y-ny],[hand.x+nx,hand.y+ny],M.goldLight,1);
}
