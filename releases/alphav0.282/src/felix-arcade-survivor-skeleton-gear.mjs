// Pose-bound original equipment for the existing native 32x32 skeleton atlas.
// The head-cap and weapon grip are sampled from actual 8-way atlas pixels;
// absent gear delegates unchanged to the original body. Feet anchor 16/27.
const POSE=[
 // Each list: idle 0–3, walk 0–3, attack 0–3. [headX,headTopY,gripX,gripY]
 [[15,8,20,19],[15,8,20,19],[15,7,20,18],[15,8,20,19],[15,8,19,19],[15,8,20,19],[15,8,20,19],[15,8,19,18],[15,9,18,18],[15,9,13,18],[15,9,15,19],[15,9,18,18]],
 [[15,8,19,21],[15,8,19,21],[15,7,19,20],[15,8,19,21],[15,8,18,20],[15,8,16,18],[15,8,18,19],[15,8,19,19],[15,9,16,19],[15,9,13,18],[15,9,13,18],[15,9,16,19]],
 [[16,8,16,21],[16,8,16,21],[16,7,16,20],[16,8,16,21],[15,8,16,20],[15,8,15,19],[15,8,16,20],[15,8,18,20],[15,9,14,18],[15,9,12,16],[15,9,14,17],[15,9,14,18]],
 [[15,9,13,21],[15,9,13,21],[15,8,13,20],[15,9,13,21],[15,8,14,20],[15,8,13,19],[15,8,14,19],[15,8,16,18],[15,9,13,18],[15,9,13,15],[15,9,15,17],[15,9,13,18]],
 [[15,9,12,20],[15,9,12,19],[15,8,12,19],[15,9,12,20],[15,8,12,19],[15,8,13,18],[15,8,13,18],[15,8,12,19],[15,9,14,17],[15,9,16,15],[15,9,17,17],[15,9,14,17]],
 [[15,9,12,18],[15,9,12,18],[15,8,12,17],[15,9,12,18],[15,8,13,18],[15,8,15,17],[15,8,13,18],[15,8,12,18],[15,9,19,17],[15,9,20,15],[15,9,20,16],[15,9,19,17]],
 [[14,8,16,22],[14,8,16,22],[14,7,16,21],[14,8,16,22],[15,8,17,20],[15,8,18,17],[15,8,16,20],[15,8,13,17],[15,9,19,16],[15,9,20,16],[15,9,19,17],[15,9,19,16]],
 [[15,8,20,18],[15,8,20,18],[15,7,20,17],[15,8,20,18],[15,8,19,18],[15,8,20,18],[15,8,19,18],[15,8,17,17],[15,9,20,17],[15,9,20,18],[15,9,16,18],[15,9,20,17]]
];
const normalize=d=>((Math.round(Number(d)||0)%8)+8)%8;
const clip=(action,frame)=>['idle','walk','attack'].indexOf(action)*4+((Math.floor(Number(frame)||0)%4)+4)%4;
export function huntSkeletonGearPose(dir,action,frame){
 const d=normalize(dir),idx=clip(action,frame);return POSE[d][Math.max(0,idx)];
}
const steel={ink:'#28353d',shade:'#506773',base:'#8d9fa4',light:'#e6e7d1',gold:'#bda06a'};
function pixel(c,x,y,scale){
 const baseX=Math.round(x-16*scale),baseY=Math.round(y-27*scale);
 return (xx,yy,col)=>{const a=Math.round(baseX+xx*scale),b=Math.round(baseY+yy*scale);c.fillStyle=col;c.fillRect(a,b,Math.max(1,Math.round(baseX+(xx+1)*scale)-a),Math.max(1,Math.round(baseY+(yy+1)*scale)-b));};
}
function line(px,x,y,xx,yy,col){const d=Math.max(1,Math.ceil(Math.hypot(xx-x,yy-y)));for(let i=0;i<=d;i++)px(Math.round(x+(xx-x)*i/d),Math.round(y+(yy-y)*i/d),col);}
function helmet(px,hx,hy,dir){
 // Turning helmet: wider front rim, stepped iron bowl, directional temple
 // cheek guards. Front skull sockets and teeth remain original visible art.
 const back=dir>=3&&dir<=5,profile=dir===2||dir===6,side=dir<=3?-1:1;
 const rows=['...OOOO...','..OSSSMO..','.OSMMMLLO.','OSMMMLLMMO','OOOOOOOOOO'];
 for(let j=0;j<rows.length;j++)for(let i=0;i<rows[j].length;i++){
  const k=rows[j][i];if(k==='.')continue;const face=back?(k==='L'?'M':k):k;px(hx-4+i,hy-3+j,{O:steel.ink,S:steel.shade,M:steel.base,L:steel.light}[face]);
 }
 // Retain visible face aperture; rear has hanging neck guard instead.
 if(back){for(let i=-3;i<=4;i++)px(hx+i,hy+2,steel.shade);px(hx,hy+2,steel.base);px(hx+1,hy+2,steel.base);}
 else if(profile){px(hx-side*4,hy+2,steel.ink);px(hx-side*4,hy+3,steel.shade);px(hx-side*3,hy+2,steel.base);}
 else{px(hx-4,hy+2,steel.shade);px(hx+5,hy+2,steel.ink);px(hx-4,hy+3,steel.ink);px(hx+5,hy+3,steel.shade);}
 px(hx+1,hy-2,steel.light);px(hx+1,hy-1,steel.base);
}
function swordVector(dir,action,frame,gx,hx){
 const face=dir*Math.PI/4,fx=-Math.sin(face),fy=Math.cos(face),side=Math.abs(gx-hx)<2?(dir<=3?-1:1):Math.sign(gx-hx);
 let dx=side*.64,dy=-.78;
 if(action==='attack'){
  if(frame===1){dx=fx*.90+side*.45;dy=fy*.58-.48;}
  if(frame===2){dx=fx*.86+side*.24;dy=fy*.90;}
  if(frame===3){dx=side*.45+fx*.30;dy=-.88;}
 }else if(dir===2||dir===6){dx=fx*.82;dy=-.57;}else if(dir>=3&&dir<=5){dx=side*.74;dy=-.67;}
 const len=Math.hypot(dx,dy)||1;return {dx:dx/len,dy:dy/len};
}
function sword(px,gx,gy,hx,dir,action,frame){
 const {dx,dy}=swordVector(dir,action,frame,gx,hx),nx=-dy,ny=dx;
 const point=(f,s=0)=>[gx+dx*f+nx*s,gy+dy*f+ny*s];
 const P=(f,s,color)=>{const[a,b]=point(f,s);px(Math.round(a),Math.round(b),color)};
 // Entire silhouette, then two clear steel planes; no raster scaling or
 // noisy detail. A bronze transverse guard makes the weapon unambiguous.
 for(let f=1;f<=11;f++){const r=f>=10?0:1;for(let j=-r;j<=r;j++)P(f,j,steel.ink);}
 for(let f=2;f<=9;f++){P(f,0,steel.base);P(f,-.65,steel.light);P(f,.65,steel.shade);}
 P(10,0,steel.light);for(let j=-2;j<=2;j++)P(1,j,steel.gold);P(1,-2,steel.ink);P(1,2,steel.ink);
 P(0,0,'#614e40');P(-1,0,'#96764d');P(-2,0,steel.gold);
}
export function drawHuntSkeletonGear(c,e,{x,y,dir=0,action='idle',frame=0,scale=1,drawBase}={}){
 if(typeof drawBase!=='function')return false;const gear=e?.huntGear;
 if(!['sword','helmet'].includes(gear)||action==='death'){drawBase();return true;}
 const d=normalize(dir),f=((Math.floor(frame)%4)+4)%4,[hx,hy,gx,gy]=huntSkeletonGearPose(d,action,f),px=pixel(c,x,y,scale);
 c.save();try{
  // A rear-facing sword is properly occluded by the original body/arm.
  const behind=d>=3&&d<=5;
  if(gear==='sword'&&behind)sword(px,gx,gy,hx,d,action,f);
  drawBase();
  if(gear==='helmet')helmet(px,hx,hy,d);
  if(gear==='sword'&&!behind)sword(px,gx,gy,hx,d,action,f);
 }finally{c.restore();}
 return true;
}
