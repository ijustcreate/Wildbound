export const HOCKEY_CASTLE_TARGETS=Object.freeze([0,1].flatMap(side=>[85,275].map(y=>Object.freeze({side,x:640*(side?.77:.23),y,r:12}))));
export const castleRules=id=>id==='castle'?'castle':'classic';
export function drawHockeyCastle(ctx,s){
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const circle=(x,y,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();};
 const colors=[['#743e55','#bd6e82','#f2b4ad'],['#275b70','#589caa','#a9dce0']];
 for(let side=0;side<2;side++){
  const [dark,mid,light]=colors[side];ctx.save();ctx.translate(side?640:0,0);if(side)ctx.scale(-1,1);
  for(const y of [104,256]){rect(0,y-20,27,40,dark);rect(3,y-18,23,34,mid);rect(5,y-17,5,32,light);
   for(let j=0;j<3;j++){rect(j*9,y-25,7,10,dark);rect(1+j*9,y-24,5,7,mid);}
   rect(13,y-10,7,17,dark);rect(14,y-9,4,9,'#233846');rect(15,y-8,2,4,light);
   for(let j=0;j<4;j++)rect(6+(j%2)*8,y+3+j*4,10,1,dark);rect(0,y+18,30,4,dark);}
  ctx.restore();
 }
 for(let i=0;i<HOCKEY_CASTLE_TARGETS.length;i++){
  const t=HOCKEY_CASTLE_TARGETS[i],[dark,mid,light]=colors[t.side],bob=Math.round(Math.sin(s.time*3+i*1.4)*2),hit=s.castleHit?.index===i?s.castleHit.t:0;
  circle(t.x+2,t.y+5,10,'#9cbdbb');circle(t.x,t.y,11,dark);circle(t.x,t.y-1+bob,10,hit>0?'#fff4c9':mid);
  rect(t.x-7,t.y-8+bob,14,3,light);rect(t.x-7,t.y-5+bob,3,12,light);rect(t.x-4,t.y-5+bob,8,11,dark);rect(t.x-2,t.y-5+bob,4,8,mid);rect(t.x-1,t.y-4+bob,2,5,light);
  if(hit>0){ctx.save();ctx.globalAlpha=Math.min(1,hit*3);ctx.fillStyle=dark;ctx.font='bold 12px monospace';ctx.textAlign='center';ctx.fillText('-1',t.x,t.y-15-(.45-hit)*17);ctx.restore();}
 }
}
