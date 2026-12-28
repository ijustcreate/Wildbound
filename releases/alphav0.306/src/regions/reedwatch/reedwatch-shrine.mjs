import {box,cut,line,oval,glow,raster,relief,pick,brass as b,basalt as s,jade,ivory,gem,rune,skull,pennant,vigil,candle} from '../sister-temple/sister-pixels.mjs';
import {tusk,hanging,stoneRing,shrineEntrance} from '../sister-temple/sister-relics.mjs';
import {witchMist} from '../sister-temple/sister-chasm.mjs';
import {moss} from './reedwatch-marsh.mjs';
import {REEDWATCH_GATE,REEDWATCH_ALTAR} from '../../reedwatch-layout.mjs';

export const timber=['#251b27','#402933','#604136','#815342','#a47750','#c49969','#e5c48e'];
export const red=['#220f25','#44162e','#6c1e36','#8f2842','#ac3749','#d25a58','#ec9469'];

// Bake immutable scenery on the native one-unit grid, anchored at its foot.
export function fixture(w,h,base,paint){
 let image;
 return (c,x,y)=>{
  if(!image){
   const pen=raster(w,h);pen.translate(w/2,base);paint(pen);image=pen.canvas;
  }
  c.drawImage(image,Math.round(x)-w/2,Math.round(y)-base);
 };
}
function block(c,x,y,w,h,v=3){
 relief(c,x,y,w,h,s,v);
 box(c,x+2,y+2,w-4,1,s[v+1]);
 box(c,x+2,y+1,Math.min(w-4,4+pick(w-4,x,y)),1,s[v+2]);
 box(c,x+w-3,y+3,1,h-4,s[v-1]);
 for(let i=0;i<w/6;i++)box(c,x+2+pick(w-6,i+x,y),y+3+pick(h-5,y+i,x),2,1,s[v-1]);
}
function crown(c,x,y){
 c.save();c.translate(x,y);
 for(const k of [-1,1]){
  c.save();c.scale(k,1);
  cut(c,ivory[0],[[0,0],[11,-2],[18,-9],[23,-19],[24,-28],[16,-17],[8,-12],[0,-12]]);
  cut(c,ivory[2],[[0,-1],[11,-3],[18,-11],[23,-25],[15,-16],[7,-10],[0,-11]]);
  cut(c,ivory[4],[[0,-5],[12,-7],[17,-12],[22,-23],[14,-15],[6,-11],[0,-11]]);
  line(c,ivory[5],[[3,-10],[12,-13],[20,-20]]);
  c.restore();
 }
 gem(c,0,-6,8);c.restore();
}

export const shrine=fixture(244,186,155,c=>{
 oval(c,0,0,81,14,'#1015269c');
 // Narrow rear wall and two projecting shoulders match the shrine's U footprint.
 for(let row=0;row<8;row++){
  const y=-41-row*10,span=row<5?70:67-(row-5)*9;
  for(let x=-span;x<span;){
   const w=Math.min(span-x,14+pick(12,x,y));
   if(w<6)break;
   block(c,x,y,w+1,11,2+pick(2,x,y));x+=w;
  }
  if(row===4||row===7)block(c,-span-3,y-5,2*span+6,7,4);
 }
 for(const k of [-1,1]){
  const x=k*62;
  for(let i=0;i<10;i++)block(c,x-10,-10-i*10,21,11,2+pick(2,i,k));
  for(const y of [-99,-91,-36,-29,-14,-7]){
   const w=y===-7||y===-99?15:13;
   block(c,x-w,y,2*w+1,8,4);
   if(y===-99||y===-14)box(c,x-w+2,y+6,2*w-3,1,b[4]);
  }
  block(c,x-9,-108,19,10);moss(c,x-11,-99,20,8);
  hanging(c,x,-89,-k);
  pennant(c,x,-42);
  tusk(c,k*41,-24,-k);
  // Keep the centre of each plinth free for the Mothers on the terrace.
  vigil(c,k*74,-2);candle(c,k*80,-10);
  skull(c,k*68,-15);
  for(let i=0;i<4;i++)moss(c,k*69-3,-22-i*15,6+pick(5,i,k),6);
 }
 // The green eye and the door share the inner sanctum's carved ring.
 oval(c,0,-83,34,34,s[0]);stoneRing(c,0,-83,22,22,13,24);
 oval(c,0,-83,22,22,jade[0]);witchMist(c,0,-83,20,20);
 glow(c,0,-83,40,'#73f78452');rune(c,0,-76);
 for(const k of [-1,1])gem(c,k*28,-83,6);
 crown(c,0,-111);
 for(const k of [-1,1]){
  line(c,b[0],[[0,-109],[k*9,-101],[k*22,-96],[k*34,-95],[k*49,-101]],2);
  for(let i=1;i<=6;i++)box(c,k*(6+i*6),-95-Math.round((i-4)**2*.7),2,2,b[4]);
 }
});
const sealed=fixture(88,92,78,c=>{
 oval(c,0,-29,28,28,s[0]);stoneRing(c,0,-29,18,17,10,18);
 for(let i=-17;i<=17;i++){
  const t=-29-Math.round(Math.sqrt(18**2-i**2));
  box(c,i,t,1,-t,i%6===0?timber[0]:i%6===1?timber[3]:timber[1]);
 }
 for(const k of [-1,1]){
  for(let i=0;i<3;i++)block(c,k*22-5,-30+i*10,11,11,3);
  for(const y of [-27,-11])relief(c,k*9-8,y,16,5,b,3);
  line(c,b[3],[[k*15,-34],[k*4,-23],[k*13,-13]],2);
 }
 gem(c,0,-49,7);skull(c,0,-26);
});
const offering=fixture(72,64,52,c=>{
 oval(c,0,0,23,5,'#171222a0');
 block(c,-19,-8,39,9,3);block(c,-16,-17,33,11,3);
 block(c,-20,-22,41,8,4);box(c,-18,-18,37,1,b[4]);
 relief(c,-7,-18,15,17,red,3);gem(c,0,-10,5);
 for(const k of [-1,1])candle(c,k*13,-21);
 oval(c,0,-24,9,4,b[0]);oval(c,0,-25,8,3,b[4]);oval(c,0,-26,7,2,jade[3]);
});
export function altar(c,parting,time){
 const x=REEDWATCH_ALTAR.x+18,y=REEDWATCH_ALTAR.y+18;
 if(parting>0)shrineEntrance(c,x,y);else sealed(c,x,y);
 const u=x-Math.round(36*parting);
 offering(c,u,y);flame(c,u,y-26,time,true);
}
function flame(c,x,y,time,green){
 const f=Math.floor(time*8),k=pick(4,f,x);
 const ramp=green?['#0b875a','#50ee86','#e2ffad']:['#db4d24','#ffad32','#fff3a4'];
 glow(c,x,y-5,25+k,green?'#54f27876':'#ff8e356e');
 for(let i=-4;i<=4;i++){
  const h=4+pick(5,f+i,x)+Math.round(6*(1-Math.abs(i)/4));
  box(c,x+i,y-h,1,h,ramp[0]);box(c,x+i,y-h+3,1,h-3,ramp[1]);
  if(Math.abs(i)<3)box(c,x+i,y-h+6,1,h-6,ramp[2]);
 }
 box(c,x+k-3,y-16-k,1,2,ramp[1]);box(c,x+3,y-11-k,1,2,ramp[2]);
}

export function post(c,x,y,on,ward=false,time=0){
 oval(c,x+1,y+1,8,3,'#1414258a');
 relief(c,x-4,y-7,9,9,s,3);relief(c,x-3,y-35,7,30,timber,3);
 for(const v of [-32,-30,-12,-10]){box(c,x-4,y+v,9,2,b[1]);box(c,x-3,y+v,6,1,b[4]);}
 line(c,timber[0],[[x,y-20],[x+11,y-33]],4);line(c,timber[4],[[x,y-21],[x+11,y-34]],2);
 relief(c,x-6,y-37,24,5,timber,3);
 box(c,x+12,y-33,2,7,b[0]);box(c,x+12,y-32,1,5,b[4]);
 const u=x+13,v=y-17;
 cut(c,s[0],[[u-7,v-5],[u,v-12],[u+8,v-5],[u+6,v+6],[u,v+9],[u-6,v+6]]);
 relief(c,u-6,v-6,13,13,b,3);
 box(c,u-4,v-5,9,10,on?(ward?jade[3]:'#e7933d'):'#26313b');
 if(on){
  glow(c,u,v,28,ward?'#50ec9482':'#ff9c3577');
  box(c,u-3,v-4,7,8,ward?jade[5]:'#ffce70');box(c,u-1,v-3,3,6,ward?jade[6]:'#fff7bd');
  box(c,u-1+pick(4,x,Math.floor(time*6)),v-4,1,3,'#ffffe6');
 }else line(c,'#909682',[[u-2,v],[u,v-3],[u+2,v],[u,v+3],[u-2,v]]);
 box(c,u-7,v-6,15,2,b[2]);box(c,u-6,v-6,11,1,b[4]);
 box(c,u-2,v+7,4,4,red[2]);box(c,u-1,v+7,1,3,red[5]);
}
export function gate(c,open){
 const {x,y,h}=REEDWATCH_GATE;
 for(const v of [y,y+h]){
  relief(c,x,v-19,10,23,timber,3);
  relief(c,x-1,v-22,12,6,b,3);
  box(c,x-1,v-9,12,3,b[2]);box(c,x,v-9,9,1,b[4]);
 }
 if(open)return;
 for(let i=0;i<h;i+=6){
  const v=y+i;
  relief(c,x+2,v-14,10,20,timber,2+i%2);
  line(c,red[3],[[x+2,v-11],[x+10,v-8]],2);
 }
 gem(c,x+7,y+7,7);
}
