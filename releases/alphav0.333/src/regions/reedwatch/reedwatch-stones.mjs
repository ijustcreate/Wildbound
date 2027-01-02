import {box,cut,glow,line,oval,relief,pick,rune,brass} from '../sister-temple/sister-pixels.mjs';
import {moss} from './reedwatch-marsh.mjs';
import {fixture,red} from './reedwatch-shrine.mjs';
import {drawBayouPlant} from '../../bayou-detail.mjs';

const rock=['#122329','#1b3235','#2a4142','#415859','#5c7470','#819282','#aab296'];
const stones=new Map();
function slab(c,x,y,w,h){
 relief(c,x,y,w,h,rock,3);
 box(c,x+2,y+1,w-4,2,rock[5]);
 box(c,x+2,y+3,w-4,1,rock[4]);box(c,x+3,y+1,Math.floor(w*.45),1,rock[6]);
 box(c,x+w-4,y+4,3,h-5,rock[2]);
}
function marker(c,{x,h}){
 const top=-h,s=x%2?1:-1;
 oval(c,0,2,21,5,'#11212daa');
 slab(c,-14,-7,29,10);slab(c,-11,-13,23,8);
 // Broad broken top plane, narrow bevels and a dark inset for the carving.
 cut(c,rock[0],[[-10,-10],[-10,top+7],[-3,top-1],[5,top+2],[10,top+6],[10,-10]]);
 cut(c,rock[4],[[-9,-11],[-9,top+7],[-3,top],[5,top+3],[9,top+7],[9,-11]]);
 box(c,6,top+7,3,h-17,rock[2]);box(c,-8,top+7,2,h-18,rock[5]);
 box(c,-6,top+7,12,h-17,rock[3]);
 line(c,rock[6],[[-9,top+7],[-3,top+1],[6,top+4]]);
 line(c,rock[1],[[-9,top+8],[-5,top+6],[0,top+8],[5,top+6],[9,top+7]]);
 for(let i=0;i<6;i++)box(c,pick(12,i,x)-5,top+9+pick(h-19,x,i),2,1,i%2?rock[4]:rock[2]);
 if(h>=40){
  const v=top+10;
  box(c,-7,v,14,19,rock[1]);box(c,-6,v+1,12,17,rock[0]);
  rune(c,-1,v+16);glow(c,-1,v+9,16,'#4af49645');
  const y=-14;
  for(let j=0;j<2;j++){
   line(c,red[0],[[-10*s,y-2-j*3],[3*s,y-4+j],[10*s,y-7+j*3]],4);
   line(c,red[4],[[-10*s,y-3-j*3],[3*s,y-5+j],[10*s,y-8+j*3]],2);
  }
  line(c,red[1],[[8*s,y-5],[13*s,y],[14*s,-4],[18*s,0]],4);
  line(c,red[4],[[8*s,y-5],[13*s,y],[14*s,-4],[18*s,0]],2);
  box(c,8*s,y-6,3,3,brass[4]);box(c,8*s,y-6,2,1,brass[5]);
 }else{
  line(c,rock[1],[[4,top+3],[1,top+10],[4,top+12],[-2,-10]]);
  box(c,-5,top+9,4,2,rock[5]);
  slab(c,s>0?9:-23,-7,15,9);
  moss(c,s>0?10:-22,-7,12,3);
 }
 moss(c,s>0?-9:0,top+5,9,7);
 moss(c,-11,-8,8,4);
 drawBayouPlant(c,s>0?'fern':'sedge',-13*s,4,x);
}
export function drawReedwatchStone(c,p){
 let draw=stones.get(p);
 if(!draw){
  draw=fixture(66,86,72,pen=>marker(pen,p));
  stones.set(p,draw);
 }
 draw(c,p.x,p.y);
}
