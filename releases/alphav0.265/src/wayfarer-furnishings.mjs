import {r,poly,line,oval} from './whale-scene-art.mjs';

// Horizontal slices share a ground pivot and a four-way heading.
const wood=['#382d26','#62432e','#91653e','#b78b55','#d4ad71'];
function stack(c,x,y,heading,layers){
 const turns=(heading%4+4)%4;
 const point=(a,b,z)=>{
  for(let i=0;i<turns;i++)[a,b]=[-b,a];
  return [Math.round(x+a-b*.48),Math.round(y+b*.46+a*.12-z)];
 };
 const face=(color,pts)=>poly(c,color,pts.map(([a,b,z])=>point(a,b,z)));
 for(const {w,d,z,h,palette=wood} of layers){
  const a=w/2,b=d/2;
  // Rotate the slice footprint before selecting its visible walls.
  const corners=[[-a,-b],[a,-b],[a,b],[-a,b]];
  const sides=corners.map((v,i)=>[v,corners[(i+1)%4]]);
  for(const [u,v] of sides){
   const pu=point(...u,0),pv=point(...v,0);
   if(pv[0]>=pu[0])continue;
   face(palette[1],[ [...u,z],[...v,z],[...v,z+h],[...u,z+h] ]);
  }
  face(palette[3],corners.map(([a,b])=>[a,b,z+h]));
 }
 return point;
}
const layer=(w,d,z,h,palette)=>({w,d,z,h,palette});
const cloth=['#263e40','#31545a','#49767a','#709895','#a3bbb0'];
const linen=['#746951','#a89976','#c2b38b','#ded1a8','#f1e4bd'];
const iron=['#272f2d','#394642','#58655b','#829082','#a5ad91'];
export function drawWayfarerFurnishings(c){
 // A bed against the port wall, with a folded blanket and pillow.
 oval(c,384,283,23,7,'#30282088');
 stack(c,384,277,0,[layer(33,47,0,5),layer(35,49,5,5),layer(31,45,10,4,linen),layer(32,30,14,3,cloth)]);
 stack(c,376,263,0,[layer(25,10,14,4,linen)]);
 line(c,'#b8c7a0',371,273,389,276,1);
 // The sailor's repair chest sits beside the bunk.
 oval(c,409,253,11,4,'#30282088');
 stack(c,409,250,1,[layer(19,13,0,9),layer(20,14,9,2,iron),layer(18,12,11,4)]);
 r(c,407,245,3,4,'#d5aa63');
 // Table, chart, ink and a pepper jar beside the starboard wall.
 oval(c,526,267,22,6,'#30282088');
 for(const [x,y] of [[515,260],[535,260],[516,268],[536,268]])
  stack(c,x,y,0,[layer(3,3,0,15)]);
 stack(c,526,263,0,[layer(31,23,15,3)]);
 poly(c,'#d5c59c',[[510,242],[524,241],[535,245],[520,247]]);
 line(c,'#718875',516,243,526,245,1);
 stack(c,536,246,0,[layer(5,5,0,6),layer(6,6,6,2,iron)]);
 // Wall-mounted chart shelf with rolled charts and a hanging net needle.
 r(c,462,179,18,23,'#392e29');r(c,464,181,14,18,'#b7a677');
 line(c,'#74896c',466,185,474,193,1);
 r(c,460,203,24,3,'#543c2b');r(c,460,202,24,1,'#bb955d');
 for(let i=0;i<3;i++){r(c,463+i*6,198,5,3,'#c8b88e');r(c,463+i*6,198,1,3,'#78674a');}
 line(c,'#b59a65',550,224,545,274,2);
 line(c,'#9daf9a',550,225,552,270,1);
 oval(c,547,268,3,3,'#bd9956');oval(c,547,268,1,1,'#453e30');
}
