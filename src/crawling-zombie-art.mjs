import {defaultMurkWolfMotion,murkWolfFrame} from './murk-wolf-motion.mjs';
import {poseAt,projectPoint,facingIndex,ellipse} from './player-motion.mjs';
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
export const defaultCrawlingZombieMotion=()=>{const m=defaultMurkWolfMotion();m.name='Crawling Zombie / native quadruped human';m.type='crawling_zombie';m.palette={skin:'#899a77',skinLight:'#b3bb91',skinDark:'#455b4e',cloth:'#656274',clothLight:'#827b87',clothDark:'#3f3e50',pants:'#5d574d',pantsLight:'#827766',ink:'#2a3032',hair:'#494b40',eye:'#dce38e'};m.shape={...m.shape};return m;};
export const crawlingZombieMotion=defaultCrawlingZombieMotion();
export function replaceCrawlingZombieMotion(model){if(!model?.joints?.frontPawL||!model?.clips?.run)throw Error('Invalid crawling zombie');Object.assign(crawlingZombieMotion,structuredClone(model));}
export function crawlingZombieAction(a){if(a.hp<=0)return 'death';if(a.flash>0||a.hit>0)return 'hurt';if(a.zombieWindup>0)return 'windup';if(a.attack>0||a.controlledAttack)return 'bite';return a.animationAction&&crawlingZombieMotion.clips[a.animationAction]?a.animationAction:a.moving?(a.walking?'walk':'run'):'idle';}
export function crawlingZombiePose(a,time,m=crawlingZombieMotion){const action=crawlingZombieAction(a),clip=m.clips[action]||m.clips.idle,frame=a.zombieWindup>0?(1-a.zombieWindup/(a.zombieWindupDuration||.65))*(clip.length-1):a.attack>0?(1-a.attack/.4)*(clip.length-1):murkWolfFrame({...a,animationAction:action,playerFrame:a.moving&&!a.attack&&!a.zombieWindup&&['walk','run'].includes(action)?(a.step||0)/(.13*38)*clip.length:a.playerFrame},time,m);return poseAt(m,action,frame);}
export function drawCrawlingZombie(c,a,time,m=crawlingZombieMotion,supplied=null){
 const pose=supplied||crawlingZombiePose(a,time,m),d=facingIndex(a.faceX,a.faceY),pal=m.palette,p=Object.fromEntries(Object.entries(pose).map(([k,v])=>[k,projectPoint(v,d)])),jobs=[];
 const near=(s)=>s*Math.sin(d*Math.PI/4)>0,back=d>=3&&d<=5;
 const line=(a,b,w,color)=>pixelLine(c,a,b,color,w),at=(p,x,y)=>({x:p.x+x,y:p.y+y}),mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 const joint=(a,b,w,fill,light)=>{line(a,b,w+1.4,pal.ink);line(a,b,w,fill);line(at(a,-.5,-.5),at(b,-.5,-.5),Math.max(1,w*.34),light);};
 for(const [side,s]of [['L',-1],['R',1]]){
  const sh=p['shoulder'+side],el=p['elbow'+side],hand=p['frontPaw'+side],hip=p['hip'+side],knee=p['knee'+side],hock=p['hock'+side],foot=p['rearPaw'+side];
  jobs.push({depth:near(s)?3:-3,draw(){joint(hip,knee,5,pal.pants,pal.pantsLight);joint(knee,hock,4,pal.pants,pal.pantsLight);joint(hock,foot,3,pal.skinDark,pal.skin);ellipse(c,foot.x,foot.y,3.2,1.65,pal.ink);ellipse(c,foot.x,foot.y-.5,2.8,1.15,pal.pantsLight);joint(sh,el,5,pal.cloth,pal.clothLight);joint(el,hand,3.8,pal.skin,pal.skinLight);ellipse(c,hand.x,hand.y,3.2,2,pal.ink);ellipse(c,hand.x,hand.y,2.6,1.4,pal.skin);for(let n=-1;n<=1;n++){line(at(hand,n*1.7,0),at(hand,n*2.1,2.7-Math.abs(n)*.6),1,pal.skinLight);}}});
 }
 jobs.push({depth:0,draw(){joint(p.pelvis,p.chest,10,pal.cloth,pal.clothLight);ellipse(c,p.pelvis.x,p.pelvis.y,5,4.2,pal.pants);for(let i=0;i<3;i++){const q=mix(p.chest,p.pelvis,.25+i*.16);line(at(q,-3,0),at(q,3,2),1,pal.clothDark);}joint(p.chest,p.neck,5.5,pal.skinDark,pal.skin);}});
 jobs.push({depth:5,draw(){const h=p.head,profile=d===2||d===6,sign=d===2?-1:d===6?1:Math.sign(Math.sin(d*Math.PI/4))*-1;ellipse(c,h.x,h.y,5.6,5.9,pal.ink);ellipse(c,h.x,h.y-.65,4.7,5.1,pal.skin);ellipse(c,h.x-.6,h.y-2.4,4.2,2.8,pal.hair);if(!back){const x=h.x+sign*1.8;ellipse(c,x,h.y+2.5,3.5,2.6,pal.skinDark);c.fillStyle=pal.eye;c.fillRect(Math.round(x)-2,Math.round(h.y)-1,profile?2:1,1);if(!profile)c.fillRect(Math.round(x)+2,Math.round(h.y)-1,1,1);line({x:x-2,y:h.y+2.5},{x:x+2,y:h.y+2.5},1.3,pal.ink);c.fillStyle='#b7b29b';c.fillRect(Math.round(x),Math.round(h.y+2),1,1);}else{line(at(h,-2,1),at(h,2,2),1,pal.hair);}}});
 jobs.sort((a,b)=>a.depth-b.depth).forEach(j=>j.draw());return p;
}
