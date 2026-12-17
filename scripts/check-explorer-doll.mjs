import {Doll} from '../test-output/scale-site/dist/doll.js';
import fs from 'node:fs';
const fits=JSON.parse(fs.readFileSync('test-output/scale-site/dist/capture.json')).dolls;
let overlap=0,peak=0,back=0,bends=0,inverted=0,steps=0,deep=0;
for(const fit of Object.values(fits))for(let view=0;view<8;view++)for(const tile of [5,9,3,7]){
 const s=new Doll(fit,null,view);
 const held=s.bodies.find(b=>b.tile===tile);
 s.grab(held.x,held.y);
 for(let i=0;i<360;i++){
   if(i===270)s.release();
   if(i<270)s.move(96+Math.sin(i*.038)*53,28+Math.sin(i*.055)*12);
   const before=s.joints.map(j=>j.b.a-j.parent.a);
   s.tick();steps++;
   if(Math.cos(s.torso.a)<-.6)inverted++;
   for(const [n,j] of s.joints.entries()){
     const b=j.b,k=b.tile;
     peak=Math.max(peak,Math.abs(b.a-j.parent.a-before[n]));
     if([3,7].includes(k)){
       const x=s.head.x-b.x,y=s.head.y-b.y;
       const t=Math.max(-b.h,Math.min(b.h,-x*Math.sin(b.a)+y*Math.cos(b.a)));
       let pen=s.head.r+b.r-Math.hypot(x+t*Math.sin(b.a),y-t*Math.cos(b.a));
       overlap=Math.max(overlap,pen);if(pen>2)deep++;
     }
     if([4,8].includes(k)){
       const dir=Math.sin(view*Math.PI/4+s.hipYaw);
       const knee=s.bodies.find(m=>m.tile===k+1);
       if(Math.abs(dir)>.8&&Math.abs(knee.a-b.a)>.9){
         bends++;if((b.a-s.torso.a)*Math.sign(dir)<-.32)back++;
       }
     }
   }
 }
}
console.log({steps,inverted,peakDeg:peak*180/Math.PI,overlap,deep,bends,back});
if(!inverted||peak>5.001*Math.PI/180||deep||back||!bends)throw Error('Ragdoll stress regression');
