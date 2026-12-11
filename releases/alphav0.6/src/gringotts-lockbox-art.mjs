import {bankCartPosition,bankLockboxPrompt} from './gringotts-lockbox.mjs';
import {drawTwilightWorld} from './twilight-reality-art.mjs';

function rect(context,x,y,width,height,color){
  context.fillStyle=color;
  context.fillRect(Math.round(x),Math.round(y),width,height);
}

function slab(context,x,y,width,height){
  rect(context,x,y,width,height,'#2b2c37');
  rect(context,x+1,y+1,width-2,height-3,'#555360');
  rect(context,x+1,y+1,width-3,1,'#6d6871');
  rect(context,x+2,y+height-3,width-4,1,'#3c3c4b');
}

function paving(context,x,y,width,height){
  for(let yOffset=0;yOffset<height;yOffset+=11){
    for(let xOffset=-(yOffset%22?10:0);xOffset<width;xOffset+=21){
      const left=Math.max(0,xOffset),right=Math.min(width,xOffset+21);
      slab(context,x+left,y+yOffset,right-left,Math.min(11,height-yOffset));
    }
  }
}

function lamp(context,x,y,time){
  rect(context,x-6,y-6,12,9,'#312b33');
  const glow=context.createRadialGradient(x,y,1,x,y,53);
  glow.addColorStop(0,'#ffa55055');
  glow.addColorStop(.48,'#d7813226');
  glow.addColorStop(1,'#d7813200');
  context.fillStyle=glow;
  context.fillRect(x-56,y-56,112,112);
  rect(context,x-3,y-7,6,9,'#a76b45');
  rect(context,x-2,y-7,4,6,'#ffc47a');
  rect(context,x-1,y-8+(Math.sin(time*7+x)*1.1|0),2,5,'#fff3b7');
}

function track(context,points){
  for(let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1],[bx,by]=points[i],size=Math.hypot(bx-ax,by-ay);
    context.save();context.translate(ax,ay);context.rotate(Math.atan2(by-ay,bx-ax));
    rect(context,-3,-14,size+6,28,'#36333b');
    for(let x=0;x<size;x+=10){
      rect(context,x,-11,5,22,'#51433e');
      rect(context,x,-10,4,2,'#826756');
    }
    for(const rail of [-7,7]){
      rect(context,-2,rail,size+4,3,'#27272f');
      rect(context,-2,rail,size+4,1,'#9a8580');
    }
    context.restore();
  }
}

function cart(context,position,offset,front){
  context.save();
  context.translate(position.x,position.y);
  context.rotate(position.angle);
  const length=offset?42:37;
  const left=-length/2;
  if(front){
    rect(context,left-1,7,length+2,10,'#26262d');
    rect(context,left,7,length,7,'#775544');
    rect(context,left,8,length,2,'#ba8b5d');
    for(const x of [left+6,-left-10])rect(context,x,14,6,4,'#36303a');
  }else{
    rect(context,left-1,-11,length+2,23,'#292830');
    rect(context,left,-10,length,20,'#765340');
    rect(context,left+2,-7,length-4,16,'#49393a');
    for(let x=left+4;x<-left;x+=10)rect(context,x,-7,2,14,'#65524a');
    rect(context,left-1,-12,length+2,3,'#ba8857');
  }
  context.restore();
}

function goldenChest(context,x,y){
  rect(context,x-14,y-13,28,15,'#392e31');
  rect(context,x-12,y-11,24,11,'#987346');
  rect(context,x-12,y-12,24,3,'#e2ab54');
  rect(context,x-11,y-8,22,2,'#ba8b4a');
  for(const offset of [-9,7]){
    rect(context,x+offset,y-11,2,12,'#e7bd69');
  }
  rect(context,x-2,y-8,4,5,'#ffdd86');
  rect(context,x,y-7,1,2,'#5d463a');
}

export function drawLockboxCarriageDoor(context){
  rect(context,-13,-35,26,36,'#4b4446');
  rect(context,-11,-32,22,31,'#7b6c62');
  rect(context,-8,-29,16,28,'#4f4546');
  rect(context,-7,-26,14,3,'#9d8671');
  rect(context,4,-13,3,3,'#e5b871');
  rect(context,-14,-1,28,2,'#b19a7c');
}

function lockboxGate(context,gate,progress){
  const {x,y}=gate;
  slab(context,x-37,y-24,11,29);
  slab(context,x+26,y-24,11,29);
  for(let i=0;i<7;i++){
    const step=Math.abs(i-3)*2;
    slab(context,x-28+i*8,y-25+step,8,9);
  }
  rect(context,x-27,y-3,54,4,'#897b70');
  for(const direction of [-1,1]){
    const width=24*(1-progress);
    if(width<1)continue;
    const local=direction<0?x-26:x+26-width;
    rect(context,local,y-18,width,17,'#4d5b5a');
    rect(context,local,y-17,width,3,'#797f70');
    for(let offset=3;offset<width-1;offset+=6)rect(context,local+offset,y-13,2,9,'#626e65');
  }
  if(progress<.16){
    rect(context,x-4,y-13,8,6,'#aa8757');
    rect(context,x-1,y-12,2,4,'#39343a');
  }
}

export function drawBankLockboxes(renderer,game,width,height,party){
  const context=renderer.ctx;
  const {x,y,angle,rear,moving,route,attendant,door,chest,progress}=bankCartPosition(game);
  context.fillStyle='#171822';
  context.fillRect(7550,3820,740,660);
  for(let i=0;i<52;i++){
    const px=7640+(i*139)%550,py=3920+(i*81)%410;
    rect(context,px,py,7+i%15,3+i%7,['#212330','#2a2a36','#242631'][i%3]);
  }
  for(const [i,[px,py]] of route.entries()){
    rect(context,px-19,py+11,38,7,'#312d36');
    if(i%2){slab(context,px-11,py+18,22,30);rect(context,px-19,py+43,37,6,'#26252f');}
  }
  track(context,route);
  paving(context,7929,4028,189,151);
  paving(context,7984,3953,92,80);
  slab(context,7984,3952,92,11);
  slab(context,7983,3964,8,75);
  slab(context,8069,3964,8,75);
  for(const offset of [-68,65])lamp(context,door.x+offset,door.y+7,game.time);
  for(let i=1;i<route.length-1;i+=2)lamp(context,route[i][0],route[i][1]-23,game.time);
  rect(context,door.x-17,door.y-35,34,31,'#62516c');
  rect(context,door.x-15,door.y-33,30,27,'#796479');
  if(progress>0)goldenChest(context,chest.x,chest.y);
  lockboxGate(context,door,progress);
  const position={x:x+(moving?Math.sin(game.time*19):0),y,angle};
  cart(context,position,0,false);cart(context,rear,43,false);
  renderer.animator.draw(context,{id:'bank-driver',name:'Perch',x:x+6,y:y-3,sprite:'alley_goblin',kind:'alley_goblin',
    goblinRole:'banker',faceX:Math.cos(angle),faceY:Math.sin(angle),hp:1},game.time,36);
  renderer.animator.draw(context,{id:'bank-attendant',...attendant,sprite:'alley_goblin',kind:'alley_goblin',
    goblinRole:'banker',faceX:-.8,faceY:.6,hp:1},game.time,36);
  for(const p of party.sort((a,b)=>a.y-b.y)){
    const shown=p.bankingRider?{...p,y:p.y-1,animationAction:'train_sit'}:p;
    renderer.animator.draw(context,shown,game.time,43);
  }
  cart(context,position,0,true);cart(context,rear,43,true);
  context.restore();
  drawTwilightWorld(renderer,game,width,height);
  context.textAlign='center';
  context.font='bold 9px sans-serif';
  const player=game.players.find(p=>!p.ui)||game.players[0];
  const prompt=player&&bankLockboxPrompt(game,player);
  if(prompt){
    const measured=context.measureText(prompt).width;
    rect(context,width/2-measured/2-8,height-21,measured+16,14,'#24212cec');
    context.fillStyle='#f3dab0';context.fillText(prompt,width/2,height-11);
  }
}
