import {GUILD_CHALLENGES,GUILD_ENDLESS_NAME,GUILD_ENDLESS_BOUNDS,GUILD_DOORS,GUILD_COVER,GUILD_ENDLESS_VIEW} from './guild-challenge-layout.mjs';
import {guildReturnFor,guildEndlessRun,guildChallengeAvailable} from './guild-challenge-runtime.mjs';
import {drawCastleFlagstones} from './wild-castle-interior-art.mjs';
import {PLAYER_RENDER_SIZE,actorRenderSize} from './render-settings.mjs';
import {drawActorGameplayFx} from './gameplay-fx.mjs';
import {drawInteractionPrompts} from './interaction-prompts.mjs';
import {drawPortalFlash} from './portal-transition.mjs';
const tau=Math.PI*2;
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h));};
function ell(c,x,y,rx,ry,fill,stroke=null,w=1){c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}}
function poly(c,pts,col){c.fillStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
function line(c,pts,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(Math.round(x)+.5,Math.round(y)+.5):c.moveTo(Math.round(x)+.5,Math.round(y)+.5));c.stroke();}
function glow(c,x,y,r,col){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,col+'66');g.addColorStop(.5,col+'24');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
export function drawGuildArches(c,g,visible=()=>true){
 for(const a of GUILD_CHALLENGES){if(!visible(a,80))continue;const allowed=guildChallengeAvailable(a.id),col=allowed?a.color:'#77757c';
  glow(c,a.x,4416,38,col);
  for(let i=0;i<7;i++){const x=a.x-36+i*12;rect(c,x,4424+(i%2)*2,5,15,col+'72');}
  line(c,[[a.x-40,4439],[a.x-40,4402],[a.x-26,4389],[a.x+26,4389],[a.x+40,4402],[a.x+40,4439]],col+'a0',1);
  rect(c,a.x-51,4380,102,13,'#1a1d27');rect(c,a.x-49,4380,98,1,col);
  c.save();c.font='bold 8px system-ui';c.fillStyle=allowed?'#fff0d0':'#b6b2b6';c.textAlign='center';c.fillText(allowed?a.label:'Ashen · desktop',a.x,4389,98);c.restore();
 }
}
export function drawGuildReturnMarker(c,g){
 const a=GUILD_CHALLENGES.find(q=>q.room===g.trainTest?.design.activeRoom);
 if(!a||!g.players.some(p=>guildReturnFor(g,p)?.id===a.id))return;
 const {x,y}=a.return;if(a.id==='endless'){glow(c,x,y-3,24,'#9ecfc7');ell(c,x,y,11,5,'#30464b88','#9accc3',1);line(c,[[x-4,y],[x,y-4],[x+4,y]],'#c4e4cc',2);return;}glow(c,x,y-10,31,'#9ecfc7');ell(c,x,y,16,8,'#222b34','#729da2',1);ell(c,x,y,10,4,'#364450','#b3d4c8',1);
 line(c,[[x-11,y-1],[x-11,y-18],[x-5,y-25],[x+5,y-25],[x+11,y-18],[x+11,y-1]],'#a7c6c2',2);
 line(c,[[x-8,y-1],[x-8,y-16],[x,y-22],[x+8,y-16],[x+8,y-1]],'#456d79',1);
 c.save();c.fillStyle='#e7d8b0';c.font='bold 7px system-ui';c.textAlign='center';c.fillText('GUILD',x,y-30);c.restore();
}
let stamp;
const wallPoint=(a,rx=245,ry=194,z=0)=>[270+Math.cos(a)*rx,210+Math.sin(a)*ry-z];
function wall(c){
 // Every brick sits on the same continuous elliptical extrusion. The
 // interior face rises 37px; the cap extends outside the existing collision.
 const courses=4,top=36,N=104;
 for(let j=0;j<courses;j++){
  const z=j*9,off=j%2*.5;
  for(let i=0;i<N;i++){
   const a=(i+off)*tau/N,b=(i+1+off)*tau/N;
   const p=wallPoint(a,245,194,z),q=wallPoint(b,245,194,z),r=wallPoint(b,245,194,z+9),s=wallPoint(a,245,194,z+9);
   const lit=Math.cos(a+.7),tone=lit>.22?'#55515d':lit<-.38?'#373844':'#454451';
   poly(c,[p,q,r,s],'#252732');
   const t=.12,lerp=(u,v,t)=>[u[0]+(v[0]-u[0])*t,u[1]+(v[1]-u[1])*t],l=lerp(p,q,t),rr=lerp(q,p,t),u=lerp(s,r,t),v=lerp(r,s,t);
   poly(c,[[l[0],l[1]-1],[rr[0],rr[1]-1],[v[0],v[1]+1],[u[0],u[1]+1]],tone);
   line(c,[u,v],lit>.1?'#827985':'#605a67',1);
  }
 }
 // Continuous beveled cap / coping follows the arc, not detached arches.
 for(let i=0;i<N;i++){
  const a=i*tau/N,b=(i+1)*tau/N,p=wallPoint(a,245,194,top),q=wallPoint(b,245,194,top),r=wallPoint(b,258,205,top+3),s=wallPoint(a,258,205,top+3);
  poly(c,[p,q,r,s],i%4===0?'#706777':'#5d5968');line(c,[p,q],'#92828a',1);line(c,[s,r],'#302e3b',2);line(c,[p,s],'#3b3846',1);
 }
 // Rim contact shadow grounds the wall on the arena floor.
 ell(c,270,210,244,193,null,'#28242c',2);
}
function aperture(x,y,w){return [[x-w/2+4,y+1],[x-w/2+4,y-27],[x-9,y-38],[x+9,y-38],[x+w/2-4,y-27],[x+w/2-4,y+1]];}
// Project the vertical door plane on the tangent of the actual elliptical
// wall. Only its horizontal axis is foreshortened; vertical masonry, bars
// and flame remain upright. Never rotate the whole 2D sprite on its side.
export function guildDoorProjection(d){
 if(d.exit)return {tx:1,ty:0,nx:0,ny:1,w:36};
 let tx=-245*Math.sin(d.angle),ty=194*Math.cos(d.angle);const len=Math.hypot(tx,ty);
 tx/=len;ty/=len;if(tx<0){tx=-tx;ty=-ty;}
 const nx=d.spawnX-d.x,ny=d.spawnY-d.y,n=Math.hypot(nx,ny)||1;
 return {tx,ty,nx:nx/n,ny:ny/n,w:41};
}
function door(c,d){
 const {x,y}=d,exit=!!d.exit,{tx,ty,nx,ny,w}=guildDoorProjection(d),depth=exit?22:18;
 // Recessed threshold follows the exact inward direction to the corresponding
 // spawn point. Its jamb edges lie along the same ellipse tangent as the arch.
 poly(c,[[x+tx*w*.46,y+ty*w*.46],[x-tx*w*.46,y-ty*w*.46],[x+nx*depth-tx*w*.57,y+ny*depth-ty*w*.57],[x+nx*depth+tx*w*.57,y+ny*depth+ty*w*.57]],'#45444e');
 line(c,[[x+nx*depth-tx*w*.57,y+ny*depth-ty*w*.57],[x+nx*depth+tx*w*.57,y+ny*depth+ty*w*.57]],'#82747a',1);
 for(const sign of [-1,1])line(c,[[x+tx*w*.39*sign,y+ty*w*.39*sign],[x+nx*depth+tx*w*.47*sign,y+ny*depth+ty*w*.47*sign]],'#332f3c',1);
 // Upright local axes, projected along the wall plane. Near/bottom gates are
 // cutaway openings through the foreground wall, with the same inner sill.
 c.save();c.transform(tx,ty,0,1,x,y);
 const ox=0,oy=0;
 for(const sign of [-1,1])for(let j=0;j<4;j++){const px=ox+sign*(w/2+5)-(sign<0?6:0),py=oy-j*9-8;rect(c,px,py,6+j%2*3,8,'#514c59');rect(c,px,py,6+j%2*3,1,'#766c78');}
 const outer=[[ox-w/2-5,oy+3],[ox-w/2-5,oy-29],[ox-13,oy-44],[ox+13,oy-44],[ox+w/2+5,oy-29],[ox+w/2+5,oy+3]];
 poly(c,outer,'#373440');line(c,outer,'#81747a',3);
 const opening=aperture(ox,oy,w);poly(c,opening,exit?'#182c35':'#10131d');
 // Deep tunnel reveal, slightly asymmetric on the foreshortened side
 // gates, so an open doorway reads as a hole through the wall.
 const side=ty>0?1:-1,edge=side*(w/2-4);
 poly(c,[[edge,1],[edge,-27],[side*9,-38],[side*6,-32],[side*(w/2-9),-23],[side*(w/2-9),-2]],'#292632');
 line(c,[[side*6,-32],[side*(w/2-9),-23],[side*(w/2-9),-2]],'#49414e',1);
 line(c,opening,'#9a8a84',2);
 for(const dx of [-w/2,w/2])for(let i=0;i<4;i++){const px=ox+dx-3,py=oy-29+i*8;rect(c,px,py,7,7,'#605863');rect(c,px+1,py+1,5,1,'#9b8986');}
 for(let i=0;i<7;i++){const a=Math.PI+i*Math.PI/6,px=ox+Math.cos(a)*(w*.50),py=oy-28+Math.sin(a)*15;rect(c,px-3,py-3,6,5,'#83737b');rect(c,px-2,py-3,4,1,'#b4a095');}
 rect(c,ox-5,oy-47,10,7,'#a58e83');rect(c,ox-4,oy-46,8,1,'#c9ada0');
 line(c,[[ox-w/2+4,oy+1],[ox+w/2-4,oy+1]],'#a69a90',2);
 if(exit){glow(c,ox,oy-13,26,'#78b8ac');line(c,[[ox-7,oy-3],[ox-7,oy-18],[ox,oy-26],[ox+7,oy-18],[ox+7,oy-3]],'#8ccac3',1);
  rect(c,ox-23,oy-57,46,9,'#242b35');c.save();c.fillStyle='#c3e4d5';c.font='bold 7px system-ui';c.textAlign='center';c.fillText('GUILD EXIT',ox,oy-50,43);c.restore();}
 c.restore();
}
function paintGround(c){
 rect(c,-16,-44,572,464,'#10131c');
 c.save();c.beginPath();c.ellipse(270,210,245,194,0,0,tau);c.clip();
 drawCastleFlagstones(c,15,15,510,392,['#292c35','#393b43','#45434c','#4c4a52'],24,16);
 ell(c,270,210,229,177,'#36343c','#8a7770',3);ell(c,270,210,216,163,'#4b4344','#292b36',3);ell(c,270,210,197,149,'#584b46','#8f7867',2);
 // Open earthen fighting surface, with sparse worn stone radial detail.
 ell(c,270,210,183,136,'#65524b','#35313a',2);
 for(let i=0;i<360;i++){const a=i*2.399963,r=Math.sqrt((i%97)/97);const x=270+Math.cos(a)*177*r,y=210+Math.sin(a)*130*r,k=(i*19)%13;
  if(k<3){rect(c,x,y,4+i%8,2,'#59483f');rect(c,x+2,y-2,3+i%4,1,'#8a6b56');}else rect(c,x,y,2+i%6,1+i%2,i%3?'#594840':'#725c50');}
 for(let i=0;i<40;i++){const a=i*tau/40,x=270+Math.cos(a)*207,y=210+Math.sin(a)*156;
  c.save();c.translate(x,y);c.rotate(a+Math.PI/2);rect(c,-5,-3,10,4,'#9a826e');rect(c,-4,-3,8,1,'#c1a48b');rect(c,-5,1,10,2,'#3b3339');c.restore();}
 // Chiselled ring glyph accents and worn axial inlay leave the arena floor open.
 for(let i=0;i<8;i++){const a=i*tau/8,x=270+Math.cos(a)*169,y=210+Math.sin(a)*126;poly(c,[[x-4,y],[x,y-3],[x+4,y],[x,y+3]],'#aa907a');}

 for(let i=0;i<40;i++){const a=i*tau/40;line(c,[[270+Math.cos(a)*198,210+Math.sin(a)*149],[270+Math.cos(a)*216,210+Math.sin(a)*163]],'#2e2b35',1);}
 // Centre is intentionally broad, flat, unobstructed fighting floor.
 c.restore();
 wall(c);
 for(const d of GUILD_DOORS)door(c,d);
 door(c,{x:270,y:22,angle:-Math.PI/2,exit:true});
 for(const d of GUILD_DOORS){
  const {tx,ty,w}=guildDoorProjection(d),u=(d.i%2?-1:1)*(w/2+2),x=d.x+tx*u,y=d.y+ty*u-23;
  glow(c,x,y,30,'#edb46c');c.save();c.transform(tx,ty,0,1,d.x,d.y);rect(c,u-3,-21,6,6,'#82573c');c.restore();
  // Wick and flame vertical even on a side-wall torch.
  rect(c,x-2,y-5,4,7,'#ffce87');rect(c,x-1,y-6,2,4,'#fff0bd');
 }

}
export function drawGuildEndlessGround(c){
 const v=GUILD_ENDLESS_VIEW;if(!stamp){stamp=document.createElement('canvas');stamp.width=v.w;stamp.height=v.h;const p=stamp.getContext('2d');p.translate(-v.x,-v.y);paintGround(p);}c.drawImage(stamp,v.x,v.y);
}
export function drawGuildEndlessMap(c){drawGuildEndlessGround(c);for(const a of GUILD_COVER)poly(c,a.base,'#554c56');}
// Weathered natural rock silhouettes, with angular facets and an irregular
// base which exactly matches the collision polygon in the layout.
const rockStamps=new Map();
function rockInside(points,x,y){let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside;}return inside;}
const rockNoise=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);};
function rockField(x,y,step){const u=x/step,v=y/step,ix=Math.floor(u),iy=Math.floor(v),a=u-ix,b=v-iy;const h0=rockNoise(ix,iy)*(1-a)+rockNoise(ix+1,iy)*a,h1=rockNoise(ix,iy+1)*(1-a)+rockNoise(ix+1,iy+1)*a;return h0*(1-b)+h1*b;}
function makeRock(o){
 const {x,y,h,base}=o,lo=Math.min(...base.map(p=>p[0])),hi=Math.max(...base.map(p=>p[0])),bottom=Math.max(...base.map(p=>p[1])),w=hi-lo;
 // Several stepped chips and shoulders break the old sharp triangular prism.
 const pts=[[lo+2,bottom-4],[lo-1,y+5],[lo,y-4],[lo+3,y-h*.26],[lo+6,y-h*.36],[lo+8,y-h*.53],[x-w*.27,y-h*.63],[x-w*.21,y-h*.83],[x-w*.09,y-h*.84],[x-w*.04,y-h],[x+w*.14,y-h*.96],[x+w*.19,y-h*.81],[x+w*.30,y-h*.78],[x+w*.32,y-h*.58],[hi-4,y-h*.44],[hi-2,y-h*.24],[hi,y-1],[hi-2,bottom-6],[x+w*.15,bottom],[x-w*.06,bottom-1],[lo+7,bottom-3]];
 if(o.id==='southeast-stone'){pts[8]=[x-w*.16,y-h*.93];pts[9]=[x+w*.02,y-h];pts[10]=[x+w*.22,y-h*.84];}
 const left=Math.floor(lo)-3,top=Math.floor(y-h)-3,c=document.createElement('canvas');c.width=Math.ceil(hi-lo+7);c.height=Math.ceil(bottom-top+3);const pen=c.getContext('2d');
 const palette=['#403b47','#4d4650','#5e555c','#706469','#817470','#93857f','#aa9a8e'];
 for(let py=0;py<c.height;py++)for(let px=0;px<c.width;px++){
  const xx=left+px+.5,yy=top+py+.5;if(!rockInside(pts,xx,yy))continue;
  const u=(xx-lo)/w,v=(yy-y+h)/(h+12),field=rockField(xx+x*.17,yy+y*.13,6),broad=rockField(xx-x*.08,yy+y*.09,12);
  // Broad stone material patches plus a few thin, broken strata: no full
  // surface speckle. Light falls from upper left; bottom/right tuck dark.
  let value=4.9-2.5*v-1.25*u+(field-.5)*1.85+(broad-.5)*.8;
  const seam=Math.sin(yy*.31+xx*.11+field*1.7);
  if(seam>.91&&field>.44)value-=.85;else if(seam<-.90&&field>.5)value+=.52;
  const leftEdge=!rockInside(pts,xx-1,yy),upEdge=!rockInside(pts,xx,yy-1),rightEdge=!rockInside(pts,xx+1,yy),downEdge=!rockInside(pts,xx,yy+1);
  if((leftEdge||upEdge)&&v<.72)value+=.85;
  if(rightEdge||downEdge)value-=1.3;
  pen.fillStyle=palette[Math.max(0,Math.min(palette.length-1,Math.round(value)))];pen.fillRect(px,py,1,1);
 }
 return {canvas:c,left,top};
}
function cover(c,o){
 const {x,y,base}=o;
 // Broad contact falloff and tighter dark seams, matched to the irregular
 // footprint, never an extraneous opaque circle or new collision shape.
 poly(c,base.map(([px,py])=>[x+(px-x)*1.17,y+(py-y)*1.20+4]),'#2c252a58');
 poly(c,base.map(([px,py])=>[x+(px-x)*1.08,y+(py-y)*1.07+2]),'#2a232a99');
 poly(c,base,'#37313b');
 let r=rockStamps.get(o.id);if(!r){r=makeRock(o);rockStamps.set(o.id,r);}c.imageSmoothingEnabled=false;c.drawImage(r.canvas,r.left,r.top);
}
function shutters(c,r){for(const d of GUILD_DOORS){
 const opening=r?.door===d.i&&(r.phase==='warning'||r.phase==='fight'),lift=opening?(r.phase==='warning'?Math.max(0,1-r.timer)*31:31):0;
 const {tx,ty,w}=guildDoorProjection(d);c.save();c.transform(tx,ty,0,1,d.x,d.y);
 c.beginPath();aperture(0,0,w).forEach(([px,py],i)=>i?c.lineTo(px,py):c.moveTo(px,py));c.closePath();c.clip();
 for(let i=0;i<6;i++){const px=-w/2+6+i*(w-12)/5;rect(c,px,-36-lift,2,37,'#877b75');rect(c,px,-36-lift,1,37,'#c8b39b');}
 for(const z of [10,24])rect(c,-w/2+4,-z-lift,w-8,3,'#534d5a');c.restore();
}}
export function drawGuildEndlessScene(renderer,g,w,h,bounds,party,promptFor){
 const c=renderer.ctx,r=guildEndlessRun(g);drawGuildEndlessGround(c);shutters(c,r);drawGuildReturnMarker(c,g);
 if(r?.phase==='warning'){const d=GUILD_DOORS[r.door],pulse=.65+.35*Math.sin(g.time*11);c.save();c.globalAlpha=pulse;const gate=guildDoorProjection(d);glow(c,d.x+gate.nx*9,d.y+gate.ny*9,48,'#d98c58');ell(c,d.spawnX,d.spawnY,23,12,'#c16b2736','#ffb96c',2);for(const q of r.plan)ell(c,q.x,q.y,7,4,'#ffb96c36','#ffd19a',1);c.restore();}
 const entries=GUILD_COVER.map(o=>({y:o.y,draw:()=>cover(c,o)}));
 for(const a of [...party,...g.enemies].filter(a=>!a.room&&(a.hp>0||a.guildEndless&&a.deathTimer<2))){const size=party.includes(a)?PLAYER_RENDER_SIZE:actorRenderSize(a)*(a.guildBoss?1.12:1);entries.push({y:a.y,draw:()=>{ell(c,a.x,a.y+2,size*.22,size*.075,'#211d2788');drawActorGameplayFx(c,g,a,size,'back');renderer.animator.draw(c,a,g.time,size);drawActorGameplayFx(c,g,a,size,'front');if(a.guildBoss&&a.hp>0){const y=a.y-size*.83-10-(a.groundHeight||0);rect(c,a.x-22,y,44,5,'#231b26');rect(c,a.x-21,y+1,Math.max(0,42*a.hp/Math.max(1,a.maxHp)),3,'#cf7763');rect(c,a.x-22,y,44,1,'#e2bd8d');c.save();c.font='bold 7px system-ui';c.textAlign='center';c.fillStyle='#e9cba1';c.fillText('CHAMPION',a.x,y-2);c.restore();}}});}
 entries.sort((a,b)=>a.y-b.y);for(const a of entries)a.draw();
 renderer.drawCombatProjectiles?.(g,w,h);renderer.drawCombatEffects?.(g);c.restore();drawPortalFlash(c,g,w,h,renderer.cameraOwnerIds);
 c.save();const width=Math.min(w-16,210);rect(c,8,8,width,31,'#1b1b27f0');rect(c,8,8,width,1,'#b89d79');c.fillStyle='#f3ddba';c.textAlign='left';c.font='bold 11px system-ui';c.fillText(GUILD_ENDLESS_NAME+(r?.wave?' · WAVE '+r.wave:''),13,21,width-10);
 c.font='9px system-ui';c.fillStyle=r?.phase==='warning'?'#ffba79':'#c5b9b4';c.fillText(r?.phase==='rest'?'NEXT WAVE IN '+Math.ceil(r.timer):r?.phase==='warning'?'DOOR OPENING · stand clear':(r?.theme||'Prepare')+' · '+g.enemies.filter(e=>e.guildEndless&&e.hp>0).length+' active · '+(r?.remaining||0)+' incoming',13,33,width-10);c.restore();
 drawInteractionPrompts(c,renderer,w,h,party.map(player=>({player,prompt:promptFor(g,player)})));
}
