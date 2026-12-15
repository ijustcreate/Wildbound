import {drawCaseCharacter} from './case-characters.mjs';
import {rect as b,oval as o,line as l,star,glow} from './case-pixels.mjs';

// The caught actor is visual only. It has no combat or collision registration.
export function drawCatch(c,room,state,t,progress){
 const {x,y}=room.trap;
 const drop=1-progress,thump=Math.round(4*Math.sin(progress*18)*drop);
 c.save();c.translate(x,y);
 if(room.theme==='harbor')c.translate(thump,Math.round(42*drop*drop));
 if(room.theme==='keep')c.translate(thump,-Math.round(drop*18));
 drawCaseCharacter(c,{x:0,y:0,faceX:0,faceY:1,scoobyCaseBoss:room.id},room,state,t);
 if(room.theme==='museum'){
  c.translate(0,-Math.round(90*drop**3)+thump);
  b(c,-24,-65,48,68,'#a1e3f336');
  for(const i of [-1,1]){
   b(c,i*24,-66,3,70,'#fbd991');b(c,-25,i>0?2:-68,54,4,'#a37145');
   l(c,16*i,-56,16*i-7,-45,'#e1ffffae',2);
  }
  b(c,-25,-69,54,2,'#fff1b2');star(c,21,-65,4,'#faffff');
 }else if(room.theme==='harbor'){
  for(let i=-2;i<=2;i++){
   l(c,0,-75,i*12,-38,'#fae3a4ae');
   l(c,i*12,-38,-i*9,3,'#ffcb88ae');
   l(c,i*12,-38,i*9,3,'#fff1c797');
  }
  for(let i=0;i<4;i++)b(c,-22+i,-35+i*12,45-i*2,1,'#ffe3a1ac');
  for(let i=0;i<8;i++)o(c,Math.cos(i*1.8)*27,-28+Math.sin(i*1.8)*24,2,2,'#ffd383');
 }else{
  glow(c,0,-31,48,'#ffffdc56');
  for(let i=0;i<10;i++)star(c,Math.cos(i*2.4+t)*(23+drop*18),-33+Math.sin(i*2.4+t)*30,2,'#fff6cf');
 }
 c.restore();
}