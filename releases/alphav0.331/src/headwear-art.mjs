import {drawOlthoiHelm} from './olthoi-forge-art.mjs';
import {drawClothHeadwear,drawClothHeadwearIcon} from './headwear-cloth-art.mjs';
import {drawCrownHeadwear,drawCrownHeadwearIcon} from './headwear-crowns-art.mjs';
import {drawMaskHeadwear,drawMaskHeadwearIcon} from './headwear-masks-art.mjs';
import {drawBunnyCostume} from './holiday-wearables.mjs';
import {paintHeadwear} from './headwear-raster.mjs';
import {drawVixenCowl} from './vixen-cowl-art.mjs';
import {drawNeffBeanie,paintNeffBeanieIcon} from './neff-beanie-art.mjs';

export function drawHeadwearArtwork(c,h,d,id,p,time=0){
 if(id==='olthoi_helm')return paintHeadwear(c,Math.round(h.x),Math.round(h.y),'olthoi-helm:'+d,(pen,x,y)=>drawOlthoiHelm(pen,{x,y},d));
 if(id==='vixen_cowl')return paintHeadwear(c,Math.round(h.x),Math.round(h.y),'vixen-cowl:'+d,(pen,x,y)=>drawVixenCowl(pen,{x,y},d));
 if(id==='bunny_costume'){drawBunnyCostume(c,h,d,time);return true;}
 // The crown draws animated particles independently of its solid artwork.
 if(drawCrownHeadwear(c,h,d,id,p,time))return true;
 const ember=id==='jack_o_lantern'&&Math.sin(time*11)>0;
 return paintHeadwear(c,Math.round(h.x),Math.round(h.y),JSON.stringify(['worn',id,d,p,ember]),(pen,x,y)=>
   drawNeffBeanie(pen,{x,y},d,id,p)||drawClothHeadwear(pen,{x,y},d,id,p,time)||drawMaskHeadwear(pen,{x,y},d,id,p,time));
}

export function drawHeadwearIcon(c,id,p){
 return paintHeadwear(c,0,0,JSON.stringify(['icon',id,p]),pen=>
   paintNeffBeanieIcon(pen,id,24)||drawClothHeadwearIcon(pen,id,p)||drawCrownHeadwearIcon(pen,id,p)||drawMaskHeadwearIcon(pen,id,p));
}
