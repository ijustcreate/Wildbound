import {skyTintRecipe} from './felix-arcade-sky-lighting.mjs';
// Original native Wildbound silhouette recipes. Orthographic bank/roll poses use
// a shared fuselage pivot and separate wing/nacelle/fin planes. Recipes are
// compiled through Wildbound's indexed-pixel engine and cached, never smoothed.
import {compilePixelRecipe} from './pixel-recipe.mjs';
import {drawPixelRecipe} from './pixel-recipe-canvas.mjs';

const SIZE=64, HALF=32, cache=new Map();
const INK='#192933', GLASS='#183742', GLASS_LIGHT='#91c1cc', GOLD='#ebcb72', WHITE='#f4e2be';
const AIR=Object.freeze({
 player:{colors:['#294967','#416f91','#8ab2c4','#e3ce99'],wing:[[-3,-5],[-8,-7],[-13,-6],[-16,-4],[-17,-1],[-15,2],[-11,4],[-6,5],[-3,3]],tail:[[-2,8],[-7,9],[-6,12],[-1,11]],length:13,engines:[0],trim:'ivory'},
 scout:{colors:['#683e41','#a75249','#d98564','#f0b57c'],wing:[[-3,-5],[-10,-5],[-11,-3],[-11,2],[-3,3]],tail:[[-2,8],[-6,9],[-6,11],[-1,11]],length:12,engines:[0],trim:'band'},
 wing:{colors:['#405047','#748760','#a2ae78','#d1ce9a'],wing:[[-3,-5],[-7,-8],[-13,-7],[-16,-4],[-16,0],[-12,2],[-3,2]],tail:[[-2,9],[-9,10],[-8,13],[-1,12]],length:14,engines:[0],trim:'star'},
 interceptor:{colors:['#543950','#965b7b','#c7879c','#f0baad'],wing:[[-3,-9],[-13,0],[-15,5],[-11,4],[-3,1]],tail:[[-2,9],[-8,12],[-8,14],[-1,12]],length:15,engines:[0],trim:'stripe'},
 bomber:{colors:['#405758','#69867b','#a7b792','#d6cba4'],wing:[[-3,-5],[-12,-6],[-19,-4],[-20,-1],[-17,3],[-3,3]],tail:[[-2,8],[-11,9],[-10,13],[-1,12]],length:15,engines:[-8,8],trim:'star'},
 ace:{colors:['#1e4b59','#3c7883','#77bac2','#b5d7cd'],wing:[[-3,-4],[-13,-6],[-17,-3],[-17,1],[-12,4],[-3,3]],tail:[[-2,10],[-11,11],[-11,14],[-1,14]],length:14,engines:[-9,9],trim:'boom'},
 boss:{colors:['#374453','#697a8c','#a1afac','#d7cfac'],wing:[[-4,-7],[-13,-9],[-23,-6],[-26,-3],[-25,1],[-20,5],[-4,5]],tail:[[-3,13],[-14,15],[-12,18],[-2,17]],length:20,engines:[-16,-8,8,16],trim:'boss'}
});
const BOSS_COLORS=[null,null,['#3a4c41','#68805b','#a7b89a','#e2d9ab'],['#523943','#995548','#d49a70','#f0cf91'],['#34495c','#6e8fae','#b4cbd4','#e1efef'],['#47395e','#806b99','#b6a8cb','#e7d9ec']];
const PALETTE={i:INK,d:'',m:'',l:'',h:'',g:GLASS,b:GLASS_LIGHT,y:GOLD,w:WHITE,r:'#b65b50',s:'#748b89',v:'#30464b'};
const symmetric=(points,side)=>points.map(([x,y])=>[side===-1?x:-x,y]);
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
function poseRecipe(type,angle,face,prop,flash,resolution=1,variant=1){
 const spec=AIR[type]||AIR.scout, [dark,mid,lit,accent]=type==='boss'&&BOSS_COLORS[variant]?BOSS_COLORS[variant]:spec.colors;
 const palette={...PALETTE,d:dark,m:mid,l:lit,h:accent};
 if(flash){palette.d='#b4a2a1';palette.m='#edc9ac';palette.l='#fff0c7';palette.h='#fff3d0';}
 const grid=SIZE*resolution;const rows=Array.from({length:grid},()=>Array(grid).fill('.'));
 // Orthographic projection rotates wing planes around the long axis, with a
 // small top-down camera pitch. At 90 degrees the wing tips collapse, but
 // the fuselage's side and stabiliser remain visible.
 const co=Math.cos(angle),si=Math.sin(angle),underside=co<0;
 const transform=([x,y,z=0])=>[(HALF+x*co-z*si)*resolution,(HALF+face*(y+(x*si+z*co)*.28))*resolution];
 const pix=(x,y,k)=>{x=Math.floor(x);y=Math.floor(y);if(x>=0&&x<grid&&y>=0&&y<grid)rows[y][x]=k;};
 function poly(pts,k){const p=pts.map(transform);let low=Math.floor(Math.min(...p.map(a=>a[1]))),high=Math.ceil(Math.max(...p.map(a=>a[1])));
  for(let y=low;y<=high;y++){const hits=[];for(let i=0,j=p.length-1;i<p.length;j=i++){const [a,b]=p[j],[c,d]=p[i];if((b>y+.5)===(d>y+.5))continue;hits.push(a+(y+.5-b)*(c-a)/(d-b));}
   hits.sort((a,b)=>a-b);for(let i=0;i<hits.length;i+=2)for(let x=Math.floor(hits[i]);x<=Math.floor(hits[i+1]);x++)pix(x,y,k);}
 }
 function block(x,y,w,h,k,z=0){poly([[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z]],k);}
 const wingSides=si*face>=0?[-1,1]:[1,-1];
 const sideTone=side=>underside?'d': side*si<-.15?'d':side*si>.15?'l':'m';
 function innerWing(points,k,side){poly(symmetric(points.map(([x,y])=>[x*.91,y*.83]),side),k);}
 // Connected wing silhouette, material inner panels, deliberate contrasting tips.
 for(const side of wingSides){const wing=symmetric(spec.wing,side),tail=symmetric(spec.tail,side);
  poly(wing,'i');innerWing(spec.wing,sideTone(side),side);poly(tail,'i');innerWing(spec.tail,underside?'d':(side*si>0?'l':'m'),side);
  if(spec.trim==='ivory'){const w=symmetric([[-3,-3],[-8,-5],[-13,-4],[-15,-1],[-11,2],[-6,3],[-3,2]],side);poly(w,underside?'m':'h');poly(symmetric([[-3,-4],[-9,-5],[-13,-4],[-15,-2],[-8,-1],[-3,-1]],side),underside?'d':'l');poly(symmetric([[-15,0],[-10,2],[-6,3],[-4,2],[-9,1]],side),'d');}
  const wingTip=Math.max(...wing.map(p=>Math.abs(p[0]))),sign=side===-1?-1:1;
  if(Math.abs(co)>.18){const p=wingTip*sign*.68;
   if(spec.trim==='ivory'){block(p-1,-1,3,3,'d',.3);block(p,-1,1,2,'w',.35);block(p,0,1,1,'r',.4);}
   if(spec.trim==='band')block(p-1,-4,2,6,'h',.25);
   if(spec.trim==='star'||spec.trim==='boss'){block(p-1,-2,3,3,'d',.25);block(p,-2,1,3,'w',.3);block(p-1,-1,3,1,'w',.3);}
   if(spec.trim==='stripe')poly([[p-sign*3,-4],[p-sign*2,-5],[p+sign*3,3],[p+sign*2,4]],'h');
   block(sign<0?-wingTip+2:wingTip-4,-1,2,1,'h');if(resolution>1){block(sign*wingTip*.47-.2,1,.4,1.6,'d',.35);block(sign*wingTip*.62-.2,2,.4,.6,'l',.35);}
  }
 }
 // Nacelles / twin boom distinguish the bomber and ace from single prop aircraft.
 for(const q of spec.engines.filter(n=>n!==0)){
  const end=spec.trim==='boom'?14:4,front=type==='boss'?-12:-10;
  poly([[q-2,front],[q+2,front],[q+3,front+4],[q+2,end],[q-2,end],[q-3,front+4]],'i');
  poly([[q-1,front+1],[q+1,front+1],[q+2,front+4],[q+1,end-1],[q-1,end-1],[q-2,front+4]],underside?'d':'m');
  block(q-1,front+2,1,end-front-3,underside?'m':'l',1);
  block(q-1,front-1,2,2,'h',1);
  block(q-(prop===0?5:3),front-2,prop===0?10:6,1,prop===0?'s':'y',1);
  if(spec.trim==='boom')block(q-1,5,2,2,'h',.8);
 }
 if(spec.trim==='boom'){poly([[-9,12],[9,12],[9,14],[-9,14]],'i');block(-8,12,16,1,underside?'d':'l');}
 // Long tapered fuselage, actual side plane thickness through the roll.
 const l=spec.length,halfw=type==='boss'?4:3;
 poly([[-halfw,-l+2],[-1,-l],[1,-l],[halfw,-l+3],[halfw,3],[2,l-2],[0,l],[-2,l-2],[-halfw,3]],'i');
 poly([[-halfw+1,-l+3],[0,-l+1],[halfw-1,-l+3],[halfw-1,3],[1,l-2],[-1,l-2],[-halfw+1,3]],underside?'d':'m');
 // Elevated side planes render as a narrow hull when the plane is on edge.
 poly([[-halfw+1,-l+3,1.4],[halfw-1,-l+3,1.4],[halfw-1,3,1.4],[0,l-2,1.4],[-halfw+1,3,1.4]],underside?'m':'l');
 if(!underside){poly([[-halfw+1,-5,1.8],[-halfw+2,-6,1.8],[halfw-2,-6,1.8],[halfw-1,-5,1.8],[halfw-1,0,1.8],[halfw-2,2,1.8],[-halfw+2,2,1.8],[-halfw+1,0,1.8]],'g');block(-halfw+2,-4,1,4,'b',2.3);block(-halfw+1,0,halfw*2-2,.65,'s',1.8);if(resolution>1){block(-.3,-5,.6,5,'d',2.1);block(-1.8,-7,3.6,.6,'h',1.9);block(-1.8,4,3.6,.5,'m',1.3);}}
 else{block(-1,-4,2,8,'d',1.2);block(-1,3,2,1,'h',1.8);}
 block(-1,l-5,1,4,'h',1.1);
 // Dorsal secondary only on the rider-equivalent airframes. A small raised
 // housing sits behind the canopy; it is not another engine/propeller.
 if(!underside&&(type==='player'||type==='ace')){
  block(0,1,4,6,'i',2.7);block(.7,1.6,2.6,4.6,'v',3.0);block(1.1,1.6,1,4.6,'s',3.2);
  block(1,-4,1.5,7,'i',3.3);block(1.35,-4,.8,5,'h',3.5);block(.9,-5,2,1.2,'w',3.5);
 }
 if(type==='boss')for(const x of [-18,18]){
  block(x-2.5,-7,5,9,'i',1.4);block(x-1.7,-6,3.4,7.3,'v',1.8);
  block(x-1.3,-8,2.6,8,'s',2.2);block(x-.5,-10,1,6,'h',2.4);block(x-1.5,-11,3,1.7,'i',2.5);
 }
 if(spec.engines.includes(0)){
  block(-1,-l-1,2,3,'h',1.7);const w=prop===0?12:prop===1?7:4;block(-w/2,-l-2,w,1,prop===0?'s':'y',1.8);if(prop===1)block(-.5,-l-4,1,5,'y',1.8);
  block(-1,-l-2,2,1,'w',2.1);
 }
 return compilePixelRecipe({width:grid,height:grid,x:-HALF*resolution,y:-HALF*resolution,palette,rows:rows.map(r=>r.join(''))});
}
export function skyAircraftRecipe(type,bank=0,roll=false,dir=1,progress=0,face=-1,prop=0,flash=false,resolution=1,variant=1){
 const angle=roll?Math.round(progress*24)*Math.PI/12*Math.sign(dir||1):Math.round(clamp(bank,-1,1)*5)*Math.PI/35;
 const key=[type,Math.round(angle*1000),face,prop,Number(flash),resolution,variant].join(':');
 if(!cache.has(key)){if(cache.size>220)cache.clear();cache.set(key,poseRecipe(type,angle,face,prop,flash,resolution,variant));}
 return cache.get(key);
}
export function paintNativeSkyAircraft(c,type,x,y,time,flash=false,roll=false,dir=0,scale=1,bank=0,progress=0,span=0,breathAge=-1,variant=1){
 const face=type==='player'?1:-1;
 const res=scale>=2?2:1;const recipe=skyAircraftRecipe(type,bank,roll,dir,progress,face,Math.floor(time*22)%3,flash,res,variant);
 c.save();c.imageSmoothingEnabled=false;c.translate(Math.round(x),Math.round(y));c.scale(scale/res,scale/res);drawPixelRecipe(c,skyTintRecipe(c,recipe,flash),0,0,0);c.restore();
}
