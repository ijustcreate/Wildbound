export const FERN_GLADE=Object.freeze({id:'fern-glade',name:'Fern Glade',x:6500,y:3650,kind:'camp',item:'fruit',qty:4,reach:34,chestScale:.205});
export const SUNSTONE={x:FERN_GLADE.x-53,y:FERN_GLADE.y+12};

export function fernGladeClearsScenery(prop){
 const x=prop.x-FERN_GLADE.x,y=(prop.rootY??prop.y)-FERN_GLADE.y;
 if(x< -120||x>50||y< -128||y>104)return false;
 // Keep the travel point and south road connected, including overhanging crowns.
 return (x+34)**2/84**2+(y+6)**2/75**2<1 || (x>=-36&&x<=35);
}

export function sunstoneBlocked(x,y,r,from){
 if(Math.abs(x-SUNSTONE.x)>14+r||Math.abs(y-SUNSTONE.y)>5+r)return false;
 const distance=(px,py)=>((px-SUNSTONE.x)/(14+r))**2+((py-SUNSTONE.y)/(5+r))**2;
 const next=distance(x,y);
 // A player restored inside the new footprint must still be able to step out.
 return next<1&&(!from||distance(from.x,from.y)>=next);
}
