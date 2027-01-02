import {portableLibraryBook} from './portable-library-catalog.mjs';
import {SPELLBOOK_BINDINGS,bookBindingMotif} from './book-bindings.mjs';
// Original enchanted book: true hinged leather covers / stacked parchment
// in eight native camera views. A closed snap is the actual melee contact.
import {projectPoint} from './player-motion.mjs';
const DEFAULT_C={ink:'#2b2537',leather:'#674151',edge:'#a06c56',trim:'#bc8f59',gold:'#e5c487',paper:'#ead8a4',paperLight:'#fff0c7',paperShade:'#ae946f',text:'#8b6d68',magic:'#90e6cf',magicDark:'#4a9caa'};
const P=projectPoint;
function poly(c,points,col){c.fillStyle=col;const lo=Math.floor(Math.min(...points.map(q=>q.y))),hi=Math.ceil(Math.max(...points.map(q=>q.y)));for(let y=lo;y<hi;y++){const xs=[];for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length];if(a.y<=y+.5&&b.y>y+.5||b.y<=y+.5&&a.y>y+.5)xs.push(a.x+(b.x-a.x)*(y+.5-a.y)/(b.y-a.y));}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const l=Math.ceil(xs[i]-.5),r=Math.ceil(xs[i+1]-.5);if(r>l)c.fillRect(l,y,r-l,1);}}}
function line(c,a,b,w,col){const dx=b.x-a.x,dy=b.y-a.y,l=Math.hypot(dx,dy)||1,x=dy/l*w/2,y=-dx/l*w/2;poly(c,[{x:a.x+x,y:a.y+y},{x:b.x+x,y:b.y+y},{x:b.x-x,y:b.y-y},{x:a.x-x,y:a.y-y}],col);}
function dot(c,q,col,w=1){c.fillStyle=col;c.fillRect(Math.round(q.x-w/2),Math.round(q.y-w/2),w,w);}
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
export function bookCoverAngle(actor,action,f){
 if(action==='windup')return .35*(1-f)+.07*f;
 if(action==='attack'||action==='snap')return f<.55?.07+1.45*(f/.55)**2:1.52;
 if(action==='recover')return 1.52-1.16*Math.min(1,f*1.6);
 if(action==='special')return .3+.22*Math.sin(f*Math.PI);
 if(action==='death')return .35+1.15*f;
 return .38+Math.sin(f*Math.PI*2)*.12;
}
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
export function enchantedBookSkin(actor){
 const meta=portableLibraryBook(actor.bookSkin)||SPELLBOOK_BINDINGS[actor.bookSkin];if(!meta)return {palette:DEFAULT_C,motif:null};
 const raw=meta.coverColor;return {palette:{...DEFAULT_C,leather:raw,edge:blend(raw,'#edcf91',.35),ink:blend(raw,'#282330',.7),trim:'#c69b59',gold:'#ebcb83'},motif:meta.motif};
}
function drawDownBook(c,d,C,motif){
 const q=(x,y,z)=>P([x,y,z],d),quad=(z,col,x=12,y=10)=>poly(c,[q(-x,-y,z),q(x,-y,z),q(x,y,z),q(-x,y,z)],col);
 quad(0,C.ink);quad(1,C.leather);quad(2,C.paperShade,10.5,9);quad(4,C.paperLight,10.5,9);quad(5,C.ink);quad(6,C.leather,11.5,9.5);
 line(c,q(-10,-9,6),q(-10,9,6),3,C.edge);for(const y of [-7,7])line(c,q(-11,y,6.4),q(10,y,6.4),1,C.gold);
 const mask=bookBindingMotif(motif);mask.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')dot(c,q((x-2)*1.6,(y-2)*1.8,6.5),C.gold,1);}));
}
export function drawEnchantedBook(c,actor,time,model,d,action,frame){
 const {palette:C,motif}=enchantedBookSkin(actor);
 if(actor.libraryBookDown){drawDownBook(c,d,C,motif);return;}

 const ai=actor.constructAI,ctl=actor.controlledAttack,clip=model.clips[action]||model.clips.idle;
 let f=clip.loop?((frame%clip.length+clip.length)%clip.length)/clip.length:clamp(frame/Math.max(1,clip.length-1));
 if(Number.isFinite(actor.poseTime))f=clamp(actor.poseTime);
 else if(ai&&['windup','specialWindup','recover','bookSnap'].includes(ai.phase)){
  if(ai.phase==='bookSnap'){action='snap';f=clamp(1-ai.timer/.22);}
  else{action=ai.phase==='specialWindup'?'special':ai.phase;f=clamp(1-ai.timer/(ai.phase==='recover'?1.2:ai.aim?.duration||.78));}
 }
 const angle=bookCoverAngle(actor,action,f),hover=action==='death'?17*(1-f):17+Math.sin(f*Math.PI*2)*1.15+(actor.bookFlightLift||0);
 const shove=action==='snap'||action==='attack'?4*Math.sin(Math.PI*f):0;
 // The spine is a real longitudinal hinge. Covers/pages project from it on
 // both sides with volume and face selection rather than facing-specific icons.
 const sides=[-1,1].sort((a,b)=>P([a*6,0,hover],d).depth-P([b*6,0,hover],d).depth);
 // Preserve the approved rear silhouette while shortening the front hinge
 // pitch and preventing three-quarter cover foreshortening into a tall strip.
 const face=[2,6].includes(d)?0:Math.cos(d*Math.PI/4),rear=face<-.9,rearDiag=!rear&&face<0,slope=rear?1.30:face>=0?.57+.13*(1-face):1.60,spread=rear?1:rearDiag?1.20:1.12+.045*Math.max(0,face),length=rearDiag?.78:1;
 const anchor=(s,u,v,t=0)=>P([s*(u*Math.cos(angle)*spread-t*Math.sin(angle)),v*length+shove,hover-v*length*slope+u*Math.sin(angle)+t*Math.cos(angle)],d);
 const facing=s=>{const n=P([-s*Math.sin(angle),slope*Math.cos(angle),Math.cos(angle)],d);return n.depth+.5*Math.cos(angle)>0;};
 const shape=(s,list,col,t=0)=>poly(c,list.map(([u,v])=>anchor(s,u,v,t)),col);
 const path=(s,list,col,t=0,w=1)=>{for(let i=1;i<list.length;i++)line(c,anchor(s,...list[i-1],t),anchor(s,...list[i],t),w,col);};
 // Small bounded procedural particles trailing the spine. No gameplay or
 // unbounded allocation, independent of camera view; behind the book.
 if(action!=='death')for(let i=0;i<5;i++){const a=((time*2.4+i*.19)%1+1)%1;const x=Math.sin(i*7.3+a*2)*2.6,y=-8-a*(actor.moving?21:10);dot(c,P([x,y,hover-a*7],d),i%2?C.magicDark:C.magic,a<.23?2:1);}
 for(const s of sides){
  const cover=[[0,-11],[10,-11],[12,-9],[12,9],[10,11],[0,11]],page=[[0,-9],[9.8,-9],[10.5,-7],[10.5,7.5],[9,9],[0,9]];
  shape(s,cover,C.ink,-2.2);shape(s,cover,C.leather,-1.4);
  // Leather edge at outer thickness, crisp stacked sheet lines.
  shape(s,page,C.paperShade,0);shape(s,page,C.paper,.8);shape(s,page,C.paperLight,1.5);
  path(s,[[10.5,-7],[10.5,7],[9,9]],C.paperShade,1.5,1);
  const visible=facing(s);
  if(visible){for(let i=0;i<4;i++){const v=-6+i*3;path(s,[[2.4,v],[8.8-(i%2)*1.6,v]],C.text,1.8,.9);}const gem=anchor(s,5.4,-4.8,1.9);dot(c,gem,C.magicDark,2);dot(c,{x:gem.x,y:gem.y-1},C.magic,1);}
  else{shape(s,cover,C.leather,-2.6);path(s,[[1,-9],[9,-9],[10,-7],[10,7],[9,9],[1,9]],C.trim,-2.7,.9);shape(s,[[3,0],[6,-3],[9,0],[6,3]],C.gold,-2.8);shape(s,[[5,0],[6,-1.4],[7,0],[6,1.4]],C.magicDark,-3);if(motif)bookBindingMotif(motif).forEach((row,y)=>[...row].forEach((v,x)=>{if(v==='1')dot(c,anchor(s,3.7+x*1.2,-4+y*2,-3.1),C.gold,1);}));}
  for(const v of [-8.5,8.5])shape(s,[[9,v-1],[11,v-1],[11,v+1],[9,v+1]],C.gold,-1.2);
 }
 // Front-facing open gutter is parchment; leather spine visible only
 // from behind or on the closed book. Two page blocks meet at the hinge.
 const spineA=P([0,-11*length+shove,hover+11*length*slope],d),spineB=P([0,11*length+shove,hover-11*length*slope],d);
 if(facing(-1)&&facing(1)&&angle<1.2){const A=P([0,-9*length+shove,hover+9*length*slope+1.1],d),B=P([0,9*length+shove,hover-9*length*slope+1.1],d);line(c,A,B,1.2,C.paperShade);line(c,{x:A.x+.65,y:A.y},{x:B.x+.65,y:B.y},.8,C.paperLight);}
 else if(!facing(-1)&&!facing(1)||angle>=1.2){line(c,spineA,spineB,3.6,C.ink);line(c,spineA,spineB,2.2,C.edge);for(const y of [-7,0,7])dot(c,P([0,y*length+shove,hover-y*length*slope],d),C.gold,2);}
 const ribbonStart=P([1,9+shove,hover-2],d),ribbonMid=P([3,13+shove,hover-5+Math.sin(f*Math.PI*2)],d),ribbonEnd=P([3.8,16+shove,hover-6.5+Math.sin(f*Math.PI*2)],d);line(c,ribbonStart,ribbonMid,1.8,C.edge);line(c,ribbonMid,ribbonEnd,1.6,C.trim);
 if(action==='snap'&&f>.35&&f<.68){for(let i=0;i<3;i++)dot(c,P([(i-1)*5,12+shove,hover+10],d),C.magic,i===1?2:1);}
}
