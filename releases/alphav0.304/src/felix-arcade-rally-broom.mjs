// Native Wildbound broom ride sprites, existing resident appearances and the
// same arcade driving profiles. No gameplay-world items are moved or consumed.
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {ALLEY_RESIDENTS} from './diagon-resident-schedules.mjs';
import {drawPlayer,defaultNativePlayerMotion} from './player-motion.mjs';
import {createExplorerTurnaround} from './explorer-turnaround-rig.mjs';
import {addBroomRide} from './broom-clips.mjs';
const TYPES=['flying_broom','nimbus_2000','firebolt'],KNOWN=new Set(TYPES);
export function ownsRallyBroom(hero){return !!(hero?.inventory?.some(i=>i&&i.qty>0&&(KNOWN.has(i.type)||i.type==='mounted_broom'&&KNOWN.has(i.broomType||'flying_broom')))||KNOWN.has(hero?.broomMount?.item?.type));}
const NPC_IDS={ROWAN:'rowan',EMBER:'ivo',MOSS:'dara'};
const NPC=Object.fromEntries(Object.entries(NPC_IDS).map(([id,key])=>[id,ALLEY_RESIDENTS.find(r=>r.id===key)]));
export function rallyRiderName(driver){return NPC[driver]?.name||driver;}
const DESIGNS=['Willow','Nimbus','Firebolt','Ash','Nimbus Sport','Firebolt Sprint','Birch','Nimbus Grip','Firebolt Swift','Oak','Nimbus Tour','Firebolt Grand'];
export function rallyBroomName(index){return DESIGNS[index%DESIGNS.length]||'Willow';}
export function rallyBroomType(index,driver){return TYPES[driver==='ROWAN'?0:driver==='EMBER'?1:driver==='MOSS'?2:((index%3)+3)%3];}
const wardrobe=eq=>Object.fromEntries(Object.entries(eq||{}).filter(([k])=>['head','chest','pants','feet','gloves','cape','back'].includes(k)));
export function createRallyBroomArt(hero){
 const rig=addBroomRide(createExplorerTurnaround(defaultNativePlayerMotion())),cache=new Map();
 const riders={YOU:{appearance:{...DEFAULT_APPEARANCE,...hero?.appearance},equipment:wardrobe(hero?.equipment)}};
 for(const [key,npc]of Object.entries(NPC))riders[key]={appearance:{...DEFAULT_APPEARANCE,...npc?.look},equipment:wardrobe(npc?.equipment)};
 function sprite(driver,type,heading){const bucket=(Math.round(heading/(Math.PI/4))+8)%8,k=driver+':'+type+':'+bucket;if(cache.has(k))return cache.get(k);
  if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=112;canvas.height=112;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.translate(56,76);const a=bucket*Math.PI/4;drawPlayer(c,{...(riders[driver]||riders.YOU),hp:100,faceX:Math.sin(a),faceY:-Math.cos(a),broomMount:{item:{type,qty:1},time:0},moving:true,walking:false,playerFrame:4},0,rig);cache.set(k,canvas);return canvas;
 }
 function draw(c,{driver='YOU',type='flying_broom',x,y,heading=0,time=0,scale=.8,boost=0,speed=0,preview=false}={}){
  const src=sprite(driver,type,heading);if(!src)return false;const fx=Math.sin(heading),fy=-Math.cos(heading),bob=Math.round(Math.sin(time*5+driver.length)*1.1),rise=preview?0:6*scale;
  c.save();c.imageSmoothingEnabled=false;if(!preview){c.fillStyle='#1b383a65';c.beginPath();c.ellipse(Math.round(x),Math.round(y+5),7*scale,3*scale,0,0,Math.PI*2);c.fill();
   if(speed>4){const colors=type==='firebolt'?['#fff0b5','#f1bc72','#dc7e52']:type==='nimbus_2000'?['#e6edff','#b9b0f3','#91bde9']:['#f7dafa','#c8a6e9','#93c6e8'];const tail=boost>0?17:11;for(let i=0;i<5;i++){const age=((time*7+i*.2)%1),d=(13+age*tail)*scale,side=Math.sin(i*3.4+time*5)*2*scale;c.globalAlpha=(1-age)*.85;c.fillStyle=colors[i%3];c.fillRect(Math.round(x-fx*d+fy*side),Math.round(y-fy*d+fx*side-rise),boost>0&&i===0?2:1,1);}}
  }c.globalAlpha=1;c.drawImage(src,Math.round(x-56*scale),Math.round(y-76*scale-rise+bob),Math.round(112*scale),Math.round(112*scale));c.restore();return true;
 }
 return {draw,rider:driver=>riders[driver],spriteCount:()=>cache.size};
}
export function broomTrailPalette(p){return {...p,road:'#9b896a',edge:'#7a7453',shoulder:'#78815b',light:'#b8a686',mark:'#b6a785'};}
