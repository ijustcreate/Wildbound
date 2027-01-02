// Directions Tower: west alcove, clear of the observation stair and its landing.
export const STAR_GLOBE=Object.freeze({room:'hogwarts-floor-2',x:1450,y:991,floorX:1570,floorY:1008});
export const STAR_GLOBE_STATION=Object.freeze(['stars',STAR_GLOBE.x,STAR_GLOBE.y,'TURN THE STAR GLOBE','A hidden constellation spills across the floor.']);
export const starGlobeBlocks=(room,x,y,radius=0)=>room===STAR_GLOBE.room&&Math.abs(x-STAR_GLOBE.x)<16.5+radius&&Math.abs(y-(STAR_GLOBE.y-6))<7.5+radius;
