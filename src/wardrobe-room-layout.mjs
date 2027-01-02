// Logical atlas coordinates follow the approved 288x232 Tudor attic artwork.
// The world-space scale is 2; collision follows feet/fixtures, not tall painted faces.
export const WARDROBE_ROOM='wardrobe-room';
export const WARDROBE_ROOM_ORIGIN=Object.freeze({x:7720,y:5160});
export const WARDROBE_ROOM_SCALE=2;
export const WARDROBE_ROOM_WIDTH=288*WARDROBE_ROOM_SCALE;
export const WARDROBE_ROOM_HEIGHT=232*WARDROBE_ROOM_SCALE;
export const WARDROBE_ROOM_BOUNDS=Object.freeze({
 x:7720,y:5160,w:576,h:464,left:7720,top:5160,right:8296,bottom:5624,
});
export const WARDROBE_ROOM_FLOOR=Object.freeze({left:7784,top:5258,right:8232,bottom:5568});
export const WARDROBE_ROOM_LAYOUT=Object.freeze({
 floor:WARDROBE_ROOM_FLOOR,center:Object.freeze({x:8008,y:5340}),
 threshold:Object.freeze({x:8008,y:5340}),arrival:Object.freeze({x:8008,y:5334}),
 doorInteract:Object.freeze({x:8008,y:5375}),testButton:Object.freeze({x:7812,y:5528}),southDoor:Object.freeze({x:8008,y:5553}),
});
export const WARDROBE_DOOR_DEPTH=5348;
export const WARDROBE_SWITCH_DEPTH=5532;
export const WARDROBE_SOUTH_DOOR_DEPTH=5576;

const frontDoor=[114,92,174,95];
const openCabinet=[[105,49,114,95],[174,49,183,95],[114,49,174,67]];
const switchFootprint=[42,180,50,186];
const hinges=[[110,86,85,94],[177,86,202,94]];
const emptyState=Object.freeze({});
function roomState(state){return state?.trainTest?.wardrobeRoom||state?.wardrobeRoom||state||emptyState;}
const lx=x=>(x-WARDROBE_ROOM_ORIGIN.x)/WARDROBE_ROOM_SCALE;
const ly=y=>(y-WARDROBE_ROOM_ORIGIN.y)/WARDROBE_ROOM_SCALE;

function rectanglePenetration(x,y,r,box){
 const [left,top,right,bottom]=box;
 // Standard signed distance to an axis-aligned rectangle. Positive penetration
 // means the actor disc contacts the physical footprint; the art above it doesn't.
 const dx=Math.abs(x-(left+right)*.5)-(right-left)*.5;
 const dy=Math.abs(y-(top+bottom)*.5)-(bottom-top)*.5;
 const outside=Math.hypot(Math.max(dx,0),Math.max(dy,0));
 const signed=outside+Math.min(Math.max(dx,dy),0);
 return Math.max(0,r-signed);
}
function leafPenetration(x,y,r,leaf){
 const [ax,ay,bx,by]=leaf,dx=bx-ax,dy=by-ay;
 const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)));
 return Math.max(0,r+1.5-Math.hypot(x-ax-dx*t,y-ay-dy*t));
}
function overlapDepths(x,y,r,open){
 // Fixed test pressure switch and cabinet plinth are indestructible scenery.
 // Open leaves block only their world floor contacts, not the upper face.
 const depths=[rectanglePenetration(x,y,r,switchFootprint)];
 for(const box of openCabinet)depths.push(rectanglePenetration(x,y,r,box));
 if(open){for(const leaf of hinges)depths.push(leafPenetration(x,y,r,leaf));}
 else depths.push(rectanglePenetration(x,y,r,frontDoor));
 return depths;
}

export function wardrobeRoomBlocked(x,y,radius=0,state,from){
 const r=Math.max(0,Number(radius)||0)/WARDROBE_ROOM_SCALE,a=lx(x),b=ly(y);
 if(!Number.isFinite(a)||!Number.isFinite(b))return true;
 // Enclosed room: even its illustrated south doorway is not a world exit.
 // Players cannot walk out of the south or north walls, climb or break them.
 if(a-r<32||a+r>256||b-r<49||b+r>204)return true;
 const open=!!roomState(state).doorsOpen;
 const overlaps=overlapDepths(a,b,r,open);
 if(!overlaps.some(n=>n>1e-6))return false;
 // A stale/loaded actor that starts intersecting a fixture may escape it in
 // small separating steps. Never open a route through a new obstacle.
 if(!Number.isFinite(from?.x)||!Number.isFinite(from?.y))return true;
 const previous=overlapDepths(lx(from.x),ly(from.y),r,open);
 const eps=1e-5;
 const noIncreased=overlaps.every((n,k)=>n<=previous[k]+eps);
 const separates=overlaps.some((n,k)=>n<previous[k]-eps);
 return !(noIncreased&&separates);
}
