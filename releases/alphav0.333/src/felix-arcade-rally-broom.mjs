// Native Wildbound broom ride sprites, existing resident appearances and the
// same arcade driving profiles. No gameplay-world items are moved or consumed.
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {ALLEY_RESIDENTS} from './diagon-resident-schedules.mjs';
import {drawPlayer,defaultNativePlayerMotion} from './player-motion.mjs';
import {createExplorerTurnaround} from './explorer-turnaround-rig.mjs';
import {addBroomRide} from './broom-clips.mjs';
import {drawBroom} from './broom-art.mjs';
const TYPES=['flying_broom','nimbus_2000','firebolt'],KNOWN=new Set(TYPES);
export function ownsRallyBroom(hero){return !!(hero?.inventory?.some(i=>i&&i.qty>0&&(KNOWN.has(i.type)||i.type==='mounted_broom'&&KNOWN.has(i.broomType||'flying_broom')))||KNOWN.has(hero?.broomMount?.item?.type));}
const NPC_IDS={ROWAN:'rowan',EMBER:'ivo',MOSS:'dara'};
const NPC=Object.fromEntries(Object.entries(NPC_IDS).map(([id,key])=>[id,ALLEY_RESIDENTS.find(r=>r.id===key)]));
export function rallyRiderName(driver){return NPC[driver]?.name||driver;}
const DESIGNS=['Willow','Nimbus','Firebolt','Ash','Nimbus Sport','Firebolt Sprint','Birch','Nimbus Grip','Firebolt Swift','Oak','Nimbus Tour','Firebolt Grand'];
const SHORT=['WILLOW','NIMBUS','FIREBOLT','ASH','N. SPORT','F. SPRINT','BIRCH','N. GRIP','F. SWIFT','OAK','N. TOUR','F. GRAND'];
const COLORS=['#d7aa65','#e2bc74','#d6aa74','#df9366','#92b4d7','#eda760','#ead8a7','#89c6b0','#aacfe3','#90724f','#c4a0cb','#bb9bd4'];
const BASE_NAMES=['FLYING BROOM','NIMBUS 2000','FIREBOLT'];
export function rallyBroomName(index){return DESIGNS[index%DESIGNS.length]||'Willow';}
export function rallyBroomType(index,driver){return TYPES[driver==='ROWAN'?0:driver==='EMBER'?1:driver==='MOSS'?2:((index%3)+3)%3];}
export function rallyBroomDesign(index){const i=((index%12)+12)%12;return {name:DESIGNS[i],short:SHORT[i],type:TYPES[i%3],family:BASE_NAMES[i%3],accent:COLORS[i]};}
// All 12 arcade slots keep their old chassis indices and tuning. Their
// three authentic broom silhouettes now have four distinct material trims,
// not twelve near-identical thumbnails. Remapping native broom paint only
// keeps the player's skin, outfit and ordinary world-item colors intact.
const materialGroups=[
 ['#936335 #896136 #967036 #80603c #5d4731','#c29453 #d6a353','#bd8a3f'],
 ['#8c542d #88532f #684326 #683e2b #76522e','#bf8a4d #c08a50 #ad783e #cc9c5d','#ddb477 #a86c3e','#e3c16e #d5b16d'],
 ['#4e3934 #583c34 #72503b #5b4235','#765642 #855c43 #a6764e #b58a5a','#88604a #9b7355 #ad7952 #b98b63 #c49765','#ac794f #b99063 #9f7954 #e5b97a'],
];
const variantColors=[
 null,null,null,
 ['#76504a','#e4a379','#b86c49'],['#4d5668','#869dc5','#b2ccdf','#ddc489'],['#754b35','#b77744','#e2ad65','#e8ca91'],
 ['#9e8158','#ead9af','#d0bd87'],['#3a635d','#70a28a','#add4aa','#e4cb87'],['#3c5868','#7898ae','#c0dae5','#bae0e3'],
 ['#584737','#b59a62','#86734b'],['#594760','#a583ac','#dbc4dd','#e4c987'],['#46334f','#77608c','#b69acb','#d2b389']
];
export function rallyBroomPalette(index=0,driver='YOU'){
 if(driver!=='YOU')return null;
 const i=((index%12)+12)%12,colors=variantColors[i];if(!colors)return null;
 return Object.fromEntries(materialGroups[i%3].flatMap((group,k)=>group.split(' ').map(value=>[value,colors[k]])));
}
const wardrobe=eq=>Object.fromEntries(Object.entries(eq||{}).filter(([k])=>['head','chest','pants','feet','gloves','cape','back','shoulders'].includes(k)));
function artBounds(canvas){const c=canvas.getContext('2d'),data=c.getImageData(0,0,canvas.width,canvas.height).data;let l=canvas.width,r=-1,t=canvas.height,b=-1;for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(data[(y*canvas.width+x)*4+3]){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}return r<l?null:{x:l,y:t,w:r-l+1,h:b-t+1};}
function fitArt(c,img,b,x,y,maxWidth,maxHeight,limit=3){
 if(!img||!b)return false;const scale=Math.min(limit,maxWidth/b.w,maxHeight/b.h);const w=Math.max(1,Math.round(b.w*scale)),h=Math.max(1,Math.round(b.h*scale));
 c.save();c.imageSmoothingEnabled=false;c.drawImage(img,b.x,b.y,b.w,b.h,Math.round(x-w/2),Math.round(y-h/2),w,h);c.restore();return true;
}
export function createRallyBroomArt(hero){
 const rig=addBroomRide(createExplorerTurnaround(defaultNativePlayerMotion())),cache=new Map(),carryCache=new Map(),iconCache=new Map();
 const riders={YOU:{appearance:{...DEFAULT_APPEARANCE,...hero?.appearance},equipment:wardrobe(hero?.equipment),field:{cosmetics:wardrobe(hero?.field?.cosmetics),...(hero?.field?.cosmetics?.dye?{cosmetics:{...wardrobe(hero?.field?.cosmetics),dye:hero.field.cosmetics.dye}}:{})},liveHeadwearFit:hero?.liveHeadwearFit}};
 for(const [key,npc]of Object.entries(NPC))riders[key]={appearance:{...DEFAULT_APPEARANCE,...npc?.look},equipment:wardrobe(npc?.equipment)};
 function sprite(driver,type,heading,variant=0){const bucket=(Math.round(heading/(Math.PI/4))+8)%8,k=driver+':'+type+':'+bucket+':'+(driver==='YOU'?variant:0);if(cache.has(k))return cache.get(k);
  if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=112;canvas.height=112;const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;c.translate(56,76);const a=bucket*Math.PI/4;drawPlayer(c,{...(riders[driver]||riders.YOU),hp:100,faceX:Math.sin(a),faceY:-Math.cos(a),broomMount:{item:{type,qty:1},time:0,artPalette:rallyBroomPalette(variant,driver)},moving:true,walking:false,playerFrame:4},0,rig);cache.set(k,canvas);return canvas;
 }
 function carry(index,heading){const bucket=(Math.round(heading/(Math.PI/4))+8)%8,k=index+':'+bucket;if(carryCache.has(k))return carryCache.get(k);
  if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=112;canvas.height=112;const c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;c.translate(56,81);const a=bucket*Math.PI/4;
  drawPlayer(c,{...riders.YOU,hp:100,faceX:Math.sin(a),faceY:-Math.cos(a),shoulderBroom:{type:rallyBroomType(index),hand:'R',palette:rallyBroomPalette(index)},moving:false,walking:false,playerFrame:0},0,rig);
  const entry={img:canvas,bounds:artBounds(canvas)};carryCache.set(k,entry);return entry;
 }
 function icon(index){if(iconCache.has(index))return iconCache.get(index);if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=50;const c=canvas.getContext('2d',{willReadFrequently:true});c.imageSmoothingEnabled=false;
  drawBroom(c,{pelvis:{x:56,y:22}},6,rallyBroomType(index),rallyBroomPalette(index));const entry={img:canvas,bounds:artBounds(canvas)};iconCache.set(index,entry);return entry;
 }
 function drawCarry(c,{index=0,x,y,heading=Math.PI*.75,maxWidth=126,maxHeight=78}={}){const a=carry(index,heading);return a&&fitArt(c,a.img,a.bounds,x,y,maxWidth,maxHeight,2);}
 function drawIcon(c,{index=0,x,y,maxWidth=46,maxHeight=13}={}){const a=icon(index);return a&&fitArt(c,a.img,a.bounds,x,y,maxWidth,maxHeight,1);}
 function draw(c,{driver='YOU',type='flying_broom',variant=0,x,y,heading=0,time=0,scale=.8,boost=0,speed=0,preview=false}={}){
  const src=sprite(driver,type,heading,variant);if(!src)return false;const fx=Math.sin(heading),fy=-Math.cos(heading),bob=Math.round(Math.sin(time*5+driver.length)*1.1),rise=preview?0:6*scale;
  c.save();c.imageSmoothingEnabled=false;if(!preview){c.fillStyle='#1b383a65';c.beginPath();c.ellipse(Math.round(x),Math.round(y+5),7*scale,3*scale,0,0,Math.PI*2);c.fill();
   if(speed>4){const colors=type==='firebolt'?['#fff0b5','#f1bc72','#dc7e52']:type==='nimbus_2000'?['#e6edff','#b9b0f3','#91bde9']:['#f7dafa','#c8a6e9','#93c6e8'];const tail=boost>0?17:11;for(let i=0;i<5;i++){const age=((time*7+i*.2)%1),d=(13+age*tail)*scale,side=Math.sin(i*3.4+time*5)*2*scale;c.globalAlpha=(1-age)*.85;c.fillStyle=colors[i%3];c.fillRect(Math.round(x-fx*d+fy*side),Math.round(y-fy*d+fx*side-rise),boost>0&&i===0?2:1,1);}}
  }c.globalAlpha=1;c.drawImage(src,Math.round(x-56*scale),Math.round(y-76*scale-rise+bob),Math.round(112*scale),Math.round(112*scale));c.restore();return true;
 }
 return {draw,drawCarry,drawIcon,rider:driver=>riders[driver],spriteCount:()=>cache.size};
}
export function broomTrailPalette(p){return {...p,road:'#9b896a',edge:'#7a7453',shoulder:'#78815b',light:'#b8a686',mark:'#b6a785'};}
