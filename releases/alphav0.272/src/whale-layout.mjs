export const WHALE_HULL=Object.freeze([[255,207],[343,238],[452,268],[588,249],[715,269],[792,286],[790,354],[737,414],[538,400],[360,345],[282,286]]);
export const WHALE_DECK=Object.freeze([[289,245],[426,290],[548,330],[705,354],[754,339],[727,319],[591,296],[438,269],[308,231]]);
export const WHALE_LADDER=Object.freeze({x:665,y:421,deckX:665,deckY:346});
export const WHALE_DOOR=Object.freeze({x:590,y:316});
export const WHALE_FISHING=Object.freeze({x:735,y:341});
export const WHALE_WATER=Object.freeze([[76,302],[100,215],[151,156],[282,120],[476,121],[672,135],[789,184],[851,251],[871,341],[833,422],[749,470],[582,502],[362,493],[203,475],[118,411]]);
function contains(points,x,y){
 let inside=false;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[i],[u,v]=points[j];
  if((b>y)!==(v>y)&&x<(u-a)*(y-b)/(v-b)+a)inside=!inside;
 }
 return inside;
}
export const whaleBoatBlocked=(x,y)=>contains(WHALE_HULL,x,y-10)||contains(WHALE_HULL,x-7,y-10)||contains(WHALE_HULL,x+7,y-10);
export const whaleWaterWalkable=(x,y)=>contains(WHALE_WATER,x,y)||(x>840&&x<920&&y>245&&y<400);

export const whaleDeckWalkable=(x,y)=>contains(WHALE_DECK,x,y);
