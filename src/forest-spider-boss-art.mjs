// Two native eight-way boss skins. Pose ownership stays with the same spider
// rig and GIANT_BITE timings; only the visual parts and material change.
import {projectPoint} from './actor-projection.mjs';
import {pixelLine,pixelVolume} from './pixel-shapes.mjs';
const umber={outline:'#211c17',shade:'#443024',body:'#785137',light:'#b17e4b'};
const tawny={outline:'#282019',shade:'#563b28',body:'#90613b',light:'#c69a60'};
const charcoal={outline:'#11171a',shade:'#1e2428',body:'#303b43',light:'#64717a'};
const obsidian={outline:'#0d1215',shade:'#161e23',body:'#252e34',light:'#4f606b'};
const ivory='#d5c7a5';
const between=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const phaseCount=4;
export function forestSpiderBristlePhase(a,time,poseFrame){
 if(a?.forestBossSkin!=='ancient-tarantula'||a.hp<=0||a.dead||a.moving||a.attack>0||a.state==='windup')return 0;
 if(Number.isFinite(poseFrame))return Math.floor(poseFrame/3)%phaseCount;
 return ((Math.floor(time*2.2+(Number(a.id)||0)*.71)%phaseCount)+phaseCount)%phaseCount;
}
function limb(c,a,b,width,p){
 pixelLine(c,a,b,p.outline,width+3);pixelLine(c,a,b,p.shade,width+1);pixelLine(c,a,b,p.body,width);
 pixelLine(c,{x:a.x-.8,y:a.y-1.4},{x:b.x-.8,y:b.y-1.4},p.light,Math.max(1,Math.round(width*.22)));
}
// Short tapered bristles are rooted in the actual projected joint chain.
function hairs(c,a,b,width,phase,index){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,tx=dx/len,ty=dy/len;
 const n=Math.min(12,Math.max(3,Math.round(len/5)));
 for(let i=0;i<n;i++)for(const sign of [-1,1]){
  const u=(i+.38+(sign>0?.21:0))/n,q=between(a,b,u),v=width*.49,L=3+(i*7+index*11)%4,sway=Math.sin(phase*Math.PI*.5+i*.72+index*.4)*1.4;
  const x=q.x+nx*sign*v,y=q.y+ny*sign*v;
  pixelLine(c,{x,y},{x:x+nx*sign*L+tx*(2+sway),y:y+ny*sign*L+ty*(2+sway)},(i+index)%3===0?'#bd9464':'#806044',1);
 }
}
function furMaterial(x,y,z){
 const speck=Math.sin(x*47+y*29+z*19)+Math.cos(x*67-y*52+z*32);
 const band=Math.sin(x*12+y*3+z*2);
 return speck>1.23?{...umber,body:'#9A7049',light:'#BE9360'}:band<-.55?{...umber,body:'#694530',light:'#9A6D43'}:umber;
}
// The fur raster uses quarter-scale 4x pixels. Filling each shaded span
// separately leaves partial-alpha seams at native scale, even inside the
// abdomen. Underpaint the exact same ellipsoid raster as one opaque path.
// Its projected covariance gives each contiguous row without a readback.
const abdomenContours=new Map();
function solidAbdomen(c,center,rx,ry,rz,d,palette=umber){
 const key=[rx,ry,rz,d].join(':');let rows=abdomenContours.get(key);
 if(!rows){
  rows=[];const a=d*Math.PI/4,co=Math.cos(a),si=Math.sin(a),xx=rx*rx*co*co+ry*ry*si*si,yy=.25*(rx*rx*si*si+ry*ry*co*co)+rz*rz,xy=.5*co*si*(rx*rx-ry*ry),variance=xx-xy*xy/yy;
  const lim=Math.floor(Math.sqrt(yy));for(let y=-lim;y<=lim;y++){const mid=xy/yy*y,r=Math.sqrt(Math.max(0,variance*(1-y*y/yy))),left=Math.ceil(mid-r),right=Math.floor(mid+r);if(right>=left)rows.push([left,y,right-left+1]);}
  if(abdomenContours.size>=32)abdomenContours.delete(abdomenContours.keys().next().value);abdomenContours.set(key,rows);
 }
 const p=projectPoint(center,d),x=Math.round(p.x),y=Math.round(p.y);
 c.beginPath();for(const [dx,dy,w] of rows)c.rect(x+dx,y+dy,w,1);
 c.fillStyle=palette.body;c.fill();
}
const brushed={key:'ancient-tarantula-brown-hair',material:furMaterial};
const widowGloss={key:'widow-obsidian-shell',material(x,y,z){
 if(z>.3&&Math.abs(x-.23)<.09&&y<.4)return {...obsidian,body:'#45545c',light:'#73858d'};
 if(z>.15&&Math.abs(x)<.46&&Math.sin(y*14)<-.88)return {...obsidian,body:'#2e3b40',light:'#596870'};
 return obsidian;
}};
export function dressForestSpiderBoss(c,layers,pose,d,shape,visible,a,time){
 const hairy=a.forestBossSkin==='ancient-tarantula',pal=hairy?umber:charcoal,phase=a.forestBristlePhase??forestSpiderBristlePhase(a,time);
 const at=(name,x=0,y=0,z=0)=>{const v=pose[name];return [(v[0]+x)*4,(v[1]+y)*4,(v[2]+z)*4];};
 const pt=(...args)=>projectPoint(at(...args),d);
 const abdomenW=hairy?shape.bodyWidth*1.13:shape.bodyWidth*.99,
       abdomenL=hairy?shape.abdomenLength*1.10:shape.abdomenLength*1.06,
       abdomenH=hairy?shape.abdomenHeight*1.11:shape.abdomenHeight*1.52;
 const headR=hairy?shape.headRadius*1.13:shape.headRadius*.78;
 function bodyHair(name,w,l,h,seed){
  if(!hairy)return;
  // Three loose rings of bristle anchors on the curved shell; no billboard
  // halo. Visible hemispheres only. Hair follows each posed body segment.
  for(let ring=0;ring<3;ring++){
   const count=ring===0?30:20,f=[.84,.60,.34][ring],z=h*[.15,.52,.88][ring];
   for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count+ring*.27,xx=Math.cos(a)*w*f,yy=Math.sin(a)*l*f;
    const p=pt(name,xx,yy,z);if(p.depth<pt(name).depth-h*.6&&ring===0)continue;
    const sw=Math.sin(phase*Math.PI*.5+i*.58+seed)*.45,L=.6+(i*3+seed)%5*.15;
    const out=pt(name,xx+Math.cos(a)*L,yy+Math.sin(a)*L+sw,z+.8+(i%3)*.13);
    pixelLine(c,p,out,(i+ring)%3?'#ae7b4c':'#d1a66c',1);
   }
  }
 }
 function partPaint(part){
  const [root,knee,foot]=part.bones;
  if(foot){
   const j=pt(knee),end=pt(foot),base=pt(root),ankle=between(j,end,.73);
   if(visible(root)){
    limb(c,base,j,hairy?13:6,pal);if(hairy)hairs(c,base,j,13,phase,root.charCodeAt(3));
   }
   if(visible(knee)){
    limb(c,j,ankle,hairy?10:4,pal);limb(c,ankle,end,hairy?6:2,pal);
    pixelVolume(c,at(knee),hairy?8:4,hairy?7:4,hairy?8:4,d,hairy?tawny:charcoal);
    if(hairy){hairs(c,j,ankle,10,phase,knee.charCodeAt(4));hairs(c,ankle,end,6,phase,foot.charCodeAt(4));}
    else pixelLine(c,j,{x:j.x,y:j.y-2},'#829096',1);
   }
  }else if(part.id==='Body'){
   // Hairy broad squat abdomen vs distinct swollen teardrop widow abdomen,
   // with unmarked charcoal sheen (no red hourglass or red eyes).
   if(hairy)solidAbdomen(c,at('pelvis'),abdomenW*4,abdomenL*4,abdomenH*4,d);
   else solidAbdomen(c,at('pelvis',0,0,2.5),abdomenW*4,abdomenL*4,abdomenH*4,d,obsidian);
   pixelVolume(c,at('pelvis',0,0,hairy?0:2.5),abdomenW*4,abdomenL*4,abdomenH*4,d,hairy?umber:obsidian,hairy?brushed:widowGloss);
   bodyHair('pelvis',abdomenW,abdomenL,abdomenH,1);
  }else if(part.id==='Thorax'){
   if(!hairy)solidAbdomen(c,at('chest'),shape.headRadius*.84*4,19,15,d,charcoal);
   pixelVolume(c,at('chest'),(hairy?shape.headRadius+3:shape.headRadius*.84)*4,hairy?32:19,hairy?23:15,d,hairy?tawny:charcoal,hairy?brushed:null);
   bodyHair('chest',shape.headRadius+2,7,5,9);
  }else if(part.id==='Head'){
   if(!hairy)solidAbdomen(c,at('head'),headR*4,13,11,d,charcoal);
   pixelVolume(c,at('head'),headR*4,hairy?21:13,hairy?17:11,d,hairy?umber:charcoal);
   for(const sign of [-1,1])for(const [x,y,z,r] of [[1.1,3.2,1.2,3],[2.75,2.3,1.8,2],[2.1,1.35,2.6,2]]){
    const eye=at('head',x*sign,y,z),q=projectPoint(eye,d);if(q.depth<pt('head').depth-1)continue;
    const eyes=hairy?{outline:'#211c16',shade:'#5b4d2e',body:'#bca15c',light:'#efe1aa'}:{outline:'#101619',shade:'#40535a',body:'#95b1ad',light:'#d4e6d8'};
    pixelVolume(c,eye,r,r,r,d,eyes);
   }
   bodyHair('head',headR,4,3,13);
  }else{
   const sign=part.id==='jawL'?-1:1,jaw=pt(part.id),tip={x:jaw.x-sign*6,y:jaw.y+8};
   limb(c,pt('head',sign*2,2,-1),jaw,hairy?9:5,pal);
   pixelLine(c,jaw,tip,pal.outline,hairy?7:5);pixelLine(c,jaw,tip,ivory,hairy?4:3);
  }
 }
 for(const part of layers)part.fn=()=>{c.save();c.scale(.25,.25);partPaint(part);c.restore();};
}
