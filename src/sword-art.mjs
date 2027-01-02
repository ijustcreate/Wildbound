import {ITEMS} from './items.mjs';
import {drawEnergyGlow} from './energy-blade-art.mjs';

// Coordinates run from the wrist toward the point. Width is measured across
// the cutting edges. The same facets are sampled for the bag and both hands.
const brass=['#6b3a28','#bf7534','#f5c25a','#fff1ae'];
const silver=['#364352','#627d92','#b3ced6','#f2ffff'];
const bronze=['#57312a','#985737','#d68d4c','#ffd893'];
const steel=['#354757','#668696','#b9d2d6','#f3ffff'];
const gold=['#7c3920','#ce7520','#ffcb54','#fff6b9'];
const jade=['#103836','#186a62','#4bb891','#c3ffdb'];
const frost=['#1a395f','#337fc4','#77dcf2','#edffff'];
const violet=['#3c2861','#7f55bf','#bba2f8','#f9edff'];
const ink='#1d1a2c';
const blades={
 greyhaven_practice_sword:[4.1,8,['#483029','#8b613e','#c29460','#ecc58c'],bronze,'wood'],
 starter_sword:[3.3,7,steel,silver,'plain'],
 sword:[4.2,9,steel,brass,'wing','#38bbbc'],
 april_blade:[3.9,9,gold,jade,'leaf','#fff596'],
 crypt_flame_sword:[4.6,9,['#543636','#956350','#d4bea0','#fff1c7'],bronze,'flame','#ff7934'],
 keeper_blade:[4.4,10,['#174058','#2c919f','#a5e4ed','#efffff'],brass,'oracle','#6cffff'],
 sword_of_a_thousand_truths:[6.3,11,['#791a6b','#ca60b4','#fff0ff','#ffffff'],violet,'truth','#ff40bd'],
 iron_sword:[3.8,8,['#263141','#526075','#a5bccb','#e7f6fb'],silver,'iron','#96c1e7'],
 moon_blade:[4.3,9,violet,silver,'crescent','#94ffff'],
 sun_blade:[5.3,11,gold,brass,'solar','#ff5931'],
 fancy_rapier:[1.85,8,steel,brass,'basket','#8dd2e2'],
 excalibur:[4.3,11,['#36474e','#74969e','#b5cfd0','#edffff'],['#75613f','#c78a39','#ffce63','#fff5bc'],'crown','#fff5bc'],
 trail_sword:[3.7,8,['#243c39','#487957','#8abc73','#e2f7bf'],bronze,'thorn','#b8ff77'],
 stormcaller_blade:[5.2,10,frost,silver,'bolt','#a7ffff'],
 album_nimue_relic:[3.8,9,['#19495d','#38889c','#79d5d4','#e8ffec'],silver,'wave','#6beac4'],
};
function blend(a,b,t){
 return '#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
}
for(const [id,item] of Object.entries(ITEMS)){
 if(!item.energyBlade)continue;
 const color=item.bladeColor,black=color==='#090611';
 const field=black?['#572b99','#b890ff','#faf5ff',color]:[blend(color,ink,.55),color,blend(color,'#ffffff',.48),'#f6fff9'];
 blades[id]=[3.1,5,field,id.startsWith('sister_')?bronze:silver,
  id.startsWith('sister_')?'saber':id.startsWith('reedwatch_')?'reed':'energy',black?'#b890ff':color];
}
export const swordIds=Object.freeze(Object.keys(blades));
const spans=new Map();
function make(id,angle,length,active,hand,icon){
 const [width,guard,s,m,style,jewel]=blades[id];
 const energy=!!ITEMS[id].energyBlade;
 const ux=Math.cos(angle),uy=Math.sin(angle);
 const reach=icon?46:length;
 const unit=icon?1:.79;
 const center=icon?0:Math.ceil(reach+13);
 const ox=icon?10:center,oy=icon?37:center;
 const size=icon?48:2*center+1;
 const cells=Array(size*size);
 function shade(t,v){
  const a=Math.abs(v);
  if(energy){
   const radius=style==='reed'?1.9:style==='saber'?2.3:2;
   if(t>=6&&active){
    const z=Math.hypot(v,Math.max(0,t-44));
    if(z<=radius+1.3)return z<.95?s[3]:z<radius?s[2]:z<radius+.65?s[1]:s[0];
   }
   if(style==='reed'&&t>=1&&t<7&&a<6&&a>2)return t>5?jewel:m[1];
   if(style==='saber'&&t>=.5&&t<9&&a>=2&&a<6.4){
    const arc=Math.hypot(a-2.3,t-4.7);
    if(arc<4.2&&arc>2.3)return arc>3.35?m[2]:m[1];
   }
   if(t>=-9&&t<7&&a<=(t< -6||t>3?3:2.3)){
    if(t>5||t< -8)return jewel;
    if(t>3||t< -6)return v<0?m[3]:m[1];
    if(t>1&&v<0)return jewel;
    return Math.floor(t+9)%3===0?m[1]:v<-1?silver[2]:v>1?ink:silver[0];
   }
   return null;
  }
  if(style==='solar'&&a<7&&t>6&&t<14&&Math.abs(a-(14-t)*.9)<1.6)return v<0?m[3]:m[1];
  if(style==='crown'&&t>6&&t<12&&Math.abs(a-6)<1.5)return t<9?m[1]:m[2];
  if(style==='oracle'&&Math.abs(t-9)+a<5)return a<1.5?jewel:m[1];
  if(style==='thorn'&&a>2&&a<6&&Math.abs(t-(17-a))<2)return a<4?m[1]:s[2];
  if(style==='basket'){
   const arc=Math.hypot((t+1)*.95,v-3);
   if(arc>=6.1&&arc<=7.8&&v>0)return arc>7?m[3]:m[1];
  }
  const wing=['wing','oracle','leaf','crown','thorn','solar','wave','truth','bolt'].includes(style);
  const lift=wing?Math.max(0,a-3)*.56:style==='crescent'?-a*.42:0;
  const q=t-5-lift;
  if(jewel&&Math.abs(t-5)+a<4.3){
   if(Math.abs(t-5)+a>=3)return v<0?m[3]:m[1];
   return v<-.6&&t>5?s[3]:jewel;
  }
  if(a<=guard&&Math.abs(q)<(a>=guard-1.5?2.25:1.7)){
   if(a>=guard-1.5)return q>.4?m[3]:m[1];
   return q>.65?m[3]:q>-.65?m[2]:m[0];
  }
  if(t<4){
   if(t< -5&&Math.hypot(t+7.3,v)<=3)return a<1.3&&jewel?jewel:v<0?m[2]:m[1];
   if(t>=-6&&a<=1.95)return Math.floor(t+v*.4+7)%3===0?m[1]:v<0?'#894a31':'#432933';
   return null;
  }
  const f=(t-5)/41;
  if(f>1)return null;
  const curve=style==='crescent'?11*f*f-7*f:style==='wave'?2*Math.sin(f*Math.PI*2):0;
  const u=v-curve,b=Math.abs(u);
  let w=width*Math.min(1,(46-t)/(style==='wood'?2:style==='basket'?4:9));
  if(style==='leaf'||style==='thorn')w*=.7+.46*Math.sin(f*Math.PI);
  if(style==='solar'||style==='truth')w*=.8+.3*Math.sin(f*Math.PI);
  if(style==='bolt')w+=f<.77&&Math.floor(t/4)%2===0?1:0;
  if(style==='flame'&&f<.75)w+=Math.sin(t*.78)*1.15;
  if(style==='basket'&&t<10)w+=1.3;
  if(b>w)return null;
  if(style==='wood')return b>w-1?s[1]:u<-1?s[3]:u>1?s[1]:s[2];
  if(style==='bolt'&&Math.abs(u-Math.round((t%9)/3)+1)<1)return s[3];
  if(style==='flame'&&b<1.6&&t<37)return t%9<4?'#ffdc65':'#ff7436';
  if(style==='crown'&&u>=0&&u<=1.35&&t<35)return m[2];
  if(jewel&&t>10&&t<30&&Math.abs(t%8-4)+b<1.8&&['truth','oracle','solar','wave'].includes(style))return jewel;
  if(style==='iron'&&b<1&&t<37)return s[0];
  if(b>w-1.15)return u<0||t>37?s[3]:s[2];
  if(u<0)return t>31&&t<35||t>12&&t<15?s[3]:s[2];
  return b<.85?s[0]:s[1];
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=x-ox,dy=y-oy,along=dx*ux+dy*uy;
  const t=along>0?along*46/reach:along/unit;
  cells[y*size+x]=shade(t,hand*(dy*ux-dx*uy)/unit);
 }
 const rows=[];
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x;
  const color=cells[i]||((cells[i-1]||cells[i+1]||cells[i-size]||cells[i+size])?ink:null);
  if(!color)continue;
  const prev=rows.at(-1);
  if(prev&&prev[3]===color&&prev[1]===y&&prev[0]+prev[2]===x)prev[2]++;
  else rows.push([x,y,1,color]);
 }
 return {rows,size,center};
}
function sprite(id,angle,length,active,side,icon=false){
 const key=[id,angle,length,active,side,icon].join('/');
 if(!spans.has(key)){
  if(spans.size>=512)spans.delete(spans.keys().next().value);
  spans.set(key,make(id,angle,length,active,side,icon));
 }
 return spans.get(key);
}
function paint(c,asset,x,y,scale){
 for(const [a,b,w,col] of asset.rows){
  c.fillStyle=col;c.fillRect(x+a*scale,y+b*scale,w*scale,scale);
 }
}
export function swordIcon(c,id){
 paint(c,sprite(id,-Math.PI/4,46,true,1,true),0,0,1);
}
export function equippedSword(c,id,hand,tip,side='R',active=true){
 if(!Object.hasOwn(blades,id))return false;
 if(ITEMS[id].energyBlade&&active)drawEnergyGlow(c,hand,tip,ITEMS[id].bladeColor);
 const dx=tip.x-hand.x,dy=tip.y-hand.y;
 const angle=Math.round(Math.atan2(dy,dx)*64/Math.PI)*Math.PI/64;
 const lengthScale=id==='sword_of_a_thousand_truths'?1.26:id==='excalibur'?1.14:1;
 const len=Math.max(15,Math.round(Math.hypot(dx,dy)*2*lengthScale));
 const asset=sprite(id,angle,len,active,side==='L'?-1:1);
 const x=Math.round(hand.x*2)/2-asset.center/2,y=Math.round(hand.y*2)/2-asset.center/2;
 if(c.canvas&&c.drawImage&&typeof document!=='undefined'){
  if(!asset.image){
   const img=document.createElement('canvas');img.width=img.height=asset.size;
   paint(img.getContext('2d'),asset,0,0,1);asset.image=img;
  }
  c.drawImage(asset.image,x,y,asset.size/2,asset.size/2);
 }else paint(c,asset,x,y,.5);
 return true;
}
