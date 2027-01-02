import {wildHomestead} from './wild-homestead-layout.mjs';
import {wildLandsSurfaceAt} from './wild-lands-world.mjs';
import {spawnBoardCardActor} from './wild-biome-spawns.mjs';
import {siegeRole} from './zombie-roles.mjs';

export const siegeSizes=[10,25,50,75,100];

// Follow the actual house footprint, including edited floor plans. Sample
// successive rings in golden-angle order so a small wave covers all sides.
export function hordeSites(g,home,total){
 const design=g.trainTest.design, floors=wildHomestead(design).floors;
 const sites=[],occupied=[...g.players,...g.enemies].filter(a=>a.hp>0);
 for(let ring=0;ring<18&&sites.length<total;ring++){
  const radius=172+ring*32;
  for(let i=0;i<100&&sites.length<total;i++){
   const a=i*2.399963+ring*.51,x=Math.round(home.x+Math.cos(a)*radius),y=Math.round(home.y+Math.sin(a)*radius);
   if(floors.some(f=>x>=f.x-24&&x<=f.x+f.w+24&&y>=f.y-24&&y<=f.y+f.h+24))continue;
   if(occupied.some(p=>(x-p.x)**2+(y-p.y)**2<36**2)||sites.some(p=>(x-p.x)**2+(y-p.y)**2<30**2))continue;
   if(wildLandsSurfaceAt(design,x,y)!=='grass'||g.blocked(x,y,14,false,false,false,0))continue;
   sites.push({x,y});
  }
 }
 return sites;
}

export function releaseZombies(g,q){
 const h=q.horde,goal=Math.min(h.total,(h.wave+1)*h.size);
 h.retry=false;
 while(h.sent<goal){
  const point=h.sites[h.sent];
  if(g.blocked(point.x,point.y,12,false,false,false,0)||g.players.some(p=>p.hp>0&&Math.hypot(p.x-point.x,p.y-point.y)<36)||
    g.enemies.some(e=>e.hp>0&&Math.hypot(e.x-point.x,e.y-point.y)<24)){
   const other=hordeSites(g,q.home,1)[0];
   if(!other){h.retry=true;h.next=q.time+1;return;}
   Object.assign(point,other);
  }
  const e=spawnBoardCardActor(g,'zombie',point,q.group,h.sent,siegeRole(h.sent,h.total));
  if(!e){h.retry=true;h.next=q.time+1;return;}
  const dx=q.home.x-e.x,dy=q.home.y-e.y,d=Math.hypot(dx,dy)||1;
  Object.assign(e,{boardCardMember:h.sent++,faceX:dx/d,faceY:dy/d,houseSiege:true,
    zombieLastSeen:{...q.home,id:q.travelers[0],remaining:45}});
 }
 h.wave++;h.next=q.time+15;
 g.message?.(q.card.name+' · Wave '+h.wave+'/'+Math.ceil(h.total/h.size)+' · '+h.sent+' of '+h.total+' arrived');
}

