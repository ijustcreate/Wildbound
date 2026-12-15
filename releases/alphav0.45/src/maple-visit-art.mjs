import {drawHoneyCat} from './honey-cat.mjs';
import {drawPixelChatText} from './pixel-chat-font.mjs';
import {truckAt,posters,hidingSpot,scoops} from './maple-visits.mjs';
import {lots} from './maple-court.mjs';

function block(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(x,y,w,h);
}
function cone(c,x,y,color){
 for(let i=0;i<5;i++)block(c,x-5+i,y+i*2,10-i*2,2,i%2?'#ac643c':'#ffc776');
 block(c,x-6,y-6,12,7,color);block(c,x-4,y-9,8,4,color);block(c,x-3,y-7,4,2,'#fffbe1');
}
function van(c,v){
 const ink='#392c44',cream='#fff3cf',pink='#ec5678',teal='#338a92';
 c.save();c.translate(Math.round(v.x),v.y);
 if(v.leaving)c.scale(-1,1);
 const b=(...args)=>block(c,...args);
 b(-82,-9,166,20,'#28143055');
 b(-80,-88,114,82,ink);b(34,-66,28,60,ink);b(62,-44,17,38,ink);
 b(-77,-85,108,71,cream);
 b(-77,-85,108,4,'#fffef2');b(-77,-81,4,50,'#e2b899');
 b(-76,-34,103,4,'#c88778');b(31,-63,28,49,cream);b(59,-41,17,27,cream);
 b(37,-58,20,26,ink);b(39,-56,16,21,teal);b(39,-56,4,17,'#9ee4df');
 b(43,-50,10,11,'#493443');b(44,-49,8,8,'#ca8058');b(43,-51,12,3,cream);
 b(50,-47,2,2,ink);b(53,-41,7,4,ink);b(35,-30,2,15,'#23616d');
 b(-77,-30,153,16,teal);b(-77,-28,153,4,'#66d5bf');b(72,-35,6,9,'#ffe392');
 b(-69,-59,91,32,ink);b(-66,-56,85,26,'#654054');
 b(-72,-65,96,10,pink);
 for(let i=0;i<8;i++)b(-72+i*12,-63,12,11,i%2?cream:pink);
 b(-70,-32,94,5,cream);
 drawPixelChatText(c,'ICE CREAM',-52,-79,ink);
 for(const x of [-50,51]){
  b(x-13,-21,26,22,ink);b(x-10,-24,20,28,ink);b(x-7,-17,14,14,'#aaa1a0');b(x-4,-14,8,8,cream);
 }
 c.save();c.translate(-20,-105);c.scale(2,2);cone(c,0,0,pink);c.restore();
 c.restore();
 if(v.stop)scoops.forEach((color,i)=>cone(c,v.x-22+(i-1)*31,v.y-41,color));
}
export function drawVisits(g,queue,visible){
 const t=g.trainTest,v=truckAt(g.sky.elapsed%480),cat=t.finalGame.lostCat;
 if(v&&visible(v.x,v.y,150))queue(v.y,c=>van(c,v));
 for(const p of g.players)if(p.cone&&p.cone.until>t.time)queue(p.y+3,c=>{
  const x=Math.round(p.x)+14,y=Math.round(p.y)-22;
  cone(c,x,y,scoops[p.cone.flavor]);
  if(p.cone.until-t.time<10)block(c,x+4,y+Math.floor(t.time*20)%20,2,4,scoops[p.cone.flavor]);
 });
 if(!cat?.found)for(const {x,y} of posters)if(visible(x,y,80))queue(y+1,c=>{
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
  drawHoneyCat(c,{catCoat:'ginger-tabby',faceX:1,faceY:0,moving:run,idle:run?'run':'sit',treatHearts:cat.found?2:0},t.time);
  c.restore();
 });
}
