import {drawFriendshipHeart} from './friendship-hearts.mjs';
export const HEALING_COLOR='#9cddff';
export const magicBoltColor=def=>def?.healing?HEALING_COLOR:def?.spellColor||def?.artColor||def?.color||'#90baff';
export const magicBoltGlow=def=>def?.friendship ? .04 : ({common:.055,rare:.11,unique:.16,legendary:.21,gm:.12}[def?.rarity]??.055);
export const MAGIC_TRAIL_LIMIT=48;
export const MAGIC_TRAIL_SECONDS=.42;
const RATE=72;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
function hash(n){n=Math.imul(n^0x9e3779b9,0x85ebca6b);n=Math.imul(n^(n>>>13),0xc2b2ae35);return (n^(n>>>16))>>>0;}
function tint(color,amount){const n=parseInt(color.slice(1),16);if(!Number.isFinite(n))return color;return '#'+[n>>>16,(n>>>8)&255,n&255].map(v=>Math.round(v+(amount>0?(255-v)*amount:v*amount)).toString(16).padStart(2,'0')).join('');}
const palettes=new Map();
function palette(color){if(!palettes.has(color)){if(palettes.size>=32)palettes.delete(palettes.keys().next().value);palettes.set(color,{base:color,dark:tint(color,-.48),light:tint(color,.28)});}return palettes.get(color);}
export function magicChargePalette(color){
 const {base,dark,light}=palette(color);
 return [tint(base,-.85),tint(base,-.7),dark,tint(base,-.34),tint(base,-.16),base,light,'#ffffff'];
}
// Reconstruct a bounded emission history from age + velocity. The particles
// have stable birth positions, disperse and shrink as they age, and require no
// persistent particle actors, allocations per mote, or frame-dependent RNG.
export function visitMagicTrail(bolt,visit){
 const age=Math.max(0,bolt.age??1),speed=Math.hypot(bolt.vx||0,bolt.vy||0),nx=speed?-(bolt.vy||0)/speed:0,ny=speed?(bolt.vx||0)/speed:1;
 const seed=bolt.visualSeed??((bolt.owner||0)*977+(bolt.slot==='hand2'?479:0)),last=Math.floor(age*RATE);let count=0;
 for(let i=0;i<Math.ceil(MAGIC_TRAIL_SECONDS*RATE)&&count<MAGIC_TRAIL_LIMIT;i++){
  const birth=(last-i)/RATE,elapsed=age-birth;if(birth<0||elapsed<=0||elapsed>MAGIC_TRAIL_SECONDS)continue;
  const random=hash((last-i)+seed),f=elapsed/MAGIC_TRAIL_SECONDS,spread=(bolt.friendship?3:6)*f;
  const drift=((random&255)/127.5-1)*spread,x=bolt.x-(bolt.vx||0)*elapsed+nx*drift,y=bolt.y-16-(bolt.vy||0)*elapsed+ny*drift;
  visit(x,y,f,random,false);count++;
  if((random&3)===0&&count<MAGIC_TRAIL_LIMIT){const extra=((random>>>8&255)/127.5-1)*(4+f*12);visit(x+nx*extra,y+ny*extra,f,random,true);count++;}
 }
 return count;
}
function pixel(c,x,y,size=2){const s=Math.max(1,Math.round(size));c.fillRect(Math.round(x/s)*s,Math.round(y/s)*s,s,s);}
// Nested pixel steps form a shallow pool at floor level, below the raised dart.
const groundSteps=[[19,3],[16,6],[12,8],[13,4],[9,6],[7,3],[4,2]];
function drawWandGroundLight(ctx,bolt,color,alpha){
 if(bolt.excaliburLight||!(bolt.glow||bolt.magic||bolt.nocturneBossRole))return;
 const x=Math.round(bolt.x),y=Math.round(bolt.y);
 const strength=Number.isFinite(bolt.glow)?bolt.glow:.055;
 ctx.globalCompositeOperation='screen';
 ctx.fillStyle=color;
 ctx.globalAlpha=alpha*(.035+strength*.19);
 for(const [w,h] of groundSteps)ctx.fillRect(x-w,y-h,w*2,h*2);
 ctx.globalCompositeOperation='source-over';
 ctx.globalAlpha=alpha;
}
// Keep the dart and trail opaque in colour, with whole square pixels.
export function drawMagicBolt(ctx,bolt){
 const scale=bolt.visualScale||1;
 if(scale!==1){
  ctx.save();ctx.translate(bolt.x,bolt.y-16);ctx.scale(scale,scale);ctx.translate(-bolt.x,16-bolt.y);
  paintMagicBolt(ctx,bolt);ctx.restore();return;
 }
 paintMagicBolt(ctx,bolt);
}
function paintMagicBolt(ctx,bolt){
 const size=clamp(bolt.size||6,2,18),color=bolt.color||'#90baff',age=Math.max(0,bolt.age??1);
 const alpha=Math.min(1,Math.max(0,bolt.remaining??40)/40,Math.max(0,bolt.life??1)/.15);
 if(!alpha)return;
 const pal=palette(color),vx=bolt.vx||0,vy=bolt.vy||0,speed=Math.hypot(vx,vy)||1,dx=vx/speed,dy=vy/speed,x=bolt.x,y=bolt.y-16,unit=size>=12?3:2;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.globalAlpha*=alpha;ctx.globalCompositeOperation='source-over';
 const base=ctx.globalAlpha;
 drawWandGroundLight(ctx,bolt,color,base);
 visitMagicTrail(bolt,(px,py,f,random,extra)=>{
  ctx.globalAlpha=base*(1-f)**1.3*(extra?.7:.92);
  if(bolt.friendship&&!extra&&(random&7)===0){drawFriendshipHeart(ctx,px,py-f*5,Math.max(5,9-f*4));return;}
  ctx.fillStyle=bolt.eventideBolt?(extra?'#ffb151':(random&1)?'#ea752e':'#211420'):extra?pal.light:(random&1)?pal.base:pal.dark;
  const scale=f>.7?1:unit;pixel(ctx,px,py,scale);
  if(!extra&&f<.5){pixel(ctx,px-dx*unit,py-dy*unit,scale);}
 });
 ctx.globalAlpha=base;
 if(bolt.excaliburLight){
  const nx=-dy,ny=dx;
  for(let i=-6;i<=6;i++){
   const front=1+(6-Math.abs(i))*.85;
   const px=x+nx*i*2+dx*front,py=y+ny*i*2+dy*front;
   ctx.fillStyle='#459694';pixel(ctx,px-dx*4,py-dy*4,3);
   ctx.fillStyle='#8ce5d5';pixel(ctx,px-dx*2,py-dy*2,3);
   ctx.fillStyle=Math.abs(i)<4?'#f5f7c8':'#c2efdf';pixel(ctx,px,py,2);
  }
 }else if(bolt.telequaryBat){
  const flap=Math.sin(age*22+(bolt.swarmIndex||0))>0?2:0;
  ctx.fillStyle='#319a28';pixel(ctx,x-5,y-1,4);pixel(ctx,x+5,y-1,4);
  ctx.fillStyle='#72f53e';pixel(ctx,x-4,y-2-flap,3);pixel(ctx,x+4,y-2-flap,3);pixel(ctx,x,y,4);
  ctx.fillStyle='#d8ff7a';pixel(ctx,x-1,y-1,1);pixel(ctx,x+1,y-1,1);
  ctx.fillStyle='#b9f878';pixel(ctx,x,y+3,2);
 }else if(bolt.eventideBolt){
  const pulse=1+.22*Math.sin(age*31)+.045*Math.sin(age*55);
  ctx.save();ctx.translate(x,y);ctx.scale(pulse,pulse);ctx.translate(-x,-y);
  const nx=-dy,ny=dx;
  for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
   const d=Math.abs(i)*.55+Math.abs(j);if(d>3.15)continue;
   ctx.fillStyle=d>2.15?'#b74c27':d>1.28?'#ffb04e':'#130b19';
   pixel(ctx,x+(dx*i+nx*j)*unit,y+(dy*i+ny*j)*unit,unit);
  }
  ctx.fillStyle='#ffe29b';pixel(ctx,x+dx*unit*2-nx*unit,y+dy*unit*2-ny*unit,1);ctx.restore();
 }else if(bolt.friendship)drawFriendshipHeart(ctx,x,y,Math.max(11,Math.round(size*1.15)));
 else{
  const px=speed===1&&vx===0&&vy===0?1:dx,py=speed===1&&vx===0&&vy===0?0:dy;
  // Tapered coloured dart; ice uses a wider faceted crystal, fire a jagged tail.
  for(let row=-2;row<=2;row++)for(let col=-3;col<=2;col++){
   const width=bolt.ice?2:col===2?0:col===1?1:col===-3?0:2;
   if(Math.abs(row)>width)continue;
   ctx.fillStyle=Math.abs(row)===width&&col<1?pal.dark:row<0&&col===0?pal.light:pal.base;
   pixel(ctx,x+(px*col-py*row)*unit,y+(py*col+px*row)*unit,unit);
  }
  if(bolt.fire&&age>.02){ctx.fillStyle=pal.light;pixel(ctx,x-px*unit*4-py*unit,y-py*unit*4+px*unit,unit);}
  ctx.fillStyle=pal.base;pixel(ctx,x+px*unit*2,y+py*unit*2,unit);
 }
 ctx.restore();
}
