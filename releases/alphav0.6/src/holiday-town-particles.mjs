import {pixelPolygon} from './pixel-shapes.mjs';
import {EASTER_CREATIVE_TREES} from './easter-wilds-layout.mjs';

const lamps=[[7780,5070],[7840,5141],[7950,5142],[8015,5070],[7938,4948]];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const visible=(bounds,x,y,pad)=>x+pad>bounds.left&&x-pad<bounds.right&&y+pad>bounds.top&&y-pad<bounds.bottom;

function easterPetals(c,bounds,time){
 for(let i=0;i<EASTER_CREATIVE_TREES.length;i++){
  const [x,y,kind]=EASTER_CREATIVE_TREES[i];
  if(!visible(bounds,x,y,145))continue;
  for(let n=0;n<4;n++){
   const age=(time*(.26+n*.026)+i*.37+n*.22)%1;
   const u=x+(n-1)*10+age*26+Math.sin(age*5.2+n+i)*9;
   const v=y-76+age*93+Math.sin(age*3.5+n)*2;
   c.globalAlpha=Math.sin(age*Math.PI)*.68;
   const tint=kind==='golden-pear'?'#e4cc91':kind==='willow-lilac'?'#eac5d1':'#efbac2';
   rect(c,u,v,2+(n%2),1,tint);
   rect(c,u+1,v-1,1,1,n%2?'#f3d9b1':tint);
  }
 }
}

function halloweenSparks(c,bounds,time){
 for(const [i,[x,y]] of lamps.entries()){
  if(!visible(bounds,x,y,90))continue;
  for(let n=0;n<6;n++){
   const age=(time*.37+n*.19+i*.17)%1;
   const u=x+Math.sin(age*3.7+n*1.3)*(4+age*15),v=y-26-age*(35+n%3*6);
   c.globalAlpha=Math.sin(age*Math.PI)*.67;
   rect(c,u,v,n%3===0?2:1,1,n%5?'#e5a764':'#ffe1a6');
  }
 }
 for(const [i,[x,y]] of [[7659,5100],[8020,5202],[8130,4898],[7790,4869]].entries()){
  if(!visible(bounds,x,y,102))continue;
  const drift=Math.sin(time*.31+i)*21,px=x+drift;
  c.globalAlpha=.24+.08*Math.sin(time*.36+i);
  const fog=[[px-73,y+2],[px-62,y-5],[px-35,y-6],[px-11,y-10],[px+29,y-9],[px+57,y-4],
   [px+78,y],[px+49,y+6],[px+12,y+8],[px-39,y+7]];
  pixelPolygon(c,fog.map(([x,y])=>({x,y})),'#aaa0b44a');
  rect(c,px-52,y+2,33,1,'#c2a6ae61');rect(c,px+3,y-1,38,1,'#beb2be51');
 }
}

export function drawHolidayParticles(c,theme,bounds,time){
 if(theme!=='easter'&&theme!=='halloween')return;
 c.save();
 if(theme==='easter')easterPetals(c,bounds,time);
 else halloweenSparks(c,bounds,time);
 c.restore();
}
