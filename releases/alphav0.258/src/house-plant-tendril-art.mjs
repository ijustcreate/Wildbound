import {pixelPolygon} from './pixel-shapes.mjs';
import {isHouseTendrilPlant,tendrilRadius} from './house-plant-tendrils.mjs';
const ink='#20382b',dark='#375b37',green='#5f873b',bright='#a3b95b',leafLight='#b7ce72';
const v=(x,y)=>({x:Math.round(x),y:Math.round(y)});
function band(c,a,b,r1,r2,color,offset=0){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
 const p=(a,r)=>v(a.x+nx*(r+offset),a.y+ny*(r+offset));
 pixelPolygon(c,[p(a,r1),p(b,r2),p(b,-r2),p(a,-r1)],color);
}
function leaf(c,at,b,side,scale){
 const dx=b.x-at.x,dy=b.y-at.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy*side,ny=ux*side;
 const p=(a,b)=>v(at.x+(ux*a+nx*b)*scale,at.y+(uy*a+ny*b)*scale);
 pixelPolygon(c,[p(-3,0),p(1,8),p(8,12),p(11,6),p(7,1)],ink);
 pixelPolygon(c,[p(-1,0),p(2,7),p(8,10),p(9,6),p(6,2)],green);
 pixelPolygon(c,[p(1,2),p(3,7),p(8,9),p(6,5)],leafLight);
}
function drawPath(c,e,path,age=0,seed=0,scale=1,dead=false,visible=()=>true){
 if(path.length<2)return;
 let coords=path;
 if(!dead)coords=path.map((p,i)=>{if(!i)return p;const a=path[i-1],b=path[Math.min(path.length-1,i+1)],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,w=Math.sin(i*.82-age*5+seed)*1.5*Math.min(1,i/3);return v(p.x-dy/d*w,p.y+dx/d*w);});
 if(dead){
  const anchor=path[Math.floor(path.length*.5)],collapse=Math.max(.08,1-age*.74);
  coords=path.map((p,i)=>v(anchor.x+(p.x-anchor.x)*collapse+Math.cos(i*.7+age*18+seed)*Math.sin(age*Math.PI/1.25)*3,anchor.y+(p.y-anchor.y)*collapse+Math.sin(i*.9+age*20+seed)*Math.sin(age*Math.PI/1.25)*3));
 }
 const count=coords.length;
 c.save();if(dead)c.globalAlpha*=Math.max(0,1-age/1.25);
 // Ground contact shadow, tapered overlapping sections, highlight on upper
 // facet and alternating leaves. No generic outlines or noisy tile blocks.
 for(let i=1;i<count;i++){
  const a=coords[i-1],b=coords[i];if(!visible(a,24)&&!visible(b,24))continue;
  const r1=tendrilRadius(e,i-1,count)*scale,r2=tendrilRadius(e,i,count)*scale;
  band(c,{x:a.x,y:a.y+2},{x:b.x,y:b.y+2},r1+1,r2+1,'#25382c55');
 }
 for(let i=1;i<count;i++){
  const a=coords[i-1],b=coords[i];if(!visible(a,24)&&!visible(b,24))continue;
  const r1=tendrilRadius(e,i-1,count)*scale,r2=tendrilRadius(e,i,count)*scale;
  band(c,a,b,r1,r2,dead?'#685336':ink);band(c,a,b,Math.max(.7,r1-1),Math.max(.7,r2-1),dead?'#8f8051':dark);
  band(c,{x:a.x,y:a.y-.7},{x:b.x,y:b.y-.7},Math.max(.6,r1-1.7),Math.max(.6,r2-1.7),dead?'#ab965e':green);
  if(r1>2.3)band(c,{x:a.x,y:a.y-1.1},{x:b.x,y:b.y-1.1},.65,.55,dead?'#b29b70':bright);
  if(i%3===1&&i<count-1&&scale>.48)leaf(c,a,b,(i%2?1:-1),Math.min(1,r1/3)*scale);
  // Joined segments at nodes; visible segmented collar with a single pixel.
  if(i%2===0&&r1>2){c.fillStyle=dead?'#897843':'#82994e';c.fillRect(Math.round(a.x)-1,Math.round(a.y)-1,2,1);}
 }
 const tip=coords.at(-1),prev=coords.at(-2);leaf(c,prev,tip,1,.48*scale);
 if(!dead){c.fillStyle='#9db95b';c.fillRect(Math.round(tip.x)-1,Math.round(tip.y)-1,2,2);}
 c.restore();
}
export function drawHousePlantTendrils(c,g,visible){
 for(const e of g.enemies||[]){
  if(!isHouseTendrilPlant(e)||e.hp<=0||e.room||!e.houseVines)continue;
  for(const v of e.houseVines){
   if(v.path?.length>1)drawPath(c,e,v.path,g.time||0,e.id+v.id*2,1,false,visible);
   if(v.fragment?.path?.length>1){const age=v.fragment.age;drawPath(c,e,v.fragment.path,age,v.fragment.seed,Math.max(.18,1-age*.68),true,visible);}
  }
 }
}
