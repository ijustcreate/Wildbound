import {huntPressure} from './felix-arcade-survivor-pressure.mjs';
export const HUNT_ELITE_WAVES=Object.freeze([3,5,6,7,9,11,12]);
export const HUNT_ELITES=Object.freeze({
 slime:{name:'KING OOZE',windup:.86,rest:3.5,kind:'slam',radius:34,damage:13,hp:160},
 ghost:{name:'WRAITH QUEEN',windup:.85,rest:3.9,kind:'ring',damage:10,hp:190},
 spider:{name:'SILK MATRIARCH',windup:.75,rest:3.4,kind:'fan',damage:11,hp:205},
 wolf:{name:'MOONFANG',windup:.65,rest:3.2,kind:'lunge',damage:15,hp:260},
 imp:{name:'EMBER LORD',windup:.8,rest:3.6,kind:'embers',damage:13,hp:300},
 tree_ent:{name:'THORN ANCIENT',windup:1.04,rest:4,kind:'roots',radius:38,damage:17,hp:525},
 golem:{name:'GRANITE COLOSSUS',windup:1.1,rest:4.1,kind:'stomp',radius:47,damage:19,hp:720}
});
export function huntEliteProfile(id){return HUNT_ELITES[id]||null;}
export function huntEliteHp(def,wave,mini){const pressure=huntPressure(wave);if(!mini)return Math.round(def.hp*(def.id==='beholder'?1.42:(1+(wave-1)*.06+Math.max(0,wave-7)*.035)*(['zombie','bat'].includes(def.id)?1:1.05)*pressure.hp));const elite=huntEliteProfile(def.id),base=elite?Math.max(elite.hp,Math.round(def.hp*(1+(wave-1)*.06)*5)):Math.round(def.hp*5*(1+(wave-1)*.06));return Math.round(base*(1+(pressure.hp-1)*.62));}
export function huntDeathDuration(id){return id==='ghost'?.94:['skeleton','skeleton_wizard','skeleton_archer'].includes(id)?.86:.42;}
const TAU=Math.PI*2,px=Math.round;
const rect=(c,color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(px(x),px(y),w,h);};
// Native screen-space particles: no independent timers, allocations or random
// state; save contains the same elapsed-time record as the original atlas death.
export function drawHuntDeath(c,d,x,y){
 if(!['skeleton','skeleton_wizard','skeleton_archer','ghost'].includes(d.id))return false;
 const life=huntDeathDuration(d.id),f=Math.max(0,Math.min(1,1-d.t/life));
 if(d.id==='ghost'){
   const sway=Math.sin(f*6.7)*3,y0=y-10-f*23,x0=x+sway;
   c.globalAlpha=(1-f)*.85;
   rect(c,'#375a7b',x0-2,y0-5,5,9);rect(c,'#7fa4c7',x0-4,y0-3,9,5);
   rect(c,'#b7d7dc',x0-3,y0-4,7,5);rect(c,'#e4f4ef',x0-2,y0-5,4,3);
   rect(c,'#87b6ce',x0-2,y0+1,4,3);rect(c,'#6490af',x0+1,y0+4,2,3);
   rect(c,'#314b65',x0-2,y0-2,1,2);rect(c,'#314b65',x0+1,y0-2,1,2);
   for(let k=0;k<4;k++){c.globalAlpha=(1-f)*(.34-k*.06);rect(c,'#8ebacb',x0+Math.sin(f*5+k)*4,y0+8+k*3,2,2);}
 }else{
   // Skull, rib splinters, femurs, tiny knuckle pieces. Ballistic lift then
   // grounded scatter, each offset anchored to the actual death direction.
   const a0=d.dir*Math.PI/4,fall=Math.min(1,f*1.55);c.globalAlpha=Math.min(1,(1-f)*2.8);
   for(let i=0;i<8;i++){
     const a=a0+i*TAU/8,reach=3+fall*(10+i%3*3),lift=Math.sin(fall*Math.PI)*(8+i%3*3);
     const bx=x+Math.cos(a)*reach,by=y+Math.sin(a)*reach*.46-lift;
     if(i===0){rect(c,'#614f48',bx-2,by-4,5,5);rect(c,'#e5d7b3',bx-2,by-5,5,4);rect(c,'#fff0cb',bx-1,by-5,3,1);rect(c,'#3d3439',bx-1,by-3,1,1);rect(c,'#3d3439',bx+1,by-3,1,1);rect(c,'#c5b78d',bx-1,by,3,1);}
     else if(i%2){rect(c,'#8a7860',bx-2,by,5,2);rect(c,'#e6d7b5',bx-2,by-1,5,1);rect(c,'#f8eccb',bx-2,by-2,1,2);rect(c,'#ccb994',bx+2,by-1,1,2);}
     else{rect(c,'#756451',bx,by-2,2,4);rect(c,'#ddd0ae',bx-1,by-3,2,4);rect(c,'#f2e8c7',bx-1,by-3,2,1);}
   }
 }
 c.globalAlpha=1;return true;
}

// Original 8-way bow silhouette drawn against the authentic skeleton pivot.
export function drawHuntBow(c,x,y,dir,warning=0,attack=0){
 const a=dir*Math.PI/4,dx=-Math.sin(a),dy=Math.cos(a),nx=-dy,ny=dx;
 const bx=x+dx*6,by=y-9+dy*4;
 for(let i=-4;i<=4;i++){const k=1.5-Math.abs(i)*.37;rect(c,'#624333',bx+nx*i+dx*k,by+ny*i+dy*k,2,1);}
 rect(c,'#d4a872',bx+dx,by+dy,2,2);
 for(let i=-3;i<=3;i++)rect(c,'#c8b9a1',bx+nx*i-dx*(warning>0?3:1),by+ny*i-dy*(warning>0?3:1),1,1);
 if(warning>0||attack>0)drawHuntArrow(c,bx+dx*2,by+dy*2,dx,dy);
}
export function drawHuntArrow(c,x,y,vx,vy){const n=Math.hypot(vx,vy)||1,dx=vx/n,dy=vy/n;for(let i=0;i<8;i++)rect(c,i<2?'#ede2bc':'#a88e60',x-dx*i,y-dy*i,1,1);rect(c,'#f4e5af',x+dx,y+dy,2,2);rect(c,'#9d8268',x-dx*7-dy,y-dy*7+dx,1,1);}
export function drawHuntRootFoot(c,x,y,dir,frame,scale=1){const a=dir*Math.PI/4,dx=-Math.sin(a),dy=Math.cos(a),reach=(4+(frame===1?2:frame===3?-1:0))*scale,xx=x+dx*reach,yy=y+dy*reach;rect(c,'#272e22',xx-3,yy-1,7,3);rect(c,'#655139',xx-2,yy-2,5,3);rect(c,'#9b8052',xx-1,yy-2,3,1);rect(c,'#47734a',xx-2,yy-3,2,1);}
