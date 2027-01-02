import {pixelPolygon,pixelLine} from './pixel-shapes.mjs';
// Articulated native projected whale: the horizontal flukes supply the
// vertical propulsive stroke, and pectoral fins counterbalance it.
export const loadWhaleDirections=()=>Promise.resolve(true);
const palette=['#1d3543','#2b4757','#3d5b6a','#54727d','#718b90','#91a59f'];
const submergedPalette=['#0c2b38','#123640','#1c424e','#25505c','#345f68','#4a7479'];
const fit=(v,a,b)=>Math.max(a,Math.min(b,v));
export function whaleSwimPose(time=0,speed=49){
 const cadence=.78+.30*fit((speed||0)/75,0,1),phase=time*Math.PI*2*cadence;
 return {phase,tailLift:Math.sin(phase-.8)*8,tailAngle:Math.cos(phase-.55)*.34,finLift:Math.sin(phase*.5+1.3)*3.2};
}
export function paintWhaleDirection(c,d,{submerged=false,reveal=0,time=0,speed=49}={}){
 const a=-d*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a),motion=whaleSwimPose(time,speed);
 const project=([x,y,z])=>({x:Math.round((x*ca+y*sa)*1.3),y:Math.round((y*ca-x*sa)*.66*1.3-z*1.3),depth:y*ca-x*sa});
 const draw=(points,color)=>pixelPolygon(c,points.map(project),color);
 const color=i=>submerged?submergedPalette[fit(Math.round(i*.65+reveal*2.2),0,5)]:palette[fit(i,0,5)];
 // Tailstock is progressively displaced from the still broad trunk, so its
 // fluke root always comes from the final physical ring.
 const rings=[[-87,6.6,10+motion.tailLift,5.2],[-70,10.5,12+motion.tailLift*.58,8],[-49,22,17+motion.tailLift*.17,16],[-22,33,22,23],[9,41,27,28],[37,40,29,29],[55,34,28,25],[65,23,26,18],[70,9,25,8],[71,.7,24,1]];
 const root=rings[0],fluke=(x,y,z)=>[x,root[0]+y,root[2]+z+y*motion.tailAngle];
 for(const side of [-1,1]){
  draw([fluke(side*5,2,0),fluke(side*17,-8,1),fluke(side*37,-16,2),fluke(side*46,-20,.5),fluke(side*43,-29,-.5),fluke(side*29,-31,-1),fluke(side*12,-24,-1),fluke(0,-10,0)],color(1));
  draw([fluke(side*5,1,1),fluke(side*17,-8,2),fluke(side*37,-16,2),fluke(side*43,-20,.6),fluke(side*27,-27,0),fluke(side*11,-22,0),fluke(0,-10,1)],color(3));
  pixelLine(c,project(fluke(side*8,-4,1.5)),project(fluke(side*32,-20,1.3)),color(4),1);
 }
 const fin=side=>{
  const z=motion.finLift*(side===1?.82:1),pts=[[side*27,15,20],[side*42,7,15],[side*59,-14,9+z*.45],[side*67,-37,2+z],[side*63,-44,0+z],[side*46,-32,5+z*.8],[side*34,-12,12],[side*26,-3,18]];
  draw(pts,color(1));draw([[side*29,13,21],[side*42,6,15],[side*59,-15,10+z*.45],[side*65,-37,3+z],[side*59,-38,2+z],[side*44,-29,6+z*.8],[side*32,-11,12]],color(side===-1?3:2));pixelLine(c,project([side*34,5,17]),project([side*58,-27,5+z]),color(4),1);
 };
 const near=side=>side*(-sa)>.13;
 for(const side of [-1,1])if(!near(side))fin(side);
 const faces=[];
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<16;k++){
  const point=(row,angle)=>{const [y,rx,z,rz]=rings[row];return [Math.cos(angle)*rx,y,z+Math.sin(angle)*rz];};
  const q=[point(j,k*Math.PI/8),point(j+1,k*Math.PI/8),point(j+1,(k+1)*Math.PI/8),point(j,(k+1)*Math.PI/8)];
  const normal=(k+.5)*Math.PI/8,light=Math.sin(normal)*.8-Math.cos(normal)*ca*.28;
  faces.push({q,depth:q.reduce((v,p)=>v+project(p).depth-p[2]*.015,0)/4,tone:fit(Math.round(2+light*2.5),0,5)});
 }
 faces.sort((a,b)=>a.depth-b.depth);for(const f of faces)draw(f.q,color(f.tone));
 for(const side of [-1,1])if(near(side))fin(side);
 if(![3,4,5].includes(d)){
  for(const side of [-1,1])if(side*(-sa)+ca*.43>.08){
   const eye=project([side*30,53,26]);c.fillStyle=submerged?'#173d47':'#152c36';c.fillRect(eye.x-2,eye.y-1,4,2);
   if(!submerged||reveal>.19){c.fillStyle=submerged?'#638689':'#c6bd8c';c.fillRect(eye.x-1,eye.y-1,1,1);}
   const p0=project([side*34,37,11]),p1=project([side*29,54,12]),p2=project([side*10,69,17]);pixelLine(c,p0,p1,color(1),1);pixelLine(c,p1,p2,color(1),1);
   if(!submerged||reveal>.19)for(let i=0;i<3;i++)pixelLine(c,project([side*(28-i*3),46+i*3,12]),project([side*(26-i*3),51+i*2,8]),color(3),1);
  }
 }
 // Dorsal blowhole is visible only from a forward/side projection and
 // remains subtle beneath the water; no new surfacing state is introduced.
 if(ca>-.25&&(!submerged||reveal>.19)){const b=project([0,34,57]);c.fillStyle=color(1);c.fillRect(b.x-3,b.y-1,6,2);c.fillStyle=color(4);c.fillRect(b.x-2,b.y-2,4,1);}
 return true;
}
