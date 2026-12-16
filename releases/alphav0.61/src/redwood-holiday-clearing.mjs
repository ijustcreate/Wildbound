export const HOLIDAY_HUB=Object.freeze({x:15122,y:5145});

const placements=[
 ['easter','holiday-easter',-115,-47,33,22,319],
 ['sealed-east',null,-18,-87,34,23,345],
 ['harvest','holiday-thanksgiving',115,-62,32,22,329],
 ['pumpkin','holiday-halloween',-153,60,34,21,317],
 ['sealed-south',null,46,95,31,21,309],
 ['evergreen','holiday-christmas',154,63,33,21,339],
];

export const HOLIDAY_DOORS=Object.freeze(placements.map(([id,room,dx,dy,rx,ry,height])=>{
 const x=HOLIDAY_HUB.x+dx,y=HOLIDAY_HUB.y+dy;
 // Horizontal ground distances project wider than depth in this camera.
 const bearing=Math.atan2(-dy*1.64,-dx);
 const faceX=Math.cos(bearing),faceY=Math.sin(bearing);
 const threshold=Object.freeze({x:Math.round(x+faceX*(rx+18)),y:Math.round(y+faceY*(ry+18))});
 return Object.freeze({id,room,x,y,rx,ry,height,faceX,faceY,threshold,visible:faceY>0});
}));

export const holidayDoorArrival=door=>({...door.threshold});

export function holidayHubBlocked(x,y,radius=0){
 return HOLIDAY_DOORS.some(door=>((x-door.x)/(door.rx+radius))**2+((y-door.y)/(door.ry+radius))**2<=1);
}
