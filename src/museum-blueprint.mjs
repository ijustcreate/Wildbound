import {caseRooms} from './scooby-case-layout.mjs';
import {GALLERY,COURT,ARCHIVE,ROOF} from './museum-plan.mjs';

const paper='#102c42',white='#e4f6ef',gold='#ffcf76',teal='#72e3cf';
function label(c,text,x,y,color,size=13,align='center'){
 c.font='600 '+size+'px system-ui';c.fillStyle=color;c.textAlign=align;c.fillText(text,x,y);
}
const links={
 'museum-outside':'A','museum-inside':'A','museum-up':'B','museum-down':'B','museum-roof':'C','museum-hatch':'C',
};
function destination(active,state){
 if(!state)return null;
 const room=caseRooms[active],r=state.rescue||{};
 if(state.stage!=='theory'&&!(room.annex&&state.stage==='search'))return room.id;
 if(room.route){
  const i=room.route.beats.findIndex(([key])=>!r[key+'Done']);
  return room.route.layers[i+1];
 }
 return !r.trail?COURT:!r.closet?ARCHIVE:!r.bell?ROOF:GALLERY;
}
export function drawMuseumPlan(c,w,h,active,player,state){
 const next=destination(active,state);
 const route=caseRooms[active]?.route;
 const scale=Math.min((w-12)/960,(h-12)/704);
 c.save();c.translate((w-960*scale)/2,(h-704*scale)/2);c.scale(scale,scale);
 c.fillStyle=route?.layers[0]==='scooby-case-3'?'#312340':route?'#103739':paper;c.fillRect(0,0,960,704);
 c.fillStyle='#1b3a50';
 for(let x=10;x<960;x+=16)c.fillRect(x,0,1,704);
 for(let y=10;y<704;y+=16)c.fillRect(0,y,960,1);
 c.strokeStyle='#6d9dad';c.strokeRect(7,7,946,690);
 label(c,route?.name??'MIDNIGHT MUSEUM',30,43,white,24,'left');
 label(c,(route?.caption??'VISITOR PLAN')+'     /     N ↑',929,42,teal,16,'right');
 for(const [i,layer] of (route?.layers??[COURT,GALLERY,ARCHIVE,ROOF]).entries()){
  const room=caseRooms[layer],here=active===layer;
  const x=24+(i%2)*462,y=62+Math.floor(i/2)*278;
  c.save();c.translate(x,y);
  c.strokeStyle=here?gold:'#386478';c.lineWidth=here?2:1;c.strokeRect(0,0,449,268);
  label(c,room.title.toUpperCase(),14,24,here?gold:white,16,'left');
  if(layer===next&&!here)label(c,'NEXT STOP',434,23,teal,13,'right');
  if(here)label(c,'YOU ARE HERE',434,23,gold,12,'right');
  c.translate(24,6);c.scale(.46,.46);
  const path=new Path2D();
  for(const f of room.walk)path.rect(f.x,f.y,f.w,f.h);
  c.strokeStyle='#c8edf0';c.lineWidth=8;c.stroke(path);
  c.fillStyle='#285369';c.fill(path);
  for(const m of room.props){
   c.fillStyle='#6b96a3';c.fillRect(m.x-m.w/2,m.y-m.d/2,m.w,m.d);
  }
  for(const [u,v,text] of room.labels){
   c.font='600 26px system-ui';const width=c.measureText(text).width;
   c.fillStyle='#163347ed';c.fillRect(u-width/2-6,v-23,width+12,31);
   label(c,text,u,v,white,26);
  }
  for(const at of room.sites){
   if(!at.to||(at.express&&!state?.rescue?.bell))continue;
   const u=at.x-room.origin.x,v=at.y-room.origin.y;
   c.fillStyle=gold;c.fillRect(u-20,v-20,40,40);label(c,at.letter??links[at.id],u,v+11,paper,30);
  }
  if(!room.annex)label(c,'EXIT',room.exit.x-room.origin.x,541,gold,23);
  if(here&&player){
   c.fillStyle=teal;c.beginPath();c.arc(player.x-room.origin.x,player.y-room.origin.y,12,0,Math.PI*2);c.fill();
  }
  c.restore();
 }
 if(route)route.passages.forEach((name,i)=>label(c,'ABCD'[i]+'   '+name,40+i*229,644,gold,16,'left'));
 else{label(c,'A    Garden door',39,644,gold,16,'left');label(c,'B    East stairs',300,644,gold,16,'left');label(c,'C    Roof stairs',552,644,gold,16,'left');if(state?.rescue?.bell)label(c,'D    Ride down',762,644,gold,16,'left');}
 label(c,'Matching letters connect areas.    •    Interact again or walk away to close.',480,678,white,15);
 c.restore();
}