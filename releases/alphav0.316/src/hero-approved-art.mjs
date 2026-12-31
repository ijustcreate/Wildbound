import {hairLighting} from './explorer-hair-light.mjs';
import {paintSpeechMouth} from './dialogue-mouth.mjs';
import {drawHarborHair} from './brinebell-hairstyles.mjs';
import {drawFaceStudy,drawHairStudy} from './humanoid-face-study.mjs';
import {paintExplorerMarks,paintExplorerStubble} from './explorer-face-detail-art.mjs';
// Approved compact hero faces and hair, fitted to the existing editable rig.
import {facialHairStyle} from './hair-design.mjs';
import {hairDrawing,hairWind,NATIVE_HAIR_REVISION} from './hero-hair-native.mjs';
import {PLAYER_HEAD_PIXELS} from './player-head-pixels.mjs';

const mix=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1+i*2,3+i*2),16)*t).toString(16).padStart(2,'0')).join('');
const ink='#352b2a';
const headPaletteIndex={'.':0,o:1,d:2,s:3,h:4};
const rasters=new Map();
export const nativeHeroArtStatus=()=>({revision:NATIVE_HAIR_REVISION,rasters:rasters.size,limit:384});
function pen(c,h,key){
 let tile=rasters.get(key),cached=!!tile;
 if(!tile){tile=document.createElement('canvas');tile.width=64;tile.height=64;}
 const p=tile.getContext('2d');
 const r=(x,y,w,height,color)=>{if(cached)return;p.fillStyle=color;p.fillRect(Math.round((x+16)*2),Math.round((y+16)*2),Math.max(1,Math.round(w*2)),Math.max(1,Math.round(height*2)));};
 r.cached=cached;
 r.flush=()=>{if(!cached){if(rasters.size>=384)rasters.delete(rasters.keys().next().value);rasters.set(key,tile);}c.save();c.imageSmoothingEnabled=false;c.drawImage(tile,h.x-16,h.y-16,32,32);c.restore();return true;};
 return r;
}

export function drawNativeHead(c,p,d,skin,look,visible,front,parts='all'){
 if(drawFaceStudy(c,p,d,skin,look,visible,front,parts))return true;
 const handles=['eyeL','eyeR','earL','earR','nose','mouth'].map(n=>[visible(n),Math.round((p[n].x-p.head.x)*2),Math.round((p[n].y-p.head.y)*2)]);
 const r=pen(c,p.head,JSON.stringify(['head',NATIVE_HAIR_REVISION,PLAYER_HEAD_PIXELS.width,PLAYER_HEAD_PIXELS.height,d,skin,look.face,look.facialHair,look.facialHairColor,look.eyeColor,look.curseEyeColor,look.hairColor,look.hair,look.eyesClosed,look.laughing,look.speechMouth,front,parts,handles])),profile=d===2||d===6,back=d>=3&&d<=5,turn=d<4?-1:1;
 if(r.cached)return r.flush();
 const shadow=mix(skin,'#83504b',.30),light=mix(skin,'#fff0d0',.20),blush=mix(skin,'#d87d78',.26);
 if(!front){
  // Compiled from the editable indexed eight-view art recipe. Face, hair and
  // headwear stay on separate rig layers and retain their live appearance tints.
  const sprite=PLAYER_HEAD_PIXELS.frames[d],tones=[null,ink,shadow,skin,light];
  for(let y=0;y<PLAYER_HEAD_PIXELS.height;y++)for(let x=0;x<PLAYER_HEAD_PIXELS.width;x++){
   const paletteIndex=headPaletteIndex[sprite[y][x]];
   if(!paletteIndex)continue;
   const tone=tones[paletteIndex]||skin;
   const color=paletteIndex===2?mix(skin,'#754c3d',.38):tone;
   r(PLAYER_HEAD_PIXELS.x*.5+x*.5,PLAYER_HEAD_PIXELS.y*.5+y*.5,.5,.5,color);
  }
  if(!back&&facialHairStyle(look)==='stubble'){
   const beard=look.facialHairColor||look.hairColor||'#593923';
   r(-1.5,2,3,.5,mix(skin,beard,.28));r(-2,2.5,1,.5,mix(skin,beard,.22));r(1,2.5,1,.5,mix(skin,beard,.22));
  }
  return r.flush();
 }
 for(const [name,side]of [['earL',-1],['earR',1]])if(parts!=='face'&&visible(name)){
  const angle=d*Math.PI/4,q=p[name],dx=q.x-p.head.x-side*4*Math.cos(angle),dy=q.y-p.head.y-side*2*Math.sin(angle);
  const x=[side*4.5,3.5,1.5,-4,-side*4.5,4,-1.5,-3.5][d]+dx;
  const covered=['bob','long','curls','waves','afro','locs','shag'].includes(look.hair);
  if(back&&covered&&look.face!=='elf')continue;
  if(look.face==='elf'){
   const sign=x<0?-1:1;
   for(let i=0;i<4;i++){r(x+sign*i*.5,dy-i*.5,.5,2-i*.5,shadow);r(x+sign*i*.5,dy-i*.5,.5,Math.max(.5,1.5-i*.5),skin);}
  }else{r(x-.5,dy+(covered?.5:-.5),1,covered?1:1.5,shadow);r(x-.5,dy+(covered?.5:-.5),.5,1,skin);}
 }
 if(back||parts==='ears')return r.flush();
 for(const name of ['eyeL','eyeR'])if(visible(name)){
  const q=p[name],far=(d===1&&name==='eyeL')||(d===7&&name==='eyeR');
  const diagonal=d===1||d===7;
  const x=q.x-p.head.x,y=q.y-p.head.y-1+(diagonal?(far?.5:-.75):profile?-1:0),w=far?1.5:2.5;
  if(look.eyesClosed){r(x-w/2,y,w,.5,ink);continue;}
  r(x-w/2,y-1,w,.5,ink);r(x-w/2,y-.5,w,2,look.curseEyeColor?'#dc6b66':'#fff1d9');
  r(x+(profile?turn*.25:0)-.5,y-.5,1,1.5,look.eyeColor||'#506c59');
  r(x+(profile?turn*.25:0)-.25,y,.5,1,look.curseEyeColor?'#902e39':ink);
  r(x-.5,y-.5,.5,.5,look.curseEyeColor?'#ffc9af':'#fff7e4');
  r(x-w/2,y+1.5,w,.5,blush);
 }
 if(visible('nose')){const q=p.nose;r(q.x-p.head.x-.25,q.y-p.head.y+.5,.5,.5,shadow);}
 if(visible('mouth')){
  const q=p.mouth,x=q.x-p.head.x,y=Math.min(2.5,q.y-p.head.y);
  if(look.speechMouth)paintSpeechMouth(r,x,y,profile,look.speechMouth);
  else if(look.laughing){r(x-1,2,profile?1:2,1.5,ink);r(x-.5,3,1,.5,'#b47b74');}
  else r(x-.5,y,profile?.5:1,.5,'#925c55');
 }
 const cheek=profile?[turn*2.5]:[-2.5,2.5];
 paintExplorerMarks(r,{x:0,y:0},d,look,{base:skin,shadow,light,blush},{front:d===0,profile,turn:turn===-1&&d===0?0:turn});
 if(facialHairStyle(look)==='stubble'){const beard=look.facialHairColor||look.hairColor||'#593923';const bar=(x,y,w,h,color)=>r(turn>0?-x-w:x,y,w,h,color);paintExplorerStubble(bar,{base:skin},{shade:mix(beard,'#3b2825',.25),ink:mix(beard,'#2d2120',.55)},d===0,profile,profile?-2.25:d===0?0:-1);}
 if(look.face==='rosy_cheeks')for(const x of cheek)r(x-.5,1.5,1.5,.75,mix(skin,'#cf7f60',.72));

 if(look.face==='warpaint')for(const x of cheek)r(x-.5,1.5,1.5,.5,'#436880');

 return r.flush();
}

export function drawNativeHair(c,h,look,d,frame=0,action='idle',pass='front'){
 const compact=look.explorerHairFinish===true;
 if(!look?.splitLocks&&!compact&&drawHarborHair(c,h,look,d,pass))return true;
 if(!look?.splitLocks&&!compact&&drawHairStudy(c,h,look,d,frame,action,pass))return true;
 if(!look?.hair||look.hair==='none')return true;
 const m=c.__motion;
 const motion=compact&&m?hairWind(look.hair,m.action,m.phase,m.hairWind??m.wind,m.follow):null;
 const sway=motion||['idle','sleep','death'].includes(action)?0:Math.round(Math.sin(frame*.7)*2)/2;
 const r=pen(c,h,JSON.stringify(['hair',NATIVE_HAIR_REVISION,look.hair,look.hairColor,d,pass,sway,compact,motion,!!look.splitLocks])),base=look.hairColor||'#593923';
 if(r.cached)return r.flush();
 const drawing=hairDrawing(look.hair,d,frame,action,compact,motion);if(!drawing)return false;
 // The ragdoll draws loose lengths as chains. Retain the crown and
 // short temple locks on the head without leaving a second fixed tail.
 if(look.splitLocks){
   drawing.front=[];drawing.rear=[];drawing.details=[];
   drawing.crown=drawing.crown.map(poly=>poly.map(([x,y])=>[x,Math.min(y,2.7)]));
 }
 const colors=compact&&base.toLowerCase()==='#593923'?['#291b21','#49272a','#73402b','#a45f36','#d99150']:
  [mix(base,'#211e29',compact?.67:.48),mix(base,'#382b2d',compact?.36:.24),base,mix(base,'#edb981',compact?.32:.3),mix(base,'#ffe2a0',.56)];
 const back=d>=3&&d<=5;
 const shapes=pass==='rear'?(back?[]:drawing.rear):[...(back?drawing.rear:[]),...drawing.front,...drawing.crown];
 const contains=(points,x,y)=>{let hit=false;for(let i=0,j=points.length-1;i<points.length;j=i++){const a=points[i],b=points[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])hit=!hit;}return hit;};
 const inside=(x,y)=>shapes.some(points=>contains(points,x,y));
 if(compact&&!shapes.length)return r.flush();
 const light=compact&&hairLighting(look.hair,d);
 const plait=['braids','twinbraids','orchard_braid','netmaker_plait'].includes(look.hair);
 const locks=compact?(pass==='front'?[...drawing.front,...(back?drawing.rear:[])]:drawing.rear):[];
 const isLock=(x,y)=>locks.some(points=>contains(points,x,y));
 for(let y=-14;y<15;y+=.5)for(let x=motion?-16:-11;x<(motion?16:11);x+=.5){
  if(!inside(x+.25,y+.25))continue;
  const edge=[[-.5,0],[.5,0],[0,-.5],[0,.5]].some(([dx,dy])=>!inside(x+.25+dx,y+.25+dy));
  if(compact){
   const lock=isLock(x+.25,y+.25);
   const seam=lock&&(!isLock(x-.25,y+.25)||!isLock(x+.75,y+.25));
   let tone=0;
   if(!edge&&!seam){
    if(!lock)tone=light(x*2,y*2,!inside(x+.25,y+1.25));
    else if(plait){
     const left=!isLock(x-1.25,y+.25);
     const along=motion?y+.57*motion.strength*Math.sin(d*Math.PI/4)*x:y;
     const step=((Math.round(along*2)+(left?0:2))%6+6)%6;
     tone=[1,2,3,3,2,1][step];
    }else{
     const lit=!isLock(x-1.25,y+.25);
     tone=lit?(y>1&&y<4?3:2):1;
    }
   }
   r(x,y,.5,.5,colors[tone]);
   continue;
  }
  const crownLight=y>-5.8&&y<-3.5&&x>-3.5+(y+5)*.12&&x<1.8+(y+5)*.72;
  const flow=['bob','long','waves','locs'].includes(look.hair)&&y>-.5&&y<(look.hair==='bob'?3:7)&&x>(back?-3.5:-5)&&x<(back?-1.5:-4);
  const groove=look.hair==='locs'&&back&&y>0&&y<7&&[-2,1,3.5].some(a=>Math.abs(x-a)<.3);
  r(x,y,.5,.5,colors[edge?0:crownLight||flow?3:groove||x>2||y>3?1:2]);
 }
 for(const detail of drawing.details)if(pass==='rear'?!back&&!detail.front:back||detail.front){
  if(compact&&detail.type==='braid')continue;
  if(compact&&detail.type==='tie'){
   if(!inside(detail.x,detail.y))continue;
   r(detail.x-1.25,detail.y-.5,2.5,1.5,colors[0]);
   r(detail.x-1,detail.y,2,.5,'#a26232');
   r(detail.x-.5,detail.y,1,.5,'#f1c770');
   continue;
  }
  if(compact&&detail.type==='coil'){
   for(const [dx,dy,w,t] of [[-1,-2.5,1.5,3],[-1.75,-2,1,3],[-2,-1.5,.5,3],
     [-1.5,-.5,.5,2],[-1,0,1,2],[0,.5,1.5,2],[1.5,0,.5,2],[2,-.5,.5,2],[.5,-1.5,1,0],[1,-1,.5,0]])
    r(detail.x+dx,detail.y+dy,w,.5,colors[t]);
   continue;
  }
  if(compact&&detail.type==='ringlet'){
   for(let i=0;i<3;i++){
    const y=detail.y+1+i*3,x=detail.x+(i===1?.5:0);
    r(x-.75,y,.75,.5,colors[3]);r(x,y-.5,1,.5,colors[2]);
   }
   continue;
  }
  if(detail.type==='coil'){r(detail.x-1.5,detail.y-2,2,.5,colors[3]);r(detail.x+.5,detail.y-1.5,.5,2,colors[1]);r(detail.x-1,detail.y+.5,2,.5,colors[3]);}
  if(detail.type==='ringlet')for(let i=0;i<3;i++)r(detail.x-.5,detail.y+1+i*3,1.5,.5,colors[3]);
  if(detail.type==='tie')r(detail.x-1,detail.y,2,.5,'#bc935c');
  if(detail.type==='braid')for(let n=0;n<3;n++)r(detail.x+(n%2?.0:-.5),detail.y+n*2,1,.5,colors[3]);
 }
 if(look.hair==='topknot'&&pass==='front'&&!compact)r(-1,-6.5,2,.5,'#bc935c');
 return r.flush();
}

