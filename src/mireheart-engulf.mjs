import {WILD_SLIME_HOLLOW,wildSlimeScene} from './wild-slime-hollow-site.mjs';
const caught=new WeakMap();
const maxTime=3.5,needed=5;
export const mireheartCaptive=p=>caught.get(p)||null;
export function mireheartCaptives(g,boss){return (g.players||[]).filter(p=>caught.get(p)?.bossId===boss.id&&p.hp>0);}
const valid=(g,p)=>wildSlimeScene(g,WILD_SLIME_HOLLOW)&&p.hp>0&&!p.room&&!p.trainRide&&!p.pirateRide&&!p.vehicleId&&!p.broomMount&&!p.swimming&&!p.unavailable&&!p.disconnected&&!p.lobbyDisconnected&&!p.spectator&&!p.wildLandsRoom;
export function captureMireheartPlayer(g,boss,p){
 if(!valid(g,p)||caught.has(p)||p.invuln>0||boss.group!==WILD_SLIME_HOLLOW.id)return false;
 const angle=Math.atan2(p.y-boss.y,p.x-boss.x);
 caught.set(p,{bossId:boss.id,age:0,meter:0,axis:null,angle:Number.isFinite(angle)?angle:0});
 Object.assign(p,{x:boss.x,y:boss.y,jumpHeight:0,jumpVelocity:0,groundHeight:0,charge:0,attack:0,dashTime:0,dashRecovery:0,moving:false,walking:false,bowAiming:false});
 g.message?.('Caught in Mireheart! Attack or wiggle to escape.');
 return true;
}
function pop(g,p,boss,state,force=false){
 caught.delete(p);p.invuln=Math.max(p.invuln||0,1.25);
 if(!boss||!valid(g,p)||force)return;
 const radius=(boss.hitRadius||40)+16;
 for(const offset of [0,Math.PI/4,-Math.PI/4,Math.PI/2,-Math.PI/2,Math.PI]){
  const a=state.angle+offset,x=boss.x+Math.cos(a)*radius,y=boss.y+Math.sin(a)*radius;
  if(Math.hypot(x-WILD_SLIME_HOLLOW.x,y-WILD_SLIME_HOLLOW.y)>WILD_SLIME_HOLLOW.radius+18||g.blocked?.(x,y,10,false,false,false,0,0,false,p))continue;
  Object.assign(p,{x,y,faceX:Math.cos(a),faceY:Math.sin(a),jumpHeight:8,jumpVelocity:45,groundHeight:0});break;
 }
 g.message?.('You popped free of the goo!');
}
export function tickMireheartCaptive(g,p,dt,input,old={}){
 const state=caught.get(p);if(!state)return false;
 const boss=(g.enemies||[]).find(e=>e.id===state.bossId&&e.wildSlimeRole==='boss');
 if(!valid(g,p)||!boss||boss.hp<=0||Math.hypot(p.x-boss.x,p.y-boss.y)>92){pop(g,p,boss,state,!boss||!valid(g,p));return false;}
 state.age+=dt;
 if(input.attack&&!old.attack)state.meter++;
 const dx=Number(input.x)||0,dy=Number(input.y)||0;
 if(Math.hypot(dx,dy)>.5){
  const axis=Math.abs(dx)>=Math.abs(dy)?(dx>0?'R':'L'):(dy>0?'D':'U');
  if(state.axis&&axis!==state.axis){if((axis==='L'&&state.axis==='R')||(axis==='R'&&state.axis==='L')||(axis==='U'&&state.axis==='D')||(axis==='D'&&state.axis==='U'))state.meter++;}
  state.axis=axis;
 }
 if(state.age>=maxTime||state.meter>=needed){pop(g,p,boss,state);return true;}
 Object.assign(p,{x:boss.x,y:boss.y,jumpHeight:0,jumpVelocity:0,groundHeight:0,charge:0,attack:0,moving:false,walking:false});
 return true;
}
export function drawMireheartCaptiveMeter(c,boss,players){
 if(!players.length)return;const state=caught.get(players[0]);if(!state)return;
 const x=Math.round(boss.x),y=Math.round(boss.y-74);
 c.save();c.fillStyle='#263b26';c.fillRect(x-23,y,46,5);c.fillStyle='#cce79a';c.fillRect(x-22,y+1,Math.round(state.meter/needed*44),3);
 c.font='bold 8px sans-serif';c.textAlign='center';c.strokeStyle='#2e3a23';c.lineWidth=2;c.strokeText('ATTACK / WIGGLE',x,y-3);c.fillStyle='#fff1bd';c.fillText('ATTACK / WIGGLE',x,y-3);c.restore();
}
