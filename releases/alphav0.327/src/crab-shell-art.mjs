import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
import {projectPoint} from './actor-projection.mjs';
import {armoredCrabForm,crabShellPhase} from './crab-shell-defense.mjs';

const palettes={
 conch:{ink:'#44322c',deep:'#754c41',base:'#b88268',light:'#e4b599',shine:'#f6d9b1',stripe:'#a56759',lip:'#d8a383',aperture:'#352b29'},
 spiral:{ink:'#493a2b',deep:'#805d46',base:'#c29562',light:'#e5c28b',shine:'#f4e0b2',stripe:'#a97553',lip:'#d9a67b',aperture:'#3e3028'},
};
// Both shells sit over the rear half of the original crab rig. The aperture
// points toward its claws. Projection (not a screen flip) handles eight views.
export function crabShellAnchor(pose,d,tuck){
 const [x,y,z]=pose.pelvis;return projectPoint([x,y-5,z+5-2*tuck],d);
}
export function tuckArmoredCrabPose(pose,actor){
 if(!armoredCrabForm(actor))return pose;
 const t=crabShellPhase(actor)?.tuck||0;if(t===0)return pose;
 const out={...pose},[x,y,z]=pose.pelvis;
 for(const [name,v] of Object.entries(pose)){
  if(name==='pelvis')continue;
  // Fold the joint tracks, not the bitmap: eyes and pincers disappear into
  // the shell's opening, with feet staying grounded until hidden.
  const foot=name.startsWith('foot'),end=[x,y-1,z+(foot?-4:0)];
  out[name]=v.map((n,i)=>n+(end[i]-n)*t);
 }
 return out;
}
export function drawArmoredCrabShell(c,actor,pose,d){
 const form=armoredCrabForm(actor);if(!form)return;
 const phase=crabShellPhase(actor),tuck=phase?.tuck||0,p=palettes[form],anchor=crabShellAnchor(pose,d,tuck);
 const a=d*Math.PI/4,s=Math.sin(a),f=Math.cos(a),profile=Math.abs(s),front=f>-.1;
 const x=Math.round(anchor.x),y=Math.round(anchor.y);
 // Round spiral is slightly foreshortened along the shell's depth axis;
 // conch has its own steep pointed silhouette and shoulder knobs.
 const sx=form==='spiral'?.94+.10*profile:.86+.14*profile;
 const tilt=form==='conch'?Math.round(s*7):Math.round(s*2);
 const pt=(u,v)=>({x:x+Math.round(u*sx+tilt*Math.max(0,-v)/23),y:y+Math.round(v)});
 const poly=(pts,col)=>pixelPolygon(c,pts.map(([u,v])=>pt(u,v)),col);
 const row=(u,v,w,h,col)=>{const b=pt(u,v);c.fillStyle=col;c.fillRect(b.x,b.y,Math.max(1,Math.round(w*sx)),h)};
 const stroke=(a,b,color,w=1)=>pixelLine(c,pt(...a),pt(...b),color,w);
 if(form==='conch'){
  poly([[-15,5],[-15,-1],[-13,-5],[-11,-10],[-8,-10],[-7,-14],[-5,-14],[-4,-19],[-2,-19],[0,-26],[2,-19],[5,-17],[5,-13],[9,-13],[9,-9],[12,-7],[12,-4],[15,-2],[15,6],[11,9],[-10,9]],p.ink);
  poly([[-14,3],[-13,-2],[-11,-5],[-9,-9],[-6,-9],[-6,-13],[-3,-13],[-3,-18],[-1,-18],[0,-23],[1,-18],[4,-16],[4,-12],[8,-12],[8,-8],[11,-6],[11,-3],[14,-1],[14,5],[10,8],[-9,8]],p.base);
  poly([[-14,3],[-9,1],[-2,3],[7,2],[13,-1],[14,5],[10,8],[-9,8]],p.deep);
  for(const [u,v,w] of [[-8,-9,6],[-6,-13,5],[-3,-17,3],[-1,-20,2]])row(u,v,w,1,p.shine);
  stroke([-11,-4],[10,-3],p.stripe,2);stroke([-8,-9],[8,-8],p.deep,1);stroke([-5,-14],[4,-13],p.stripe,1);
  stroke([-10,-3],[-12,1],p.light,2);stroke([-7,-7],[-5,-10],p.light,1);
  row(-9,1,4,1,p.shine);row(-3,-5,7,1,p.light);row(6,0,4,1,p.light);
 }else{
  poly([[-15,5],[-16,-1],[-14,-8],[-11,-13],[-7,-16],[0,-17],[7,-15],[12,-11],[15,-5],[16,2],[13,7],[8,9],[-9,9]],p.ink);
  poly([[-14,5],[-15,-1],[-13,-7],[-10,-12],[-6,-15],[0,-16],[6,-14],[11,-10],[14,-5],[15,2],[12,6],[8,8],[-9,8]],p.base);
  poly([[-14,4],[-8,2],[0,4],[8,2],[14,-3],[15,2],[12,6],[8,8],[-9,8]],p.deep);
  poly([[-13,-6],[-10,-12],[-6,-14],[0,-15],[7,-13],[4,-11],[-5,-11],[-9,-7]],p.light);
  row(-7,-13,5,1,p.shine);row(-11,-9,4,1,p.shine);
  // Offset spiral with real winding growth ridges; more round from side and
  // rear, compressed on the straight front where the mouth faces the crab.
  const q=Math.round(s*3),width=front?.72:1;
  const spiral=[[-9,-2],[-10,-6],[-7,-10],[-2,-12],[4,-11],[8,-8],[9,-4],[7,0],[3,2],[-2,1],[-5,-2],[-5,-6],[-2,-8],[2,-8],[4,-6],[4,-3],[1,-2],[-1,-4]];
  for(let i=1;i<spiral.length;i++){const F=([u,v])=>[q+u*width,v];stroke(F(spiral[i-1]),F(spiral[i]),p.stripe,2);}
  stroke([q-6*width,-9],[q-2*width,-11],p.shine,1);stroke([q+4*width,-10],[q+7*width,-7],p.light,1);
 }
 // Front/lateral opening reads as a shell (not a helmet), with rim and dark
 // occluded interior. In full retreat the opening is visibly empty.
 if(front||profile>.6){
  const mx=Math.round(-s*9),my=6-Math.round(f*2);
  poly([[mx-6,my-1],[mx-4,my-4],[mx+3,my-4],[mx+6,my-1],[mx+5,my+3],[mx-4,my+3]],p.ink);
  poly([[mx-5,my],[mx-3,my-3],[mx+2,my-3],[mx+5,my],[mx+4,my+2],[mx-3,my+2]],p.lip);
  poly([[mx-4,my],[mx-2,my-2],[mx+2,my-2],[mx+4,my],[mx+3,my+2],[mx-3,my+2]],p.aperture);
  if(tuck<.84){const w=Math.round(5*(1-tuck))||1;row(mx-Math.floor(w/2),my+1,w,1,form==='conch'?'#aa6955':'#9c714b');}
 }
 // Retreat/closed state uses a restrained shell-edge warning glint, with no
 // detached force-field icon obscuring the new native shell art.
 if(phase?.phase==='tucked'){
  row(-10,-2,3,1,p.shine);row(9,1,2,1,p.shine);
 }
}
