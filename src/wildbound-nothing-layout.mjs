import {pointInsideNothingShape} from './wildbound-desktop-traversal.mjs';

export const NOTHING_PORTAL={x:8320,y:-6650};
export const NOTHING_EMPRESS={x:8340,y:-6673};
export const NOTHING_EMPRESS_ARRIVAL={x:NOTHING_EMPRESS.x-20,y:NOTHING_EMPRESS.y+9};
export const NOTHING_SHORE={x:8320,y:-6531};
const ISLET=[[-40,-3],[-26,-18],[8,-22],[31,-15],[39,0],[28,15],[4,21],[-23,17],[-39,8]];
const OUTER=[[-152,-17],[-138,-46],[-105,-68],[-58,-74],[-36,-85],[21,-84],[46,-74],[107,-67],[139,-43],[153,-21],
 [155,6],[129,37],[86,55],[43,59],[23,68],[-20,66],[-42,57],[-88,57],[-128,41],[-148,20]];
const moveShape=(shape,x,y)=>shape.map(([a,b])=>[a+x,b+y]);
const snapShape=shape=>shape.map(([x,y])=>[Math.round(x),Math.round(y)]);
export const NOTHING_OUTER_WORLD=moveShape(OUTER,NOTHING_PORTAL.x,NOTHING_PORTAL.y);
export const NOTHING_ISLET_WORLD=moveShape(ISLET,NOTHING_EMPRESS.x,NOTHING_EMPRESS.y);
// The same world-pixel corner positions drive the stone artwork and the native aperture.
export const NOTHING_HOLE_OUTER_WORLD=snapShape(moveShape(OUTER.map(([x,y])=>[x*.87,y*.78]),NOTHING_PORTAL.x,NOTHING_PORTAL.y+3));
export const NOTHING_HOLE_ISLET_WORLD=snapShape(moveShape(ISLET.map(([x,y])=>[x*1.12,y*(y<0?1.62:1.16)]),NOTHING_EMPRESS.x,NOTHING_EMPRESS.y));
// Tracing the connecting segment twice leaves an opaque islet in the even-odd cutout.
export const NOTHING_CUTOUT_WORLD=[...NOTHING_HOLE_OUTER_WORLD,NOTHING_HOLE_OUTER_WORLD[0],
 ...NOTHING_HOLE_ISLET_WORLD,NOTHING_HOLE_ISLET_WORLD[0],NOTHING_HOLE_OUTER_WORLD[0]];

const xs=NOTHING_CUTOUT_WORLD.map(p=>p[0]),ys=NOTHING_CUTOUT_WORLD.map(p=>p[1]);
const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...ys),bottom=Math.max(...ys);
export const nothingHoleAt=(x,y)=>x>=left&&x<=right&&y>=top&&y<=bottom&&pointInsideNothingShape(NOTHING_CUTOUT_WORLD,x,y);
export const nothingIsletAt=(x,y)=>pointInsideNothingShape(NOTHING_ISLET_WORLD,x,y);
export const nothingLakeClearsProp=(x,y)=>((x-NOTHING_PORTAL.x)/240)**2+((y-NOTHING_PORTAL.y-29)/169)**2<1;
