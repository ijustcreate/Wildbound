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
const linkGeometry=links.map(([[ax,ay],[bx,by]])=>({ax,ay,bx,by,dx:bx-ax,dy:by-ay,length:Math.hypot(bx-ax,by-ay)}));
export function hollowdeepLegacyGalleryAt(x,y){
 for(const {ax,ay,bx,by,dx,dy,length} of linkGeometry){
  if(x<Math.min(ax,bx)-105||x>Math.max(ax,bx)+105||y<Math.min(ay,by)-105||y>Math.max(ay,by)+105)continue;
  const u=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(length*length)));
  const bend=Math.sin(u*Math.PI)*22*Math.sin(u*9);
  const cx=ax+u*dx-dy/length*bend,cy=ay+u*dy+dx/length*bend;
  if(Math.hypot(x-cx,y-cy)<72+10*Math.sin(u*17))return true;
 }
 return false;
}

// Hand-carved wings, each centered on a discrete discoverable destination.
// Keep existing generated rooms and gallery links; additions only excavate.
export const HOLLOWDEEP_CHAMBERS=Object.freeze([
 {id:'moonstone',name:'Moonstone Alcove',x:7700,y:4100,rx:220,ry:135,tone:'moonstone'},
 {id:'survey',name:'Surveyors Vault',x:8300,y:4080,rx:210,ry:140,tone:'amber'},
 {id:'west-pocket',name:'Lantern Pocket',x:6780,y:4780,rx:186,ry:186,tone:'fungal'},
 {id:'echo-west',name:'Echo Grotto',x:7470,y:4800,rx:162,ry:154,tone:'moonstone'},
 {id:'slime-basin',name:'Echo Slime Basin',x:8000,y:4800,rx:320,ry:270,tone:'slime'},
 {id:'echo-east',name:'Flowstone Nook',x:8540,y:4790,rx:172,ry:155,tone:'amber'},
 {id:'mushroom',name:'Fungal Terrace',x:7600,y:5580,rx:235,ry:225,tone:'fungal'},
 {id:'pilgrim',name:'Pilgrim Gallery',x:8460,y:5570,rx:210,ry:233,tone:'moonstone'},
].map(Object.freeze));
const paths=[
 [[7700,4100],[7680,4200],[7730,4384]],
 [[8300,4080],[8335,4225],[8310,4384]],
 [[6780,4780],[6870,4820],[7030,4760],[7200,4800],[7470,4800],[7700,4750],[8000,4800]],
 [[8000,4800],[8250,4835],[8540,4790],[8660,4820],[8800,4800]],
 [[8000,4800],[7950,4560],[8000,4384]],
 [[8000,4800],[8040,5125],[8000,5312]],
 [[7600,5580],[7530,5480],[7510,5312]],
 [[8460,5570],[8510,5450],[8440,5312]],
];
const segments=paths.flatMap(line=>line.slice(1).map((b,i)=>[line[i],b])).map(([a,b])=>({a,b,left:Math.min(a[0],b[0]),right:Math.max(a[0],b[0]),top:Math.min(a[1],b[1]),bottom:Math.max(a[1],b[1])}));
const segmentDistance=(x,y,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],p=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-p*dx,y-a[1]-p*dy)};
const roomDistance=(p,x,y)=>{const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry,a=Math.atan2(dy,dx),lip=1+.072*Math.sin(a*3+.6)+.035*Math.cos(a*5-.7)+.028*Math.sin(a*9+1.2);return (Math.hypot(dx,dy)-lip)*Math.min(p.rx,p.ry)};
export const HOLLOWDEEP_BOUNDS=Object.freeze({left:6530,top:3930,right:9470,bottom:5870});
export const hollowdeepInBounds=(x,y)=>x>=HOLLOWDEEP_BOUNDS.left&&x<=HOLLOWDEEP_BOUNDS.right&&y>=HOLLOWDEEP_BOUNDS.top&&y<=HOLLOWDEEP_BOUNDS.bottom;
const insideBounds=(x,y)=>x>6550&&x<9450&&y>3940&&y<5856;
export function hollowdeepChamberAt(x,y){return HOLLOWDEEP_CHAMBERS.find(p=>Math.abs(x-p.x)<p.rx*1.14&&Math.abs(y-p.y)<p.ry*1.14&&roomDistance(p,x,y)<0)||null;}
const withinPath=(x,y,r)=>{for(const {a,b,left,right,top,bottom} of segments)if(x>=left-r&&x<=right+r&&y>=top-r&&y<=bottom+r&&segmentDistance(x,y,a,b)<r)return true;return false;};
export function hollowdeepNewFloorAt(x,y){
 if(!insideBounds(x,y))return false;
 return !!hollowdeepChamberAt(x,y)||withinPath(x,y,66+6*Math.sin(x*.027+y*.019)+4*Math.cos(y*.041-x*.013));
}
export function hollowdeepGalleryAt(x,y){return hollowdeepLegacyGalleryAt(x,y)||hollowdeepNewFloorAt(x,y);}
// New rooms are dry by design, but do not flatten old ponds or authored routes
// except the explicitly cleared arena and connector walkways.
export function hollowdeepDryCoreAt(x,y){
 if(!insideBounds(x,y))return false;
 if(Math.hypot(x-8000,y-4800)<239)return true;
 return withinPath(x,y,34)||HOLLOWDEEP_CHAMBERS.some(p=>p.id!=='slime-basin'&&Math.hypot((x-p.x)/p.rx,(y-p.y)/p.ry)<.77);
}
export function hollowdeepClearedLaneAt(x,y){return hollowdeepLegacyGalleryAt(x,y)||hollowdeepDryCoreAt(x,y)||Math.hypot(x-8000,y-4800)<270;}
// Small, specific native crystal/shelf groupings add focal points to the
// chambers that are not the new authored prop sites. Keep the arena clear.
export const HOLLOWDEEP_DRESSING=Object.freeze([
 ['echo-blue','cave_crystal',7425,4690,76],['echo-shelf','limestone_shelf',7535,4895,68],
 ['east-shelf','limestone_shelf',8510,4680,80],['east-amber','amber_crystal',8575,4890,67],
 ['pilgrim-shelf','limestone_shelf',8400,5685,74],['pilgrim-crystal','cave_crystal',8590,5655,70],
 ['basin-nw','cave_crystal',7820,4618,58],['basin-ne','cave_crystal',8180,4610,58],
 ['basin-sw','amber_crystal',7820,4985,52],['basin-se','amber_crystal',8180,4988,52],
].map(Object.freeze));
