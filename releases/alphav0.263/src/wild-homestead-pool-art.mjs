function tipBend(board,t){
 const bounce=t?.divingBoardBounce;
 if(bounce?.id!==board.id)return 0;
 const age=(t.time||0)-bounce.startedAt;
 if(age<0||age>.7)return 0;
 return bounce.strength*(5*Math.cos(age*29)-2*Math.sin(age*29))*Math.exp(-age*5.8);
}

export function drawDivingBoardShadow(c,b,t){
 const {baseX,tipX,y,pool}=b,bend=tipBend(b,t);
 c.fillStyle='#263c3e35';
 c.fillRect(baseX-3,y-7,22,16);c.fillRect(baseX+1,y+9,12,2);
 c.save();
 c.beginPath();c.rect(pool.x+1,pool.y+1,pool.w-2,pool.h-2);c.clip();
 // Mirror the underside and tip about the water plane, with short ripple breaks.
 const top=y+b.height-b.halfWidth;
 for(let x=pool.x;x<tipX;x+=2){
  const u=(x-baseX)/(tipX-baseX),time=t?.time||0;
  const py=top+Math.round(Math.sin(x*.18+time*3)-bend*u*u);
  const w=Math.min(2,tipX-x);
  c.fillStyle='#16384863';c.fillRect(x,py-3,w,b.halfWidth*2+3);
  c.fillStyle='#77afa33a';c.fillRect(x,py,w,b.halfWidth*2-3);
  if(u>.84&&u<.92){c.fillStyle='#d6c59648';c.fillRect(x,py+2,w,9);}
  if(Math.sin(x*.39+time*3)>.2){c.fillStyle='#bde6ce38';c.fillRect(x,py+12,w,1);}
 }
 c.restore();
}

const boardFrames=new WeakMap();

function paintBoard(c,b,bend){
 const {baseX,tipX,y,halfWidth,height}=b;
 const top=y-height-halfWidth,length=tipX-baseX;
 c.fillStyle='#354847';c.fillRect(baseX-2,y-7,16,17);
 c.fillStyle='#788a79';c.fillRect(baseX,y-8,12,15);
 c.fillStyle='#a9aa88';c.fillRect(baseX,y-7,3,13);
 c.fillStyle='#c9bb8a';c.fillRect(baseX+2,y+5,2,2);c.fillRect(baseX+9,y+5,2,2);
 c.fillStyle='#454f49';c.fillRect(baseX+3,top+6,7,height+4);
 c.fillStyle='#7e8e75';c.fillRect(baseX+3,top+6,3,height+3);
 for(let i=0;i<length;i+=2){
  const u=i/length,x=baseX+i,by=top+Math.round(bend*u*u),w=Math.min(2,length-i);
  const rim=i<2||i>=length-2;
  c.fillStyle='#29464d';c.fillRect(x,by+(rim?2:0),w,halfWidth*2+(rim?-1:4));
  if(rim)continue;
  c.fillStyle=u<.16?'#bdba91':'#9abeb0';c.fillRect(x,by+2,w,halfWidth*2-4);
  c.fillStyle='#ccddbe';c.fillRect(x,by+1,w,2);
  c.fillStyle='#5a8b86';c.fillRect(x,by+halfWidth*2-3,w,5);
  if(u>.25&&i%6===2){c.fillStyle='#799f95';c.fillRect(x,by+5+(i%5===0?1:0),w,2);c.fillRect(x,by+10,w,2);}
  if(u>.84&&i%4===0){c.fillStyle='#e3d2a5';c.fillRect(x,by+4,w,9);}
 }
}

export function drawDivingBoard(c,b,t){
 const bend=Math.round(tipBend(b,t));
 if(typeof document==='undefined'){paintBoard(c,b,bend);return;}
 let frames=boardFrames.get(b);
 if(!frames){frames=new Map();boardFrames.set(b,frames);}
 const left=b.baseX-3,top=b.y-b.height-b.halfWidth-6;
 let frame=frames.get(bend);
 if(!frame){
  frame=document.createElement('canvas');
  frame.width=b.tipX-left;frame.height=b.y+11-top;
  const pen=frame.getContext('2d');pen.translate(-left,-top);paintBoard(pen,b,bend);
  frames.set(bend,frame);
 }
 c.save();c.imageSmoothingEnabled=false;c.drawImage(frame,left,top);c.restore();
}
