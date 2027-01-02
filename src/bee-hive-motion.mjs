import {vegetationWind,leafClusterMotion,vegetationWindStrength} from './vegetation-motion.mjs';
import {forestSettings} from './forest-settings.mjs';
export const HIVE_PASSAGE_SECONDS=.34;
export function markHivePassage(hive,kind){
 if(hive?.hp>0)hive.hivePassage={kind,remaining:HIVE_PASSAGE_SECONDS};
}
export function tickHivePassage(hive,dt,g){
 if(g)hive.hiveWindStrength=vegetationWindStrength(g);
 const p=hive.hivePassage;
 if(p){p.remaining=Math.max(0,p.remaining-Math.max(0,dt));if(!p.remaining)delete hive.hivePassage;}
}
export function launchBeeFromHive(bee,hive){
 bee.hiveLaunch={dx:hive.x-bee.x,dy:hive.y-bee.y,lift:(hive.hiveLift||0)+4,remaining:.24};
 markHivePassage(hive,'exit');
}
export function tickBeeHiveLaunch(bee,dt){
 const p=bee.hiveLaunch;if(p){p.remaining=Math.max(0,p.remaining-Math.max(0,dt));if(!p.remaining)delete bee.hiveLaunch;}
}
// A real crossing, with hysteresis. Neither a bee's periodic flight timer nor
// a hive's cap alone can manufacture repeated impulses.
export function noteBeeAtHive(bee,hive){
 const distance=Math.hypot(bee.x-hive.x,bee.y-hive.y);
 const at=bee.lavenderAtHive;
 if(at===undefined){bee.lavenderAtHive=distance<=6;return;}
 if(!at&&distance<=6&&!bee.hiveLaunch){bee.lavenderAtHive=true;markHivePassage(hive,'enter');}
 else if(at&&distance>13){bee.lavenderAtHive=false;if(!bee.hiveLaunch)markHivePassage(hive,'exit');}
}
export function hiveBodyMotion(hive,time){
 const hanging=hive.hp>0&&hive.hiveLift>0;
 const x=hive.hiveTreeX??hive.x,y=hive.hiveTreeY??hive.y;
 const wind=forestSettings.wind*(hive.hiveWindStrength??1),strength=wind*forestSettings.canopySway;
 const branch=hanging?leafClusterMotion(x,y,time,0,wind):{x:0,y:0};
 const sway=hanging?vegetationWind(x,y,time,strength)*.12:0;
 const p=hive.hivePassage;
 const wave=p?Math.sin(Math.PI*Math.max(0,Math.min(1,p.remaining/HIVE_PASSAGE_SECONDS))):0;
 const deformation=wave*(p?.kind==='enter'?.052:-.045);
 return {dx:hanging?Math.round(branch.x*forestSettings.canopySway):0,dy:hanging?Math.round(branch.y*forestSettings.canopySway):0,sway,sx:1+deformation,sy:1-deformation*.8};
}
