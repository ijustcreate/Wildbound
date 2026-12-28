import {pixelPolygon} from './pixel-shapes.mjs';
const tau=Math.PI*2;
const ink='#332638',cream='#fff1bb';
const noise=n=>{const x=Math.sin(n*17.723+74)*13257;return x-Math.floor(x);};
function box(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
function oval(c,x,y,w,h,color){
 c.fillStyle=color;
 for(let v=-h;v<=h;v++){
  const span=Math.round(w*Math.sqrt(1-(v/(h+.25))**2));
  c.fillRect(Math.round(x)-span,Math.round(y)+v,span*2+1,1);
 }
}
function glow(c,x,y,r,tint){
 const light=c.createRadialGradient(x,y,0,x,y,r);
 light.addColorStop(0,tint);light.addColorStop(1,tint.slice(0,7)+'00');
 c.fillStyle=light;c.fillRect(x-r,y-r,2*r,2*r);
}
function glint(c,x,y,r,color){
 box(c,x-r,y,r*2+1,1,color);box(c,x,y-r,1,r*2+1,color);
}
function flower(c,x,y,color){
 box(c,x-2,y+1,6,2,'#29432d85');box(c,x,y-2,1,4,'#476238');
 box(c,x-2,y-2,5,2,color);box(c,x-1,y-3,3,4,color);
 box(c,x,y-2,1,2,'#ffda78');box(c,x-1,y-3,1,1,'#fff7cc');
}

// Bake the stationary stitches, stones and flower heads once at layout density.
const patches=new Map();
function stamp(c,id,x,y,w,h,paint,base=0){
 let tile=patches.get(id);
 if(!tile){
  tile=new OffscreenCanvas(w,h);const pen=tile.getContext('2d');
  pen.translate(w/2,h/2+base);paint(pen);patches.set(id,tile);
 }
 c.imageSmoothingEnabled=false;c.drawImage(tile,x-w/2,y-h/2-base);
}
export {tau,ink,cream,noise,box,poly,oval,glow,glint,flower,stamp};
