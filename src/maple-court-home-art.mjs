import {drawLobbyTelevision} from './lobby-tv.mjs';
import {houseSeatPose,houseSeatDepth} from './house-chair-seating.mjs';
import {drawBedSleeper} from './house-living.mjs';
import {drawHouseApplianceEffect} from './house-appliance-art.mjs';
import {residents} from './maple-court-people.mjs';

function pixel(c,x,y,w,h,color){
 c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);
}
function broadcast(c,x,y,w,h,channel,time){
 const r=(u,v,a,b,tint)=>pixel(c,x+u,y+v,a,b,tint);
 r(0,0,w,h,['#5595ab','#72aece','#5a427d','#c67a92','#83c4b4','#426590','#d5b28a','#88b9cf'][channel]);
 const frame=Math.floor(time*6);
 if(channel===0||channel===7){
  const u=16+frame*3%78;
  r(0,46,w,26,'#24627f');
  for(let j=0;j<5;j++)r((j*29+frame*4)%115,53+j%3*6,12,3,'#a3dfdf');
  if(channel===0){
   r(u,42,34,8,'#733c2c');r(u+14,10,4,34,'#372834');
   for(let i=0;i<6;i++)r(u+18,12+i*4,4+i*4,4,'#fff2bf');
   r(u+2,8,16,7,'#a53637');
  }else{
   for(let j=0;j<3;j++)for(const d of [-1,1])
    r(u+j*9*d,22+(frame%4-2)*j*3,10,5,'#263540');
  }
 }else{
  r(0,50,w,22,channel===1||channel===4?'#619440':'#493048');
  if(channel===2){
   for(let j=0;j<8;j++){
    const h=8+Math.round(7*Math.sin(frame+j*2));
    r(7+15*j,50-h,9,h,'#eeaf66');r(7+15*j,45-h,9,3,'#eba8c6');
   }
  }
  for(let j=0;j<2;j++){
   const u=channel===1?(frame*6+j*43)%104:26+j*56,v=16+(frame+j)%3*3;
   r(u,v+14,20,24,j?'#df7155':'#e6b44d');r(u+2,v,16,16,'#fac18b');
   r(u,v-3,20,7,'#4c332f');r(u+6,v+9,3,3,'#49334b');
  }
  if(channel===3){r(58,12,12,9,'#ff809c');r(61,21,6,4,'#ff809c');}
  if(channel===4)for(let i=0;i<4;i++){r(12+i*30,46,16,9,'#35703c');r(17+i*30,41,6,7,'#f9d86c');}
  if(channel===6){r(27,9,19,9,'#fff3de');r(24,6,25,7,'#fff3de');r(49,40,22,9,'#ba6e33');}
  r(6,56,112,10,'#243949');r(10,59,38,4,'#ffcc76');r(55,59,56,4,'#faf2d4');
 }
}
function plate(c,s,t){
 const f=s.table,p=s.f;
 const x=Math.min(f.x+f.w-8,Math.max(f.x+8,p.x+p.w/2));
 const y=Math.min(f.y+f.h-6,Math.max(f.y+6,p.y+p.h/2))-16;
 pixel(c,x-6,y-2,12,6,'#625040');pixel(c,x-7,y-2,14,4,'#dddfce');
 pixel(c,x-5,y-4,10,7,'#fff6d7');
 const lot=Number(f.courtKey?.split(':')[1]||0);
 const bites=3-Math.floor(t+x)%3;
 pixel(c,x-4,y-2,2+bites*2,4,'#aa5e2f');pixel(c,x-3,y-2,bites*2,2,'#ffc760');
 pixel(c,x+2,y,2,2,lot===4?'#ffeb58':lot===3?'#723557':'#c43d47');
 if(lot===4||lot===0){
  pixel(c,x+7,y-6,4,6,'#91715a');pixel(c,x+7,y-6,4,4,lot===4?'#edce48':'#eba045');
  pixel(c,x+7,y-7,4,1,'#fff4c9');
 }
}
// Rear and side views use the same upright cabinet footprint as the
// front CRT. No rotated flat TV face or picture on an opaque rear panel.
export function drawCottageTV(c,f,on,channel,time){
 const x=f.x+f.w/2,y=f.y+f.h/2-22,turn=f.artTurn||0;
 c.save();c.translate(x,y);c.scale(.32,.32);
 if(turn===0){
  drawLobbyTelevision(c,{started:on,draw:(pen,x,y,w,h)=>broadcast(pen,x,y,w,h,channel,time)},{x:0,y:0});
 }else{
  const rect=(u,v,w,h,color)=>pixel(c,u,v,w,h,color);
  // CRT cabinet volume, warm veneered upper cap and charcoal rear shell.
  c.save();c.translate(0,22);c.scale(.8,.8);c.translate(0,-22);
  if(turn===2){
   rect(-73,16,146,12,'#17251e55');rect(-80,-94,160,116,'#382a23');
   rect(-77,-92,154,20,'#d0aa70');rect(-75,-91,150,3,'#e4c48a');
   rect(-73,-72,146,90,'#785638');rect(-65,-69,130,82,'#302d29');
   rect(-59,-66,118,74,'#4a4940');rect(-53,-63,106,2,'#676454');
   for(let j=0;j<7;j++)for(let i=0;i<2;i++)rect(-48+i*51,-55+j*4,43,2,'#252824');
   rect(-13,-16,26,14,'#beb39a');rect(-8,-12,16,2,'#706b5e');rect(-8,-8,11,2,'#706b5e');
   rect(35,2,14,5,'#242623');rect(42,6,3,15,'#242623');
   rect(-69,17,138,5,'#4a372a');
  }else{
   const d=turn===3?1:-1;c.scale(d,1);
   rect(-37,16,75,10,'#17251e55');rect(-36,-94,72,116,'#382a23');
   rect(-31,-92,61,20,'#d0aa70');rect(-29,-91,57,3,'#e4c48a');
   rect(-32,-72,62,90,'#a17a4d');rect(-26,-69,50,81,'#785638');
   rect(24,-69,7,85,'#282d30');rect(27,-63,2,65,on?'#6294a1':'#415354');
   for(let j=0;j<7;j++)rect(-23,-55+j*4,17,2,'#4b3e2d');
   rect(-31,17,62,5,'#4a372a');
  }
  c.restore();
  rect(-24,23,48,12,'#655242');rect(-21,21,42,10,'#b3a795');rect(-16,25,11,3,'#473e36');
 }
 c.restore();
}
export function homeEffects(c,f,g){
 let on=false;
 if(f.television||f.dining||f.kind==='stove'||f.kind==='sink'){
  for(const a of residents(g)){
   const s=a.homeUse;
   if(!s)continue;
   if(s.kind==='eat'&&s.table===f)plate(c,s,g.time);
   if(s.kind==='watch'&&s.screen===f||s.f===f&&(s.kind==='cook'||s.kind==='wash'))on=true;
  }
 }
 if(f.television&&!f.destroyed){
  const channel=Number(f.courtKey?.split(':')[1]||0);
  drawCottageTV(c,f,on,channel,g.time);
 }
 drawHouseApplianceEffect(c,on?{...f,applianceOn:true}:f,g.time);
 if(on&&f.kind==='stove'){
  const x=f.x+f.w/2,y=f.y+f.h/2-18;
  pixel(c,x-7,y-4,15,7,'#483939');pixel(c,x+6,y-4,8,2,'#80472c');
  pixel(c,x-6,y-5,13,5,'#b78040');pixel(c,x-4,y-5,9,3,'#ffdf90');
  for(let i=0;i<3;i++){
   const k=(g.time*11+6*i)%18;
   pixel(c,x+4*Math.sin(k*.4+i),y-7-k,3,3,'#fff7ceaa');
  }
 }
}
export function homePose(a){
 const s=a.homeUse;
 if(!s)return null;
 if(s.seat)return {actor:houseSeatPose({...a,...s.anchor},s.f,a.size),depth:houseSeatDepth(s.f)};
 if(s.kind==='sleep'){
  const f=s.f,bedRest=s.shared?{...f,x:s.anchor.x-13,w:26}:f;
  return {actor:{...a,bedRest},depth:f.y+f.h+.1};
 }
 return null;
}
export function paintResident(c,pose,time,animator){
 if(pose.bedRest){
  drawBedSleeper(c,{...pose,bedRestAge:time},time,animator,pose.size);return;
 }
 animator.draw(c,pose,time,pose.size);
 const s=pose.homeUse;
 if(s?.kind==='eat'){
  const lift=(1+Math.sin(time*3+s.f.x))*.5;
  const x=pose.x+(pose.faceX||1)*(8-lift*4),y=pose.y-pose.size*(.42+.21*lift);
  pixel(c,x-1,y,2,6,'#6a4943');pixel(c,x-1,y-2,3,3,'#ebd6af');
  pixel(c,x-2,y+4,4,4,pose.appearance.skin);
 }
 if(s?.kind==='piano'){
  const h=Math.floor(time*3)%4;
  const x=s.f.x+s.f.w/2+8*h,y=s.f.y-31-h*4;
  pixel(c,x,y,5,3,'#3a2c40');pixel(c,x+4,y-7,2,9,'#3a2c40');
  pixel(c,x+5,y-7,4,2,'#3a2c40');pixel(c,x+1,y,3,1,'#ffd673');
 }
 if(s?.kind==='read'){
  pixel(c,pose.x-7,pose.y-20,14,8,'#843830');
  for(const dx of [-6,1])pixel(c,pose.x+dx,pose.y-21,5,7,'#f7dda5');
 }
}
