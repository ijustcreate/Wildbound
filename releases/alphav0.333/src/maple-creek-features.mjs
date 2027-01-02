// Shared physical geometry: deck elevation, handrails, creek stones.
// Unit and plan origin are supplied by Maple Court to avoid cyclic imports.
import {CREEK_TRACE_ROCKS} from './maple-creek-trace-data.mjs';
export const CREEK_ARCH_HEIGHT=32, CREEK_RAIL_HEIGHT=29;
export function creekArchHeight(x,left,right){const t=Math.max(0,Math.min(1,(x-left)/(right-left)));return CREEK_ARCH_HEIGHT*4*t*(1-t);}
export function creekArchBounds(X,Y,unit,bridge){return {x:X(bridge[0]),y:Y(bridge[1]),w:bridge[2]*unit,h:bridge[3]*unit};}
export function creekDeckHeight(b,x,y){if(Math.abs(y-b.y)>b.h/2||Math.abs(x-b.x)>b.w/2)return 0;return creekArchHeight(x,b.x-b.w/2,b.x+b.w/2);}
export function creekRailBlocked(b,x,y,r,height,from){
 if(height>=CREEK_RAIL_HEIGHT||from?.wingHover||from?.broomMount)return false;
 const left=b.x-b.w/2+6,right=b.x+b.w/2-6;if(x+r<left||x-r>right)return false;
 for(const sign of [-1,1]){const u=b.y+sign*(b.h/2-3),next=Math.abs(y-u);if(next>=r+3)continue;
  // Let a restored/airborne actor already in a rail footprint step out.
  if(from&&Math.abs(from.y-u)<r+3&&next>=Math.abs(from.y-u))continue;
  return true;
 }return false;
}
export function creekSite(X,Y,a,b,t,side,offset){const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy)||1,ux=dx/d,uy=dy/d;
 return {x:X(a[0]+dx*t-uy*side*offset),y:Y(a[1]+dy*t+ux*side*offset),ux,uy};}
// Clustered bank faces and individually placed partly submerged boulders.
const sites=[
 [3,.55,1,6.15,120,'forest_moss_rock_cluster'],[3,.83,1,6.4,132,'forest_limestone_boulder'],
 [4,.14,1,6.6,139,'forest_limestone_boulder'],[4,.36,1,6.1,115,'forest_moss_rock_cluster'],[4,.56,1,5.5,126,'forest_limestone_boulder'],[4,.73,1,6.45,109,'forest_moss_rock_cluster'],
 [4,.25,-1,5.8,119,'forest_limestone_boulder'],[4,.47,-1,6.2,106,'forest_moss_rock_cluster'],
 [5,.45,1,5.8,92,'forest_limestone_rock'],[6,.24,1,4.7,123,'forest_limestone_boulder'],[6,.68,-1,4.0,136,'forest_limestone_boulder'],[7,.62,1,4.5,121,'forest_limestone_boulder'],
 [8,.67,-1,6.3,87,'forest_moss_rock_cluster'],[9,.75,1,5.2,92,'forest_limestone_rock']
];
export function makeCreekRocks(creek,X,Y,surface){const legacy=sites.flatMap(([i,t,side,offset,size,kind],index)=>{
 if(index>=2&&index<=11)return [];
 const r=creekSite(X,Y,creek[i-1],creek[i],t,side,offset);if(surface(r.x,r.y)==='grass')return [];
 return [{...r,id:'maple-creek-rock-'+index,rootY:r.y,kind,size,rx:size*.27,ry:size*.115,footY:r.y-size*.07,height:size*.36,legacy:true}];});
 // The traced projected polygons are authoritative visual silhouettes. Ground
 // ellipses use their lower face anchors; they are not artificially vertical
 // walls. Multiple adjacent outlines retain individual collision identities.
 const groups=new Map();for(const member of CREEK_TRACE_ROCKS){if(!groups.has(member.group))groups.set(member.group,[]);groups.get(member.group).push({...member,moss:surface(member.x,member.y)==='water'?0:2});}
 const traced=[...groups].map(([group,members])=>{const x=members.reduce((a,m)=>a+m.x,0)/members.length,y=members.reduce((a,m)=>a+m.y,0)/members.length;
  const rx=Math.max(...members.map(m=>Math.abs(m.x-x)+m.rx)),ry=Math.max(...members.map(m=>Math.abs(m.y-y)+m.ry));return {id:'maple-creek-'+group,x,y,footY:y,rx,ry,height:Math.max(...members.map(m=>m.height)),size:Math.max(rx*2,ry*2),kind:'maple-user-traced-stones',members};});
 return [...legacy,...traced];}

export function creekRockBlocked(rocks,x,y,r,height,from){
 if(!rocks.length||x<8100||x>9650||y<9450||y>11100)return false;
 if(from?.wingHover||from?.broomMount&&height>=35)return false;
 for(const s of rocks){if(height>=s.height||Math.abs(x-s.x)>s.rx+r||Math.abs(y-s.footY)>s.ry+r)continue;
  if(s.members){for(const m of s.members){if(height>=m.height)continue;const dist=(u,v)=>((u-m.x)/(m.rx+r))**2+((v-m.footY)/(m.ry+r))**2;if(dist(x,y)>=1)continue;if(from&&dist(from.x,from.y)<1&&dist(x,y)>=dist(from.x,from.y))continue;return true;}continue;}
  const dist=(u,v)=>((u-s.x)/(s.rx+r))**2+((v-s.footY)/(s.ry+r))**2;
  if(dist(x,y)>=1)continue;if(from&&dist(from.x,from.y)<1&&dist(x,y)>=dist(from.x,from.y))continue;return true;
 }return false;
}
