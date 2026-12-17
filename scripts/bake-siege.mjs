// Run source Electron with --mute-audio --gameplay-fps-test --bake-siege.
import {Animator,siegeArtKey} from '../src/animation.mjs';
import {directionVector} from '../src/player-motion.mjs';
import {zombieMotion} from '../src/zombie-motion.mjs';
import {ZOMBIE_VARIANTS} from '../src/zombie-roles.mjs';
import {loadHumanoidArt} from '../src/humanoid-hd.mjs';

export async function bake(){
 await window.wildboundBoot.ready;
 await loadHumanoidArt();
 const animator=new Animator(window.wildboundPolishTest.assets);
 animator.bakingSiege=true;
 const images={},meta={key:siegeArtKey(),sheets:{}};
 for(const variant of [...ZOMBIE_VARIANTS,'runner']){
  for(const action of ['idle',variant==='runner'&&zombieMotion.clips.run?'run':'walk','claw']){
   const length=zombieMotion.clips[action].length;
   const sheet=document.createElement('canvas');
   sheet.width=128*8;sheet.height=160*length;
   const pen=sheet.getContext('2d');pen.imageSmoothingEnabled=false;
   for(let frame=0;frame<length;frame++)for(let i=0;i<8;i++){
    const [faceX,faceY]=directionVector(i);
    const actor={kind:'zombie',houseSiege:true,zombieVariant:variant,x:0,y:0,hp:80,faceX,faceY,animationAction:action,playerFrame:frame};
    pen.drawImage(animator.zombieStamp(actor,0,43).image,i*128,frame*160,128,160);
   }
   const name=variant+'-'+action;
   images[name]=sheet.toDataURL();meta.sheets[name]=length;
  }
 }
 if(meta.key!==siegeArtKey())throw Error('Rig changed during bake');
 return {images,meta};
}
