import {box,poly,oval,glow,glint,flower,ink,cream,tau} from './holiday-pixel-art.mjs';
import {pixelLine} from './pixel-shapes.mjs';
import {drawEasterResident,isEasterResident} from './easter-resident-art.mjs';
import {drawHalloweenResident,isHalloweenResident} from './halloween-resident-art.mjs';
import {drawHolidayVisitor} from './holiday-visitor-art.mjs';
import {thanksgivingTurkeyPose} from './thanksgiving-turkeys.mjs';

const red='#c23e46',gold='#efaa43',white='#fff2da',ice='#a3bfce',pine='#286451';
const round=Math.round;
const line=(c,x,y,u,v,color,w=1)=>pixelLine(c,{x,y},{x:u,y:v},color,w);
function bead(c,x,y,r,color){
 oval(c,x,y,r,r,ink);oval(c,x,y,r-1,r-1,color);box(c,x-1,y-1,2,1,white);
}
function eye(c,x,y,blink){
 box(c,x-1,y,3,blink?1:4,ink);
 if(!blink)box(c,x-1,y,1,1,white);
}
function steam(c,x,y,t){
 for(let i=0;i<3;i++){
  const f=(t+i/3)%1;
  box(c,x+Math.sin(f*tau)*2,y-13*f,3,2,f<.6?'#fff4dcbb':'#ffeccc66');
 }
}

function flock(c,a,t,lift,blink){
 const cook=a.id==='rosemary',sew=a.id==='tailor';
 const trim=cook?red:sew?'#3da496':'#d98838',plume=cook?'#b35537':sew?'#79506a':'#8c523c';
 const step=a.moving?round(3*Math.sin((a.step||0)*.86)):0;
 const peck=a.animationAction==='eat'?Math.sin(a.poseTime*6)**2:0;
 c.scale(a.faceX<0?-1:1,1);
 for(const s of [-1,1]){
  line(c,s*4,-9,s*(4+step),-2,gold,2);box(c,s*(4+step)-1,-2,6,2,'#e39840');
 }
 c.translate(0,-round(Math.abs(step)*.6+lift*2));
 // Overlapping barred feathers open from the tail root.
 for(let i=-3;i<=3;i++){
  const angle=-.8+i*(.34+.06*lift),x=round(23*Math.sin(angle))-5,y=-14-round(23*Math.cos(angle));
  line(c,-5,-14,x,y,ink,9);line(c,-5,-14,x,y,plume,7);
  oval(c,x,y,4,4,ink);oval(c,x,y,3,3,gold);
  box(c,x-2,y-2,4,1,cream);oval(c,x*.8-1,y*.8-3,3,3,plume);
  oval(c,x*.66-2,y*.66-5,2,2,trim);
 }
 oval(c,0,-16,16,11,ink);oval(c,0,-17,15,10,'#814335');oval(c,4,-18,11,9,'#be7143');
 c.save();c.translate(round(peck*5),round(peck*13-lift*3));
 oval(c,10,-25,7,10,ink);oval(c,10,-25,6,9,'#af4544');
 oval(c,12,-32,9,8,ink);oval(c,12,-32,8,7,cook?'#efa98a':sew?'#96c0bf':'#899eba');
 oval(c,17,-25,2,5,red);poly(c,[[17,-32],[26,-29],[17,-27]],gold);
 box(c,18,-30,6,1,cream);if(a.speechMouth)box(c,18,-28,5,1,ink);
 eye(c,14,-34,blink);
 if(cook){
  for(const [x,y] of [[6,-42],[12,-45],[18,-42]]){
   oval(c,x,y,5,5,ink);oval(c,x,y,4,4,white);
  }
  box(c,5,-43,15,6,white);box(c,5,-39,15,2,'#d1b9ac');
 }else if(sew){
  box(c,8,-34,14,1,ink);oval(c,15,-32,4,4,ink);oval(c,15,-32,3,3,'#d4e0bf');eye(c,15,-34,blink);
  oval(c,10,-40,8,4,'#6c2d50');oval(c,10,-42,7,3,'#bd5776');
  for(let i=0;i<3;i++){line(c,9+i,-43,5+i*5,-48,white);oval(c,5+i*5,-48,1,1,i?gold:trim);}
 }else{
  poly(c,[[1,-37],[6,-45],[15,-46],[21,-38]],pine);
  box(c,4,-40,16,2,gold);box(c,0,-38,24,2,'#293f37');
  line(c,5,-39,0,-48,red,3);
 }
 c.restore();
 box(c,1,-23,15,4,trim);box(c,2,-23,12,1,cream);
 if(cook){box(c,2,-19,11,11,white);box(c,4,-15,7,4,'#d8bb97');}
 const flap=a.carriedFlap?round(Math.sin(t*24)*8):round(lift*5);
 c.save();c.translate(-6,-16-flap);
 oval(c,0,0,10,7,ink);oval(c,0,-1,9,6,plume);
 for(let j=0;j<3;j++)line(c,-7+j*4,-2,-4+j*4,1,gold,2);
 c.restore();
 const y=-16-round(lift*(cook?7:sew?4:14));
 line(c,6,-16,16,y,'#693840',5);
 if(cook){
  line(c,14,y,24,y-7,'#a2b6b8',2);oval(c,24,y-7,5,3,ice);box(c,20,y-9,9,2,gold);steam(c,24,y-12,t);
 }else if(sew){
  line(c,16,y,24,-6,cream);box(c,13,y-5,7,10,trim);
  for(const j of [-6,-2,2,5])box(c,12,y+j,9,1,cream);
 }else{
  box(c,16,y-2,14,5,ink);box(c,19,y-1,10,2,gold);box(c,27,y-4,4,8,gold);box(c,30,y-3,2,6,ice);
 }
}

function host(c,a,t,lift,blink){
 const bear=a.id==='snowcap',fur=bear?'#e6f2ec':'#fff1de',shade=bear?ice:'#d39b9b';
 const away=bear&&a.faceY<-.5,turn=bear&&Math.abs(a.faceX)>.35?Math.sign(a.faceX):0;
 const stride=a.moving?round(Math.sin(a.step)*3):0;
 c.translate(0,-Math.abs(stride));
 const coat=bear?'#284863':'#975485',trim=bear?red:'#49a698',width=bear?19:13;
 for(const s of [-1,1]){
  c.save();c.translate(s*stride,Math.max(0,s*stride));
  oval(c,s*9,-5,8,5,ink);oval(c,s*9,-5,7,4,shade);
  oval(c,s*10,-6,5,3,fur);c.restore();
 }
 c.translate(0,-round(1+Math.sin(t*3)+lift*2));
 oval(c,0,-24,width+1,19,ink);oval(c,0,-24,width,18,coat);
 for(const s of [-1,1]){
  if(away)continue;
  line(c,0,-22,s*10,-36,trim,4);
  for(let i=0;i<3;i++)box(c,s*5-1,-21+5*i,2,2,gold);
 }
 c.save();c.translate(round(Math.sin(t*2))+turn*2,bear?-48:-43);
 for(const s of [-1,1]){
  if(bear){
   oval(c,s*13,-10,6,6,ink);oval(c,s*13,-10,5,5,fur);oval(c,s*13,-10,3,3,shade);
  }else{
   const tip=s*(11+round(5*lift)),y=-35+round(s*3*lift);
   for(const [w,color] of [[11,ink],[9,fur],[5,'#e68497']])line(c,s*7,-9,tip,y,color,w);
   oval(c,tip,y,4,4,fur);oval(c,tip,y,2,3,'#f7a7ad');
  }
 }
 const r=bear?18:15;
 oval(c,0,0,r+1,15,ink);oval(c,0,0,r,14,shade);oval(c,0,-2,r-1,12,fur);
 for(const s of [-1,1]){
  if(away)continue;
  c.save();c.translate(turn*4,0);
  if(bear){
   line(c,s*5,-8,s*9,-9,'#697891',2);
   if(!blink){oval(c,s*7,-3,3,3,white);oval(c,s*7,-3,2,2,'#395274');}
  }
  eye(c,s*7,-5,blink);box(c,s*11-2,1,4,2,bear?'#b8d0db':'#efa393');
  c.restore();
  if(!bear)for(const j of [0,4])line(c,s*8,4,s*19,j+2,'#9e6b70');
 }
 if(!away){
 c.save();c.translate(turn*8,0);
 oval(c,0,5,8,6,white);oval(c,0,2,bear?5:3,2,bear?ink:'#b75065');
 box(c,-1,1,2,1,ice);box(c,0,4,1,3,ink);box(c,-3,7,7,a.speechMouth?3:1,ink);
 if(bear)for(const s of [-1,1]){
  box(c,s*3,7,2,1,ink);box(c,s*4,6,1,1,ink);
 }
 c.restore();
 }
 if(bear){
  poly(c,[[-17,-12],[-19,-18],[-8,-23],[10,-23],[18,-19],[15,-12]],coat);
  line(c,-14,-18,-7,-21,'#4b7693',2);line(c,-7,-21,9,-21,'#4b7693',2);
  box(c,-15,-15,30,3,gold);box(c,-12,-12,25,3,ink);
  if(!away){
  c.save();c.translate(turn*6,0);
  for(const s of [-1,1]){
   line(c,s*3,-17,s*9,-18,gold,2);line(c,s*4,-16,s*8,-16,cream);
  }
  bead(c,0,-17,4,gold);glint(c,0,-17,2,cream);c.restore();
  }
 }else flower(c,-10,-13,'#ff6c87');
 c.restore();
 box(c,-14,-34,28,5,trim);box(c,-12,-33,24,1,cream);
 if(away){
  box(c,-14,-30,28,2,gold);box(c,-14,-12,28,3,ink);
 }else if(bear){
  for(const s of [-1,1]){
   line(c,s*13,-31,s*6,-22,'#6284a0',3);
   line(c,s*12,-31,s*6,-23,gold);
  }
  box(c,-10,-12,21,3,ink);box(c,-3,-13,7,5,gold);box(c,-2,-12,5,3,coat);
  box(c,-13,-31,6,16,red);for(const y of [-21,-17])box(c,-13,y,6,2,cream);
  if(lift>.5)steam(c,20,-43,t);
 }else{
  for(let i=0;i<3;i++){
   const y=-24-(i===1?round(17*lift):0);
   oval(c,-19+i*6,y,4,6,ink);oval(c,-19+i*6,y,3,5,[gold,'#eb7aa2',ice][i]);
   box(c,-22+i*6,y,7,2,cream);
  }
  for(let j=0;j<4;j++)box(c,-25+j,-17+j*3,23-j*2,3,j%2?'#a45937':'#d79044');
 }
 for(const s of [-1,1]){
  const x=s*(width+1),y=-19-round(s>0?lift*(bear?20:12):lift*3);
  line(c,s*width,-27,x,y,coat,10);
  oval(c,x,y,6,6,ink);oval(c,x,y,5,5,shade);oval(c,x,y-1,4,4,fur);
  if(!bear&&s<0){box(c,x-6,y+1,13,3,'#aa573a');box(c,x-5,y+1,11,1,gold);}
  if(bear&&!away&&s>0){box(c,x-13,y-3,14,4,gold);bead(c,x-1,y-2,4,gold);}
 }
}

// Wrist lift, forward reach, lateral sweep and off-hand lift in rig units.
const gestures={
 'ember-keeper':[11,4,-3,9],'cobweb-baker':[5,3,0,5],
 'easter-orchard-keeper':[6,2,4,3],'easter-chocolatier':[10,0,-4,2],'easter-butterfly-ranger':[12,3,5,0],
 'holiday-santa':[21,5,6,2],'ribbon-elf':[4,6,0,4],'fir-elf':[16,5,3,7],
 buddy:[7,3,0,7],jovie:[3,2,-1,5],kevin:[15,5,6,0],kate:[8,0,-1,4],harry:[12,5,2,3],
 marv:[6,6,8,2],hermey:[13,4,-3,5],yukon:[17,4,6,0],'moss-hermit':[6,-2,0,6],'holly-lou':[9,6,1,10],
 jack:[18,6,5,10],sally:[8,3,6,4],mayor:[2,2,1,9],oogie:[10,5,3,1],finkelstein:[4,3,1,3],
 lock:[13,6,5,6],shock:[7,0,1,3],barrel:[9,5,-4,2],behemoth:[2,5,10,2],
};
// Give the second beat a different weight so a wave reads differently from a bell.
function gestureWeight(id,clock){
 if(clock>=1.5)return 0;
 const f=clock/1.5;
 const arch=Math.sin(f*Math.PI)**2;
 switch(id){
  case 'kevin':return arch*(.58+.42*Math.cos(f*tau*3+Math.PI));
  case 'holiday-santa':case 'buddy':return arch*(.8+.2*Math.cos(f*tau*4));
  case 'behemoth':case 'marv':return Math.sin(Math.PI*f**.72)**2;
  case 'scout':case 'fir-elf':case 'easter-butterfly-ranger':return Math.min(1,arch*2);
  case 'sally':case 'tailor':return arch*(.72+.28*Math.cos(f*tau*6));
  case 'lock':case 'barrel':case 'max':return Math.sin(Math.PI*f**1.4)**2;
  default:return arch;
 }
}

// The clock is shared with the articulated hands so a gesture and its effects agree.
export function drawHolidayCast(c,actor,time,animator,portrait=false){
 const id=actor.id;
 const seed=[...id].reduce((v,ch)=>v+ch.charCodeAt(0),0);
 const clock=actor.reactionAge??(time+seed*.17)%(3+seed%7*.29);
 const lift=gestureWeight(id,clock);
 const blink=clock>1.26&&clock<1.42;
 const bird=actor.figure==='turkey',pet=['zero','rudolph','max'].includes(id);
 const zoom=bird?3:pet?3.5:id==='jack'||id==='easter-bunny'?2.1:id==='oogie'||id==='yukon'?2.24:id==='buddy'?2.36:2.5;
 const scale=portrait?zoom:actor.carriedFlap?.74:1;
 c.save();c.translate(round(actor.x),round(actor.y));c.scale(scale,scale);
 const a={...actor,easterTalking:actor.moving||actor.holidayBusy||!!actor.say||actor.holidayActivity==='visit',x:0,y:0,holidayGesture:gestures[id],holidayLift:round(lift*10)/10,...(portrait?{faceX:pet?1:0,faceY:1,easterTalking:true,
  moving:false,holidayActivity:null,animationAction:'idle',step:0}:{})};
 if(!portrait&&!a.carriedFlap&&(id==='snowcap'||id==='easter-bunny'))oval(c,0,0,21,5,'#23253552');
 if(bird)flock(c,thanksgivingTurkeyPose(a,time),time,lift,blink);
 else if(id==='snowcap'||id==='easter-bunny')host(c,a,time,lift,blink);
 else if(isEasterResident(id)){
  drawEasterResident(c,a,time,animator);
  if(id==='easter-butterfly-ranger'){
   const x=round(22-7*lift),y=round(-43-26*lift),w=round(2+1.5*Math.sin(time*15));
   for(const s of [-1,1]){
    oval(c,x+s*w,y,w,4,ink);oval(c,x+s*w,y,Math.max(0,w-1),3,'#fc9b41');
    box(c,x+s*w,y-2,1,2,cream);
   }
  }else if(id==='easter-orchard-keeper'){
   for(let i=0;i<3;i++){
    const f=(time*.43+i/3)%1;box(c,16+Math.sin(f*8)*6,-69+52*f,3,2,i?'#ffa5bf':white);
   }
  }else steam(c,-13,-28,time);
 }else if(isHalloweenResident(id)){
  drawHalloweenResident(c,a,time,animator);
  if(id==='ember-keeper')glow(c,12,-15-13*lift,19,'#ff9d395c');
  else if(lift>.5)glint(c,6,-28-6*lift,2,cream);
 }else if(id==='holiday-santa'){
  oval(c,16,-22,14,18,ink);oval(c,16,-22,13,17,'#762638');
  oval(c,16,-25,11,13,'#ae3543');
  for(let j=0;j<3;j++)line(c,16+j*2,-38,11+j*6,-32,'#e05b50',2);
  line(c,21,-41,26,-26,gold,2);bead(c,26,-25,3,gold);
  glint(c,19,-22,3,'#ffc966');
  box(c,12,-42,12,4,gold);box(c,13,-48,10,6,red);
  animator.draw(c,{...a,holidayVisitor:'santa',winterResident:true,equipment:{...a.equipment,head:null}},time,71);
 }else{
  if(id==='ribbon-elf'||id==='fir-elf')a.look=id;
  if(pet){
   const s=a.faceX<0?-1:1;
   if(id==='zero'){a.y=-round(lift*9);glow(c,s*18,a.y-20,16,'#ff9e5766');}
   if(id==='rudolph'){a.y=-round(lift*3);glow(c,s*17,a.y-26,12+lift*18,'#ff595c88');}
   if(id==='max')a.y=-round(lift*5);
  }
  drawHolidayVisitor(c,a,time,animator);
 }
 c.restore();
}

