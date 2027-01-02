// SCRAP-9's case uses the exact CRT head metal palette; no cloth or leather.
const palette=online=>({dark:'#2b424c',shadow:online?'#4d6875':'#414f51',mid:online?'#849da8':'#677b7b',top:online?'#becbd0':'#859493',light:online?'#d1e1df':'#a1a7a1',amber:online?'#d7bb78':'#74684c'});
const rect=(c,x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
// Hard pixel plates attached to projected bones. Raster rows keep the edges
// crisp during walk and preserve the original joint lengths and depth order.
function bar(c,a,b,w,col){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),ux=dx/len,uy=dy/len;
 const x0=Math.floor(Math.min(a.x,b.x)-w),x1=Math.ceil(Math.max(a.x,b.x)+w);
 const y0=Math.floor(Math.min(a.y,b.y)-w),y1=Math.ceil(Math.max(a.y,b.y)+w);
 c.fillStyle=col;
 for(let y=y0;y<=y1;y++){let start=null;for(let x=x0;x<=x1+1;x++){
   const px=x+.5-a.x,py=y+.5-a.y,along=px*ux+py*uy,cross=-px*uy+py*ux;
   const inside=x<=x1&&along>=-0.5&&along<=len+.5&&Math.abs(cross)<=w/2;
   if(inside&&start===null)start=x;
   if(!inside&&start!==null){c.fillRect(start,y,x-start,1);start=null;}
 }}
}
function joint(c,p,w,k){rect(c,p.x-w/2,p.y-w/2,w,w,k.dark);rect(c,p.x-w/2+1,p.y-w/2+1,w-2,w-2,k.shadow);if(w>3)rect(c,p.x-w/2+1,p.y-w/2+1,w-2,1,k.top);}
function plate(c,a,b,w,k){
 bar(c,a,b,w,k.dark);bar(c,mix(a,b,.12),mix(a,b,.88),w-2,k.mid);
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.max(1,Math.hypot(dx,dy)),h={x:-Math.abs(dy)/len*(w/2-1),y:-Math.abs(dx)/len*(w/2-1)};
 const aa=mix(a,b,.18),bb=mix(a,b,.7);bar(c,{x:aa.x+h.x,y:aa.y+h.y},{x:bb.x+h.x,y:bb.y+h.y},1,k.top);
}
export function drawScrapTorso(c,p,d,online=true){
 const k=palette(online),side=d===2||d===6,diag=d%2===1,back=d>=3&&d<=5,mirror=d>=5;
 const w=side?8:diag?10:12, top=p.chest.y-3, bottom=Math.max(top+8,p.pelvis.y+1),x=p.chest.x-w/2,y=top,h=bottom-top;
 const neck={x:p.head.x,y:p.head.y+4};
 bar(c,neck,p.chest,3,k.dark);bar(c,neck,p.chest,1,k.top);
 // Rounded-off industrial chassis, inset returns and a single central panel.
 rect(c,x+1,y-1,w-2,1,k.dark);rect(c,x,y,w,h,k.dark);rect(c,x+1,y+h,w-2,1,k.dark);
 rect(c,x+1,y,w-2,2,k.top);rect(c,x+1,y+2,w-2,h-3,k.mid);rect(c,x+1,y+h-1,w-2,1,k.shadow);
 rect(c,x+1,y+1,1,h-2,k.light);rect(c,x+w-2,y+2,1,h-3,k.shadow);
 const shift=diag?(mirror?1:-1):0,cx=p.chest.x+shift;
 if(side){rect(c,cx-2,y+3,4,4,k.shadow);rect(c,cx-1,y+4,2,1,k.top);rect(c,cx-1,y+6,2,1,k.dark);}
 else{rect(c,cx-3,y+3,6,Math.max(3,h-5),k.dark);rect(c,cx-2,y+4,4,Math.max(1,h-7),k.shadow);
  if(back){rect(c,cx-2,y+4,4,1,k.mid);rect(c,cx-2,y+6,4,1,k.mid);}
  else{rect(c,cx-2,y+4,3,2,online?'#173e45':'#293b3d');rect(c,cx-1,y+4,1,1,online?'#74d9c5':k.mid);rect(c,cx+2,y+4,1,1,k.amber);}
 }
 // Belt is a mechanical necked waist bearing, not a textile waistband.
 const b=p.pelvis;rect(c,b.x-3,b.y,6,3,k.dark);rect(c,b.x-2,b.y,4,1,k.top);rect(c,b.x-2,b.y+1,4,1,k.shadow);
}
export function drawScrapArm(c,shoulder,elbow,hand,online=true){
 const k=palette(online);bar(c,shoulder,elbow,3,k.dark);bar(c,elbow,hand,2,k.dark);
 plate(c,mix(shoulder,elbow,.08),mix(shoulder,elbow,.86),5,k);plate(c,mix(elbow,hand,.12),mix(elbow,hand,.83),5,k);
 joint(c,shoulder,5,k);joint(c,elbow,3,k);
 // Mechanical gripper, two squared tines.
 rect(c,hand.x-1.5,hand.y-1,3,3,k.dark);rect(c,hand.x-1.5,hand.y-1,3,1,k.top);rect(c,hand.x-1.5,hand.y+1,1,2,k.mid);rect(c,hand.x+.5,hand.y+1,1,2,k.mid);
}
export function drawScrapLeg(c,hip,knee,foot,toe,online=true){
 const k=palette(online);bar(c,hip,knee,3,k.dark);bar(c,knee,foot,3,k.dark);
 plate(c,mix(hip,knee,.04),mix(hip,knee,.85),5,k);plate(c,mix(knee,foot,.14),mix(knee,foot,.94),5,k);joint(c,knee,3,k);
 bar(c,foot,toe,6,k.dark);bar(c,{x:foot.x,y:foot.y-1},{x:toe.x,y:toe.y-1},4,k.mid);bar(c,{x:foot.x,y:foot.y-2},{x:toe.x,y:toe.y-2},2,k.top);
}
