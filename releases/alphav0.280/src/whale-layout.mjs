export const WHALE_HULL=Object.freeze([[240,190],[335,215],[452,232],[588,237],[730,262],[792,283],[790,354],[737,414],[538,400],[360,345],[282,286]]);
export const WHALE_DECK=Object.freeze([[276,220],[339,237],[449,249],[548,258],[690,282],[775,304],[776,333],[742,350],[705,353],[548,351],[410,320],[304,279]]);
export const WHALE_LADDER=Object.freeze({x:665,y:421,deckX:665,deckY:346});
export const WHALE_DOOR=Object.freeze({x:590,y:316});
export const WHALE_FISHING=Object.freeze({x:735,y:341});
export const WHALE_BARREL=Object.freeze({x:406,y:270});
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

export function whaleDeckWalkable(x,y){
 if(!contains(WHALE_DECK,x,y))return false;
 // Front face of the aft cabin matches the art; never walk through walls,
 // roof, mast or the search barrel. Door landing stays free.
 if(x>=492&&x<=740){
  const front=x<=660?316+(x-590)*.155:327-(x-660)*.31;
  if(y<front-3)return false;
 }
 if(Math.hypot(x-453,y-279)<9||Math.hypot(x-WHALE_BARREL.x,y-WHALE_BARREL.y)<13)return false;
 return true;
}
export function whaleCabinWalkable(x,y){
 if(x<365||x>540||y<220||y>296)return false;
 // Bed, foot chest and desk are furniture footprints, not an opaque wall hack.
 if(x<412&&y>246||x>503&&y>232&&y<278)return false;
 return true;
}
