import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {poleBroken} from './maple-court.mjs';
import {maisie} from './maple-visits.mjs';
import {carProject} from './car-projection.mjs';
import {drawHoneyCat} from './honey-cat.mjs';
import {drawPixelChatText} from './pixel-chat-font.mjs';
import {drawCar,carOccupantActor} from './car-art.mjs';
import {DEFAULT_APPEARANCE} from './appearance.mjs';
import {paintResident} from './maple-court-home-art.mjs';
import {currentTruck,posters,hidingSpot,scoops} from './maple-visits.mjs';
import {lots} from './maple-court.mjs';

function block(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(x,y,w,h);
}
function cone(c,x,y,color){
 for(let i=0;i<5;i++)block(c,x-5+i,y+i*2,10-i*2,2,i%2?'#ac643c':'#ffc776');
 block(c,x-6,y-6,12,7,color);block(c,x-4,y-9,8,4,color);block(c,x-3,y-7,4,2,'#fffbe1');
}
function vendor(c,x,y,g,animator,walking){
 if(!animator)return;
 c.save();
 paintResident(c,{...maisie,x,y,faceX:walking?1:0,faceY:walking?0:1,
  moving:walking,walking,step:g.time*10},g.time,animator);
 c.restore();
}
function parlor(c,v,g,animator){
 const ink='#322f42',cream='#fff3cd',mint='#72c7be',rose='#ce465c';
 c.save();c.translate(v.x,v.y);
 const b=(...args)=>block(c,...args);
 b(-103,-91,130,128,ink);b(-100,-88,124,76,'#3a828b');
 for(let x=-99;x<21;x+=10)b(x,-86,8,60,'#4d999b');
 b(-101,-90,127,4,cream);b(-100,-54,124,4,'#e2be8b');
 for(let x=-93;x<21;x+=21){
  b(x,-68,12,13,cream);b(x,-70,12,4,rose);b(x+2,-63,8,5,mint);
 }
 b(-74,-83,74,22,ink);b(-72,-81,70,18,rose);
 drawPixelChatText(c,'MAISIE',-54,-76,cream);
 b(-100,-28,124,62,'#a67760');
 for(let i=0;i<12;i++)for(let j=0;j<6;j++)b(-98+i*10,-27+j*10,10,10,(i+j)%2?cream:'#cca88a');
 b(-98,2,28,32,ink);b(-96,4,24,30,rose);
 for(let i=0;i<3;i++)b(-96,23+5*i,24,2,cream);
 b(-102,-28,4,61,'#915054');b(20,-28,5,61,'#915054');
 c.restore();
 vendor(c,v.x-26,v.y-14,g,animator,false);
 c.save();c.translate(v.x,v.y);
 b(-70,-21,87,24,ink);b(-68,-18,83,18,'#2e848f');b(-68,-4,83,3,mint);
 scoops.forEach((color,i)=>{
  const x=-66+i*27;
  b(x,-22,25,14,cream);b(x+2,-20,21,10,ink);b(x+3,-18,19,7,color);
  b(x+7,-20,11,3,color);b(x+6,-17,5,2,cream);
 });
 c.restore();
}
import {prairieWagon} from './maple-frontier.mjs';
export function drawVisits(g,queue,visible,animator){
 const t=g.trainTest,v=currentTruck(t),cat=t.finalGame.lostCat;
 if(v&&visible(v.x,v.y,180)){
  const shopping=v.stop&&g.players.some(p=>p.scoopShop);
  const driver=g.players.find(p=>p.id===v.seats.driver);
  const cutaway=shopping||!!driver;
  const view={...v,cutaway};

  if(animator&&(driver||!v.stop&&!v.walking)){
   view.drawDriver=(pen,seat)=>{
    const actor=carOccupantActor(driver||maisie,v,'driver');
    animator.draw(pen,{...actor,x:seat.x,y:seat.y+14},g.time,44);
   };
  }
  queue(v.y+(cutaway?0:32),c=>{
   if(t.finalGame.western&&!cutaway)prairieWagon(c,view);
   else drawCar(c,view,g);
   if(cutaway){
    if(v.heading===Math.PI/2)parlor(c,v,g,animator);
    else{
     const panel=(x,y,w,h,z,color)=>{
      c.fillStyle=color;c.beginPath();
      for(const [u,a] of [[x,y],[x+w,y],[x+w,y+h],[x,y+h]]){
       const q=carProject(v,u,a,z);c.lineTo(q.x,q.y);
      }
      c.closePath();c.fill();
     };
     panel(-44,-22,88,121,24,'#284351');
     for(let i=0;i<8;i++)for(let j=0;j<11;j++)panel(i*10-40,j*10-17,10,10,25,(i+j)%2?'#fff1cb':'#d6a983');
     panel(-9,-14,15,84,37,'#257884');
     scoops.forEach((color,i)=>panel(-8,46-i*26,13,22,39,color));
     const q=carProject(v,-22,25,25);vendor(c,q.x,q.y,g,animator,false);
    }
   }
  });
  if(v.walking)queue(v.y+59,c=>vendor(c,v.driverX,v.y+59,g,animator,true));
 }
 for(const p of g.players)if(p.cone&&p.cone.until>t.time)queue(p.y+3,c=>{
  const x=Math.round(p.x)+14,y=Math.round(p.y)-22;
  cone(c,x,y,scoops[p.cone.flavor]);
  if(p.cone.until-t.time<10)block(c,x+4,y+Math.floor(t.time*20)%20,2,4,scoops[p.cone.flavor]);
 });
 if(!cat?.found)for(const [i,{x,y:base}] of posters.entries())if(visible(x,base,80))queue(base+1,c=>{
  const y=base;
  if(poleBroken(g,i+1)){
   block(c,x-22,y+3,26,15,'#53363b');block(c,x-21,y+4,24,12,'#ffeac2');
   block(c,x-16,y+6,14,2,'#ad5337');block(c,x-13,y+9,8,5,'#ba6437');
   for(const dx of [-13,-6])block(c,x+dx,y+9,1,2,'#382337');
   return;
  }
  block(c,x-16,y-49,32,38,'#53363b');block(c,x-15,y-48,30,35,'#fff2cb');
  drawPixelChatText(c,'LOST',x-12,y-45,'#a63743');
  block(c,x-8,y-31,16,11,'#ba6437');
  block(c,x-3,y-25,6,5,'#f9c58c');block(c,x-1,y-25,2,2,'#713e34');
  for(const dx of [-8,4]){block(c,x+dx,y-35,4,6,'#ba6437');block(c,x+dx+1,y-28,2,3,'#382337');}
 });
 if(!cat)return;
 const run=cat.until>t.time;
 const a=cat.found?lots[0].gate:run?cat.from:hidingSpot(g,cat.index);
 if(!visible(a.x,a.y,180))return;
 queue(a.y+75,c=>{
  c.save();c.translate(a.x+(run?(1.25-cat.until+t.time)*92:0),a.y-(a.lift||0));
  if(run)c.globalAlpha*=Math.min(1,(cat.until-t.time)*2);
  observeBabblefishCritter(c,{x:0,y:0,kind:"cat"},{id:"maple-pudding",offset:16});
  drawHoneyCat(c,{catCoat:'ginger-tabby',faceX:1,faceY:0,moving:run,idle:run?'run':'sit',treatHearts:cat.found?2:0},t.time);
  c.restore();
 });
}
