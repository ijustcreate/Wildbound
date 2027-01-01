import {block as b,shape as p,line as l} from './diagon-shop-brush.mjs';

// Roof course corners are projected from the actual ridge/eave edges, not a
// screen-horizontal texture. Courses follow constant downslope distance.
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mix=(a,b,t)=>{
 const A=parseInt(a.slice(1),16),B=parseInt(b.slice(1),16);
 return '#'+[16,8,0].map(s=>Math.round((A>>s&255)*(1-t)+(B>>s&255)*t).toString(16).padStart(2,'0')).join('');
};
export function paintSlopingShinglePlane(c,quad,palette,seed=0,light=false){
 const [r0,r1,e1,e0]=quad,[ink,low,mid,high]=palette;
 const sample=(u,v)=>lerp(lerp(r0,r1,v),lerp(e0,e1,v),u);
 const shade=light?mid:low,highlight=mix(shade,high,light?.6:.45),edge=mix(shade,ink,.67);
 const courses=Math.max(2,Math.ceil((dist(r0,e0)+dist(r1,e1))*.5/11));
 const tiles=Math.max(3,Math.ceil((dist(r0,r1)+dist(e0,e1))*.5/19));
 const colors=[mix(shade,low,.35),shade,mix(shade,mid,.25),mix(shade,high,.13),mix(shade,ink,.13)];
 p(c,edge,quad);
 for(let row=0;row<courses;row++){
  const u0=row/courses,u1=(row+1)/courses;
  for(let j=-1;j<=tiles;j++){
   const v0=Math.max(0,(j+(row%2)*.5)/tiles),v1=Math.min(1,(j+1+(row%2)*.5)/tiles);
   if(v1-v0<.001)continue;
   const len=v1-v0,margin=Math.min(.012,len*.13),a=sample(u0,v0+margin),d=sample(u0,v1-margin);
   const t=(u1-u0)*.88,bevel=Math.min(.016,len*.18);
   const q=[a,d,sample(u0+t,v1-margin),sample(u1,v1-bevel),sample(u1,v0+bevel),sample(u0+t,v0+margin)];
   const n=Math.abs(seed*67+row*149+j*31+row*j*13)%19;
   p(c,colors[n%colors.length],q);
   l(c,highlight,a[0],a[1],d[0],d[1],1);
   const tail0=sample(u1,v0+bevel),tail1=sample(u1,v1-bevel);
   l(c,edge,tail0[0],tail0[1],tail1[0],tail1[1],1);
   if(n%5===0){const s=sample(u0+t*.5,v0+len*.3),z=sample(u0+t*.5,v0+len*.53);l(c,mix(shade,high,.3),s[0],s[1],z[0],z[1],1);}
  }
 }
}
export function paintRoofRidge(c,a,z,palette){
 const [ink,low,mid,high]=palette,steps=Math.max(6,Math.ceil(dist(a,z)/9));
 l(c,ink,a[0],a[1],z[0],z[1],5);l(c,mid,a[0]-1,a[1],z[0]-1,z[1],3);
 l(c,high,a[0]-1,a[1],z[0]-1,z[1],1);
 for(let i=1;i<steps;i++){const q=lerp(a,z,i/steps);l(c,low,q[0]-2,q[1],q[0]+2,q[1]+1,1);}
}
export function paintSlateDormer(c,x,y,roof,wall,trim,side=1){
 const [ink,low,mid,high]=roof;
 // Flashing on sloped tiles, timber casing, inset four-pane window, roof cap.
 p(c,ink,[[x-15,y+3],[x-13,y-13],[x+1,y-27],[x+14,y-13],[x+16,y+3],[x+10,y+6],[x-12,y+6]]);
 p(c,wall[1],[[x-10,y+2],[x-10,y-13],[x+1,y-23],[x+11,y-13],[x+11,y+2]]);
 p(c,wall[2],[[x-9,y-12],[x+1,y-21],[x+1,y+2],[x-9,y+2]]);
 p(c,mid,[[x-16,y-12],[x+side*2,y-28],[x+1,y-23],[x-12,y-10]]);
 p(c,low,[[x+side*2,y-28],[x+16,y-12],[x+12,y-10],[x+1,y-23]]);
 l(c,high,x-15,y-13,x+side*2,y-27,2);l(c,ink,x+side*2,y-27,x+15,y-12,2);
 b(c,x-6,y-14,13,14,trim[0]);b(c,x-4,y-12,9,10,'#887955');
 b(c,x-4,y-12,4,4,'#e4c082');b(c,x+2,y-12,3,4,'#bba172');b(c,x-4,y-6,4,4,'#ad986c');b(c,x+2,y-6,3,4,'#dab77b');
 b(c,x,y-12,1,10,trim[0]);b(c,x-4,y-8,9,1,trim[0]);b(c,x-8,y,17,3,trim[2]);b(c,x-8,y+2,17,1,trim[0]);
}
export function paintRoofChimney(c,x,baseY,wall,roof,wide=18){
 const h=32+wide%4,top=baseY-h,dx=5;
 p(c,roof[0],[[x-4,baseY-3],[x+wide-2,baseY-7],[x+wide+8,baseY-2],[x+wide+4,baseY+4],[x-4,baseY+3]]);
 b(c,x,top,wide,h,wall[0]);b(c,x+1,top+1,wide-2,h-2,wall[2]);
 p(c,wall[1],[[x+wide-1,top],[x+wide+dx,top-3],[x+wide+dx,baseY-4],[x+wide-1,baseY]]);
 for(let row=0;row<h-3;row+=6){
  b(c,x+1,top+row+5,wide-2,1,wall[0]);const seam=x+(row%12?5:11);b(c,seam,top+row+1,1,4,wall[1]);
  b(c,x+2,top+row+1,Math.min(9,wide-4),1,wall[3]);
 }
 p(c,wall[3],[[x-3,top-5],[x+wide+5,top-8],[x+wide+8,top-3],[x-1,top]]);b(c,x-3,top-2,wide+5,4,wall[0]);b(c,x-2,top-2,wide+3,1,wall[2]);
 p(c,'#28292b',[[x+3,top-5],[x+wide-2,top-6],[x+wide+2,top-4],[x+3,top-2]]);
}
