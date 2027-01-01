// The Hollow Archive's surveyed plan coordinates. Six labeled shelves retain
// their original IDs/categories. The two former inner stacks are relocated to
// the perimeter without becoming additional interactive catalogs.
const shelf=(id,key,x,y,w,h,slope)=>Object.freeze({id,key,x,y,w,h,slope});
export const TUNNEL_LIBRARY_SHELVES=Object.freeze([
 shelf('tunnel-shelf-0','wonder',1475,111,50,38,-.23),
 shelf('tunnel-shelf-1','letters',1575,98,40,38,.32),
 shelf('tunnel-shelf-2','poetry',1617,114,30,40,.84),
 shelf('tunnel-shelf-3','gothic',1648,145,23,39,1.30),
 shelf('tunnel-shelf-4','gothic',1641,237,25,40,.24),
 shelf('tunnel-shelf-5','wonder',1407,178,27,40,-.83),
 shelf('tunnel-stack-west',null,1437,150,35,41,-.86),
 shelf('tunnel-stack-east',null,1653,204,20,39,.43),
]);
export const TUNNEL_ARCHIVE_HEARTH_PLAN=Object.freeze({x:1552,y:88});
export const tunnelShelfFront=(s,t=.5)=>({x:s.x+s.w*t,y:s.y+s.slope*s.w*t});
export function tunnelShelfApproach(s,t=.5,space=13){
 const p=tunnelShelfFront(s,t),n=Math.hypot(s.slope,1);
 return {x:p.x-s.slope/n*space,y:p.y+space/n};
}
// A solid shallow bookcase base, not the visible upright projection.
// Leave cavern wall cells intact; geometry is consumed in the actual map.
export function tunnelShelfFootprint(s,x,y){
 if(x<s.x-1||x>s.x+s.w+2)return false;
 const front=s.y+s.slope*(x-s.x);
 return y>=front-7&&y<=front+2;
}
