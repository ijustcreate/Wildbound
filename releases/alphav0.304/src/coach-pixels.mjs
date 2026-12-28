import {carForeshortening} from './car-projection.mjs';
import {drawPixelChatText,pixelChatTextWidth} from './pixel-chat-font.mjs';
import {carInteriorImage} from './car-interior.mjs';

// One reusable native-resolution depth surface. Depth along the view ray
// disambiguates the far bed rail, glass, wheel lips and roof furniture.
const size=320,ox=160,oy=198;
const depth=new Float32Array(size*size),paint=new Uint32Array(size*size);
let canvas,ctx,frame;
export function coachPixels(v){
 const angle=v.heading||0,cos=Math.cos(angle),sin=Math.sin(angle);
 const s=sin>=0?1:-1,e=cos>=0?1:-1;
 const scale=carForeshortening(v,sin);
 const nose=v.kind==='time-machine' ? .17 : v.kind==='rv' ? .08 : .065;
 const bonnet=v.kind==='rv'?-77:v.kind==='time-machine'?-41:-45;
 const roll=(v.roll||0)*2/v.w,pitch=(v.pitch||0)*2/v.h;
 depth.fill(-999);paint.fill(0);
 function point([x,y,z],rigid){
  const d=x*sin+y*cos;
  // Rake only the bonnet and the top of the grille. Keep tyres, bumper
  // and the arch openings at their original contact points.
  if(!rigid&&y<bonnet&&z>18)z-=nose*(bonnet-y)*Math.min(1,(z-18)/10);
  return [ox+x*cos-y*sin,oy+d*scale-z-(rigid?0:x*roll+y*pitch),d];
 }
 // Scan convex panels at pixel centres, interpolating view depth per span.
 function face(vertices,color,rigid=false){
  const p=vertices.map(q=>point(q,rigid));
  let low=size,high=0;
  for(const q of p){low=Math.min(low,q[1]);high=Math.max(high,q[1]);}
  for(let j=Math.max(0,Math.ceil(low-.5));j<high-.5&&j<size;j++){
   const y=j+.5;
   let l=Infinity,r=-Infinity,a=0,b=0;
   for(let i=0,k=p.length-1;i<p.length;k=i++){
    const u=p[k],v=p[i];
    if((u[1]>y)===(v[1]>y))continue;
    const t=(y-u[1])/(v[1]-u[1]),x=u[0]+t*(v[0]-u[0]),d=u[2]+t*(v[2]-u[2]);
    if(x<l){l=x;a=d;}
    if(x>r){r=x;b=d;}
   }
   const step=(b-a)/(r-l);
   for(let x=Math.ceil(l-.5);x<r-.5;x++){
    const i=j*size+x,d=a+step*(x+.5-l);
    if(d>=depth[i]-.035){depth[i]=d;paint[i]=color;}
   }
  }
 }
 const top=(x,y,X,Y,z,c)=>face([[x,y,z],[X,y,z],[X,Y,z],[x,Y,z]],c);
 const side=(x,y,z,Y,Z,c)=>face([[x,y,z],[x,Y,z],[x,Y,Z],[x,y,Z]],c);
 const end=(y,x,z,X,Z,c)=>face([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],c);
 function box(x,y,z,X,Y,Z,up,wall,cap=wall){
  top(x,y,X,Y,Z,up);side(s>0?X:x,y,z,Y,Z,wall);end(e>0?Y:y,x,z,X,Z,cap);
 }
 function line(path,color,width=1,rigid=false){
  const ps=path.map(p=>point(p,rigid));
  for(let j=1;j<ps.length;j++){
   const a=ps[j-1],b=ps[j],n=Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])))||1;
   for(let k=0;k<=n;k++){
    const t=k/n,x=Math.floor(a[0]+(b[0]-a[0])*t),y=Math.floor(a[1]+(b[1]-a[1])*t),z=a[2]+(b[2]-a[2])*t;
    for(let u=0;u<width;u++)for(let w=0;w<width;w++){
     const i=(y+u-(width>>1))*size+x+w-(width>>1);
     if(z>=depth[i]-1.7){paint[i]=color;depth[i]=Math.max(z,depth[i]);}
    }
   }
  }
 }
 function label(y,z,text,scale,color){
  const start=-pixelChatTextWidth(text)*scale/2;
  drawPixelChatText({fillRect(u,v){
   const x=e>0?start+u*scale:-start-(u+1)*scale,h=z-v*scale;
   end(y,x,h-scale,x+scale,h,color);
  }},text,0,0,'');
 }
 function finish(c,g,cabY){
  if(!canvas){
   canvas=document.createElement('canvas');canvas.width=canvas.height=size;
   ctx=canvas.getContext('2d',{willReadFrequently:true});frame=ctx.createImageData(size,size);
  }
  const occupied=Object.values(v.seats||{}).some(id=>id!=null);
  let actor;
  if(occupied){
   const cabin=carInteriorImage({...v,sprung:true,cabY},g);
   // The cab sits above the sedan's seat base. Compensate for the
   // longer sightline through the front glass without moving passengers.
   const lift=(v.kind==='time-machine'?4:7)+Math.max(0,-cos)*16-10*sin*sin;
   ctx.clearRect(0,0,size,size);ctx.drawImage(cabin,ox-160,oy-150-Math.round(lift),320,240);
   actor=ctx.getImageData(0,0,size,size).data;
  }
  const buf=frame.data;buf.fill(0);
  for(let i=size;i<paint.length-size;i++){
   const d=depth[i],j=i*4;
   let col=paint[i];
   if(!col){
    if(!(paint[i-1]||paint[i+1]||paint[i-size]||paint[i+size]))continue;
    col=0x121c21;
   }else if(Math.min(depth[i-1],depth[i+1],depth[i-size],depth[i+size])<d-9){
    col=0x1a2225;
   }
   const alpha=col>0xffffff&&actor?.[j+3] ? .82 : 0;
   for(let k=0;k<3;k++){
    const base=col>>(16-8*k)&255;
    buf[j+k]=alpha?base*(1-alpha)+actor[j+k]*alpha:base;
   }
   buf[j+3]=255;
  }
  ctx.putImageData(frame,0,0);c.drawImage(canvas,v.x-ox,v.y-oy);
 }
 return {s,e,face,top,side,end,box,line,label,finish};
}
