import {creekArchHeight,CREEK_RAIL_HEIGHT} from './maple-creek-features.mjs';
const palette=['#806044','#8c6c4c','#987a55','#846549','#a0825c'];
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
let cache=null;
function build(b){
 const pad=8,topPad=77,w=b.w,h=b.h,left=pad,top=topPad;
 const make=()=>{const cv=document.createElement('canvas');cv.width=w+pad*2;cv.height=h+topPad+26;return cv;};
 const deck=make(),front=make(),d=deck.getContext('2d'),f=front.getContext('2d'),lift=x=>Math.round(creekArchHeight(x,0,w));
 // Low masonry end piers and the raised, shaded underside following the curve.
 for(const side of [0,w-23])for(let y=0;y<h+10;y+=12){rect(d,left+side-2,top+y,25,12,'#514e45');rect(d,left+side,top+y,21,10,(y/12)%2?'#8e8b77':'#a5a28a');rect(d,left+side+1,top+y,20,2,'#c1bca0');}
 let plank=0;
 for(let x=0;x<w;plank++){
  const span=Math.min(w-x,12+plank*17%6),z=lift(x+span/2),y=top-z,ink=palette[plank%palette.length];
  rect(d,left+x,y+h-6,span,16,'#493a31');rect(d,left+x,y+h+5,span,4,'#352d2b');
  rect(d,left+x,y,span,h-5,'#523c31');rect(d,left+x+1,y+2,span-1,h-9,ink);
  rect(d,left+x+1,y+3,1,h-11,'#b89b70');
  for(let k=0;k<4;k++){const v=9+(plank*23+k*29)%(h-17),len=8+(plank*13+k*7)%18;rect(d,left+x+3+k%2,y+v,1,Math.min(len,h-v-6),k%2?'#6b4e39':'#b3966b');}
  for(const v of [9,h-13]){rect(d,left+x+4,y+v,3,3,'#4d443a');rect(d,left+x+4,y+v,1,1,'#c1b096');}
  x+=span;
 }
 for(const end of [0,w-7])rect(d,left+end,top-lift(end+3),7,h-4,'#69503c');
 function rail(c,near){const edge=near?top+h-4:top+2;
  // Frame posts are grounded on the actual arched deck; open slats keep the
  // player visible while the foreground rail uses the normal depth queue.
  for(let x=4;x<w;x+=Math.ceil((w-8)/8)){
   const y=edge-lift(x);rect(c,left+x-3,y-CREEK_RAIL_HEIGHT,7,CREEK_RAIL_HEIGHT+3,'#49372d');rect(c,left+x-2,y-CREEK_RAIL_HEIGHT+1,4,CREEK_RAIL_HEIGHT,'#9c7852');rect(c,left+x-2,y-CREEK_RAIL_HEIGHT,4,2,'#cdb188');
   rect(c,left+x-4,y+2,9,3,'#493a34');
  }
  for(let x=4;x<w-4;x+=3){const span=Math.min(3,w-4-x),y=edge-lift(x+span/2);rect(c,left+x,y-CREEK_RAIL_HEIGHT,span,7,'#4e382c');rect(c,left+x,y-CREEK_RAIL_HEIGHT+1,span,4,'#ac8759');rect(c,left+x,y-CREEK_RAIL_HEIGHT+1,span,1,'#d2b17c');rect(c,left+x,y-12,span,4,'#76583d');}
 }
 rail(d,false);rail(f,true);return {deck,front,pad,topPad};
}
export function paintMapleArchDeck(c,b){const q=cache??=build(b);c.save();c.imageSmoothingEnabled=false;c.fillStyle='#233c3b65';c.fillRect(b.x-b.w/2-4,b.y-b.h/2+6,b.w+8,b.h+14);c.drawImage(q.deck,Math.round(b.x-b.w/2-q.pad),Math.round(b.y-b.h/2-q.topPad));c.restore();}
export function paintMapleArchRail(c,b){const q=cache??=build(b);c.save();c.imageSmoothingEnabled=false;c.drawImage(q.front,Math.round(b.x-b.w/2-q.pad),Math.round(b.y-b.h/2-q.topPad));c.restore();}
