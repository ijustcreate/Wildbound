import {coachPixels} from './coach-pixels.mjs';
import {RV_LOFT} from './rv-loft-layout.mjs';
import {timeBarrierVisual} from './car-time-speed.mjs';

const ink=0x171f22,rubber=0x24292a,chrome=0xb9b9a7,steel=0x737b78,white=0xfff1ca,
 amber=0xff9c35,cream=0xf4daba,teal=0x16645a,gold=0xe99c32,cyan=0x53dce7;
// Enamel ramps run from recessed shadow to sunlit bevel.
const paints={
 pickup:[0x202627,0x303635,0x3a403f,0x4a504e,0x656961],
 'pickup-red':[0x502426,0x772f2b,0x933d37,0xac5049,0xd37261],
 'time-machine':[0x484e53,0x72777b,0x93979a,0xb5b7b8,0xe0dddd],
 rv:[0x795a46,0xb59274,0xe2c2a1,0xf9e2c6,0xfff4d9],
};
const circle=(n,f)=>Array.from({length:n},(_,i)=>f(i*Math.PI*2/n));

// Same depth-tested native line renderer as the original conduits. A short
// leading arc travels physically along the tube, rather than flashing the car.
function mixColor(base,hot,t){const k=Math.max(0,Math.min(1,t));return (Math.round((base>>16&255)*(1-k)+(hot>>16&255)*k)<<16)|(Math.round((base>>8&255)*(1-k)+(hot>>8&255)*k)<<8)|Math.round((base&255)*(1-k)+(hot&255)*k);}
function fluxPulse(line,path,fx,offset=0){
 if(!fx?.flux)return;
 let length=0;const lengths=[];
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],d=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
  lengths.push(d);length+=d;
 }
 const head=((fx.phase+offset)%1)*length,width=Math.max(5,length*.14);
 const color=mixColor(cyan,0xd5fdff,.38+.62*fx.flux);
 // A wrapped tail travels continuously even at the cycle boundary.
 let start=0;
 for(let i=0;i<lengths.length;i++){
  const span=lengths[i],a=path[i],b=path[i+1];if(span<=0)continue;
  const at=t=>a.map((n,k)=>n+(b[k]-n)*t);
  for(const lead of [head,head+length]){
   const lo=Math.max(start,lead-width),hi=Math.min(start+span,lead);
   if(hi<=lo)continue;
   line([at((lo-start)/span),at((hi-start)/span)],color,2);
   const tip=Math.max(lo,lead-width*.38);
   if(hi>tip)line([at((tip-start)/span),at((hi-start)/span)],mixColor(color,0xffffff,.52*fx.flux),1);
  }
  start+=span;
 }
}

function tire(p,v,x,y,r,heat=0){
 const steer=y<0?v.wheelAngle||0:0,c=Math.cos(steer),s=Math.sin(steer),sign=Math.sign(x);
 const at=(a,b,h)=>[x+sign*a*c-b*s,y+sign*a*s+b*c,h+r];
 const ring=(a,radius)=>circle(24,t=>at(a,radius*Math.sin(t),radius*Math.cos(t)));
 const inner=ring(-6,r),outer=ring(5,r);
 for(let i=0;i<24;i++){
  const k=(i+1)%24;
  p.face([inner[i],outer[i],outer[k],inner[k]],i<6||i>=18?0x343938:ink,true);
 }
 p.face(outer,heat?mixColor(0x202628,0x694129,heat*.72):0x202628,true);
 for(const [radius,color] of [[.85,0x303536],[.72,ink],[.61,0xc6c7b8],[.5,0xa8a996],[.32,0x858778],[.19,0xd6d3b8]]){
  p.face(ring(5,r*radius),heat&&(radius===.85||radius===.61)?mixColor(color,radius===.85?0x9b532c:0xefb16a,heat*.78):color,true);
 }
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3-(v.wheelRotation||0);
  p.face(circle(6,t=>at(5,Math.sin(a)*r*.43+1.2*Math.cos(t),Math.cos(a)*r*.43+1.2*Math.sin(t))),ink,true);
 }
}

export function drawCoach(c,v,g,lampState='day'){
 const p=coachPixels(v),{s,e,face,box,top,side,end,line,label}=p;
 const rv=v.kind==='rv',time=v.kind==='time-machine',truck=!rv&&!time;
 const flux=time?timeBarrierVisual(v):null;
 const [deep,shade,body,light,shine]=paints[v.kind];
 const w=v.w*.45,h=v.h*.48,r=truck?14:rv?13:12,axles=[-v.h*.3,v.h*.28];
 const belt=truck?36:rv?34:29,front=rv?-77:time?-41:-45,back=rv?-24:time?14:4;
 const roof=rv?64:time?46:55,a=rv?-64:time?-12:-20,b=back-(time?5:2),R=w-(time?7:4);
 const glass=time?0x1354652:0x14c6260,glint=time?0x14c5f6d:0x1687b70;
 const red=v.braking?0xff7652:0xcb3925;
 for(const y of axles)for(const sign of [-1,1])tire(p,v,sign*(w-4),y,r,flux?.heat||0);
 // The narrow subframe stays behind the wheels. The fender skins end
 // at the opening, leaving the full sidewalls and steering visible.
 box(5-w,6-h,9,w-5,h-6,19,deep,rubber);
 const skin=(y,z,Y,Z,color)=>side(s*w,y,z,Y,Z,color);
 const arch=r+2;
 let from=-h;
 for(const y of axles){
  skin(from,10,y-arch,belt,body);skin(from,10,y-arch,14,shade);
  const arc=[];
  for(let i=0;i<=14;i++){
   const t=i*Math.PI/14;
   const Y=y-arch*Math.cos(t),z=r+arch*Math.sin(t);
   if(i){
    const [,last,height]=arc[i-1];
    face([[s*w,last,height],[s*w,Y,z],[s*w,Y,belt],[s*w,last,belt]],body);
   }
   arc.push([s*w,Y,z]);
  }
  line(arc,deep,3);line(arc.map(([x,y,z])=>[x,y,z+1.4]),light);
  from=y+arch;
 }
 skin(from,10,h,belt,body);skin(from,10,h,14,shade);
 const sill=truck?31:rv?31:26;
 skin(-h,sill,h,sill+1,light);skin(-h,sill+2,h,belt,body);
 skin(front-2,12,front, belt,deep);skin(back-1,11,back+1,belt,deep);
 skin(front,17,back,19,shade);skin(back-10,belt-4,back-3,belt-1,ink);
 skin(back-9,belt-3,back-3,belt-2,white);
 for(const y of [-h+2,h-6])skin(y,22,y+4,24,amber);
 top(-w,-h,w,rv&&v.cutaway?front:back,belt,body);
 // Raised centre pressing, twin creases and chamfered front corners.
 const l=w*.61;
 top(-l,3-h,l,front,belt+1,light);
 for(const k of [-1,1]){
  top(k*l,3-h,k*(l+1.5),front,belt+1,shade);
  top(k*(l-1),3-h,k*l,front,belt+1,shine);
  top(k*(w-3),2-h,k*(w-1),front,belt,light);
 }
 top(-w+2,-h,w-2,3-h,belt,light);
 line([[-w+2,-h,belt],[w-2,-h,belt]],shine);
 // A folded leading edge shades the nose beneath the bonnet.
 const y=e*h;
 if(rv&&v.cutaway&&e>0){
  end(y,-w,9,-31,belt,body);end(y,6,9,w,belt,body);
  end(y,-31,9,6,23,deep);
 }else end(y,-w,9,w,belt,body);
 box(-w-1,y-2,8,w+1,y+2,15,steel,ink,rv?chrome:rubber);
 end(y+e*2,-w+2,9,w-2,11,ink);
 if(e<0){
  end(y,-w+1,15,w-1,belt-2,deep);
  end(y,-w+2,16,w-2,belt-3,ink);
  const grill=w*.54;
  for(let z=18;z<belt-3;z+=5)end(y,-grill,z,grill,z+2,time?0x494e52:steel);
  for(const k of [-1,1]){
   end(y,k*(grill+2),time?16:18,k*(w-4),belt-5,chrome);
   end(y,k*(grill+3),time?17:19,k*(w-5),belt-6,lampState==='off'?0x747d70:white);
   end(y,k*(w-5),18,k*(w-2),belt-5,amber);
   end(y-2,k*(w-10),11,k*(w-5),13,amber);
  }
  end(y,1-w,belt-3,w-1,belt-1,shade);
  for(const k of [-1,1]){
   end(y,k*(grill+4),belt-9,k*(w-6),belt-7,lampState==='off'?0x9ba395:0xfffbed);
   if(!time)end(y,k*(grill+4),18,k*(w-6),20,0xe7bb73);
  }
  if(!time)end(y-2,-7,9,7,14,chrome);
 }else{
  end(y+2,-8,9,8,14,chrome);
  for(const k of [-1,1]){
   const dx=time?17:8;
   end(y,k*(w-dx),15,k*w,belt-1,ink);
   end(y,k*(w-dx+1),17,k*(w-1),belt-3,red);
   end(y,k*(w-dx+1),21,k*(w-1),24,amber);
  }
 }
 // Cab surrounds and glass share the same taper, leaving a solid A-pillar.
 function pane(quad,color,u=0,U=1,t=0,T=1){
  const at=(u,t)=>quad[0].map((_,i)=>(1-t)*(quad[0][i]*(1-u)+quad[1][i]*u)+t*(quad[3][i]*(1-u)+quad[2][i]*u));
  face([at(u,t),at(U,t),at(U,T),at(u,T)],color);
 }
 const stripe=(quad,u,U,t,T,skew,color)=>{
  const lerp=(x,h)=>quad[0].map((_,i)=>(1-h)*(quad[0][i]*(1-x)+quad[1][i]*x)+h*(quad[3][i]*(1-x)+quad[2][i]*x));
  face([lerp(u,t),lerp(U,t),lerp(U+skew,T),lerp(u+skew,T)],color);
 };
 // Both windscreens are inclined. Even with the rear facing the camera
 // a strip of the front pane can be visible beyond the roof.
 for(const rear of [false,true]){
  // In the RV cutaway that rear cab pane is an open aisle, not glass.
  if(rv&&v.cutaway&&rear)continue;
  const Y=rear?back:front,K=rear?b:a;
  const wind=[[-w,Y,belt],[w,Y,belt],[R,K,roof],[-R,K,roof]];
  pane(wind,body);pane(wind,ink,.035,.965,.035,.96);
  pane(wind,glass,.067,.933,.13,.87);
  pane(wind,glint,.075,.92,.78,.86);
  // Grow the reflected sky band as the sloped glass turns away.
  // At either exact profile both sides have the same amount of reflection.
  const reflection=Math.max(0,Math.min(1,.35+Math.cos(v.heading||0)));
  if(!rear&&reflection>0)pane(wind,time?0x15a7889:0x1779284,.07,.93,.68-.47*reflection,.68);
  // Upholstery and the wheel remain subdued behind tinted glass.
  if(!rear){
   const seat=time?0x1263442:0x1364644;
   for(const u of [.18,.57]){
    pane(wind,seat,u,u+.24,.14,.41);
    pane(wind,seat,u+.03,u+.21,.4,.5);
    pane(wind,seat,u+.055,u+.185,.49,.59);
   }
   const wheel=Array.from({length:13},(_,i)=>{
    const theta=i*Math.PI/12,t=.15+.18*Math.sin(theta);
    return [(.41+.22*Math.cos(theta))*(w*(1-t)+R*t),Y+(K-Y)*t,belt+(roof-belt)*t];
   });
   line(wheel,0x1263334,2);
  }
  stripe(wind,.09,.15,.22,.78,.14,glint);
  stripe(wind,.18,.20,.22,.78,.14,glint);
  if(!rear)stripe(wind,.69,.74,.21,.78,.14,glint);
  if(!rear)for(const k of [.12,.53])pane(wind,ink,k,k+.29,.11,.16);
 }
 const door=[[s*w,front,belt],[s*w,back,belt],[s*R,b,roof],[s*R,a,roof]];
 pane(door,body);pane(door,ink,.055,.91,.035,.92);
 pane(door,glass,.12,.85,.15,.82);stripe(door,.28,.37,.16,.81,-.14,glint);
 if(time){
  pane(door,shade,.83,.93,0,1);
  pane(door,light,0,.09,0,1);
  // Join the two windshield posts to the roof lip, including the far post.
  const frontGlass=[[-w,front,belt],[w,front,belt],[R,a,roof],[-R,a,roof]];
  for(const left of [0,.943]){
   pane(frontGlass,deep,left,left+.057,0,1);
   pane(frontGlass,shine,left+.012,left+.046,0,1);
  }
  line([[-R,a,roof+2],[R,a,roof+2]],chrome,2);
  skin(-h,16,h,18,ink);
  skin(-20,20,9,24,light);
  skin(3,21,9,24,rubber);
  line([[s*w,13,27],[s*w,8,12],[s*w,-21,12],[s*w,-24,26]],deep);
 }
 for(const k of [-1,1]){
  if(time&&k!==s&&Math.abs(Math.sin(v.heading||0))>.85)continue;
  const x=k*(w+4);
  box(x-3,front+2,belt-1,x+3,front+9,belt+(rv?15:7),steel,ink,rubber);
  end(front+9,x-2,belt+1,x+2,belt+(rv?13:5),steel);
  line([[k*(w-1),front+8,belt+1],[x,front+7,belt+1]],ink,2);
 }
 if(!rv||!v.cutaway){
 box(-R-1,a-1,roof-2,R+1,b+1,roof+1,body,deep,shade);
 top(1-R,a+1,R-1,b-1,roof+2,light);
 line([[2-R,a,roof+2],[R-2,a,roof+2]],shine);
 line([[s*R,a,roof+1],[s*R,b,roof+1]],shade);
 line([[-R,b,roof+1],[R,b,roof+1]],body);
 }
 if(!rv){
  const lip=5-h;
  top(2-w,lip,w-2,lip+1,belt+1,light);
  top(-l,front-3,l,front,belt+1,body);
  top(-l+2,front-2,l-2,front,belt+1,shade);
  top(-l+2,front-1,l-2,front,belt+1,deep);
  if(time){
   top(-l+1,lip+1,l-1,front-4,belt+1,0xb9b9b9);
   top(-l,lip,l,lip+1,belt+1,shine);
  }
  line([[1-w,-h,belt],[w-1,-h,belt]],light);
 }
 if(truck){
  top(-w,back,w,h,26,0x252a29);
  for(let i=-30;i<=30;i+=6){
   top(i,back,i+3,h-3,26,0x414440);top(i,back,i+1,h-3,26,0x50514b);
   top(i,back,i+3,back+12,26,0x303430);
   top(i,back,i+3,back+4,26,0x222524);
  }
  for(const k of [-1,1]){
   side(k*(w-4),back,26,h,belt,0x303533);
   top(k*(w-4),back,k*w,h,belt,ink);
   top(k*(w-1.5),back,k*w,h,belt,light);
  }
  end(back,-w,26,w,belt,deep);end(h-4,-w,26,w,belt,shade);
  top(-w,h-4,w,h,belt,ink);
  skin(back+2,15,h-3,17,shade);
  skin(back+2,belt-2,h-2,belt,shade);
  if(e>0){
   end(h,8-w,16,w-8,belt-2,shade);end(h,9-w,17,w-9,belt-3,body);
   label(h,30,'TOYIAM',1.35,white);
  }
 }else if(time)machine(p,w,h,back,roof,flux);
 else motorhome(p,w,h,v.cutaway,v.cooking);
 p.finish(c,g,rv?-51:time?-5:-16);
}

function machine(p,w,h,back,roof,fx){
 const {s,e,box,top,side,end,line,face}=p;
 box(-w,back,24,w,h,30,0x363d40,0x7f8689,ink);
 for(let y=back+3;y<h-2;y+=5)top(3-w,y,w-3,y+2,31,0x52595a);
 for(const k of [-1,1]){
  const x=k*22;
  // A pair of flared exhausts. The far wall and the inner vanes remain
  // visible above the body at the two profile headings.
  const base=46,tip=67,inner=x-9,outer=x+9;
  for(const u of [inner,outer]){
   face([[u,base,32],[u,tip,32],[u,tip,57],[u,base,48]],0x222a2e);
   for(const z of [35,44]){
    face([[u,base,z],[u,tip,z+8],[u,tip,z+11],[u,base,z+3]],0x555e60);
   }
   line([[u,base,32],[u,base,48],[u,tip,57],[u,tip,32]],ink,2);
  }
  end(base,inner,32,outer,48,0x292f33);
  end(tip,inner,32,outer,57,ink);
  for(const z of [35,40,45,50,55])end(tip,inner+1,z,outer-1,z+1.5,0x4f5655);
  face([[inner,base,48],[outer,base,48],[outer,tip,57],[inner,tip,57]],0x373e40);
  for(let i=2;i<20;i+=4){
   const a=base+i,z=48+i*9/21;
   face([[inner+2,a,z],[outer-2,a,z],[outer-2,a+2,z+18/21],[inner+2,a+2,z+18/21]],ink);
  }
  line([[inner,tip,57],[inner,base,48],[outer,base,48],[outer,tip,57]],0x596061);
  // The buttress behind the door tapers into the rear fender.
  const X=k*w;
  face([[X,13,29],[k*31,10,46],[k*33,66,34],[X,66,29]],0x979fa3);
  face([[k*31,10,46],[k*33,66,34],[k*26,61,30],[k*24,14,30]],0x535c62);
  face([[X,18,31],[k*34,18,41],[k*35,49,32]],0x293941);
  line([[X,15,29],[k*31,10,46],[k*33,66,34]],chrome,2);
  const tube=[[k*13,20,49],[k*26,14,47],[k*32,12,46],[k*37,16,44],[k*37,59,34],[k*37,66,32],[k*37,66,19]];
  line(tube,ink,4);line(tube,cyan,2);fluxPulse(line,tube,fx,k===1?.15:0);
  line([[k*11,19,45],[k*16,24,41],[k*16,36,36],[k*22,45,40]],steel,5);
  line([[k*11,19,46],[k*16,24,42],[k*16,36,37],[k*22,45,41]],chrome);
  if(e>0){
   end(h+2,k*11,11,k*30,14,cyan);
   for(const x of [21,26,31])end(h,k*x,18,k*(x+2),25,0xf25737);
  }
 }
 const pipe=[[s*w,-17,12],[s*w,16,12],[s*w,29,28],[s*w,57,28],[s*w,65,15]];
 line(pipe,ink,3);line(pipe,cyan);fluxPulse(line,pipe,fx,.35);
 // Stack the brass reaction chamber just behind the roof, clear of the vents.
 for(const [z,Z,r,col,lit] of [
  [30,42,15,0x343d40,steel],[42,47,16,0x785435,0xc49048],
  [47,50,15,0x334547,cyan],[50,53,16,0x986335,0xe6a34a],
  [53,55,13,0x66472c,0xd39949],[55,58,9,0x434241,ink],
  [58,67,7,0xaf7337,0xffce73],[67,69,8,0xd89843,0xffda85],[69,70,4,ink,ink]
 ]){
  const ring=circle(20,t=>[r*Math.cos(t),26+r*Math.sin(t),Z]);
  ring.forEach((q,i)=>{
   const next=ring[(i+1)%20];
   face([q,next,[next[0],next[1],z],[q[0],q[1],z]],i%5===0?lit:i%5===1?0x705331:col);
  });
  face(ring,lit);
  if(Z===50){const loop=[...ring,ring[0]];line(loop,cyan);fluxPulse(line,loop,fx,.6);}
 }
 for(const x of [-29,26])top(x,-12,x+3,9,roof+3,steel);
 side(s*w,-h,16,-35,18,rubber);
}

function motorhome(p,w,h,cutaway,cooking){
 const {s,e,box,face,side,top,end,line,label}=p;
 if(cutaway){
  lounge(p,w,h,cooking);
  box(-31,h,10,6,h+10,14,steel,ink);
  top(-29,h+6,4,h+9,14,gold);
  return;
 }
 const panel=(y,z,Y,Z,c)=>side(s*w,y,z,Y,Z,c);
 const shell=0xe9caa6,shadow=0x967356,ivory=0xffeacb;
 box(-w,-25,33,w,h,89,cream,shell,e>0?cream:shadow);
 // Shade beneath the loft, paired steps, and the truck cab's belt stripe.
 panel(-77,24,-25,30,teal);
 panel(-75,57,-25,61,shadow);
 box(s*w-3,-51,7,s*w+3,-26,10,chrome,ink);
 panel(-25,31,h,34,cream);
 // Pitched, chamfered overcab brow and a continuous rolled roof.
 const profile=[[-79,68],[-77,76],[-69,87],[-62,90],[-22,90],[-22,64],[-75,64]];
 face(profile.map(([y,z])=>[s*w,y,z]),shell);
 for(let i=0;i<profile.length;i++){
  const [y,z]=profile[i],[Y,Z]=profile[(i+1)%profile.length];
  face([[-w,y,z],[w,y,z],[w,Y,Z],[-w,Y,Z]],i<3?ivory:shadow);
 }
 box(1-w,-64,88,w-1,h-1,92,0xe3c19c,shadow);
 box(3-w,-62,91,w-3,h-3,94,cream,ivory);
 top(6-w,-59,w-6,h-6,94,ivory);
 top(8-w,-57,w-8,h-8,94,0xf4d9b4);
 for(const k of [-1,1]){
  const x=k*(w-6);
  for(const y of [28,60,91])box(x-1,y,94,x+1,y+2,100,ink,steel);
  box(x-1,28,99,x+1,93,101,steel,ink);
 }
 for(const [x,y,rise] of [[-18,-46,4],[18,58,4],[0,1,12]]){
  const r=rise===4?9:19,z=94+rise;
  top(x-r+2,y+4,x+r+4,y+r*1.5+5,94,0xc4a987);
  box(x-r-1,y-1,94,x+r+1,y+r*1.5+1,96,shadow,ink);
  box(x-r,y,96,x+r,y+r*1.5,z,ivory,0xc7a884);
  top(x-r+2,y+2,x+r-2,y+r*1.5-2,z,0xfff4df);
  if(rise>4)for(let j=5;j<22;j+=3)top(x-r+5,y+j,x+r-5,y+j+1,z,0xdabf9e);
  if(rise>4){
   for(let i=-16;i<17;i+=3)end(e>0?y+r*1.5:y,i,97,i+1.5,z-1,rubber);
   for(let i=2;i<26;i+=3)side(s*r,i,97,i+1,z-2,steel);
  }
 }
 // Broad, curved bands, with separate hatches below the sill.
 for(let y=-25;y<h;y+=2){
  const t=(y+25)/(h+25),z=34+11*t*t-4*Math.sin(t*6);
  panel(y,z,y+2,z+6,teal);
  panel(y,z+7,y+2,z+10,gold);
 }
 for(const y of [-23,-3,17,78]){
  panel(y,14,y+17,29,shadow);panel(y+1,15,y+16,28,cream);panel(y+12,21,y+14,24,ink);
 }
 panel(-24,81,h,83,0xfbe5c3);
 panel(-24,84,h,86,shadow);panel(-23,86,h,88,ivory);
 function curtains(draw,x,y,X,Y,count){
  draw(x-2,y-2,X+2,Y+2,shadow);draw(x-1,y-1,X+1,Y+1,ink);
  draw(x+1,y+1,X-1,Y-1,0x253c3e);
  const span=(X-x)/count;
  for(let i=0;i<count;i++){
   const left=x+i*span;
   for(let j=0;j<6;j++){
    const u=left+1+j*(span-2)/6;
    draw(u,y+2,u+(span-2)/6,Y-2,[0x397061,0x609880,0x477766,0x78a88a,0x4b806c,0x345e58][j]);
   }
   draw(left,y,left+1.5,Y,ink);
   draw(left+2,Y-4,left+span-1,Y-2,0x365748);
   draw(left+span-4,y+2,left+span-1,Y-2,0x2d4a43);
  }
 }
 curtains(panel,-62,70,-40,81,1);curtains(panel,-18,55,29,79,3);
 curtains(panel,36,59,49,79,1);curtains(panel,57,59,92,79,2);
 for(const z of [24,29,34,39,44,49,54,59,64,69,74,79,84])panel(-25,z,-24,z+2,shadow);
 // The return bars rise above the roof and can be spotted from either end.
 for(const x of [18,40]){
  line([[x,h+4,18],[x,h+4,101],[x,h-7,101],[x,h-7,94]],ink,3);
  line([[x,h+4,18],[x,h+4,101],[x,h-7,101]],steel);
 }
 for(let z=16;z<97;z+=8){
  end(h+3,18,z,40,z+2,ink);
  end(h+3,19,z+2,39,z+3,steel);
 }
 // Rear entry beside the ladder. The tread remains visible from above.
 box(-31,h,10,6,h+10,14,steel,ink);
 top(-29,h+6,4,h+9,14,gold);
 if(e>0){
  const rear=(x,z,X,Z,c)=>end(h+1,x,z,X,Z,c);
  rear(-31,15,6,82,shadow);rear(-30,16,5,81,ink);
  rear(-28,18,3,79,ivory);rear(-26,19,2,77,teal);
  curtains(rear,-22,51,-2,72,1);
  rear(-22,24,-3,38,0x103e39);rear(-21,25,-4,37,0x347767);
  rear(-6,41,2,48,ink);rear(-5,44,1,47,gold);
  for(const z of [27,65])rear(-31,z,-27,z+6,chrome);
  rear(-28,17,3,20,chrome);
  for(const k of [-1,1])end(h,k*34,35,k*40,41,0xb43d24);
 }
 for(const y of [-71,h-1]){
  for(const x of [-36,-16,0,16,36]){
   box(x-3,y-2,84,x+3,y+1,87,gold,amber,0xd86c24);
  }
 }
 if(e<0){
  // Raised mountain badge on the forward slope.
  const ridge=[[-19,79],[-9,84],[-6,82],[0,87],[5,83],[8,85],[18,79]];
  line(ridge.map(([x,z])=>[x,-77+(z-76)*8/11,z]),teal,2);
  label(-79,78,'Wildbound',1,ink);
 }
}

function lounge(p,w,h,cooking){
 const {top,side,end,box,line,s}=p;
 const oak=0x8f5332,wood=0xc88143;
 // Under the loft, the cab has its own floor and two proper low
 // seats on either side of the open aisle. Outer bonnet stays opaque.
 box(-w,-76,15,w,-23,24,oak,0xb6906a);
 top(-w+3,-74,w-3,-24,24,wood);
 for(const sx of [-24,24]){
  box(sx-10,-58,24,sx+10,-40,32,0x465f55,0x2e4540);
  box(sx-11,-42,32,sx+11,-39,44,0x638071,0x304a43);
 }
 box(-w,-23,15,w,h,24,oak,0xb6906a);
 for(let y=-22;y<94;y+=7)top(-41,y,41,y+6,24,0xc4834a);
 top(-18,10,18,79,25,teal);top(-16,12,16,77,25,gold);top(-14,14,14,75,25,0x38665d);
 for(let y=18;y<76;y+=9)top(-11,y,11,y+2,25,0x629080);
 // Loft floor and mattress sit directly above the cab, below the outer roof.
 box(-39,-76,62,39,-24,66,oak,0x76523b);
 top(-37,-74,37,-26,66,wood);
 // One crosswise twin with its single pillow on the vehicle-right end.
 const m=RV_LOFT.mattress,b=RV_LOFT.pillow;
 box(m.x,m.y,66,m.X,m.Y,m.z,0xe7cba5,0xb38e69);
 top(m.x+2,m.y+2,m.X-2,m.Y-2,m.z,0x5c8175);
 for(let x=m.x+5;x<m.X-6;x+=7)top(x,m.y+4,x+1,m.Y-4,m.z,0x85a99a);
 box(b.x,b.y,70,b.X,b.Y,b.z,white,cream);
 top(b.x+2,b.y+2,b.X-2,b.Y-2,b.z,0xfff5d8);
 // A real side ladder connects the lounge aisle to the over-cab loft.
 const {foot,top:landing}=RV_LOFT;
 for(const offset of [-5,5]){
  line([[foot.x+offset,foot.y,foot.z],[landing.x+offset,landing.y,landing.z]],ink,3);
  line([[foot.x+offset,foot.y,foot.z+1],[landing.x+offset,landing.y,landing.z]],0xc6ae84,1);
 }
 for(let i=1;i<=6;i++){
  const t=i/7,x=foot.x+(landing.x-foot.x)*t,y=foot.y+(landing.y-foot.y)*t,z=foot.z+(landing.z-foot.z)*t;
  line([[x-5,y,z],[x+5,y,z]],oak,3);
  line([[x-4,y,z+1],[x+4,y,z+1]],0xe3c18a,1);
 }
 box(-38,-27,26,-32,-23,64,oak,wood);
 box(32,-27,26,38,-23,64,oak,wood);
 // Split the cab seats around a clear central walk-through; no bulkhead
 // blocks the visual opening between the driving area and the lounge.
 for(const [a,b] of [[-40,-10],[10,40]]){
  box(a,-21,24,b,6,32,gold,oak);
  top(a+2,-18,b-2,4,33,0xe29b3d);
  for(let x=a+6;x<b-3;x+=6)top(x,-17,x+2,3,33,0xffc156);
  box(a+4,-17,33,b-4,-5,36,white,cream);
 }
 box(-40,11,24,-22,83,38,cream,oak);
 for(const y of [14,36,58]){
  side(s<0?-40:-22,y,25,y+19,36,wood);
  side(s<0?-40:-22,y+6,32,y+13,34,ink);
 }
 top(-38,16,-24,39,38,steel);top(-36,18,-26,37,38,chrome);
 top(-39,45,-23,79,38,steel);
 for(const y of [50,64]){
  top(-37,y,-26,y+10,38,ink);
  top(-35,y+2,-28,y+8,38,chrome);
  top(-34,y+3,-29,y+7,38,rubber);
  top(-25,y+2,-23,y+5,38,amber);
 }
 box(-30,92,24,6,101,26,ink,steel);
 for(let x=-28;x<4;x+=7)top(x,93,x+4,99,26,gold);
 if(cooking){
  box(-39,48,39,-24,63,42,ink,steel);
  top(-37,50,-26,61,43,cooking==='ready'?0x914321:0xd87237);
  top(-35,51,-28,54,43,gold);
  if(cooking==='hot')side(s<0?-39:-24,49,38,62,40,amber);
 }
 for(const y of [12,63]){
  box(22,y,24,41,y+22,34,0x518974,teal);
  top(23,y+1,36,y+3,34,0x89b9a0);
  top(23,y+18,36,y+20,34,0x356251);
 }
 box(23,38,24,40,59,39,0xf1bb73,wood);
 box(36,12,34,41,86,40,0x5a9682,teal);
}
