import {observeBabblefishCritter} from './babblefish-emotes.mjs';
import {rigSubject} from './rig-subjects.mjs';
import {companionVisualActor} from './companion-locomotion.mjs';
import {drawSnowyOwl,OWL_RENDER_SCALE} from './snowy-owl-art.mjs';
import {ADOPTABLE_SPIDER_KINDS} from './hunter-pets.mjs';
import {drawMysteryDog,MYSTERY_DOG_SCALE} from './mystery-inc-art.mjs';
export const hunterPetRenderScale=kind=>kind==='beholder' ? .5 : ADOPTABLE_SPIDER_KINDS.includes(kind) ? .7 : 1;

export function drawHunterPet(c,pet,owner,time,size=43,{portrait=false,reflection=false,dynamicShadow=false,rainHalo=null}={}){
 if(!pet||!Number.isFinite(pet.x))return;
 const scooby=pet.kind==='scooby_doo';
 const swimming=scooby&&pet.swimming&&!portrait&&!pet.trainRide&&!(pet.jumpHeight>0);
 const rig=pet.owlVariant||scooby?null:rigSubject(pet.kind);if(!rig&&!pet.owlVariant&&!scooby)return;
 size*=hunterPetRenderScale(pet.kind);
 const birdScale=pet.owlVariant==='parrot'?.67:pet.owlVariant?OWL_RENDER_SCALE:1;
 const markerSize=size*(scooby?MYSTERY_DOG_SCALE:birdScale);
 c.save();
 if(!portrait&&!reflection&&!swimming){c.strokeStyle=owner.color||'#79c79c';c.lineWidth=1.5;c.beginPath();c.ellipse(pet.x,pet.y+2,markerSize*.34,markerSize*.14,0,0,Math.PI*2);c.stroke();}
 const height=pet.owlVariant?(pet.owlHeight||0):(pet.roostHeight||0)+(pet.jumpHeight||0)+(pet.groundHeight||0);
 if(!portrait&&!reflection&&!pet.owlVariant)observeBabblefishCritter(c,pet,{offset:size*.6+height});
 c.restore();
 const body=c=>{c.save();
 if(pet.owlVariant)drawSnowyOwl(c,pet,time,size,{reflection:reflection||dynamicShadow,rainHalo:portrait?null:rainHalo});
 else if(scooby){
  c.translate(pet.x,pet.y-height);
  if(pet.hp<=0)c.globalAlpha=.6;
  const ownerDistance=pet.trainRide?0:Math.hypot(pet.x-owner.x,pet.y-owner.y);
  drawMysteryDog(c,{...pet,swimming,x:0,y:0},time,size,{ownerDistance});
 }
 else{
 c.translate(pet.x,pet.y-height);c.scale(size/48,size/48);
 if(pet.hp<=0){c.globalAlpha=.6;c.rotate(Math.PI/2);}
 const actor=companionVisualActor({...pet,x:0,y:0,animationAction:pet.hp<=0?'idle':pet.animationAction},rig.data);
 const pose=rig.draw(c,actor,time,rig.data);
 // Reuse the exact walking/hurt/bite pose, not a second idle pose sample.
 if(pet.kind!=='beholder'){
 const chest=pose.chest||pose.head,joint=pose.neck||pose.head;
 const neck={x:chest.x*.7+joint.x*.3,y:chest.y*.7+joint.y*.3};
 neck.y+=pet.kind==='bat'?0:Math.max(0,pet.faceY||0)*7;
 c.strokeStyle=pet.collar||owner.color;c.lineWidth=1.5;c.beginPath();c.ellipse(neck.x,neck.y,pet.kind==='bat'?3:5,1.3,0,0,Math.PI*2);c.stroke();
 }
 }
 c.restore();};
 if(rainHalo&&!portrait&&!pet.owlVariant)rainHalo.paintRainActor(c,pet,size,body);else body(c);
 if(portrait||reflection)return;
 c.save();c.font='6px sans-serif';c.textAlign='center';c.fillStyle=owner.color||'#daedba';
 c.fillText(pet.hp<=0?`${pet.name} · REVIVE ${Math.ceil(pet.downedRemaining??60)}s`:pet.name,pet.x,pet.y+15);
 if(pet.hp<=0){c.fillStyle='#ffe4a5';c.fillRect(pet.x-12,pet.y+18,24*Math.min(1,(pet.revive||0)/1.6),2);}
 if(pet.heartTime>0){c.font='14px sans-serif';c.fillStyle='#ff9eaf';c.fillText('♥',pet.x,pet.y-height-35);}
 c.restore();
}
