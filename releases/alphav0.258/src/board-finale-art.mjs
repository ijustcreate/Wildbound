import {BOARD_WELL_CLIP} from './board-magic.mjs';

const CX=1.4,CY=-2.2;
const clamp=v=>Math.max(0,Math.min(1,v));
export function boardFinaleHoldLabel(game,touch=false){
 const owner=game.players?.find(p=>p.id===game.finale?.owner);
 const family=game.finaleControlFamily??owner?.controllerFamily;
 const device=game.finaleDevice??owner?.device;
 if(touch&&(!device||device==='keyboard'||device==='touch'))return 'HOLD INTERACT';
 if(family==='switch')return 'HOLD X';
 if(family==='playstation')return 'HOLD TRIANGLE';
 return 'HOLD Y / E';
}
export const BOARD_FINALE_EVENT=Object.freeze({name:'Shout “WILDBOUND!”',tip:'Hold E / Xbox Y / Switch X / Touch Interact.'});

export function finalePawnPose(ritual,reduced=false){
 const time=reduced?0:ritual.age||0,arrival=clamp((ritual.age||0)*3);
 const fade=ritual.released?1-clamp((ritual.after||0)/1.65):1;
 return {x:CX+(reduced?0:Math.sin(time*1.15)*1.3)*arrival*fade,
  y:CY+5.6+(reduced?0:Math.cos(time*1.35)*.48)*arrival*fade,
  hop:reduced?.4:.45+Math.sin(time*2.2)*.38,time,fade};
}
function clipWell(c){
 c.beginPath();BOARD_WELL_CLIP.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
}
export function drawFinalePool(c,ritual,reduced=false){
 const t=reduced?0:ritual.age||0,release=ritual.released?clamp((ritual.after||0)/1.65):0,fade=1-release;
 c.save();clipWell(c);
 // Light is inside the water, not on top of the stone rim or the prompt.
 const glow=c.createRadialGradient(CX,CY,.7,CX,CY,23);
 glow.addColorStop(0,'#c9fff294');glow.addColorStop(.22,'#68f0d87d');glow.addColorStop(.53,'#48d9c04c');glow.addColorStop(1,'#35c6ab00');
 c.globalAlpha=(.78+.16*Math.sin(t*1.9))*fade;c.fillStyle=glow;c.fillRect(-30,-28,60,56);
 c.globalAlpha=1;
 // 32 small drifting flecks instead of the old 112-particle orbit; clipped
 // rim glints use deterministic phase offsets and no allocation per particle.
 for(let i=0;i<32;i++){
  const a=i*2.39996323+t*.34,r=3+16*Math.sqrt(i/32);
  const x=CX+Math.cos(a)*r,y=CY+Math.sin(a)*r*.68;
  c.fillStyle=i%4===0?'#fff1b6':'#b3ffed';c.globalAlpha=fade*(.17+.30*(.5+.5*Math.sin(i*2.8+t*2.2)));
  const size=i%6===0?.32:.18;c.fillRect(x-size/2,y-size/2,size,size);
 }
 for(let edge=0;edge<8;edge++){
  const [ax,ay]=BOARD_WELL_CLIP[edge],[bx,by]=BOARD_WELL_CLIP[(edge+1)%8];
  for(let j=0;j<4;j++){
   const i=edge*4+j,along=(j+.5)/4,phase=.5+.5*Math.sin(i*2.17+t*(2.4+i%3*.27));
   const x=ax+(bx-ax)*along,y=ay+(by-ay)*along;
   const px=x+(CX-x)*(.04+.06*phase),py=y+(CY-y)*(.04+.06*phase);
   const size=.22+phase*.38;c.globalAlpha=fade*(.25+.63*phase);c.fillStyle=i%5===0?'#ffe5a1':'#e4fff7';
   c.fillRect(px-size/2,py-size/2,size,size);
   if(phase>.63){c.globalAlpha*=.75;c.fillRect(px-.12,py-size*1.3,.24,size*2.6);c.fillRect(px-size*1.3,py-.12,size*2.6,.24);}
  }
 }
 c.restore();
}
export function drawFinaleWaterContact(c,x,y,size,water,paintReflection){
 const fade=water.fade,clock=water.time;
 c.save();clipWell(c);c.globalAlpha=.28*fade;c.fillStyle='#123d3b';c.beginPath();c.ellipse(x,y+.6,size*.30,1.15,0,0,Math.PI*2);c.fill();
 if(paintReflection){c.save();c.globalAlpha=.18*fade;c.translate(x,y+.4);c.scale(1,-.30);paintReflection(c);c.restore();}
 // Low broken ripple rings, not a solid mint disc under a floating pawn.
 c.strokeStyle='#b9fff0';c.lineWidth=.15;
 for(let i=0;i<2;i++){
  const wave=.5+.5*Math.sin(clock*1.9-i*1.2),rx=size*(.32+i*.11)+wave*.65,ry=1.05+i*.48+wave*.22;
  c.globalAlpha=fade*(.22+.28*(1-wave));
  c.beginPath();c.ellipse(x,y+.7,rx,ry,0,.11+clock*.08,Math.PI*.91+clock*.08);c.stroke();
  c.beginPath();c.ellipse(x,y+.7,rx,ry,0,Math.PI*1.13+clock*.08,Math.PI*1.86+clock*.08);c.stroke();
 }
 c.restore();
}
export function drawFinalePrompt(c,game,ritual){
 c.save();c.textAlign='center';c.fillStyle='#032a24';
 if(ritual&&!ritual.released){
  const touch=globalThis.document?.body?.classList.contains('touch-input-enabled')??false;
  const label=boardFinaleHoldLabel(game,touch)+' TO SHOUT';
  c.fillRect(-23,8,46,10.1);c.fillStyle='#ffe6a6';
  c.font='bold 3.25px system-ui';c.fillText(label,0,11.9,43);
  c.font='bold 4.4px system-ui';c.fillText('“WILDBOUND!”',0,16.2,43);
  c.fillStyle='#64dec0';c.fillRect(-20,17.2,40*clamp(ritual.hold||0),.55);
 }else{c.fillRect(-20,9,40,7);c.fillStyle='#ffe6a6';c.font='bold 5px system-ui';c.fillText('WILDBOUND!',0,14.5,38);}
 c.restore();
}
