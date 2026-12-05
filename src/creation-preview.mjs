import {getGamepads} from './gamepads.mjs';
import {drawPlayer,playerMotion,playerRenderPose,projectPoint,directionVector} from './player-motion.mjs';
import {controllerButtonNames,controllerFamily,controllerMenuButtons} from './controls.mjs';
import {HUMANOID_DETAIL_SCALE} from './humanoid-hd.mjs';

// Menu actions use physical positions, independently of gameplay remapping.
export function creationButtonLabels(family='keyboard', buttons=controllerMenuButtons(family)){
 if(family==='keyboard')return {choose:'Enter',back:'Esc',delete:'Backspace',shift:'Shift key button',done:'Ctrl+Enter',adjust:'Space',rotate:'View buttons',move:'Arrows / Tab'};
 const names=controllerButtonNames(family);
 return {choose:names[buttons.confirm],back:names[buttons.back],delete:names[2],shift:names[3],done:names[9],adjust:names[2],rotate:names[4]+' / '+names[5],move:'D-pad / stick'};
}
export function creationHelp(family,keyboard=false,buttons){
 const n=creationButtonLabels(family,buttons);
 return keyboard?`${n.move}: move · ${n.choose}: choose · ${n.delete}: delete · ${n.shift}: shift · ${n.done}: done · ${n.back}: cancel`:`${n.move}: move · ${n.choose}: choose · ${n.back}: back`;
}
export function creationMenuButtons(owner){
 const pad=Array.from(getGamepads()||[]).find(p=>p&&'pad:'+p.index===owner?.device);
 return controllerMenuButtons(pad||owner?.controllerFamily||'generic');
}
export function creationFamily(owner){
 if(owner?.device==='keyboard')return 'keyboard';
 const pad=Array.from(getGamepads()||[]).find(p=>'pad:'+p?.index===owner?.device);
 return pad?controllerFamily(pad):owner?.controllerFamily||'generic';
}
let forestPlate;
let explorerPlate;
const explorerBounds={left:-24,top:-56,width:48,height:64};
function paintPreviewExplorer(c,actor,time,model,pose){
 if(typeof document==='undefined'||!c.drawImage)return drawPlayer(c,actor,time,model,pose);
 const {left,top,width,height}=explorerBounds,density=HUMANOID_DETAIL_SCALE;
 if(!explorerPlate){
  explorerPlate=document.createElement('canvas');
  explorerPlate.width=width*density;explorerPlate.height=height*density;
 }
 const pen=explorerPlate.getContext('2d');
 pen.clearRect(0,0,explorerPlate.width,explorerPlate.height);
 pen.save();
 pen.imageSmoothingEnabled=false;
 pen.scale(density,density);pen.translate(-left,-top);
 drawPlayer(pen,actor,time,model,pose);
 pen.restore();
 // Composite once with nearest-neighbor scaling so half-pixel spans never
 // introduce alpha seams when the UI preview uses an odd zoom factor.
 c.drawImage(explorerPlate,left,top,width,height);
}
function creationForestPlate(){
 if(!forestPlate&&typeof Image!=='undefined'){forestPlate=new Image();forestPlate.src=new URL('../assets/ui/creation/forest-preview-v1.png',import.meta.url).href;}
 return forestPlate;
}
function openPreviewArms(pose){
 const cosine=Math.cos(.36),sine=Math.sin(.36);
 for(const [side,sign] of [['L',-1],['R',1]]){
  const [sx,,sz]=pose['shoulder'+side];
  for(const joint of ['elbow','hand']){
   const key=joint+side,[x,y,z]=pose[key],dx=x-sx,dz=z-sz;
   pose[key]=[sx+dx*cosine-dz*sine*sign,y,sz+dx*sine*sign+dz*cosine];
  }
 }
}
export function drawCreationPreview(c,appearance,{width=240,height=160,mode='full',direction=0,time=0,model=playerMotion,scene=false}={}){
 const [faceX,faceY]=directionVector(direction),actor={appearance,stockExplorerPreview:true,equipment:{},faceX,faceY,animationAction:'idle',hp:100};
 const pose=playerRenderPose(actor,time,model);
 // A slight outward turn separates sleeves and hands from the coat in a small full-body preview.
 if(mode==='full')openPreviewArms(pose);
 const head=projectPoint(pose.head,direction);
 if(model.nativeHumanoidRevision===1)head.y++;
 const close=mode!=='full',span=mode==='face'?20:mode==='hair'?30:scene?44:48;
 const scale=Math.max(1,Math.min(close?16:7,Math.floor((scene&&!close?height*.86:height-10)/span),Math.floor(width/(mode==='face'?24:30))));
 const center=close?head.y+(mode==='hair'?-1:0):-22;
 c.clearRect(0,0,width,height);c.save();c.imageSmoothingEnabled=false;
 if(c.clip){c.beginPath();c.rect(0,0,width,height);c.clip();}
 c.fillStyle='#102922';c.fillRect(0,0,width,height);
 if(scene&&!close){const plate=creationForestPlate();if(plate?.complete&&plate.naturalWidth)c.drawImage(plate,0,0,width,height);}
 c.translate(Math.round(width/2),Math.round(scene&&!close?height*.855:height/2-center*scale));c.scale(scale,scale);
 paintPreviewExplorer(c,actor,time,model,pose);c.restore();return {scale,mode,headY:height/2+(head.y-center)*scale};
}
