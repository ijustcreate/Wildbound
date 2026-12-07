import {drawStoragePortalSpell} from './portal-art.mjs';
import {eventDuration} from './board-sequence.mjs';
const masks=new Map();
// Inner edge of the stone well in the 1516 x 1038 board artwork.
// Keep a small inset so glow rectangles cannot paint over its rim.
export const BOARD_WELL_CLIP=[[707,404],[820,404],[894,461],[894,542],[823,610],[706,610],[637,542],[637,462]]
  .map(([x,y])=>[x/1516*280-140,y/1038*192-96]);
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export function magicParticle(index,count,time,age,goal,settings){
  const u=index/count,angle=u*Math.PI*8-time*settings.swirlSpeed,r=2+19*Math.sqrt(u);
  const x=Math.cos(angle)*r,y=Math.sin(angle)*r*.72;
  const progress=goal?smooth((age-u*.3)/settings.gatherTime):0;
  // A bowed path keeps the assembly fluid instead of a straight crossfade.
  const curl=Math.sin(progress*Math.PI)*(1-u)*7;
  return {x:x*(1-progress)+(goal?.x||0)*progress+Math.cos(angle+progress*5)*curl,
    y:y*(1-progress)+(goal?.y||0)*progress+Math.sin(angle+progress*5)*curl,
    alpha:goal?.alpha??(.35+.5*(.5+.5*Math.sin(index*3.7+time*2))),progress};
}
function textMask(title,warning,size,color){
  const key=title+'|'+warning+'|'+size+'|'+color;if(masks.has(key))return masks.get(key);
  if(typeof document==='undefined')return {points:[],lines:[]};
  const canvas=document.createElement('canvas');canvas.width=300;canvas.height=210;const c=canvas.getContext('2d');c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  const wrap=(text,font,width)=>{c.font=font;const out=[];for(const word of String(text).split(/\s+/)){const line=out.at(-1);if(line&&c.measureText(line+' '+word).width<=width)out[out.length-1]+=' '+word;else out.push(word);}return out;};
  const titleFont=`700 ${24*size}px system-ui`,bodyFont=`600 ${16*size}px system-ui`;
  const titles=wrap(title.toUpperCase(),titleFont,258),warnings=wrap(warning,bodyFont,244);
  const lines=[...titles.map(text=>({text,font:titleFont,height:29*size})),...warnings.map(text=>({text,font:bodyFont,height:21*size}))];
  const height=lines.reduce((n,l)=>n+l.height,0)+(warning?9:0),fit=Math.min(1,174/height);
  c.translate(150,105);c.scale(fit,fit);let y=-height/2;
  for(let i=0;i<lines.length;i++){const l=lines[i];if(i===titles.length&&warning)y+=9;c.font=l.font;c.fillText(l.text,0,y+l.height/2);y+=l.height;}
  const pixels=c.getImageData(0,0,300,210).data,points=[];
  for(let y=0;y<210;y+=3)for(let x=0;x<300;x+=3)if(pixels[(y*300+x)*4+3]>90)points.push({x:(x-150)/6.5,y:(y-105)/6.5});
  const result={points,canvas};if(masks.size>=12)masks.delete(masks.keys().next().value);masks.set(key,result);return result;
}
// Compress both transitions for short reveals and reserve the middle for reading.
export function boardLetterPhase(age,duration,gatherTime){
  const gather=Math.min(gatherTime+.3,duration*.25),release=Math.min(1.15,duration*.22);
  return Math.min(smooth(age/gather),smooth((duration-age)/release));
}
const dissolveTiles=new Map();
function dissolveTile(level){
  if(dissolveTiles.has(level))return dissolveTiles.get(level);
  const tile=document.createElement('canvas');tile.width=tile.height=48;
  const pen=tile.getContext('2d'),ink=pen.createImageData(48,48);
  for(let y=0;y<48;y++)for(let x=0;x<48;x++){
    const grain=Math.sin(x*127.1+y*311.7)*43758.5453;
    const wave=Math.sin(x*Math.PI/12+2*Math.sin(y*Math.PI/24));
    const threshold=.5+.23*wave+.52*(grain-Math.floor(grain)-.5);
    ink.data[(y*48+x)*4+3]=255*smooth((level/32-threshold)*6+.5);
  }
  pen.putImageData(ink,0,0);
  const url='url('+tile.toDataURL()+')';dissolveTiles.set(level,url);return url;
}
export function styleBoardLetters(node,phase,time,reduced){
  const amount=reduced?1:phase;
  node.style.opacity=String(smooth(amount*4));
  node.style.maskImage=amount>0&&amount<1?dissolveTile(Math.round(amount*32)):'none';
  const lift=reduced?0:Math.sin(time*2)*2*amount;
  node.style.transform=`translateY(${(1-amount)*10+lift}px) scale(${.4+.6*amount})`;
}
// Each spark travels from the luminous rim to a point on an actual stone face.
function drawWallSparks(c,time,settings){
  c.save();c.globalCompositeOperation='lighter';
  for(let i=0;i<8;i++){
    const clock=time*(.83+i*.023)+i*.618,cycle=Math.floor(clock),beat=clock-cycle;
    const [ax,ay]=BOARD_WELL_CLIP[i],[bx,by]=BOARD_WELL_CLIP[(i+1)%8];
    const along=.16+.68*(.5+.5*Math.sin(2.4*i+cycle*4.1));
    const x=ax+(bx-ax)*along,y=ay+(by-ay)*along;
    const dx=x-1.4,dy=y+2.2;
    if(beat<.68){
      const t=beat/.68,travel=.64+.36*t*t;
      const bend=Math.sin(t*Math.PI)*.09;
      const px=1.4+dx*travel-dy*bend,py=-2.2+dy*travel+dx*bend;
      c.globalAlpha=Math.sin(t*Math.PI*.5)*.85;c.strokeStyle=settings.energy;c.lineWidth=.22;
      c.beginPath();c.moveTo(px-dx*.06,py-dy*.06);c.lineTo(px,py);c.stroke();
      c.fillStyle=settings.letters;c.fillRect(px-.12,py-.12,.24,.24);
    }else{
      const t=(beat-.68)/.32,spread=.26*t,fade=1-t;
      c.strokeStyle=settings.energy;c.globalAlpha=fade*.8;c.lineWidth=.32;
      c.beginPath();c.moveTo(x-(bx-ax)*spread,y-(by-ay)*spread);
      c.lineTo(x+(bx-ax)*spread,y+(by-ay)*spread);c.stroke();
      c.fillStyle=settings.letters;c.globalAlpha=fade;
      for(let j=-1;j<=1;j++){
        const px=x+(bx-ax)*j*.14*t-dx*.09*t;
        const py=y+(by-ay)*j*.14*t-dy*.09*t;
        c.fillRect(px-.17,py-.17,.34,.34);
      }
    }
  }
  c.restore();
}
export function drawBoardMagic(c,time,settings,{active=true,title='',warning='',age=0,duration=eventDuration(),externalLetters=false}={}){
  const reduced=settings.reducedMotion||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const motion=reduced?0:time*settings.swirlSpeed;
  const mask=active&&title?textMask(title,warning,settings.textSize,settings.letters):null;
  const phase=title?(reduced?1:boardLetterPhase(age,duration,settings.gatherTime)):0;
  const points=mask?.points||[],count=settings.particles;
  c.save();c.beginPath();
  for(const [i,[x,y]]of BOARD_WELL_CLIP.entries())i?c.lineTo(x,y):c.moveTo(x,y);
  c.closePath();c.clip();
  const well=c.createRadialGradient(0,0,.3,0,0,25);
  well.addColorStop(0,'#021c21');well.addColorStop(.33,'#105044');well.addColorStop(.8,'#073e39');well.addColorStop(1,'#032523');
  c.fillStyle=well;c.fillRect(-30,-30,60,60);
  if(!active){c.restore();return;}
  if(c.drawImage&&typeof document!=='undefined'){
    c.save();
    c.translate(1.4,-2.2);
    c.scale(.50,.66);
    c.rotate(Math.PI/2);
    // The storage spell is rooted at its feet, 34 source pixels below its eye.
    c.translate(0,34*1.2);
    c.globalAlpha=Math.min(1,(.96-.08*phase)*(.85+.15*settings.glow));
    drawStoragePortalSpell(c,motion,settings.energy);
    c.restore();
  }
  if(!reduced)drawWallSparks(c,motion,settings);
  const bob=Math.sin((reduced?0:time)*2)*.36*phase;
  for(let i=0;points.length&&phase>0&&phase<1&&i<count;i++){
    const goal=points[Math.floor(i*points.length/count)];
    const p=magicParticle(i,count,reduced?0:time,phase*(settings.gatherTime+.3),goal,settings);
    const y=p.y+bob*p.progress,size=settings.particleSize;
    c.fillStyle=goal&&p.progress>.55?settings.letters:settings.energy;
    const alpha=p.alpha*(goal?1-.84*phase:1);
    if(settings.glow&&i%5===0){c.globalAlpha=alpha*.16*settings.glow;c.fillRect(p.x-size*2,y-size*2,size*4,size*4);}
    c.globalAlpha=alpha;c.fillRect(p.x-size/2,y-size/2,size,size);
  }
  if(!externalLetters&&mask?.canvas&&phase>.55){
    c.globalAlpha=smooth((phase-.55)/.45);c.drawImage(mask.canvas,-150/6.5,-105/6.5+bob,300/6.5,210/6.5);
  }
  c.restore();
}
