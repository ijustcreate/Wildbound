import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const polygon=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const mark=(c,x,y,xx,yy,color,width=1)=>pixelLine(c,{x,y},{x:xx,y:yy},color,width);

export function drawReedwatchBodice(c,p,d,style,m){
 const {chest,pelvis}=p,back=d>=3&&d<=5,side=d===2||d===6;
 const facing=Math.sin(d*Math.PI/4);
 const at=(t,x)=>[chest.x+(pelvis.x-chest.x)*t+x,chest.y+(pelvis.y-chest.y)*t];
 const w=side?2.5:4.5;
 const panel=(coords,color)=>polygon(c,coords.map(([t,x])=>at(t,x)),color);
 if(style==='cracked'){
  panel([[.12,-w],[.12,w],[.78,w*.7],[.93,0],[.78,-w*.7]],m.ink);
  panel([[.17,-w+.5],[.17,w-.5],[.71,w*.59],[.84,0],[.71,-w*.59]],back?m.dark:m.light);
  if(!back)panel([[.2,-1.9],[.2,-.65],[.46,1.1],[.63,.18],[.78,.86],[.7,-.55],[.48,.03]],'#863746');
  return;
 }
 if(style==='guard'){
  panel([[0,-w],[0,w],[.35,w-.5],[.66,w*.4],[.64,-w*.45],[.35,-w+.5]],m.dark);
  panel([[.19,-w],[.37,0],[.17,w],[.31,w],[.51,0],[.32,-w]],'#a85a74');
  return;
 }
 const shift=side?-facing:0;
 if(style==='strap'||style==='wrap'){
  const [x,y]=at(.1,-w*.7+shift),[xx,yy]=at(.86,w*.54+shift);
  mark(c,x,y,xx,yy,m.ink,2);
  mark(c,x,y,xx,yy,style==='strap'?'#93674d':m.light,.75);
 }else{
  panel([[.12,-w],[.14,w],[.47,w*.49],[.52,0],[.47,-w*.48]],m.dark);
  if(!back){
   const [x,y]=at(.56,shift);
   polygon(c,[[x,y-1.8],[x+1.45,y],[x,y+1.8],[x-1.45,y]],style==='spiral'?'#a4d4a4':'#e4be93');
   if(style==='relics')for(const offset of [-2.7,2.7])mark(c,x+offset,y-.8,x+offset,y+.85,'#c49678',.75);
  }
 }
}

export function drawReedwatchSkirt(c,p,d,style,m){
 const {pelvis,footL,footR,kneeL,kneeR}=p;
 const side=d===2||d===6,back=d>=3&&d<=5,long=style==='long';
 const waist=side?2.5:4.3,spread=side?3.5:5.6;
 const foot=Math.max(footL.y,footR.y);
 const end=Math.max(pelvis.y+2,long?foot-.85:(kneeL.y+kneeR.y)/2+1);
 const hemX=pelvis.x+Math.max(-2.2,Math.min(2.2,(kneeL.x+kneeR.x)/2-pelvis.x))*.6;
 const x=pelvis.x,y=pelvis.y;
 polygon(c,[[x-waist,y-1.35],[x+waist,y-1.35],[hemX+spread,end-1],[hemX+spread-.8,end],[hemX-spread,end],[hemX-spread-.5,end-1]],m.ink);
 polygon(c,[[x-waist+.55,y-.8],[x+waist-.55,y-.8],[hemX+spread-.64,end-.68],[hemX-spread+.1,end-.68]],back?m.dark:m.base);
 polygon(c,[[x-waist+.65,y],[x-1.1,y],[hemX-1.1,end-.7],[hemX-spread+.3,end-.65]],m.light);
 polygon(c,[[x+1.2,y],[x+waist-.6,y],[hemX+spread-.85,end-.7],[hemX+1.8,end-.65]],m.dark);
 if(!side)mark(c,x+.8,y+.3,hemX-.9,end-.65,m.ink,.75);
 mark(c,x-waist+.5,y-.75,x+waist-.5,y-.75,m.trim,.8);
}

export function drawReedwatchMantle(c,anchor,d,side,m){
 const sign=(d>=3&&d<=5?-1:1)*(side==='L'?-1:1),profile=d===2||d===6;
 const at=points=>points.map(([x,y])=>[anchor.x+x*sign*(profile?.7:1),anchor.y+y]);
 polygon(c,at([[-3,1],[-2,-2],[.5,-3],[3.6,-6],[3,-2],[7,-3],[4.4,1],[4,3],[-2,3]]),m.ink);
 polygon(c,at([[-2.3,1],[-1.5,-1.8],[.7,-2.5],[3,-4.8],[2.25,-1.4],[5.9,-2.4],[3.6,1.2],[3.5,2.4],[-1.6,2.4]]),m.base);
 polygon(c,at([[-1.6,-1.05],[.85,-2.3],[3,-4.65],[1.25,-.85],[-1.5,.35]]),m.light);
}
