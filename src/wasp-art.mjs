import {projectPoint,facingIndex} from './player-motion.mjs';
import {pixelLine,pixelPolygon,pixelVolume} from './pixel-shapes.mjs';
import {paintWildEye} from './night-wildlife.mjs';
// Same native articulated insect plan as the bee (two wing pairs, six
// attached legs, three body masses), refit as a long narrow-waisted wasp.
const cache=new Map(),yellow={body:'#dcae42',shade:'#957027',light:'#f7d76b',outline:'#302d26'},dark={body:'#35332c',shade:'#1c2224',light:'#665746',outline:'#202327'};
const stripe={key:'wasp-ochre-black-band-v1',material:(_x,y)=>Math.floor((y+1)*5)%2===0?dark:null};
export function drawWaspPose(c,a,time){
 const d=facingIndex(a.faceX,a.faceY),p=v=>projectPoint(v,d),dead=a.hp<=0,sting=a.attack>0||a.state==='sting'||a.speciesCombat?.phase==='active',flap=Math.floor((time*26+(a.id||0)*.17)%4);
 const near=Math.sin(d*Math.PI/4)>=0?1:-1;
 const wing=side=>{
  if(dead)return;const spread=[16,21,14,10][flap],lift=[1,8,1,-4][flap];
  for(let i=1;i>=0;i--){
   const root=[side*2.2,4-i*3,12],tip=[side*spread*(i?.68:1),i?-10:6,12+lift*(i?.7:1)],middle=[side*spread*.65,i?-8:2,12+lift*.72],end=[side*spread*.7,i?-13:-5,10+lift*.55];
   c.save();c.globalAlpha*=.83;
   pixelPolygon(c,[root,middle,tip,end].map(p),'#88aeb1');
   pixelPolygon(c,[root,middle,tip].map(p),'#d6e2cf');
   pixelLine(c,p(root),p(tip),'#b9d3cb',1);pixelLine(c,p(root),p(end),'#608c96',1);c.restore();
  }
 };
 wing(-near);
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const swing=dead?0:Math.sin(time*9+i*1.5+side)*1.2,r=[side*2.4,6-i*3,8],k=[side*(7+i*.55),6-i*6+swing,4],f=[side*(dead?5:10+i*.65),7-i*7+swing,dead?2:1.2];
  pixelLine(c,p(r),p(k),dark.outline,2);pixelLine(c,p(r),p(k),yellow.shade,1);pixelLine(c,p(k),p(f),dark.body,1.4);
 }
 const thorax=[0,4,10],abdomen=[0,-8,sting?6:9],tip=[0,-18,sting?1.5:7.2];
 // Slender petiole connects the larger tapered abdomen to its thorax.
 pixelLine(c,p([0,1,9]),p([0,-5,8]),dark.outline,3);pixelLine(c,p([0,1,9]),p([0,-5,8]),yellow.shade,1.3);
 pixelVolume(c,abdomen,4.5,8.7,3.6,d,yellow,stripe);
 pixelVolume(c,[0,-14.1,sting?4.6:8.1],2.4,4,2.5,d,dark);
 pixelLine(c,p([0,-16,sting?3:7]),p(tip),dark.outline,sting?2:1);
 const paintThorax=()=>pixelVolume(c,thorax,3.8,5.2,3.7,d,dark,{key:'wasp-thorax-bars',material:(x,y)=>y>.15||Math.abs(x)>.65?yellow:null});
 // Rear diagonals show the thorax surface between the wing roots.
 if(d===3||d===5){wing(near);paintThorax();}else{paintThorax();wing(near);}
 pixelVolume(c,[0,10,9.3],3.5,3.1,3,d,yellow);
 for(const side of [-1,1]){
  const eye=p([side*2.65,11.7,10.5]);if(![3,4,5].includes(d)&&(d!==2||side<0)&&(d!==6||side>0)){c.fillStyle=dark.shade;c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,3,2);c.fillStyle='#e6d79f';c.fillRect(Math.round(eye.x)-1,Math.round(eye.y)-1,1,1);if(a.nightWildEyes)paintWildEye(c,a,eye.x,eye.y);}
  const base=[side*1.5,12,11],joint=[side*3,15,12.3],end=[side*5,18,dead?8:12.4+Math.sin(time*5+side)*.4];pixelLine(c,p(base),p(joint),dark.outline,1.3);pixelLine(c,p(joint),p(end),dark.body,1);
 }
}
export function drawWasp(c,a,time,size=34){
 const d=facingIndex(a.faceX,a.faceY),flap=Math.floor((time*26+(a.id||0)*.17)%4),sting=a.attack>0||a.state==='sting'||a.speciesCombat?.phase==='active',dead=a.hp<=0,key=[d,flap,sting,dead,!!a.nightWildEyes].join(':');let image=cache.get(key);
 if(!image&&globalThis.document){image=document.createElement('canvas');image.width=image.height=80;const ctx=image.getContext('2d');ctx.translate(40,40);drawWaspPose(ctx,{...a,id:0},flap/26);if(cache.size>=128)cache.delete(cache.keys().next().value);cache.set(key,image);}
 const bob=dead?0:Math.round(Math.sin(time*7+(a.id||0))*1.6);
 c.save();c.imageSmoothingEnabled=false;if(image)c.drawImage(image,Math.round(a.x-size*5/6),Math.round(a.y-size*5/6-9+bob),size*5/3,size*5/3);
 else{c.translate(a.x,a.y-9+bob);c.scale(size/48,size/48);drawWaspPose(c,a,time);}c.restore();
}
