import {stationEntrance} from './station-building.mjs';

export function stationForecourtGeometry(s){
 const left=Math.round(s.x-s.w/2),right=Math.round(s.x+s.w/2);
 const top=Math.round(s.y-s.h/2),bottom=Math.round(s.y+s.h/2);
 const entry=stationEntrance(s),landing=s.platformLanding||{x:s.x,y:s.platformY};
 const dx=landing.x-entry.x,dy=landing.y-entry.y,length=Math.hypot(dx,dy)||1;
 const ax=dy/length*29,ay=-dx/length*29;
 const points=vertices=>vertices.map(([x,y])=>({x,y}));
 const apron=points([[left-27,top-8],[left-18,top-20],[left+27,top-29],
  [right-56,top-26],[right-13,top-19],[right+22,top-10],[right+30,top+12],
  [right+28,bottom+36],[right+6,bottom+53],[right-42,bottom+53],
  [left+42,bottom+51],[left-16,bottom+44],[left-30,bottom+24]]);
 const path=points([[entry.x+ax,entry.y+ay],[landing.x+ax,landing.y+ay],
  [landing.x-ax,landing.y-ay],[entry.x-ax,entry.y-ay]]);
 return {apron,path,entry,landing,dx,dy,length};
}
