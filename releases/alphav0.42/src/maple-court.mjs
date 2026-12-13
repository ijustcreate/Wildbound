import {WILD_HOMESTEAD as home} from './overlook-maze-layout.mjs';

// Reference coordinates follow the 245 x 327 street plan. Extend the north
// lots to fit the real editable house, keeping its board in world coordinates.
export const unit=14;
export const X=x=>home.x+(x-141)*unit,Y=y=>home.y+854+(y-64)*unit;
export const court={left:X(0),top:home.y-810,right:X(245),bottom:Y(327)};
export const onCourt=t=>!!t?.finalGame?.neighborhood&&!t.finalGame.opened&&!t.design.activeRoom;
export const homes=[
 [68,26,52,34,1],[204,31,31,31,2],
 [215,106,23,32,3],[213,155,26,25,0],
 [97,243,28,23,1],[128,241,20,30,3],
 [20,255,28,32,2],[13,165,21,27,0]
];
export const cars=[[181,52,8],[197,70,9],[195,126,10],[194,157,11],[138,223,8]];
export const poles=[[42,52],[88,52],[165,52],[188,96],[189,156],[161,201],[70,223],[70,303]];
export const trees=[[9,-44],[9,-31],[44,-49],[57,-42],[68,-47],[92,-42],[101,-30],[47,-16],[61,-12],[84,-22],[98,-9],[184,-39],[194,-29],[211,-42],[229,-32],[236,-12],[185,-9],[219,-8],[8,23],[6,44],[10,80],[11,111],[14,123],[19,135],[8,190],[22,194],[8,224],[8,288],[28,293],[36,308],[5,302],[80,269],[91,281],[103,276],[119,305],[223,76],[231,63],[216,87],[201,98],[234,170],[190,185],[9,13],[106,14],[180,16],[230,9],[235,38],[236,99],[236,147],[188,174],[171,193],[164,212],[41,103],[43,111],[52,139],[71,154],[81,147],[88,139],[82,81],[92,80],[103,84],[123,95],[137,96],[151,116],[140,136],[140,142],[99,176],[84,181],[75,177],[102,192],[124,193],[140,180],[43,248],[39,264],[42,282],[86,306],[110,319],[123,293],[155,243],[174,215],[218,229],[231,246],[206,255],[191,266],[229,270],[197,289],[220,305],[177,317],[200,320]];
export const creek=[[250,165],[235,188],[221,199],[188,213],[178,224],[176,237],[177,250],[174,261],[161,276],[156,287],[156,301],[161,315],[171,332]];
export const bridge=[156,297,26,9];
export const play=[[59,103,13,7],[132,122,15,7],[128,168,12,4],[102,103,9,3]];
export function offCourt(x,y,r=0){
 return x< court.left+r||x>court.right-r||y<court.top+r||y>court.bottom-r;
}
export function courtBlocked(wx,wy,r=0){
 if(offCourt(wx,wy,r))return true;
 const x=(wx-home.x)/unit+141,y=(wy-home.y-854)/unit+64,p=r/unit;
 const inside=([a,b,w,h])=>Math.abs(x-a)<w/2+p&&Math.abs(y-b)<h/2+p;
 if(Math.hypot(x-100,y-126)<6+p||homes.some(inside)||play.some(inside))return true;
 for(const [a,b] of cars){
  const dx=x-a,dy=y-b;
  if(Math.abs(dx)<5+p&&Math.abs(dy)<2.4+p)return true;
 }
 for(const group of [trees,poles])for(const [a,b] of group)if((x-a)**2+(y-b)**2<(p+.65)**2)return true;
 if(Math.abs(y-bridge[1])<=bridge[3]/2-p)return false;
 for(let i=1;i<creek.length;i++){
  const [a,b]=creek[i-1],[c,d]=creek[i],dx=c-a,dy=d-b;
  const u=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)));
  if((x-a-u*dx)**2+(y-b-u*dy)**2<(7+p)**2)return true;
 }
 return false;
}
