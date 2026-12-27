import {raster,box} from './sister-pixels.mjs';

// Paint the exact locked attack footprint on the floor pixel grid. Reuse it
// through the windup. The solid hot edge marks the active strike.
const threats=new WeakMap();
export function drawSisterTell(c,e){
 const m=e.ventressMove;
 if(!m||e.hp<=0)return;
 const active=m.age>=m.tell,r=m.reach+2;
 let cached=threats.get(m);
 if(!cached||cached.active!==active){
  const pen=raster(2*r+1,2*r+1);
  const arc=m.halfAngle||0,cos=Math.cos(arc);
  const within=(x,y,inset)=>{
   const along=x*m.fx+y*m.fy,side=Math.abs(x*m.fy-y*m.fx);
   if(m.style==='lunge')return along>=inset&&along<=m.reach-inset&&side<=m.width-inset;
   const d=Math.hypot(x,y);
   return d<=m.reach-inset&&(arc===Math.PI||along>=d*cos+inset);
  };
  for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){
   if(!within(x,y,0))continue;
   const rim=!within(x,y,active?2:1);
   const dash=(Math.abs(x)+2*Math.abs(y))%12<5;
   box(pen,x+r,y+r,1,1,rim?(active?'#fff2aa':dash?'#ffdfc1':'#ed795d'):
    active?'#ff666f74':(x+y)%7===0?'#ff7f754d':'#df434241');
  }
  cached={active,image:pen.canvas};threats.set(m,cached);
 }
 c.drawImage(cached.image,Math.round(m.x)-r,Math.round(m.y)-r);
}
