import {visitingCottage,courtStructures,onCourt} from './maple-court.mjs';
import {TRAIN_SEATED_PELVIS_HEIGHT} from './train-clips.mjs';

const usable=f=>!f.destroyed&&!Object.values(f.sectionDamage||{}).some(s=>s.broken);
const inside=(p,f)=>!p.room&&p.x>f.x&&p.x<f.x+f.w&&p.y>f.y&&p.y<f.y+f.h;
const sessions=new WeakMap();
export function bathroomTarget(g,p){
 const room=visitingCottage(g,p)?.bathroom;
 if(!room||!inside(p,room)||p.ui||p.vehicleId||p.hp<=0||p.jumpHeight>0)return;
 for(const f of visitingCottage(g,p).furniture){
  if(!usable(f))continue;
  if(f.kind==='toilet'&&Math.hypot(p.x-f.x-24,p.y-f.y-12)<44)
   return {f,label:f.user!=null?'OCCUPIED':'USE TOILET'};
  if(f.kind==='shower'&&inside(p,f))return {f,label:f.running?'WATER OFF':'WATER ON'};
 }
}
export function useBathroom(g,p){
 const target=bathroomTarget(g,p);if(!target)return false;
 const {f}=target;
 if(f.kind==='shower'){
  f.running=!f.running;
  if(f.running)g.onSound?.('splash',p);
 }else if(f.user==null){
  f.user=p.id;
  sessions.set(p,{f,age:0});
  Object.assign(p,{moving:false,walking:false,attack:0,charge:0,dashTime:0,slideX:0,slideY:0});
 }
 return true;
}
export function usingToilet(g,p){
 const session=sessions.get(p);
 return session&&visitingCottage(g,p)?.furniture.includes(session.f)?session.f:null;
}
export function tickBathroom(g,dt){
 for(const p of g.players){
  const session=sessions.get(p);if(!session)continue;
  const {f}=session;
  const valid=usingToilet(g,p)&&usable(f)&&p.hp>0&&!p.room&&!p.vehicleId&&Math.hypot(p.x-f.x-24,p.y-f.y-12)<48;
  if(valid&&(session.age+=dt)<1.4)continue;
  delete f.user;sessions.delete(p);
  if(valid){f.flush=.95;g.onSound?.('poolDiveSplash',p);}
 }
 if(!onCourt(g.trainTest))return;
 for(const f of courtStructures(g.trainTest.finalGame).furniture){
  if(f.kind==='toilet'){
   if(f.user!=null&&!g.players.some(p=>p.id===f.user))delete f.user;
   if(f.flush>0)f.flush=Math.max(0,f.flush-dt);
  }
  if(f.kind!=='shower')continue;
  const occupied=g.players.some(p=>inside(p,f));
  if(!occupied||!usable(f))f.running=false;
  // Open from either side of the threshold. Never close through a player.
  const near=g.players.some(p=>!p.room&&Math.abs(p.x-f.x)<26&&p.y>f.y+30&&p.y<f.y+f.h+10);
  f.slide=Math.min(1,Math.max(0,(f.slide||0)+(near?1:-1)*dt*4));
 }
}

export function drawToiletUser(c,p,f,g,animator,size){
 const x=f.x+22,y=f.y+12-14+TRAIN_SEATED_PELVIS_HEIGHT*size/48;
 c.save();c.filter='blur(5px)';
 animator.draw(c,{...p,x,y,animationAction:'train_sit',faceX:1,faceY:0,moving:false,step:0},g.time,size);
 c.restore();
}
export function drawBathroomFront(c,f,time){
 if(!usable(f))return;
 c.save();c.translate(f.x,f.y);
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),w,h);};
 if(f.kind==='toilet'){
  if(f.flush>0)for(let i=0;i<10;i++){
   const a=f.flush*14+i*2.4,r=2+f.flush*(i%6);
   rect(i%2?'#e6ffff':'#67bfcd',22+Math.cos(a)*r,-3+Math.sin(a)*r*.7,2,2);
  }
 }else{
  const {w,h}=f;
  if(f.running)for(let i=0;i<40;i++){
   const t=(time*2.5+i*.618)%1,x=w-26+((i*13)%29-14)*t;
   rect(i%3?'#b8eafaaf':'#eaffff',x,h/2-33+t*34,1,3);
   if(t>.76)rect('#dcffff',x+3,h/2+2,3,1);
  }
  // Frosted fixed panel, parallel sliding pane, rail and brass pull.
  for(const y of [0,Math.round((1-(f.slide||0))*h/2)]){
   rect('#86caca77',0,y-37,5,h/2+36);
   rect('#36555b',0,y-37,2,h/2+36);
   rect('#d1eee2',2,y-37,1,h/2+36);
   rect('#597579',0,y+h/2-37,6,36);
   rect('#ebd196',2,y+h/2-24,3,12);
  }
  rect('#9ed8dc4a',0,h-40,w,38);
  rect('#405d61',0,h-41,w,3);rect('#d3ece2',1,h-41,w-2,1);
  rect('#3e5758',w-4,h-41,4,41);rect('#aacac4',w-3,h-40,2,39);
 }
 c.restore();
}
