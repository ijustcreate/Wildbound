import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {floatingPlatformHeight} from './floating-platforms.mjs';

// Native-pixel props: short rounded bark cylinders, lighter upper-left cut
// grain and shaded waterline; the solid pool disc has a teal-and-cream rim
// and segmented seam. No high-resolution textures or per-frame allocations.
const sprites=new Map();
const poly=(c,points,color)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),color);
const line=(c,x,y,X,Y,color,width=1)=>pixelLine(c,{x,y},{x:X,y:Y},color,width);
const oval=(rx,ry,cy=0,cx=0)=>Array.from({length:20},(_,i)=>{const a=i*Math.PI/10;return [Math.round(cx+rx*Math.cos(a)),Math.round(cy+ry*Math.sin(a))]});
function log(c,{rx,ry,site}){
 const end=rx-ry;
 const hull=[[-rx,-4],[-rx+3,-ry+4],[-end,-ry],[end,-ry],[rx-3,-ry+4],[rx,-3],[rx,5],[rx-4,ry-1],[end,ry+2],[-end,ry+2],[-rx+4,ry-1],[-rx,5]];
 poly(c,hull,'#47372b');
 poly(c,[[-rx+2,-5],[-rx+6,-ry+3],[-end,-ry+2],[end,-ry+2],[rx-4,-ry+5],[rx-3,4],[end,ry-3],[-end,ry-2],[-rx+3,6]],'#92633d');
 poly(c,[[-rx+3,-6],[-end,-ry+3],[end,-ry+3],[rx-4,-ry+6],[rx-8,-2],[-rx+7,0]],'#b17e4b');
 poly(c,[[-rx+5,5],[end,5],[rx-4,2],[rx-4,7],[end,ry],[-end,ry],[-rx+5,8]],'#6b4933');
 poly(c,oval(7,ry-2,-1,-rx+9),'#c79d6b');poly(c,oval(5,ry-5,-1,-rx+9),'#8c6440');
 poly(c,oval(3,ry-7,-1,-rx+9),'#d9b382');line(c,-rx+9,-5,-rx+9,2,'#76523a');
 for(let i=0;i<5;i++){
  const x=-rx+21+i*Math.floor((rx*2-29)/5);
  line(c,x,-ry+4,x+6,-ry+4+(i%2),'#d3a56d');line(c,x+2,3+i%3,Math.min(rx-4,x+9),3+i%3,'#765037');
 }
 line(c,-end,-ry+1,end-3,-ry+1,'#d8ac75');line(c,-end,ry-1,end,ry-1,'#533a2c');
 // Place-specific patina breaks identical silhouettes without adding variants
 // or runtime work: mossy reed bank, forest lichen, or salt-bleached wood.
 if(site==='Reedwatch'){
  poly(c,[[-end+3,-ry+2],[-end+14,-ry+2],[-end+20,-ry+5],[-end+14,-ry+7],[-end+4,-ry+6]],'#647c4d');
  poly(c,[[end-21,-ry+3],[end-9,-ry+2],[end-4,-ry+5],[end-16,-ry+7]],'#748d54');
  line(c,-end+6,-ry+2,-end+14,-ry+2,'#a0ae67');
 }else if(site==='Redwood Lake'){
  poly(c,[[end-20,-ry+3],[end-13,-ry+1],[end-7,-ry+5],[end-14,-ry+7]],'#86905a');
  line(c,end-18,-ry+2,end-13,-ry+2,'#b4bc78');
 }else{
  line(c,-end+6,-ry+4,end-6,-ry+4,'#dcb88c');
  line(c,end-16,4,end-6,5,'#c69970');
 }
}
function raft(c,{rx,ry}){
 poly(c,oval(rx,ry+2,2),'#304a47');
 poly(c,oval(rx-1,ry,0),'#438985');
 poly(c,oval(rx-3,ry-2,-2),'#e5d9ad');
 // Bright broad center is a solid deck, not a hole in an inner tube.
 poly(c,oval(rx-7,ry-6,-2),'#72bbb0');
 poly(c,oval(rx-9,ry-8,-4),'#83c9b9');
 poly(c,[[-rx+2,-2],[-rx+7,-9],[-rx+6,4],[-rx+1,4]],'#e9d7a8');
 poly(c,[[rx-2,-2],[rx-7,-9],[rx-6,4],[rx-1,4]],'#e9d7a8');
 line(c,-rx+8,-ry+5,rx-9,-ry+5,'#f0edc8');line(c,-rx+9,ry-4,rx-9,ry-4,'#477e78');
 line(c,-rx+8,0,rx-8,0,'#5da69e');line(c,0,-ry+8,0,ry-9,'#609f95');
}
function sprite(f){
 const key=f.kind+':'+f.site+':'+f.rx+':'+f.ry;let image=sprites.get(key);if(image)return image;
 image=document.createElement('canvas');image.width=f.rx*2+6;image.height=f.ry*2+12;
 const c=image.getContext('2d');c.translate(f.rx+3,f.ry+4);(f.kind==='log'?log:raft)(c,f);sprites.set(key,image);return image;
}
export function drawFloatingPlatform(c,g,f){
 const height=Math.round(floatingPlatformHeight(g,f)),x=Math.round(f.x),y=Math.round(f.y);
 c.save();c.imageSmoothingEnabled=false;
 // Short low-opacity waterline strokes give contact without particle churn.
 const step=Math.floor((g.trainTest.time||0)*3)%3;
 c.fillStyle='#b8e5dc66';c.fillRect(x-f.rx-5-step,y+f.ry-2,11,1);c.fillRect(x+f.rx-5+step,y+f.ry+1,12,1);
 c.fillStyle='#315c6260';c.fillRect(x-Math.round(f.rx*.46),y+f.ry+2,Math.round(f.rx*.92),2);
 c.drawImage(sprite(f),x-f.rx-3,y-height-f.ry-4);
 c.restore();
}
