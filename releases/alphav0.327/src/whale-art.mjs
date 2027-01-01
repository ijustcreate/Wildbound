import {flooFireTint} from './digital-floo.mjs';
import {nativeLadder,nativeBelly,nativeBoat,nativeCabin,nativeBoatFront} from './whale-native-area.mjs';
import {bellyWaterEffects,bellyLightParticles} from './whale-generated-art.mjs';
import {whaleTide,whalePrompt,WHALE_ROOM,whaleResidentActor,whaleTime,whaleShadowPose} from './whale.mjs';
import {r,line,oval} from './whale-scene-art.mjs';
import {drawSwimmer} from './swim-render.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {cameraSettings} from './multiplayer-camera.mjs';
import {withWhaleBoat,whaleInflow} from './whale-fluid.mjs';
import {drawWhaleWaterSurface,drawWhaleInflow,drawWhaleWake,drawWhaleReflections,drawWhaleDrips} from './whale-water-art.mjs';
import {drawWhaleLining,drawLiningGlints} from './whale-chamber-detail.mjs';
import {drawFishingLine,drawFishingSchool,drawFishingResult,drawFishingHud,fishingPromptLabel,fishingFeedbackLabel,fishingPole} from './water-fishing.mjs';
import {cabinPoint,withCabinProjection} from './wayfarer-cutaway.mjs';
export {drawOceanWhale} from './ocean-whale-art.mjs';
const roomSurfaces=new WeakMap();
function sceneActors(c,g,p,animator,time,bob){
 const actors=g.players.filter(q=>q.room===WHALE_ROOM&&!!q.whaleCabin===!!p.whaleCabin).map(q=>({player:q,actor:{...q,x:q.roomX,y:q.roomY,room:null}}));
 if(p.whaleCabin){const actor=whaleResidentActor(g,p);actors.push({actor});}
 actors.sort((a,b)=>a.actor.y-b.actor.y);
 for(const {player:q,actor:a} of actors){
  if(p.whaleCabin)Object.assign(a,cabinPoint(a.x,a.y));
  if(q?.whaleClimb){a.faceX=0;a.faceY=-1;a.moving=true;a.swimming=false;a.step=(q.whaleClimb.age||0)*9;a.interactAnimation=.2;}
  if(q?.waterFishing){a.moving=false;}
  const paint=()=>{if(q&&!q.whaleDeck&&!q.whaleClimb){
   drawSwimmer(c,{...a,swimming:true,attack:0},time,pose=>animator?.draw(c,pose,time,43));
   for(const side of [-1,1]){const wave=Math.sin(time*4+side)*2;line(c,'#9cbcb0aa',a.x+side*7,a.y+2,a.x+side*(16+wave),a.y,1);}
  }else{animator?.drawPlayerShadow?.(c,a,time,43);animator?.draw(c,a,time,43);}
  };
  if(q&&!p.whaleCabin&&fishingPole(q))drawFishingSchool(c,g,q,{whale:true});
  if(q&&!p.whaleCabin)drawFishingLine(c,q,time,{whale:true,layer:'back'});
  if(p.whaleCabin)withWhaleBoat(c,time,paint);
  else if(!q||q.whaleDeck||q.whaleClimb)withWhaleBoat(c,time,paint);else paint();
  if(q&&!p.whaleCabin){drawFishingLine(c,q,time,{whale:true,layer:'front'});drawFishingResult(c,g,q,{whale:true});}
 }
}
function hud(c,g,p,w,h,time,tide){
 const compact=w<440;
 r(c,12,12,compact?Math.max(120,w-161):230,36,'#111b22e8');r(c,12,12,2,36,'#9b8256');
 c.textAlign='left';c.font='bold 11px system-ui';c.fillStyle='#ddceaa';c.fillText('THE WAYFARER',23,27);
 c.font='10px system-ui';c.fillStyle='#91aaa5';c.fillText(p.whaleCabin?'Marlow’s cabin · sheltered':'Inside the whale',23,41);
 const phase=((time%38)+38)%38,seconds=Math.ceil(phase<27?27-phase:65-phase),bar=Math.round(Math.min(1,phase/27)*94);
 r(c,w-137,12,125,36,'#111b22e8');r(c,w-125,38,99,2,'#354b4d');r(c,w-125,38,tide.surge?99:bar,2,tide.warning?'#dba16c':tide.surge?'#a3d4c2':'#678c82');
 c.fillStyle=tide.warning?'#f0b37b':tide.surge?'#bedacb':'#97b8ac';c.font='10px system-ui';
 c.fillText(tide.warning?'Surge in '+seconds+'s':tide.surge?'RUSHING TIDE →':'Next surge · '+seconds+'s',w-125,28);
 if(tide.warning&&!p.whaleDeck){r(c,w/2-144,57,288,24,'#392c25e8');c.textAlign='center';c.fillStyle='#ebc48a';c.fillText('The whale draws a breath. Reach the ladder!',w/2,73);}
 const prompt=whalePrompt(p),use=actionInputLabel(g,p,'interact');
 let text=prompt?use+' · '+prompt.toLowerCase():'';
 if(p.whaleClimb)text='Climbing '+(p.whaleClimb.up?'aboard…':'down…');
 if(p.waterFishing)text=fishingPromptLabel(g,p);
 else text=fishingFeedbackLabel(g,p)||text;
 if(p.whaleEscapeSequence)text='Pepper smoke curls up the chimney…';
 if(p.whaleFall)text='The current pulls you into darkness…';
 if(text){c.font='12px system-ui';const width=Math.min(w-24,Math.max(150,c.measureText(text).width+28));r(c,w/2-width/2,h-39,width,26,'#101e25ed');c.textAlign='center';c.fillStyle='#e4d4ae';c.fillText(text,w/2,h-22,w-40);}
 if(!prompt&&!p.whaleDeck&&!p.whaleFall){c.textAlign='right';c.font='10px system-ui';c.fillStyle='#b3c1ac';c.fillText('Rear drop →',w-20,h-20);}
}
export function drawWhaleRoom(out,g,p,animator,view={width:640,height:480}){
 const {width:w=640,height:h=480}=view,time=whaleTime(g),tide=whaleTide(time),reduced=cameraSettings().reducedMotion;
 const paintTime=reduced?0:time,bob=0;
 let surface=roomSurfaces.get(out);if(!surface){surface=document.createElement('canvas');surface.width=960;surface.height=600;roomSurfaces.set(out,surface);}
 const c=surface.getContext('2d');c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
 // The lining expands around the chamber as the whale breathes.
 c.save();c.translate(480,300);const breath=reduced?0:(1-Math.cos(time*.84))*.009+whaleInflow(time)*.012;
 c.scale(1+breath,1+breath*1.5);c.translate(-480,-300);nativeBelly(c);drawWhaleLining(c);drawLiningGlints(c,paintTime);c.restore();
 drawWhaleWaterSurface(c,paintTime);
 bellyWaterEffects(c,paintTime,tide);
 drawWhaleReflections(c,paintTime);
 drawWhaleInflow(c,time,paintTime);
 drawWhaleDrips(c,paintTime);
 if(!p.whaleCabin)drawWhaleWake(c,paintTime);
 if(p.whaleCabin){nativeBoat(c,paintTime,true,!!(g.trainTest||g).whaleBarrelSearched);nativeBoatFront(c,paintTime);c.fillStyle='#101b203b';c.fillRect(0,0,960,600);withWhaleBoat(c,paintTime,()=>withCabinProjection(c,()=>nativeCabin(c,paintTime,p,flooFireTint(g,'whale-boat')==='blue'?'blue':false)));}
 else nativeBoat(c,paintTime,false,!!(g.trainTest||g).whaleBarrelSearched);
 if(!p.whaleCabin)nativeLadder(c,paintTime);
 sceneActors(c,g,p,animator,paintTime,bob);
 if(!p.whaleCabin)nativeBoatFront(c,paintTime);
 if(!p.whaleCabin)drawWhaleWake(c,paintTime,true);
 bellyLightParticles(c,paintTime,{inside:p.whaleCabin,fire:p.field?.whaleFire});
 if(p.whaleEscapeSequence){const age=p.whaleEscapeSequence.age;for(let i=0;i<12;i++){const phase=(age*.4+i*.13)%1;oval(c,440+phase*35+Math.sin(i)*12,225-phase*105,4+phase*15,3+phase*10,'#d0c5a725');}}
 const zoom=p.whaleCabin?Math.min(w/470,h/365):view.fullScreen?Math.max(w/(p.whaleDeck?865:960),h/(p.whaleDeck?540:600)):Math.min(w/960,h/600);
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const half=w/(2*zoom),lead=p.roomX*.55+500*.45;
 const focus=clamp(lead,p.roomX-half*.72,p.roomX+half*.72);
 const cx=view.fullScreen&&!p.whaleCabin?clamp(focus,half,960-half):view.overview?480:p.whaleCabin?601:480;
 const cy=view.fullScreen&&!p.whaleCabin?clamp(p.roomY,h/(2*zoom),600-h/(2*zoom)):p.whaleCabin?303:300;
 const shake=!reduced&&p.whaleEscapeSequence?Math.sin(time*25)*Math.min(3,p.whaleEscapeSequence.age):0;
 out.save();out.imageSmoothingEnabled=false;r(out,0,0,w,h,'#101821');out.save();
 out.translate(w/2,h/2);out.rotate(reduced?0:Math.sin(time*.61)*.008+Math.sin(time*.97)*.003);out.scale(1.025,1.025);out.translate(-w/2,-h/2);
 out.translate(Math.round(w/2-cx*zoom+shake),Math.round(h/2-cy*zoom));out.scale(zoom,zoom);out.drawImage(surface,0,0);out.restore();
 hud(out,g,p,w,h,time,tide);drawFishingHud(out,g,p,w,h,{whale:true,camera:{x:cx,zoom}});
 const fade=Math.max(p.whaleFade||0,p.whaleFall?Math.min(1,p.whaleFall.age/1.1):0,p.whaleEscapeSequence?Math.max(0,(p.whaleEscapeSequence.age-2)/.9):0);
 if(fade>0){out.globalAlpha=fade;r(out,0,0,w,h,'#090f18');}
 out.restore();
}
export function drawWhaleTransition(c,g,w,h,ownerIds){
 const players=(g.players||[]).filter(p=>!ownerIds?.length||ownerIds.includes(p.id));
 const alpha=Math.max(0,...players.map(p=>p.room?0:Math.max(p.whaleFade||0,Math.max(0,Math.min(1,(whaleShadowPose(p.whaleHunt).breachAge-.80)/.32)))));
 if(alpha>0){c.save();c.globalAlpha=alpha;r(c,0,0,w,h,'#090f18');c.restore();}
}
