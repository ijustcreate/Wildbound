// Park residence moves as a single authored parcel; layout identity stays index 1.
export const PARK_SHIFT=16;
export const PARK_OLD_RV=[183.5,9.5];
export const PARK_OLD_CARS=[[193,70],[211,70]];
export const PARK_CARS=[[184.5,86],[182.5,101]];
// One gentle pedestrian approach from the gate, curving into the sidewalk.
export const parkApproach=[[193.428571,36],[193.3,38.8,190.2,40],[187,41,183.8,42]];
export const parkGarageApproach=[[183.5,35],[183.8,41,184,48],[183,59,174,66],[165,72,160,77]];
// Villa walk uses a single continuous centerline, not hard-edged paving slabs.
// Monotonic Y Hermite interpolation; native path rows share this exact mask.
const knots=[[1120,800],[1180,802],[1280,846],[1380,864],[1472,867],[1520,858],[1584,856]];
export function villaWalkCenter(y){let i=0;while(i<knots.length-2&&y>knots[i+1][0])i++;
 const [a,x]=knots[i],[b,z]=knots[i+1],t=Math.max(0,Math.min(1,(y-a)/(b-a))),q=t*t*(3-2*t);return x+(z-x)*q;}
export function villaWalkRows(rect,dx,dy){const rows=[];for(let y=1120;y<rect.y+rect.h-dy;y+=8){const h=Math.min(8,rect.y+rect.h-dy-y);rows.push({x:Math.round(dx+villaWalkCenter(y+h/2)-32),y:dy+y,w:64,h,curvedFront:true});}return rows;}
