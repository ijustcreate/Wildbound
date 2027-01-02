import {drawVerdantRitualCircle} from './verdant-ritual-circle.mjs';
// Procedural pixel particles live strictly in render space. No random state,
// effect arrays, texture buffers, timers or persistent emitter entities.
// Both visuals are driven exclusively by existing simulation clocks.
const TAU=2*Math.PI,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const riseSeconds=1.12;
const PALETTE={deep:'#235e62',sea:'#4da99b',mint:'#a5f4c4',glint:'#f4ffdb',coral:'#e78e79',sand:'#a77c50',sun:'#e6c68d',shell:'#f5d8ab'};
const px=(c,x,y,size,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),size,size);};
function grain(c,x,y,s,color){px(c,x,y,s,color);if(s>1)px(c,x+s-1,y,1,PALETTE.glint);}
function spark(c,x,y,color,s=1){x=Math.round(x);y=Math.round(y);c.fillStyle=color;c.fillRect(x-s,y,2*s+1,1);c.fillRect(x,y-s,1,2*s+1);px(c,x,y,1,PALETTE.glint);}
function bubble(c,x,y,r){x=Math.round(x);y=Math.round(y);c.fillStyle=PALETTE.sea;c.fillRect(x-r,y-1,1,3);c.fillRect(x+r,y-1,1,3);c.fillRect(x-1,y-r,3,1);c.fillRect(x-1,y+r,3,1);px(c,x-r+1,y-r+1,1,PALETTE.glint);}
function ring(c,x,y,rx,ry,side,opacity,offset=0){
 c.save();c.globalAlpha*=clamp(opacity);
 for(let i=0;i<20;i++){const a=i*TAU/20+offset,sn=Math.sin(a);if(side==='back'?sn>0:sn<0)continue;
  const xx=x+Math.cos(a)*rx,yy=y+sn*ry;px(c,xx,yy,3,PALETTE.deep);px(c,xx,yy,2,i%5===0?PALETTE.glint:PALETTE.sea);
 }
 c.restore();
}
export function drawTikiRitual(c,a,size,side){
 const cast=a.tikiCast;if(a.tikiFxHidden||!cast||a.hp<=0||!Number.isFinite(cast.age)||a.flash>0)return false;
 const age=clamp(cast.age,0,1.72),u=clamp(age/.5),release=clamp((age-1.3)/.42);
 const onset=u*(1-release),power=cast.summon?1:.72,r=size/78;
 const x=a.x,y=a.y+2,rx=(29+14*u+16*release)*r,ry=(9+3*u+5*release)*r;
 c.save();const alpha=c.globalAlpha;
 if(side==='back'&&cast.summon)drawVerdantRitualCircle(c,x,y,{radius:rx+5*r,age,opacity:onset*.86});
 ring(c,x,y,rx,ry,side,.85*onset,age*.6);
 // Alternating, beautifully sparse orbiting ember/shell motes. Back half
 // behind the rig, front half at its sides and feet, never over the mask.
 for(let i=0;i<12;i++){
  const f=(age*.95+i/12)%1,ang=i*TAU/12+age*2.25;
  const sn=Math.sin(ang);if(side==='back'?sn>0:sn<0)continue;
  const edge=(38+6*Math.sin(i*2.71)+release*12)*r;
  const xx=x+Math.cos(ang)*edge,yy=y+sn*8*r-(f*(31+13*power))*r;
  c.globalAlpha=alpha*onset*power*(.42+.58*Math.sin(f*Math.PI));
  if(i%4===0)bubble(c,xx,yy,2);else if(i%3===0)spark(c,xx,yy,cast.summon?PALETTE.mint:PALETTE.coral,2);else px(c,xx,yy,2,i%2?PALETTE.sea:PALETTE.glint);
 }
 // A clear widening, diminishing release pulse follows the actual release.
 c.globalAlpha=alpha;if(release>0)ring(c,x,y,rx+8*r,ry+2*r,side,(1-release)*.76,0);
 c.restore();return true;
}
function riseDust(c,x,y,size,p,side){
 const r=size/47,spread=(12+13*p)*r,active=1-clamp((p-.66)/.34);
 c.save();const alpha=c.globalAlpha;ring(c,x,y,spread+6*r,5.5*r,side,.85*active,p*.4);
 // Low mound remains on the sand while the torso passes upward through it.
 if(side==='front'){
  c.globalAlpha=alpha*.7*active;c.fillStyle=PALETTE.sand;
  c.fillRect(Math.round(x-10*r),Math.round(y+1),Math.round(20*r),Math.max(1,Math.round(3*r)));
  c.fillStyle=PALETTE.sun;c.fillRect(Math.round(x-8*r),Math.round(y),Math.round(16*r),1);
 }
 for(let i=0;i<10;i++){
  const ang=i*TAU/10+.23,sn=Math.sin(ang);if(side==='back'?sn>0:sn<0)continue;
  const phase=clamp((p-(i%3)*.06)/.84),xx=x+Math.cos(ang)*(6+phase*spread)*r;
  const yy=y+sn*(3+phase*3)*r-4*Math.sin(phase*Math.PI)*r;
  c.globalAlpha=alpha*active*(1-phase*.5);grain(c,xx,yy,i%2?2:1,i%3?PALETTE.sun:PALETTE.sand);
 }
 // Spectral bubbles and sparks rise from the same fissure, not the actor's
 // face. The outer channels give the new body an unobstructed silhouette.
 for(let i=0;i<8;i++){
  const f=clamp((p-(i%4)*.07)/.8),ang=i*TAU/8+p*.7,sn=Math.sin(ang);
  if(side==='back'?sn>0:sn<0)continue;
  const xx=x+Math.cos(ang)*(14+8*f)*r,yy=y+sn*4*r-(f*24)*r;
  c.globalAlpha=alpha*(1-f)*clamp(p/.12)*.85;
  if(i%3===0)bubble(c,xx,yy,2);else{c.fillStyle=PALETTE.deep;c.fillRect(Math.round(xx),Math.round(yy+1),2,Math.max(2,Math.round(6*(1-f))));spark(c,xx,yy,i%2?PALETTE.mint:PALETTE.coral);}
 }
 c.restore();
}
export function drawTikiReefRise(c,a,time,size,drawActor){
 if(a.hp<=0||!Number.isFinite(a.tikiRiseAge))return false;
 const p=clamp(a.tikiRiseAge/riseSeconds),x=a.x,y=a.y,r=size/47;
 if(!a.tikiFxHidden)riseDust(c,x,y,size,p,'back');
 // Begin with no exposed body, then lift a solid sprite upwards through a
 // clipping line at the ground. No opacity tween or scale change.
 const u=clamp((p-.08)/.84),lift=(1-u*u*(3-2*u))*36*r;
 c.save();c.beginPath();c.rect(x-50*r,y-90*r,100*r,90*r+2);c.clip();
 if(p>.08)drawActor(c,{...a,y:y+lift,moving:false,animationAction:'idle',animationProgress:0},time,size);
 c.restore();
 if(!a.tikiFxHidden)riseDust(c,x,y,size,p,'front');return true;
}
