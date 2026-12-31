import {createHogwartsFineSlices,drawHogwartsNativeStack,finishHogwartsSlices} from './hogwarts-native-stack.mjs';

const oak=['#332522','#62402d','#805738','#b58a57'];
const brass=['#493323','#81603b','#b3874e','#edc883'];
const iron=['#252829','#414646','#5a6361','#a1a697'];
const linen=['#695544','#9b7d59','#c4aa7e','#e5cda0'];
const blue=['#24363e','#365663','#4c7078','#85aba7'];
const red=['#4a272b','#6e3c3c','#98574b','#bd8262'];
const glass=['#273740','#3c555b','#668287','#a4bcb0'];
const limestone=['#494642','#68615a','#827a6b','#afa28a'];
const fixtures=new Map();

function model(kind,w,d,variant){
 const slices=createHogwartsFineSlices(),{unit}=slices,cx=w/2,cy=d/2;
 function ink(z,x,y,width,depth,color,thickness=1){
  slices.ink(z,x-cx,y-cy,width,depth,color,thickness);
 }
 function solid(z,count,x,y,width,depth,ramp){
  for(let i=0;i<count;i++){
   const top=i===count-1;
   ink(z+i,x,y,width,depth,ramp[0]);
   ink(z+i,x+unit,y,width-2*unit,depth-unit,top?ramp[2]:ramp[1]);
   if(top){
    ink(z+i,x+unit*2,y,width-3*unit,unit,ramp[3]);
    ink(z+i,x+width-unit,y+unit,unit,depth-unit*2,ramp[1]);
   }
  }
 }
 function disc(z,x,y,rx,ry,ramp,thickness=1){
  slices.disc(z,x-cx,y-cy,rx,ry,ramp,thickness);
 }
 function ring(z,x,y,rx,ry,ramp,phase=0){
  slices.ring(z,x-cx,y-cy,rx,ry,ramp,phase);
 }
 function base(){
  disc(0,cx+1,cy+2,w*.49,d*.42,['#211a1888','#211a1866','#211a1888','#211a1844']);
 }
 function books(z,x,y,count,spacing=5){
  const covers=[red,blue,brass,iron];
  for(let i=0;i<count;i++){
   const cover=covers[(i+variant)%covers.length],offset=i*spacing;
   solid(z,2,x+offset,y+(i%2),spacing-1,6,cover);
   ink(z+1,x+offset+unit,y+3+(i%2),spacing-1.5,3,linen[2]);
   ink(z+1.5,x+offset+1,y+5+(i%2),spacing-2,.5,linen[3],unit);
   ink(z+2,x+offset+1,y+1+(i%2),spacing-2,4,cover[2]);
   ink(z+2,x+offset+unit,y+2+(i%2),unit,2,cover[3]);
  }
 }
 base();
 switch(kind){
  case 'readingChair': {
   const cloth=variant%2?red:blue,arm=Math.max(2,Math.min(4,Math.floor(w/5))),leg=w<13?2:3;
   // Classroom D only: a low wooden slat-back, rather than a library wingback.
   // The π heading still points the seat north and the identical cushion
   // height keeps the real train_sit pose planted. Rear rails reveal the pupil.
   if(variant===10||variant===11){
    for(const x of [1,w-leg-1])for(const y of [1,d-leg-1])solid(0,5,x,y,leg,leg,oak);
    solid(4,3,.5,.5,w-1,d-1,oak);
    solid(7,3,1.5,1.5,w-3,d-3,cloth);
    for(const x of [1,w-leg-1])solid(8,7,x,1,leg,1.5,oak);
    solid(12,2,1,1,w-2,1.5,oak);
    solid(10,1,2,1,w-4,1.2,oak);
    // Lower rail with a single narrow center rung; no solid block over torso.
    solid(10,3,w/2-.5,1,1,1.2,oak);
    ink(14,1.5,1,w-3,.5,oak[3],.5);
    break;
   }
   for(const x of [1,w-leg-1])for(const y of [1,d-leg-1])solid(0,5,x,y,leg,leg,oak);
   solid(4,4,1,1,w-2,d-2,oak);
   solid(7,3,arm+1,2,w-2*arm-2,d-4,cloth);
   solid(8,12,1,1,w-2,4,cloth);
   solid(19,2,3,1,w-6,4,cloth);
   for(let z=13;z<19;z+=2){
    for(let x=3+z%3;x<w-4;x+=3.5){
     ink(z,x,5,unit,unit,cloth[0]);
     ink(z+unit,x+unit,5,unit,unit,cloth[2],unit);
    }
   }
   for(const x of [1,w-arm-1]){
    solid(8,6,x,3,arm,d-4,cloth);
    solid(13,2,x,3,arm,d-4,oak);
    solid(14,5,x,2,arm,3,cloth);
   }
   ink(10,arm+1,d-3,w-2*arm-2,unit,cloth[3]);
   if(w-2*arm>4)ink(9,arm+2,d-2,w-2*arm-4,unit,cloth[0],unit);
   for(let x=5;x<w-4;x+=4)ink(8,x,d-3,unit,unit,brass[2],unit);
   break;
  }
  case 'bookCart': {
   for(const x of [3,w-3])for(const y of [3,d-3]){
    for(let z=0;z<5;z++)disc(z,x,y,z%4===0?1.5:2.5,1.8,iron);
    ink(2,x-1,y-1,2,2,brass[2]);
    solid(4,11,x-1,y-1,2,2,oak);
   }
   solid(4,2,1,1,w-2,d-2,oak);
   books(6,4,3,Math.max(1,Math.floor((w-7)/5)));
   solid(12,2,0,0,w,d,oak);
   solid(14,2,0,0,w,2,oak);
   solid(14,5,w-3,2,2,d-4,iron);
   solid(18,2,w-4,2,3,d-4,brass);
   books(14,3,Math.max(3,d-9),Math.max(1,Math.floor((w-7)/5)));
   break;
  }
  case 'globe': {
   const r=Math.max(4,Math.floor(Math.min(w,d)*.40));
   disc(1,cx,cy,r+1,r*.58,oak);
   disc(2,cx,cy,r,r*.55,brass);
   solid(2,6,cx-1.5,cy-1,3,3,oak);
   ring(3,cx,cy,r*.77,r*.45,brass);
   disc(8,cx,cy,r*.78,r*.54,brass);
   const center=9+r;
   const shore=['#3b5047','#67704f','#82906a','#aeaa77'];
   for(let dz=-r+unit;dz<r;dz+=unit){
    const span=Math.sqrt(r*r-dz*dz);
    disc(center+dz,cx,cy,span,span,blue,unit);
    const band=dz/r;
    if(band>-.68&&band<.82){
     const coast=Math.floor((Math.sin(dz*2.1)+Math.cos(dz))*.65)/2;
     const low=cx-span*(band>.45?.55:.65)+coast,extent=span*(band>.62?.6:.88);
     ink(center+dz,low,cy+span*.42,extent,.9,shore[1],unit);
     ink(center+dz,low+unit,cy+span*.55,Math.max(unit,extent-unit),unit,shore[band>-.14?3:2],unit);
    }
    if(band>-.45&&band<.48){
     const coast=band>.18?-.2:.35;
     ink(center+dz,cx+span*.05+coast,cy-span*.65,span*.58,unit,shore[2],unit);
     if(dz>.5&&dz<2.5)ink(center+dz,cx+span*.62,cy-span*.3,unit,unit,shore[3],unit);
    }
   }
   ring(center,cx,cy,r+.55,r+.55,brass);
   const metalRadius=r+.7;
   for(let dz=-metalRadius+.5;dz<metalRadius;dz+=unit){
    const span=Math.sqrt(Math.max(0,metalRadius*metalRadius-dz*dz));
    const z=center+dz,x=cx-span+dz*.15;
    ink(z,x-unit,cy,unit,unit,brass[0],unit);
    ink(z,x,cy+unit,unit,unit,brass[dz>0?3:1],unit);
   }
   disc(center+r,cx+.5,cy,1.5,1,brass);
   break;
  }
  case 'orrery': {
   const r=Math.max(5,Math.floor(Math.min(w,d)*.43));
   disc(1,cx,cy,r,r*.68,oak);
   disc(2,cx,cy,r-1,r*.62,brass);
   solid(3,10,cx-1,cy-1,3,3,brass);
   for(let i=0;i<3;i++){
    const rx=r-2-i,ry=rx*.67,z=7+i*3;
    ring(z,cx,cy,rx,ry,brass,i*.26);
    const a=i*2.04+variant*.64;
    const px=cx+Math.cos(a)*rx,py=cy+Math.sin(a)*ry,shade=i===0?blue:i===1?red:linen;
    disc(z+.5,px,py,2.25,1.6,shade,unit);
    disc(z+1,px,py,2.4,1.65,shade,unit);
    disc(z+1.5,px,py,2,1.5,shade,unit);
    disc(z+2,px,py,1.4,1.1,shade,unit);
    ink(z+2.5,px-unit,py-unit,unit,unit,shade[3],unit);
   }
   for(let z=13;z<18;z++)disc(z,cx,cy,z===13||z===17?2:3,2,brass);
   ink(17,cx-1,cy-1,2,1,'#ffe5ac');
   break;
  }
  case 'standingLamp': {
   const r=Math.max(3,Math.floor(Math.min(w,d)*.38));
   disc(1,cx,cy,r,r*.65,brass);
   disc(2,cx,cy,r*.65,r*.49,brass);
   solid(2,14,cx-1,cy-1,3,2,brass);
   disc(15,cx,cy,r+1,r*.9,brass);
   for(let z=16;z<22;z++)disc(z,cx,cy,r,r*.9,linen);
   disc(22,cx,cy,r+1,r*.9,brass);
   disc(23,cx,cy,r*.7,r*.54,brass);
   disc(24,cx,cy,2,1,brass);
   ink(19,cx-2,cy+r*.42,2,1,'#ffe1a1');
   break;
  }
  case 'vitrine': {
   for(const x of [2,w-5])for(const y of [2,d-5])solid(0,5,x,y,3,3,oak);
   solid(4,4,0,0,w,d,oak);
   solid(8,1,2,2,w-4,d-4,variant%2?blue:red);
   books(8,4,Math.max(2,cy-3),Math.max(1,Math.floor((w-7)/5)));
   for(let z=9;z<15;z++){
    ink(z,1,1,w-2,1,glass[1]);
    ink(z,1,d-2,w-2,1,z%3===0?'#a5c5bb65':'#738e8c39');
    ink(z,1,2,1,d-4,'#7797925b');ink(z,w-2,2,1,d-4,'#7797925b');
    for(const x of [1,w-2])for(const y of [1,d-2])ink(z,x,y,1,1,brass[2]);
   }
   ink(15,1,1,w-2,d-2,'#97bcb229');
   ink(15,2,d-3,w-4,1,glass[3]);ink(15,3,3,w*.28,1,'#c6e0cf6e');
   break;
  }
  case 'passageStatue': {
   solid(0,2,0,0,w,d,limestone);
   solid(2,3,1,1,w-2,d-2,limestone);
   solid(5,1,0,0,w,d,limestone);
   for(let z=6;z<21;z++){
    const taper=(z-6)/15,rx=w*(.39-taper*.14),ry=d*(.36-taper*.06);
    disc(z,cx+taper,cy,rx,ry,limestone);
    ink(z,cx-rx*.4,cy+ry*.72,unit,unit,z%6===0?limestone[3]:limestone[1]);
    ink(z,cx+rx*.42,cy+ry*.49,unit,unit,limestone[1]);
    ink(z+unit,cx-rx*.58+(z%3)*.1,cy+ry*.65,unit,unit,limestone[z%6<3?2:3],unit);
    if(z>=14&&z<=18)disc(z,cx+rx*.64,cy-.8,2,1.6,limestone);
   }
   for(let z=18;z<27;z++){
    const hood=z===26?1.8:z===25?2.6:3.5;
    disc(z,cx+.7,cy-.4,hood,hood*.81,limestone);
    if(z>19&&z<25)ink(z,cx-.3,cy+1.3,2,1,z===23?limestone[0]:limestone[2]);
    if(z===21)ink(z,cx+.4,cy+2.3,1,1,limestone[3]);
   }
   break;
  }
 }
 return finishHogwartsSlices(slices.layers);
}

const libraryKinds=new Set(['readingChair','bookCart','globe','orrery','standingLamp','vitrine','passageStatue']);

// Footprints stay in plan coordinates while the same horizontal slices turn with a fixture's heading.
export function drawHogwartsLibraryFixture(c,{kind,x,y,w,h,angle=0,variant=0}){
 if(!libraryKinds.has(kind))return false;
 const turned=Math.abs(Math.sin(angle))>.72;
 const width=Math.round(turned?h:w),depth=Math.round(turned?w:h);
 const key=`${kind}:${width}:${depth}:${variant}`;
 if(!fixtures.has(key)){
  if(fixtures.size>=64)fixtures.delete(fixtures.keys().next().value);
  fixtures.set(key,model(kind,width,depth,variant));
 }
 const lift=kind==='readingChair'?Math.min(1,Math.max(.6,Math.min(width,depth)/16)):1;
 drawHogwartsNativeStack(c,x+w/2,y+h/2,fixtures.get(key),{angle,lift});
 return true;
}
