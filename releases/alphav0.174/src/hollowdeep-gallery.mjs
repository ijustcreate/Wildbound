// Shared world-space passages join the four generated Hollowdeep regions.
// Both sides of a region boundary sample the same winding centreline.
const links=[
 [[7200,4384],[8800,4384]],
 [[7200,4384],[7200,5312]],
 [[8800,4384],[8800,5312]],
 [[7200,5312],[8800,5312]],
 [[7200,4000],[7200,4384]],
 [[8800,4000],[8800,4384]],
 [[7200,5600],[7200,5312]],
 [[8800,5600],[8800,5312]],
];
export function hollowdeepGalleryAt(x,y){
 for(const [[ax,ay],[bx,by]] of links){
  const dx=bx-ax,dy=by-ay,length=Math.hypot(dx,dy);
  const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(length*length)));
  const bend=Math.sin(u*Math.PI)*22*Math.sin(u*9);
  const cx=ax+u*dx-dy/length*bend,cy=ay+u*dy+dx/length*bend;
  if(Math.hypot(x-cx,y-cy)<72+10*Math.sin(u*17))return true;
 }
 return false;
}
