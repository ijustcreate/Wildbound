import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';

const looks=Object.freeze({
 'ember-keeper':{
  costume:'cinder',scale:1.01,
  appearance:{skin:'#ab714b',shirt:'#63434e',pants:'#453642',shoes:'#60402d',
   hair:'curls',hairColor:'#493229',face:'classic',eyeColor:'#644333'},
 },
 'cobweb-baker':{
  costume:'nettle',scale:.98,
  appearance:{skin:'#aa704e',shirt:'#ddc6a5',pants:'#4b3545',shoes:'#51372a',
   hair:'braids',hairColor:'#50322b',face:'freckles',eyeColor:'#593b37'},
 },
});

const front=[1,.76,.20,0,0,0,.20,.76];
const back=[0,0,.16,.76,1,.76,.16,0];
const turn=[0,-1,-1,-1,0,1,1,1];
const ink='#32262d';
const coat={shadow:'#47303f',base:'#653f4a',light:'#825663',edge:'#a27372'};
const scarf={shadow:'#693527',base:'#a04b35',light:'#c06a4b'};
const skirt={shadow:'#3b2c3a',base:'#563e4e',light:'#6b4958'};
const linen={shadow:'#9f7d68',base:'#d3b694',light:'#e8cfa9'};
const wrap={shadow:'#5c3d5f',base:'#8c6486',light:'#a77d9a'};
const rect=(c,tone,x,y,w,h)=>{c.fillStyle=tone;c.fillRect(Math.round(x),Math.round(y),w,h);};
const line=(c,tone,x,y,a,b,w=1)=>pixelLine(c,{x,y},{x:a,y:b},tone,w);
const poly=(c,tone,points)=>pixelPolygon(c,points.map(([x,y])=>({x,y})),tone);

export const isHalloweenResident=id=>Object.hasOwn(looks,id);

export function drawHalloweenResident(c,actor,time,animator,size=71){
 const look=looks[actor.npcId??actor.id];
 if(!look)return false;
 animator.draw(c,{...actor,kind:'player',sprite:'player',appearance:look.appearance,
  halloweenCostume:look.costume},time,size*look.scale);
 return true;
}

export function poseHalloweenResident(pose,kind,action){
 const [x,y,z]=pose.chest;
 if(kind==='cinder'){
  const hand=pose.handR;
  pose.handR=[x+8,y+(hand[1]-y)*.35+1.9,z-9.6];
  return;
 }
 // Nettle holds both edges of the tray even while the native feet keep walking.
 const carriedY=y+(action==='run'?7.2:5.8);
 pose.handL=[x-5.4,carriedY,z-6.7];
 pose.handR=[x+5.4,carriedY,z-6.7];
}

function keeperBodice(c,d,x,y,waist,w){
 const shift=turn[d],rear=back[d]>.4,seam=x+shift*(front[d]<.5?2.2:1);
 poly(c,coat.shadow,[[x-w,y-.8],[x-3,y-3],[x+3.2,y-3],[x+w,y-.5],
  [x+w-.9,waist],[x-w+.9,waist+.45]]);
 poly(c,coat.base,[[x-w+1,y-.8],[x-3,y-2],[x+2.6,y-2],[x+w-.7,y+.6],
  [x+w-1.5,waist-.6],[x-w+1.55,waist]]);
 if(rear){
  poly(c,scarf.shadow,[[x-w-.6,y-3],[x-2.5,y-5],[x+4,y-4.5],[x+w+.4,y-2],
   [x+w-1,y+1],[x+w-2,y+4],[x-w+1,waist-.7],[x-w+.2,y+1]]);
  poly(c,scarf.base,[[x-w+.4,y-3],[x+.4,y-4.2],[x+w-.6,y-2.6],[x+w-1.8,y+2],
   [x-w+1.6,waist-1.3],[x-w+.8,y+1]]);
  line(c,scarf.light,x-w+.8,y-2.8,x+w-1.5,y-1,1);
  line(c,scarf.light,x-w+1.7,waist-1.8,x+w-2.3,y+.5,1);
  for(let seamIndex=0;seamIndex<3;seamIndex++){
   const a=x-w+2+seamIndex*1.6,b=waist-1.7-seamIndex*1.1;
   rect(c,scarf.light,a,b,1,2);
  }
 }else{
  poly(c,coat.light,[[seam-2.8,y-1],[seam+.3,y-1.5],[seam+.6,waist-.3],[seam-1.7,waist-.2]]);
  line(c,'#a77978',seam-.7,y+4,seam+.2,waist-1.4);
  poly(c,scarf.shadow,[[x-w-.7,y-2.2],[x-2.3,y-5],[x+2.5,y-5],[x+w+.9,y-2.3],
   [x+w+.3,y+.6],[x+1,y+3],[x-w+.4,y+1.6]]);
  poly(c,scarf.base,[[x-w+.5,y-2.1],[x-2.6,y-4.6],[x+1.7,y-4.3],[x+w-.4,y-2.1],
   [x+w-1,y],[x+1.2,y+2],[x-w+.6,y+.55]]);
  line(c,scarf.light,x-w+.75,y-2.25,x-1.25,y-3.1);
  line(c,scarf.light,x-.5,y-2.8,x+w-1.35,y-1.6);
  rect(c,'#dbc2a0',seam-.6,y+4.1,1,1);
 }
 line(c,'#614331',x-w+.55,waist,x+w-.65,waist,2);
 if(!rear){
  rect(c,'#c18a53',seam-1,waist-1,3,3);
  rect(c,'#573824',seam,waist,1,1);
 }else rect(c,'#8e6351',x-2,waist-.65,4,1);
}

function bakerBodice(c,d,x,y,waist,w){
 const face=front[d],side=turn[d],center=x+side*(face<.5?1.85:1);
 const half=w*(face>.5?.67:.59);
 poly(c,ink,[[center-half,y+1],[center+half,y+.55],[center+half+.6,waist+.7],[center-half-.7,waist+.7]]);
 poly(c,skirt.base,[[center-half+.7,y+1.6],[center+half-.6,y+1.1],[center+half,waist],[center-half,waist+.1]]);
 if(back[d]>.4){
  line(c,linen.shadow,x-w+.9,y-1.55,x+w-1.05,waist-1,1.4);
  line(c,linen.base,x+w-1.05,y-1.4,x-w+1.25,waist-.8,1.4);
  return;
 }
 line(c,ink,center-half+.3,y+.5,x-w*.68,y-1.6,1.4);
 if(face>.38)line(c,ink,center+half-.25,y+.5,x+w*.68,y-1.65,1.4);
 poly(c,linen.light,[[center-2.8,y-2.55],[center,y-.2],[center+2.65,y-2.55],[center+1.3,y],[center,y+1.1],[center-1.6,y]]);
 const buckle=center+(side<0?1:-1)*(half-.35);
 rect(c,'#b0774f',buckle-1,y+1,2,2);
 rect(c,'#d3a46b',buckle-1,y+.7,2,1);
 if(face>.65)rect(c,'#c79461',center+half-1,y+1,2,2);
 rect(c,skirt.light,center-.3,waist-3,1,2);
}

export function drawHalloweenBodice(c,p,d,kind){
 const {x,y}=p.chest,waist=p.pelvis.y;
 const width=Math.max(3.8,Math.abs(p.shoulderL.x-p.shoulderR.x)*.48+1.15);
 if(kind==='cinder')keeperBodice(c,d,x,y,waist,width);
 else bakerBodice(c,d,x,y,waist,width);
}

function keeperHem(c,d,x,y,width,hem){
 const side=turn[d],rear=back[d]>.42,open=x+side*1.7;
 poly(c,ink,[[x-width,y-.75],[x+width,y-.75],[x+width+1.2,hem-1],
  [x+2,hem+1],[x-2,hem+.8],[x-width-1.4,hem-.3]]);
 poly(c,coat.base,[[x-width+.5,y],[x+width-.65,y],[x+width+.38,hem-1.2],
  [x+1,hem+.2],[x-3,hem+.1],[x-width-.65,hem-.85]]);
 poly(c,coat.shadow,[[x+width-1.6,y+.5],[x+width-.5,y],[x+width+.37,hem-1.2],
  [x+1,hem+.2],[x+.6,hem-1.5]]);
 line(c,coat.edge,x-width+.8,hem-1.3,x+width-.7,hem-.8);
 if(rear){
  line(c,coat.light,x-2,y+2,x-3,hem-2);
  line(c,coat.shadow,x+2,y+1,x+3,hem-1);
 }else{
  poly(c,'#3a3140',[[open-.5,y+1],[open+1,y+1],[open+2,hem+1],[open-1,hem+1]]);
  line(c,coat.edge,open-.8,y+.4,open-1.4,hem,1);
  const pouch=x+(side||1)*(width-.85);
  rect(c,'#593d33',pouch-1.5,y+1.5,3,4);
  rect(c,'#996749',pouch-1.4,y+1.5,3,1);
 }
}

function bakerHem(c,d,x,y,width,hem){
 const side=turn[d],face=front[d],rear=back[d]>.42;
 const flare=width+2.4;
 poly(c,ink,[[x-width,y-.5],[x+width,y-.5],[x+flare,hem-1.4],[x+3.6,hem+1.3],
  [x-3.7,hem+1.4],[x-flare,hem-.6]]);
 poly(c,skirt.base,[[x-width+.5,y],[x+width-.65,y],[x+flare-.7,hem-1.25],
  [x+3.1,hem+.45],[x-3.25,hem+.56],[x-flare+.8,hem-.55]]);
 line(c,skirt.light,x-2,y+2,x-4.4,hem-.75);
 line(c,skirt.shadow,x+2,y+2,x+4.1,hem-.55);
 if(rear){
  line(c,linen.base,x-width+.3,y+.25,x+width-.6,y+.45,1.35);
  poly(c,linen.shadow,[[x-3.8,y+.5],[x-1.1,y+1],[x+3.8,y-.1],[x+2.5,y+3.5],[x+1.1,y+2],
   [x+1.4,hem-.2],[x-.3,hem-.6],[x-1.1,y+2.2],[x-2.2,y+3]]);
  line(c,linen.light,x-3,y+.8,x+2.8,y+.75);
  line(c,linen.base,x+.35,y+2.5,x+.5,hem-1.1);
  return;
 }
 const apron=x+side*(face>.38?1.3:2.6),half=width*(face>.38?.83:.50);
 poly(c,linen.shadow,[[apron-half,y],[apron+half,y-.1],[apron+half+.9,hem-2.1],
  [apron-.6,hem-.6],[apron-half-1.1,hem-2]]);
 poly(c,linen.base,[[apron-half+.6,y+.6],[apron+half-.4,y+.5],[apron+half+.45,hem-2.1],
  [apron-.6,hem-1.4],[apron-half-.45,hem-2.15]]);
 line(c,linen.light,apron-half+.3,hem-2.9,apron+half+.2,hem-2.72);
 if(face>.3){
  rect(c,wrap.shadow,apron-2.7,hem-5.35,2,2);
  rect(c,wrap.base,apron-1.8,hem-5.65,1,2);
  rect(c,wrap.base,apron+1.4,hem-5.2,2,1);
 }
}

export function drawHalloweenHem(c,p,d,kind){
 const {x,y}=p.pelvis;
 const width=Math.max(3.3,Math.abs(p.hipL.x-p.hipR.x)*.52+1.65);
 const feet=(p.footL.y+p.footR.y)/2,hem=y+Math.max(5,Math.min(10,feet-y-5));
 if(kind==='cinder')keeperHem(c,d,x,y,width,hem-1);
 else bakerHem(c,d,x,y,width,hem);
}

function keeperCurls(c,head,d){
 const rear=back[d]>.4,x=head.x+turn[d]*-.8,y=head.y;
 const width=front[d]>.4||rear?7:6.1;
 poly(c,'#34282b',[[x-width-.35,y-3.4],[x-width-.5,y-6.7],[x-width+1.35,y-8.65],
  [x-2.4,y-9],[x-1.8,y-10.6],[x+.85,y-10.5],[x+2.1,y-9.5],[x+4.35,y-9.25],
  [x+width+.2,y-7.3],[x+width-.25,y-4.5],[x+width-1.4,y-3.6],
  [x+2.05,y-5.3],[x-.4,y-4.8],[x-2.6,y-6],[x-width+1.3,rear?y-1.15:y-3.1]]);
 poly(c,'#553a31',[[x-width+.55,y-4.1],[x-width+.5,y-6.45],[x-width+1.7,y-7.9],
  [x-2.1,y-8],[x-1.1,y-9.7],[x+.75,y-9.8],[x+2.25,y-8.6],
  [x+4.15,y-8.4],[x+width-.5,y-7],[x+width-1.1,y-4.85],[x+1.85,y-6.1],
  [x-.4,y-5.7],[x-2.65,y-6.65],[x-width+1.65,rear?y-2.2:y-4.15]]);
 rect(c,'#705040',x-width+1.5,y-7.1,3,1);
 rect(c,'#7d5842',x-.9,y-9.15,2,1);
 rect(c,'#6e4939',x+3,y-8.15,2,1);
 if(rear)line(c,'#47312d',x-width+2.1,y-4.7,x+width-1.8,y-4.35,1);
}

export function drawHalloweenHeadwear(c,head,d,kind){
 if(back[d]<.4){
  const cx=head.x+turn[d]*2,cy=head.y;
  for(const s of [-1,1]){
   const ex=cx+s*3;
   if(kind==='cinder'){
    line(c,'#432631',ex-2,cy-4,ex+2,cy-4+s,1);
    rect(c,'#dd8c3c',ex-1,cy-2,2,2);rect(c,'#412331',ex,cy-2,1,2);
    rect(c,'#fff1bd',ex-1,cy-2,1,1);
   }else{
    rect(c,'#ef9771',ex-1,cy+1,3,1);
    rect(c,'#793842',ex,cy+1,1,1);
    line(c,ink,ex,cy-3,ex+s*2,cy-4);
   }
  }
  line(c,'#6c3439',cx-2,cy+2,cx+1,cy+3);rect(c,'#6c3439',cx+2,cy+2,1,1);
 }
 if(kind==='cinder'){keeperCurls(c,head,d);return;}
 const side=turn[d],rear=back[d]>.4,x=head.x+side*.7,y=head.y;
 if(rear){
  poly(c,ink,[[x-6.8,y-4],[x-4.6,y-8],[x+3.2,y-8.4],[x+6.1,y-5.1],[x+5.1,y-.9],
   [x+2.8,y+1.25],[x-3.4,y+1],[x-6,y-1.4]]);
  poly(c,wrap.base,[[x-5.8,y-4],[x-4,y-7.25],[x+3,y-7.48],[x+5.25,y-4.9],[x+4.1,y-.95],
   [x+2.2,y+.1],[x-3.2,y-.05],[x-5.2,y-1.55]]);
  line(c,wrap.light,x-4.15,y-5.9,x+1.9,y-6.9,1);
  line(c,wrap.shadow,x-4,y-4.2,x-.6,y-.45,1);
  line(c,wrap.shadow,x+3.4,y-4.2,x+1.55,y-.4,1);
 }else{
  poly(c,ink,[[x-7.2,y-3.3],[x-5.9,y-7.9],[x-2.2,y-9.7],[x+2.9,y-9.65],
   [x+6.45,y-7.1],[x+6.7,y-3.1],[x+5,y-3.8],[x+3.3,y-6],[x-1.9,y-5.9],[x-5.5,y-2.9]]);
  poly(c,wrap.base,[[x-6.1,y-3.8],[x-5.1,y-7.45],[x-2,y-8.85],[x+2.8,y-8.7],
   [x+5.65,y-6.8],[x+5.7,y-4.35],[x+4.3,y-5.1],[x+2.2,y-6.4],[x-2.1,y-6.45],[x-5.1,y-3.8]]);
  line(c,wrap.light,x-4.45,y-7.3,x-1.5,y-8.35);
  line(c,wrap.shadow,x-.6,y-6.8,x+4.1,y-5.76);
 }
 if(rear||side){
  const tie=x-(side||.25)*(rear?3.2:4.65);
  poly(c,wrap.shadow,[[tie-1.65,y-.4],[tie+.65,y-1],[tie+2.05,y+.2],[tie+.75,y+1.4],
   [tie+1.25,y+3.15],[tie-.8,y+3.32],[tie-1.7,y+1.5],[tie-2.45,y+2.4]]);
  rect(c,wrap.light,tie-.85,y-.38,2,1);
 }
 if(!rear){
  const ear=x-(side||1)*(front[d]>.5?5.15:4.45);
  rect(c,'#6a4227',ear-1,y+2.3,3,3);
  rect(c,'#d9a659',ear-1,y+2.4,2,2);
  rect(c,'#b37f48',ear,y+4.3,1,1);
 }
}

function lantern(c,hand,d,time){
 const x=hand.x,y=hand.y+1;
 const drift=turn[d]*.66+Math.sin(time*2.8)*.55;
 const h=x+drift;
 line(c,'#3b2c28',x-2,y+.3,x+2,y+.5,1.5);
 line(c,'#805631',x-1,y,x-1,y+3);
 poly(c,'#36292b',[[h-2.9,y+2.9],[h+2.5,y+2.3],[h+3.6,y+5],[h+3.15,y+11],
  [h+2.2,y+12.2],[h-2.85,y+12.2],[h-4,y+9.75],[h-3.65,y+5]]);
 rect(c,'#aa6937',h-2.6,y+5,5,6);
 rect(c,'#e9a955',h-1.86,y+5.6,4,5);
 rect(c,'#ffd789',h-1.1,y+6.9,3,3);
 rect(c,'#ffeac2',h-.35,y+7.5,1,2);
 line(c,'#6f452d',h-2.6,y+4.2,h+2.45,y+4.2);
 line(c,'#9f7046',h-2.6,y+10.8,h+2.2,y+10.8);
 rect(c,'#e5b477',h-1.4,y+2.9,2,1);
}

function tray(c,p,d){
 const a=p.handL,b=p.handR;
 const x=(a.x+b.x)/2,y=(a.y+b.y)/2+1.15,slope=(b.x>a.x?b.y-a.y:a.y-b.y)*.36;
 const w=Math.max(5.15,Math.abs(a.x-b.x)*.47+2.45);
 poly(c,'#3f2d28',[[x-w,y-1.2-slope],[x+w,y-1.2+slope],[x+w+.26,y+.75+slope],
  [x+w-.9,y+2.5+slope],[x-w+.55,y+2.6-slope],[x-w-.25,y+.6-slope]]);
 line(c,'#9b6848',x-w+.3,y-.6-slope,x+w-.1,y-.6+slope,1.2);
 line(c,'#6d4937',x-w+.7,y+1.2-slope,x+w-.65,y+1.2+slope);
 const cakes=front[d]>.35||back[d]>.4?[-w*.44,w*.42]:[-w*.30,w*.34];
 for(const [index,dx]of cakes.entries()){
  const cx=x+dx,cy=y+(index===0?-slope:slope)-1.5;
  rect(c,'#703d2d',cx-2,cy-2,4,4);
  rect(c,'#ba6d3c',cx-1.85,cy-.7,4,2);
  rect(c,'#e8a268',cx-1.6,cy-2.05,3,2);
  rect(c,'#f4ca91',cx-.45,cy-2.45,1,1);
 }
}

export function drawHalloweenCarriedProp(c,p,d,kind,time){
 if(kind==='cinder')lantern(c,p.handR,d,time);
 else tray(c,p,d);
}
