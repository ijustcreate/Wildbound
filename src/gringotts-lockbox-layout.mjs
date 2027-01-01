// The owner's traced 1000×700 vault atlas. Keep the bank's existing
// world-space door, chest, dock and return coordinates. Only the warm main
// trestle is walkable; the lower/deeper galleries are purely scenic.
export const LOCKBOX_BOUNDS=Object.freeze({x:7450,y:3790,w:1000,h:700});
export const LOCKBOX_MAIN_HALF=18;
// Native world coordinates registered to the annotated image (1.129 px/world).
const mainControls=[[7467,4190],[7540,4190],[7622,4194],[7687,4217],[7732,4252],[7770,4290],[7807,4301],[7848,4291],[7893,4254],[7923,4195],[7950,4169],[8000,4155],[8070,4155],[8130,4156],[8180,4178],[8230,4193],[8280,4187],[8330,4164],[8370,4128],[8404,4083],[8434,4043]];
const deepControls=[[7470,4241],[7545,4246],[7634,4252],[7678,4302],[7745,4373],[7813,4420],[7886,4444],[7975,4447],[8058,4417],[8139,4370],[8200,4312],[8264,4200],[8312,4120],[8371,4042],[8429,3980]];
const upperControls=[[7611,4161],[7606,4110],[7618,4039],[7657,3992],[7707,3967],[7766,3963],[7811,3982],[7828,4030],[7827,4080],[7804,4135],[7756,4187],[7715,4208]];
// Catmull-Rom interpolation keeps the deck, cart and rail supports aligned.
// Anchors remain exact, so the old dock is a stable destination.
function spline(points){const out=[];for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)],n=Math.max(2,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/7));for(let j=0;j<n;j++){const t=j/n,u=t*t,v=u*t;out.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*u+(-a[k]+3*b[k]-3*c[k]+d[k])*v)));}}out.push(points.at(-1));return out;}
export const LOCKBOX_MAIN_TRACK=Object.freeze(spline(mainControls));
export const LOCKBOX_DECOR_TRACKS=Object.freeze([spline(deepControls),spline(upperControls)]);
// Cart remains the old bank transportation, ending at the existing vault dock.
// The path beyond its stop is available on foot, not a new bank destination.
const stopIndex=LOCKBOX_MAIN_TRACK.findIndex(([x,y])=>x===8000&&y===4155);
export const LOCKBOX_CART_TRACK=Object.freeze(LOCKBOX_MAIN_TRACK.slice(0,stopIndex+1));
export function lockboxTrackDistance(x,y,route=LOCKBOX_MAIN_TRACK){let best=Infinity;for(let i=1;i<route.length;i++){const [ax,ay]=route[i-1],[bx,by]=route[i],dx=bx-ax,dy=by-ay,t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1)));best=Math.min(best,(x-ax-t*dx)**2+(y-ay-t*dy)**2);}return Math.sqrt(best);}
export const lockboxMainWalkAt=(x,y)=>x>=LOCKBOX_BOUNDS.x+8&&x<=LOCKBOX_BOUNDS.x+LOCKBOX_BOUNDS.w-8&&y>=LOCKBOX_BOUNDS.y+8&&y<=LOCKBOX_BOUNDS.y+LOCKBOX_BOUNDS.h-8&&lockboxTrackDistance(x,y)<=LOCKBOX_MAIN_HALF-3;
export function lockboxFootwayAt(x,y,doorOpen){
 const lockbox=x>=7991&&x<=8069&&y>=3965&&y<=4032;
 if(lockbox)return doorOpen;
 const terrace=x>=7939&&x<=8105&&y>=4032&&y<=4170;
 return terrace&&!(y<4042&&(x<8009||x>8051))||lockboxMainWalkAt(x,y);
}
