import {discoveryMoment,confirmed} from './case-discoveries.mjs';
import {drawPixelChat} from './pixel-chat.mjs';
import {drawItem} from './item-art.mjs';
import {drawCostumeDisplay} from './case-characters.mjs';
import {glow,rect,star,line} from './case-pixels.mjs';

export function discoveryEffects(c,room,state,t,animator){
 const beat=discoveryMoment(state,t);
 if(!beat)return;
 const clue=room.clues.find(k=>k.id===beat.id);
 const a=beat.age,u=Math.min(1,a/2),jump=Math.sin(u*Math.PI);
 c.save();c.translate(clue.x-room.origin.x,clue.y-room.origin.y);
 switch(beat.id){
 case 'plate':
  // A flash of armor glides past the western end of the track.
  if(a<2){
   c.translate(113-77*u,-35);c.globalAlpha=jump*.86;
   drawCostumeDisplay(c,animator,room,t,'rail');
  }
  break;
 case 'grease':
  for(const start of [0,.32,1.2,2.6]){
   const phase=(a-start)/.55;
   if(phase<0||phase>1)continue;
   const r=Math.round(7+phase*24);
   for(let i=0;i<36;i++)rect(c,36+Math.cos(i*.175)*r,-5+Math.sin(i*.175)*r*.45,2,1,'#ffe5ad');
  }
  break;
 case 'thread':
  drawItem(c,'gringotts_lockbox_key',20*u,-7-33*jump,23);
  break;
 case 'manifest':
  for(let i=0;i<2;i++)drawItem(c,'golden_train_ticket',i*26-16,-24-Math.sin(Math.min(1,Math.max(0,a-i*.5))*Math.PI)*21,24);
  break;
 case 'hose':
  for(let i=0;i<10;i++){
   const v=(a*.6+i*.1)%1;
   rect(c,-v*54,-v*67+Math.sin(v*14)*5,4,2,'#8fdfd8');
  }
  break;
 case 'brass':
  glow(c,Math.min(197,a*97),-12,37,'#55ffaaa8');
  for(let i=0;i<8;i++)star(c,(i-4)*5,-8-(i*9+Math.round(a*21))%42,1,'#aaffcb');
  break;
 case 'wire':
  line(c,-46,-68+Math.sin(a*12)*3,0,-8,'#f6ddaa');
  for(let j=0;j<10;j++)rect(c,-48+j*4,-50+(Math.floor(a*40)+j*9)%42,2,2,'#ffdeaf');
  break;
 case 'lens':
  for(const sign of [-1,1]){
   c.save();c.translate(sign*(10+u*30),-28);c.globalAlpha=.62;
   drawCostumeDisplay(c,animator,room,t,'lens'+sign);c.restore();
  }
  break;
 case 'mask':
  for(let i=0;i<14;i++){
   const v=Math.min(1,a/(.9+i*.12));
   rect(c,Math.cos(i*2.4)*v*33,-11-27*Math.sin(v*Math.PI)+10*v,2,2,'#e4dfcc');
  }
  break;
 }
 c.restore();
}

export function witnessBadge(c,actor,room,state,t){
 if(!actor.id?.startsWith('witness-')||state?.stage==='solved')return;
 const beat=discoveryMoment(state,t);
 c.save();c.translate(room.origin.x,room.origin.y);
 const x=actor.x-room.origin.x,y=actor.y-room.origin.y-44;
 if(beat?.id===actor.clue&&!confirmed(state,actor.clue)){
  const clue=room.clues.find(q=>q.id===actor.clue);
  drawPixelChat(c,{text:beat.call,anchorX:x,anchorY:y,width:room.width,height:room.height,
   avoid:[{x:clue.x-room.origin.x-56,y:clue.y-room.origin.y-85,w:112,h:100}],
   topInset:7,maxWidth:116,maxLines:3,theme:'night',style:'box'});
 }else if(!confirmed(state,actor.clue))star(c,x,y+Math.round(Math.sin(t*3)*2),3,'#ffde82');
 c.restore();
}
