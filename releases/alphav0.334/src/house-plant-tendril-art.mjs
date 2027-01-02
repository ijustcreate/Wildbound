import {roundedVinePolyline,curveScratch,deformVineCurve,ribbonScratch,prepareVineRibbon,paintVineRibbon} from './rounded-vine-art.mjs';
const vineCurves=new WeakMap();
import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {isHouseTendrilPlant,tendrilRadius} from './house-plant-tendrils.mjs';
const ink='#20382b',dark='#375b37',green='#5f873b',bright='#a3b95b',leafLight='#b7ce72';
const v=(x,y)=>({x:Math.round(x),y:Math.round(y)});
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
export function vineFragmentPalette(age){
 const t=Math.max(0,Math.min(1,(age-.2)/.8)),u=t*t*(3-2*t);
 return {ink:mix(ink,'#493628',u),dark:mix(dark,'#69513a',u),green:mix(green,'#997c49',u),bright:mix(bright,'#bda477',u),leafLight:mix(leafLight,'#cab182',u),node:mix('#82994e','#917749',u)};
}
const liveColors={ink,dark,green,bright,leafLight,node:'#82994e'};
function leaf(c,at,b,side,scale,colors=liveColors){
 const dx=b.x-at.x,dy=b.y-at.y,d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d,nx=-uy*side,ny=ux*side;
 const p=(a,b)=>v(at.x+(ux*a+nx*b)*scale,at.y+(uy*a+ny*b)*scale);
 pixelPolygon(c,[p(-3,0),p(1,8),p(8,12),p(11,6),p(7,1)],colors.ink);
 pixelPolygon(c,[p(-1,0),p(2,7),p(8,10),p(9,6),p(6,2)],colors.green);
 pixelPolygon(c,[p(1,2),p(3,7),p(8,9),p(6,5)],colors.leafLight);
}
function drawPath(c,e,path,age=0,seed=0,scale=1,dead=false,visible=()=>true,owner=path){
 if(path.length<2)return;
 let scratch=vineCurves.get(owner);
 if(!scratch){scratch={curve:curveScratch(),deformed:curveScratch(),radii:[],shown:[],ribbon:ribbonScratch()};vineCurves.set(owner,scratch);}
 const geometry=roundedVinePolyline(path,scratch.curve,{trimLimit:6.4,fraction:.49,cornerDot:.995,asymmetric:true,detail:6}),shape=deformVineCurve(path,geometry,scratch.deformed,age,seed,dead,scale>1?.40:1.0),coords=shape.points,count=shape.count,colors=dead?vineFragmentPalette(age):liveColors,radii=scratch.radii,shown=scratch.shown;
 c.save();if(dead)c.globalAlpha*=Math.max(0,1-age/1.25);
 for(let i=0;i<count;i++){radii[i]=tendrilRadius(e,coords[i].u,path.length)*scale;shown[i]=visible(coords[i],24);}
 // Pass-wide bands and small rounded corner joins: no dark caps or seams
 // crossing an adjacent segment. Interpolated widths remain tied to the
 // original logical path index, not the number of tessellation samples.
 const ribbon=prepareVineRibbon(coords,count,scratch.ribbon);
 paintVineRibbon(c,coords,count,radii,ribbon,'#25382c55',{shadow:true,lift:.5,shown});
 paintVineRibbon(c,coords,count,radii,ribbon,colors.ink,{shown});
 paintVineRibbon(c,coords,count,radii,ribbon,colors.dark,{inset:1,shown});
 paintVineRibbon(c,coords,count,radii,ribbon,colors.green,{inset:1.7,lift:-.7,shown});
 paintVineRibbon(c,coords,count,radii,ribbon,colors.bright,{highlight:true,lift:-1.1,shown});
 // Leaves and pale collar glints attach to original nodes, so fillet
 // tessellation never increases leaf count or drifts an actual grab tip.
 for(let i=1;i<path.length-1;i++){
  const k=geometry.original[i],a=coords[k],b=coords[Math.min(count-1,k+1)],r=radii[k];if(!shown[k])continue;
  if(i%3===1&&scale>.48&&!a.curved)leaf(c,a,b,(i%2?1:-1),Math.min(1,r/3)*scale,colors);
  if(i%2===0&&r>2){c.fillStyle=colors.node;c.fillRect(Math.round(a.x)-1,Math.round(a.y)-1,2,1);}
 }
 const tip=coords[count-1],prev=coords[count-2];leaf(c,prev,tip,1,.48*scale,colors);
 if(dead&&age<.56){
  // Four tiny seed-stable drops shed behind the moving severed end. This is
  // sampled, not allocated every frame; existing fragment motion untouched.
  const base=c.globalAlpha;c.fillStyle='#bafa69';
  for(let i=0;i<4;i++){const t=age-i*.075;if(t<0||t>.30)continue;
   const q=coords[0],a=seed+i*2.37;c.globalAlpha=base*(1-t/.30);c.fillRect(Math.round(q.x+Math.cos(a)*t*22),Math.round(q.y+Math.sin(a)*t*16+t*t*45),i===0?2:1,2);}
  c.globalAlpha=base;
 }
 if(!dead){c.fillStyle='#9db95b';c.fillRect(Math.round(tip.x)-1,Math.round(tip.y)-1,2,2);}
 c.restore();
}
export function drawHousePlantTendrils(c,g,visible){
 for(const e of g.enemies||[]){
  if(!isHouseTendrilPlant(e)||e.hp<=0||e.room||!e.houseVines)continue;
  for(const v of e.houseVines){
   if(v.path?.length>1)drawPath(c,e,v.path,g.time||0,e.id+v.id*2,v.phase==='pressure'?1+Math.min(.45,(v.pressure||0)*.24):1,false,visible,v);
   if(v.fragment?.path?.length>1){const age=v.fragment.age;drawPath(c,e,v.fragment.path,age,v.fragment.seed,Math.max(.18,1-age*.68),true,visible,v.fragment);}
  }
 }
}

export function drawPlantAnkleWrap(c,g,p){
 if(!p||p.hp<=0||p.dashTime>0||p.jumpHeight>14)return false;
 const held=(g.enemies||[]).find(e=>e.hp>0&&e.houseVines?.some(w=>w.phase==='holding'&&w.targetId===p.id));
 if(!held)return false;
 const x=Math.round(p.x),y=Math.round(p.y-(p.jumpHeight||0)-(p.groundHeight||0));
 c.save();
 for(let i=0;i<3;i++){
  const z=y-3-i*3,cx=x+(i%2?-1:1),points=[v(cx-8,z),v(cx-6,z+2),v(cx-2,z+3),v(cx+4,z+2),v(cx+8,z)];
  for(let j=1;j<points.length;j++){pixelLine(c,points[j-1],points[j],ink,3);pixelLine(c,points[j-1],points[j],green,2);}
  c.fillStyle=bright;c.fillRect(cx-5,z+1,3,1);
 }
 c.restore();return true;
}

/** Native rounded world-coordinate tendril for the directly controlled flower. */
export function drawControlledFlowerVine(c,e,time=0,visible=()=>true){
 const v=e?.controlledFlowerVine;
 if(e.hp>0&&v?.path?.length>1)drawPath(c,e,v.path,time,e.id||0,1,false,visible,v);
}
