import {ARCHIVE,CROWN,archiveDesk,crownStairs} from './rainwheel-temple.mjs';

import {stoneBand} from './rainwheel-masonry.mjs';

const images=new Map();
function art(file){
 if(typeof Image==='undefined')return null;
 if(!images.has(file)){
  const image=new Image();image.src=new URL('../assets/rainwheel-temple/'+file,import.meta.url).href;images.set(file,image);
 }
 const image=images.get(file);return image.complete&&image.naturalWidth?image:null;
}
export function drawRainwrightSurge(c,b,lift=0){
 if(!(b.windup>0))return;
 c.save();c.translate(b.markX,b.markY-lift);
 c.fillStyle='#5cd3ce44';c.strokeStyle=b.clamped?'#f1bf68':'#91faf5';c.lineWidth=2;
 c.beginPath();c.arc(0,0,b.radius,0,Math.PI*2);c.fill();c.stroke();
 c.beginPath();c.arc(0,0,Math.max(2,b.radius*Math.min(1,b.windup)),0,Math.PI*2);c.stroke();c.restore();
}
export function drawRainwright(c,b,time,x=b.roomX,y=b.roomY){
 const sprite=art('rainwright.png');x=Math.round(x);y=Math.round(y);
 if(sprite)c.drawImage(sprite,x-23,y-49+Math.round(Math.sin(time*3)),46,50);
 c.fillStyle='#172732';c.fillRect(x-23,y-54,46,3);c.fillStyle='#e1ae5a';c.fillRect(x-22,y-53,44*Math.max(0,b.hp)/b.maxHp,1);
}
function caption(c,text,y){
 c.font='bold 8px sans-serif';c.textAlign='center';const w=c.measureText(text).width;
 c.fillStyle='#12252ce8';c.fillRect(156-w/2,y-9,w+8,12);c.fillStyle='#fff1ce';c.fillText(text,160,y);
}
export function drawTempleClues(c,g,p){
 c.save();const archive=p.room===ARCHIVE;
 caption(c,archive?'II   ECHO ARCHIVE':'III   RAIN CROWN',12);
 let prompt='';
 if(archive){
  if(!g?.trainTest){for(let n=0;n<6;n++)stoneBand(c,crownStairs.x-10,crownStairs.y-13+n*4,21,4,1);}
  const {x,y}=archiveDesk;c.fillStyle='#593f30';c.fillRect(x-7,y-4,14,7);
  c.fillStyle='#d9bb87';c.fillRect(x-6,y-5,6,5);c.fillStyle='#f5d7a5';c.fillRect(x+1,y-5,5,5);
  if(Math.hypot(p.roomX-x,p.roomY-y)<24)prompt='Interact · Read expedition notes';
  if(Math.hypot(p.roomX-crownStairs.x,p.roomY-crownStairs.y)<24)prompt='Interact · Climb to Rain Crown';
 }else if(p.room===CROWN){
  c.fillStyle='#83562f';c.fillRect(60,108,8,6);c.strokeStyle='#ddba70';c.strokeRect(59,106,10,6);
  if(Math.hypot(p.roomX-64,p.roomY-112)<22)prompt='Interact · Bypass valve';
 }
 if(prompt)caption(c,prompt,230);
 if(p.rainwheelNoteUntil>g.time){
  c.font='9px sans-serif';const rows=[''];
  for(const word of p.rainwheelNote.split(' ')){const n=rows.length-1,next=(rows[n]+' '+word).trim();if(c.measureText(next).width>278)rows.push(word);else rows[n]=next;}
  c.fillStyle='#11232bf0';c.fillRect(10,207-rows.length*11,300,rows.length*11+7);
  c.fillStyle='#fff0c8';c.textAlign='left';rows.forEach((row,i)=>c.fillText(row,17,209-(rows.length-i-1)*11));
 }
 c.restore();
}