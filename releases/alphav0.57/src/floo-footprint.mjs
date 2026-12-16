export function hearthBlocks(hearth,x,y,radius){
 if(!hearth||hearth.destroyed)return false;
 const dx=Math.abs(x-hearth.x),dy=y-hearth.y;
 if(dx>=24+radius||dy<=-36-radius||dy>=1+radius)return false;
 // The Homestead has a raised stone firebox. The other Floo portals can be entered.
 if(hearth.id==='homestead')return dy<-15+radius||dx>17-radius;
 // Solid rear wall and jambs leave the opening clear for a standing explorer.
 return dy<-22+radius||dx>17-radius;
}
