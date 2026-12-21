import {nativeLadder,nativeBelly,nativeBoat,nativeCabin,nativeBoatFront} from './whale-native-area.mjs';
import {bellyWaterEffects,bellyLightParticles} from './whale-generated-art.mjs';
import {whaleTide,whalePrompt,WHALE_ROOM,whaleResidentActor,whaleTime} from './whale.mjs';
import {r,line,oval,boatBob} from './whale-scene-art.mjs';
import {drawSwimmer} from './swim-render.mjs';
import {actionInputLabel} from './action-prompts.mjs';
import {cameraSettings} from './multiplayer-camera.mjs';
export {drawOceanWhale} from './ocean-whale-art.mjs';
const roomSurfaces=new WeakMap();
function drawFishing(c,p,time){
 const cast=p.whaleFishing;if(!cast)return;
 const x=p.roomX,y=p.roomY,age=time-cast.at,bite=age>=2.4;
 const tip={x:x+19,y:y-35},bob={x:x+33,y:y+90+Math.sin(time*3)*2};
 line(c,'#362e27',x+5,y-19,tip.x,tip.y,3);line(c,'#b9a172',x+5,y-20,tip.x,tip.y,1);
 line(c,'#aec2ae88',tip.x,tip.y,bob.x,bob.y,1);oval(c,bob.x,bob.y+2,7,2,'#95c3b766');
 r(c,bob.x-1,bob.y-(bite?Math.sin(time*19)*3:0),3,4,'#c78350');r(c,bob.x-1,bob.y-1,3,1,'#e3d9a7');
}
function sceneActors(c,g,p,animator,time,bob){
 const actors=g.players.filter(q=>q.room===WHALE_ROOM&&!!q.whaleCabin===!!p.whaleCabin).map(q=>({player:q,actor:{...q,x:q.roomX,y:q.roomY+(q.whaleDeck?bob:0),room:null}}));
 if(p.whaleCabin){const actor=whaleResidentActor(g,p);actor.y+=bob;actors.push({actor});}
 actors.sort((a,b)=>a.actor.y-b.actor.y);
 for(const {player:q,actor:a} of actors){
  if(q?.whaleClimb){a.faceX=0;a.faceY=-1;a.moving=true;a.swimming=false;a.step=(q.whaleClimb.age||0)*9;a.interactAnimation=.2;}
  if(q?.whaleFishing){a.faceX=.35;a.faceY=1;a.moving=false;a.equipment={...a.equipment,hand1:null,hand2:null};}
  if(q&&!q.whaleDeck&&!q.whaleClimb){
   drawSwimmer(c,{...a,swimming:true,attack:0},time,pose=>animator?.draw(c,pose,time,48));
   for(const side of [-1,1]){const wave=Math.sin(time*4+side)*2;line(c,'#9cbcb0aa',a.x+side*7,a.y+2,a.x+side*(16+wave),a.y,1);}
  }else{animator?.drawPlayerShadow?.(c,a,time,48);animator?.draw(c,a,time,48);}
  if(q)drawFishing(c,q,whaleTime(g));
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
 if(p.whaleFishing)text=time-p.whaleFishing.at>=2.4?use+' · Bite! Reel it in':use+' · Waiting for a bite…';
 if(p.whaleEscapeSequence)text='Pepper smoke curls up the chimney…';
 if(p.whaleFall)text='The current pulls you into darkness…';
 if(text){c.font='12px system-ui';const width=Math.min(w-24,Math.max(150,c.measureText(text).width+28));r(c,w/2-width/2,h-39,width,26,'#101e25ed');c.textAlign='center';c.fillStyle='#e4d4ae';c.fillText(text,w/2,h-22,w-40);}
 if(!prompt&&!p.whaleDeck&&!p.whaleFall){c.textAlign='right';c.font='10px system-ui';c.fillStyle='#b3c1ac';c.fillText('Rear drop →',w-20,h-20);}
}
export function drawWhaleRoom(out,g,p,animator,view={width:640,height:480}){
 const {width:w=640,height:h=480}=view,time=whaleTime(g),tide=whaleTide(time),reduced=cameraSettings().reducedMotion;
 const paintTime=reduced?0:time,bob=reduced||p.whaleCabin?0:boatBob(time);
 let surface=roomSurfaces.get(out);if(!surface){surface=document.createElement('canvas');surface.width=960;surface.height=600;roomSurfaces.set(out,surface);}
 const c=surface.getContext('2d');c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=false;
 nativeBelly(c);
 bellyWaterEffects(c,paintTime,tide);
 if(p.whaleCabin){c.fillStyle='#101b20c4';c.fillRect(0,0,960,600);nativeCabin(c,paintTime,p);}
 else nativeBoat(c,paintTime);
 if(!p.whaleCabin)nativeLadder(c,paintTime);
 sceneActors(c,g,p,animator,paintTime,bob);
 if(!p.whaleCabin)nativeBoatFront(c,paintTime);
 bellyLightParticles(c,paintTime,{inside:p.whaleCabin,fire:p.field?.whaleFire});
 if(p.whaleEscapeSequence){const age=p.whaleEscapeSequence.age;for(let i=0;i<12;i++){const phase=(age*.4+i*.13)%1;oval(c,440+phase*35+Math.sin(i)*12,225-phase*105,4+phase*15,3+phase*10,'#d0c5a725');}}
 const zoom=view.overview?Math.min(w/960,h/600):Math.min(w/(p.whaleCabin?330:960),h/(p.whaleCabin?255:600));
 const cx=view.overview?480:p.whaleCabin?440:480,cy=p.whaleCabin?250:300;
 const shake=!reduced&&p.whaleEscapeSequence?Math.sin(time*25)*Math.min(3,p.whaleEscapeSequence.age):0;
 out.save();out.imageSmoothingEnabled=false;r(out,0,0,w,h,'#101821');out.save();out.translate(Math.round(w/2-cx*zoom+shake),Math.round(h/2-cy*zoom));out.scale(zoom,zoom);out.drawImage(surface,0,0);out.restore();
 hud(out,g,p,w,h,time,tide);
 const fade=Math.max(p.whaleFade||0,p.whaleFall?Math.min(1,p.whaleFall.age/1.1):0,p.whaleEscapeSequence?Math.max(0,(p.whaleEscapeSequence.age-2)/.9):0);
 if(fade>0){out.globalAlpha=fade;r(out,0,0,w,h,'#090f18');}
 out.restore();
}
export function drawWhaleTransition(c,g,w,h,ownerIds){
 const players=(g.players||[]).filter(p=>!ownerIds?.length||ownerIds.includes(p.id));
 const alpha=Math.max(0,...players.map(p=>p.room?0:Math.max(p.whaleFade||0,Math.min(1,((p.whaleHunt?.age||0)-17)*1.1))));
 if(alpha>0){c.save();c.globalAlpha=alpha;r(c,0,0,w,h,'#090f18');c.restore();}
}
