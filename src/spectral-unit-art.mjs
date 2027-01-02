/** Native integer-pixel art for the gravebound warlock and alternate spectral
 * wraith. These painters use existing posed joints, never mutate the actor. */
import {projectPoint} from './player-motion.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
const round=p=>({x:Math.round(p.x),y:Math.round(p.y),depth:p.depth});
const proj=(pose,d)=>Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,round(projectPoint(v,d))]));
const rect=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)));};
const poly=(c,p,col)=>pixelPolygon(c,p.map(([x,y])=>({x:Math.round(x),y:Math.round(y)})),col);
const line=(c,a,b,w,col)=>pixelLine(c,round(a),round(b),col,w);
const mix=(a,b,u)=>({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,depth:a.depth+(b.depth-a.depth)*u});
const on=(p,dx,dy)=>({x:p.x+dx,y:p.y+dy,depth:p.depth});
const N={ink:'#261c35',deep:'#352240',shade:'#523460',body:'#704783',light:'#996aaf',silk:'#c197d0',gold:'#b5a37f',bone:'#dfd9c1',boneShade:'#a8ac9e',glow:'#b2f0d7'};
const G={ink:'#23504f',deep:'#315f5e',shade:'#6a9d93',body:'#a9d4c5',light:'#d5f1e1',glow:'#edfff0',face:'#172e30'};
function sleeve(c,a,e,h,pal,width=5){
 // Whole jointed silhouette, followed by its fill. No internal black seam at elbow.
 line(c,a,e,width+2,pal.ink);line(c,e,h,width+2,pal.ink);
 line(c,a,e,width,pal.shade);line(c,e,h,width-1,pal.body);
 line(c,on(a,-1,-1),on(e,-1,-1),2,pal.light);line(c,on(e,-1,-1),on(h,-1,-1),1,pal.light);
}
function limbRank(p){return ['L','R'].sort((a,b)=>(p['hand'+a].depth+p['shoulder'+a].depth)-(p['hand'+b].depth+p['shoulder'+b].depth));}
function hoodShell(c,h,d,pal,wraith=false){
 const back=d>=3&&d<=5,side=d===2||d===6,turn=Math.round(-Math.sin(d*Math.PI/4)*3),w=side?6:8,x=h.x,y=h.y;
 const point=projectPoint([0,-7,7],d),tx=Math.round(point.x),ty=Math.min(-9,Math.round(point.y));
 if(wraith){
 poly(c,[[x-w,y+3],[x-w-1,y-4],[x-w+2,y-9],[x+(wraith?tx:0),y+(wraith?ty-3:-12)],[x+w-3,y-8],[x+w+1,y-3],[x+w,y+4],[x+2,y+7],[x-3,y+7]],pal.ink);
 poly(c,[[x-w+1,y+2],[x-w,y-4],[x-w+3,y-8],[x+(wraith?tx:0),y+(wraith?ty-1:-10)],[x+w-3,y-7],[x+w,y-2],[x+w-1,y+3],[x+2,y+6],[x-3,y+6]],pal.body);
 poly(c,[[x-w+1,y-4],[x-w+3,y-8],[x+(wraith?tx:0),y+(wraith?ty-1:-10)],[x+w-2,y-6],[x+1,y-7],[x-w+3,y]],pal.light);
 }else{
  // Rounded cloth crown and draping curved cheek edge with intentional one-pixel steps.
  poly(c,[[x-w+2,y+5],[x-w,y+2],[x-w-1,y-2],[x-w,y-6],[x-w+3,y-10],[x-2,y-12],[x+2,y-12],[x+w-3,y-10],[x+w,y-6],[x+w+1,y-2],[x+w,y+2],[x+w-2,y+5],[x+2,y+7],[x-2,y+7]],pal.ink);
  poly(c,[[x-w+3,y+4],[x-w+1,y+1],[x-w,y-2],[x-w+1,y-6],[x-w+4,y-9],[x-2,y-11],[x+2,y-11],[x+w-4,y-9],[x+w-1,y-6],[x+w,y-2],[x+w-1,y+2],[x+w-3,y+4],[x+2,y+6],[x-2,y+6]],pal.body);
  poly(c,[[x-w+1,y-5],[x-w+4,y-9],[x-2,y-11],[x+2,y-11],[x+w-4,y-9],[x+2,y-8],[x-2,y-8],[x-w+3,y-3]],pal.light);
  line(c,on(h,-w+3,1),on(h,-3,5),1,pal.shade);
 }

 if(back){line(c,on(h,turn-1,-7),on(h,turn+1,5),2,pal.shade);line(c,on(h,turn-2,-5),on(h,turn,4),1,pal.light);return;}
 const cx=x+turn,rx=side?4:5;
 poly(c,[[cx-rx,y-2],[cx-rx+1,y-5],[cx,y-7],[cx+rx-1,y-5],[cx+rx,y-1],[cx+rx-1,y+3],[cx+2,y+5],[cx-3,y+5],[cx-rx,y+1]],wraith?G.face:N.ink);
 if(wraith){
  // Shy dark face. The luminous rim is the hood, not a second set of eyes.
  if(side){rect(c,cx+(turn>0?1:-2),y-1,1,2,G.glow);}
  else {rect(c,cx-2,y-1,1,2,G.glow);rect(c,cx+2,y-1,1,2,G.glow);}
 }else{
  // Small angular bone mask, precise pixel cluster in every three-quarter view.
  poly(c,[[cx-rx+1,y-2],[cx-rx+2,y-4],[cx+rx-2,y-4],[cx+rx-1,y-1],[cx+2,y+3],[cx-2,y+3]],N.bone);
  rect(c,cx-2,y-4,3,1,'#f1e9cf');
  if(side){rect(c,cx+(turn>0?0:-3),y-2,2,2,N.ink);rect(c,cx+(turn>0?1:-2),y-2,1,1,N.glow);}
  else{for(const dx of [-3,1]){rect(c,cx+dx,y-2,2,2,N.ink);rect(c,cx+dx+1,y-2,1,1,N.glow);}}
  rect(c,cx,y+1,1,1,N.deep);rect(c,cx-2,y+3,4,1,N.boneShade);rect(c,cx-1,y+3,1,1,N.ink);rect(c,cx+1,y+3,1,1,N.ink);
 }
 line(c,on(h,-w+1,-1),on(h,-3,6),1,pal.light);line(c,on(h,w-1,-1),on(h,3,6),1,pal.shade);
}
function mantle(c,p,d,pal,wraith=false){
 const b=p.pelvis,u=p.chest,sl=p.shoulderL,sr=p.shoulderR,w=d===2||d===6?5:8,x=u.x,y=u.y;
 const hem={x:b.x+(wraith?Math.round((u.x-b.x)*.25):0),y:b.y+(wraith?8:11)},hw=wraith?Math.max(3,w-3):w;
 if(wraith){
 poly(c,[[x-w-1,y-4],[x+w+1,y-4],[hem.x+hw+1,hem.y-2],[hem.x+3,hem.y+3],[hem.x,hem.y],[hem.x-3,hem.y+2],[hem.x-hw-1,hem.y-1]],pal.ink);
 poly(c,[[x-w,y-3],[x+w,y-3],[hem.x+hw,hem.y-2],[hem.x+2,hem.y+1],[hem.x,hem.y-1],[hem.x-3,hem.y+1],[hem.x-hw,hem.y-1]],pal.body);
 }else{
  poly(c,[[x-w-1,y-1],[x-w,y-4],[x-3,y-6],[x+3,y-6],[x+w,y-4],[x+w+1,y-1],[x+w-1,y+3],[hem.x+hw+1,hem.y-3],[hem.x+hw-1,hem.y],[hem.x+3,hem.y+3],[hem.x,hem.y],[hem.x-3,hem.y+2],[hem.x-hw-1,hem.y-1]],pal.ink);
  poly(c,[[x-w,y-1],[x-w+1,y-3],[x-3,y-5],[x+3,y-5],[x+w-1,y-3],[x+w,y-1],[x+w-2,y+3],[hem.x+hw,hem.y-3],[hem.x+hw-2,hem.y-1],[hem.x+2,hem.y+1],[hem.x,hem.y-1],[hem.x-3,hem.y+1],[hem.x-hw,hem.y-1]],pal.body);
 }

 poly(c,[[x-w+2,y-2],[x-1,y],[hem.x-2,hem.y-2],[hem.x-hw+1,hem.y-2]],pal.shade);
 line(c,on(u,-w+2,-2),on(hem,-hw+2,-1),2,pal.light);line(c,on(u,w-2,-2),on(hem,hw-2,-1),1,pal.shade);
 if(!wraith){
  // Separate bone mantle, purple lined robe and original sigil.
  for(const q of [sl,sr]){
   poly(c,[[q.x-3,q.y-2],[q.x,q.y-5],[q.x+3,q.y-2],[q.x+2,q.y+2],[q.x-2,q.y+2]],N.ink);
   poly(c,[[q.x-2,q.y-2],[q.x,q.y-4],[q.x+2,q.y-2],[q.x+1,q.y+1],[q.x-1,q.y+1]],N.boneShade);
   rect(c,q.x-1,q.y-3,2,1,N.bone);
  }
  if(d<3||d>5){line(c,on(u,-3,0),on(hem,-3,-1),1,N.gold);line(c,on(u,3,0),on(hem,3,-1),1,N.gold);rect(c,x-1,y+3,3,3,N.deep);rect(c,x,y+3,1,2,N.glow);rect(c,hem.x-2,b.y,4,2,N.gold);}
  else line(c,on(u,-3,-1),on(hem,-1,-1),1,N.gold);
  // A shaped, layered hem and a second darker fold make the vestment read
  // as fabric rather than a straight rectangular tabard.
  poly(c,[[b.x+1,b.y+3],[hem.x+hw-1,hem.y-2],[hem.x+3,hem.y],[hem.x+1,hem.y-2]],N.shade);
  line(c,on(hem,-hw+2,-3),on(hem,-3,-1),1,N.light);rect(c,b.x,b.y+1,2,1,N.boneShade);
 }
}
export function necromancerStaffGeometry(p,d){
 const h=p.handR,head=p.head,cos=Math.cos(d*Math.PI/4),sin=Math.sin(d*Math.PI/4),sign=Math.abs(cos)>.35?Math.sign(cos):Math.sign(-sin)||1;
 // Stable grip and outward staff angle throughout caste poses. Move only the
 // visible wrist a tiny amount, and keep its upper/lower arm connected.
 const hand=round(on(h,sign*2,0)),desired=Math.max(8,Math.min(14,sign*(head.x-hand.x)+12)),tip=round(on(hand,sign*desired,-Math.sqrt(23*23-desired*desired))),butt=round(on(hand,-sign*desired*.27,7));
 return {hand,tip,butt,sign};
}
function staff(c,g,t,casting){
 const {hand,tip,butt}=g;line(c,butt,tip,4,N.ink);line(c,butt,tip,2,'#a28662');line(c,on(butt,-1,0),on(tip,-1,0),1,'#d0b28a');rect(c,hand.x-2,hand.y-2,4,3,N.deep);
 const x=tip.x,y=tip.y;
 poly(c,[[x-4,y-2],[x-3,y-5],[x+3,y-5],[x+4,y-2],[x+3,y+2],[x+2,y+4],[x-2,y+4],[x-3,y+2]],N.ink);
 poly(c,[[x-3,y-2],[x-2,y-4],[x+2,y-4],[x+3,y-2],[x+2,y+1],[x+1,y+3],[x-1,y+3],[x-2,y+1]],N.boneShade);
 rect(c,x-2,y-4,4,2,N.bone);for(const n of [-2,1]){rect(c,x+n,y-2,2,2,N.ink);rect(c,x+n+1,y-2,1,1,N.glow);}
 rect(c,x,y,1,1,N.ink);rect(c,x-1,y+2,3,1,N.bone);
 if(casting){const pulse=.68+.25*Math.sin(t*14);c.save();c.globalAlpha*=pulse;rect(c,x-5,y-1,1,1,'#ad88e5');rect(c,x+5,y-4,1,2,N.glow);rect(c,x,y-7,2,1,N.glow);c.restore();}
}
export function drawNecromancerNative(c,actor,time,pose,d){
 const p=proj(pose,d),rank=limbRank(p),geo=necromancerStaffGeometry(p,d),b=p.pelvis,top=p.chest;
 const casting=actor.hp>0&&(actor.animationAction==='cast'||actor.summonPulse>0||actor.healEffect>0||actor.speciesCombat?.support&&actor.speciesCombat?.phase==='windup');
 const arm=side=>{const h=side==='R'?geo.hand:p.handL;const sh=p['shoulder'+side],el=p['elbow'+side];line(c,sh,el,7,N.ink);line(c,el,h,6,N.ink);poly(c,[[sh.x-3,sh.y],[sh.x-2,sh.y-3],[sh.x+1,sh.y-4],[sh.x+3,sh.y-2],[sh.x+3,sh.y+2],[sh.x+1,sh.y+3],[sh.x-2,sh.y+2]],N.shade);line(c,sh,el,5,N.shade);line(c,el,h,4,N.body);line(c,on(sh,-1,-1),on(el,-1,-1),2,N.light);line(c,on(el,-1,-1),on(h,-1,-1),1,N.light);poly(c,[[h.x-2,h.y-1],[h.x-1,h.y-3],[h.x+1,h.y-3],[h.x+2,h.y-1],[h.x+2,h.y+1],[h.x,h.y+2],[h.x-2,h.y+1]],N.ink);rect(c,h.x-1,h.y-2,3,3,N.boneShade);if(side==='R')staff(c,geo,time,casting);};
 // Tattered cloak follows pelvis and existing foot motion, no double draw.
 const w=d===2||d===6?6:10,drift=Math.sin(time*4)*(actor.moving?2:1);
 poly(c,[[top.x-w,top.y-4],[top.x+w,top.y-4],[b.x+w+drift,b.y+18],[b.x+3,b.y+15],[b.x-2,b.y+19],[b.x-w+drift,b.y+16]],N.ink);
 poly(c,[[top.x-w+1,top.y-3],[top.x+w-1,top.y-3],[b.x+w-1+drift,b.y+16],[b.x+3,b.y+14],[b.x-2,b.y+17],[b.x-w+1+drift,b.y+14]],N.deep);
 for(const side of rank){const k=p['knee'+side],f=p['foot'+side];if(k&&f){line(c,k,f,5,N.ink);line(c,k,f,3,N.shade);rect(c,f.x-2,f.y-2,5,3,N.ink);rect(c,f.x-1,f.y-2,3,1,N.gold);}}
 arm(rank[0]);mantle(c,p,d,N);arm(rank[1]);hoodShell(c,p.head,d,N,false);return {...p,staffTip:geo.tip,staffHand:geo.hand};
}
function claw(c,h,e,side,pal){
 // Three individually separated curling fingers follow the wrist direction.
 let dx=h.x-e.x,dy=h.y-e.y,l=Math.hypot(dx,dy);if(l<2){dx=side==='L'?-1:1;dy=3;l=Math.hypot(dx,dy);}
 let ux=dx/l,uy=dy/l,px=-uy,py=ux;const size=.77,point=(x,y)=>on(h,x*size,y*size);
 // The mitten root has a continuous solid silhouette; each claw has its
 // own separated tip and curved distal knuckle, not overlapping squares.
 poly(c,[[-3,-2],[2,-2],[3,1],[1,3],[-3,2]].map(([x,y])=>[h.x+x*size,h.y+y*size]),pal.ink);
 rect(c,h.x-1.5,h.y-1,3,2,pal.light);
 for(let i=-1;i<=1;i++){
  const r=point(ux*1.8+px*i*2,uy*1.8+py*i*2),m=point(ux*(5+(i===0?1:0))+px*i*3.2,uy*(5+(i===0?1:0))+py*i*3.2);
  const tip=point(ux*(8+(i===0?1:0))+px*(i*3.8-.9),uy*(8+(i===0?1:0))+py*(i*3.8-.9));
  line(c,r,m,2,pal.ink);line(c,m,tip,2,pal.ink);line(c,r,m,1,pal.light);line(c,m,tip,1,pal.body);rect(c,tip.x,tip.y,1,1,pal.glow);
 }
}
let wraithHalo;
function drawWraithHalo(c,h){
 if(!wraithHalo&&globalThis.document){const tile=document.createElement('canvas');tile.width=32;tile.height=36;const p=tile.getContext('2d');
  for(let y=0;y<36;y++)for(let x=0;x<32;x++){const a=Math.max(0,1-Math.hypot((x-16)/15,(y-18)/16));if(a>.05){p.fillStyle='rgba(161,241,211,'+(a*a*.24)+')';p.fillRect(x,y,1,1);}}wraithHalo=tile;
 }
 if(wraithHalo){c.save();c.imageSmoothingEnabled=false;c.drawImage(wraithHalo,h.x-16,h.y-23);c.restore();}
}
export function drawRestlessWraithNative(c,actor,time,pose,d){
 const p=proj(pose,d),rank=limbRank(p),b=p.pelvis,phase=(actor.frozen>0?0:time)*3+(Number(actor.id)||1)*.13;
 if(actor.hp>0)drawWraithHalo(c,p.head);
 // Translucent lower shroud: two drifting tails from the same pelvis.
 for(let i=0;i<3;i++){
  const drift=Math.sin(phase+i*1.4)*2,x=b.x+(i-1)*4,y=b.y+6;
  c.save();c.globalAlpha*=.35-i*.07;poly(c,[[x-4,y-3],[x+4,y-3],[x+3+drift,y+9],[x-1+drift,y+17+i*2],[x-3+drift,y+9]],i===1?G.light:G.body);c.restore();
 }
 const arm=side=>{
  const base=p['hand'+side],e=p['elbow'+side],sign=side==='L'?-1:1,spread=Math.cos(d*Math.PI/4)*sign*3;
  const h=on(base,spread,1);sleeve(c,p['shoulder'+side],e,h,G,4);claw(c,h,e,side,G);
 };
 arm(rank[0]);mantle(c,p,d,G,true);arm(rank[1]);hoodShell(c,p.head,d,G,true);
 // Small luminous motes remain located at the actual moving hood and shroud.
 // Integer pixel positions, no expensive filters or free-floating halo.
 if(actor.hp>0)for(let i=0;i<6;i++){
  const u=((phase*.15+i*.167)%1+1)%1,ang=i*2.4+phase*.34,x=b.x+Math.cos(ang)*(6+u*4),y=b.y+7+u*15;
  c.save();c.globalAlpha*=.54*(1-u);rect(c,x,y,1,1,G.glow);c.restore();
 }
 if(actor.hp>0&&actor.moving&&!(actor.frozen>0)){
  c.save();c.globalAlpha*=.22;const trail=actor.ghostEyeTrail?.[1];
  const dx=trail?trail.x-actor.x:-(actor.faceX||0)*2,dy=trail?trail.y-actor.y:-(actor.faceY||0)*2;
  rect(c,p.head.x+dx,p.head.y-8+dy,2,1,G.glow);c.restore();
 }
 return p;
}
