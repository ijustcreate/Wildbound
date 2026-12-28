import {cabinPoint} from './wayfarer-cutaway.mjs';
import {boatPoint} from './whale-fluid.mjs';
import {drawFlooFlame} from './floo-art.mjs';
import {drawFlooRune,knowsFloo} from './floo-knowledge.mjs';
// Native 960x600 room art with live water, lighting and mist.
// Generated studies are deliberately excluded from runtime rendering.
import {whaleWaterClip,r,line,oval,boatBob,poly,contour} from './whale-scene-art.mjs';
// Kept as a compatibility entry point; no generated raster is loaded at runtime.
export const loadWhaleArt=()=>Promise.resolve(true);
export {nativeBelly as generatedBelly,nativeBoat as generatedBoat,nativeCabin as generatedCabin,nativeBoatFront as boatForeground} from './whale-native-area.mjs';
const random=n=>{let x=Math.imul(n+19,1597334677);x^=x>>>16;return (x>>>0)/4294967295;};
let fog;
function fogSprite(){
 if(fog)return fog;fog=document.createElement('canvas');fog.width=192;fog.height=48;const c=fog.getContext('2d');
 for(let i=0;i<12;i++){
  const x=14+i*14,y=20+Math.sin(i*1.8)*8;c.save();c.translate(x,y);c.scale(2.3,.65);
  const g=c.createRadialGradient(0,0,0,0,0,20);g.addColorStop(0,'#75b6a547');g.addColorStop(.45,'#548d811c');g.addColorStop(1,'#508c7e00');
  c.fillStyle=g;c.fillRect(-20,-20,40,40);c.restore();
 }return fog;
}
function bloom(c,x,y,radius,color,strength=1){
 c.save();c.globalAlpha*=strength;const g=c.createRadialGradient(x,y,0,x,y,radius);
 g.addColorStop(0,color);g.addColorStop(.25,color.slice(0,7)+'18');g.addColorStop(1,color.slice(0,7)+'00');c.fillStyle=g;c.fillRect(x-radius,y-radius,radius*2,radius*2);c.restore();
}
export function bellyWaterEffects(c,time,tide){
 c.save();whaleWaterClip(c,tide.strength);
 const strength=tide.strength;
 // Low mist is advected by the same tidal phase as the swimmer current.
 for(let i=0;i<9;i++){
  const x=-260+(time*(7+strength*18)+i*149)%1300,y=235+random(i)*280+Math.sin(time*.23+i)*11;
  c.globalAlpha=.28+random(i+14)*.28;c.drawImage(fogSprite(),Math.round(x),Math.round(y),340,70);
 }
 c.globalAlpha=1;
 for(let i=0;i<52;i++){
  const x=55+(random(i)*900+time*(12+strength*108))%870,y=210+random(i+100)*315+Math.sin(time*.6+i)*5;
  if(x>255&&x<793&&y>205&&y<410)continue;
  c.globalAlpha=.13+strength*.34;
  const color=i%4?'#69a99b':'#c0e2c5',points=contour([[x,y],[x+12,y-2-strength*3],[x+28+strength*18,y+2]],false);
  for(let k=1;k<points.length;k++)line(c,color,...points[k-1],...points[k],i%7===0?2:1);
 }
 c.globalAlpha=1;
 if(strength>.02){
  // Broad flowing sheets and broken foam share the simulation's surge phase.
  for(let i=0;i<8;i++){
   const x=-200+(time*(45+strength*105)+i*151)%1250;
   const y=260+(i%4)*65+Math.sin(time*.8+i)*12;
   c.globalAlpha=strength*.28;
   poly(c,'#548b82',contour([[x,y],[x+53,y-10],[x+117,y-8],[x+171,y+5],[x+103,y+1],[x+49,y+3]]));
   c.globalAlpha=strength*.65;
   for(let j=0;j<3;j++){
    const xx=x+25+j*39,yy=y-6+Math.sin(j*1.4)*4;
    line(c,j%2?'#91c7b4':'#c7dfc5',xx,yy,xx+18+j*3,yy-2,1);
    line(c,'#77b4a7',xx+3,yy+6,xx+12,yy+5,1);
   }
  }
  // Draw the current down the rear throat so its lethal direction is visible.
  for(let i=0;i<18;i++){
   const t=(time*1.1+i*.137)%1,x=842+t*75,y=255+i%7*21+t*t*54;
   c.globalAlpha=strength*(1-t)*.8;line(c,'#b4daca',x,y,x+6,y+6+t*9,1);
  }
 }
 c.globalAlpha=1;
 for(const [x,y] of [[198,275],[478,330],[610,365],[671,392]]){
  for(let j=0;j<15;j++){
   const v=j*6,spread=3+j*.7,pulse=.6+Math.sin(time*2+j*.8)*.3;
   c.globalAlpha=(1-j/15)*.38*pulse;
   line(c,j%4?'#bd883d':'#f3ce73',x-spread+Math.sin(time+j)*6,y+v,x+spread+Math.sin(time*.9+j)*5,y+v,1+(j%3===0));
  }
 }
 c.restore();
}
export function bellyLightParticles(c,time,{inside=false,fire=false}={}){
 c.save();
 const lamps=inside?[[532,196],[385,193],[500,193]]:[[194,202],[478,220],[514,278],[607,286],[665,349]];
 for(const [x,y]of lamps){const pulse=.84+Math.sin(time*4.3+x)*.06+Math.sin(time*7+y)*.04;const q=inside?cabinPoint(x,y):{x,y},pos=boatPoint(q.x,q.y,time);bloom(c,pos.x,pos.y,inside?48:62,'#ffc56b52',pulse);}
 if(inside&&fire){const q=cabinPoint(440,245),pos=boatPoint(q.x,q.y,time);bloom(c,pos.x,pos.y,70,'#ff96364a');}
 for(let i=0;i<40;i++){
  const x=90+(random(i+211)*800+time*(2+i%3))%790,y=155+(random(i+300)*365-time*(2+i%4)+730)%365;
  if(x>260&&x<790&&y>185&&y<410)continue;
  const a=.24+Math.pow(Math.sin(time*.7+i),2)*.45;
  bloom(c,x,y,9,i%5?'#69c4b446':'#ffca6a53',a);
  c.globalAlpha=a;r(c,x,y,i%8===0?2:1,1,i%5?'#8ce6d2':'#f6d497');
 }
 c.globalAlpha=1;
 // A separate foreground mist layer gives depth without hiding the ladder.
 if(!inside){c.globalAlpha=.24;for(let i=0;i<3;i++)c.drawImage(fogSprite(),-200+(time*11+i*390)%1350,457+Math.sin(time*.3+i)*12,480,80);}
 c.restore();
}
