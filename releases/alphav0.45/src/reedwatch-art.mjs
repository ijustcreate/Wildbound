import {prepareTrialTiles} from './sister-tiles.mjs';
import {shrineEntrance} from './sister-relics.mjs';
import {pixelLine,pixelPolygon} from './pixel-shapes.mjs';
import {drawBayouLandmark,drawBayouPlant} from './bayou-detail.mjs';
import {drawProp} from './environment.mjs';
import {reedwatchResidents} from './reedwatch.mjs';
import {drawPlayer,playerMotion} from './player-motion.mjs';
import {loadHumanoidArt} from './humanoid-hd.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {REEDWATCH_COSTUMES} from './reedwatch-gear.mjs';
import {REEDWATCH_BOUNDS,REEDWATCH_BANKS,REEDWATCH_LANDING,REEDWATCH_CAMP_SHELTER,REEDWATCH_BLIND,
 REEDWATCH_MILL,REEDWATCH_SHRINE,REEDWATCH_ALTAR,REEDWATCH_RETURN,REEDWATCH_GATE,REEDWATCH_PLANKS,
 REEDWATCH_WARDS,REEDWATCH_TREES,reedwatchActive,reedwatchSurface} from './reedwatch-layout.mjs';

const timber=['#473829','#654a34','#846040','#a17a4e','#c3a275'];
const stone=['#303d35','#48574a','#627260','#788470','#989981'];
const ink='#28352c';
const rose=['#402c2c','#68373a','#904a48','#ac5b51'];
const grounds=new WeakMap();
const castLooks={
 talia:{skin:'#b57c62',hair:'topknot',hairColor:'#e5d0ba'},
 archer:{skin:'#b58368',hair:'none',build:'slender'},
 spirit:{skin:'#83bba2',hair:'none',build:'slender'},
 ventress:{skin:'#e4c9b9',hair:'none',face:'warpaint',build:'slender',heightLevel:'4'},
 daka:{skin:'#b98066',hair:'waves',hairColor:'#d7baa3',heightLevel:'2'},
 talzin:{skin:'#cab69c',hair:'none',face:'warpaint',build:'broad'},
 merrin:{skin:'#d8bdad',hair:'sidepart',hairColor:'#e7d2bf',build:'slender'},
 aktropaw:{skin:'#bd967e',hair:'none',build:'broad'},
 klothow:{skin:'#c19c83',hair:'none',build:'slender',heightLevel:'4'},
 lakesis:{skin:'#caaa91',hair:'none',heightLevel:'2'},
 trooper:{skin:'#a87d6a',hair:'none',build:'broad',heightLevel:'4'},
};

const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
const polygon=(c,v,color)=>pixelPolygon(c,v.map(([x,y])=>({x,y})),color);
const line=(c,x,y,xx,yy,color,width)=>pixelLine(c,{x,y},{x:xx,y:yy},color,width);
const hash=(x,y)=>{
 const n=Math.imul(x+137,1597334677)^Math.imul(y+157,3812015801);
 return ((n^Math.imul(n>>>15,2654435761))>>>0)/4294967296;
};
const intersects=(b,r,pad=0)=>r.x+r.w+pad>b.left&&r.x-pad<b.right&&r.y+r.h+pad>b.top&&r.y-pad<b.bottom;
const seen=(b,p,pad)=>p.x+pad>=b.left&&p.x-pad<=b.right&&p.y+pad>=b.top&&p.y-pad<=b.bottom;

function plank(c,r){
 const {x,y,w,h,axis}=r;
 box(c,x-2,y,w+4,h+6,'#38483b');
 box(c,x,y,w,h+3,timber[1]);
 box(c,x+1,y+1,w-2,h-2,timber[3]);
 const horizontal=axis==='x',end=horizontal?w:h;
 for(let u=2;u<end-2;u+=8){
  const n=hash(x+u,y),shade=timber[n>.78?4:n>.4?3:2];
  if(horizontal){
   box(c,x+u,y+2,Math.min(7,w-u),h-4,shade);
   box(c,x+u+1,y+5+n*12,1,5+n*12,timber[2]);
   box(c,x+u+3,y+h-7,1,2,timber[1]);
  }else{
   box(c,x+2,y+u,w-4,Math.min(7,h-u),shade);
   box(c,x+6+n*10,y+u+1,6+n*15,1,timber[2]);
   box(c,x+w-7,y+u+3,2,1,timber[1]);
  }
 }
 box(c,x+2,y+1,w-4,2,timber[4]);box(c,x,y+h-3,w,3,timber[1]);
}

function boardwalkPosts(c,r){
 const horizontal=r.axis==='x',steps=horizontal?r.w:r.h;
 for(let i=13;i<steps-9;i+=37)for(const side of [0,1]){
  const x=horizontal?r.x+i:r.x+side*r.w;
  const y=horizontal?r.y+side*r.h:r.y+i;
  if((REEDWATCH_PLANKS.some(other=>other!==r&&x>=other.x-5&&x<=other.x+other.w+5&&y>=other.y-5&&y<=other.y+other.h+5)))continue;
  box(c,x-3,y-6,5,12,timber[1]);box(c,x-3,y-6,2,10,timber[3]);
  box(c,x-4,y-7,7,2,timber[4]);
  if((i+side)%3===0){box(c,x-1,y-3,5,7,rose[1]);box(c,x-1,y-3,5,2,rose[3]);}
 }
}

function pavers(c,r,bank=false){
 box(c,r.x,r.y,r.w,r.h+5,bank?'#686248':stone[1]);
 box(c,r.x+1,r.y,r.w-2,r.h,bank?'#8e815c':stone[2]);
 for(let y=r.y+2;y<r.y+r.h-3;y+=12)for(let x=r.x+2;x<r.x+r.w-4;x+=21){
  const n=hash(x,y),w=Math.min(r.x+r.w-x-1,19),h=Math.min(r.y+r.h-y,10);
  box(c,x,y,w,h,bank?(n<.37?'#827851':n<.72?'#958762':'#a0936d'):stone[n<.24?2:n<.78?3:4]);
  if(n>.61)box(c,x+2,y+1,Math.min(w-2,5+n*8),1,bank?'#b1a577':'#a8ab8b');
  if(!bank&&n<.18)box(c,x+3,y+h-2,7,2,'#77814d');
 }
}

function reeds(c,x,y,n){
 box(c,x-7,y,15,2,'#243e39');
 for(let i=0;i<6;i++){
  const q=x-7+i*3,h=4+Math.floor(hash(x+i,y)*15);
  line(c,q,y,q+(i-2)*.8,y-h,i%2?'#697c4e':'#425f42',1);
  if(i%3===0)box(c,q+(i-2)*.8-1,y-h-2,2,4,n>.48?'#aa8952':'#826447');
 }
}

function makeGround(doc){
 const {x,y,w,h}=REEDWATCH_BOUNDS,canvas=doc.createElement('canvas');
 canvas.width=w+12;canvas.height=h+12;
 const c=canvas.getContext('2d');
 c.translate(-x,-y);
 for(let yy=y+7;yy<y+h;yy+=13)for(let xx=x+7;xx<x+w;xx+=15){
  const n=hash(xx,yy),surface=reedwatchSurface(xx,yy);
  if(surface==='shallow'&&n>.23)reeds(c,xx,yy,n);
  if(surface==='water'&&n>.82){
   box(c,xx,yy,6+n*8,1,'#50867a82');
   if(n>.945)drawBayouPlant(c,'lily',xx,yy,Math.floor(n*10000));
  }
 }
 pavers(c,REEDWATCH_BANKS[0],true);
 pavers(c,REEDWATCH_LANDING);
 pavers(c,{x:13585,y:2316,w:119,h:63});
 for(let i=0;i<3;i++)box(c,13604,2371+i*4,83,2,stone[i+1]);
 for(const r of REEDWATCH_PLANKS)plank(c,r);
 plank(c,REEDWATCH_RETURN);
 for(const r of [...REEDWATCH_PLANKS,REEDWATCH_RETURN])boardwalkPosts(c,r);
 return canvas;
}

function glow(c,x,y,color,lit){
 if(!lit)return;
 box(c,x-19,y-3,38,9,color+'21');
 box(c,x-11,y-5,22,10,color+'32');
 box(c,x-6,y-2,12,5,color+'45');
}

export function drawReedwatchGround(c,g,bounds){
 if(!reedwatchActive(g.trainTest)||!intersects(bounds,REEDWATCH_BOUNDS,30))return;
 const doc=c.canvas.ownerDocument;
 if(!grounds.has(doc))grounds.set(doc,makeGround(doc));
 c.drawImage(grounds.get(doc),REEDWATCH_BOUNDS.x,REEDWATCH_BOUNDS.y);
 const q=g.trainTest.reedwatch;
 if(q?.parting)prepareTrialTiles();
 glow(c,13213,2394,'#e9b75f',true);
 for(const [i,p] of REEDWATCH_WARDS.entries())glow(c,p.x,p.y,'#8eea8f',i<(q?.wards??0));
 if(q?.trail&&!q.complete)for(let i=0;i<7;i++){
  const x=13569+Math.round(Math.sin(i*.85)*9),y=2574-i*11;
  box(c,x,y,5,2,i%3?'#658b63':'#ade5a0');
 }
}

function banner(c,x,y,w=12,h=30){
 box(c,x-2,y-2,w+4,3,timber[2]);box(c,x,y,w,h,rose[0]);box(c,x+2,y,w-3,h-3,rose[2]);
 polygon(c,[[x,y+h-4],[x+w/2,y+h+4],[x+w-2,y+h-4]],rose[2]);
 line(c,x+3,y+5,x+w/2,y+11,'#d3ac7a',1);line(c,x+w-3,y+5,x+w/2,y+11,'#d3ac7a',1);
 box(c,x+Math.floor(w/2),y+10,1,8,'#d3ac7a');
}

function post(c,x,y,lit=false,ward=false){
 box(c,x-2,y-33,5,35,timber[1]);box(c,x-2,y-33,2,33,timber[3]);box(c,x-4,y-34,18,4,timber[2]);
 box(c,x+8,y-31,2,7,timber[4]);
 box(c,x+3,y-27,12,3,ink);box(c,x+4,y-24,10,12,ward?stone[1]:timber[2]);
 box(c,x+6,y-23,6,9,lit?(ward?'#91e38d':'#f1b859'):'#52604b');
 if(lit)box(c,x+7,y-23,3,6,ward?'#dbf5ab':'#fff0ba');
 box(c,x+3,y-13,12,3,ink);
}

function shelter(c,r,blind=false){
 const {x,y,w,h}=r,front=y+h;
 box(c,x-4,front-4,w+8,7,'#304236');
 for(const xx of [x+2,x+w-6]){box(c,xx,y-17,5,h+19,timber[1]);box(c,xx,y-17,2,h+17,timber[4]);}
 if(blind)box(c,x+3,front-9,w-6,8,timber[2]);
 else{box(c,x+12,front-12,w-24,8,timber[2]);box(c,x+14,front-12,w-28,2,timber[4]);}
 const end=y+4;
 polygon(c,[[x-6,end],[x+12,y-29],[x+w-6,y-29],[x+w+9,end]],ink);
 for(let i=1;i<w+8;i+=8){
  const shade=blind?timber[i%3===0?3:2]:i%4===1?'#bfa47b':'#945c4c';
  polygon(c,[[x-6+i,end-2],[x+11+i,y-27],[x+18+i,y-27],[x+1+i,end-2]],shade);
 }
 box(c,x-6,end-2,w+14,4,timber[1]);
 banner(c,x+(blind?13:5),end+1,10,20);
}

function mill(c){
 const r=REEDWATCH_MILL,{x,y,w,h}=r,b=y+h;
 box(c,x-3,b-4,w+12,8,'#263e38');
 box(c,x,y-20,w,h+20,stone[1]);box(c,x+7,y-20,w-14,h+12,timber[1]);
 for(let u=8;u<w-10;u+=7)box(c,x+u,y-18,4,h+4,timber[u%3===0?3:2]);
 for(const xx of [x,x+w-9])for(let yy=y-21;yy<b;yy+=7){
  box(c,xx,yy,10,6,stone[hash(xx,yy)>.5?3:2]);box(c,xx,yy,8,1,stone[4]);
 }
 box(c,x+16,b-31,18,29,'#2a332b');box(c,x+15,b-31,21,3,timber[4]);
 polygon(c,[[x-7,y-16],[x+16,y-51],[x+w-7,y-51],[x+w+7,y-16]],ink);
 for(let i=0;i<9;i++){
  if(i===4||i===5)continue;
  const xx=x-7+i*9;
  polygon(c,[[xx,y-17],[xx+20,y-48],[xx+28,y-48],[xx+8,y-17]],i%2?'#79513d':'#9d6748');
  box(c,xx+3,y-20,6,2,'#b47e58');
 }
 for(let i=0;i<4;i++)line(c,x+22,y-43+i*5,x+w-5,y-43+i*5,timber[1],2);
 banner(c,x+7,b-38,10,24);
 const cx=x+w-3,cy=b-12,rr=24;
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6,next=a+Math.PI/6;
  const px=cx+Math.round(rr*Math.cos(a)),py=cy+Math.round(rr*Math.sin(a));
  line(c,px,py,cx+rr*Math.cos(next),cy+rr*Math.sin(next),timber[1],6);
  line(c,px,py,cx+rr*Math.cos(next),cy+rr*Math.sin(next),timber[3],3);
  if(i%2===0)line(c,cx,cy,px,py,timber[2],4);
  box(c,px-2,py-2,4,3,timber[4]);
 }
 box(c,cx-4,cy-4,8,8,stone[2]);box(c,cx-2,cy-3,4,3,stone[4]);
}

function shrine(c){
 const {x,y,w,h}=REEDWATCH_SHRINE,b=y+h;
 box(c,x-6,b-3,w+12,9,'#35483c');
 drawBayouLandmark(c,{kind:'bayou_shrine',x:x+w/2,y:b-8,size:127});
 for(const xx of [x,x+w-23])for(let i=0;i<12;i++){
  const yy=b-9-i*7,trim=i>9?3:0;
  box(c,xx+trim,yy,23-trim*2,6,stone[hash(xx,yy)>.36?3:2]);
  box(c,xx+trim,yy,18-trim*2,1,stone[4]);
  if(i%3===0)box(c,xx+4,yy+5,8,2,'#68774b');
 }
 const cx=x+w/2;
 polygon(c,[[x+18,b-61],[cx-23,b-97],[cx+23,b-97],[x+w-18,b-61],[x+w-29,b-50],[cx+17,b-84],[cx-17,b-84],[x+29,b-50]],stone[2]);
 line(c,x+19,b-63,cx-23,b-95,stone[4],3);line(c,cx+23,b-95,x+w-19,b-63,stone[4],3);
 box(c,cx-25,b-97,50,5,stone[4]);box(c,cx-20,b-103,40,5,stone[3]);
 box(c,cx-13,b-108,26,4,stone[4]);
 banner(c,x+11,b-59,12,34);banner(c,x+w-24,b-59,12,34);
 banner(c,cx-5,b-87,10,26);
}

function altar(c){
 const a=REEDWATCH_ALTAR;
 box(c,a.x,a.y,a.w,a.h,stone[1]);box(c,a.x-3,a.y-3,a.w+6,8,stone[3]);box(c,a.x+2,a.y-3,a.w-4,2,stone[4]);
 box(c,a.x+10,a.y+2,16,8,rose[2]);box(c,a.x+10,a.y+9,16,2,rose[0]);
 box(c,a.x+14,a.y-9,7,6,'#78c77a');box(c,a.x+16,a.y-13,3,7,'#c3ed96');
}

function gate(c,open){
 const {x,y,h}=REEDWATCH_GATE;
 for(const yy of [y,y+h-2]){box(c,x-4,yy-17,5,20,timber[2]);box(c,x-4,yy-17,2,18,timber[4]);}
 if(!open){
  box(c,x-1,y-13,8,h+2,timber[1]);
  for(let i=0;i<h;i+=6)box(c,x+1,y-12+i,4,4,timber[3]);
  line(c,x-1,y+10,x+6,y-8,timber[4],2);
 }else box(c,x-1,y-13,20,4,timber[3]);
}

export const readyReedwatchCast=loadHumanoidArt;

export function drawVentressTells(c,g){
 for(const actor of g.enemies){
  const move=actor.ventressMove;
  if(actor.reedwatchFighter!=='ventress'||actor.hp<=0||!move)continue;
  const active=move.age>=move.tell;
  c.save();c.translate(move.x,move.y);c.rotate(move.aim);
  c.fillStyle=active?'#f9737464':'#d54d6140';
  c.strokeStyle=active?'#fff0bd':'#fbb6ae';c.lineWidth=active?3:2;
  if(!active)c.setLineDash([5,4]);
  c.beginPath();
  if(move.style==='lunge')c.rect(0,-move.width,move.reach,move.width*2);
  else {
   if(move.halfAngle<Math.PI)c.moveTo(0,0);
   c.arc(0,0,move.reach,-move.halfAngle,move.halfAngle);
   c.closePath();
  }
  c.fill();c.stroke();c.restore();
 }
}

export function drawReedwatchActor(c,a,time,face=a,animator){
 const id=a.reedwatchFighter||a.id,equipment=REEDWATCH_COSTUMES[id];
 if(!equipment)return false;
 const shade=id==='spirit',hop=shade?Math.round(Math.sin(time*2.4)*2+3):0;
 const foot=a.y-(a.groundHeight||0)-(a.jumpHeight||0);
 if(!shade)box(c,a.x-9,foot,18,3,'#26362c67');
 const move=a.ventressMove;
 const strike=move?{sweep:'swipe_one',lunge:'swipe_two',crosscut:'swipe_big'}[move.style]:null;
 const action=a.hp<=0?'death':strike||(
  a.shoreAction?'slash':a.ventressRecovery>0||a.shoreRecovery>0?'block':a.moving?'run':'idle');
 const clip=playerMotion.clips[action];
 const progress=move?(move.age<move.tell ? .36*move.age/move.tell :
  Math.min(1,.36+.64*(move.age-move.tell)/move.active)):a.shoreAction?a.poseTime:null;
 const frame=Number.isFinite(progress)?progress*(clip.length-1):undefined;
 c.save();
 c.imageSmoothingEnabled=false;
 if(shade)c.globalAlpha*=.81;
 const actor={id:a.reedwatchFighter?a.id:'reedwatch:'+id,sprite:'player',kind:'player',
  x:a.x,y:foot-hop,faceX:face.faceX??0,faceY:face.faceY??1,equipment,step:a.step,moving:a.moving,
  appearance:{...DEFAULT_APPEARANCE,shirt:'#743744',pants:'#49343d',shoes:'#402f38',...castLooks[id]},
  animationAction:action==='idle'?undefined:action,playerFrame:frame,hp:a.hp??100,deathTime:a.deathTime,
  energyBladeActive:true};
 if(animator)animator.draw(c,actor,time,48);
 else{
  c.translate(Math.round(actor.x),Math.round(actor.y));
  drawPlayer(c,actor,time);
 }
 c.restore();
 return true;
}

export function reedwatchSubjects(g,bounds,animator){
 if(!reedwatchActive(g.trainTest)||!intersects(bounds,REEDWATCH_BOUNDS,140))return [];
 const out=[],t=g.trainTest,q=t.reedwatch;
 const add=(p,depth,draw,pad=145)=>{if(seen(bounds,p,pad))out.push({depth,reedwatchPaint:draw});};
 for(const [rect,draw] of [[REEDWATCH_CAMP_SHELTER,c=>shelter(c,REEDWATCH_CAMP_SHELTER)],
  [REEDWATCH_BLIND,c=>shelter(c,REEDWATCH_BLIND,true)],[REEDWATCH_MILL,mill]]){
  const p={x:rect.x+rect.w/2,y:rect.y+rect.h};add(p,p.y,draw);
 }
 add(REEDWATCH_SHRINE,REEDWATCH_SHRINE.y+12,shrine);
 add(REEDWATCH_ALTAR,REEDWATCH_ALTAR.y+REEDWATCH_ALTAR.h,c=>{
  if(!q?.parting)return altar(c);
  shrineEntrance(c,13646,2351);
  c.save();c.translate(-Math.round(36*q.parting),0);altar(c);c.restore();
 });
 for(const p of REEDWATCH_TREES)add(p,p.y,c=>drawProp(c,
  {...p,y:p.y-25,rootY:p.y,variant:0,realm:'swamp',procedural:true},g.time,
  {environment:'swamp',generatedEnvironment:'swamp',phase:'play',scenery:[]}),150);
 add(REEDWATCH_GATE,REEDWATCH_GATE.y+REEDWATCH_GATE.h,c=>gate(c,q?.complete));
 add({x:13213,y:2394},2394,c=>post(c,13213,2394,true));
 for(const [i,p] of REEDWATCH_WARDS.entries())add(p,p.y,c=>post(c,p.x,p.y,(q?.wards??0)>i,true));
 for(const a of reedwatchResidents(t)){
  if(a.id==='ventress'&&q?.sparring)continue;
  add(a,a.y,c=>{
   const speaker=g.players.find(p=>p.ui?.reedwatch===a.id);
   drawReedwatchActor(c,a,g.time,speaker?{faceX:speaker.x-a.x,faceY:speaker.y-a.y}:a,animator);
  },64);
 }
 return out;
}
