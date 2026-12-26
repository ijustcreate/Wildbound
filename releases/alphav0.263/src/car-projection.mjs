// Oblique ground plane with upright height, shared by shell and cabin.
// Show the low coupe profile without changing the facing or wheelbase.
export const carForeshortening=(v,s)=>v.kind==='time-machine' ? .72-.31*s**4 : .72;
export function carProject(v,x,y,z=0){const a=v.heading||0,c=Math.cos(a),s=Math.sin(a);if(v.sprung)z+=((v.roll||0)*x/(v.w*.5)+(v.pitch||0)*y/(v.h*.5));
 return {x:v.x+c*x-s*y,y:v.y+(s*x+c*y)*carForeshortening(v,s)-z};}
