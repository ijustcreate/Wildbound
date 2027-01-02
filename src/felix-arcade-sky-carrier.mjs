// Original pixel-art boss. A surface carrier can pass under the rider;
// the repeating advance exposes its deck for forward arcade shots only.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const CYCLE=13.8,LOW=186,HIGH=91,INTRO=1.65,UP=4.5,OPEN=6.8,CLOSE=10.8,DOWN=13;
export function carrierPose(age){
 const t=Math.max(0,age),phase=t%CYCLE;
 const intro=t<INTRO?1-smooth(t/INTRO):0;
 let y=LOW+intro*46;
 if(t>=INTRO){if(phase>=UP&&phase<OPEN)y=LOW+(HIGH-LOW)*smooth((phase-UP)/(OPEN-UP));else if(phase>=OPEN&&phase<CLOSE)y=HIGH+Math.sin(t*1.4)*2;else if(phase>=CLOSE&&phase<DOWN)y=HIGH+(LOW-HIGH)*smooth((phase-CLOSE)/(DOWN-CLOSE));}
 return {x:192+Math.sin(t*.43)*22,y,vulnerable:phase>=OPEN&&phase<CLOSE,warning:phase>=UP-1&&phase<OPEN,cycle:phase};
}
export function stepSkyCarrier(e,dt,launch,sound){
 const pose=carrierPose(e.age);Object.assign(e,{x:pose.x,y:pose.y,phase:pose.vulnerable?2:pose.warning?1:0});
 e.shot-=dt;if(e.shot<=0&&!pose.vulnerable){const side=(e.launchIndex||0)%2?1:-1;e.launchIndex=(e.launchIndex||0)+1;launch(e,side);e.shot=1.85;sound('sky-carrier-launch');}else if(e.shot<=0)e.shot=.25;
 if(pose.warning&&!e.carrierWarning)sound('sky-carrier-warning');if(pose.vulnerable&&!e.carrierExposed)sound('sky-carrier-open');e.carrierWarning=pose.warning;e.carrierExposed=pose.vulnerable;
}
export function carrierShotHit(e,b){return e.carrierExposed===true&&b.vy<0&&Math.abs(e.x-b.x)<27&&Math.abs(e.y-b.y)<29;}
// A descending bomb can strike the deck even when the stern firing window is
// closed. Test actual hull/deck footprint plus modest splash; wakes are not hit.
export const CARRIER_BOMB_DAMAGE=3;
export function carrierBombHit(e,b){
 if(!e?.carrier||e.hp<=0||e.age<0)return false;
 const dx=Math.max(0,Math.abs(e.x-b.x)-27),dy=Math.max(0,Math.abs(e.y-b.y)-32);
 return Math.hypot(dx,dy)<9;
}
// Rows are world-anchored: origins and shore contours never slide to follow
// the ship. Reserve an open ocean stretch before the carrier enters; the last
// existing island has had time to scroll fully off screen by the encounter.
export function skyCarrierSeaRow(state){
 if(state.stage!==3)return undefined;
 if(Number.isSafeInteger(state.carrierSeaStartRow))return state.carrierSeaStartRow;
 const speed=30,flight=30*speed,margin=340;
 if(state.phase==='clear')return Math.floor((state.scroll-margin)/112);
 const age=state.phase==='boss'?Math.max(0,state.enemies?.find(e=>e.carrier)?.age||0):0;
 const departure=state.scroll-(state.phase==='boss'?flight+age*speed:state.stageTime*speed);
 return Math.floor((departure+flight-margin)/112);
}
export function startCarrierLaunch(e,carrier,side){e.carrierLaunch={x:carrier.x+side*12,y:carrier.y-18,side};e.x=e.carrierLaunch.x;e.y=e.carrierLaunch.y;e.age=0;e.shot=1.4;}
export function stepCarrierLaunch(e,dt){
 const a=e.carrierLaunch;if(!a)return false;const t=clamp(e.age/2.45,0,1),u=1-t;
 // Curve out from deck, pass its broad side, then bank inward into flight.
 const x0=a.x,x1=a.x+a.side*95,x2=192+a.side*48,x3=192+a.side*48,y0=a.y,y1=a.y-20,y2=14,y3=57;
 const x=u*u*u*x0+3*u*u*t*x1+3*u*t*t*x2+t*t*t*x3,y=u*u*u*y0+3*u*u*t*y1+3*u*t*t*y2+t*t*t*y3;
 e.bank=clamp((x-e.x)/Math.max(.008,dt)/90,-1,1);const vx=3*u*u*(x1-x0)+6*u*t*(x2-x1)+3*t*t*(x3-x2),vy=3*u*u*(y1-y0)+6*u*t*(y2-y1)+3*t*t*(y3-y2);e.launchAngle=Math.atan2(vy,vx)-Math.PI/2;e.x=clamp(x,94,289);e.y=y;
 if(t>=1){e.base=e.x;e.driftStart=e.age;delete e.carrierLaunch;delete e.launchAngle;}
 return true;
}
export function validCarrierState(e){if(e.carrier!==undefined&&typeof e.carrier!=='boolean')return false;if(e.carrierLaunch){const a=e.carrierLaunch;if(!Number.isFinite(a.x)||!Number.isFinite(a.y)||Math.abs(a.x)>500||Math.abs(a.y)>500||![-1,1].includes(a.side))return false;}return e.launchIndex===undefined||Number.isSafeInteger(e.launchIndex)&&e.launchIndex>=0&&e.launchIndex<1e6;}
export function drawSkyCarrier(c,e,time,theme,scale=1){
 const x=Math.round(e.x),y=Math.round(e.y),dragon=theme==='dragons',v=!!e.carrierExposed,warning=!!e.carrierWarning,pulse=Math.floor(time*7)%2===0;
 c.save();c.translate(x,y);c.scale(scale,scale);
 const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
 const poly=(points,col)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<points.length;i++)i?c.lineTo(...points[i]):c.moveTo(...points[i]);c.closePath();c.fill();};
 for(const side of [-1,1])for(let k=0;k<5;k++){let a=side*(23+k*5),b=19+k*8+(Math.floor(time*12)%6);r(a-3,b,6,2,k%2?'#93c6c1':'#6eaaa9');}
 poly([[-29,-23],[-19,-34],[0,-41],[19,-34],[29,-23],[31,24],[23,35],[-23,35],[-31,24]],'#192e39');
 poly([[-27,-23],[-17,-32],[0,-38],[17,-32],[27,-23],[28,22],[21,31],[-21,31],[-28,22]],dragon?'#694831':'#596a6c');
 poly([[-24,-21],[-15,-30],[0,-34],[15,-30],[24,-21],[25,21],[19,27],[-19,27],[-25,21]],dragon?'#ac8150':'#85908b');
 if(dragon){
  // Ornate longship outriggers, rune-painted launch platforms and carved prow.
  for(const a of [-1,1]){poly([[a*23,-19],[a*35,-13],[a*39,2],[a*34,13],[a*24,18]],'#352f34');poly([[a*24,-16],[a*33,-10],[a*35,0],[a*32,9],[a*24,15]],'#895438');poly([[a*25,-13],[a*31,-8],[a*33,1],[a*30,8],[a*25,11]],'#b17b46');r(a*32-2,-2,4,4,'#e1ba70');r(a*32-1,-1,2,2,'#ffe4a0');}
  for(let k=-20;k<=20;k+=5){r(k,-20,1,41,'#755337');r(k+1,-20,1,40,'#b78e59');}
  for(let k=-22;k<=22;k+=11){r(k,-21,3,42,'#604737');r(k+1,-20,1,40,'#d3a46b');}
  poly([[-7,-27],[-7,-35],[-10,-43],[-4,-40],[0,-48],[4,-40],[10,-43],[7,-35],[7,-27],[0,-24]],'#523e34');poly([[-5,-29],[-5,-36],[0,-45],[5,-36],[5,-29],[0,-26]],'#b5964e');r(-2,-42,4,10,'#ecd481');r(-4,-35,2,2,'#f8ebac');r(2,-35,2,2,'#f8ebac');r(-2,-31,4,2,'#76483b');
  for(const a of [-14,14]){r(a-6,-11,12,18,'#513b39');r(a-5,-10,10,16,'#997c50');r(a-4,-9,8,1,'#e2c484');r(a-2,-7,4,8,'#49333b');poly([[a,-8],[a-6,-3],[a-5,3],[a-2,0],[a,5],[a+2,0],[a+5,3],[a+6,-3]],'#734839');r(a-1,-8,2,8,'#cc9f64');}
  for(const a of [-21,21]){r(a-3,-20,6,8,'#3b3e3e');r(a-2,-21,4,6,'#d5b36a');r(a-2,-21,4,2,'#f2db9b');}
  r(-7,15,14,12,'#4a363a');r(-5,12,10,7,'#c4a45e');r(-1,10,2,6,'#e6c47b');poly([[0,9],[12,14],[0,17]],'#862d4c');r(0,11,6,1,'#c05752');r(-9,17,3,7,'#44343a');r(7,17,3,7,'#44343a');
 }else{
  r(-15,-25,23,48,'#4f6066');r(-14,-24,21,46,'#82908b');for(let k=-22;k<22;k+=8)r(-4,k,2,4,'#e8dcae');
  r(-11,-24,16,1,'#c7c3a0');r(-11,22,16,1,'#c7c3a0');r(-14,-20,1,40,'#d3c9a5');r(6,-20,1,40,'#d3c9a5');
  r(10,-10,10,25,'#394e57');r(11,-12,8,20,'#82969a');r(12,-10,6,3,'#c2d1c3');r(13,-7,4,6,'#344e59');r(16,-18,2,14,'#c8cab2');r(10,-17,13,2,'#6a7e7a');r(21,-17,1,3,'#ecd08f');
  for(const a of [-20,21]){r(a-4,11,8,9,'#384c52');r(a-3,10,6,6,'#9ba6a0');r(a-1,6,2,6,'#333f46');}
  for(const a of [-10,4]){r(a-1,9,2,9,'#3b4a56');r(a-4,11,8,2,'#455b63');r(a-2,16,4,2,'#d2c9a3');}
 }
 for(const a of [-1,1]){r(a*22-3,22,6,4,'#3e3d43');r(a*22-2,22,4,2,v?'#f5d46c':warning&&pulse?'#fff19b':'#d07e54');}
 // Exposure is physically marked by opening the deck's bright stern vents.
 r(-10,22,20,6,'#263339');r(-8,23,16,3,v?(pulse?'#fff2ad':'#d4ae58'):'#6f6251');for(let k=-6;k<=6;k+=4)r(k,23,1,3,'#493f39');
 if(e.flash>0){c.globalAlpha=.55;r(-21,-21,42,45,'#fff2d1');c.globalAlpha=1;}
 c.restore();
}
export function carrierHud(e){return e.carrierExposed?'FIRE AT STERN':e.carrierWarning?'CARRIER ADVANCING':'LAUNCHING FROM REAR';}
