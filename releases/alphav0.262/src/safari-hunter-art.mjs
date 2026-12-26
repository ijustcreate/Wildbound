import {humanoidChestFrame} from './default-explorer-art.mjs';
import {pixelPolygon} from './pixel-shapes.mjs';

const mix=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,'0')).join('');

// The Captain's facial handles project in front of the skull. Fit them back
// onto the hunter's compact head instead of letting eyes float past his cheek.
// All marks use the existing half-unit character grid and head pivot.
export function drawSafariHunterFace(c,p,d,skin,look,visible,front,parts){
 if(look?.face!=='safari_hunter'||!front)return false;
 const h=p.head,back=d>=3&&d<=5,profile=d===2||d===6,turn=d<4?-1:1,diagonal=d===1||d===7;
 const ink='#3b2e2a',shadow=mix(skin,'#754a40',.4),light=mix(skin,'#ffe0b3',.27);
 const hair=look.facialHairColor||'#594438',hairShade=mix(hair,'#27272b',.45),silver='#b5afa0',silverLight='#ded3bb';
 const r=(x,y,w,height,color)=>{c.fillStyle=color;c.fillRect(Math.round((h.x+x)*2)/2,Math.round((h.y+y)*2)/2,w,height);};
 if(parts!=='face'){
  for(const [name,side]of [['earL',-1],['earR',1]])if(visible(name)){
   if(profile&&side===turn)continue;
   const x=profile?-turn*2:diagonal?(side===turn?turn*4:-turn*4.5):side*4.5;
   r(x-.5,-.5,1.5,2,shadow);r(x-.5,-.5,1,1.5,skin);r(x,0,.5,.5,light);
  }
 }
 if(parts==='ears'||back)return true;
 const eyeNames=['eyeL','eyeR'];
 for(const [i,name]of eyeNames.entries())if(visible(name)){
  const far=diagonal&&(d===1?i===0:i===1);
  const raw=p[name].x-h.x;
  const x=profile?turn*2.5:Math.max(-3,Math.min(3,raw*.78));
  const y=Math.max(-1,Math.min(0,p[name].y-h.y-2.5))+(far?.5:0),w=far?1.5:2;
  r(x-w/2,-2+(far?.5:0),w,.5,hairShade);
  r(x-w/2+(turn<0?0:.5),-1.5+(far?.5:0),w-.5,.5,hair);
  r(x-w/2,y-.5,w,.5,shadow);
  if(look.eyesClosed){r(x-w/2,y,w,.5,ink);continue;}
  r(x-w/2,y,w,1,'#e9d9b9');
  r(x-.5+(profile?turn*.5:0),y,.5,1,look.eyeColor||'#4d5c48');
  r(x+(profile?turn*.5:0),y,.5,1,ink);
  r(x-w/2,y+1,w,.5,shadow);
  // One connected cheek highlight separates the weathered eye socket from
  // the moustache without introducing freckle-like noise.
  r(x-w/2,y+1.5,far?.5:1,.5,light);
 }
 const nose=profile?turn*3.5:diagonal?turn*1.5:0;
 if(visible('nose')){
  r(nose-.5,0,1,1.5,light);r(nose-.5,1.5,1.5,.5,shadow);
  if(profile)r(nose+(turn<0?-.5:.5),1,.5,.5,skin);
 }
 if(profile){
  const temple=-turn*1.5;
  r(temple,-1,.5,2,hairShade);r(temple,1,.5,1,silver);
 }
 // A swept dark moustache, clear mouth notch and short silver chin beard.
 // Rear views never receive front-facing features.
 if(visible('mouth')){
  const center=profile?turn*1.5:diagonal?turn*.75:0;
  if(look.facialHair!=='none'){
   if(profile){
    r(center-1,2,3,1,hairShade);r(center-1,2,2,.5,hair);
    r(center-1.5,3,2.5,1,silver);r(center-1,4,2,1,silver);r(center-.5,5,1,.5,silverLight);
   }else{
    r(center-3.5,1.5,2,.5,hairShade);r(center+1.5,1.5,2,.5,hairShade);
    r(center-3,2,2.5,1,hairShade);r(center+.5,2,2.5,1,hairShade);
    r(center-3,2,2,.5,hair);r(center+1,2,1.5,.5,hair);
    r(center-2,3,4,1,shadow);r(center-2,3.5,4,1,silver);
    r(center-1.5,4.5,3,.5,silver);r(center-1,5,2,.5,silverLight);
    r(center-1.5,3.5,1,.5,silverLight);
   }
  }
  r(center-.5,3,profile?.5:1,.5,ink);
 }
 return true;
}

// Seams and pockets share the chest-to-pelvis frame, including kneeling/death.
export function drawSafariVestDetails(c,p,d,mat){
 const f=humanoidChestFrame(p,d),end=Math.max(4,f.length),half=f.width;
 const profile=d===2||d===6,back=d>=3&&d<=5;
 const poly=(pts,color)=>pixelPolygon(c,pts.map(([along,cross])=>{const [x,y]=f.point(along,cross);return {x,y};}),color);
 if(back){
  poly([[0,-half*.75],[0,half*.75],[.65,half*.7],[.65,-half*.7]],mat.dark);
  return;
 }
 const center=-Math.sin(d*Math.PI/4)*half*.48;
 poly([[-1,center-1.75],[-1,center-.25],[1.8,center-.25],[.6,center-2.3]],mat.light);
 poly([[-1,center+.25],[-1,center+1.5],[.8,center+2],[1.8,center+.25]],mat.dark);
 poly([[1.5,center-.3],[1.5,center+.3],[end-.7,center+.3],[end-.7,center-.3]],mat.dark);
 for(const side of profile?[-Math.sign(center)]:[-1,1]){
  const x=profile?-center*.25:side*half*.53,y=Math.min(2.5,end*.3),w=profile?1:1.3;
  poly([[y,x-w],[y,x+w],[y+2.4,x+w-.25],[y+2.4,x-w+.25]],mat.dark);
  poly([[y+.5,x-w+.3],[y+.5,x+w-.3],[y+1.8,x+w-.3],[y+1.8,x-w+.3]],mat.base);
  poly([[y,x-w],[y,x+w],[y+.65,x+w],[y+.65,x-w]],mat.light);
 }
 poly([[end-1,-half*.72],[end-1,half*.72],[end,half*.70],[end,-half*.70]],mat.leather);
 poly([[end-1,center-.6],[end-1,center+.8],[end,center+.8],[end,center-.6]],mat.trim);
}
