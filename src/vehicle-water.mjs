import {onCourt} from './maple-court.mjs';
import {drawGameplayFx} from './gameplay-fx.mjs';
import {waterAt} from './environment.mjs';
import {wildLandsBridgeDeck} from './wild-lands-geography.mjs';
import {railBridgeDeckAt} from './railway-bridge-support.mjs';

export function groundVehicleDeckHeight(g,x,y){
 const railway=g?.trainTest;
 if(!railway||railway.design.activeRoom||onCourt(railway))return 0;
 return Math.max(wildLandsBridgeDeck(railway.design,x,y),railBridgeDeckAt(railway,x,y)??0);
}

// A vehicle sits on top of the deck. Swimmers still see the channel beneath it.
export function groundVehicleSurface(g,x,y){
 const surface=waterAt(g,x,y);
 return (surface==='water'||surface==='shallow')&&groundVehicleDeckHeight(g,x,y)>0?'bridge':surface;
}

export function vehicleWaterBounds(v,heading=v.heading||0){const c=Math.abs(Math.cos(heading)),s=Math.abs(Math.sin(heading)),w=v.w||96,h=v.h||144;return {x:c*w*.5+s*h*.5+8,top:(s*w+c*h)*.36+36,bottom:(s*w+c*h)*.36+14};}
export function vehicleWaterTarget(g,v){
 if(groundVehicleDeckHeight(g,v.x,v.y))return null;
 const pools=g.house?.pools||[],pool=pools.find(p=>v.x>=p.x&&v.x<p.x+p.w&&v.y>=p.y&&v.y<p.y+p.h);
 if(pool){for(const heading of [v.heading||0,Math.PI/2,Math.PI*1.5,0,Math.PI]){const b=vehicleWaterBounds(v,heading);if(pool.w<2*b.x+2||pool.h<b.top+b.bottom+2)continue;return {x:Math.max(pool.x+b.x+1,Math.min(v.x,pool.x+pool.w-b.x-1)),y:Math.max(pool.y+b.top+1,Math.min(v.y,pool.y+pool.h-b.bottom-1)),heading};}return null;}
 // The creek is too narrow for the padded, axis-aligned ocean search
 // at most headings. Let the car settle at its actual deep-water contact.
 if(onCourt(g.trainTest))return groundVehicleSurface(g,v.x,v.y)==='water'?{x:v.x,y:v.y,heading:v.heading||0}:null;
 const b=vehicleWaterBounds(v),fits=(x,y)=>{for(let dy=-b.top;dy<=b.bottom;dy+=Math.min(16,b.top+b.bottom))for(let dx=-b.x;dx<=b.x;dx+=Math.min(16,b.x*2))if(groundVehicleSurface(g,x+dx,y+dy)!=='water')return false;return [[-b.x,b.bottom],[b.x,b.bottom],[b.x,-b.top]].every(([dx,dy])=>groundVehicleSurface(g,x+dx,y+dy)==='water');};
 if(fits(v.x,v.y))return {x:v.x,y:v.y,heading:v.heading||0};const offsets=[];for(let y=-192;y<=192;y+=16)for(let x=-192;x<=192;x+=16)offsets.push({x,y,d:x*x+y*y});offsets.sort((a,b)=>a.d-b.d);for(const {x,y}of offsets){const steps=Math.max(1,Math.ceil(Math.hypot(x,y)/8));let connected=true;for(let i=1;i<=steps;i++)if(groundVehicleSurface(g,v.x+x*i/steps,v.y+y*i/steps)!=='water'){connected=false;break;}if(connected&&fits(v.x+x,v.y+y))return {x:v.x+x,y:v.y+y,heading:v.heading||0};}return null;
}
export function startVehicleSplash(v){v.effects??={tracks:[],splashes:[],hitCooldown:0};v.effects.waterParticles??=[];v.effects.waterImpact={x:v.x,y:v.y,age:0,life:1.35,radius:(v.w||96)*.65};for(let i=0;i<56;i++){const a=i*2.39996323,t=(i%7)/7;v.effects.waterParticles.push({kind:'drop',x:v.x+Math.cos(a)*12,y:v.y+Math.sin(a)*8,z:3,vx:Math.cos(a)*(35+t*75),vy:Math.sin(a)*(20+t*45),vz:55+t*100,life:1.2+t*.4,total:1.6,size:2+i%3});}}
export function tickVehicleWaterParticles(v,dt){const e=v.effects;if(!e)return;e.waterParticles??=[];if(e.waterImpact)e.waterImpact.age+=dt;if(v.submerging&&(!v.waterEntry||v.waterEntry.progress>=1)){v.waterEffectTime=(v.waterEffectTime||0)+dt;e.bubbleTimer=(e.bubbleTimer||0)-dt;if((v.sink<1||v.waterEffectTime<4.5)&&e.bubbleTimer<=0){e.bubbleTimer=.11;for(let i=0;i<3;i++){const seed=(v.waterEffectTime*37+i*7.3),r=(v.w||96)*.3;e.waterParticles.push({kind:'bubble',x:v.x+Math.sin(seed)*r,y:v.y+Math.cos(seed*1.7)*r*.5,z:0,vx:Math.sin(seed)*3,vy:-3,vz:8+i*3,life:.75+i*.14,total:1.1,size:2+i});}}}
 for(const p of e.waterParticles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.kind==='drop')p.vz-=220*dt;}e.waterParticles=e.waterParticles.filter(p=>p.life>0&&p.z>=-2).slice(-120);}
export function drawVehicleWater(c,v,visible){const e=v.effects;if(!e)return;c.save();const impact=e.waterImpact;if(impact&&impact.age<impact.life&&(!visible||visible(impact,impact.radius*2+192))){for(const side of [-1,0,1])drawGameplayFx(c,'car-water',impact.x+side*impact.radius*.6,impact.y,impact.age,side+2);const t=impact.age/impact.life;c.globalAlpha=(1-t)*.85;for(let k=0;k<3;k++){c.strokeStyle=k?'#8ed5df':'#e1fbef';c.lineWidth=k?2:4;c.beginPath();c.ellipse(impact.x,impact.y,impact.radius*(.3+t*1.6)+k*5,(impact.radius*(.3+t*1.6)+k*5)*.42,0,0,Math.PI*2);c.stroke();}for(let i=0;i<16;i++){const a=i*Math.PI/8,r=impact.radius*(.45+t*.5),height=Math.sin(Math.min(1,t*2)*Math.PI)*(18+i%3*8);c.fillStyle=i%2?'#b5ebed':'#f0fff1';c.fillRect(Math.round(impact.x+Math.cos(a)*r),Math.round(impact.y+Math.sin(a)*r*.42-height),4,Math.max(2,height*.45));}}
 for(const p of e.waterParticles||[]){c.globalAlpha=Math.min(1,p.life/.25);const x=Math.round(p.x),y=Math.round(p.y-p.z);if(visible&&!visible({x,y},p.size*2+2))continue;if(p.kind==='bubble'){c.strokeStyle='#bcebf0';c.lineWidth=1;c.strokeRect(x-p.size,y-p.size,p.size*2,p.size*2);c.fillStyle='#effffa';c.fillRect(x-p.size,y-p.size,2,1);}else{c.fillStyle=p.life>.5?'#d8fff4':'#8dd5df';c.fillRect(x,y,p.size,Math.max(2,p.size*1.5));}}c.restore();}
