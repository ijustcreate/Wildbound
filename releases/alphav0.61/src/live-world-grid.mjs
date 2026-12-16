// Shared by the travel queries and editor. Keep runtime data off serialized designs.
const layers = new WeakMap();
export const terrainSize = 32, collisionSize = 16;
export const gridId = (x,y,size) => Math.floor(x/size)+','+Math.floor(y/size);

export function worldGrid(design, create=false) {
  if (!design?.wildLands || design.activeRoom) return;
  if (create && !layers.has(design)) layers.set(design,{surfaces:new Map(), collision:new Map(), chunks:new Map()});
  return layers.get(design);
}

export function editedSurface(design,x,y) {
  const surfaces=worldGrid(design)?.surfaces;
  if (surfaces?.size) return surfaces.get(gridId(x,y,terrainSize));
}

// A blocked tile touches the actor's circle. A passage clears native obstacles
// under the actor's center, but cannot cancel an adjacent painted wall.
export function editedCollision(design,x,y,radius=0) {
  const cells=worldGrid(design)?.collision;
  if (!cells?.size) return;
  const size=collisionSize, r=Math.max(0,radius);
  const center=cells.get(gridId(x,y,size));
  if (center==='block') return true;
  for(let j=Math.floor((y-r)/size);j<=Math.floor((y+r)/size);j++)
    for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++){
      if(cells.get(i+','+j)!=='block') continue;
      const dx=Math.max(i*size-x,0,x-(i+1)*size);
      const dy=Math.max(j*size-y,0,y-(j+1)*size);
      if(dx*dx+dy*dy<r*r) return true;
    }
  if(center==='pass') return false;
}
