import {defaultDreadmaneLionMotion,drawDreadmaneLion,dreadmaneRenderPose} from './dreadmane-lion-motion.mjs';
import {nightStalkerPantherMotion,nightStalkerPantherActor} from './night-stalker-panther.mjs';
import {nightStalkerStride} from './night-stalker-gait.mjs';
const styles={
 tiger:{name:'Tiger',palette:{body:'#e58b32',shade:'#a85028',head:'#f9ae52',legs:'#d5732d',tail:'#d98434',cream:'#f4e6d0',eyes:'#87d4ef',outline:'#39282a',mane:'#583a2d',maneLight:'#e99e4b',maneShade:'#6b4538',maneHighlight:'#ffd17c',felinePattern:'tiger',patternLight:'#53362d',patternDark:'#332628',patternCream:'#f4e4ce',patternCreamShade:'#b5a18b',nose:'#bc6458'},shape:{bodyWidth:11.1,headSize:10.5,legWidth:4.5,tailWidth:2.9}},
 snow_leopard:{name:'Snow Leopard / Frost Panther',palette:{body:'#c5d5da',shade:'#8198aa',head:'#ebede3',legs:'#bccdd2',tail:'#c1d1d8',cream:'#f1efe5',eyes:'#9be7eb',outline:'#3c5265',mane:'#839cae',maneLight:'#dce8e7',maneShade:'#5a7588',maneHighlight:'#e5f0ef',felinePattern:'rosette',patternLight:'#728693',patternDark:'#526c80'},shape:{bodyWidth:10.5,headSize:8.3,legWidth:4.1,tailWidth:4.5}},
 white_lion:{name:'White Lion / Ivory King',palette:{body:'#e1d7bb',shade:'#a99d85',head:'#f2ebd9',legs:'#d2c7ae',tail:'#d2c7ad',cream:'#f8f0df',eyes:'#d7b65b',outline:'#655d52',mane:'#e8dfcc',maneLight:'#fff4df',maneShade:'#ac9e87',maneHighlight:'#fbf3dc'},shape:{bodyWidth:11.5,headSize:9.4,legWidth:4.4,tailWidth:3.0,maneSize:11.2}},
 frost_lion:{name:'Frost Lion',palette:{body:'#a6bfcf',shade:'#66869d',head:'#e7eef0',legs:'#91acbf',tail:'#a5c0ce',cream:'#f3f4ea',eyes:'#9be8f0',outline:'#40576c',mane:'#c8dce5',maneLight:'#edf6f3',maneShade:'#708ba4',maneHighlight:'#f2f6ed'},shape:{bodyWidth:11.2,headSize:9.1,legWidth:4.2,tailWidth:3.2,maneSize:11.0}},
};
export function defaultFelineCoat(kind){
 const s=styles[kind],m=['frost_lion','white_lion'].includes(kind)?defaultDreadmaneLionMotion():structuredClone(nightStalkerPantherMotion);
 m.name=s.name;Object.assign(m.palette,s.palette);Object.assign(m.shape,s.shape);return m;
}
export const felineCoatMotions=Object.fromEntries(Object.keys(styles).map(k=>[k,defaultFelineCoat(k)]));
export const isFelineCoat=k=>Object.hasOwn(styles,k);
const coatScale=k=>k==='tiger'?.68:k==='white_lion'?.74:k==='snow_leopard'?.8:.78;
const coatStrideScale=k=>coatScale(k)/.8*(['tiger','white_lion'].includes(k)?61/47:1);
export function felineCoatVisual(a){
 const s=a.speciesCombat,q=a.controlledAttack,clamp=x=>Math.max(0,Math.min(1,x));
 if(a.hp<=0||a.jumpHeight>0||a.flash>0||a.hit>0||q)return nightStalkerPantherActor(a);
 if(s&&['windup','active','recover'].includes(s.phase)){
  const t=clamp(1-s.remaining/Math.max(.001,s.duration)),attack=s.index%2?'claw_right':'claw_left';
  const action=s.phase==='windup'?'jump_start':s.phase==='recover'?'jump_land':s.style==='rush'?'pounce':attack;
  return {...a,animationAction:action,playerFrame:undefined,poseTime:t};
 }
 if(a.state==='windup')return {...a,animationAction:'jump_start',playerFrame:undefined,poseTime:clamp(1-(a.timer||0)/(a.motionDuration||.65))};
 if(a.state==='charge')return {...a,animationAction:'pounce',playerFrame:undefined,poseTime:clamp(1-(a.timer||0)/(a.motionDuration||.48))};
 if(a.state==='recover')return {...a,animationAction:'jump_land',playerFrame:undefined,poseTime:clamp(1-(a.timer||0)/(a.motionDuration||.65))};
 if(a.moving&&(!a.animationAction||['idle','walk','run'].includes(a.animationAction))){
  const kind=isFelineCoat(a.kind)?a.kind:a.sprite;
  const action=a.movementGait==='walk'||a.movementGait==='run'?a.movementGait:Number.isFinite(a.locomotionSpeed)&&a.locomotionSpeed>.01?(a.locomotionSpeed<=65?'walk':'run'):a.walking?'walk':'run';
  const clip=felineCoatMotions[kind].clips[action],stride=nightStalkerStride(a,action,clip.length)*coatStrideScale(kind);
  const frame=Number.isFinite(a.playerFrame)&&a.animationAction===action?a.playerFrame:(a.step||0)/(.13*stride)*clip.length;
  return {...a,animationAction:action,playerFrame:frame,poseTime:undefined};
 }
 return nightStalkerPantherActor(a);
}
let raster;
function surface(){
 if(raster)return raster;
 const c=typeof OffscreenCanvas==='function'?new OffscreenCanvas(192,192):typeof document!=='undefined'?document.createElement('canvas'):null;
 if(!c)return null;c.width=c.height=192;return raster=c;
}
export function drawFelineCoat(c,a,time,model=felineCoatMotions[a.kind]||felineCoatMotions[a.sprite],suppliedPose=null){
 const v=felineCoatVisual(a),scale=coatScale(isFelineCoat(a.kind)?a.kind:a.sprite),s=surface();
 // Reference-inspired fuller head. The animated ears, jaws and muzzle move
 // with their original Dreadmane frame, scaled about the actual head anchor.
 // The paws and all other physical support joints stay exactly unchanged.
 if(model.palette.felinePattern==='tiger'&&!suppliedPose){
  suppliedPose=dreadmaneRenderPose(v,time,model);
  const h=suppliedPose.head;
  for(const n of ['earL','earR','earTipL','earTipR','eyeL','eyeR','jaw','jawTip','muzzle','nose'])
   suppliedPose[n]=suppliedPose[n].map((x,i)=>h[i]+(x-h[i])*[1.16,1.14,1.16][i]);
 }

 if(!s){c.save();c.scale(scale,scale);const p=drawDreadmaneLion(c,v,time,model,suppliedPose);c.restore();return p;}
 const pen=s.getContext('2d');pen.setTransform(1,0,0,1,0,0);pen.globalAlpha=1;pen.globalCompositeOperation='source-over';pen.clearRect(0,0,192,192);pen.imageSmoothingEnabled=false;pen.translate(96,120);
 const p=drawDreadmaneLion(pen,v,time,model,suppliedPose);c.save();c.imageSmoothingEnabled=false;c.drawImage(s,Math.round(-96*scale),Math.round(-120*scale),Math.round(192*scale),Math.round(192*scale));c.restore();return p;
}
