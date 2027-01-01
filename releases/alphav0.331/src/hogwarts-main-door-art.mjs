// The open south-facing entrance arch in the Main Entry. Authored at the
// existing plan-pixel scale; no new collision, interaction, or save geometry.
const P={ink:'#3d3939',deep:'#504a44',dark:'#685e52',stone:'#8e806c',light:'#b5a187',highlight:'#d2b99a',edge:'#e4cba6',wood:'#594033',woodLight:'#866044',gold:'#e3b56b',iron:'#373a3c'};
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));};
const poly=(c,points,color)=>{c.fillStyle=color;c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();};
function mirror(points,side){return points.map(([x,y])=>[x*side,y]);}
export function paintHogwartsMainDoorFloor(c,{x,y}){
 c.save();c.translate(x,y);
 // Threshold leads from rug to the viaduct. Amber light falls into the foyer,
 // stopping at the existing gate opening rather than implying a new path.
 poly(c,[[-13,3],[13,3],[20,-10],[24,-25],[-24,-25],[-20,-10]],'#e1a65215');
 for(const s of [-1,1]){
  const light=c.createRadialGradient(s*15,-11,1,s*15,-11,22);light.addColorStop(0,'#f8bf7350');light.addColorStop(1,'#f6af6900');c.save();c.beginPath();c.rect(-24,-29,48,30);c.clip();rect(c,s*15-22,-33,44,44,light);c.restore();
 }
 rect(c,-14,-2,28,6,P.ink);rect(c,-13,-2,26,4,P.dark);rect(c,-12,-2,24,1,P.highlight);rect(c,-12,1,24,1,'#a28d72');
 // Brass sill, finely divided masonry; same flat walkable level.
 for(const dx of [-8,0,8]){rect(c,dx-1,-1,1,2,P.deep);rect(c,dx,0,1,1,P.light);}
 rect(c,-11,3,22,1,'#b49569');rect(c,-8,4,16,1,'#645846');
 c.restore();
}
function leaf(c,side){
 // Open oak leaves are foreshortened in the interior view. The dark wood
 // panel is visibly hinged to the inner stone jamb, with a clear centre.
 const p=q=>mirror(q,side);
 poly(c,p([[13,-23],[7,-20],[7,0],[12,5],[14,3],[14,-21]]),P.ink);
 poly(c,p([[13,-22],[8,-19],[8,-1],[12,3],[13,2]]),P.wood);
 poly(c,p([[12,-20],[9,-18],[9,-12],[12,-14]]),P.woodLight);
 poly(c,p([[12,-12],[9,-10],[9,-2],[12,1]]),'#8b6547');
 poly(c,p([[10,-18],[11,-19],[11,-13],[10,-12]]),'#b18a56');
 poly(c,p([[10,-10],[11,-11],[11,-3],[10,-4]]),'#a17a50');
 for(const dy of [-16,-6]){
  poly(c,p([[8,dy+2],[13,dy],[13,dy+2],[8,dy+4]]),P.iron);
  rect(c,side===1?12:-13,dy+1,1,1,'#b9a78c');
 }
 rect(c,side===1?8:-9,-7,1,3,P.gold);rect(c,side===1?8:-9,-7,1,1,'#ffdfa2');
}

function pier(c,side){
 const p=q=>mirror(q,side);
 // Deep plinth and profiled limestone pier, on the old gate-jamb footprint.
 poly(c,p([[12,-23],[19,-23],[21,-21],[21,4],[17,8],[10,6],[10,2],[11,0],[11,-21]]),P.ink);
 poly(c,p([[12,-22],[18,-22],[19,-20],[19,3],[16,5],[11,4],[12,1]]),P.dark);
 poly(c,p([[12,-21],[15,-22],[15,0],[12,2]]),P.light);
 poly(c,p([[16,-21],[19,-20],[19,3],[16,3]]),P.stone);
 for(const dy of [-17,-12,-7,-2]){rect(c,side===1?12:-19,dy,7,1,P.deep);rect(c,side===1?12:-15,dy+1,3,1,P.light);}
 poly(c,p([[10,0],[20,0],[21,2],[21,4],[17,7],[10,5]]),P.deep);
 poly(c,p([[10,0],[20,0],[21,2],[17,4],[10,3]]),P.highlight);
 poly(c,p([[10,-25],[20,-25],[21,-22],[19,-20],[10,-21]]),P.light);
 poly(c,p([[10,-25],[20,-25],[21,-23],[10,-23]]),P.highlight);
 // Wall lanterns mounted high rather than free-standing obstruction.
 const xx=side*18;
 rect(c,xx-2,-16,4,9,'#443933');rect(c,xx-3,-16,6,1,P.iron);
 rect(c,xx-2,-15,4,6,'#9f5c36');rect(c,xx-1,-14,2,4,'#ffd47e');rect(c,xx,-14,1,3,'#fff2bb');rect(c,xx-3,-9,6,1,P.iron);rect(c,xx-1,-8,2,2,P.gold);
}
function voussoir(c,side){
 const p=q=>mirror(q,side);
 // Gothic arch: paired stone voussoirs, real open centre; pronounced bevels.
 poly(c,p([[0,-43],[7,-38],[13,-32],[20,-23],[20,-20],[12,-20],[9,-26],[5,-31],[0,-35]]),P.ink);
 poly(c,p([[0,-42],[6,-37],[12,-31],[19,-23],[19,-21],[12,-21],[9,-27],[5,-32],[0,-36]]),P.stone);
 poly(c,p([[0,-42],[6,-37],[12,-31],[19,-23],[17,-23],[10,-31],[5,-36],[0,-40]]),P.highlight);
 poly(c,p([[0,-37],[5,-33],[10,-28],[13,-22],[12,-21],[9,-27],[5,-32],[0,-36]]),P.deep);
 for(const [a,b] of [[[4,-39],[2,-34]],[[9,-34],[6,-31]],[[14,-29],[10,-26]],[[18,-24],[13,-22]]]){
  poly(c,p([a,[a[0]+1,a[1]+1],[b[0]+1,b[1]+1],b]),P.deep);
 }
}
export function paintHogwartsMainDoor(c,{x,y}){
 c.save();c.translate(x,y);
 // Oblique stone cap gives both arch and pillars a shallow architectural
 // thickness without filling the opening.
 for(const s of [-1,1]){
  const p=q=>mirror(q,s);
  poly(c,p([[0,-45],[7,-41],[14,-34],[22,-24],[22,-20],[19,-20],[19,-24],[12,-32],[5,-39],[0,-42]]),'#6b6154');
 }
 for(const s of [-1,1])pier(c,s);
 for(const s of [-1,1])leaf(c,s);
 for(const s of [-1,1])voussoir(c,s);
 // The keystone crest ties the two arch ribs together. No floating sign,
 // no blocking infill across the passable opening.
 poly(c,[[0,-45],[4,-41],[3,-36],[0,-34],[-3,-36],[-4,-41]],P.deep);
 poly(c,[[0,-44],[3,-41],[2,-37],[0,-35],[-2,-37],[-3,-41]],P.highlight);
 rect(c,-1,-41,2,4,P.gold);rect(c,-2,-40,4,1,'#fff0b8');
 c.restore();
}
