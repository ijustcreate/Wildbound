import {cottages,onCourt} from './maple-court.mjs';

// Walkable floors and open doors are still indoor habitat.
export function insideSparrowShelter(g,x,y,pad=6){
 if(g.trainTest?.design?.activeRoom||g.generatedEnvironment==='house')return true;
 if(g.house?.floors?.some(f=>x>=f.x-pad&&x<f.x+f.w+pad&&y>=f.y-pad&&y<f.y+f.h+pad))return true;
 return onCourt(g.trainTest)&&cottages.some(b=>x>=b.left-pad&&x<b.right+pad&&y>=b.top-pad&&y<b.front+pad);
}
